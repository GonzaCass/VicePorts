use crate::config::{get_port_exe, root_state_dir};
use serde::{Deserialize, Serialize};
use std::fs;
use std::os::windows::process::CommandExt;
use std::path::{Path, PathBuf};
use std::process::Command;

const CREATE_NO_WINDOW: u32 = 0x08000000;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct TranslatedExitError {
    pub exit_code: i32,
    pub hex_code: String,
    pub symbolic: String,
    pub title_es: String,
    pub title_en: String,
    pub detail_es: String,
    pub detail_en: String,
    pub tips_es: Vec<String>,
    pub tips_en: Vec<String>,
    pub suggest_nvprofile: bool,
    pub suggest_streamline: bool,
    pub log_path: String,
    pub log_tail: String,
}

/// Removes ANSI CSI escape sequences (e.g. `\x1b[2m`, `\x1b[32m`, `\x1b[0m`) from log text.
pub fn strip_ansi(input: &str) -> String {
    let mut out = String::with_capacity(input.len());
    let mut chars = input.chars().peekable();
    while let Some(c) = chars.next() {
        if c == '\x1b' {
            if matches!(chars.peek(), Some('[')) {
                chars.next();
                while let Some(ch) = chars.next() {
                    if ch.is_ascii_alphabetic() {
                        break;
                    }
                }
            }
        } else {
            out.push(c);
        }
    }
    out
}

fn parse_breakpad_u64(full_low: &str, key: &str) -> Option<u64> {
    let idx = full_low.rfind(key)?;
    let after = &full_low[idx + key.len()..];
    let val_idx = after.find("value:")?;
    let rest = &after[val_idx + 6..];
    let digits: String = rest
        .chars()
        .skip_while(|c| !c.is_ascii_digit())
        .take_while(|c| c.is_ascii_digit())
        .collect();
    digits.parse::<u64>().ok()
}

fn parse_kv_u64(full_low: &str, key: &str) -> Option<u64> {
    let idx = full_low.find(key)?;
    let rest = &full_low[idx + key.len()..];
    let digits: String = rest
        .chars()
        .skip_while(|c| !c.is_ascii_digit())
        .take_while(|c| c.is_ascii_digit())
        .collect();
    digits.parse::<u64>().ok()
}

pub fn logs_dir() -> PathBuf {
    root_state_dir().join("logs")
}

pub fn latest_log_path(port_id: &str) -> PathBuf {
    logs_dir().join(format!("{}-latest.log", port_id))
}

pub fn translate_exit_code(
    exit_code: i32,
    port_id: &str,
    log_path: &Path,
) -> TranslatedExitError {
    let u = exit_code as u32;
    let hex_code = format!("0x{:08X}", u);
    let raw_full = fs::read_to_string(log_path).unwrap_or_default();
    let clean_full = strip_ansi(&raw_full);
    let log_tail = extract_log_highlights_from_str(&clean_full);
    let full_low = clean_full.to_ascii_lowercase();
    let low_tail = log_tail.to_ascii_lowercase();

    let (
        symbolic,
        title_es_base,
        title_en_base,
        detail_es_base,
        detail_en_base,
        tips_es_base,
        tips_en_base,
        mut suggest_nv,
    ) =
        match u {
            0x887A0005 => (
                "DXGI_ERROR_DEVICE_REMOVED",
                "GPU desconectada o driver reiniciado (DXGI Device Removed)",
                "GPU driver crash or reset (DXGI Device Removed)",
                "Windows reinició el controlador gráfico (TDR) mientras el port ejecutaba Direct3D 12.",
                "Windows reset the graphics driver (TDR) while the port was rendering Direct3D 12.",
                vec![
                    "Aplica el perfil NVIDIA Shader Heap (botón abajo) si usas GPU NVIDIA.",
                    "Asegúrate de jugar desde tu monitor físico y no por Escritorio Remoto (RDP).",
                    "Verifica en Configuración de Windows → Gráficos que el port use tu GPU dedicada (RTX) y no la integrada.",
                    "Si el error ocurrió al cargar texturas o Ray Tracing, baja el preset o activa '1 level down' en Detalle de texturas.",
                ],
                vec![
                    "Apply the NVIDIA Shader Heap driver profile (button below) on NVIDIA GPUs.",
                    "Launch on your physical display rather than over Windows Remote Desktop (RDP).",
                    "Make sure Windows Graphics settings assign your dedicated GPU (not the integrated GPU) to the port.",
                    "If VRAM filled up, try a lower preset or set Texture Detail to '1 level down'.",
                ],
                true,
            ),
            0x887A0006 => (
                "DXGI_ERROR_DEVICE_HUNG",
                "La GPU dejó de responder (DXGI Device Hung)",
                "GPU stopped responding (DXGI Device Hung)",
                "Un shader o pase de Ray Tracing tardó demasiado y Windows abortó el dispositivo gráfico.",
                "A shader or Ray Tracing pass took too long and triggered a Windows GPU timeout (TDR).",
                vec![
                    "Aplica el perfil NVIDIA Shader Heap (botón abajo) y actualiza el driver de video.",
                    "Prueba reducir calidad de Ray Tracing / Sombras suaves o desactivar Ray Reconstruction.",
                    "Si tenés overclock/undervolt en la GPU, probá valores de fábrica.",
                ],
                vec![
                    "Apply the NVIDIA Shader Heap profile (button below) and update your GPU driver.",
                    "Try lowering Ray Tracing / Soft Shadows or disabling Ray Reconstruction.",
                    "Reset any GPU overclock/undervolt to stock clocks.",
                ],
                true,
            ),
            0x887A0007 => (
                "DXGI_ERROR_DEVICE_RESET",
                "Controlador de video reiniciado (DXGI Device Reset)",
                "Graphics device reset (DXGI Device Reset)",
                "El dispositivo Direct3D 12 se reinició por un comando inválido o falta de memoria de video.",
                "The Direct3D 12 device was reset due to a malformed command or VRAM pressure.",
                vec![
                    "Aplica el perfil NVIDIA Shader Heap y prueba en perfil Xbox Series S.",
                    "Cierra overlays externos (MSI Afterburner/RTSS, Discord overlay) y volvé a intentar.",
                ],
                vec![
                    "Apply the NVIDIA Shader Heap profile and try the Xbox Series S profile.",
                    "Close third-party overlays (Afterburner/RTSS, Discord overlay) and retry.",
                ],
                true,
            ),
            0x887A0001 => (
                "DXGI_ERROR_INVALID_CALL",
                "Llamada gráfica inválida (DXGI Invalid Call)",
                "Invalid DXGI call (DXGI_ERROR_INVALID_CALL)",
                "La cadena de intercambio (swapchain), resolución, HDR o adaptador de pantalla no fue aceptado por Direct3D 12.",
                "The swapchain, resolution, HDR mode, or display adapter was rejected by Direct3D 12.",
                vec![
                    "Prueba con resolución 'Original' y desactiva HDR10 temporalmente.",
                    "Evita iniciar el juego dentro de una sesión de Escritorio Remoto (RDP).",
                ],
                vec![
                    "Try 'Original' resolution and temporarily disable HDR10.",
                    "Avoid launching inside a Windows Remote Desktop (RDP) session.",
                ],
                false,
            ),
            0x887A0004 => (
                "DXGI_ERROR_UNSUPPORTED",
                "Función gráfica no soportada (DXGI Unsupported)",
                "Unsupported graphics feature (DXGI_ERROR_UNSUPPORTED)",
                "El adaptador gráfico elegido no soporta una función requerida (Enhanced Barriers, SM 6.6 o DXR).",
                "The selected GPU adapter lacks a required D3D12 feature (Enhanced Barriers, SM 6.6, or DXR).",
                vec![
                    "Comprueba que el port esté usando tu GPU dedicada y no la integrada de la CPU.",
                    "Actualiza Windows y los drivers de tu tarjeta gráfica.",
                ],
                vec![
                    "Ensure the port runs on your dedicated GPU rather than the CPU integrated graphics.",
                    "Update Windows and your graphics driver.",
                ],
                false,
            ),
            0x887A0020 => (
                "DXGI_ERROR_DRIVER_INTERNAL_ERROR",
                "Error interno del driver gráfico (DXGI Driver Internal Error)",
                "Internal graphics driver error",
                "El controlador de video reportó un fallo interno inesperado.",
                "The graphics driver encountered an internal error.",
                vec![
                    "Aplica el perfil NVIDIA Shader Heap y considera actualizar o reinstalar limpio el driver GPU.",
                ],
                vec![
                    "Apply the NVIDIA Shader Heap profile and consider a clean GPU driver update.",
                ],
                true,
            ),
            0x8007000E => (
                "E_OUTOFMEMORY",
                "Memoria RAM o VRAM insuficiente (Out of Memory)",
                "Out of RAM or VRAM (E_OUTOFMEMORY)",
                "El sistema se quedó sin memoria física, archivo de paginación (pagefile) o VRAM.",
                "The system ran out of physical RAM, Windows pagefile, or GPU VRAM.",
                vec![
                    "Aumenta el archivo de paginación (pagefile) de Windows a al menos 32 GB.",
                    "Usa el preset 'Máximo Rendimiento (8 GB VRAM)' o baja Detalle de texturas.",
                ],
                vec![
                    "Increase the Windows pagefile size to at least 32 GB.",
                    "Switch to the 'Max Performance (8 GB VRAM)' preset or lower Texture Detail.",
                ],
                false,
            ),
            0xC0000005 => (
                "STATUS_ACCESS_VIOLATION",
                "Violación de acceso a memoria (Access Violation)",
                "Memory access violation (0xC0000005)",
                "El port o el juego intentó leer/escribir una dirección de memoria inválida.",
                "The port or title attempted an invalid memory read/write.",
                vec![
                    "Si tenés mods (.asi/.dll) instalados, probá desactivarlos temporalmente.",
                    "Actualiza el port a la última versión o probá limpiar la caché de shaders si el crash es inmediato.",
                ],
                vec![
                    "If you have .asi/.dll mods installed, test with mods disabled.",
                    "Update the port to the latest release or clear the shader cache if it crashes immediately.",
                ],
                false,
            ),
            0xC000001D => (
                "STATUS_ILLEGAL_INSTRUCTION",
                "Instrucción de CPU no soportada (Illegal Instruction)",
                "Unsupported CPU instruction (0xC000001D)",
                "El ejecutable intentó usar una instrucción de CPU que este procesador no soporta (ej. build Zen 5 en CPU no-Zen 5, o falta AVX2).",
                "The binary executed an instruction unsupported by this CPU (e.g. Zen 5 build on a non-Zen 5 CPU, or missing AVX2).",
                vec![
                    "Si usas Dagorhir en un CPU que no es AMD Zen 5, descarga la variante Universal.",
                ],
                vec![
                    "If using Dagorhir on a non-Zen 5 CPU, use the Universal build.",
                ],
                false,
            ),
            0xC0000135 => (
                "STATUS_DLL_NOT_FOUND",
                "Falta una librería DLL requerida (DLL Not Found)",
                "Required DLL missing (0xC0000135)",
                "No se encontró una DLL necesaria (D3D12Core.dll, Visual C++ Runtime, SDL3, DLSS o FSR).",
                "A required runtime DLL was not found (D3D12Core.dll, VC++ Runtime, SDL3, DLSS, or FSR).",
                vec![
                    "Usa el botón 'Actualizar port' para descargar/reparar las librerías del port.",
                    "Verifica tener instalado Microsoft Visual C++ Redistributable x64.",
                ],
                vec![
                    "Click 'Update port' to download/repair the port runtimes.",
                    "Make sure Microsoft Visual C++ x64 Redistributable is installed.",
                ],
                false,
            ),
            0xC00000FD => (
                "STATUS_STACK_OVERFLOW",
                "Desbordamiento de pila (Stack Overflow)",
                "Stack overflow (0xC00000FD)",
                "Un hilo del juego o del traductor agotó su pila de ejecución.",
                "A game or compatibility layer thread exhausted its call stack.",
                vec![
                    "Actualiza el port a la última versión y revisa el log abajo para reportar el fallo.",
                ],
                vec![
                    "Update the port to the latest version and check the log below.",
                ],
                false,
            ),
            0xC0000409 => (
                "STATUS_STACK_BUFFER_OVERRUN",
                "Aborto de seguridad del proceso (Fast-Fail 0xC0000409)",
                "Process security abort (STATUS_STACK_BUFFER_OVERRUN)",
                "Un controlador, librería DLSS/FSR o módulo interno abortó abruptamente el proceso.",
                "A driver, DLSS/FSR library, or internal check triggered a fast-fail abort.",
                vec![
                    "Prueba desactivar temporalmente Frame Generation o Ray Reconstruction en Ajustes F10.",
                    "Revisa las últimas líneas del log abajo para ver qué librería falló.",
                ],
                vec![
                    "Try temporarily disabling Frame Generation or Ray Reconstruction in F10 Settings.",
                    "Check the log lines below to see which library failed.",
                ],
                false,
            ),
            0xC0000374 => (
                "STATUS_HEAP_CORRUPTION",
                "Corrupción de memoria dinámica (Heap Corruption)",
                "Heap corruption (0xC0000374)",
                "Se detectó corrupción en el heap de memoria durante la ejecución.",
                "Heap corruption was detected during execution.",
                vec![
                    "Cierra overlays de terceros y prueba actualizar el port.",
                ],
                vec![
                    "Close third-party overlays and update the port.",
                ],
                false,
            ),
            0xC000013A => (
                "STATUS_CONTROL_C_EXIT",
                "Proceso cerrado manualmente (Ctrl+C / Terminado)",
                "Process terminated manually (0xC000013A)",
                "El proceso del port fue interrumpido externamente.",
                "The port process was terminated externally.",
                vec![],
                vec![],
                false,
            ),
            101 => (
                "RUST_PANIC",
                "Error interno del port (Rust Panic — código 101)",
                "Internal port panic (Rust exit code 101)",
                "El runtime del port encontró un error fatal inesperado y se detuvo.",
                "The port runtime hit an unexpected fatal error (Rust panic).",
                vec![
                    "Revisa el extracto del log abajo para ver el mensaje exacto del fallo.",
                    "Si menciona D3D12 / shader heap / device removed, aplica el perfil NVIDIA Shader Heap.",
                ],
                vec![
                    "Check the log snippet below for the exact panic message.",
                    "If it mentions D3D12 / shader heap / device removed, apply the NVIDIA Shader Heap profile.",
                ],
                false,
            ),
            _ => (
                "PORT_EXIT_ERROR",
                "El port cerró con un error inesperado",
                "Port exited with an unexpected error",
                "El ejecutable del port terminó con un código de salida distinto de cero.",
                "The port executable terminated with a non-zero exit code.",
                vec![
                    "Revisa el extracto del log abajo para identificar la causa exacta.",
                    "Prueba actualizar el port o verificar las rutas en Actualizaciones y Rutas.",
                ],
                vec![
                    "Inspect the log excerpt below to identify the exact cause.",
                    "Try updating the port or verifying paths in Updates & Paths.",
                ],
                false,
            ),
        };

    let mut title_es = title_es_base.to_string();
    let mut title_en = title_en_base.to_string();
    let mut detail_es = detail_es_base.to_string();
    let mut detail_en = detail_en_base.to_string();
    let mut tips_es: Vec<String> = tips_es_base.into_iter().map(String::from).collect();
    let mut tips_en: Vec<String> = tips_en_base.into_iter().map(String::from).collect();
    let mut suggest_streamline = false;

    // Enrich diagnosis & tips based on full session log signals
    let has_nv_driver_crash = full_low.contains("nvwgf2umx.dll")
        && (full_low.contains("unhandled exception") || full_low.contains("dxgi.dll"));
    let has_fsr_fg_on = full_low.contains("fsr frame generation: on")
        || full_low.contains("frame_generator=fsr");
    let has_missing_streamline = full_low.contains("streamline: not set up")
        || full_low.contains("frame generation by dlss not there")
        || full_low.contains("sl.interposer.dll");

    if has_nv_driver_crash {
        title_es = "Crash del controlador NVIDIA Direct3D 12 (nvwgf2umx.dll)".to_string();
        title_en = "NVIDIA Direct3D 12 Driver Crash (nvwgf2umx.dll)".to_string();
        detail_es = "El driver gráfico de NVIDIA (nvwgf2umx.dll) falló durante la presentación de cuadros (DXGI Present) con un acceso inválido a memoria (0xC0000005).".to_string();
        detail_en = "The NVIDIA graphics driver (nvwgf2umx.dll) crashed during DXGI frame presentation with an access violation (0xC0000005).".to_string();

        if has_fsr_fg_on {
            tips_es.insert(0, "FSR Frame Generation en GPU NVIDIA suele provocar crashes en nvwgf2umx.dll: instala NVIDIA Streamline (botón abajo) y cambia 'Generador de cuadros' a NVIDIA DLSS, o desactiva Frame Generation.".to_string());
            tips_en.insert(0, "AMD FSR Frame Generation on NVIDIA GPUs can crash nvwgf2umx.dll during Present: install NVIDIA Streamline (button below) and switch 'Frame Generator' to NVIDIA DLSS, or turn Frame Generation Off.".to_string());
        }
        if let Some(vram_mib) = parse_kv_u64(&full_low, "vram_mib=") {
            if vram_mib <= 9000 && (full_low.contains("3840x2160") || full_low.contains("width=3840")) {
                let gb = (vram_mib as f64) / 1024.0;
                tips_es.insert(0, format!("Estás corriendo a 4K (3840×2160) en una GPU de {:.0} GB de VRAM: baja la resolución a 1080p (1920×1080) o 1440p (2560×1440) para evitar saturar la memoria gráfica.", gb));
                tips_en.insert(0, format!("Running at 4K (3840×2160) on an {:.0} GB VRAM GPU exhausts video memory: lower resolution to 1080p (1920×1080) or 1440p (2560×1440).", gb));
            }
        }
        tips_es.push("Cierra overlays externos (MSI Afterburner/RTSS, Discord overlay, NVIDIA App) y actualiza el driver de NVIDIA.".to_string());
        tips_en.push("Close third-party overlays (MSI Afterburner/RTSS, Discord overlay, NVIDIA App) and update your NVIDIA driver.".to_string());
    }

    if has_missing_streamline && port_id == "vodka" {
        suggest_streamline = true;
        tips_es.insert(0, "Falta NVIDIA Streamline (sl.interposer.dll): haz clic en 'Instalar NVIDIA Streamline + Runtimes' abajo para activar DLSS Frame Generation nativo.".to_string());
        tips_en.insert(0, "NVIDIA Streamline (sl.interposer.dll) is missing: click 'Install NVIDIA Streamline + Runtimes' below to enable native DLSS Frame Generation.".to_string());
    }

    if let Some(swap_free_kb) = parse_breakpad_u64(&full_low, "system.memory.swap.free") {
        if swap_free_kb < 4_194_304 {
            let gb = (swap_free_kb as f64) / 1_048_576.0;
            tips_es.insert(0, format!("Memoria virtual/pagefile casi agotada ({:.1} GB libres): aumenta el archivo de paginación de Windows a 32 GB (32768 MB) y cierra navegadores/apps en segundo plano.", gb));
            tips_en.insert(0, format!("Windows virtual memory / pagefile was nearly exhausted ({:.1} GB free): increase Windows pagefile to 32 GB (32768 MB) and close background apps.", gb));
        }
    } else if low_tail.contains("out of memory") || low_tail.contains("pagefile") || low_tail.contains("commit") {
        tips_es.insert(0, "El log indica falta de memoria/pagefile: amplía el archivo de paginación de Windows a 32 GB o reduce VRAM.".to_string());
        tips_en.insert(0, "The log reports low memory/pagefile: increase Windows pagefile to 32 GB or lower VRAM usage.".to_string());
    }

    if full_low.contains("submit.backtrace.io") {
        tips_es.push("Activa 'Bloquear salida a internet (Firewall)' en la pestaña Jugar para evitar que el juego intente subir reportes de crash.".to_string());
        tips_en.push("Enable 'Block outbound internet (Firewall)' on the Play tab to keep the title offline and prevent crash dump uploads.".to_string());
    }

    if low_tail.contains("nvprofile") || low_tail.contains("shader heap") || low_tail.contains("device_removed") || low_tail.contains("887a0005") {
        suggest_nv = true;
    }
    if low_tail.contains("nvngx_dlssd") || low_tail.contains("ray reconstruction") {
        tips_es.insert(0, "El log menciona Ray Reconstruction / nvngx_dlssd.dll: desactívalo en F10 o descarga los runtimes.".to_string());
        tips_en.insert(0, "The log mentions Ray Reconstruction / nvngx_dlssd.dll: disable it in F10 or download runtimes.".to_string());
    }

    TranslatedExitError {
        exit_code,
        hex_code,
        symbolic: symbolic.to_string(),
        title_es,
        title_en,
        detail_es,
        detail_en,
        tips_es,
        tips_en,
        suggest_nvprofile: suggest_nv,
        suggest_streamline,
        log_path: log_path.to_string_lossy().to_string(),
        log_tail,
    }
}

#[allow(dead_code)]
pub fn extract_log_highlights(log_path: &Path) -> String {
    let Ok(raw) = fs::read_to_string(log_path) else {
        return String::new();
    };
    extract_log_highlights_from_str(&strip_ansi(&raw))
}

fn extract_log_highlights_from_str(clean: &str) -> String {
    let lines: Vec<&str> = clean.lines().filter(|l| !l.trim().is_empty()).collect();
    if lines.is_empty() {
        return String::new();
    }
    // Search last 140 lines so exceptions printed before Breakpad dump (~40 lines) are always captured
    let mut picked: Vec<&str> = Vec::new();
    let tail_start = lines.len().saturating_sub(140);
    for &line in &lines[tail_start..] {
        let low = line.to_ascii_lowercase();
        if low.contains("unhandled exception")
            || low.contains("first-chance exception")
            || low.contains("nvwgf2umx")
            || low.contains("error")
            || low.contains("panic")
            || low.contains("fatal")
            || low.contains("dxgi")
            || low.contains("device_removed")
            || low.contains("failed")
            || low.contains("shader heap")
            || low.contains("streamline: not set up")
            || low.contains("system.memory.swap.free")
            || low.contains("warn")
        {
            picked.push(line);
        }
    }
    let slice: Vec<&str> = if picked.len() >= 2 {
        picked
            .into_iter()
            .rev()
            .take(14)
            .collect::<Vec<_>>()
            .into_iter()
            .rev()
            .collect()
    } else {
        lines
            .into_iter()
            .rev()
            .take(14)
            .collect::<Vec<_>>()
            .into_iter()
            .rev()
            .collect()
    };
    slice.join("\n")
}

/// Apply the NVIDIA Shader Heap driver profile (elevated via UAC) for the selected port.
pub fn apply_nvidia_shader_heap(port_id: &str, port_root: &str) -> Result<String, String> {
    if port_root.is_empty() {
        return Err("Port folder is not configured.".to_string());
    }
    let exe = get_port_exe(port_id, port_root);
    if !exe.is_file() {
        return Err(format!("Port executable not found: {}", exe.display()));
    }

    let safe_exe = exe.to_string_lossy().replace('\'', "''");
    let ps_inner = match port_id {
        "vodka" => format!("& '{safe_exe}' nvprofile; exit $LASTEXITCODE"),
        "darner" | "dagorhir" | "cnf" => {
            format!("& '{safe_exe}' nv-profile --mb 2048; exit $LASTEXITCODE")
        }
        "gimzzy" => {
            let nv_script = Path::new(port_root).join("bin").join("nvidia-profile.ps1");
            if nv_script.is_file() {
                let s = nv_script.to_string_lossy().replace('\'', "''");
                format!("& powershell.exe -NoProfile -ExecutionPolicy Bypass -File '{s}'; exit $LASTEXITCODE")
            } else {
                format!("& '{safe_exe}' nv-profile --mb 2048; exit $LASTEXITCODE")
            }
        }
        _ => format!("& '{safe_exe}' nvprofile; exit $LASTEXITCODE"),
    };

    let utf16: Vec<u8> = ps_inner
        .encode_utf16()
        .flat_map(|u| u.to_le_bytes())
        .collect();
    let encoded = crate::launcher::base64_encode_pub(&utf16);
    let wrapper = format!(
        "$p = Start-Process -FilePath 'powershell.exe' -ArgumentList '-NoProfile -EncodedCommand {encoded}' -Verb RunAs -WindowStyle Hidden -PassThru -Wait; exit $p.ExitCode"
    );

    let st = Command::new("powershell.exe")
        .args(["-NoProfile", "-Command", &wrapper])
        .creation_flags(CREATE_NO_WINDOW)
        .status()
        .map_err(|e| format!("Failed requesting administrator elevation: {}", e))?;

    let code = st.code().unwrap_or(1);
    // vodka nvprofile: 0 = set, 3 = already set / nothing to do
    if code == 0 || code == 3 {
        Ok("NVIDIA Shader Heap profile applied successfully.".to_string())
    } else {
        Err(format!(
            "NVIDIA profile command returned exit code {} (UAC cancelled or no NVIDIA GPU).",
            code
        ))
    }
}

/// Returns true if the NVIDIA driver DLL (nvapi64.dll) is present on Windows.
pub fn has_nvidia_driver() -> bool {
    let sys_root = std::env::var_os("SystemRoot").unwrap_or_else(|| "C:\\Windows".into());
    Path::new(&sys_root)
        .join("System32")
        .join("nvapi64.dll")
        .is_file()
}

/// Silently sets Windows per-app Graphics Preference to High Performance (dedicated GPU: GpuPreference=2;)
/// under HKCU\Software\Microsoft\DirectX\UserGpuPreferences. Requires NO admin rights.
/// Returns Ok(true) if newly written/updated, Ok(false) if already configured.
pub fn ensure_high_perf_gpu_preference(exe: &Path) -> Result<bool, String> {
    let exe_str = exe.to_string_lossy().to_string();
    if exe_str.is_empty() {
        return Ok(false);
    }

    unsafe {
        #[link(name = "advapi32")]
        extern "system" {
            fn RegCreateKeyExW(
                hkey: isize,
                lp_sub_key: *const u16,
                reserved: u32,
                lp_class: *const u16,
                dw_options: u32,
                sam_desired: u32,
                lp_security_attributes: *const std::ffi::c_void,
                phk_result: *mut isize,
                lpdw_disposition: *mut u32,
            ) -> i32;
            fn RegQueryValueExW(
                hkey: isize,
                lp_value_name: *const u16,
                lp_reserved: *const u32,
                lp_type: *mut u32,
                lp_data: *mut u8,
                lpcb_data: *mut u32,
            ) -> i32;
            fn RegSetValueExW(
                hkey: isize,
                lp_value_name: *const u16,
                reserved: u32,
                dw_type: u32,
                lp_data: *const u8,
                cb_data: u32,
            ) -> i32;
            fn RegCloseKey(hkey: isize) -> i32;
        }

        const HKEY_CURRENT_USER: isize = -2147483647i32 as isize;
        const KEY_READ_WRITE: u32 = 0x20019 | 0x20006;
        const REG_SZ: u32 = 1;

        let sub: Vec<u16> = "Software\\Microsoft\\DirectX\\UserGpuPreferences\0"
            .encode_utf16()
            .collect();
        let val_name: Vec<u16> = format!("{}\0", exe_str).encode_utf16().collect();

        let mut hkey: isize = 0;
        let rc = RegCreateKeyExW(
            HKEY_CURRENT_USER,
            sub.as_ptr(),
            0,
            std::ptr::null(),
            0,
            KEY_READ_WRITE,
            std::ptr::null(),
            &mut hkey,
            std::ptr::null_mut(),
        );
        if rc != 0 {
            return Err(format!("RegCreateKeyExW failed ({})", rc));
        }

        // Check existing value
        let mut buf = [0u16; 512];
        let mut cb = (buf.len() * 2) as u32;
        let mut rtype = 0u32;
        let qrc = RegQueryValueExW(
            hkey,
            val_name.as_ptr(),
            std::ptr::null(),
            &mut rtype,
            buf.as_mut_ptr() as *mut u8,
            &mut cb,
        );
        let existing = if qrc == 0 && rtype == REG_SZ && cb >= 2 {
            let len = (cb as usize / 2).saturating_sub(1);
            String::from_utf16_lossy(&buf[..len])
        } else {
            String::new()
        };

        if existing.contains("GpuPreference=2;") {
            RegCloseKey(hkey);
            return Ok(false);
        }

        let new_val = if existing.is_empty() {
            "GpuPreference=2;".to_string()
        } else if existing.contains("GpuPreference=") {
            // Replace existing GpuPreference=X;
            let parts: Vec<String> = existing
                .split(';')
                .filter(|p| !p.is_empty())
                .map(|p| {
                    if p.starts_with("GpuPreference=") {
                        "GpuPreference=2".to_string()
                    } else {
                        p.to_string()
                    }
                })
                .collect();
            format!("{};", parts.join(";"))
        } else {
            let trimmed = existing.trim_end_matches(';');
            format!("{};GpuPreference=2;", trimmed)
        };

        let wide: Vec<u16> = format!("{}\0", new_val).encode_utf16().collect();
        let src = RegSetValueExW(
            hkey,
            val_name.as_ptr(),
            0,
            REG_SZ,
            wide.as_ptr() as *const u8,
            (wide.len() * 2) as u32,
        );
        RegCloseKey(hkey);
        if src != 0 {
            return Err(format!("RegSetValueExW failed ({})", src));
        }
        Ok(true)
    }
}

/// Fast non-elevated check whether the NVIDIA Shader Heap profile is already set for this port.
pub fn is_nvidia_shader_heap_configured(port_id: &str, port_root: &str) -> bool {
    if !has_nvidia_driver() {
        return true;
    }
    let exe = get_port_exe(port_id, port_root);
    if !exe.is_file() {
        return true;
    }

    match port_id {
        "vodka" => {
            // vodka.exe nvprofile returns 0 (set) or 3 (already set / nothing to do); 2 means needs admin
            Command::new(&exe)
                .arg("nvprofile")
                .creation_flags(CREATE_NO_WINDOW)
                .output()
                .map(|o| matches!(o.status.code(), Some(0) | Some(3)))
                .unwrap_or(true)
        }
        "gimzzy" => {
            let nv_script = Path::new(port_root).join("bin").join("nvidia-profile.ps1");
            if !nv_script.is_file() {
                return true;
            }
            Command::new("powershell.exe")
                .args([
                    "-NoProfile",
                    "-ExecutionPolicy",
                    "Bypass",
                    "-File",
                    &nv_script.to_string_lossy(),
                    "-Status",
                ])
                .creation_flags(CREATE_NO_WINDOW)
                .status()
                .map(|s| s.success())
                .unwrap_or(true)
        }
        "darner" | "dagorhir" | "cnf" => {
            // `nv-profile` without flags prints current status cleanly without admin
            match Command::new(&exe)
                .arg("nv-profile")
                .creation_flags(CREATE_NO_WINDOW)
                .output()
            {
                Ok(out) => {
                    let combined = format!(
                        "{}\n{}",
                        String::from_utf8_lossy(&out.stdout),
                        String::from_utf8_lossy(&out.stderr)
                    )
                    .to_ascii_lowercase();
                    combined.contains("0x80000000")
                        || combined.contains("0x40000000")
                        || combined.contains("2048 mib")
                        || combined.contains("1024 mib")
                        || combined.contains("2048 mb")
                        || combined.contains("nothing to do")
                        || combined.contains("not an nvidia")
                }
                Err(_) => true,
            }
        }
        _ => true,
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct FirstLaunchSetupResult {
    pub exe_key: String,
    pub gpu_pref_applied: bool,
    pub nv_profile_applied: bool,
    pub nv_profile_ready: bool,
    pub note: String,
}

/// Ensures dedicated GPU preference (no admin) and NVIDIA Shader Heap profile (UAC only once if missing)
/// are configured before first launch of a port executable.
pub fn ensure_first_launch_setup<F>(
    port_id: &str,
    port_root: &str,
    already_marked: bool,
    mut on_status: F,
) -> FirstLaunchSetupResult
where
    F: FnMut(&str),
{
    let exe = get_port_exe(port_id, port_root);
    let exe_key = exe.to_string_lossy().to_ascii_lowercase();
    let mut res = FirstLaunchSetupResult {
        exe_key,
        gpu_pref_applied: false,
        nv_profile_applied: false,
        nv_profile_ready: true,
        note: String::new(),
    };

    if already_marked || !exe.is_file() {
        return res;
    }

    // 1. High-Performance Dedicated GPU preference (silent, instant, no UAC)
    if let Ok(changed) = ensure_high_perf_gpu_preference(&exe) {
        res.gpu_pref_applied = changed;
    }

    // 2. NVIDIA Shader Heap driver profile (only on NVIDIA PCs & only if not already set!)
    if has_nvidia_driver() && !is_nvidia_shader_heap_configured(port_id, port_root) {
        on_status("Applying required NVIDIA Shader Heap profile (first-time setup, accept UAC)...");
        match apply_nvidia_shader_heap(port_id, port_root) {
            Ok(_) => {
                res.nv_profile_applied = true;
                res.nv_profile_ready = true;
            }
            Err(e) => {
                // Do not block launching if user declined UAC, just record warning & don't mark done
                res.nv_profile_ready = false;
                res.note = e;
            }
        }
    }

    res
}

/// On NVIDIA GPUs launching VODKA, ensures `streamline\sl.interposer.dll` (and Universal MFG-Unlocker)
/// are installed via VODKA's `scripts\get-runtimes.ps1` if missing. Fast no-op (< 1 ms) once present.
pub fn ensure_vodka_streamline_on_nvidia<F>(
    port_id: &str,
    port_root: &str,
    mut on_status: F,
) -> bool
where
    F: FnMut(&str),
{
    if port_id != "vodka" || port_root.is_empty() || !has_nvidia_driver() {
        return false;
    }
    let root = Path::new(port_root);
    let sl_dll = root.join("streamline").join("sl.interposer.dll");
    if sl_dll.is_file() {
        return false;
    }
    let rt_script = root.join("scripts").join("get-runtimes.ps1");
    if !rt_script.is_file() {
        return false;
    }
    on_status("Installing NVIDIA Streamline + MFG runtimes for DLSS Frame Generation (first-time setup)...");
    crate::updater::run_vodka_get_runtimes(root, &["Streamline", "MFG"]).is_ok()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn strips_ansi_codes_cleanly() {
        let s = "\x1b[2m2026-12-14T22:30:28Z\x1b[0m \x1b[32m INFO\x1b[0m host device";
        assert_eq!(strip_ansi(s), "2026-12-14T22:30:28Z  INFO host device");
    }

    #[test]
    fn diagnoses_nvidia_fsr_4k_swap_streamline_crash() {
        let tmp = std::env::temp_dir().join("viceports_test_vodka_crash.log");
        let sample = concat!(
            "\x1b[2m2026-12-14T22:30:28Z\x1b[0m \x1b[32m INFO\x1b[0m host device: selected hardware adapter name=\"NVIDIA GeForce RTX 4060 Ti\" vram_mib=7939\n",
            "\x1b[2m2026-12-14T22:30:28Z\x1b[0m \x1b[32m INFO\x1b[0m Streamline: not set up (no C:\\vodka\\streamline\\sl.interposer.dll); no DLSS frame generation\n",
            "resolution     the title's output size this run: 3840x2160 from LARP_RESOLUTION\n",
            "\x1b[2m2026-12-14T22:30:31Z\x1b[0m \x1b[32m INFO\x1b[0m FSR frame generation: on, 1 generated to each frame of the title (2x)\n",
            "larp: unhandled exception 0xc0000005 at nvwgf2umx.dll+0xb16efc (read 0x650000001ad: nothing mapped there)\n",
            "  #0  nvwgf2umx.dll+0xb16efc\n",
            "  #15 dxgi.dll+0x4f7a\n",
            "BacktraceBreakpad: parameter `system.memory.swap.free`, value: `1435796`\n",
            "BacktraceBreakpad: URL: https://submit.backtrace.io/paradise/minidump\n"
        );
        fs::write(&tmp, sample).unwrap();
        let res = translate_exit_code(-1073741819, "vodka", &tmp);
        let _ = fs::remove_file(&tmp);

        assert_eq!(res.hex_code, "0xC0000005");
        assert!(res.title_es.contains("nvwgf2umx.dll"));
        assert!(res.suggest_streamline);
        assert!(!res.log_tail.contains('\x1b'));
        assert!(res.log_tail.contains("nvwgf2umx.dll+0xb16efc"));
        assert!(res.tips_es.iter().any(|t| t.contains("1.4 GB")));
        assert!(res.tips_es.iter().any(|t| t.contains("Streamline")));
        assert!(res.tips_es.iter().any(|t| t.contains("4K")));
        assert!(res.tips_es.iter().any(|t| t.contains("Firewall")));
    }
}
