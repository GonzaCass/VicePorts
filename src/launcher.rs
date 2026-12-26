use crate::config::{find_port, get_port_exe, uses_native_launcher, PortProfile};
use crate::controls::{controls_file_path, controls_format};
use crate::errors::{latest_log_path, logs_dir};
use crate::ini::write_settings_ini;
use crate::saves::{create_backup, inspect_saves};
use std::collections::BTreeMap;
use std::fs::{self, File, OpenOptions};
use std::io::{ErrorKind, Write};
use std::os::windows::process::CommandExt;
use std::path::{Path, PathBuf};
use std::process::{Child, Command, Stdio};

const CREATE_NO_WINDOW: u32 = 0x08000000;

pub fn is_game_running() -> bool {
    let out = Command::new("tasklist.exe")
        .args(["/FO", "CSV", "/NH"])
        .creation_flags(CREATE_NO_WINDOW)
        .output();
    if let Ok(o) = out {
        let txt = String::from_utf8_lossy(&o.stdout).to_ascii_lowercase();
        return txt.contains("\"vodka.exe\"")
            || txt.contains("\"darner.exe\"")
            || txt.contains("\"jiangche-hustler.exe\"")
            || txt.contains("\"larp.exe\"")
            || txt.contains("\"larp-znver5.exe\"")
            || txt.contains("\"victory-amd.exe\"")
            || txt.contains("\"vodka-znver5.exe\"")
            || txt.contains("\"vodka-continued.exe\"")
            || txt.contains("\"tequila.exe\"")
            || txt.contains("\"vodka-continued-launcher.exe\"")
            || txt.contains("\"game_scarlett_master.exe\"");
    }
    false
}

pub fn assert_no_game_running() -> Result<(), String> {
    if is_game_running() {
        Err("Close the running game before continuing.".to_string())
    } else {
        Ok(())
    }
}

pub fn test_port_files(id: &str, root: &str) -> Result<(), String> {
    if root.is_empty() || find_port(Path::new(root), id).is_none() {
        return Err("Select or download the port folder first.".to_string());
    }
    let exe = get_port_exe(id, root);
    if !exe.is_file() {
        return Err("Port executable is missing. Use Download/Update port.".to_string());
    }
    // Darner & Dagorhir manage/bundle or fetch their own runtimes cleanly
    if uses_native_launcher(id) || matches!(id, "darner" | "dagorhir") {
        return Ok(());
    }
    let bin = exe.parent().unwrap_or_else(|| Path::new(root));
    for req in [
        r"D3D12\D3D12Core.dll",
        r"dlss\nvngx_dlss.dll",
        r"fsr\amd_fidelityfx_framegeneration_dx12.dll",
    ] {
        if !bin.join(req).is_file() {
            return Err(format!(
                "Missing {}. Use Update/Download port to prepare runtimes.",
                req
            ));
        }
    }
    Ok(())
}

pub fn test_outbound_block(exe: &Path) -> bool {
    let safe = exe.to_string_lossy().replace('\'', "''");
    let script = format!(
        "$f = @(Get-NetFirewallApplicationFilter -PolicyStore ActiveStore -ErrorAction SilentlyContinue | Where-Object {{ $_.Program -eq '{safe}' }}); \
         foreach ($x in $f) {{ if ($x | Get-NetFirewallRule -ErrorAction SilentlyContinue | Where-Object {{ $_.Enabled -eq 'True' -and $_.Direction -eq 'Outbound' -and $_.Action -eq 'Block' -and $_.Profile -eq 'Any' }}) {{ exit 0 }} }}; exit 1"
    );
    Command::new("powershell.exe")
        .args(["-NoProfile", "-Command", &script])
        .creation_flags(CREATE_NO_WINDOW)
        .status()
        .map(|s| s.success())
        .unwrap_or(false)
}

pub fn enable_firewall_block(exe: &Path) -> Result<(), String> {
    if test_outbound_block(exe) {
        return Ok(());
    }
    let safe = exe.to_string_lossy().replace('\'', "''");
    let inner = format!(
        "New-NetFirewallRule -DisplayName 'Vice Ports - juego sin red' -Direction Outbound -Action Block -Profile Any -Program '{safe}' -ErrorAction Stop | Out-Null"
    );
    let utf16: Vec<u8> = inner
        .encode_utf16()
        .flat_map(|u| u.to_le_bytes())
        .collect();
    let encoded = base64_encode(&utf16);
    let wrapper = format!(
        "$p = Start-Process -FilePath 'powershell.exe' -ArgumentList '-NoProfile -EncodedCommand {encoded}' -Verb RunAs -WindowStyle Hidden -PassThru -Wait; exit $p.ExitCode"
    );
    let st = Command::new("powershell.exe")
        .args(["-NoProfile", "-Command", &wrapper])
        .creation_flags(CREATE_NO_WINDOW)
        .status()
        .map_err(|e| format!("Firewall elevation failed: {}", e))?;
    if !st.success() || !test_outbound_block(exe) {
        return Err("Could not enable outbound firewall block.".to_string());
    }
    Ok(())
}

pub fn base64_encode_pub(input: &[u8]) -> String {
    base64_encode(input)
}

fn base64_encode(input: &[u8]) -> String {
    const TABLE: &[u8] = b"ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
    let mut out = String::with_capacity((input.len() + 2) / 3 * 4);
    for chunk in input.chunks(3) {
        let b0 = chunk[0] as u32;
        let b1 = if chunk.len() > 1 { chunk[1] as u32 } else { 0 };
        let b2 = if chunk.len() > 2 { chunk[2] as u32 } else { 0 };
        let n = (b0 << 16) | (b1 << 8) | b2;
        out.push(TABLE[((n >> 18) & 63) as usize] as char);
        out.push(TABLE[((n >> 12) & 63) as usize] as char);
        if chunk.len() > 1 {
            out.push(TABLE[((n >> 6) & 63) as usize] as char);
        } else {
            out.push('=');
        }
        if chunk.len() > 2 {
            out.push(TABLE[(n & 63) as usize] as char);
        } else {
            out.push('=');
        }
    }
    out
}

pub fn resolve_resolution_value(res: &str) -> Option<String> {
    let trimmed = res.trim();
    if trimmed.is_empty()
        || trimmed.eq_ignore_ascii_case("Original")
        || trimmed.eq_ignore_ascii_case("default")
    {
        return None;
    }
    match trimmed {
        "720p" => Some("1280x720".to_string()),
        "936p" => Some("1664x936".to_string()),
        "1080p" => Some("1920x1080".to_string()),
        "1440p" => Some("2560x1440".to_string()),
        "2160p" | "4K" => Some("3840x2160".to_string()),
        "Ultrawide" => Some("3440x1440".to_string()),
        "Super Ultrawide" => Some("5120x1440".to_string()),
        other => {
            // Check explicit WxH format (e.g. "2560x1440")
            if let Some((w, h)) = other.split_once('x').or_else(|| other.split_once('X')) {
                if w.trim().parse::<u32>().is_ok() && h.trim().parse::<u32>().is_ok() {
                    return Some(format!("{}x{}", w.trim(), h.trim()));
                }
            }
            None
        }
    }
}

pub fn build_port_command(
    id: &str,
    profile: &PortProfile,
    game_exe: &str,
    ini_settings: &BTreeMap<String, String>,
) -> Command {
    let exe = get_port_exe(id, &profile.root);
    let bin = exe.parent().unwrap_or_else(|| Path::new(&profile.root));
    let game_dir = Path::new(game_exe)
        .parent()
        .unwrap_or_else(|| Path::new("."));

    let mut cmd = Command::new(&exe);
    cmd.current_dir(&profile.root);
    cmd.creation_flags(CREATE_NO_WINDOW);

    // Strip any inherited LARP_* or DARNER_* variables
    for (k, _) in std::env::vars() {
        if k.starts_with("LARP_") || k.starts_with("DARNER_") {
            cmd.env_remove(&k);
        }
    }

    let prefix = if id == "darner" { "DARNER_" } else { "LARP_" };
    let ek = |suffix: &str| format!("{}{}", prefix, suffix);

    cmd.env(ek("GAME_DIR"), game_dir);
    cmd.env(ek("CACHE_DIR"), &profile.cache);
    cmd.env(ek("DATA_DIR"), &profile.data);
    if id == "darner" {
        if let Some(parent) = Path::new(&profile.data).parent() {
            cmd.env("DARNER_HOME", parent);
        }
    }

    if bin.join("dlss").is_dir() || (id != "darner" && id != "dagorhir") {
        cmd.env(ek("DLSS_PATH"), bin.join("dlss"));
    }
    if bin.join("fsr").is_dir() || (id != "darner" && id != "dagorhir") {
        cmd.env(ek("FSR_PATH"), bin.join("fsr"));
    }
    if bin.join("streamline").is_dir() {
        cmd.env(ek("STREAMLINE_DIR"), bin.join("streamline"));
    }
    let mfg_dll = bin.join("mfg").join("MFGUnlocker.dll");
    if mfg_dll.is_file() {
        if id == "gimzzy" {
            cmd.env("LARP_MFG_UNLOCKER_DLL", &mfg_dll);
        } else {
            cmd.env(ek("MFG_UNLOCKER"), &mfg_dll);
        }
    }
    if bin.join("SDL3.dll").is_file() {
        cmd.env(ek("SDL_PATH"), bin);
    }

    cmd.env(
        ek("DISPLAY_MODE"),
        if profile.display == "Ventana" || profile.display.eq_ignore_ascii_case("Windowed") {
            "windowed"
        } else {
            "borderless"
        },
    );
    cmd.env(ek("NO_TEARING"), "1");

    if let Some(res_wh) = resolve_resolution_value(&profile.resolution) {
        cmd.env(ek("RESOLUTION"), res_wh);
    }

    if profile.ultrawide && id != "darner" {
        cmd.env("LARP_ULTRAWIDE", "1");
    }

    // Apply startup-only env vars from settings.ini map when non-default
    let startup_env_map: [(&str, &str); 10] = [
        ("hdr", "HDR"),
        ("depth_of_field", "DEPTH_OF_FIELD"),
        ("vignette", "VIGNETTE"),
        ("aim_vignette", "AIM_VIGNETTE"),
        ("dark_edges", "DARK_EDGES"),
        ("heat_haze", "HEAT_HAZE"),
        ("ray_reconstruction", "RR"),
        ("nvapi_cvv", "CVV"),
        ("panel_scale", "PANEL_SCALE"),
        ("keep_graphics_pipelines", "KEEP_GRAPHICS_PIPELINES"),
    ];
    for (ini_key, env_suffix) in startup_env_map {
        if let Some(val) = ini_settings.get(ini_key) {
            let v = val.trim().to_ascii_lowercase();
            if !v.is_empty() && v != "default" {
                let mapped = match v.as_str() {
                    "off" => "0".to_string(),
                    "on" => "1".to_string(),
                    other => other.to_string(),
                };
                cmd.env(ek(env_suffix), mapped);
            }
        }
    }

    if id == "darner" {
        if let Some(v) = ini_settings.get("screen_overlay") {
            if v.eq_ignore_ascii_case("off") {
                cmd.env("DARNER_NO_SCREEN_OVERLAY", "1");
            }
        }
    }

    // Frame rate
    let fps = ini_settings
        .get("frame_rate")
        .filter(|v| !v.is_empty() && !v.eq_ignore_ascii_case("default"))
        .map(|s| s.as_str())
        .unwrap_or(&profile.fps);
    if !fps.is_empty() && !fps.eq_ignore_ascii_case("default") {
        cmd.env(ek("FRAME_RATE"), fps);
    }

    if id == "gimzzy" {
        cmd.env("LARP_OWNED", "none");
    }

    // Wire bindings.ini / controls.ini explicitly when present
    let ctrl_path = controls_file_path(id, &profile.root, &profile.data);
    if ctrl_path.is_file() {
        if controls_format(id) == "bindings" {
            cmd.env("LARP_MNK_BINDINGS", &ctrl_path);
        } else {
            cmd.env(ek("CONTROLS_INI"), &ctrl_path);
        }
    }

    let console = if profile.console.eq_ignore_ascii_case("Series X") {
        "series-x"
    } else {
        "series-s"
    };

    cmd.arg("run")
        .arg(game_exe)
        .arg("--execute")
        .arg("--console")
        .arg(console);

    if !profile.stream_budget.is_empty()
        && !profile.stream_budget.eq_ignore_ascii_case("default")
        && profile.stream_budget.parse::<u32>().is_ok()
    {
        cmd.arg("--stream-budget").arg(&profile.stream_budget);
    }

    if profile.skip_intro {
        cmd.arg("--").arg("-skipToIIS");
    }

    cmd
}

pub fn prepare_and_spawn_port(
    id: &str,
    profile: &PortProfile,
    game_exe: &str,
    ini_settings: &BTreeMap<String, String>,
    auto_backup: bool,
) -> Result<Child, String> {
    assert_no_game_running()?;
    if game_exe.is_empty()
        || Path::new(game_exe).file_name().and_then(|n| n.to_str())
            != Some("game_scarlett_master.exe")
        || !Path::new(game_exe).is_file()
    {
        return Err("Select game_scarlett_master.exe first.".to_string());
    }
    test_port_files(id, &profile.root)?;

    if profile.offline {
        enable_firewall_block(Path::new(game_exe))?;
        enable_firewall_block(&get_port_exe(id, &profile.root))?;
    }

    fs::create_dir_all(&profile.data)
        .map_err(|e| format!("Failed creating data dir: {}", e))?;
    fs::create_dir_all(&profile.cache)
        .map_err(|e| format!("Failed creating cache dir: {}", e))?;

    // Auto-backup saves before launch if enabled
    if auto_backup {
        let info = inspect_saves(id, &profile.data);
        if info.exists {
            let _ = create_backup(id, &profile.data, "auto-launch", true, true, true);
        }
    }

    // Write F10 settings into <Data>\7952987A\settings.ini so in-game F10 and launcher stay 100% synced
    if !ini_settings.is_empty() {
        let mut to_write = ini_settings.clone();
        // Sync resolution & frame_rate into settings.ini too
        if let Some(res_wh) = resolve_resolution_value(&profile.resolution) {
            to_write.insert("resolution".to_string(), res_wh);
        } else {
            to_write.insert("resolution".to_string(), "default".to_string());
        }
        if !profile.fps.is_empty() {
            to_write.insert("frame_rate".to_string(), profile.fps.clone());
        }
        write_settings_ini(&profile.data, &to_write)?;
    }

    let mut cmd = build_port_command(id, profile, game_exe, ini_settings);
    let _ = fs::create_dir_all(logs_dir());
    let log_file_path = latest_log_path(id);
    if let Ok(out_file) = File::create(&log_file_path) {
        if let Ok(err_file) = out_file.try_clone() {
            cmd.stdout(Stdio::from(out_file));
            cmd.stderr(Stdio::from(err_file));
        }
    }
    cmd.spawn()
        .map_err(|e| format!("Failed to start {}: {}", id, e))
}

pub fn open_native_port(
    id: &str, profile: &PortProfile, game_exe: &str, vodka: &PortProfile,
) -> Result<(), String> {
    assert_no_game_running()?;
    test_port_files(id, &profile.root)?;
    let game = Path::new(game_exe);
    let game_dir = game
        .parent()
        .filter(|_| game.is_file())
        .ok_or_else(|| "Select game_scarlett_master.exe first.".to_string())?;

    match id {
        "hustler" => seed_hustler_paths(game_dir)?,
        "lmb" => seed_lmb_path(Path::new(&profile.root), game_dir)?,
        "continued" => seed_continued_config(profile, game_dir)?,
        "vipt" => return open_vipt(profile, game, vodka),
        "rdna" | "bogdy" | "suspect" | "coroq" | "tequila" => {},
        _ => return Err("Unknown native launcher.".to_string()),
    }

    Command::new(get_port_exe(id, &profile.root))
        .current_dir(&profile.root)
        .spawn()
        .map(|_| ())
        .map_err(|e| format!("Could not open the port launcher: {e}"))
}

pub fn seed_continued_config(profile: &PortProfile, game_dir: &Path) -> Result<(), String> {
    let root = Path::new(&profile.root);
    let config = root.join("launcher-config.json");
    let data = if profile.data.is_empty() { root.join("data") } else { PathBuf::from(&profile.data) };
    let cache = crate::config::root_state_dir().join("Cache").join("continued");
    if config.is_file() { return Ok(()); }
    fs::create_dir_all(&data).map_err(|e| e.to_string())?;
    fs::create_dir_all(&cache).map_err(|e| e.to_string())?;
    let state = serde_json::json!({"paths": {
        "gameDir": game_dir, "dataDir": data, "cacheDir": cache,
        "larpExe": root.join("vodka-continued.exe")
    }});
    match OpenOptions::new().write(true).create_new(true).open(&config) {
        Ok(mut file) => {
            if let Err(e) = serde_json::to_writer_pretty(&mut file, &state) {
                drop(file);
                let _ = fs::remove_file(config);
                return Err(format!("Could not initialize the Continued profile: {e}"));
            }
        }
        Err(e) if e.kind() == ErrorKind::AlreadyExists => {}
        Err(e) => return Err(format!("Could not initialize the Continued profile: {e}")),
    }
    Ok(())
}

fn open_vipt(profile: &PortProfile, game: &Path, vodka: &PortProfile) -> Result<(), String> {
    if find_port(Path::new(&vodka.root), "vodka").is_none()
        || (!vodka.version.is_empty() && !matches!(vodka.version.trim_start_matches('v'), "0.9.1" | "0.9.2"))
    {
        return Err("VIPT requires a working VODKA 0.9.1 or 0.9.2 installation.".to_string());
    }
    let root = Path::new(&profile.root);
    let mut cmd = Command::new("powershell.exe");
    cmd.current_dir(root).creation_flags(0x00000010)
        .args(["-NoProfile", "-ExecutionPolicy", "Bypass", "-File"])
        .arg(root.join("launch.ps1"));
    if !root.join("config.json").is_file() {
        let cache = crate::config::root_state_dir().join("Cache").join("vipt");
        fs::create_dir_all(&cache).map_err(|e| e.to_string())?;
        cmd.arg("-Game").arg(game).arg("-Vodka").arg(&vodka.root).arg("-Cache").arg(cache);
        if Path::new(&vodka.data).is_dir() {
            cmd.arg("-Save").arg(&vodka.data);
        }
    }
    cmd.args(["-After", "1"]).spawn().map(|_| ())
        .map_err(|e| format!("Could not open VIPT: {e}"))
}

fn seed_hustler_paths(game_dir: &Path) -> Result<(), String> {
    // Seed paths for a fresh native launcher, preserving its existing configuration.
    if let Some(local) = std::env::var_os("LOCALAPPDATA").map(PathBuf::from) {
        let settings_dir = local.join("JiangChe Hustler").join("launcher");
        let legacy = local.join("AnyXboxX").join("launcher").join("settings.toml");
        if !legacy.is_file() {
            let cache = crate::config::root_state_dir().join("Cache").join("hustler");
            let game_dir = serde_json::to_string(&game_dir.to_string_lossy()).map_err(|e| e.to_string())?;
            let cache = serde_json::to_string(&cache.to_string_lossy()).map_err(|e| e.to_string())?;
            fs::create_dir_all(&settings_dir).map_err(|e| e.to_string())?;
            let file = settings_dir.join("settings.toml");
            match OpenOptions::new().write(true).create_new(true).open(&file) {
                Ok(mut f) => {
                    if let Err(e) = writeln!(f, "game_dir = {game_dir}\ncache_dir = {cache}\nmusic = false") {
                        drop(f);
                        let _ = fs::remove_file(&file);
                        return Err(format!("Could not set up Hustler paths: {e}"));
                    }
                }
                Err(e) if e.kind() == ErrorKind::AlreadyExists => {}
                Err(e) => return Err(format!("Could not set up Hustler paths: {e}")),
            }
        }
    }

    Ok(())
}

fn seed_lmb_path(root: &Path, game_dir: &Path) -> Result<(), String> {
    if root.join("lmb.toml").is_file() {
        return Ok(());
    }

    let hint = root.join("game-dir.txt");
    match OpenOptions::new().write(true).create_new(true).open(&hint) {
        Ok(mut file) => {
            if let Err(e) = writeln!(file, "{}", game_dir.display()) {
                drop(file);
                let _ = fs::remove_file(hint);
                return Err(format!("Could not set up the LMB game folder: {e}"));
            }
        }
        Err(e) if e.kind() == ErrorKind::AlreadyExists => {}
        Err(e) => return Err(format!("Could not set up the LMB game folder: {e}")),
    }
    Ok(())
}

pub fn open_folder_in_explorer(path: &str) -> Result<(), String> {
    let p = PathBuf::from(path);
    if !p.exists() {
        return Err(format!("Folder does not exist: {}", path));
    }
    Command::new("explorer.exe")
        .arg(&p)
        .spawn()
        .map_err(|e| format!("Could not open Explorer: {}", e))?;
    Ok(())
}

pub fn open_url_in_browser(url: &str) -> Result<(), String> {
    if !url.starts_with("https://") && !url.starts_with("http://") {
        return Err("Invalid URL".to_string());
    }
    Command::new("cmd.exe")
        .args(["/C", "start", "", url])
        .creation_flags(CREATE_NO_WINDOW)
        .spawn()
        .map_err(|e| format!("Failed opening URL: {}", e))?;
    Ok(())
}
