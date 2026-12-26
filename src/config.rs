use serde::{Deserialize, Serialize};
use std::collections::BTreeMap;
use std::fs;
use std::path::{Path, PathBuf};

pub const APP_VERSION: &str = "3.4.0";
pub const LAUNCHER_REPO: &str = "GonzaCass/VicePorts";
pub const PORT_ORDER: [&str; 14] = [
    "bogdy", "lmb", "coroq", "darner", "suspect", "rdna", "cnf", "hustler", "continued", "tequila", "vipt", "vodka", "dagorhir", "gimzzy",
];

pub const VODKA_STATUS_URL: &str = "https://portwatch-6.com/guides/vodka-launcher/";

pub fn is_legacy_port(id: &str) -> bool {
    matches!(id, "dagorhir" | "gimzzy")
}

pub fn port_display_name(id: &str) -> &'static str {
    match id {
        "vodka" => "VODKA",
        "continued" => "VODKA Continued",
        "tequila" => "Tequila",
        "vipt" => "VIPT · Path Tracing",
        "bogdy" => "VIctory Bogdy",
        "coroq" => "Coroq",
        "suspect" => "VIctory Suspect",
        "rdna" => "VODKA-RDNA",
        "hustler" => "JiangChe Hustler",
        "lmb" => "Larp More Better",
        "darner" => "DARNER",
        "dagorhir" => "DAGORHIR",
        "gimzzy" => "GIMZZY",
        "cnf" => "CNF / LarpCity",
        _ => "Unknown",
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CpuInfo {
    pub name: String,
    pub is_zen5: bool,
    pub dagorhir_variant: String,
}

pub fn detect_cpu_info() -> CpuInfo {
    let mut name = String::new();
    unsafe {
        #[link(name = "advapi32")]
        extern "system" {
            fn RegGetValueW(
                hkey: isize,
                lp_sub_key: *const u16,
                lp_value: *const u16,
                dw_flags: u32,
                pdw_type: *mut u32,
                pv_data: *mut u8,
                pcb_data: *mut u32,
            ) -> i32;
        }
        const HKEY_LOCAL_MACHINE: isize = -2147483646i32 as isize;
        const RRF_RT_REG_SZ: u32 = 0x00000002;
        let sub: Vec<u16> = "HARDWARE\\DESCRIPTION\\System\\CentralProcessor\\0\0"
            .encode_utf16()
            .collect();
        let val: Vec<u16> = "ProcessorNameString\0".encode_utf16().collect();
        let mut buf = [0u16; 256];
        let mut cb = (buf.len() * 2) as u32;
        let status = RegGetValueW(
            HKEY_LOCAL_MACHINE,
            sub.as_ptr(),
            val.as_ptr(),
            RRF_RT_REG_SZ,
            std::ptr::null_mut(),
            buf.as_mut_ptr() as *mut u8,
            &mut cb,
        );
        if status == 0 && cb >= 2 {
            let len = (cb as usize / 2).saturating_sub(1);
            name = String::from_utf16_lossy(&buf[..len]).trim().to_string();
        }
    }

    let low = name.to_ascii_lowercase();
    let is_zen5 = low.contains("amd")
        && (low.contains("ryzen 5 9")
            || low.contains("ryzen 7 9")
            || low.contains("ryzen 9 9")
            || low.contains("9500f")
            || low.contains("9600x")
            || low.contains("9700x")
            || low.contains("9800x3d")
            || low.contains("9850x3d")
            || low.contains("9900x")
            || low.contains("9950x")
            || low.contains("ryzen ai 3")
            || low.contains("ryzen ai 4")
            || low.contains("ryzen ai max")
            || low.contains("z2 extreme")
            || low.contains("threadripper 9")
            || low.contains("threadripper pro 9")
            || low.contains("epyc 9005"));

    CpuInfo {
        name: if name.is_empty() {
            "x86-64 CPU".to_string()
        } else {
            name
        },
        is_zen5,
        dagorhir_variant: if is_zen5 {
            "Zen5".to_string()
        } else {
            "Universal".to_string()
        },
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
    "lmb".to_string()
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
    if crate::errors::has_nvidia_driver() {
        "DLSS 2x".to_string()
    } else {
        "FSR 2x".to_string()
    }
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
fn default_theme_mode() -> String {
    "dark".to_string()
}
fn default_accent_theme() -> String {
    "violet".to_string()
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
            offline: true,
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
    #[serde(default)]
    pub hustler: PortProfile,
    #[serde(default)]
    pub lmb: PortProfile,
    #[serde(default)]
    pub bogdy: PortProfile,
    #[serde(default)]
    pub coroq: PortProfile,
    #[serde(default)]
    pub suspect: PortProfile,
    #[serde(default)]
    pub rdna: PortProfile,
    #[serde(default)]
    pub continued: PortProfile,
    #[serde(default)]
    pub tequila: PortProfile,
    #[serde(default)]
    pub vipt: PortProfile,
    #[serde(rename = "darner", default)]
    pub darner: PortProfile,
    #[serde(rename = "dagorhir", default)]
    pub dagorhir: PortProfile,
    #[serde(rename = "gimzzy", default)]
    pub gimzzy: PortProfile,
    #[serde(rename = "cnf", default)]
    pub cnf: PortProfile,
    #[serde(rename = "Language", default = "default_language")]
    pub language: String,
    #[serde(rename = "AutoCheckPorts", default = "default_true")]
    pub auto_check_ports: bool,
    #[serde(rename = "DismissedVodkaNotice", default)]
    pub dismissed_vodka_notice: bool,
    #[serde(rename = "AutoCheckLauncher", default = "default_true")]
    pub auto_check_launcher: bool,
    #[serde(rename = "AutoBackupOnLaunch", default = "default_true")]
    pub auto_backup_on_launch: bool,
    #[serde(rename = "AutoSetupOnLaunch", default = "default_true")]
    pub auto_setup_on_launch: bool,
    #[serde(rename = "IncludePrereleases", default = "default_true")]
    pub include_prereleases: bool,
    #[serde(rename = "ThemeMode", default = "default_theme_mode")]
    pub theme_mode: String,
    #[serde(rename = "AccentTheme", default = "default_accent_theme")]
    pub accent_theme: String,
    #[serde(rename = "SetupDoneExes", default)]
    pub setup_done_exes: Vec<String>,
    #[serde(rename = "CustomPresets", default)]
    pub custom_presets: Vec<CustomPreset>,
}

impl Default for LauncherState {
    fn default() -> Self {
        Self {
            game: String::new(),
            selected: default_selected(),
            vodka: PortProfile::default(),
            hustler: PortProfile::default(),
            lmb: PortProfile::default(),
            bogdy: PortProfile::default(),
            coroq: PortProfile::default(),
            suspect: PortProfile::default(),
            rdna: PortProfile::default(),
            continued: PortProfile::default(),
            tequila: PortProfile::default(),
            vipt: PortProfile::default(),
            darner: PortProfile::default(),
            dagorhir: PortProfile::default(),
            gimzzy: PortProfile::default(),
            cnf: PortProfile::default(),
            language: default_language(),
            auto_check_ports: true,
            dismissed_vodka_notice: false,
            auto_check_launcher: true,
            auto_backup_on_launch: true,
            auto_setup_on_launch: true,
            include_prereleases: true,
            theme_mode: default_theme_mode(),
            accent_theme: default_accent_theme(),
            setup_done_exes: Vec::new(),
            custom_presets: Vec::new(),
        }
    }
}

impl LauncherState {
    pub fn profile(&self, id: &str) -> &PortProfile {
        match id {
            "vodka" => &self.vodka,
            "hustler" => &self.hustler,
            "lmb" => &self.lmb,
            "bogdy" => &self.bogdy,
            "coroq" => &self.coroq,
            "suspect" => &self.suspect,
            "rdna" => &self.rdna,
            "continued" => &self.continued,
            "tequila" => &self.tequila,
            "vipt" => &self.vipt,
            "darner" => &self.darner,
            "dagorhir" => &self.dagorhir,
            "gimzzy" => &self.gimzzy,
            _ => &self.cnf,
        }
    }

    pub fn profile_mut(&mut self, id: &str) -> &mut PortProfile {
        match id {
            "vodka" => &mut self.vodka,
            "hustler" => &mut self.hustler,
            "lmb" => &mut self.lmb,
            "bogdy" => &mut self.bogdy,
            "coroq" => &mut self.coroq,
            "suspect" => &mut self.suspect,
            "rdna" => &mut self.rdna,
            "continued" => &mut self.continued,
            "tequila" => &mut self.tequila,
            "vipt" => &mut self.vipt,
            "darner" => &mut self.darner,
            "dagorhir" => &mut self.dagorhir,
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
    match id {
        "vodka" => p.join("vodka.exe"),
        "hustler" => p.join("JiangChe-Hustler.exe"),
        "lmb" => p.join("larp-launcher.exe"),
        "bogdy" => p.join("VIctory-Bogdy-Launcher.exe"),
        "coroq" => p.join("Coroq.exe"),
        "suspect" => p.join("VIctory-Suspect-Launcher.exe"),
        "rdna" => p.join("vodka-launcher.exe"),
        "continued" => p.join("vodka-continued-launcher.exe"),
        "tequila" => p.join("tequila-launcher.exe"),
        "vipt" => p.join("launch.ps1"),
        "darner" => {
            if p.join("darner.exe").is_file() {
                p.join("darner.exe")
            } else if p.join("bin").join("darner.exe").is_file() {
                p.join("bin").join("darner.exe")
            } else {
                p.join("darner.exe")
            }
        }
        "dagorhir" => {
            if p.join("larp.exe").is_file() {
                p.join("larp.exe")
            } else if p.join("bin").join("larp.exe").is_file() {
                p.join("bin").join("larp.exe")
            } else {
                p.join("larp.exe")
            }
        }
        _ => p.join("bin").join("larp.exe"),
    }
}

pub fn uses_native_launcher(id: &str) -> bool {
    matches!(id, "hustler" | "lmb" | "bogdy" | "coroq" | "suspect" | "rdna" | "continued" | "tequila" | "vipt")
}

fn is_rdna_root(root: &Path) -> bool {
    root.join("vodka.exe").is_file()
        && root.join("vodka-launcher.exe").is_file()
        && (fs::read_to_string(root.join("README.md")).is_ok_and(|doc| {
            doc.lines().next().is_some_and(|line| line.trim().eq_ignore_ascii_case("# vodka-rdna"))
        })
            || root.ancestors().take(3).any(|p| {
                p.file_name().and_then(|name| name.to_str()).is_some_and(|name| {
                    let name = name.to_ascii_lowercase();
                    name.starts_with("vodka-rdna") || name.starts_with("rdna-")
                })
            }))
}

fn lmb_metadata(root: &Path) -> Option<serde_json::Value> {
    if !root.join("larp-launcher.exe").is_file() || !root.join("bin").join("larp.exe").is_file() {
        return None;
    }
    let metadata = fs::read_to_string(root.join("bin").join("version.json")).ok()?;
    let metadata: serde_json::Value = serde_json::from_str(&metadata).ok()?;
    let release_api = metadata["release_api"].as_str()?;
    if !release_api.contains("/repos/larp-more-better/larp-more-better/releases") {
        return None;
    }
    Some(metadata)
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
        "Darner",
        "Dagorhir",
        "d",
        "package",
        r"package\Larp",
        r"package\Darner",
        r"package\Dagorhir",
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
        match id {
            "hustler" => {
                if candidate.join("JiangChe-Hustler.exe").is_file()
                    && candidate.join("bin").join("hustler.exe").is_file()
                    && candidate.join("bin").join("hustler_game.dll").is_file()
                {
                    return Some(candidate);
                }
            }
            "bogdy" | "coroq" | "suspect" => {
                if get_port_exe(id, &candidate.to_string_lossy()).is_file() {
                    return Some(candidate);
                }
            }
            "continued" | "tequila" | "vipt" => {
                let launcher = get_port_exe(id, &candidate.to_string_lossy());
                let required = match id {
                    "continued" => "vodka-continued.exe",
                    "tequila" => "tequila.exe",
                    _ => "path-tracing-settings.ini",
                };
                if launcher.is_file() && candidate.join(required).is_file() {
                    return Some(candidate);
                }
            }
            "rdna" => {
                if is_rdna_root(&candidate) {
                    return Some(candidate);
                }
            }
            "vodka" => {
                if candidate.join("vodka.exe").is_file() && !is_rdna_root(&candidate) {
                    return Some(candidate);
                }
            }
            "darner" => {
                if candidate.join("darner.exe").is_file()
                    || candidate.join("bin").join("darner.exe").is_file()
                {
                    return Some(candidate);
                }
            }
            "lmb" => {
                if lmb_metadata(&candidate).is_some() {
                    return Some(candidate);
                }
            }
            "dagorhir" => {
                let root_larp = candidate.join("larp.exe").is_file();
                let bin_larp = candidate.join("bin").join("larp.exe").is_file();
                let is_gimzzy = candidate.join("COPYRIGHT-GIMZZY.txt").exists();
                let is_agpl = candidate.join("LICENSE-AGPL-3.0").exists();
                if !is_gimzzy && (root_larp || (bin_larp && is_agpl)) {
                    return Some(candidate);
                }
            }
            _ => {
                if candidate.join("JiangChe-Hustler.exe").is_file()
                    || lmb_metadata(&candidate).is_some()
                    || !candidate.join("bin").join("larp.exe").is_file()
                {
                    continue;
                }
                if candidate.join("LICENSE-AGPL-3.0").exists() {
                    continue;
                }
                let is_gimzzy = candidate.join("COPYRIGHT-GIMZZY.txt").exists();
                if (id == "gimzzy") == is_gimzzy {
                    return Some(candidate);
                }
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
                    while i < len && bytes[i] == b'.' {
                        let dot_pos = i;
                        i += 1;
                        let dn = i;
                        while i < len && bytes[i].is_ascii_digit() {
                            i += 1;
                        }
                        if i > dn {
                            end = i;
                            parts += 1;
                        } else {
                            i = dot_pos;
                            break;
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
                    if parts >= 3 || allow_two_part {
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
    if id == "lmb" {
        return lmb_metadata(root)
            .and_then(|m| m["version"].as_str().map(str::to_owned))
            .unwrap_or_default();
    }
    let root_str = root.to_string_lossy();
    if id == "hustler" {
        return root.file_name().and_then(|name| name.to_str())
            .and_then(|name| name.strip_prefix("JiangChe-Hustler-v"))
            .and_then(|name| name.strip_suffix("-win64"))
            .unwrap_or_default().to_string();
    }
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
        if low.contains("larp")
            || low.contains("cnf")
            || low.contains("vodka")
            || low.contains("gimzzy")
            || low.contains("darner")
            || low.contains("dagorhir")
        {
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

    if uses_native_launcher(id) {
        return;
    }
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
    } else if id == "darner" {
        let darner_local = std::env::var_os("LOCALAPPDATA")
            .map(PathBuf::from)
            .unwrap_or_default()
            .join("darner")
            .join("data");
        if !data.exists() && darner_local.exists() {
            data = darner_local;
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

    // Fall back to LMB for unknown selections.
    if !PORT_ORDER.contains(&state.selected.as_str()) {
        state.selected = default_selected();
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
            if !uses_native_launcher(id) {
                p.data = install.join("Data").join(id).to_string_lossy().to_string();
            }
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

    if (state.selected == "vodka" || is_legacy_port(&state.selected))
        && state.profile(&state.selected).root.is_empty()
    {
        state.selected = default_selected();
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
