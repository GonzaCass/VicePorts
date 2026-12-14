// ============================================================
// VICE PORTS v2.0.0 — Frontend Controller (EN / ES Bilingual)
// ============================================================

const PORT_ORDER = ["vodka", "darner", "dagorhir", "gimzzy", "cnf"];
const PORT_NAMES = {
  vodka: "VODKA",
  darner: "DARNER",
  dagorhir: "DAGORHIR",
  gimzzy: "GIMZZY",
  cnf: "CNF / LarpCity",
};

// ---------- IPC Bridge ----------
let ipcSeq = 1;
const ipcPending = new Map();

window.__vpResolve = (id, resp) => {
  const entry = ipcPending.get(id);
  if (!entry) return;
  ipcPending.delete(id);
  if (resp.ok) entry.resolve(resp.data);
  else entry.reject(new Error(resp.error || "Unknown error"));
};

function invoke(cmd, payload = {}) {
  return new Promise((resolve, reject) => {
    const id = ipcSeq++;
    ipcPending.set(id, { resolve, reject });
    window.ipc.postMessage(JSON.stringify({ id, cmd, payload }));
  });
}

// ---------- Translations (ES / EN) ----------
const I18N = {
  es: {
    checkUpdates: "Buscar actualizaciones",
    recommended: "Recomendado",
    tabPlay: "Jugar y Presets",
    tabF10: "Ajustes F10",
    tabControls: "Teclado y Mouse",
    tabSaves: "Partidas Guardadas",
    tabUpdates: "Actualizaciones y Rutas",
    installUpdate: "Actualizar ahora",
    monitorDetectedTitle: "Monitor detectado",
    useMonitorRes: "Usar",
    primary: "Principal",
    presetsTitle: "Presets gráficos",
    presetsSubtitle: "Aplica perfiles listos para usar que ajustan consola, escalado y parámetros F10 sin cambiar tu resolución.",
    saveCustomPreset: "+ Guardar preset actual",
    quickConfigTitle: "Configuración principal",
    openAllF10: "Ver todos los ajustes F10 →",
    lblResolution: "Resolución",
    lblCustomRes: "Resolución personalizada (Ancho x Alto)",
    lblConsole: "Perfil de consola",
    lblDisplay: "Modo de pantalla",
    lblFps: "Límite de FPS base",
    lblUpscaler: "Upscaler",
    lblUpscalerMode: "Calidad de escalado",
    lblFrameGen: "Frame Generation",
    lblFrameGenerator: "Generador de cuadros",
    lblReflex: "NVIDIA Reflex",
    lblStreamBudget: "Presupuesto VRAM Streaming (MB)",
    borderless: "Sin bordes (Borderless)",
    windowed: "Ventana (Windowed)",
    chkOffline: "Bloquear salida a internet (Firewall)",
    chkSkipIntro: "Saltar intros (-skipToIIS)",
    chkUltrawide: "Ultrawide (VI-Ultrawide)",
    chkAutoBackup: "Backup automático al jugar",
    btnPlay: "JUGAR CON",
    btnUpdatePort: "Actualizar port",
    btnDownloadPort: "Descargar port",
    btnQuickBackup: "Backup de partidas",
    btnOpenSaves: "Abrir partidas",
    searchF10Placeholder: "Buscar cualquier ajuste F10 (ej. shadows, dlss, vignette, water, fov...)",
    onlyModified: "Solo modificados",
    reloadIni: "Recargar settings.ini",
    resetAllF10: "Restaurar defaults",
    saveActionsTitle: "Gestión de partidas guardadas",
    openBackupsFolder: "Abrir carpeta de backups",
    backupLabelPlaceholder: "Etiqueta opcional del backup (ej. Antes de misión 5)",
    includeStorage: "Incluir storage",
    includeIni: "Incluir settings.ini",
    createBackup: "Crear Backup",
    exportSaves: "Exportar a ZIP",
    importSaves: "Importar desde ZIP",
    transferTo: "Copiar a:",
    transferNow: "Transferir",
    backupHistoryTitle: "Historial de Backups",
    backupHistorySubtitle: "Cada restauración o importación crea primero un backup de seguridad automático.",
    allPorts: "Todos los ports",
    launcherUpdatesTitle: "Actualizaciones de Vice Ports",
    checkNow: "Comprobar ahora",
    openRepo: "Ver en GitHub",
    autoCheckLauncher: "Comprobar actualizaciones del launcher al iniciar",
    autoCheckPorts: "Comprobar actualizaciones de ports instalados al iniciar",
    autoSetupOnLaunch: "Aplicar ajustes requeridos de GPU / NVIDIA Shader Heap la primera vez al jugar",
    portsUpdatesTitle: "Ports instalados y rutas",
    portsUpdatesSubtitle: "Las actualizaciones verifican SHA-256 y Windows Defender conservando partidas y caché.",
    checkAllPorts: "Comprobar todos los ports",
    gameExeLabel: "Juego (game_scarlett_master.exe)",
    browseGame: "Buscar juego",
    openFolder: "Abrir carpeta",
    saveCustomPresetTitle: "Guardar preset personalizado",
    saveCustomPresetDesc: "Guardará tu consola, FPS, upscaler, frame gen y todos los ajustes F10 actuales (sin cambiar tu resolución).",
    cancel: "Cancelar",
    save: "Guardar",
    notDetected: "Sin detectar",
    detected: "Detectado",
    updateAvailable: "Disponible",
    upToDate: "Al día",
    checking: "Comprobando...",
    restore: "Restaurar",
    delete: "Eliminar",
    noBackupsYet: "Todavía no hay backups guardados. Crea el primero arriba.",
    noSavesFound: "Sin partidas",
    filesLabel: "archivos",
    autoBadge: "AUTO",
    manualBadge: "MANUAL",
    choosePortDir: "Elegir carpeta",
    chooseDataDir: "Carpeta Data",
    chooseCacheDir: "Carpeta Caché",
    catAll: "Todos",
    catDisplay: "Pantalla y Escalado",
    catPostfx: "Cámara, HUD y Post-FX",
    catWorld: "Mundo y Población",
    catRt: "Ray Tracing y Sombras",
    catLighting: "Iluminación y Volumetría",
    catWater: "Agua, Vegetación y Geometría",
    catEngine: "Texturas y Motor",
    liveTag: "En vivo",
    restartTag: "Al reiniciar",
    readyStatus: "Listo. Los ajustes F10 se sincronizan automáticamente con settings.ini.",
    runningGame: "Ejecutando",
    restartingGame: "Reiniciando el juego (F10 Restart)...",
    gameClosedOk: "Juego cerrado. Ajustes F10 sincronizados desde settings.ini.",
    gameClosedErr: "El port cerró con código",
    launcherUpToDate: "Vice Ports está actualizado",
    launcherUpdateReady: "Nueva versión de Vice Ports disponible",
    originalRes: "Original (del juego)",
    customResOption: "Personalizada...",
    monitorResPrefix: "Monitor",
    noGameSelected: "Selecciona game_scarlett_master.exe para empezar.",
    noPortSelected: "Port sin detectar. Puedes buscar su carpeta o descargarlo.",
    confirmResetF10: "¿Restaurar todos los ajustes F10 de este port a default?",
    confirmRestore: "¿Restaurar este backup en {port}? Se creará antes un backup automático de seguridad.",
    confirmTransfer: "¿Copiar las partidas de {from} hacia {to}? Se hará un backup de seguridad del destino antes.",
    confirmDeleteBackup: "¿Eliminar este backup permanentemente?",
    iniSyncedTo: "Sincronizado con",
    customBadge: "PROPIO",
    logExcerptLabel: "Últimas líneas del log",
    applyNvProfile: "Aplicar perfil NVIDIA Shader Heap (Admin)",
    nvProfileShort: "NVIDIA Shader Heap",
    installRuntimesBtn: "Instalar NVIDIA Streamline + Runtimes",
    runtimesShort: "Runtimes (DLSS/Streamline)",
    runtimesInstalledOk: "Runtimes verificados e instalados (D3D12, DLSS, Streamline, MFG, FSR, SDL3).",
    openFullLog: "Abrir log completo",
    openLogShort: "Ver log",
    close: "Cerrar",
    nvAppliedOk: "Perfil NVIDIA Shader Heap aplicado correctamente.",
    kmLayoutTitle: "Mapa visual de Teclado y Mouse",
    reloadControls: "Recargar archivo",
    resetControls: "Restaurar controles",
    kmCatMove: "Movimiento",
    kmCatCombat: "Combate / Acción",
    kmCatVehicle: "Vehículos / Aviones",
    kmCatDpad: "D-Pad / Cámara",
    kmCatSys: "Menú / Hotkeys",
    kmHoverHint: "Haz clic en cualquier tecla o botón del mouse para editar su acción.",
    hkF5: "A pie",
    hkF6: "Cursor",
    hkF7: "1.ª Persona",
    hkF8: "Auto-centro",
    hkF9: "Rendimiento",
    hkF10: "Menú ajustes",
    hkSens: "Sensibilidad",
    hkFs: "Pantalla completa",
    kmMouseTitle: "Sensibilidad, Mouse y Conducción",
    kmMouseSubtitle: "En VODKA los cambios en bindings.ini se recargan en vivo dentro del juego.",
    searchKmPlaceholder: "Buscar acción o tecla (ej. disparar, cubrirse, Shift, Mouse2, freno...)",
    capturePrompt: "Presiona cualquier tecla o haz clic con el botón del mouse que quieras asignar.",
    captureWaiting: "Esperando tecla o botón del mouse...",
    clearBind: "Quitar tecla",
    confirmResetControls: "¿Restaurar todos los controles de teclado y mouse a los valores predeterminados de este port?",
    controlsSaved: "Controles guardados",
    controlsResetOk: "Controles restaurados a los valores predeterminados.",
    adminReqBadge: "CARPETA PROTEGIDA",
    adminUpdateTitle: "Se necesitan permisos de Administrador para actualizar",
    adminUpdateDesc: "Windows bloqueó la escritura en la carpeta donde está VicePorts.exe (Acceso denegado). Podés relanzar Vice Ports como Administrador para actualizar automáticamente, o descargar el archivo y reemplazarlo manualmente.",
    adminAlreadyElevatedDesc: "Incluso con permisos de Administrador Windows no permitió escribir en esta carpeta (solo lectura o bloqueada). Descargá el nuevo VicePorts.exe y reemplazalo manualmente cerrando el launcher primero.",
    relaunchAsAdminBtn: "Relanzar como Administrador y actualizar",
    downloadManualReplaceBtn: "Descargar para reemplazar manualmente",
    adminUacCancelled: "No se otorgaron permisos de Administrador. Podés usar 'Descargar para reemplazar manualmente': cerrá Vice Ports y pegá el nuevo VicePorts.exe sobre el actual.",
    manualReplaceReady: "Listo: se descargó y verificó el nuevo VicePorts.exe. Cerrá Vice Ports y reemplazá el archivo actual en la carpeta abierta.",
  },
  en: {
    checkUpdates: "Check updates",
    recommended: "Recommended",
    tabPlay: "Play & Presets",
    tabF10: "F10 Settings",
    tabControls: "Keyboard & Mouse",
    tabSaves: "Save Manager",
    tabUpdates: "Updates & Paths",
    installUpdate: "Update now",
    monitorDetectedTitle: "Detected Display",
    useMonitorRes: "Use",
    primary: "Primary",
    presetsTitle: "Graphics Presets",
    presetsSubtitle: "Apply curated profiles adjusting console mode, upscaling and F10 parameters without changing your resolution.",
    saveCustomPreset: "+ Save current preset",
    quickConfigTitle: "Core Configuration",
    openAllF10: "Browse all F10 settings →",
    lblResolution: "Resolution",
    lblCustomRes: "Custom Resolution (Width x Height)",
    lblConsole: "Console Profile",
    lblDisplay: "Display Mode",
    lblFps: "Base Frame-Rate Cap",
    lblUpscaler: "Upscaler",
    lblUpscalerMode: "Upscaler Quality",
    lblFrameGen: "Frame Generation",
    lblFrameGenerator: "Frame Generator",
    lblReflex: "NVIDIA Reflex",
    lblStreamBudget: "Streaming VRAM Budget (MB)",
    borderless: "Borderless",
    windowed: "Windowed",
    chkOffline: "Block outbound internet (Firewall)",
    chkSkipIntro: "Skip intro movies (-skipToIIS)",
    chkUltrawide: "Ultrawide (VI-Ultrawide)",
    chkAutoBackup: "Auto-backup saves on launch",
    btnPlay: "PLAY WITH",
    btnUpdatePort: "Update port",
    btnDownloadPort: "Download port",
    btnQuickBackup: "Backup saves",
    btnOpenSaves: "Open saves",
    searchF10Placeholder: "Search any F10 setting (e.g. shadows, dlss, vignette, water, fov...)",
    onlyModified: "Modified only",
    reloadIni: "Reload settings.ini",
    resetAllF10: "Reset to defaults",
    saveActionsTitle: "Save Game Management",
    openBackupsFolder: "Open backups folder",
    backupLabelPlaceholder: "Optional backup label (e.g. Before mission 5)",
    includeStorage: "Include storage",
    includeIni: "Include settings.ini",
    createBackup: "Create Backup",
    exportSaves: "Export to ZIP",
    importSaves: "Import from ZIP",
    transferTo: "Copy to:",
    transferNow: "Transfer",
    backupHistoryTitle: "Backup History",
    backupHistorySubtitle: "Every restore or import automatically creates a safety backup first.",
    allPorts: "All ports",
    launcherUpdatesTitle: "Vice Ports Auto-Updater",
    checkNow: "Check now",
    openRepo: "View on GitHub",
    autoCheckLauncher: "Automatically check launcher updates on startup",
    autoCheckPorts: "Automatically check installed port updates on startup",
    autoSetupOnLaunch: "Auto-configure dedicated GPU & NVIDIA Shader Heap on first launch",
    portsUpdatesTitle: "Installed Ports & Paths",
    portsUpdatesSubtitle: "Updates verify SHA-256 and Windows Defender while preserving saves & cache.",
    checkAllPorts: "Check all ports",
    gameExeLabel: "Game (game_scarlett_master.exe)",
    browseGame: "Browse game",
    openFolder: "Open folder",
    saveCustomPresetTitle: "Save Custom Preset",
    saveCustomPresetDesc: "Saves your current console profile, FPS, upscaler, frame gen and all F10 settings (without changing your resolution).",
    cancel: "Cancel",
    save: "Save",
    notDetected: "Not detected",
    detected: "Detected",
    updateAvailable: "Available",
    upToDate: "Up to date",
    checking: "Checking...",
    restore: "Restore",
    delete: "Delete",
    noBackupsYet: "No backups saved yet. Create your first snapshot above.",
    noSavesFound: "No saves",
    filesLabel: "files",
    autoBadge: "AUTO",
    manualBadge: "MANUAL",
    choosePortDir: "Pick folder",
    chooseDataDir: "Data folder",
    chooseCacheDir: "Cache folder",
    catAll: "All",
    catDisplay: "Display & Upscaling",
    catPostfx: "Camera, HUD & Post-FX",
    catWorld: "World & Population",
    catRt: "Ray Tracing & Shadows",
    catLighting: "Lighting & Volumetrics",
    catWater: "Water, Foliage & Geometry",
    catEngine: "Textures & Engine",
    liveTag: "Live",
    restartTag: "Restart",
    readyStatus: "Ready. F10 settings stay synced with settings.ini.",
    runningGame: "Running",
    restartingGame: "Restarting game (F10 Restart)...",
    gameClosedOk: "Game exited. F10 settings synced back from settings.ini.",
    gameClosedErr: "Port exited with code",
    launcherUpToDate: "Vice Ports is up to date",
    launcherUpdateReady: "New Vice Ports release available",
    originalRes: "Original (game default)",
    customResOption: "Custom...",
    monitorResPrefix: "Monitor",
    noGameSelected: "Select game_scarlett_master.exe to get started.",
    noPortSelected: "Port not detected. Browse its folder or download it.",
    confirmResetF10: "Reset all F10 settings for this port back to default?",
    confirmRestore: "Restore this backup into {port}? An automatic safety backup will be created first.",
    confirmTransfer: "Copy saves from {from} to {to}? A safety backup of the destination will be created first.",
    confirmDeleteBackup: "Permanently delete this backup?",
    iniSyncedTo: "Synced with",
    customBadge: "CUSTOM",
    logExcerptLabel: "Recent log lines",
    applyNvProfile: "Apply NVIDIA Shader Heap Profile (Admin)",
    nvProfileShort: "NVIDIA Shader Heap",
    installRuntimesBtn: "Install NVIDIA Streamline + Runtimes",
    runtimesShort: "Runtimes (DLSS/Streamline)",
    runtimesInstalledOk: "Runtimes verified & installed (D3D12, DLSS, Streamline, MFG, FSR, SDL3).",
    openFullLog: "Open full log",
    openLogShort: "View log",
    close: "Close",
    nvAppliedOk: "NVIDIA Shader Heap profile applied successfully.",
    kmLayoutTitle: "Visual Keyboard & Mouse Layout",
    reloadControls: "Reload file",
    resetControls: "Reset controls",
    kmCatMove: "Movement",
    kmCatCombat: "Combat / Action",
    kmCatVehicle: "Vehicles / Aircraft",
    kmCatDpad: "D-Pad / Camera",
    kmCatSys: "Menus / Hotkeys",
    kmHoverHint: "Click any key or mouse button to jump to or rebind its action.",
    hkF5: "On-Foot",
    hkF6: "Cursor",
    hkF7: "1st Person",
    hkF8: "Auto-center",
    hkF9: "Perf HUD",
    hkF10: "Settings",
    hkSens: "Sensitivity",
    hkFs: "Fullscreen",
    kmMouseTitle: "Sensitivity, Mouse & Driving",
    kmMouseSubtitle: "In VODKA, changes saved to bindings.ini hot-reload live while playing.",
    searchKmPlaceholder: "Search action or key (e.g. shoot, cover, Shift, Mouse2, handbrake...)",
    capturePrompt: "Press any keyboard key or click a mouse button to bind it.",
    captureWaiting: "Waiting for key or mouse button...",
    clearBind: "Clear key",
    confirmResetControls: "Reset all keyboard & mouse bindings for this port back to defaults?",
    controlsSaved: "Controls saved",
    controlsResetOk: "Controls restored to port defaults.",
    adminReqBadge: "PROTECTED FOLDER",
    adminUpdateTitle: "Administrator permissions required to update",
    adminUpdateDesc: "Windows denied write access to the folder containing VicePorts.exe. You can relaunch Vice Ports as Administrator to auto-update, or download the new EXE and replace it manually.",
    adminAlreadyElevatedDesc: "Even with Administrator privileges, Windows denied writing to this folder (read-only or locked). Download the new VicePorts.exe and replace it manually after closing the launcher.",
    relaunchAsAdminBtn: "Relaunch as Administrator & Update",
    downloadManualReplaceBtn: "Download to Replace Manually",
    adminUacCancelled: "Administrator elevation was cancelled. Click 'Download to Replace Manually', close Vice Ports, and paste the new VicePorts.exe over the current one.",
    manualReplaceReady: "Downloaded & verified! Close Vice Ports and replace the existing VicePorts.exe in the opened folder.",
  },
};

// ---------- Complete F10 Settings Catalog (VODKA + GIMZZY + CNF) ----------
const Q4 = ["default", "low", "medium", "high", "ultra"];
const ONOFF = ["default", "off", "on"];
const DIST1 = ["default", "0.25", "0.5", "0.75", "1", "1.5", "2", "4"];
const PCT_DENSITY = ["default", "0%", "10%", "25%", "50%", "65%", "75%", "85%", "100%", "125%", "150%"];
const PCT_DRAW = ["default", "20%", "30%", "40%", "50%", "60%", "70%", "80%", "90%", "100%", "125%", "150%"];
const FOV_VALS = ["default", "70", "75", "80", "85", "90", "95", "100", "105", "110", "115", "120"];
const GAMMA_VALS = ["default", ...Array.from({ length: 31 }, (_, i) => String(i))];
const EXP_VALS = ["default", "-2.0", "-1.5", "-1.0", "-0.75", "-0.5", "-0.25", "0.0", "+0.25", "+0.5", "+0.75", "+1.0", "+1.5", "+2.0"];

const ALL_PORTS = ["vodka", "darner", "dagorhir", "gimzzy", "cnf"];
const F10_CATALOG = [
  // --- DISPLAY & UPSCALING ---
  { key: "frame_rate", cat: "display", live: true, ports: ALL_PORTS, values: ["default","20","30","40","60"], en: "Frame-rate cap", es: "Límite de FPS", den: "Target FPS and game clock step.", des: "FPS objetivo y paso del reloj del juego." },
  { key: "upscaler", cat: "display", live: true, ports: ALL_PORTS, values: ["default","off","dlss","fsr","xess","dittosr"], en: "Upscaler", es: "Escalador (Upscaler)", den: "DLSS, FSR, XeSS, DittoSR or title TAAU (off).", des: "DLSS, FSR, XeSS, DittoSR o TAAU original (off)." },
  { key: "upscaler_mode", cat: "display", live: true, ports: ALL_PORTS, values: ["default","native","ultra quality","quality","balanced","performance","ultra performance"], en: "Upscaler mode", es: "Modo de escalado", den: "Internal render scale (Native = DLAA).", des: "Resolución interna (Native = DLAA)." },
  { key: "upscaler_sharpening", cat: "display", live: true, ports: ALL_PORTS, values: ["default","off","0.1","0.2","0.3","0.4","0.5","0.6","0.7","0.8","0.9","1"], en: "Upscaler sharpening", es: "Nitidez de escalado", den: "Post-upscale sharpening strength (RCAS/NIS).", des: "Fuerza de nitidez tras escalar (RCAS/NIS)." },
  { key: "upscaler_sharpener", cat: "display", live: true, ports: ["vodka","dagorhir"], values: ["default","rcas","cas"], en: "DLSS sharpener filter", es: "Filtro de nitidez DLSS", den: "AMD RCAS (anti-ringing) or AMD CAS micro-contrast.", des: "AMD RCAS (suave) o AMD CAS (micro-contraste)." },
  { key: "ray_reconstruction", cat: "display", live: false, ports: ["vodka","darner","dagorhir","gimzzy"], values: ONOFF, en: "DLSS Ray Reconstruction", es: "DLSS Ray Reconstruction", den: "AI denoiser for RT reflections & shadows (needs nvngx_dlssd.dll).", des: "Denoising IA para reflejos y sombras RT (requiere nvngx_dlssd.dll)." },
  { key: "dlss5", cat: "display", live: true, ports: ["darner"], values: ONOFF, en: "NVIDIA DLSS 5 (Experimental)", es: "NVIDIA DLSS 5 (Experimental)", den: "Neural rendering in Darner (F1 > DLSS 5; off by default; requires DLSS upscaler).", des: "Renderizado neuronal en Darner (F1 > DLSS 5; desactivado por defecto; requiere DLSS)." },
  { key: "frame_generation", cat: "display", live: true, ports: ALL_PORTS, values: ["default","off","2x","3x","4x","5x","6x"], en: "Frame generation", es: "Generación de cuadros", den: "Generated frames multiplier (2x–6x depending on generator).", des: "Multiplicador de cuadros generados (2x–6x según generador)." },
  { key: "frame_generator", cat: "display", live: true, ports: ALL_PORTS, values: ["default","dlss","fsr","xess","mvfg","ditto"], en: "Frame generator", es: "Motor Frame Gen", den: "NVIDIA DLSS (Streamline), AMD FSR, Intel XeSS, MVFG or Ditto.", des: "NVIDIA DLSS (Streamline), AMD FSR, Intel XeSS, MVFG o Ditto." },
  { key: "reflex", cat: "display", live: true, ports: ALL_PORTS, values: ["default","off","on","boost"], en: "NVIDIA Reflex", es: "NVIDIA Reflex", den: "Lowers input latency; Boost locks max GPU clock.", des: "Reduce latencia de entrada; Boost mantiene reloj máximo." },
  { key: "frame_warp", cat: "display", live: false, ports: ["vodka","dagorhir"], values: ONOFF, en: "Reflex 2 Frame Warp", es: "Reflex 2 Frame Warp", den: "Experimental NVIDIA Reflex 2 late-warp (needs nvngx_latewarp.dll).", des: "NVIDIA Reflex 2 experimental (requiere nvngx_latewarp.dll)." },
  { key: "hdr", cat: "display", live: false, ports: ALL_PORTS, values: ONOFF, en: "HDR10 Output", es: "Salida HDR10", den: "BT.2020 PQ output (requires Windows HDR enabled).", des: "Salida BT.2020 PQ (requiere HDR activo en Windows)." },
  { key: "sync_interval", cat: "display", live: true, ports: ALL_PORTS, values: ["default","1","2","3","4"], en: "V-Sync interval", es: "Intervalo V-Sync", den: "Display refresh divisor when frame cap is 0.", des: "Divisor de refresco cuando el límite FPS es 0." },
  { key: "scaling_mode", cat: "display", live: true, ports: ALL_PORTS, values: ["default","1/1","1/2","2/3","3/4","4/5","5/6","7/8","9/10","11/12","14/15","29/30"], en: "Title render scale", es: "Escala nativa del juego", den: "Game's internal scale when DLSS/FSR is off.", des: "Escala interna del juego cuando DLSS/FSR está apagado." },
  { key: "taa", cat: "display", live: true, ports: ALL_PORTS, values: ["default","0","1","2"], en: "Temporal Anti-Aliasing", es: "Anti-Aliasing Temporal (TAA)", den: "Title's built-in TAA2 pass (leave default under DLSS/FSR).", des: "TAA2 propio del juego (dejar en default con DLSS/FSR)." },

  // --- CAMERA, HUD & POST-FX ---
  { key: "first_person", cat: "postfx", live: true, ports: ALL_PORTS, values: ONOFF, en: "First-person view (F7)", es: "Vista en primera persona (F7)", den: "Character's eye camera on foot & driving (1.0.2.1).", des: "Cámara en primera persona a pie y conduciendo (1.0.2.1)." },
  { key: "first_person_fov", cat: "postfx", live: true, ports: ["vodka","dagorhir"], values: FOV_VALS, en: "First-person FOV", es: "FOV en primera persona", den: "Horizontal 16:9 field of view angle (70°–120°).", des: "Campo de visión horizontal en 16:9 (70°–120°)." },
  { key: "motion_blur", cat: "postfx", live: true, ports: ALL_PORTS, values: ONOFF, en: "Motion blur", es: "Desenfoque de movimiento", den: "Camera and object motion blur.", des: "Desenfoque de movimiento de cámara y objetos." },
  { key: "motion_blur_limit", cat: "postfx", live: true, ports: ALL_PORTS, values: ["default","4","8","12","16","24","32"], en: "Motion blur limit", es: "Límite de Motion Blur", den: "Maximum blur length (title default 16).", des: "Longitud máxima de desenfoque (default 16)." },
  { key: "motion_blur_scale", cat: "postfx", live: true, ports: ALL_PORTS, values: ["default","0.25","0.5","0.75","1","1.5","2"], en: "Motion blur strength", es: "Intensidad de Motion Blur", den: "Multiplier on blur length (default 1).", des: "Factor multiplicador de intensidad (default 1)." },
  { key: "depth_of_field", cat: "postfx", live: false, ports: ["vodka","darner","dagorhir","gimzzy"], values: ONOFF, en: "Depth of field", es: "Profundidad de campo (DoF)", den: "Off keeps background & cutscenes sharp.", des: "Apagado mantiene todo enfocado sin desenfoque de fondo." },
  { key: "vignette", cat: "postfx", live: false, ports: ALL_PORTS, values: ONOFF, en: "Screen vignette", es: "Viñeta de pantalla", den: "Off removes darkened screen corners.", des: "Apagado quita el oscurecimiento de las esquinas." },
  { key: "aim_vignette", cat: "postfx", live: false, ports: ["vodka","darner","dagorhir","gimzzy"], values: ONOFF, en: "Aim & speed vignette", es: "Viñeta al apuntar/acelerar", den: "Off removes dark vignette while aiming or driving fast.", des: "Apagado quita el oscurecimiento al apuntar o ir rápido." },
  { key: "dark_edges", cat: "postfx", live: false, ports: ["vodka","darner","dagorhir","gimzzy"], values: ONOFF, en: "Dark screen edges", es: "Bordes oscuros", den: "Off removes top/bottom/side dark gradients.", des: "Apagado quita los degradados oscuros en bordes." },
  { key: "screen_overlay", cat: "postfx", live: false, ports: ["darner"], values: ONOFF, en: "Screen overlay (Darner)", es: "Overlay de pantalla (Darner)", den: "Keep On alongside Dark screen edges to avoid sky blocks around trees.", des: "Mantener en On junto a Bordes oscuros para evitar artefactos en copas de árboles." },
  { key: "heat_haze", cat: "postfx", live: false, ports: ["vodka","darner","dagorhir","gimzzy"], values: ONOFF, en: "Heat haze", es: "Distorsión por calor (Calima)", den: "Off removes shimmering heat distortion while keeping sky intact.", des: "Apagado quita la distorsión térmica manteniendo la atmósfera." },
  { key: "gamma", cat: "postfx", live: true, ports: ALL_PORTS, values: GAMMA_VALS, en: "Gamma", es: "Gamma", den: "Picture gamma (15 = default 2.4).", des: "Gamma de imagen (15 = 2.4 por defecto)." },
  { key: "exposure", cat: "postfx", live: true, ports: ALL_PORTS, values: EXP_VALS, en: "Exposure (EV)", es: "Exposición (EV)", den: "Live brightness offset from -2.0 to +2.0 EV.", des: "Compensación de brillo en vivo de -2.0 a +2.0 EV." },
  { key: "panel_scale", cat: "postfx", live: true, ports: ["vodka","darner","dagorhir","cnf"], values: ["default","75%","100%","125%","150%","175%","200%"], en: "F9 overlay size", es: "Tamaño overlay F9", den: "Scales the F9 performance monitor panel.", des: "Escala el panel de rendimiento F9." },
  { key: "hud_placement", cat: "postfx", live: true, ports: ["cnf","darner","dagorhir"], values: ["default","centered","screen edges"], en: "Ultrawide HUD placement", es: "Posición HUD Ultrawide", den: "Radar alignment on ultrawide monitors.", des: "Ubicación del radar en monitores ultrawide." },
  { key: "hud_scale", cat: "postfx", live: true, ports: ["vodka","darner","dagorhir","cnf"], values: ["default","50%","75%","100%","125%","150%"], en: "HUD scale", es: "Escala del HUD", den: "Scales radar & HUD elements.", des: "Tamaño del radar y elementos del HUD." },
  { key: "language", cat: "postfx", live: true, ports: ALL_PORTS, values: ["default","en","es","pt-BR","de","fr","it","pl","tr","ru","cs","zh-CN","zh-TW"], en: "F10 / F1 Menu language", es: "Idioma del menú F10 / F1", den: "Language used inside the in-game overlay.", des: "Idioma del menú F10 / F1 dentro del juego." },

  // --- WORLD & POPULATION ---
  { key: "texture_detail", cat: "world", live: true, ports: ["vodka","gimzzy","cnf"], values: ["default","full","1 level down","2 levels down"], en: "Texture detail (VRAM saver)", es: "Detalle de texturas (Ahorro VRAM)", den: "Drops streamed mips 1–2 levels to drastically lower VRAM.", des: "Baja 1–2 niveles de mips para reducir drásticamente VRAM." },
  { key: "draw_scale", cat: "world", live: true, ports: ["vodka"], values: PCT_DRAW, en: "Draw distance scale", es: "Escala distancia de dibujado", den: "Scales object/grass LOD distance to reduce CPU draw calls.", des: "Escala distancia de objetos y césped para aliviar CPU." },
  { key: "crowd_density", cat: "world", live: true, ports: ["vodka"], values: PCT_DENSITY, en: "Crowd density", es: "Densidad de peatones", den: "Pedestrian & ambient scenario spawn scale (0%–150%).", des: "Cantidad de peatones y escenarios (0%–150%)." },
  { key: "traffic_density", cat: "world", live: true, ports: ["vodka"], values: PCT_DENSITY, en: "Traffic density", es: "Densidad de tráfico", den: "Road and parked vehicle spawn scale (0%–150%).", des: "Cantidad de vehículos en calles y estacionados (0%–150%)." },
  { key: "grass_lod", cat: "world", live: true, ports: ["vodka","gimzzy","cnf"], values: DIST1, en: "Grass detail distance", es: "Distancia de césped", den: "Distance scale of grass blades.", des: "Escala de distancia de detalle del césped." },
  { key: "object_detail_distance", cat: "world", live: true, ports: ["cnf"], values: DIST1, en: "Object detail distance", es: "Distancia detalle objetos", den: "LOD distance multiplier for world props.", des: "Distancia de detalle para objetos del mundo." },
  { key: "small_cull_threshold", cat: "world", live: true, ports: ["vodka","gimzzy","cnf"], values: ["default","0","0.5","1","2","4"], en: "Small object cull threshold", es: "Umbral descarte objetos pequeños", den: "Higher values skip tiny distant objects faster.", des: "Valores altos omiten objetos pequeños más rápido." },
  { key: "vehicle_lod_bias", cat: "world", live: true, ports: ["vodka","gimzzy","cnf"], values: ["default","-1","-0.5","0","0.5","1"], en: "Vehicle detail bias", es: "Sesgo LOD de vehículos", den: "Adjusts vehicle model detail transition.", des: "Ajusta transición de detalle de vehículos." },
  { key: "vehicle_hd_count", cat: "world", live: true, ports: ["vodka","gimzzy","cnf"], values: ["default","0","1","2","3","4","6","8"], en: "High-detail vehicles limit", es: "Límite de vehículos HD", den: "Max simultaneous high-detail vehicles.", des: "Máximo de vehículos en alta definición simultáneos." },
  { key: "imposter_quality", cat: "world", live: true, ports: ["vodka","gimzzy","cnf"], values: Q4, en: "Distant imposter quality", es: "Calidad de impostores lejanos", den: "Quality of distant stand-in meshes.", des: "Calidad de mallas lejanas simplificadas." },
  { key: "damage_models_enabled", cat: "world", live: true, ports: ["vodka","gimzzy","cnf"], values: ONOFF, en: "Vehicle & object damage models", es: "Modelos de daño", den: "Enables deformation damage meshes.", des: "Activa deformación de vehículos y objetos." },

  // --- RAY TRACING & SHADOWS ---
  { key: "bvh_quality", cat: "rt", live: true, ports: ["vodka","gimzzy","cnf"], values: Q4, en: "RT BVH structure quality", es: "Calidad estructura BVH (RT)", den: "Ray-tracing acceleration structure detail.", des: "Detalle de estructuras de aceleración Ray Tracing." },
  { key: "rt_directional_shadows", cat: "rt", live: true, ports: ["vodka","gimzzy","cnf"], values: Q4, en: "RT sun shadows", es: "Sombras solares Ray Tracing", den: "Ray-traced sunlight shadow quality.", des: "Calidad de sombras del sol por Ray Tracing." },
  { key: "rt_local_shadows", cat: "rt", live: true, ports: ["vodka","gimzzy","cnf"], values: Q4, en: "RT local shadows", es: "Sombras locales Ray Tracing", den: "Ray-traced local light shadow quality.", des: "Calidad de sombras RT de luces locales." },
  { key: "rt_lod_light_shadows", cat: "rt", live: true, ports: ["vodka","gimzzy","cnf"], values: ONOFF, en: "RT distant light shadows", es: "Sombras RT de luces lejanas", den: "Ray-traced shadows from far light sources.", des: "Sombras Ray Tracing de luces distantes." },
  { key: "rt_dynamic_shadows", cat: "rt", live: true, ports: ["vodka","gimzzy","cnf"], values: ONOFF, en: "RT moving object shadows", es: "Sombras RT en objetos móviles", den: "Ray-traced shadows cast by moving entities.", des: "Sombras Ray Tracing de vehículos y personajes." },
  { key: "directional_shadow_quality", cat: "rt", live: true, ports: ["vodka","gimzzy","cnf"], values: Q4, en: "Sun shadow quality", es: "Calidad sombras solares", den: "Standard cascaded sun shadow quality.", des: "Calidad de sombras solares principales." },
  { key: "local_shadow_quality", cat: "rt", live: true, ports: ["vodka","gimzzy","cnf"], values: Q4, en: "Local shadow quality", es: "Calidad sombras locales", den: "Quality of local lamp and interior shadows.", des: "Calidad de sombras de farolas e interiores." },
  { key: "directional_screen_space_shadow_quality", cat: "rt", live: true, ports: ["vodka","gimzzy","cnf"], values: ["default","0","1","2","3"], en: "Sun screen-space shadows", es: "Sombras screen-space del sol", den: "Contact shadow detail (0–3).", des: "Detalle de sombras de contacto (0–3)." },
  { key: "shadow_soft_shadows", cat: "rt", live: true, ports: ["vodka","gimzzy","cnf"], values: Q4, en: "Soft shadows", es: "Sombras suaves", den: "Penumbra filtering quality.", des: "Calidad de suavizado de bordes de sombra." },
  { key: "shadow_alpha_shadow_quality", cat: "rt", live: true, ports: ["vodka","gimzzy","cnf"], values: Q4, en: "Alpha / foliage shadow quality", es: "Sombras de superficies traslúcidas", den: "Shadows cast through leaves and fences.", des: "Sombras proyectadas por hojas y rejas." },
  { key: "shadow_alpha_tinted_shadows", cat: "rt", live: true, ports: ["vodka","gimzzy","cnf"], values: ONOFF, en: "Tinted translucent shadows", es: "Sombras tintadas traslúcidas", den: "Colored shadows through tinted glass.", des: "Sombras coloreadas a través de vidrios." },
  { key: "shadow_grass_shadows", cat: "rt", live: true, ports: ["vodka","gimzzy","cnf"], values: Q4, en: "Grass shadows", es: "Sombras del césped", den: "Shadow detail on grass blades.", des: "Detalle de sombras proyectadas en césped." },
  { key: "shadow_long_shadows", cat: "rt", live: true, ports: ["vodka","gimzzy","cnf"], values: ONOFF, en: "Long shadows", es: "Sombras largas", den: "Extended shadows during sunrise/sunset.", des: "Sombras extendidas al amanecer y atardecer." },
  { key: "shadow_particle_shadows", cat: "rt", live: true, ports: ["vodka","gimzzy","cnf"], values: ONOFF, en: "Particle shadows", es: "Sombras de partículas", den: "Smoke & dust casting shadows.", des: "Humo y partículas proyectando sombra." },
  { key: "world_height_shadow_quality", cat: "rt", live: true, ports: ["vodka","gimzzy","cnf"], values: ["default","0","1","2","3"], en: "World height-map shadows", es: "Sombras de altura del mundo", den: "Large-scale terrain shadow map (0–3).", des: "Mapa de sombras de terreno a gran escala (0–3)." },

  // --- LIGHTING, REFLECTIONS & VOLUMETRICS ---
  { key: "global_illumination_quality", cat: "lighting", live: true, ports: ["vodka","gimzzy","cnf"], values: Q4, en: "Global illumination (GI)", es: "Iluminación Global (GI)", den: "Indirect bounce lighting quality.", des: "Calidad de iluminación indirecta." },
  { key: "lighting_quality", cat: "lighting", live: true, ports: ["vodka","gimzzy","cnf"], values: Q4, en: "Lighting quality", es: "Calidad de iluminación", den: "Overall scene lighting complexity.", des: "Complejidad general de iluminación." },
  { key: "reflection_quality", cat: "lighting", live: true, ports: ["vodka","gimzzy","cnf"], values: Q4, en: "Reflection quality", es: "Calidad de reflejos", den: "World & glossy surface reflections.", des: "Reflejos en autos, vidrios y pavimento." },
  { key: "mirror_quality", cat: "lighting", live: true, ports: ["vodka","gimzzy","cnf"], values: Q4, en: "Mirror reflections", es: "Calidad de espejos", den: "Mirror reflection resolution & detail.", des: "Resolución y detalle en espejos." },
  { key: "ssro_sample_count", cat: "lighting", live: true, ports: ["vodka","gimzzy","cnf"], values: ["default","1","2","4","8"], en: "Screen-space samples (SSRO)", es: "Muestras screen-space (SSRO)", den: "Reflection & ambient occlusion ray samples.", des: "Muestras de oclusión y reflejos en pantalla." },
  { key: "volumetrics_quality", cat: "lighting", live: true, ports: ["vodka","gimzzy","cnf"], values: Q4, en: "Volumetrics (fog & shafts)", es: "Volumetría (niebla y rayos)", den: "Fog density and light shafts quality.", des: "Calidad de niebla volumétrica y rayos de luz." },
  { key: "volumetrics_lighting_quality", cat: "lighting", live: true, ports: ["vodka","gimzzy","cnf"], values: Q4, en: "Volumetric lighting", es: "Iluminación volumétrica", den: "Light scattering inside volumetric fog.", des: "Dispersión de luz dentro de la niebla." },
  { key: "volumetrics_raymarch_resolution_unclamped", cat: "lighting", live: true, ports: ["vodka","gimzzy","cnf"], values: ONOFF, en: "Volumetric full resolution", es: "Volumetría a resolución completa", den: "Unclamped volumetric ray-marching.", des: "Ray-marching volumétrico sin recorte de resolución." },
  { key: "timecycle_quality", cat: "lighting", live: true, ports: ["vodka","gimzzy","cnf"], values: Q4, en: "Time-of-day atmosphere", es: "Calidad ciclo horario", den: "Sky and time-of-day atmosphere quality.", des: "Calidad de atmósfera y ciclo día/noche." },
  { key: "alpha_transmission", cat: "lighting", live: true, ports: ["vodka","gimzzy","cnf"], values: Q4, en: "Thin-surface light transmission", es: "Transmisión de luz (hojas/tela)", den: "Backlit leaves and translucent fabric.", des: "Luz atravesando hojas y telas finas." },
  { key: "subsurface_scatter_quality", cat: "lighting", live: true, ports: ["vodka","gimzzy","cnf"], values: Q4, en: "Subsurface scattering (SSS)", es: "Subsurface Scattering (Piel)", den: "Skin and organic material light diffusion.", des: "Difusión realista de luz en piel." },
  { key: "lens_flares_screen_res_div_exponent", cat: "lighting", live: true, ports: ["vodka","gimzzy","cnf"], values: ["default","0","1","2","3","4"], en: "Lens flare resolution shift", es: "División de resolución Lens Flares", den: "Power-of-two downscale for lens flares (0 = full).", des: "Reducción de resolución en destellos (0 = completa)." },

  // --- WATER, FOLIAGE & GEOMETRY ---
  { key: "water_quality", cat: "water", live: true, ports: ["vodka","gimzzy","cnf"], values: Q4, en: "Water quality", es: "Calidad del agua", den: "General water rendering quality.", des: "Calidad general de renderizado del agua." },
  { key: "water_lighting_quality", cat: "water", live: true, ports: ["vodka","gimzzy","cnf"], values: Q4, en: "Water lighting", es: "Iluminación del agua", den: "Refraction and underwater light scattering.", des: "Refracción e iluminación submarina." },
  { key: "water_simulation_quality", cat: "water", live: true, ports: ["vodka","gimzzy","cnf"], values: Q4, en: "Water physics simulation", es: "Simulación física del agua", den: "Interactive ripples, wakes and splashes.", des: "Ondas interactivas, estelas y salpicaduras." },
  { key: "water_surface_wave_sim_quality", cat: "water", live: true, ports: ["vodka","gimzzy","cnf"], values: Q4, en: "Ocean wave simulation", es: "Simulación de oleaje", den: "Surface ocean wave detail.", des: "Detalle del oleaje en superficie." },
  { key: "water_tessellation_quality", cat: "water", live: true, ports: ["vodka","gimzzy","cnf"], values: Q4, en: "Water tessellation", es: "Teselación del agua", den: "Geometric subdivision of water waves.", des: "Subdivisión geométrica de las olas." },
  { key: "water_reflection_ssr", cat: "water", live: true, ports: ["vodka","gimzzy","cnf"], values: ONOFF, en: "Water screen-space reflections", es: "Reflejos SSR en el agua", den: "Screen-space reflections over ocean & pools.", des: "Reflejos screen-space sobre mar y piscinas." },
  { key: "water_reflection_res_x", cat: "water", live: true, ports: ["vodka","gimzzy","cnf"], values: ["default","256","512","1024","2048"], en: "Water reflection width", es: "Ancho reflejo del agua", den: "Horizontal resolution of water reflection map.", des: "Resolución horizontal del mapa de reflejos del agua." },
  { key: "water_reflection_res_y", cat: "water", live: true, ports: ["vodka","gimzzy","cnf"], values: ["default","128","256","512","1024"], en: "Water reflection height", es: "Alto reflejo del agua", den: "Vertical resolution of water reflection map.", des: "Resolución vertical del mapa de reflejos del agua." },
  { key: "tessellation", cat: "water", live: true, ports: ["vodka","gimzzy","cnf"], values: Q4, en: "Geometry tessellation", es: "Teselación de geometría", den: "Extra surface geometric detail.", des: "Detalle geométrico adicional en superficies." },
  { key: "pom_quality", cat: "water", live: true, ports: ["vodka","gimzzy","cnf"], values: Q4, en: "Parallax occlusion (POM)", es: "Parallax Occlusion (POM)", den: "3D surface depth relief on roads & walls.", des: "Relieve 3D en muros, ladrillos y asfalto." },
  { key: "deepsurface_quality", cat: "water", live: true, ports: ["vodka","gimzzy","cnf"], values: Q4, en: "Deformable surfaces (sand/mud)", es: "Superficies deformables (arena/barro)", den: "Footprints and tire tracks in sand & mud.", des: "Huellas y marcas en arena y barro." },
  { key: "tree_quality", cat: "water", live: true, ports: ["vodka","gimzzy","cnf"], values: Q4, en: "Tree & palm quality", es: "Calidad de árboles y palmeras", den: "Foliage detail for trees and palms.", des: "Detalle de follaje en árboles y palmeras." },
  { key: "tree_tessellation_enabled", cat: "water", live: true, ports: ["vodka","gimzzy","cnf"], values: ONOFF, en: "Tree tessellation", es: "Teselación de árboles", den: "Smooth curved trunks and branches.", des: "Troncos y ramas con mayor geometría." },
  { key: "particle_quality", cat: "water", live: true, ports: ["vodka","gimzzy","cnf"], values: Q4, en: "Particle quality", es: "Calidad de partículas", den: "Explosions, smoke, rain and sparks.", des: "Explosiones, humo, lluvia y chispas." },
  { key: "decal_quality", cat: "water", live: true, ports: ["vodka","gimzzy","cnf"], values: Q4, en: "Decal quality", es: "Calidad de calcomanías (Decals)", den: "Bullet holes, tire marks and graffiti.", des: "Impactos de bala, marcas de goma y grafitis." },
  { key: "fur_display_quality", cat: "water", live: true, ports: ["vodka","gimzzy","cnf"], values: Q4, en: "Fur quality", es: "Calidad de pelaje", den: "Animal and clothing fur rendering.", des: "Renderizado de pelaje en animales y ropa." },
  { key: "hair_gpu_memory_budget", cat: "water", live: true, ports: ["vodka","gimzzy","cnf"], values: Q4, en: "Hair VRAM budget", es: "Presupuesto VRAM de cabello", den: "GPU memory allocated to strand hair.", des: "Memoria GPU asignada a cabello por mechones." },
  { key: "hair_simulation_quality", cat: "water", live: true, ports: ["vodka","gimzzy","cnf"], values: Q4, en: "Hair physics simulation", es: "Simulación física de cabello", den: "Strand hair physics & movement detail.", des: "Física y movimiento de cabello." },

  // --- TEXTURES & ENGINE ---
  { key: "texture_quality", cat: "engine", live: true, ports: ["vodka","gimzzy","cnf"], values: Q4, en: "Texture quality", es: "Calidad de texturas", den: "Base title texture quality flag.", des: "Nivel base de calidad de texturas." },
  { key: "texture_streaming_quality", cat: "engine", live: true, ports: ["vodka","gimzzy","cnf"], values: Q4, en: "Texture streaming quality", es: "Calidad streaming texturas", den: "Streaming priority and cache fidelity.", des: "Prioridad y fidelidad de carga de texturas." },
  { key: "texture_level_bias", cat: "engine", live: true, ports: ["cnf"], values: ["default","-2","-1","-0.5","0","0.5","1"], en: "Texture MIP bias", es: "Sesgo MIP de texturas", den: "Negative = sharper, positive = softer.", des: "Negativo = más nítido, positivo = más suave." },
  { key: "decoration_texture_shift", cat: "engine", live: true, ports: ["cnf"], values: ["default","0","1","2","3"], en: "Decoration texture shift", es: "Reducción texturas decorativas", den: "Power-of-two downscale for decor textures.", des: "Reducción potencia de 2 en texturas decorativas." },
  { key: "texture_distance_all", cat: "engine", live: true, ports: ["cnf"], values: DIST1, en: "Texture distance (all)", es: "Distancia de texturas (todas)", den: "Global texture detail distance multiplier.", des: "Multiplicador global de distancia de texturas." },
  { key: "texture_upgrades_a_frame", cat: "engine", live: true, ports: ["cnf"], values: ["default","1","2","5","10","20","40"], en: "Texture upgrades per frame", es: "Subidas de textura por cuadro", den: "Max mip promotions per frame.", des: "Máximo de mejoras de textura por frame." },
  { key: "people_texture_limit", cat: "engine", live: true, ports: ["cnf"], values: Q4, en: "People texture limit", es: "Límite texturas personajes", den: "Max texture tier for characters.", des: "Tope de calidad de texturas en personajes." },
  { key: "people_props_texture_limit", cat: "engine", live: true, ports: ["cnf"], values: Q4, en: "Character props texture limit", es: "Límite texturas accesorios", den: "Max texture tier for hats, bags & props.", des: "Tope de texturas en accesorios de personajes." },
  { key: "vehicle_texture_limit", cat: "engine", live: true, ports: ["cnf"], values: Q4, en: "Vehicle texture limit", es: "Límite texturas vehículos", den: "Max texture tier for cars & bikes.", des: "Tope de calidad de texturas en vehículos." },
  { key: "weapon_texture_limit", cat: "engine", live: true, ports: ["cnf"], values: Q4, en: "Weapon texture limit", es: "Límite texturas armas", den: "Max texture tier for weapons.", des: "Tope de calidad de texturas en armas." },
  { key: "async_compute_enabled", cat: "engine", live: true, ports: ["vodka","gimzzy","cnf"], values: ONOFF, en: "Async Compute", es: "Cómputo Asíncrono (Async Compute)", den: "Allow title async compute queue.", des: "Permite al juego usar cola de cómputo asíncrono." },
  { key: "transfer_queues_enabled", cat: "engine", live: true, ports: ["vodka","gimzzy","cnf"], values: ONOFF, en: "Transfer queues", es: "Colas de transferencia", den: "Allow dedicated D3D12 copy queues.", des: "Permite colas dedicadas de copia D3D12." },
  { key: "vrs_enabled", cat: "engine", live: true, ports: ["vodka","gimzzy","cnf"], values: ONOFF, en: "Variable Rate Shading (VRS)", es: "Variable Rate Shading (VRS)", den: "Hardware VRS shading optimization.", des: "Optimización de sombreado por tasa variable." },
  { key: "map_msaa", cat: "engine", live: true, ports: ["vodka","gimzzy","cnf"], values: ONOFF, en: "Map MSAA", es: "MSAA del mapa", den: "Multisample anti-aliasing on pause map.", des: "Anti-aliasing multisample en el mapa de pausa." },
  { key: "nvapi_cvv", cat: "engine", live: false, ports: ["cnf"], values: ONOFF, en: "NVAPI CPU-Visible VRAM (ReBAR)", es: "NVAPI VRAM visible por CPU (ReBAR)", den: "Opt-in BAR1 upload path for NVIDIA GPUs.", des: "Ruta BAR1/ReBAR opcional para GPU NVIDIA." },
  { key: "keep_graphics_pipelines", cat: "engine", live: false, ports: ["cnf"], values: ONOFF, en: "Keep pipelines in RAM (64 GB+)", es: "Mantener pipelines en RAM (64 GB+)", den: "Keep warmed graphics PSOs resident in RAM.", des: "Mantiene PSOs compilados residentes en RAM." },
  { key: "sharpen_intensity", cat: "engine", live: true, ports: ["vodka","gimzzy","cnf"], values: ["default","0","0.25","0.5","0.75","1","1.25","1.5","2"], en: "Advanced sharpening", es: "Nitidez avanzada (juego)", den: "Title internal advanced sharpening factor.", des: "Factor interno avanzado de nitidez del título." },
  { key: "desired_fps", cat: "engine", live: true, ports: ["vodka","gimzzy","cnf"], values: ["default","30","40","60"], en: "Desired FPS flag", es: "FPS deseados (flag interno)", den: "Secondary FPS value stored by the title.", des: "Valor secundario de FPS del título." },
  { key: "graphics_quality_preset", cat: "engine", live: true, ports: ["vodka","gimzzy","cnf"], values: ["default","0","1","2","3"], en: "Title preset index", es: "Índice de preset interno", den: "Internal graphics preset number (0–3).", des: "Número de preset gráfico interno (0–3)." },
];

// ---------- App State ----------
let app = {
  lang: "es",
  version: "2.4.0",
  repo: "GonzaCass/VicePorts",
  cpu: { name: "", is_zen5: false, dagorhir_variant: "Universal" },
  lastCrash: null,
  state: null,
  monitors: [],
  presets: [],
  iniByPort: { vodka: {}, darner: {}, dagorhir: {}, gimzzy: {}, cnf: {} },
  controlsByPort: {},
  kmCategory: "all",
  kmSearch: "",
  kmHighlightKey: "",
  captureTarget: null,
  savesByPort: {},
  backups: [],
  backupsDir: "",
  portUpdates: {},
  launcherUpdate: null,
  activeTab: "play",
  f10Category: "all",
  f10Search: "",
  f10OnlyModified: false,
  saveSelectedPort: "vodka",
  busy: false,
  gameRunning: false,
};

function t(key) {
  return (I18N[app.lang] && I18N[app.lang][key]) || I18N.en[key] || key;
}

function activePort() {
  return (app.state && app.state.Selected) || "vodka";
}

function activeProfile() {
  return app.state[activePort()];
}

function activeIni() {
  const pid = activePort();
  if (!app.iniByPort[pid]) app.iniByPort[pid] = {};
  return app.iniByPort[pid];
}

function formatBytes(bytes) {
  if (!bytes || bytes <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  let i = 0;
  let v = bytes;
  while (v >= 1024 && i < units.length - 1) { v /= 1024; i++; }
  return `${v.toFixed(i === 0 ? 0 : 1)} ${units[i]}`;
}

function setStatus(msg, mode = "ok", right = "") {
  document.getElementById("statusText").textContent = msg;
  document.getElementById("statusRight").textContent = right;
  const dot = document.getElementById("statusDot");
  dot.classList.remove("busy", "error");
  if (mode === "busy") dot.classList.add("busy");
  else if (mode === "error") dot.classList.add("error");
}

function setProgress(percent, visible = true) {
  const track = document.getElementById("progressTrack");
  const fill = document.getElementById("progressFill");
  if (!visible) {
    track.classList.add("hidden");
    fill.style.width = "0%";
  } else {
    track.classList.remove("hidden");
    fill.style.width = `${Math.max(0, Math.min(100, percent))}%`;
  }
}

// ---------- Language Application ----------
function applyTranslations() {
  document.documentElement.lang = app.lang;
  document.querySelectorAll(".lang-btn").forEach((b) => {
    b.classList.toggle("active", b.dataset.lang === app.lang);
  });
  document.querySelectorAll("[data-i18n]").forEach((el) => {
    const k = el.dataset.i18n;
    if (k === "btnPlay") {
      el.textContent = `${t("btnPlay")} ${PORT_NAMES[activePort()]}`;
    } else {
      el.textContent = t(k);
    }
  });
  document.querySelectorAll("[data-i18n-placeholder]").forEach((el) => {
    el.placeholder = t(el.dataset.i18nPlaceholder);
  });
  document.querySelectorAll("[data-i18n-opt]").forEach((el) => {
    el.textContent = t(el.dataset.i18nOpt);
  });
}

// ---------- Resolution Options (Monitor Auto-Detection!) ----------
function buildResolutionDropdown() {
  const sel = document.getElementById("qResolution");
  const prev = activeProfile().Resolution || "Original";
  sel.innerHTML = "";

  const addOpt = (val, label) => {
    const o = document.createElement("option");
    o.value = val;
    o.textContent = label;
    sel.appendChild(o);
  };

  // Detected physical monitors first!
  const seen = new Set();
  for (const m of app.monitors) {
    const val = m.resolution;
    if (seen.has(val)) continue;
    seen.add(val);
    const prim = m.primary ? ` ★ ${t("primary")}` : "";
    addOpt(val, `${t("monitorResPrefix")}: ${val} (${m.aspect}, ${m.refresh_hz} Hz)${prim}`);
  }

  addOpt("Original", t("originalRes"));
  const standards = [
    ["1280x720", "720p (1280×720)"],
    ["1664x936", "936p (1664×936)"],
    ["1920x1080", "1080p Full HD (1920×1080)"],
    ["2560x1440", "1440p QHD (2560×1440)"],
    ["3440x1440", "Ultrawide 21:9 (3440×1440)"],
    ["3840x2160", "4K UHD (3840×2160)"],
    ["5120x1440", "Super Ultrawide 32:9 (5120×1440)"],
  ];
  for (const [val, label] of standards) {
    if (!seen.has(val)) {
      addOpt(val, label);
      seen.add(val);
    }
  }
  addOpt("__custom__", t("customResOption"));

  // Map legacy shorthand ("1440p" -> "2560x1440", etc.)
  const legacyMap = {
    "720p": "1280x720",
    "936p": "1664x936",
    "1080p": "1920x1080",
    "1440p": "2560x1440",
    "2160p": "3840x2160",
    "Ultrawide": "3440x1440",
  };
  const normalized = legacyMap[prev] || prev;

  const customField = document.getElementById("customResField");
  const customInput = document.getElementById("qCustomRes");

  if ([...sel.options].some((o) => o.value === normalized)) {
    sel.value = normalized;
    customField.classList.add("hidden");
  } else {
    sel.value = "__custom__";
    customInput.value = normalized;
    customField.classList.remove("hidden");
  }
}

function renderMonitors() {
  const summary = document.getElementById("monitorSummary");
  const btns = document.getElementById("monitorButtons");
  btns.innerHTML = "";

  if (!app.monitors.length) {
    summary.textContent = "—";
    return;
  }
  const primary = app.monitors[0];
  summary.textContent = app.monitors
    .map((m) => `${m.resolution} @ ${m.refresh_hz} Hz (${m.aspect})${m.primary ? ` [${t("primary")}]` : ""}`)
    .join("  ·  ");

  const used = new Set();
  for (const m of app.monitors.slice(0, 3)) {
    if (used.has(m.resolution)) continue;
    used.add(m.resolution);
    const btn = document.createElement("button");
    btn.className = m.primary ? "primary-btn small-btn" : "secondary-btn small-btn";
    btn.textContent = `${t("useMonitorRes")} ${m.resolution}`;
    btn.addEventListener("click", async () => {
      const p = activeProfile();
      p.Resolution = m.resolution;
      if (m.ultrawide) p.Ultrawide = true;
      await persistState();
      await syncIniKey("resolution", m.resolution);
      renderAll();
      setStatus(`${t("lblResolution")}: ${m.resolution} (${m.aspect}, ${m.refresh_hz} Hz)`);
    });
    btns.appendChild(btn);
  }
}

// ---------- Presets ----------
function renderPresets() {
  const grid = document.getElementById("presetsGrid");
  grid.innerHTML = "";
  const curPreset = activeProfile().ActivePreset || "";

  for (const pr of app.presets) {
    const tile = document.createElement("button");
    tile.className = "preset-tile" + (curPreset === pr.id ? " active" : "");
    tile.innerHTML = `
      <div class="preset-top">
        <span class="preset-title">${app.lang === "es" ? pr.name_es : pr.name_en}</span>
        <span class="preset-badge">${pr.badge}</span>
      </div>
      <div class="preset-desc">${app.lang === "es" ? pr.desc_es : pr.desc_en}</div>
    `;
    tile.addEventListener("click", () => applyBuiltinPreset(pr));
    grid.appendChild(tile);
  }

  for (const cp of app.state.CustomPresets || []) {
    const tile = document.createElement("div");
    tile.className = "preset-tile" + (curPreset === cp.id ? " active" : "");
    tile.innerHTML = `
      <div class="preset-top">
        <span class="preset-title">${escapeHtml(cp.name)}</span>
        <div>
          <span class="preset-badge">${t("customBadge")}</span>
          <button class="preset-del" title="${t("delete")}">✕</button>
        </div>
      </div>
      <div class="preset-desc">${cp.console} · ${cp.fps} FPS · ${escapeHtml(cp.upscaler || "Custom")}</div>
    `;
    tile.addEventListener("click", (e) => {
      if (e.target.classList.contains("preset-del")) return;
      applyCustomPreset(cp);
    });
    tile.querySelector(".preset-del").addEventListener("click", async (e) => {
      e.stopPropagation();
      app.state.CustomPresets = app.state.CustomPresets.filter((x) => x.id !== cp.id);
      await persistState();
      renderPresets();
    });
    grid.appendChild(tile);
  }
}

async function applyBuiltinPreset(pr) {
  const p = activeProfile();
  const preservedRes = p.Resolution;
  const preservedIniRes = activeIni().resolution;
  p.Console = pr.console;
  p.Fps = pr.fps;
  p.Upscaler = pr.upscaler;
  p.Frames = pr.frames;
  p.ActivePreset = pr.id;
  p.Resolution = preservedRes;

  // Reset all F10 catalog keys to default first, then apply preset overrides (never alter resolution!)
  const nextIni = {};
  for (const item of F10_CATALOG) nextIni[item.key] = "default";
  for (const [k, v] of Object.entries(pr.ini || {})) {
    if (k.toLowerCase() === "resolution") continue;
    nextIni[k] = v;
  }
  nextIni.frame_rate = pr.fps;
  if (preservedIniRes) nextIni.resolution = preservedIniRes;

  app.iniByPort[activePort()] = nextIni;
  await persistState();
  if (p.Data) {
    try {
      const saved = await invoke("write_ini", { port_id: activePort(), settings: nextIni });
      app.iniByPort[activePort()] = saved;
    } catch (_) {}
  }
  renderAll();
  setStatus(`Preset: ${app.lang === "es" ? pr.name_es : pr.name_en}`);
}

async function applyCustomPreset(cp) {
  const p = activeProfile();
  const preservedRes = p.Resolution;
  const preservedIniRes = activeIni().resolution;
  p.Console = cp.console;
  p.Fps = cp.fps;
  p.Display = cp.display;
  p.Upscaler = cp.upscaler;
  p.Frames = cp.frames;
  p.ActivePreset = cp.id;
  p.Resolution = preservedRes;

  const nextIni = {};
  for (const item of F10_CATALOG) nextIni[item.key] = "default";
  for (const [k, v] of Object.entries(cp.ini || {})) {
    if (k.toLowerCase() === "resolution") continue;
    nextIni[k] = v;
  }
  if (preservedIniRes) nextIni.resolution = preservedIniRes;

  app.iniByPort[activePort()] = nextIni;
  await persistState();
  if (p.Data) {
    try {
      const saved = await invoke("write_ini", { port_id: activePort(), settings: nextIni });
      app.iniByPort[activePort()] = saved;
    } catch (_) {}
  }
  renderAll();
  setStatus(`Preset: ${cp.name}`);
}

// ---------- Quick Controls Sync ----------
function renderQuickControls() {
  const pid = activePort();
  const p = activeProfile();
  const ini = activeIni();

  document.getElementById("heroGamePath").textContent = app.state.Game
    ? app.state.Game.replace(/\\game_scarlett_master\.exe$/i, "")
    : t("noGameSelected");
  document.getElementById("activePortPathLine").textContent = p.Root || t("noPortSelected");

  buildResolutionDropdown();
  document.getElementById("qConsole").value = p.Console === "Series X" ? "Series X" : "Series S";
  document.getElementById("qDisplay").value = p.Display === "Ventana" ? "Ventana" : "Sin bordes";
  document.getElementById("qFps").value = ini.frame_rate || p.Fps || "60";

  // Infer upscaler & mode from settings.ini (falling back to legacy v1 profile strings!)
  let upsc = ini.upscaler || "default";
  let umode = ini.upscaler_mode || "default";
  if (upsc === "default" && p.Upscaler && p.Upscaler.startsWith("DLSS")) {
    upsc = "dlss";
    umode = p.Upscaler.replace("DLSS ", "").toLowerCase();
  }
  document.getElementById("qUpscaler").value = upsc;
  document.getElementById("qUpscalerMode").value = umode;

  let fg = ini.frame_generation || "default";
  let fgen = ini.frame_generator || "default";
  if (fg === "default" && p.Frames === "DLSS 2x") {
    fg = "2x";
    fgen = "dlss";
  } else if (fg === "default" && p.Frames === "FSR 2x") {
    fg = "2x";
    fgen = "fsr";
  } else if (fg === "default" && p.Frames === "Apagado") {
    fg = "off";
  }
  document.getElementById("qFrameGen").value = fg;
  document.getElementById("qFrameGenerator").value = fgen;
  document.getElementById("qReflex").value = ini.reflex || "default";
  document.getElementById("qStreamBudget").value = p.StreamBudget || "default";

  document.getElementById("qOffline").checked = !!p.Offline;
  document.getElementById("qSkipIntro").checked = p.SkipIntro !== false;
  document.getElementById("qUltrawide").checked = !!p.Ultrawide;
  document.getElementById("qAutoBackup").checked = app.state.AutoBackupOnLaunch !== false;

  const canPlay = !!(p.Root && app.state.Game && !app.busy && !app.gameRunning);
  document.getElementById("btnPlay").disabled = !canPlay;
  document.getElementById("btnPlayText").textContent = `${t("btnPlay")} ${PORT_NAMES[pid]}`;

  const btnUpd = document.getElementById("btnUpdateActivePort");
  btnUpd.textContent = p.Root ? t("btnUpdatePort") : t("btnDownloadPort");
  btnUpd.disabled = !app.state.Game || app.busy || app.gameRunning;

  const saves = app.savesByPort[pid];
  document.getElementById("btnOpenSavesQuick").disabled = !(saves && saves.exists);
  document.getElementById("btnQuickBackup").disabled = !(saves && saves.exists) || app.busy;
}

// ---------- Ports Strip ----------
function renderPortsStrip() {
  const pid = activePort();
  let updatesAvail = 0;

  for (const id of PORT_ORDER) {
    const card = document.querySelector(`.port-card[data-port="${id}"]`);
    if (card) card.classList.toggle("active", id === pid);

    const p = app.state[id];
    const verEl = document.getElementById(`ver-${id}`);
    verEl.textContent = !p.Root
      ? t("notDetected")
      : p.Version
      ? `v${p.Version}`
      : t("detected");

    const updEl = document.getElementById(`upd-${id}`);
    const info = app.portUpdates[id];
    if (info && info.has_update && info.latest_version) {
      updEl.textContent = `↑ v${info.latest_version}`;
      updEl.classList.remove("hidden");
      updatesAvail++;
    } else {
      updEl.classList.add("hidden");
    }
  }

  if (app.launcherUpdate && app.launcherUpdate.has_update) updatesAvail++;
  const badge = document.getElementById("updatesAvailCount");
  if (updatesAvail > 0) {
    badge.textContent = String(updatesAvail);
    badge.classList.remove("hidden");
  } else {
    badge.classList.add("hidden");
  }
}

// ---------- F10 Settings Tab ----------
const F10_CATEGORIES = [
  { id: "all", i18n: "catAll" },
  { id: "display", i18n: "catDisplay" },
  { id: "postfx", i18n: "catPostfx" },
  { id: "world", i18n: "catWorld" },
  { id: "rt", i18n: "catRt" },
  { id: "lighting", i18n: "catLighting" },
  { id: "water", i18n: "catWater" },
  { id: "engine", i18n: "catEngine" },
];

function renderF10Tab() {
  const pid = activePort();
  const ini = activeIni();
  const p = activeProfile();

  // Modified count badge
  let modCount = 0;
  for (const item of F10_CATALOG) {
    const v = ini[item.key];
    if (v && v !== "default") modCount++;
  }
  document.getElementById("f10ModifiedCount").textContent = String(modCount);

  document.getElementById("f10IniPathNote").textContent = p.Data
    ? `${t("iniSyncedTo")}: ${p.Data}\\7952987A\\settings.ini`
    : t("noPortSelected");

  // Category pills
  const pillsEl = document.getElementById("f10CategoryPills");
  pillsEl.innerHTML = "";
  for (const c of F10_CATEGORIES) {
    const b = document.createElement("button");
    b.className = "cat-pill" + (app.f10Category === c.id ? " active" : "");
    b.textContent = t(c.i18n);
    b.addEventListener("click", () => {
      app.f10Category = c.id;
      renderF10Tab();
    });
    pillsEl.appendChild(b);
  }

  const listEl = document.getElementById("f10SettingsList");
  listEl.innerHTML = "";
  const q = app.f10Search.trim().toLowerCase();

  for (const item of F10_CATALOG) {
    if (app.f10Category !== "all" && item.cat !== app.f10Category) continue;
    const curVal = ini[item.key] || "default";
    const isMod = curVal !== "default";
    if (app.f10OnlyModified && !isMod) continue;

    const label = app.lang === "es" ? item.es : item.en;
    const desc = app.lang === "es" ? item.des : item.den;
    if (
      q &&
      !label.toLowerCase().includes(q) &&
      !desc.toLowerCase().includes(q) &&
      !item.key.toLowerCase().includes(q)
    ) {
      continue;
    }

    const supported =
      item.ports.includes(pid) ||
      (item.ports.length === 3 && item.ports.includes("vodka") && item.ports.includes("cnf"));
    const isUniversal = item.ports.length >= 5 || (item.ports.length === 3 && item.ports.includes("vodka") && item.ports.includes("gimzzy") && item.ports.includes("cnf"));
    const portTag = !isUniversal
      ? `<span class="mini-badge badge-port">${item.ports.map((x) => x.toUpperCase()).join("/")}</span>`
      : "";

    const row = document.createElement("div");
    row.className = "f10-item" + (isMod ? " modified" : "") + (!supported ? " unsupported" : "");
    row.innerHTML = `
      <div class="f10-info">
        <div class="f10-title-row">
          <span class="f10-name">${escapeHtml(label)}</span>
          <span class="mini-badge ${item.live ? "badge-live" : "badge-restart"}">${item.live ? t("liveTag") : t("restartTag")}</span>
          ${portTag}
        </div>
        <div class="f10-key">${item.key}</div>
        <div class="f10-desc">${escapeHtml(desc)}</div>
      </div>
      <div class="f10-control"></div>
    `;

    const sel = document.createElement("select");
    const vals = item.values.includes(curVal) ? item.values : [...item.values, curVal];
    for (const v of vals) {
      const o = document.createElement("option");
      o.value = v;
      o.textContent = v;
      sel.appendChild(o);
    }
    sel.value = curVal;
    sel.addEventListener("change", async () => {
      activeProfile().ActivePreset = "";
      await syncIniKey(item.key, sel.value);
      if (item.key === "frame_rate" && sel.value !== "default") {
        activeProfile().Fps = sel.value;
        await persistState();
      }
      renderQuickControls();
      renderF10Tab();
    });
    row.querySelector(".f10-control").appendChild(sel);
    listEl.appendChild(row);
  }
}

async function syncIniKey(key, value) {
  const pid = activePort();
  const ini = activeIni();
  ini[key] = value;
  if (!app.state[pid].Data) return;
  try {
    const updated = await invoke("write_ini", {
      port_id: pid,
      settings: { [key]: value },
    });
    app.iniByPort[pid] = updated;
    setStatus(`F10 · ${key} = ${value}`);
  } catch (err) {
    setStatus(err.message, "error");
  }
}

// ---------- Save Game Manager Tab ----------
function renderSavesTab() {
  const grid = document.getElementById("savesOverviewGrid");
  grid.innerHTML = "";

  for (const id of PORT_ORDER) {
    const info = app.savesByPort[id] || { exists: false, file_count: 0, total_bytes: 0, containers: [], last_modified: "" };
    const card = document.createElement("div");
    card.className = "save-port-card" + (app.saveSelectedPort === id ? " selected" : "");
    const slotsHtml = (info.containers || [])
      .map((s) => `<span class="slot-chip">${escapeHtml(s)}</span>`)
      .join("");
    card.innerHTML = `
      <div class="save-port-top">
        <strong>${PORT_NAMES[id]}</strong>
        <span class="version-pill">${info.exists ? `${info.file_count} ${t("filesLabel")}` : t("noSavesFound")}</span>
      </div>
      <div class="save-stats">
        <span>${formatBytes(info.total_bytes)}</span>
        <span>${info.last_modified || "—"}</span>
      </div>
      <div class="slot-chips">${slotsHtml || `<span class="muted">${t("noSavesFound")}</span>`}</div>
    `;
    card.addEventListener("click", () => {
      app.saveSelectedPort = id;
      renderSavesTab();
    });
    grid.appendChild(card);
  }

  const selInfo = app.savesByPort[app.saveSelectedPort] || {};
  document.getElementById("saveSelectedSubtitle").textContent =
    `${PORT_NAMES[app.saveSelectedPort]} — ${selInfo.saves_dir || "—"}`;

  // Ensure transfer target isn't the same as source
  const tSel = document.getElementById("transferTargetPort");
  if (tSel.value === app.saveSelectedPort) {
    tSel.value = PORT_ORDER.find((x) => x !== app.saveSelectedPort) || "gimzzy";
  }

  // Backup count & list
  document.getElementById("savesBackupCount").textContent = String((app.backups || []).length);
  const filter = document.getElementById("backupFilterPort").value;
  const listEl = document.getElementById("backupsList");
  listEl.innerHTML = "";

  const filtered = (app.backups || []).filter((b) => filter === "all" || b.port_id === filter);
  if (!filtered.length) {
    listEl.innerHTML = `<p class="muted">${t("noBackupsYet")}</p>`;
    return;
  }

  for (const b of filtered) {
    const row = document.createElement("div");
    row.className = "backup-row";
    row.innerHTML = `
      <div class="backup-info">
        <div class="backup-title">
          <span class="mini-badge badge-port">${b.port_name}</span>
          <span class="mini-badge ${b.is_auto ? "badge-live" : "badge-restart"}">${b.is_auto ? t("autoBadge") : t("manualBadge")}</span>
          <span>${escapeHtml(b.label || b.filename)}</span>
        </div>
        <div class="backup-sub">${b.created_at} · ${b.file_count} ${t("filesLabel")} · ${formatBytes(b.zip_bytes)} ZIP</div>
      </div>
      <div class="row-actions">
        <button class="secondary-btn small-btn btn-restore">${t("restore")} → ${PORT_NAMES[app.saveSelectedPort]}</button>
        <button class="danger-btn small-btn btn-del">${t("delete")}</button>
      </div>
    `;
    row.querySelector(".btn-restore").addEventListener("click", async () => {
      const target = app.saveSelectedPort;
      if (!confirm(t("confirmRestore").replace("{port}", PORT_NAMES[target]))) return;
      try {
        app.busy = true;
        setStatus(`${t("restore")}...`, "busy");
        const res = await invoke("restore_backup", {
          backup_path: b.path,
          target_port_id: target,
          restore_storage: document.getElementById("chkIncludeStorage").checked,
          restore_ini: document.getElementById("chkIncludeIni").checked,
        });
        app.savesByPort[target] = res.saves;
        app.iniByPort[target] = res.ini;
        app.backups = res.backups;
        renderAll();
        setStatus(`${PORT_NAMES[target]}: ${res.restored_files} ${t("filesLabel")} restored.`);
      } catch (err) {
        setStatus(err.message, "error");
      } finally {
        app.busy = false;
      }
    });
    row.querySelector(".btn-del").addEventListener("click", async () => {
      if (!confirm(t("confirmDeleteBackup"))) return;
      try {
        const res = await invoke("delete_backup", { path: b.path });
        app.backups = res.backups;
        renderSavesTab();
      } catch (err) {
        setStatus(err.message, "error");
      }
    });
    listEl.appendChild(row);
  }
}

// ---------- Updates & Paths Tab ----------
function renderUpdatesTab() {
  document.getElementById("appVersionBadge").textContent = `v${app.version}`;
  document.getElementById("launcherVersionLine").textContent = `Vice Ports v${app.version} · github.com/${app.repo}`;
  document.getElementById("chkAutoCheckLauncher").checked = app.state.AutoCheckLauncher !== false;
  document.getElementById("chkAutoCheckPorts").checked = app.state.AutoCheckPorts !== false;
  document.getElementById("chkAutoSetupOnLaunch").checked = app.state.AutoSetupOnLaunch !== false;
  document.getElementById("settingsGamePath").textContent = app.state.Game || t("noGameSelected");

  // Launcher update status box & hero pill
  const lu = app.launcherUpdate;
  const pill = document.getElementById("launcherUpdatePill");
  const banner = document.getElementById("launcherUpdateBanner");
  const statusBox = document.getElementById("launcherUpdateStatusBox");

  if (lu && lu.has_update) {
    pill.textContent = `↑ v${lu.latest_version}`;
    pill.classList.remove("hidden");
    banner.classList.remove("hidden");
    document.getElementById("launcherUpdateTitle").textContent = `${t("launcherUpdateReady")}: v${lu.latest_version}`;
    document.getElementById("launcherUpdateDesc").textContent = `${lu.asset_name} (${formatBytes(lu.size_bytes)})`;
    statusBox.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;">
        <div><strong>${t("launcherUpdateReady")}: v${lu.latest_version}</strong><br/><span class="muted">${lu.asset_name} · ${formatBytes(lu.size_bytes)}</span></div>
        <button class="primary-btn small-btn" id="btnInstallLauncherUpdate2">${t("installUpdate")}</button>
      </div>
    `;
    document.getElementById("btnInstallLauncherUpdate2").addEventListener("click", triggerLauncherUpdate);
  } else {
    pill.classList.add("hidden");
    banner.classList.add("hidden");
    statusBox.textContent = lu && lu.error
      ? lu.error
      : `${t("launcherUpToDate")} (v${app.version}).`;
  }

  // Ports list (VODKA first!)
  const list = document.getElementById("portPathsList");
  list.innerHTML = "";
  for (const id of PORT_ORDER) {
    const p = app.state[id];
    const upd = app.portUpdates[id];
    let badgeHtml = `<span class="version-pill">${p.Root ? (p.Version ? `v${p.Version}` : t("detected")) : t("notDetected")}</span>`;
    if (id === "dagorhir" && app.cpu && app.cpu.dagorhir_variant) {
      badgeHtml += ` <span class="mini-badge badge-port">${app.cpu.dagorhir_variant}</span>`;
    }
    if (id === "darner") {
      badgeHtml += ` <span class="mini-badge badge-live">DLSS 5</span>`;
    }
    if (upd && upd.has_update) {
      badgeHtml += ` <span class="port-upd-badge">↑ v${upd.latest_version} ${t("updateAvailable")}</span>`;
    } else if (upd && upd.latest_version && !p.Root && !upd.error) {
      badgeHtml += ` <span class="version-pill">Latest: v${upd.latest_version}</span>`;
    } else if (upd && upd.latest_version && p.Root && !upd.error) {
      badgeHtml += ` <span class="mini-badge badge-live">${t("upToDate")} (v${upd.latest_version})</span>`;
    } else if (upd && upd.error) {
      badgeHtml += ` <span class="muted">${escapeHtml(upd.error)}</span>`;
    }

    const card = document.createElement("div");
    card.className = "port-path-card";
    card.innerHTML = `
      <div class="port-path-head">
        <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
          <strong>${PORT_NAMES[id]}</strong>
          ${badgeHtml}
        </div>
        <div class="row-actions">
          <button class="primary-btn small-btn btn-upd-port">${p.Root ? t("btnUpdatePort") : t("btnDownloadPort")}</button>
          ${p.Root && id === "vodka" ? `<button class="secondary-btn small-btn btn-runtimes">${t("runtimesShort")}</button>` : ""}
          ${p.Root ? `<button class="secondary-btn small-btn btn-nv-prof">${t("nvProfileShort")}</button>` : ""}
          ${p.Root ? `<button class="ghost-btn small-btn btn-open-log">${t("openLogShort")}</button>` : ""}
          <button class="secondary-btn small-btn btn-pick-root">${t("choosePortDir")}</button>
          <button class="ghost-btn small-btn btn-pick-data">${t("chooseDataDir")}</button>
          <button class="ghost-btn small-btn btn-pick-cache">${t("chooseCacheDir")}</button>
        </div>
      </div>
      <div class="port-path-rows">
        <div class="path-mini"><span class="path-label">Root</span><span class="path-value">${escapeHtml(p.Root || "—")}</span></div>
        <div class="path-mini"><span class="path-label">Data / Saves</span><span class="path-value">${escapeHtml(p.Data || "—")}</span></div>
        <div class="path-mini"><span class="path-label">Shader Cache</span><span class="path-value">${escapeHtml(p.Cache || "—")}</span></div>
      </div>
    `;
    card.querySelector(".btn-upd-port").addEventListener("click", () => triggerPortUpdate(id));
    const rtBtn = card.querySelector(".btn-runtimes");
    if (rtBtn) {
      rtBtn.addEventListener("click", () => runInstallRuntimes(id));
    }
    const nvBtn = card.querySelector(".btn-nv-prof");
    if (nvBtn) {
      nvBtn.addEventListener("click", () => runNvidiaProfile(id));
    }
    const logBtn = card.querySelector(".btn-open-log");
    if (logBtn) {
      logBtn.addEventListener("click", () => {
        invoke("open_log_file", { port_id: id }).catch((e) => setStatus(e.message, "error"));
      });
    }
    card.querySelector(".btn-pick-root").addEventListener("click", async () => {
      try {
        const res = await invoke("choose_port", { port_id: id });
        if (!res.cancelled) {
          app.state = res.state;
          app.iniByPort[id] = res.ini;
          app.savesByPort[id] = res.saves;
          renderAll();
          setStatus(`${PORT_NAMES[id]} saved.`);
        }
      } catch (err) { setStatus(err.message, "error"); }
    });
    card.querySelector(".btn-pick-data").addEventListener("click", async () => {
      try {
        const res = await invoke("choose_data_dir", { port_id: id });
        if (!res.cancelled) {
          app.state = res.state;
          app.iniByPort[id] = res.ini;
          app.savesByPort[id] = res.saves;
          renderAll();
        }
      } catch (err) { setStatus(err.message, "error"); }
    });
    card.querySelector(".btn-pick-cache").addEventListener("click", async () => {
      try {
        const res = await invoke("choose_cache_dir", { port_id: id });
        if (!res.cancelled) {
          app.state = res.state;
          renderAll();
        }
      } catch (err) { setStatus(err.message, "error"); }
    });
    list.appendChild(card);
  }
}

function renderAll() {
  applyTranslations();
  renderPortsStrip();
  renderMonitors();
  renderPresets();
  renderQuickControls();
  renderF10Tab();
  renderControlsTab();
  renderSavesTab();
  renderUpdatesTab();
}

async function persistState() {
  try {
    await invoke("save_state", app.state);
  } catch (err) {
    setStatus(err.message, "error");
  }
}

// ---------- Update Actions ----------
async function checkAllUpdates(silent = false) {
  if (!silent) setStatus(t("checking"), "busy");
  const tasks = [];
  tasks.push(
    invoke("check_all_port_updates").catch((e) => {
      if (!silent) setStatus(e.message, "error");
    })
  );
  tasks.push(
    invoke("check_launcher_update").catch(() => {})
  );
  await Promise.all(tasks);
  if (!silent) setStatus(t("readyStatus"));
}

async function triggerPortUpdate(portId) {
  if (app.busy) return;
  try {
    app.busy = true;
    setProgress(5, true);
    setStatus(`${t("checking")} (${PORT_NAMES[portId]})...`, "busy");
    renderQuickControls();
    const res = await invoke("update_port", { port_id: portId });
    app.state = res.state;
    app.iniByPort[portId] = res.ini;
    app.savesByPort[portId] = res.saves;
    if (app.portUpdates[portId]) {
      app.portUpdates[portId].has_update = false;
      app.portUpdates[portId].installed_version = app.state[portId].Version;
    }
    setProgress(0, false);
    setStatus(res.message);
    renderAll();
  } catch (err) {
    setProgress(0, false);
    setStatus(err.message, "error");
  } finally {
    app.busy = false;
    renderQuickControls();
  }
}

async function triggerLauncherUpdate() {
  const lu = app.launcherUpdate;
  if (!lu || !lu.download_url || app.busy) return;
  try {
    app.busy = true;
    setProgress(8, true);
    setStatus(`Updating Vice Ports → v${lu.latest_version}...`, "busy");
    const res = await invoke("apply_launcher_update", {
      download_url: lu.download_url,
      sha256: lu.sha256,
      size_bytes: lu.size_bytes,
    });
    if (res && res.needs_elevation) {
      app.busy = false;
      setProgress(0, false);
      setStatus(t("adminUpdateTitle"), "error");
      showUpdateAdminModal(res);
    }
  } catch (err) {
    app.busy = false;
    setProgress(0, false);
    setStatus(err.message, "error");
  }
}

function showUpdateAdminModal(info) {
  document.getElementById("adminModalPath").textContent = info.target_dir || "—";
  document.getElementById("adminModalDesc").textContent = info.already_elevated
    ? t("adminAlreadyElevatedDesc")
    : t("adminUpdateDesc");
  const adminBtn = document.getElementById("btnUpdateAsAdmin");
  adminBtn.classList.toggle("hidden", !!info.already_elevated);
  const noteEl = document.getElementById("adminModalNote");
  noteEl.textContent = "";
  noteEl.classList.add("hidden");
  document.getElementById("updateAdminModal").classList.remove("hidden");
}

function escapeHtml(s) {
  return String(s || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// ---------- Push Events from Rust ----------
window.__vpEvent = (kind, data) => {
  if (kind === "progress") {
    setProgress(data.percent || 0, true);
    setStatus(data.message || "", "busy", `${data.percent || 0}%`);
  } else if (kind === "port_update_result") {
    app.portUpdates[data.port_id] = data;
    renderPortsStrip();
    renderUpdatesTab();
  } else if (kind === "launcher_update_result") {
    app.launcherUpdate = data;
    renderPortsStrip();
    renderUpdatesTab();
  } else if (kind === "setup_status") {
    setStatus(data.message || "", "busy");
  } else if (kind === "game_restarting") {
    setStatus(t("restartingGame"), "busy");
  } else if (kind === "game_exited") {
    app.gameRunning = false;
    if (data.ini) app.iniByPort[data.port_id] = data.ini;
    if (data.saves) app.savesByPort[data.port_id] = data.saves;
    if (data.backups) app.backups = data.backups;
    renderAll();
    if (data.exit_code === 0) {
      setStatus(t("gameClosedOk"));
    } else if (data.error_info) {
      const ei = data.error_info;
      const title = app.lang === "es" ? ei.title_es : ei.title_en;
      setStatus(`${title} (${ei.symbolic} · ${ei.hex_code})`, "error");
      showCrashModal(data.port_id, ei);
    } else {
      setStatus(`${t("gameClosedErr")} ${data.exit_code}.`, "error");
    }
  }
};

function showCrashModal(portId, ei) {
  app.lastCrash = { portId, ei };
  document.getElementById("crashSymBadge").textContent = ei.symbolic || "PORT_ERROR";
  document.getElementById("crashHexBadge").textContent = `${ei.hex_code} (${ei.exit_code})`;
  document.getElementById("crashTitle").textContent =
    `${PORT_NAMES[portId] || portId}: ${app.lang === "es" ? ei.title_es : ei.title_en}`;
  document.getElementById("crashDetail").textContent =
    app.lang === "es" ? ei.detail_es : ei.detail_en;

  const tipsEl = document.getElementById("crashTips");
  tipsEl.innerHTML = "";
  const tips = app.lang === "es" ? ei.tips_es : ei.tips_en;
  for (const tip of tips || []) {
    const li = document.createElement("li");
    li.textContent = tip;
    tipsEl.appendChild(li);
  }

  const logWrap = document.getElementById("crashLogWrap");
  if (ei.log_tail && ei.log_tail.trim()) {
    document.getElementById("crashLogTail").textContent = ei.log_tail;
    logWrap.classList.remove("hidden");
  } else {
    logWrap.classList.add("hidden");
  }

  const rtBtn = document.getElementById("btnCrashInstallRuntimes");
  rtBtn.classList.toggle("hidden", !ei.suggest_streamline);
  const nvBtn = document.getElementById("btnCrashApplyNv");
  nvBtn.classList.toggle("hidden", !ei.suggest_nvprofile);
  document.getElementById("crashModal").classList.remove("hidden");
}

async function runInstallRuntimes(portId) {
  if (app.busy) return;
  try {
    app.busy = true;
    setProgress(15, true);
    setStatus(`${PORT_NAMES[portId]}: downloading & verifying Streamline + DLSS + MFG + FSR runtimes...`, "busy");
    renderQuickControls();
    await invoke("install_port_runtimes", { port_id: portId });
    setProgress(0, false);
    setStatus(`${PORT_NAMES[portId]}: ${t("runtimesInstalledOk")}`);
  } catch (err) {
    setProgress(0, false);
    setStatus(err.message, "error");
  } finally {
    app.busy = false;
    renderQuickControls();
  }
}

async function runNvidiaProfile(portId) {
  try {
    setStatus("Applying NVIDIA Shader Heap profile (UAC)...", "busy");
    await invoke("apply_nvidia_profile", { port_id: portId });
    setStatus(`${PORT_NAMES[portId]}: ${t("nvAppliedOk")}`);
  } catch (err) {
    setStatus(err.message, "error");
  }
}

// ---------- Wire DOM Listeners ----------
function bindEvents() {
  // Language switch
  document.querySelectorAll(".lang-btn").forEach((btn) => {
    btn.addEventListener("click", async () => {
      app.lang = btn.dataset.lang;
      app.state.Language = app.lang;
      await persistState();
      renderAll();
    });
  });

  // Port cards
  document.querySelectorAll(".port-card").forEach((card) => {
    card.addEventListener("click", async () => {
      const id = card.dataset.port;
      app.state.Selected = id;
      app.saveSelectedPort = id;
      await persistState();
      renderAll();
    });
  });

  // Tabs
  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => switchTab(btn.dataset.tab));
  });
  document.getElementById("btnJumpF10").addEventListener("click", () => switchTab("f10"));
  document.getElementById("launcherUpdatePill").addEventListener("click", () => switchTab("updates"));

  // Check updates button
  document.getElementById("btnCheckUpdates").addEventListener("click", () => checkAllUpdates(false));
  document.getElementById("btnCheckAllPortsNow").addEventListener("click", () => checkAllUpdates(false));
  document.getElementById("btnCheckLauncherNow").addEventListener("click", async () => {
    setStatus(t("checking"), "busy");
    await invoke("check_launcher_update");
    setStatus(t("readyStatus"));
  });
  document.getElementById("btnInstallLauncherUpdate").addEventListener("click", triggerLauncherUpdate);
  document.getElementById("btnOpenRepo").addEventListener("click", () => {
    invoke("open_url", { url: `https://github.com/${app.repo}` });
  });

  // Quick setup fields
  document.getElementById("qResolution").addEventListener("change", async (e) => {
    const val = e.target.value;
    const customField = document.getElementById("customResField");
    if (val === "__custom__") {
      customField.classList.remove("hidden");
      document.getElementById("qCustomRes").focus();
      return;
    }
    customField.classList.add("hidden");
    activeProfile().Resolution = val;
    activeProfile().ActivePreset = "";
    await persistState();
    await syncIniKey("resolution", val === "Original" ? "default" : val);
    renderPresets();
  });

  document.getElementById("qCustomRes").addEventListener("change", async (e) => {
    const val = e.target.value.trim();
    if (/^\d{3,5}x\d{3,5}$/i.test(val)) {
      activeProfile().Resolution = val.toLowerCase();
      await persistState();
      await syncIniKey("resolution", val.toLowerCase());
    }
  });

  document.getElementById("qConsole").addEventListener("change", async (e) => {
    activeProfile().Console = e.target.value;
    activeProfile().ActivePreset = "";
    await persistState();
    renderPresets();
  });

  document.getElementById("qDisplay").addEventListener("change", async (e) => {
    activeProfile().Display = e.target.value;
    await persistState();
  });

  document.getElementById("qFps").addEventListener("change", async (e) => {
    activeProfile().Fps = e.target.value;
    await persistState();
    await syncIniKey("frame_rate", e.target.value);
    renderF10Tab();
  });

  document.getElementById("qUpscaler").addEventListener("change", async (e) => {
    activeProfile().ActivePreset = "";
    await syncIniKey("upscaler", e.target.value);
    renderPresets();
    renderF10Tab();
  });

  document.getElementById("qUpscalerMode").addEventListener("change", async (e) => {
    activeProfile().ActivePreset = "";
    await syncIniKey("upscaler_mode", e.target.value);
    renderPresets();
    renderF10Tab();
  });

  document.getElementById("qFrameGen").addEventListener("change", async (e) => {
    activeProfile().ActivePreset = "";
    await syncIniKey("frame_generation", e.target.value);
    renderPresets();
    renderF10Tab();
  });

  document.getElementById("qFrameGenerator").addEventListener("change", async (e) => {
    activeProfile().ActivePreset = "";
    await syncIniKey("frame_generator", e.target.value);
    renderPresets();
    renderF10Tab();
  });

  document.getElementById("qReflex").addEventListener("change", async (e) => {
    await syncIniKey("reflex", e.target.value);
    renderF10Tab();
  });

  document.getElementById("qStreamBudget").addEventListener("change", async (e) => {
    activeProfile().StreamBudget = e.target.value;
    await persistState();
  });

  document.getElementById("qOffline").addEventListener("change", async (e) => {
    activeProfile().Offline = e.target.checked;
    await persistState();
  });

  document.getElementById("qSkipIntro").addEventListener("change", async (e) => {
    activeProfile().SkipIntro = e.target.checked;
    await persistState();
  });

  document.getElementById("qUltrawide").addEventListener("change", async (e) => {
    activeProfile().Ultrawide = e.target.checked;
    await persistState();
  });

  document.getElementById("qAutoBackup").addEventListener("change", async (e) => {
    app.state.AutoBackupOnLaunch = e.target.checked;
    await persistState();
  });

  // Play & Quick buttons
  document.getElementById("btnPlay").addEventListener("click", async () => {
    if (app.busy || app.gameRunning) return;
    const pid = activePort();
    try {
      app.gameRunning = true;
      renderQuickControls();
      setStatus(`${t("runningGame")} ${PORT_NAMES[pid]}...`, "busy");
      const res = await invoke("launch_port", {
        port_id: pid,
        state: app.state,
        ini: activeIni(),
      });
      if (res.backups) {
        app.backups = res.backups;
        renderSavesTab();
      }
    } catch (err) {
      app.gameRunning = false;
      renderQuickControls();
      setStatus(err.message, "error");
    }
  });

  document.getElementById("btnUpdateActivePort").addEventListener("click", () => {
    triggerPortUpdate(activePort());
  });

  document.getElementById("btnQuickBackup").addEventListener("click", async () => {
    const pid = activePort();
    try {
      setStatus("Creating backup...", "busy");
      const res = await invoke("create_backup", {
        port_id: pid,
        label: "Quick backup",
        include_storage: true,
        include_ini: true,
      });
      app.backups = res.backups;
      renderSavesTab();
      setStatus(`Backup created: ${res.backup.filename}`);
    } catch (err) { setStatus(err.message, "error"); }
  });

  document.getElementById("btnOpenSavesQuick").addEventListener("click", () => {
    invoke("open_folder", { kind: "saves", port_id: activePort() }).catch((e) => setStatus(e.message, "error"));
  });

  // Custom Preset Modal
  document.getElementById("btnSaveCustomPreset").addEventListener("click", () => {
    document.getElementById("customPresetNameInput").value = "";
    document.getElementById("presetModal").classList.remove("hidden");
    document.getElementById("customPresetNameInput").focus();
  });
  document.getElementById("btnCancelPresetModal").addEventListener("click", () => {
    document.getElementById("presetModal").classList.add("hidden");
  });
  document.getElementById("btnConfirmPresetModal").addEventListener("click", async () => {
    const name = document.getElementById("customPresetNameInput").value.trim();
    if (!name) return;
    const p = activeProfile();
    const id = "custom_" + Date.now();
    app.state.CustomPresets = app.state.CustomPresets || [];
    const savedIni = { ...activeIni() };
    delete savedIni.resolution;
    app.state.CustomPresets.push({
      id,
      name,
      console: p.Console,
      resolution: "",
      fps: p.Fps,
      display: p.Display,
      upscaler: p.Upscaler,
      frames: p.Frames,
      ini: savedIni,
    });
    p.ActivePreset = id;
    await persistState();
    document.getElementById("presetModal").classList.add("hidden");
    renderPresets();
    setStatus(`Preset saved: ${name}`);
  });

  // Crash Diagnostics Modal buttons
  const closeCrash = () => document.getElementById("crashModal").classList.add("hidden");
  document.getElementById("btnCloseCrashModal").addEventListener("click", closeCrash);
  document.getElementById("btnCrashOk").addEventListener("click", closeCrash);
  document.getElementById("btnCrashInstallRuntimes").addEventListener("click", async () => {
    if (!app.lastCrash) return;
    await runInstallRuntimes(app.lastCrash.portId);
  });
  document.getElementById("btnCrashApplyNv").addEventListener("click", async () => {
    if (!app.lastCrash) return;
    await runNvidiaProfile(app.lastCrash.portId);
  });
  document.getElementById("btnCrashOpenLog").addEventListener("click", () => {
    if (!app.lastCrash) return;
    invoke("open_log_file", {
      port_id: app.lastCrash.portId,
      path: app.lastCrash.ei.log_path || "",
    }).catch((e) => setStatus(e.message, "error"));
  });

  // Protected Folder Update Modal (Admin relaunch + Manual replace fallback)
  const closeAdminModal = () => document.getElementById("updateAdminModal").classList.add("hidden");
  document.getElementById("btnCloseAdminModal").addEventListener("click", closeAdminModal);
  document.getElementById("btnUpdateAdminCancel").addEventListener("click", closeAdminModal);
  document.getElementById("btnUpdateOpenDir").addEventListener("click", () => {
    invoke("open_folder", { kind: "exe_dir", port_id: activePort() }).catch((e) => setStatus(e.message, "error"));
  });
  document.getElementById("btnUpdateAsAdmin").addEventListener("click", async () => {
    const noteEl = document.getElementById("adminModalNote");
    try {
      setStatus("Requesting Administrator privileges (UAC)...", "busy");
      await invoke("relaunch_as_admin", { auto_update: true });
    } catch (err) {
      noteEl.textContent = t("adminUacCancelled");
      noteEl.classList.remove("hidden");
      setStatus(t("adminUacCancelled"), "error");
    }
  });
  document.getElementById("btnUpdateManualDl").addEventListener("click", async () => {
    const lu = app.launcherUpdate;
    if (!lu || !lu.download_url || app.busy) return;
    const noteEl = document.getElementById("adminModalNote");
    try {
      app.busy = true;
      setProgress(10, true);
      setStatus("Downloading VicePorts.exe...", "busy");
      const res = await invoke("download_launcher_update_manual", {
        download_url: lu.download_url,
        sha256: lu.sha256,
        size_bytes: lu.size_bytes,
      });
      setProgress(0, false);
      const msg = `${t("manualReplaceReady")} (${res.file_path})`;
      noteEl.textContent = msg;
      noteEl.classList.remove("hidden");
      setStatus(t("manualReplaceReady"));
    } catch (err) {
      setProgress(0, false);
      noteEl.textContent = err.message;
      noteEl.classList.remove("hidden");
      setStatus(err.message, "error");
    } finally {
      app.busy = false;
    }
  });

  // Key / Mouse Capture Modal + Controls Tab buttons
  bindControlsEvents();

  // F10 Toolbar
  document.getElementById("f10Search").addEventListener("input", (e) => {
    app.f10Search = e.target.value;
    renderF10Tab();
  });
  document.getElementById("f10OnlyModified").addEventListener("change", (e) => {
    app.f10OnlyModified = e.target.checked;
    renderF10Tab();
  });
  document.getElementById("btnReloadIni").addEventListener("click", async () => {
    const pid = activePort();
    try {
      const fresh = await invoke("read_ini", { port_id: pid });
      app.iniByPort[pid] = fresh;
      renderAll();
      setStatus(`Reloaded settings.ini (${PORT_NAMES[pid]}).`);
    } catch (err) { setStatus(err.message, "error"); }
  });
  document.getElementById("btnResetAllF10").addEventListener("click", async () => {
    if (!confirm(t("confirmResetF10"))) return;
    const pid = activePort();
    const reset = {};
    for (const item of F10_CATALOG) reset[item.key] = "default";
    app.iniByPort[pid] = reset;
    activeProfile().ActivePreset = "console_default";
    await persistState();
    if (app.state[pid].Data) {
      try {
        app.iniByPort[pid] = await invoke("write_ini", { port_id: pid, settings: reset });
      } catch (err) { setStatus(err.message, "error"); }
    }
    renderAll();
    setStatus(`F10 settings reset to default (${PORT_NAMES[pid]}).`);
  });

  // Saves Tab Actions
  document.getElementById("btnOpenBackupsFolder").addEventListener("click", () => {
    invoke("open_folder", { kind: "backups", port_id: app.saveSelectedPort });
  });
  document.getElementById("backupFilterPort").addEventListener("change", renderSavesTab);

  document.getElementById("btnCreateBackup").addEventListener("click", async () => {
    const pid = app.saveSelectedPort;
    const label = document.getElementById("backupLabelInput").value.trim() || "Manual backup";
    try {
      setStatus("Creating backup...", "busy");
      const res = await invoke("create_backup", {
        port_id: pid,
        label,
        include_storage: document.getElementById("chkIncludeStorage").checked,
        include_ini: document.getElementById("chkIncludeIni").checked,
      });
      document.getElementById("backupLabelInput").value = "";
      app.backups = res.backups;
      renderSavesTab();
      setStatus(`Backup created: ${res.backup.filename}`);
    } catch (err) { setStatus(err.message, "error"); }
  });

  document.getElementById("btnExportSaves").addEventListener("click", async () => {
    const pid = app.saveSelectedPort;
    try {
      const res = await invoke("export_saves", {
        port_id: pid,
        include_storage: document.getElementById("chkIncludeStorage").checked,
        include_ini: document.getElementById("chkIncludeIni").checked,
      });
      if (!res.cancelled) setStatus(`Exported saves: ${res.path}`);
    } catch (err) { setStatus(err.message, "error"); }
  });

  document.getElementById("btnImportSaves").addEventListener("click", async () => {
    const pid = app.saveSelectedPort;
    try {
      const res = await invoke("import_saves", {
        port_id: pid,
        restore_storage: document.getElementById("chkIncludeStorage").checked,
        restore_ini: document.getElementById("chkIncludeIni").checked,
      });
      if (!res.cancelled) {
        app.savesByPort[pid] = res.saves;
        app.iniByPort[pid] = res.ini;
        app.backups = res.backups;
        renderAll();
        setStatus(`Imported ${res.imported_files} files into ${PORT_NAMES[pid]}.`);
      }
    } catch (err) { setStatus(err.message, "error"); }
  });

  document.getElementById("btnTransferSaves").addEventListener("click", async () => {
    const fromId = app.saveSelectedPort;
    const toId = document.getElementById("transferTargetPort").value;
    if (fromId === toId) return;
    if (!confirm(t("confirmTransfer").replace("{from}", PORT_NAMES[fromId]).replace("{to}", PORT_NAMES[toId]))) return;
    try {
      setStatus(`Transferring ${PORT_NAMES[fromId]} → ${PORT_NAMES[toId]}...`, "busy");
      const res = await invoke("transfer_saves", {
        from_port_id: fromId,
        to_port_id: toId,
        include_storage: document.getElementById("chkIncludeStorage").checked,
      });
      app.savesByPort[toId] = res.to_saves;
      app.backups = res.backups;
      renderSavesTab();
      setStatus(`Transferred ${res.transferred_files} files to ${PORT_NAMES[toId]}.`);
    } catch (err) { setStatus(err.message, "error"); }
  });

  // Updates & Paths toggles
  document.getElementById("chkAutoCheckLauncher").addEventListener("change", async (e) => {
    app.state.AutoCheckLauncher = e.target.checked;
    await persistState();
  });
  document.getElementById("chkAutoCheckPorts").addEventListener("change", async (e) => {
    app.state.AutoCheckPorts = e.target.checked;
    await persistState();
  });
  document.getElementById("chkAutoSetupOnLaunch").addEventListener("change", async (e) => {
    app.state.AutoSetupOnLaunch = e.target.checked;
    await persistState();
  });
  document.getElementById("btnChooseGame").addEventListener("click", async () => {
    try {
      const res = await invoke("choose_game");
      if (!res.cancelled) {
        app.state = res.state;
        renderAll();
        setStatus("Game path updated.");
      }
    } catch (err) { setStatus(err.message, "error"); }
  });
  document.getElementById("btnOpenGameDir").addEventListener("click", () => {
    invoke("open_folder", { kind: "game", port_id: activePort() });
  });
}

function switchTab(tab) {
  app.activeTab = tab;
  document.querySelectorAll(".tab-btn").forEach((b) => {
    b.classList.toggle("active", b.dataset.tab === tab);
  });
  document.querySelectorAll(".tab-panel").forEach((p) => {
    p.classList.toggle("active", p.id === `panel-${tab}`);
  });
  const ws = document.querySelector(".workspace");
  if (ws) ws.scrollTop = 0;
}

// ---------- Bootstrap ----------
async function boot() {
  bindEvents();
  try {
    const data = await invoke("get_bootstrap");
    app.version = data.app_version;
    app.repo = data.repo;
    app.cpu = data.cpu || { name: "", is_zen5: false, dagorhir_variant: "Universal" };
    const dagTag = document.getElementById("dagorhirCpuTag");
    if (dagTag && app.cpu.dagorhir_variant) {
      dagTag.textContent = app.cpu.is_zen5 ? "ZEN 5" : "0.1%";
    }
    app.state = data.state;
    app.monitors = data.monitors || [];
    app.presets = data.presets || [];
    app.iniByPort = data.ini_by_port || {};
    app.controlsByPort = data.controls_by_port || {};
    app.savesByPort = data.saves_by_port || {};
    app.backups = data.backups || [];
    app.backupsDir = data.backups_dir || "";
    app.gameRunning = !!data.is_game_running;
    app.saveSelectedPort = app.state.Selected || "vodka";

    const params = new URLSearchParams(window.location.search);
    const paramLang = params.get("lang");
    const paramTab = params.get("tab");
    const savedLang = app.state.Language || "auto";
    app.lang =
      paramLang === "en" || paramLang === "es"
        ? paramLang
        : savedLang === "en" || savedLang === "es"
        ? savedLang
        : data.system_language || "es";

    if (paramTab && ["play", "f10", "controls", "saves", "updates"].includes(paramTab)) {
      switchTab(paramTab);
    }

    renderAll();
    const ws = document.querySelector(".workspace");
    if (ws) ws.scrollTop = 0;
    setStatus(t("readyStatus"));

    // Automatic startup update checks!
    const autoUpdateNow = params.get("auto_update") === "1";
    if (autoUpdateNow) {
      try {
        setStatus("Checking & applying Vice Ports update as Administrator...", "busy");
        const lu = await invoke("check_launcher_update");
        app.launcherUpdate = lu;
        renderUpdatesTab();
        if (lu && lu.has_update && lu.download_url) {
          await triggerLauncherUpdate();
        } else {
          setStatus(t("launcherUpToDate"));
        }
      } catch (e) {
        setStatus(e.message, "error");
      }
      return;
    }
    if (app.state.AutoCheckPorts !== false) {
      invoke("check_all_port_updates").catch(() => {});
    }
    if (app.state.AutoCheckLauncher !== false) {
      invoke("check_launcher_update").catch(() => {});
    }
  } catch (err) {
    setStatus(`Boot error: ${err.message}`, "error");
  }
}

document.addEventListener("DOMContentLoaded", boot);

// ============================================================
// KEYBOARD & MOUSE VISUAL STUDIO + CLICK-TO-REBIND ENGINE
// ============================================================

const KM_BINDINGS_SCHEMA = [
  // Movement
  { key: "MoveUp", cat: "move", pad: "LS↑", shortEs: "Adelante", shortEn: "Forward", es: "Mover adelante", en: "Move forward" },
  { key: "MoveDown", cat: "move", pad: "LS↓", shortEs: "Atrás", shortEn: "Back", es: "Mover atrás", en: "Move back" },
  { key: "MoveLeft", cat: "move", pad: "LS←", shortEs: "Izq", shortEn: "Left", es: "Mover izquierda", en: "Move left" },
  { key: "MoveRight", cat: "move", pad: "LS→", shortEs: "Der", shortEn: "Right", es: "Mover derecha", en: "Move right" },
  { key: "Sprint", cat: "move", pad: "AUTO", shortEs: "Auto-Sprint", shortEn: "Auto-Sprint", es: "Tecla Auto-Sprint", en: "Auto-Sprint key", vodkaOnly: true },
  // Combat & On-Foot
  { key: "RT", cat: "combat", pad: "RT", shortEs: "Disparar", shortEn: "Shoot", es: "Disparar / Acelerar", en: "Shoot / Accelerate" },
  { key: "LT", cat: "combat", pad: "LT", shortEs: "Apuntar", shortEn: "Aim", es: "Apuntar / Frenar", en: "Aim / Brake" },
  { key: "A", cat: "combat", pad: "A", shortEs: "Correr/OK", shortEn: "Run/OK", es: "Correr / Confirmar (A)", en: "Sprint / Confirm (A)" },
  { key: "B", cat: "combat", pad: "B", shortEs: "Recargar", shortEn: "Reload", es: "Recargar / Cancelar (B)", en: "Reload / Cancel (B)" },
  { key: "X", cat: "combat", pad: "X", shortEs: "Saltar", shortEn: "Jump", es: "Saltar / Cuerpo a cuerpo (X)", en: "Jump / Melee (X)" },
  { key: "Y", cat: "combat", pad: "Y", shortEs: "Entrar", shortEn: "Enter", es: "Entrar vehículo / Interactuar (Y)", en: "Enter Vehicle / Interact (Y)" },
  { key: "LB", cat: "combat", pad: "LB", shortEs: "Armas", shortEn: "Weapons", es: "Rueda de armas (LB)", en: "Weapon Wheel (LB)" },
  { key: "RB", cat: "combat", pad: "RB", shortEs: "Cubrirse", shortEn: "Cover", es: "Cubrirse (RB)", en: "Take Cover (RB)" },
  { key: "LS", cat: "combat", pad: "LS", shortEs: "Agachar", shortEn: "Crouch", es: "Agacharse / Sigilo (LS)", en: "Crouch / Stealth (LS)" },
  { key: "RS", cat: "combat", pad: "RS", shortEs: "Mirar atrás", shortEn: "Look Back", es: "Mirar atrás (RS)", en: "Look Behind (RS)" },
  { key: "Focus", cat: "combat", pad: "LS+RS", shortEs: "Especial", shortEn: "Special", es: "Habilidad especial / Focus", en: "Special Ability / Focus", vodkaOnly: true },
  { key: "QuickThrow", cat: "combat", pad: "NAT", shortEs: "Granada", shortEn: "Throw", es: "Lanzar granada / Detonar", en: "Quick Throw / Detonate", vodkaOnly: true },
  { key: "SwitchShoulder", cat: "combat", pad: "NAT", shortEs: "Hombro", shortEn: "Shoulder", es: "Cambiar hombro de cámara", en: "Swap Camera Shoulder", vodkaOnly: true },
  { key: "Dive", cat: "combat", pad: "NAT", shortEs: "Bucear", shortEn: "Dive", es: "Bucear bajo el agua", en: "Underwater Dive", vodkaOnly: true },
  // Vehicles & Aircraft
  { key: "Handbrake", cat: "veh", pad: "RB", shortEs: "Freno mano", shortEn: "Handbrake", es: "Freno de mano", en: "Handbrake", vodkaOnly: true },
  { key: "Horn", cat: "veh", pad: "LS", shortEs: "Bocina", shortEn: "Horn", es: "Bocina del vehículo", en: "Vehicle Horn", vodkaOnly: true },
  { key: "Headlights", cat: "veh", pad: "NAT", shortEs: "Luces", shortEn: "Lights", es: "Luces del vehículo", en: "Vehicle Headlights", vodkaOnly: true },
  { key: "VehicleAim", cat: "veh", pad: "NAT", shortEs: "Apuntar auto", shortEn: "Drive-by", es: "Apuntar desde vehículo", en: "Drive-By Aim", vodkaOnly: true },
  { key: "AircraftYawLeft", cat: "veh", pad: "AIR", shortEs: "Timón ←", shortEn: "Yaw L", es: "Avión: timón izquierda", en: "Aircraft Yaw Left", vodkaOnly: true },
  { key: "AircraftYawRight", cat: "veh", pad: "AIR", shortEs: "Timón →", shortEn: "Yaw R", es: "Avión: timón derecha", en: "Aircraft Yaw Right", vodkaOnly: true },
  { key: "AircraftPitchForward", cat: "veh", pad: "AIR", shortEs: "Bajar morro", shortEn: "Pitch Fwd", es: "Avión: inclinar adelante", en: "Aircraft Pitch Forward", vodkaOnly: true },
  { key: "AircraftPitchBack", cat: "veh", pad: "AIR", shortEs: "Subir morro", shortEn: "Pitch Back", es: "Avión: inclinar atrás", en: "Aircraft Pitch Back", vodkaOnly: true },
  { key: "AircraftGear", cat: "veh", pad: "AIR", shortEs: "Tren aterriz.", shortEn: "Gear", es: "Avión: tren de aterrizaje", en: "Aircraft Landing Gear", vodkaOnly: true },
  // D-Pad & Right Stick
  { key: "DpadUp", cat: "dpad", pad: "D↑", shortEs: "Teléf / D↑", shortEn: "Phone/D↑", es: "D-Pad Arriba (Teléfono)", en: "D-Pad Up (Phone)" },
  { key: "DpadDown", cat: "dpad", pad: "D↓", shortEs: "D-Pad ↓", shortEn: "D-Pad ↓", es: "D-Pad Abajo (Personajes)", en: "D-Pad Down (Characters)" },
  { key: "DpadLeft", cat: "dpad", pad: "D←", shortEs: "D-Pad ←", shortEn: "D-Pad ←", es: "D-Pad Izquierda (Radio)", en: "D-Pad Left (Radio)" },
  { key: "DpadRight", cat: "dpad", pad: "D→", shortEs: "Interact/D→", shortEn: "Action/D→", es: "D-Pad Derecha (Acción)", en: "D-Pad Right (Action)" },
  { key: "RightStickMouse", cat: "dpad", pad: "MOD", shortEs: "Mod R-Stick", shortEn: "RStick Mod", es: "Modificador Right Stick / Gatillo", en: "Right Stick / Trigger Modifier", vodkaOnly: true },
  { key: "LookUp", cat: "dpad", pad: "RS↑", shortEs: "Cám ↑", shortEn: "Look ↑", es: "Stick derecho arriba", en: "Right Stick Up" },
  { key: "LookDown", cat: "dpad", pad: "RS↓", shortEs: "Cám ↓", shortEn: "Look ↓", es: "Stick derecho abajo", en: "Right Stick Down" },
  { key: "LookLeft", cat: "dpad", pad: "RS←", shortEs: "Cám ←", shortEn: "Look ←", es: "Stick derecho izquierda", en: "Right Stick Left" },
  { key: "LookRight", cat: "dpad", pad: "RS→", shortEs: "Cám →", shortEn: "Look →", es: "Stick derecho derecha", en: "Right Stick Right" },
  // Menus & System
  { key: "Menu", cat: "sys", pad: "MENU", shortEs: "Pausa", shortEn: "Menu", es: "Menú de pausa", en: "Pause Menu" },
  { key: "View", cat: "sys", pad: "VIEW", shortEs: "Cámara", shortEn: "View", es: "Cambiar cámara (View)", en: "Change Camera (View)" },
];

const KM_CONTROLS_SCHEMA = [
  // Movement
  { key: "move_up", cat: "move", pad: "LS↑", shortEs: "Adelante", shortEn: "Forward", es: "Mover adelante", en: "Move forward" },
  { key: "move_down", cat: "move", pad: "LS↓", shortEs: "Atrás", shortEn: "Back", es: "Mover atrás", en: "Move back" },
  { key: "move_left", cat: "move", pad: "LS←", shortEs: "Izq", shortEn: "Left", es: "Mover izquierda", en: "Move left" },
  { key: "move_right", cat: "move", pad: "LS→", shortEs: "Der", shortEn: "Right", es: "Mover derecha", en: "Move right" },
  { key: "walk", cat: "move", pad: "WALK", shortEs: "Caminar", shortEn: "Walk", es: "Caminar lento", en: "Walk slowly" },
  // Combat & Actions
  { key: "sprint", cat: "combat", pad: "A/LS", shortEs: "Correr", shortEn: "Sprint", es: "Correr / Sprint", en: "Sprint" },
  { key: "jump", cat: "combat", pad: "X", shortEs: "Saltar", shortEn: "Jump", es: "Saltar", en: "Jump" },
  { key: "reload", cat: "combat", pad: "B", shortEs: "Recargar", shortEn: "Reload", es: "Recargar arma", en: "Reload" },
  { key: "enter_vehicle", cat: "combat", pad: "Y", shortEs: "Entrar", shortEn: "Enter", es: "Entrar / Salir vehículo", en: "Enter / Exit Vehicle" },
  { key: "interact", cat: "combat", pad: "E", shortEs: "Interact.", shortEn: "Interact", es: "Interactuar", en: "Interact" },
  { key: "weapon_wheel", cat: "combat", pad: "LB", shortEs: "Armas", shortEn: "Weapons", es: "Rueda de armas", en: "Weapon Wheel" },
  { key: "cover", cat: "combat", pad: "RB", shortEs: "Cubrirse", shortEn: "Cover", es: "Cubrirse", en: "Take Cover" },
  { key: "crouch", cat: "combat", pad: "LS", shortEs: "Agachar", shortEn: "Crouch", es: "Agacharse / Sigilo", en: "Crouch / Stealth" },
  { key: "look_behind", cat: "combat", pad: "RS", shortEs: "Mirar atrás", shortEn: "Look Back", es: "Mirar hacia atrás", en: "Look Behind" },
  { key: "focus", cat: "combat", pad: "LS+RS", shortEs: "Especial", shortEn: "Special", es: "Habilidad especial / Focus", en: "Focus / Special" },
  { key: "shoot_key", cat: "combat", pad: "RT", shortEs: "Disparo alt", shortEn: "Shoot alt", es: "Tecla disparo alternativa", en: "Alternate Shoot Key" },
  { key: "aim_key", cat: "combat", pad: "LT", shortEs: "Apuntar alt", shortEn: "Aim alt", es: "Tecla apuntado alternativa", en: "Alternate Aim Key" },
  // Vehicles
  { key: "handbrake", cat: "veh", pad: "RB", shortEs: "Freno mano", shortEn: "Handbrake", es: "Freno de mano", en: "Handbrake" },
  { key: "horn", cat: "veh", pad: "LS", shortEs: "Bocina", shortEn: "Horn", es: "Bocina", en: "Horn" },
  { key: "headlights", cat: "veh", pad: "B", shortEs: "Luces", shortEn: "Lights", es: "Luces del vehículo", en: "Headlights" },
  { key: "radio_wheel", cat: "veh", pad: "D←", shortEs: "Radio", shortEn: "Radio", es: "Rueda de radio", en: "Radio Wheel" },
  // D-Pad & Puzzles
  { key: "dpad_up", cat: "dpad", pad: "D↑", shortEs: "Teléf / D↑", shortEn: "Phone/D↑", es: "D-Pad Arriba", en: "D-Pad Up" },
  { key: "dpad_down", cat: "dpad", pad: "D↓", shortEs: "D-Pad ↓", shortEn: "D-Pad ↓", es: "D-Pad Abajo", en: "D-Pad Down" },
  { key: "dpad_left", cat: "dpad", pad: "D←", shortEs: "D-Pad ←", shortEn: "D-Pad ←", es: "D-Pad Izquierda", en: "D-Pad Left" },
  { key: "dpad_right", cat: "dpad", pad: "D→", shortEs: "D-Pad →", shortEn: "D-Pad →", es: "D-Pad Derecha", en: "D-Pad Right" },
  { key: "right_stick_mouse", cat: "dpad", pad: "MOD", shortEs: "Mod R-Stick", shortEn: "RStick Mod", es: "Modificador Stick Derecho", en: "Right Stick Mouse Mod" },
  { key: "left_stick_drag", cat: "dpad", pad: "PUZ", shortEs: "Arrastre L", shortEn: "L-Drag", es: "Puzles: arrastrar Stick Izq", en: "Puzzle Left Stick Drag" },
  { key: "right_stick_drag", cat: "dpad", pad: "PUZ", shortEs: "Arrastre R", shortEn: "R-Drag", es: "Puzles: arrastrar Stick Der", en: "Puzzle Right Stick Drag" },
  // System & Menus
  { key: "menu", cat: "sys", pad: "MENU", shortEs: "Pausa", shortEn: "Menu", es: "Menú principal", en: "Menu" },
  { key: "pause", cat: "sys", pad: "PAUSE", shortEs: "Pausa alt", shortEn: "Pause", es: "Pausa", en: "Pause" },
  { key: "view", cat: "sys", pad: "VIEW", shortEs: "Cámara", shortEn: "View", es: "Cambiar cámara", en: "Change View" },
  { key: "map", cat: "sys", pad: "MAP", shortEs: "Mapa", shortEn: "Map", es: "Abrir mapa", en: "Open Map" },
  { key: "confirm", cat: "sys", pad: "A", shortEs: "Aceptar", shortEn: "Confirm", es: "Confirmar en menús", en: "Menu Confirm" },
  { key: "cancel", cat: "sys", pad: "B", shortEs: "Atrás", shortEn: "Cancel", es: "Cancelar / Atrás", en: "Menu Cancel" },
];

const KB_ROWS = [
  [
    { code: "Esc", label: "Esc", fn: true },
    { gap: true },
    { code: "F1", label: "F1", fn: true, hk: "F1" },
    { code: "F2", label: "F2", fn: true },
    { code: "F3", label: "F3", fn: true },
    { code: "F4", label: "F4", fn: true },
    { gap: true },
    { code: "F5", label: "F5", fn: true, hk: "A pie" },
    { code: "F6", label: "F6", fn: true, hk: "Cursor" },
    { code: "F7", label: "F7", fn: true, hk: "1ª Pers" },
    { code: "F8", label: "F8", fn: true, hk: "Cám" },
    { gap: true },
    { code: "F9", label: "F9", fn: true, hk: "FPS" },
    { code: "F10", label: "F10", fn: true, hk: "Menú" },
  ],
  [
    { code: "1", label: "1" }, { code: "2", label: "2" }, { code: "3", label: "3" },
    { code: "4", label: "4" }, { code: "5", label: "5" }, { code: "6", label: "6" },
    { code: "7", label: "7" }, { code: "8", label: "8" }, { code: "9", label: "9" },
    { code: "0", label: "0" }, { code: "Backspace", label: "Bksp", cls: "w-175" },
  ],
  [
    { code: "Tab", label: "Tab", cls: "w-150" },
    { code: "Q", label: "Q" }, { code: "W", label: "W" }, { code: "E", label: "E" },
    { code: "R", label: "R" }, { code: "T", label: "T" }, { code: "Y", label: "Y" },
    { code: "U", label: "U" }, { code: "I", label: "I" }, { code: "O", label: "O" },
    { code: "P", label: "P" }, { code: "[", label: "[", hk: "Sens-" }, { code: "]", label: "]", hk: "Sens+" },
  ],
  [
    { code: "CapsLock", label: "Caps", cls: "w-175" },
    { code: "A", label: "A" }, { code: "S", label: "S" }, { code: "D", label: "D" },
    { code: "F", label: "F" }, { code: "G", label: "G" }, { code: "H", label: "H" },
    { code: "J", label: "J" }, { code: "K", label: "K" }, { code: "L", label: "L" },
    { code: "Enter", label: "Enter", cls: "w-200" },
  ],
  [
    { code: "Shift", label: "Shift", cls: "w-225" },
    { code: "Z", label: "Z" }, { code: "X", label: "X" }, { code: "C", label: "C" },
    { code: "V", label: "V" }, { code: "B", label: "B" }, { code: "N", label: "N" },
    { code: "M", label: "M" },
    { gap: true },
    { code: "Up", label: "↑" },
  ],
  [
    { code: "Ctrl", label: "Ctrl", cls: "w-150" },
    { code: "Alt", label: "Alt", cls: "w-125" },
    { code: "Space", label: "Space", cls: "w-space" },
    { gap: true },
    { code: "Left", label: "←" }, { code: "Down", label: "↓" }, { code: "Right", label: "→" },
  ],
];

function activeControls() {
  const pid = activePort();
  if (!app.controlsByPort[pid]) {
    app.controlsByPort[pid] = {
      port_id: pid,
      format: pid === "vodka" || pid === "gimzzy" ? "bindings" : "controls",
      file_path: "",
      exists: false,
      values: {},
    };
  }
  return app.controlsByPort[pid];
}

function activeControlsSchema() {
  const pid = activePort();
  const ctrl = activeControls();
  if (ctrl.format === "bindings") {
    return KM_BINDINGS_SCHEMA.filter((item) => !item.vodkaOnly || pid === "vodka");
  }
  return KM_CONTROLS_SCHEMA;
}

function normalizeKeyToken(tok) {
  const t = String(tok || "").trim();
  if (!t || t.toLowerCase() === "none") return "";
  const low = t.toLowerCase();
  const map = {
    escape: "Esc", esc: "Esc",
    control: "Ctrl", ctrl: "Ctrl", lctrl: "Ctrl", rctrl: "Ctrl",
    shift: "Shift", lshift: "Shift", rshift: "Shift",
    alt: "Alt", lalt: "Alt", ralt: "Alt",
    space: "Space", " ": "Space",
    tab: "Tab", enter: "Enter", return: "Enter",
    backspace: "Backspace", capslock: "CapsLock",
    arrowup: "Up", up: "Up",
    arrowdown: "Down", down: "Down",
    arrowleft: "Left", left: "Left",
    arrowright: "Right", right: "Right",
    mouse1: "Mouse1", lmb: "Mouse1",
    mouse2: "Mouse2", rmb: "Mouse2",
    mouse3: "Mouse3", mmb: "Mouse3",
    mouse4: "Mouse4", mouse5: "Mouse5",
    wheelup: "WheelUp", wheeldown: "WheelDown",
  };
  if (map[low]) return map[low];
  if (t.length === 1) return t.toUpperCase();
  if (/^f([1-9]|1[0-2])$/i.test(t)) return t.toUpperCase();
  return t;
}

function parseBindSlots(rawVal) {
  const s = String(rawVal || "").trim();
  if (!s || s.toLowerCase() === "none") return ["", ""];
  const parts = s.split(",").map((p) => normalizeKeyToken(p)).filter(Boolean);
  return [parts[0] || "", parts[1] || ""];
}

function formatBindSlots(slots, format) {
  const clean = slots.filter(Boolean);
  if (!clean.length) return "none";
  if (format === "controls") {
    return clean.map((k) => (/^Mouse\d$/i.test(k) ? k : k.toUpperCase())).join(", ");
  }
  return clean.join(", ");
}

function buildKeyReverseMap(schema, values) {
  const map = new Map(); // normalized key -> array of schema items
  for (const item of schema) {
    const slots = parseBindSlots(values[item.key]);
    for (const tok of slots) {
      if (!tok) continue;
      if (!map.has(tok)) map.set(tok, []);
      map.get(tok).push(item);
    }
  }
  // In controls.ini, LMB/RMB are default shoot/aim when not explicitly reassigned
  if (activeControls().format === "controls") {
    if (!map.has("Mouse1")) {
      map.set("Mouse1", [{ key: "shoot_key", cat: "combat", shortEs: "Disparar", shortEn: "Shoot", es: "Disparar / Acelerar (LMB)", en: "Shoot / Gas (LMB)" }]);
    }
    if (!map.has("Mouse2")) {
      map.set("Mouse2", [{ key: "aim_key", cat: "combat", shortEs: "Apuntar", shortEn: "Aim", es: "Apuntar / Frenar (RMB)", en: "Aim / Brake (RMB)" }]);
    }
  }
  return map;
}

function renderControlsTab() {
  const ctrl = activeControls();
  const vals = ctrl.values || {};
  const schema = activeControlsSchema();
  const keyMap = buildKeyReverseMap(schema, vals);

  document.getElementById("kmFilePathNote").textContent = ctrl.file_path
    ? `${PORT_NAMES[activePort()]} · ${ctrl.file_path}`
    : t("noPortSelected");

  renderVisualKeyboard(keyMap);
  renderVisualMouse(keyMap);
  renderBehaviorSection(ctrl, vals);
  renderBindingsList(schema, vals);
}

function renderVisualKeyboard(keyMap) {
  const board = document.getElementById("kbBoard");
  board.innerHTML = "";
  const readout = document.getElementById("kmHoverReadout");

  for (const row of KB_ROWS) {
    const rowEl = document.createElement("div");
    rowEl.className = "kb-row";
    for (const k of row) {
      if (k.gap) {
        const g = document.createElement("div");
        g.className = "kb-gap";
        rowEl.appendChild(g);
        continue;
      }
      const bound = keyMap.get(k.code) || [];
      const primary = bound[0];
      const catCls = primary ? `cat-${primary.cat}` : k.hk ? "cat-sys" : "";
      const subLabel = primary
        ? (app.lang === "es" ? primary.shortEs : primary.shortEn) + (bound.length > 1 ? ` +${bound.length - 1}` : "")
        : k.hk || "";

      const btn = document.createElement("button");
      btn.className = `kb-key ${k.cls || ""} ${k.fn ? "fn-key" : ""} ${catCls}`;
      btn.innerHTML = `<span class="k-cap">${k.label}</span><span class="k-act">${escapeHtml(subLabel)}</span>`;
      btn.addEventListener("mouseenter", () => {
        if (bound.length) {
          const names = bound.map((b) => (app.lang === "es" ? b.es : b.en)).join("  ·  ");
          readout.textContent = `${k.label} → ${names}`;
        } else if (k.hk) {
          readout.textContent = `${k.label} → Hotkey (${k.hk})`;
        } else {
          readout.textContent = `${k.label} → ${app.lang === "es" ? "Sin asignar" : "Unbound"}`;
        }
      });
      btn.addEventListener("click", () => {
        if (bound.length === 1) {
          openKeyCapture(bound[0], 0);
        } else if (bound.length > 1) {
          app.kmSearch = k.code;
          app.kmCategory = "all";
          document.getElementById("kmSearch").value = k.code;
          renderBindingsList(activeControlsSchema(), activeControls().values || {});
        } else {
          app.kmSearch = "";
          document.getElementById("kmSearch").value = "";
          renderBindingsList(activeControlsSchema(), activeControls().values || {});
        }
      });
      rowEl.appendChild(btn);
    }
    board.appendChild(rowEl);
  }
}

function renderVisualMouse(keyMap) {
  const rig = document.getElementById("mouseRig");
  rig.innerHTML = "";
  const readout = document.getElementById("kmHoverReadout");

  const mkBtn = (code, label, extraCls = "") => {
    const bound = keyMap.get(code) || [];
    const primary = bound[0];
    const catCls = primary ? `cat-${primary.cat}` : "";
    const actText = primary
      ? (app.lang === "es" ? primary.shortEs : primary.shortEn)
      : (app.lang === "es" ? "Libre" : "Free");
    const el = document.createElement("button");
    el.className = `mouse-btn ${extraCls} ${catCls}`;
    el.innerHTML = `<span class="m-code">${label}</span><span class="m-act">${escapeHtml(actText)}</span>`;
    el.addEventListener("mouseenter", () => {
      if (bound.length) {
        readout.textContent = `${code} → ${bound.map((b) => (app.lang === "es" ? b.es : b.en)).join(" · ")}`;
      } else {
        readout.textContent = `${code} → ${app.lang === "es" ? "Sin asignar" : "Unbound"}`;
      }
    });
    el.addEventListener("click", () => {
      if (bound.length >= 1) {
        openKeyCapture(bound[0], 0);
      }
    });
    return el;
  };

  const topRow = document.createElement("div");
  topRow.className = "mouse-top-btns";
  topRow.appendChild(mkBtn("Mouse1", "M1 · LMB"));
  topRow.appendChild(mkBtn("Mouse3", "M3"));
  topRow.appendChild(mkBtn("Mouse2", "M2 · RMB"));

  const sideRow = document.createElement("div");
  sideRow.className = "mouse-side-btns";
  sideRow.appendChild(mkBtn("Mouse4", "M4 · Back", "side-btn"));
  sideRow.appendChild(mkBtn("Mouse5", "M5 · Fwd", "side-btn"));

  const bodyBadge = document.createElement("div");
  bodyBadge.className = "mouse-body-badge";
  const sensKey = activeControls().format === "bindings" ? "Sensitivity" : "sensitivity";
  const sensVal = (activeControls().values || {})[sensKey] || "—";
  bodyBadge.innerHTML = `<strong>1:1 RAW MOUSE</strong><br/>Sens: ${escapeHtml(sensVal)}`;

  rig.appendChild(topRow);
  rig.appendChild(sideRow);
  rig.appendChild(bodyBadge);
}

function renderBehaviorSection(ctrl, vals) {
  const fieldsEl = document.getElementById("kmBehaviorFields");
  const togglesEl = document.getElementById("kmBehaviorToggles");
  fieldsEl.innerHTML = "";
  togglesEl.innerHTML = "";

  const isVodka = activePort() === "vodka";
  const isBindings = ctrl.format === "bindings";

  const addTextOrSelect = (key, labelEs, labelEn, options = null) => {
    const lbl = document.createElement("label");
    lbl.className = "field";
    const span = document.createElement("span");
    span.textContent = app.lang === "es" ? labelEs : labelEn;
    lbl.appendChild(span);

    if (options) {
      const sel = document.createElement("select");
      for (const [v, text] of options) {
        const o = document.createElement("option");
        o.value = v;
        o.textContent = text;
        sel.appendChild(o);
      }
      sel.value = vals[key] !== undefined ? vals[key] : options[0][0];
      sel.addEventListener("change", () => saveControlUpdate({ [key]: sel.value }));
      lbl.appendChild(sel);
    } else {
      const inp = document.createElement("input");
      inp.type = "text";
      inp.value = vals[key] !== undefined ? vals[key] : "";
      inp.addEventListener("change", () => saveControlUpdate({ [key]: inp.value.trim() }));
      lbl.appendChild(inp);
    }
    fieldsEl.appendChild(lbl);
  };

  const addToggle = (key, labelEs, labelEn) => {
    const lbl = document.createElement("label");
    lbl.className = "toggle-chip";
    const cb = document.createElement("input");
    cb.type = "checkbox";
    cb.checked = String(vals[key] || "0") === "1" || String(vals[key] || "").toLowerCase() === "on";
    cb.addEventListener("change", () => saveControlUpdate({ [key]: cb.checked ? "1" : "0" }));
    const sp = document.createElement("span");
    sp.textContent = app.lang === "es" ? labelEs : labelEn;
    lbl.appendChild(cb);
    lbl.appendChild(sp);
    togglesEl.appendChild(lbl);
  };

  if (isBindings) {
    addTextOrSelect("Sensitivity", "Sensibilidad Mouse (cámara)", "Mouse Sensitivity (camera)");
    if (isVodka) {
      addTextOrSelect("AimSensitivity", "Sensibilidad apuntado 1:1", "1:1 Aim Sensitivity");
      addTextOrSelect("Prompts", "Iconos en pantalla", "On-screen Button Prompts", [
        ["auto", "Auto"],
        ["keys", "PC Keyboard Keys"],
        ["playstation", "PlayStation"],
        ["xbox", "Xbox"],
      ]);
      addTextOrSelect("VehicleAutoCenter", "Auto-centrado cámara vehículo", "Vehicle Camera Auto-Center", [
        ["auto", "Auto (1.5s)"],
        ["off", "Off"],
        ["on", "On"],
      ]);
      addTextOrSelect("SprintMode", "Modo de Sprint", "Sprint Mode", [
        ["tap", "Tap A (Auto-tap)"],
        ["hold", "Hold"],
      ]);
    }
    addToggle("NativeAim", "Apuntado nativo 1:1 (NativeAim)", "Native 1:1 Mouse Aim");
    addToggle("InvertY", "Invertir eje Y", "Invert Y Axis");
    addToggle("MenuMouse", "Clic del mouse en menús", "Mouse Clicks in Menus");
    if (isVodka) {
      addToggle("KeyboardDriving", "Conducción con teclado (WASD)", "Keyboard Driving (WASD)");
      addToggle("NativeActions", "Acciones nativas RAGE (H/G/X)", "Native RAGE Actions (H/G/X)");
      addToggle("WheelWeaponSwitch", "Cambiar arma con rueda", "Scroll-Wheel Weapon Switch");
    }
  } else {
    addTextOrSelect("profile", "Perfil de controles", "Controls Profile", [
      ["classic", "Classic PC"],
      ["modern", "Modern"],
      ["custom", "Custom"],
    ]);
    addTextOrSelect("sensitivity", "Sensibilidad Mouse", "Mouse Sensitivity");
    addTextOrSelect("ads_sensitivity", "Sensibilidad al apuntar (ADS)", "ADS Aim Sensitivity");
    addTextOrSelect("vehicle_auto_center", "Auto-centrado cámara vehículo", "Vehicle Camera Auto-Center", [
      ["1", "On"],
      ["auto", "Auto (1.5s)"],
      ["0", "Off"],
    ]);
    addToggle("keyboard_driving", "Conducción con teclado (WASD)", "Keyboard Driving (WASD)");
    addToggle("invert_y", "Invertir eje Y", "Invert Y Axis");
    addToggle("wheel_invert", "Invertir rueda del mouse", "Invert Mouse Wheel");
    addToggle("lmb_melee", "Golpe con clic izquierdo desarmado", "Unarmed LMB Melee");
    addToggle("flight_mouse", "Controlar avión con mouse", "Mouse Flight Control");
  }
}

const KM_CATS = [
  { id: "all", i18n: "catAll" },
  { id: "move", i18n: "kmCatMove" },
  { id: "combat", i18n: "kmCatCombat" },
  { id: "veh", i18n: "kmCatVehicle" },
  { id: "dpad", i18n: "kmCatDpad" },
  { id: "sys", i18n: "kmCatSys" },
];

function renderBindingsList(schema, vals) {
  const pillsEl = document.getElementById("kmCategoryPills");
  pillsEl.innerHTML = "";
  for (const c of KM_CATS) {
    const b = document.createElement("button");
    b.className = "cat-pill" + (app.kmCategory === c.id ? " active" : "");
    b.textContent = t(c.i18n);
    b.addEventListener("click", () => {
      app.kmCategory = c.id;
      renderBindingsList(schema, vals);
    });
    pillsEl.appendChild(b);
  }

  const grid = document.getElementById("kmBindingsGrid");
  grid.innerHTML = "";
  const q = app.kmSearch.trim().toLowerCase();

  for (const item of schema) {
    if (app.kmCategory !== "all" && item.cat !== app.kmCategory) continue;
    const label = app.lang === "es" ? item.es : item.en;
    const rawVal = vals[item.key] || "";
    const [slot0, slot1] = parseBindSlots(rawVal);

    if (
      q &&
      !label.toLowerCase().includes(q) &&
      !item.key.toLowerCase().includes(q) &&
      !slot0.toLowerCase().includes(q) &&
      !slot1.toLowerCase().includes(q)
    ) {
      continue;
    }

    const row = document.createElement("div");
    row.className = "km-bind-row";
    row.innerHTML = `
      <div class="km-bind-info">
        <div class="km-bind-title">
          <span class="lg-dot lg-${item.cat}"></span>
          <span>${escapeHtml(label)}</span>
          <span class="pad-pill">${escapeHtml(item.pad)}</span>
        </div>
        <div class="f10-key">${escapeHtml(item.key)}</div>
      </div>
      <div class="km-bind-slots">
        <button class="key-slot-btn ${slot0 ? "" : "empty"}" data-slot="0">${escapeHtml(slot0 || "—")}</button>
        <button class="key-slot-btn ${slot1 ? "" : "empty"}" data-slot="1">${escapeHtml(slot1 || "+ alt")}</button>
      </div>
    `;
    row.querySelector('[data-slot="0"]').addEventListener("click", () => openKeyCapture(item, 0));
    row.querySelector('[data-slot="1"]').addEventListener("click", () => openKeyCapture(item, 1));
    grid.appendChild(row);
  }
}

function openKeyCapture(item, slotIdx) {
  app.captureTarget = { item, slotIdx };
  const label = app.lang === "es" ? item.es : item.en;
  document.getElementById("captureActionTitle").textContent =
    `${label} (${slotIdx === 0 ? "1" : "Alt"})`;
  document.getElementById("keyCaptureModal").classList.remove("hidden");
  setTimeout(() => document.getElementById("captureStage").focus(), 30);
}

function closeKeyCapture() {
  app.captureTarget = null;
  document.getElementById("keyCaptureModal").classList.add("hidden");
}

async function commitCapturedKey(token) {
  if (!app.captureTarget) return;
  const { item, slotIdx } = app.captureTarget;
  const ctrl = activeControls();
  const vals = ctrl.values || {};
  const slots = parseBindSlots(vals[item.key]);
  slots[slotIdx] = normalizeKeyToken(token);
  // Deduplicate if primary and alt ended up identical
  if (slots[0] && slots[0] === slots[1]) slots[1] = "";
  const formatted = formatBindSlots(slots, ctrl.format);
  closeKeyCapture();
  const updates = { [item.key]: formatted };
  if (ctrl.format === "controls") updates.profile = "custom";
  await saveControlUpdate(updates);
}

async function saveControlUpdate(updates) {
  const pid = activePort();
  try {
    const updated = await invoke("write_controls", {
      port_id: pid,
      values: updates,
    });
    app.controlsByPort[pid] = updated;
    renderControlsTab();
    const firstKey = Object.keys(updates)[0];
    setStatus(`${t("controlsSaved")}: ${firstKey} = ${updates[firstKey]}`);
  } catch (err) {
    setStatus(err.message, "error");
  }
}

function keyEventToIniToken(e) {
  if (e.code === "Space") return "Space";
  if (e.code === "ShiftLeft" || e.code === "ShiftRight" || e.key === "Shift") return "Shift";
  if (e.code === "ControlLeft" || e.code === "ControlRight" || e.key === "Control") return "Ctrl";
  if (e.code === "AltLeft" || e.code === "AltRight" || e.key === "Alt") return "Alt";
  if (e.code === "Tab") return "Tab";
  if (e.code === "CapsLock") return "CapsLock";
  if (e.code === "Enter" || e.code === "NumpadEnter") return "Enter";
  if (e.code === "Backspace") return "Backspace";
  if (e.code === "ArrowUp") return "Up";
  if (e.code === "ArrowDown") return "Down";
  if (e.code === "ArrowLeft") return "Left";
  if (e.code === "ArrowRight") return "Right";
  if (e.code.startsWith("Key") && e.code.length === 4) return e.code[3];
  if (e.code.startsWith("Digit") && e.code.length === 6) return e.code[5];
  if (/^F([1-9]|1[0-2])$/.test(e.code)) return e.code;
  return normalizeKeyToken(e.key);
}

function bindControlsEvents() {
  document.getElementById("kmSearch").addEventListener("input", (e) => {
    app.kmSearch = e.target.value;
    renderBindingsList(activeControlsSchema(), activeControls().values || {});
  });

  document.getElementById("btnReloadControls").addEventListener("click", async () => {
    const pid = activePort();
    try {
      app.controlsByPort[pid] = await invoke("read_controls", { port_id: pid });
      renderControlsTab();
      setStatus(`Reloaded controls (${PORT_NAMES[pid]}).`);
    } catch (err) {
      setStatus(err.message, "error");
    }
  });

  document.getElementById("btnResetControls").addEventListener("click", async () => {
    if (!confirm(t("confirmResetControls"))) return;
    const pid = activePort();
    try {
      app.controlsByPort[pid] = await invoke("reset_controls", { port_id: pid });
      renderControlsTab();
      setStatus(t("controlsResetOk"));
    } catch (err) {
      setStatus(err.message, "error");
    }
  });

  document.getElementById("btnCaptureCancel").addEventListener("click", closeKeyCapture);
  document.getElementById("btnCaptureClear").addEventListener("click", () => commitCapturedKey(""));

  document.querySelectorAll("[data-pick-key]").forEach((btn) => {
    btn.addEventListener("click", () => commitCapturedKey(btn.dataset.pickKey));
  });

  // Live keyboard listener while capture modal is open
  window.addEventListener("keydown", (e) => {
    if (!app.captureTarget) return;
    e.preventDefault();
    e.stopPropagation();
    if (e.key === "Escape") {
      closeKeyCapture();
      return;
    }
    if (e.key === "Delete") {
      commitCapturedKey("");
      return;
    }
    const tok = keyEventToIniToken(e);
    if (tok) commitCapturedKey(tok);
  });

  // Live mouse button listener inside the capture stage
  const stage = document.getElementById("captureStage");
  stage.addEventListener("contextmenu", (e) => e.preventDefault());
  stage.addEventListener("mousedown", (e) => {
    if (!app.captureTarget) return;
    e.preventDefault();
    e.stopPropagation();
    const map = { 0: "Mouse1", 2: "Mouse2", 1: "Mouse3", 3: "Mouse4", 4: "Mouse5" };
    if (map[e.button]) commitCapturedKey(map[e.button]);
  });
}
