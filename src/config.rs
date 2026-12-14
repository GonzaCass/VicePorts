use serde::{Deserialize, Serialize};
use std::collections::BTreeMap;
use std::fs;
use std::path::{Path, PathBuf};

pub const APP_VERSION: &str = "2.0.0";
pub const LAUNCHER_REPO: &str = "GonzaCass/VicePorts";
pub const PORT_ORDER: [&str; 3] = ["vodka", "gimzzy", "cnf"];

pub fn port_display_name(id: &str) -> &'static str {
    match id {
        "vodka" => "VODKA",
        "gimzzy" => "GIMZZY",
        "cnf" => "CNF / LarpCity",
        _ => "Unknown",
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CustomPreset {
    pub id: String,
    pub name: String,
    pub console: String,
    pub resolution: String,
    pub fps: String,
    pub display: String,
    pub upscaler: String,
    pub frames: String,
    pub ini: BTreeMap<String, String>,
}

fn default_true() -> bool {
    true
}
fn default_selected() -> String {
    "vodka".to_string()
}
fn default_resolution() -> String {
    "1440p".to_string()
}
fn default_console() -> String {
    "Series S".to_string()
}
fn default_upscaler() -> String {
    "DLSS Balanced".to_string()
}
fn default_frames() -> String {
    "FSR 2x".to_string()
}
fn default_fps() -> String {
    "60".to_string()
}
fn default_display() -> String {
    "Sin bordes".to_string()
}
fn default_stream_budget() -> String {
    "default".to_string()
}
fn default_language() -> String {
    "auto".to_string()
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "PascalCase")]
pub struct PortProfile {
    #[serde(default)]
    pub root: String,
    #[serde(default)]
    pub data: String,
    #[serde(default)]
    pub cache: String,
    #[serde(default)]
    pub version: String,
    #[serde(default)]
    pub install_base: String,
    #[serde(default)]
    pub offline: bool,
    #[serde(default = "default_resolution")]
    pub resolution: String,
    #[serde(default = "default_console")]
    pub console: String,
    #[serde(default = "default_upscaler")]
    pub upscaler: String,
    #[serde(default = "default_frames")]
    pub frames: String,
    #[serde(default = "default_fps")]
    pub fps: String,
    #[serde(default = "default_display")]
    pub display: String,
    // Extended v2 fields (backwards compatible via serde(default))
    #[serde(default = "default_true")]
    pub skip_intro: bool,
    #[serde(default)]
    pub ultrawide: bool,
    #[serde(default = "default_stream_budget")]
    pub stream_budget: String,
    #[serde(default)]
    pub active_preset: String,
}

impl Default for PortProfile {
    fn default() -> Self {
        Self {
            root: String::new(),
            data: String::new(),
            cache: String::new(),
            version: String::new(),
            install_base: String::new(),
            offline: false,
            resolution: default_resolution(),
            console: default_console(),
            upscaler: default_upscaler(),
            frames: default_frames(),
            fps: default_fps(),
            display: default_display(),
            skip_intro: true,
            ultrawide: false,
            stream_budget: default_stream_budget(),
            active_preset: String::new(),
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct LauncherState {
    #[serde(rename = "Game", default)]
    pub game: String,
    #[serde(rename = "Selected", default = "default_selected")]
    pub selected: String,
    #[serde(rename = "vodka", default)]
    pub vodka: PortProfile,
    #[serde(rename = "gimzzy", default)]
    pub gimzzy: PortProfile,
    #[serde(rename = "cnf", default)]
    pub cnf: PortProfile,
    #[serde(rename = "Language", default = "default_language")]
    pub language: String,
    #[serde(rename = "AutoCheckPorts", default = "default_true")]
    pub auto_check_ports: bool,
    #[serde(rename = "AutoCheckLauncher", default = "default_true")]
    pub auto_check_launcher: bool,
    #[serde(rename = "AutoBackupOnLaunch", default = "default_true")]
    pub auto_backup_on_launch: bool,
    #[serde(rename = "CustomPresets", default)]
    pub custom_presets: Vec<CustomPreset>,
}

impl Default for LauncherState {
    fn default() -> Self {
        Self {
            game: String::new(),
            selected: default_selected(),
            vodka: PortProfile::default(),
            gimzzy: PortProfile::default(),
            cnf: PortProfile::default(),
            language: default_language(),
            auto_check_ports: true,
            auto_check_launcher: true,
            auto_backup_on_launch: true,
            custom_presets: Vec::new(),
        }
    }
}

impl LauncherState {
    pub fn profile(&self, id: &str) -> &PortProfile {
        match id {
            "vodka" => &self.vodka,
            "gimzzy" => &self.gimzzy,
            _ => &self.cnf,
        }
    }

    pub fn profile_mut(&mut self, id: &str) -> &mut PortProfile {
        match id {
            "vodka" => &mut self.vodka,
            "gimzzy" => &mut self.gimzzy,
            _ => &mut self.cnf,
        }
    }
}

pub fn root_state_dir() -> PathBuf {
    let base = std::env::var_os("LOCALAPPDATA")
        .map(PathBuf::from)
        .unwrap_or_else(|| PathBuf::from("."));
    base.join("Vice Ports")
}

pub fn state_file_path() -> PathBuf {
    root_state_dir().join("settings.json")
}

pub fn save_backups_root() -> PathBuf {
    root_state_dir().join("SaveBackups")
}

pub fn exe_origin_dir() -> PathBuf {
    std::env::current_exe()
        .ok()
        .and_then(|p| p.parent().map(|d| d.to_path_buf()))
        .unwrap_or_else(|| std::env::current_dir().unwrap_or_else(|_| PathBuf::from(".")))
}

pub fn detect_system_language() -> String {
    // Check Windows UI language via environment or kernel32 GetUserDefaultUILanguage
    let lang_id = unsafe {
        #[link(name = "kernel32")]
        extern "system" {
            fn GetUserDefaultUILanguage() -> u16;
        }
        GetUserDefaultUILanguage()
    };
    let primary = lang_id & 0x03FF;
    // 0x0A = Spanish
    if primary == 0x0A {
        "es".to_string()
    } else {
        "en".to_string()
    }
}

pub fn get_port_exe(id: &str, root: &str) -> PathBuf {
    let p = Path::new(root);
    if id == "vodka" {
        p.join("vodka.exe")
    } else {
        p.join("bin").join("larp.exe")
    }
}

pub fn find_port(path: &Path, id: &str) -> Option<PathBuf> {
    if !path.is_dir() {
        return None;
    }
    let base = fs::canonicalize(path)
        .map(strip_verbatim_prefix)
        .unwrap_or_else(|_| path.to_path_buf());
    let subs = [
        "",
        "Larp",
        "d",
        "package",
        r"package\Larp",
        r"package\Gimzzy-Larp1",
        "Gimzzy-Larp1",
        "GimzzyLarpV4",
    ];
    for sub in subs {
        let candidate = if sub.is_empty() {
            base.clone()
        } else {
            base.join(sub)
        };
        if id == "vodka" {
            if candidate.join("vodka.exe").is_file() {
                return Some(candidate);
            }
        } else {
            if !candidate.join("bin").join("larp.exe").is_file() {
                continue;
            }
            let is_gimzzy = candidate.join("COPYRIGHT-GIMZZY.txt").exists();
            if (id == "gimzzy") == is_gimzzy {
                return Some(candidate);
            }
        }
    }
    None
}

pub fn find_installed_package(extract: &Path, id: &str) -> Option<PathBuf> {
    if let Some(root) = find_port(extract, id) {
        return Some(root);
    }
    if let Ok(entries) = fs::read_dir(extract) {
        for entry in entries.flatten() {
            let p = entry.path();
            if p.is_dir() {
                if let Some(root) = find_port(&p, id) {
                    return Some(root);
                }
            }
        }
    }
    None
}

pub fn strip_verbatim_prefix(p: PathBuf) -> PathBuf {
    let s = p.to_string_lossy();
    if let Some(rest) = s.strip_prefix(r"\\?\") {
        PathBuf::from(rest)
    } else {
        p
    }
}

fn extract_semver_from_str(s: &str, allow_two_part: bool) -> Option<String> {
    let bytes = s.as_bytes();
    let len = bytes.len();
    let mut i = 0;
    while i < len {
        if bytes[i].is_ascii_digit() {
            // Check boundary before
            if i > 0 && bytes[i - 1].is_ascii_alphanumeric() && !matches!(bytes[i - 1], b'v' | b'V') {
                i += 1;
                continue;
            }
            let start = i;
            while i < len && bytes[i].is_ascii_digit() {
                i += 1;
            }
            if i < len && bytes[i] == b'.' {
                i += 1;
                let d2 = i;
                while i < len && bytes[i].is_ascii_digit() {
                    i += 1;
                }
                if i > d2 {
                    let mut end = i;
                    let mut parts = 2;
                    if i < len && bytes[i] == b'.' {
                        i += 1;
                        let d3 = i;
                        while i < len && bytes[i].is_ascii_digit() {
                            i += 1;
                        }
                        if i > d3 {
                            end = i;
                            parts = 3;
                        }
                    }
                    // Optional -rc.N
                    if end + 4 <= len && s[end..end + 4].eq_ignore_ascii_case("-rc.") {
                        let mut j = end + 4;
                        while j < len && bytes[j].is_ascii_digit() {
                            j += 1;
                        }
                        if j > end + 4 {
                            end = j;
                        }
                    }
                    if parts == 3 || allow_two_part {
                        return Some(s[start..end].to_string());
                    }
                }
            }
        } else {
            i += 1;
        }
    }
    None
}

pub fn get_port_version(id: &str, root: &Path) -> String {
    let root_str = root.to_string_lossy();
    if id == "gimzzy" {
        for part in root_str.split(&['\\', '/'][..]) {
            if part.to_ascii_lowercase().contains("gimzzy") {
                if let Some(v) = extract_semver_from_str(part, true) {
                    return v;
                }
            }
        }
    }
    for fname in ["BUILD.txt", "CHANGES.txt", "CHANGELOG.md"] {
        let p = root.join(fname);
        if let Ok(content) = fs::read_to_string(&p) {
            for line in content.lines().take(25) {
                if let Some(v) = extract_semver_from_str(line, false) {
                    return v;
                }
            }
        }
    }
    for part in root_str.split(&['\\', '/'][..]) {
        let low = part.to_ascii_lowercase();
        if low.contains("larp") || low.contains("cnf") || low.contains("vodka") || low.contains("gimzzy") {
            if let Some(v) = extract_semver_from_str(part, true) {
                return v;
            }
        }
    }
    String::new()
}

pub fn set_port_folder(profile: &mut PortProfile, id: &str, root: &Path) {
    let root_clean = strip_verbatim_prefix(root.to_path_buf());
    profile.root = root_clean.to_string_lossy().to_string();
    profile.version = get_port_version(id, &root_clean);

    let mut data = root_clean.join("data");
    if id == "gimzzy" {
        let local = root_clean.join("profile").join("data");
        let roaming = std::env::var_os("APPDATA")
            .map(PathBuf::from)
            .unwrap_or_default()
            .join("GimzzyLarp")
            .join("data");
        if local.exists() {
            data = local;
        } else if !data.exists() && roaming.exists() {
            data = roaming;
        }
    }
    if profile.data.is_empty() {
        profile.data = data.to_string_lossy().to_string();
    }
    if profile.cache.is_empty() {
        profile.cache = root_state_dir()
            .join("Cache")
            .join(id)
            .to_string_lossy()
            .to_string();
    }
}

pub fn get_adjacent_install_base(game_exe: &str) -> PathBuf {
    Path::new(game_exe)
        .parent()
        .unwrap_or_else(|| Path::new("."))
        .join("Vice Ports - Instalaciones")
}

fn find_adjacent_profile(game_exe: &str, id: &str) -> Option<(PathBuf, String, PathBuf)> {
    if game_exe.is_empty() || !Path::new(game_exe).is_file() {
        return None;
    }
    let install = get_adjacent_install_base(game_exe);
    if !install.is_dir() {
        return None;
    }
    let prefix = format!("{}-", id);
    let mut dirs: Vec<_> = fs::read_dir(&install)
        .ok()?
        .flatten()
        .filter(|e| {
            e.path().is_dir()
                && e.file_name()
                    .to_string_lossy()
                    .to_ascii_lowercase()
                    .starts_with(&prefix)
        })
        .collect();
    dirs.sort_by_key(|e| {
        std::cmp::Reverse(
            e.metadata()
                .and_then(|m| m.modified())
                .unwrap_or(std::time::SystemTime::UNIX_EPOCH),
        )
    });
    for d in dirs {
        let marker = d.path().join("vice-ports.version");
        if let Ok(ver_raw) = fs::read_to_string(&marker) {
            let ver = ver_raw.lines().next().unwrap_or("").trim().to_string();
            if ver.is_empty() {
                continue;
            }
            if let Some(root) = find_installed_package(&d.path().join("package"), id) {
                return Some((root, ver, install));
            }
        }
    }
    None
}

pub fn load_state() -> LauncherState {
    let origin = exe_origin_dir();
    let mut state = LauncherState::default();

    let sf = state_file_path();
    if let Ok(raw) = fs::read_to_string(&sf) {
        // Strip UTF-8 BOM if present
        let trimmed = raw.trim_start_matches('\u{feff}');
        if let Ok(parsed) = serde_json::from_str::<LauncherState>(trimmed) {
            state = parsed;
        }
    }

    // Always prefer adjacent game_scarlett_master.exe if Game is empty or missing
    if state.game.is_empty() || !Path::new(&state.game).is_file() {
        let candidates = [
            Some(origin.clone()),
            origin.parent().map(|p| p.to_path_buf()),
        ];
        for folder in candidates.into_iter().flatten() {
            let exe = folder.join("game_scarlett_master.exe");
            if exe.is_file() {
                state.game = strip_verbatim_prefix(exe).to_string_lossy().to_string();
                break;
            }
        }
    }

    // Ensure Selected is valid, default to vodka (first port)
    if !PORT_ORDER.contains(&state.selected.as_str()) {
        state.selected = "vodka".to_string();
    }

    // Auto-detect missing ports
    let game_clone = state.game.clone();
    for id in PORT_ORDER {
        let already_ok = {
            let p = state.profile(id);
            !p.root.is_empty() && find_port(Path::new(&p.root), id).is_some()
        };
        if already_ok {
            // Refresh version if empty
            let p = state.profile_mut(id);
            if p.version.is_empty() {
                p.version = get_port_version(id, Path::new(&p.root));
            }
            continue;
        }

        if let Some((root, ver, install)) = find_adjacent_profile(&game_clone, id) {
            let p = state.profile_mut(id);
            set_port_folder(p, id, &root);
            p.version = ver;
            p.install_base = install.to_string_lossy().to_string();
            p.data = install.join("Data").join(id).to_string_lossy().to_string();
            continue;
        }

        let mut parents = vec![origin.clone()];
        if let Some(p1) = origin.parent() {
            parents.push(p1.to_path_buf());
            if let Some(p2) = p1.parent() {
                parents.push(p2.to_path_buf());
            }
        }
        'search: for parent in parents {
            if let Some(found) = find_port(&parent, id) {
                set_port_folder(state.profile_mut(id), id, &found);
                break 'search;
            }
            if let Ok(entries) = fs::read_dir(&parent) {
                for entry in entries.flatten() {
                    let path = entry.path();
                    if !path.is_dir() {
                        continue;
                    }
                    let name_low = entry.file_name().to_string_lossy().to_ascii_lowercase();
                    if name_low.contains("para borrar") || name_low.contains("backup") {
                        continue;
                    }
                    if let Some(found) = find_port(&path, id) {
                        set_port_folder(state.profile_mut(id), id, &found);
                        break 'search;
                    }
                }
            }
        }
    }

    state
}

pub fn save_state(state: &LauncherState) -> Result<(), String> {
    let dir = root_state_dir();
    fs::create_dir_all(&dir).map_err(|e| format!("Failed to create settings directory: {}", e))?;
    let sf = state_file_path();
    let json = serde_json::to_string_pretty(state)
        .map_err(|e| format!("Failed to serialize state: {}", e))?;
    let tmp = dir.join(format!(
        "settings.{}.tmp",
        std::process::id()
    ));
    fs::write(&tmp, json).map_err(|e| format!("Failed to write temp settings: {}", e))?;
    fs::rename(&tmp, &sf).or_else(|_| {
        fs::copy(&tmp, &sf)?;
        let _ = fs::remove_file(&tmp);
        Ok::<(), std::io::Error>(())
    }).map_err(|e| format!("Failed to commit settings.json: {}", e))?;
    Ok(())
}
