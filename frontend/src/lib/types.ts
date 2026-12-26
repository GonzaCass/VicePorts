export type PortId = "vodka" | "bogdy" | "coroq" | "suspect" | "rdna" | "continued" | "tequila" | "vipt" | "lmb" | "hustler" | "darner" | "dagorhir" | "gimzzy" | "cnf";
export type PageId = "play" | "f10" | "controls" | "saves" | "updates" | "logs" | "about";
export type Lang = "es" | "en";

export const PORT_ORDER: PortId[] = ["bogdy", "lmb", "coroq", "darner", "suspect", "rdna", "cnf", "hustler", "continued", "tequila", "vipt", "vodka", "dagorhir", "gimzzy"];

export const PORT_NAMES: Record<PortId, string> = {
  vodka: "VODKA",
  bogdy: "VIctory Bogdy",
  coroq: "Coroq",
  suspect: "VIctory Suspect",
  rdna: "VODKA-RDNA",
  continued: "VODKA Continued",
  tequila: "Tequila",
  vipt: "VIPT · Path Tracing",
  hustler: "JiangChe Hustler",
  lmb: "Larp More Better",
  darner: "DARNER",
  dagorhir: "DAGORHIR",
  gimzzy: "GIMZZY",
  cnf: "CNF / LarpCity",
};

type NativePortId = "hustler" | "lmb" | "bogdy" | "coroq" | "suspect" | "rdna" | "continued" | "tequila" | "vipt";

export function usesNativeLauncher(id: PortId): id is NativePortId {
  return id === "hustler" || id === "lmb" || id === "bogdy" || id === "coroq" || id === "suspect" || id === "rdna" || id === "continued" || id === "tequila" || id === "vipt";
}

export const VODKA_STATUS_URL = "https://portwatch-6.com/guides/vodka-launcher/";

export function isLegacyPort(id: PortId) {
  return id === "dagorhir" || id === "gimzzy";
}

export function canUpdatePort(id: PortId) {
  return id !== "vodka" && !isLegacyPort(id);
}

export function visiblePorts(state: LauncherState, showVodka = false) {
  return PORT_ORDER.filter((id) =>
    canUpdatePort(id) || !!state[id].Root || id === state.Selected || (showVodka && id === "vodka")
  );
}

export const PORT_BADGES: Record<Exclude<PortId, NativePortId>, string> = {
  vodka: "/assets/badge_vodka.jpg",
  darner: "/assets/badge_darner.jpg",
  dagorhir: "/assets/badge_dagorhir.jpg",
  gimzzy: "/assets/badge_gimzzy.jpg",
  cnf: "/assets/badge_cnf.jpg",
};

export interface CpuInfo {
  name: string;
  is_zen5: boolean;
  dagorhir_variant: string;
}

export interface MonitorInfo {
  name: string;
  width: number;
  height: number;
  refresh_hz: number;
  primary: boolean;
  resolution: string;
  aspect: string;
  ultrawide: boolean;
}

export interface PortProfile {
  Root: string;
  Data: string;
  Cache: string;
  Version: string;
  InstallBase: string;
  Offline: boolean;
  Resolution: string;
  Console: string;
  Upscaler: string;
  Frames: string;
  Fps: string;
  Display: string;
  SkipIntro: boolean;
  Ultrawide: boolean;
  StreamBudget: string;
  ActivePreset: string;
}

export interface CustomPreset {
  id: string;
  name: string;
  console: string;
  resolution: string;
  fps: string;
  display: string;
  upscaler: string;
  frames: string;
  ini: Record<string, string>;
}

export interface LauncherState {
  Game: string;
  Selected: PortId;
  vodka: PortProfile;
  hustler: PortProfile;
  lmb: PortProfile;
  bogdy: PortProfile;
  coroq: PortProfile;
  suspect: PortProfile;
  rdna: PortProfile;
  continued: PortProfile;
  tequila: PortProfile;
  vipt: PortProfile;
  darner: PortProfile;
  dagorhir: PortProfile;
  gimzzy: PortProfile;
  cnf: PortProfile;
  Language: string;
  AutoCheckPorts: boolean;
  DismissedVodkaNotice: boolean;
  AutoCheckLauncher: boolean;
  AutoBackupOnLaunch: boolean;
  AutoSetupOnLaunch: boolean;
  IncludePrereleases: boolean;
  ThemeMode: string;
  AccentTheme: string;
  SetupDoneExes: string[];
  CustomPresets: CustomPreset[];
}

export interface BuiltinPreset {
  id: string;
  name_en: string;
  name_es: string;
  desc_en: string;
  desc_es: string;
  badge: string;
  console: string;
  fps: string;
  upscaler: string;
  frames: string;
  ini: Record<string, string>;
}

export interface SaveSummary {
  port_id: string;
  data_dir: string;
  saves_dir: string;
  exists: boolean;
  file_count: number;
  total_bytes: number;
  containers: string[];
  has_storage: boolean;
  has_settings_ini: boolean;
  last_modified: string;
}

export interface BackupEntry {
  filename: string;
  path: string;
  port_id: string;
  port_name: string;
  label: string;
  created_at: string;
  is_auto: boolean;
  file_count: number;
  zip_bytes: number;
  has_storage: boolean;
  has_ini: boolean;
}

export interface ControlsPayload {
  port_id: string;
  format: "bindings" | "controls";
  file_path: string;
  exists: boolean;
  values: Record<string, string>;
}

export interface PortUpdateInfo {
  port_id: PortId;
  installed_version: string;
  latest_version: string;
  has_update: boolean;
  is_installed: boolean;
  is_prerelease?: boolean;
  discontinued?: boolean;
  download_url: string;
  asset_name: string;
  size_bytes: number;
  sha256: string;
  published_at: string;
  release_url: string;
  release_notes?: string;
  error: string;
}

export interface LauncherUpdateInfo {
  current_version: string;
  latest_version: string;
  has_update: boolean;
  download_url: string;
  asset_name: string;
  size_bytes: number;
  sha256: string;
  release_notes: string;
  release_url: string;
  error: string;
}

export interface TranslatedExitError {
  exit_code: number;
  hex_code: string;
  symbolic: string;
  title_es: string;
  title_en: string;
  detail_es: string;
  detail_en: string;
  tips_es: string[];
  tips_en: string[];
  suggest_nvprofile: boolean;
  suggest_streamline: boolean;
  log_path: string;
  log_tail: string;
}

export interface BootstrapPayload {
  app_version: string;
  repo: string;
  system_language: Lang;
  cpu: CpuInfo;
  state: LauncherState;
  monitors: MonitorInfo[];
  presets: BuiltinPreset[];
  ini_by_port: Record<PortId, Record<string, string>>;
  saves_by_port: Record<PortId, SaveSummary>;
  controls_by_port: Record<PortId, ControlsPayload>;
  backups: BackupEntry[];
  backups_dir: string;
  is_game_running: boolean;
}

export interface AdminElevationInfo {
  needs_elevation: boolean;
  target_dir: string;
  target_exe: string;
  already_elevated: boolean;
}
