import {
  Play,
  Download,
  Archive,
  FolderOpen,
  Monitor,
  SlidersHorizontal,
  Plus,
  Trash2,
  Sparkles,
  ArrowUpCircle,
  Shield,
  Zap,
  X,
  Cpu,
} from "lucide-react";
import type {
  BuiltinPreset,
  CpuInfo,
  CustomPreset,
  Lang,
  LauncherState,
  LauncherUpdateInfo,
  MonitorInfo,
  PortId,
  PortUpdateInfo,
  SaveSummary,
} from "@/lib/types";
import { PORT_BADGES, PORT_NAMES, usesNativeLauncher, visiblePorts, canUpdatePort, VODKA_STATUS_URL } from "@/lib/types";
import { Badge, Button, Card, CardDescription, CardHeader, CardTitle, Input, Select, Switch } from "@/components/ui/primitives";
import { cn, formatBytes } from "@/lib/utils";
import { useState } from "react";
import { PortBenchmark, PortBenchmarkSummary } from "@/components/PortBenchmark";

interface PlayPageProps {
  version: string;
  lang: Lang;
  t: (k: string) => string;
  state: LauncherState;
  cpu: CpuInfo;
  monitors: MonitorInfo[];
  presets: BuiltinPreset[];
  activeIni: Record<string, string>;
  savesByPort: Record<PortId, SaveSummary>;
  portUpdates: Partial<Record<PortId, PortUpdateInfo>>;
  launcherUpdate: LauncherUpdateInfo | null;
  busy: boolean;
  gameRunning: boolean;
  onSelectPort: (id: PortId) => void;
  onUpdateProfile: (patch: Partial<LauncherState[PortId]>, syncIni?: Record<string, string>) => void;
  onUpdateState: (patch: Partial<LauncherState>) => void;
  onSyncIniKey: (key: string, value: string) => void;
  onApplyBuiltinPreset: (pr: BuiltinPreset) => void;
  onApplyCustomPreset: (cp: CustomPreset) => void;
  onDeleteCustomPreset: (id: string) => void;
  onOpenSavePresetModal: () => void;
  onPlay: () => void;
  onOpenUrl: (url: string) => void;
  onUpdatePort: (id: PortId) => void;
  onMigrateVodka: () => void;
  onQuickBackup: () => void;
  onOpenSaves: () => void;
  onJumpF10: () => void;
  onInstallLauncherUpdate: () => void;
}

const LEGACY_RES_MAP: Record<string, string> = {
  "720p": "1280x720",
  "936p": "1664x936",
  "1080p": "1920x1080",
  "1440p": "2560x1440",
  "2160p": "3840x2160",
  Ultrawide: "3440x1440",
};

export function PlayPage({
  version,
  lang,
  t,
  state,
  cpu,
  monitors,
  presets,
  activeIni,
  savesByPort,
  portUpdates,
  launcherUpdate,
  busy,
  gameRunning,
  onSelectPort,
  onUpdateProfile,
  onUpdateState,
  onSyncIniKey,
  onApplyBuiltinPreset,
  onApplyCustomPreset,
  onDeleteCustomPreset,
  onOpenSavePresetModal,
  onPlay,
  onOpenUrl,
  onUpdatePort,
  onMigrateVodka,
  onQuickBackup,
  onOpenSaves,
  onJumpF10,
  onInstallLauncherUpdate,
}: PlayPageProps) {
  const pid = state.Selected;
  const profile = state[pid];
  const useNative = usesNativeLauncher(pid);
  const activeUpd = portUpdates[pid];
  const saves = savesByPort[pid];

  const [showCustomRes, setShowCustomRes] = useState(false);
  const [customResDraft, setCustomResDraft] = useState("");

  // Build resolution options
  const resOptions: { value: string; label: string }[] = [];
  const seen = new Set<string>();
  for (const m of monitors) {
    if (seen.has(m.resolution)) continue;
    seen.add(m.resolution);
    resOptions.push({
      value: m.resolution,
      label: `${t("monitorResPrefix")}: ${m.resolution} (${m.aspect}, ${m.refresh_hz} Hz)${m.primary ? ` ★ ${t("primary")}` : ""}`,
    });
  }
  resOptions.push({ value: "Original", label: t("originalRes") });
  const standards: [string, string][] = [
    ["1280x720", "720p (1280×720)"],
    ["1664x936", "936p (1664×936)"],
    ["1920x1080", "1080p Full HD (1920×1080)"],
    ["2560x1440", "1440p QHD / 2K (2560×1440)"],
    ["3440x1440", "Ultrawide 21:9 (3440×1440)"],
    ["3840x2160", "4K UHD (3840×2160)"],
    ["5120x1440", "Super Ultrawide 32:9 (5120×1440)"],
  ];
  for (const [val, label] of standards) {
    if (!seen.has(val)) {
      seen.add(val);
      resOptions.push({ value: val, label });
    }
  }
  resOptions.push({ value: "__custom__", label: t("customResOption") });

  const normalizedRes = LEGACY_RES_MAP[profile.Resolution] || profile.Resolution || "Original";
  const isKnownRes = resOptions.some((o) => o.value === normalizedRes);
  const resSelectVal = showCustomRes || !isKnownRes ? "__custom__" : normalizedRes;

  // Upscaler / FG effective values
  let upsc = activeIni.upscaler || "default";
  let umode = activeIni.upscaler_mode || "default";
  if (upsc === "default" && profile.Upscaler?.startsWith("DLSS")) {
    upsc = "dlss";
    umode = profile.Upscaler.replace("DLSS ", "").toLowerCase();
  }
  let fg = activeIni.frame_generation || "default";
  let fgen = activeIni.frame_generator || "default";
  if (fg === "default" && profile.Frames === "DLSS 2x") {
    fg = "2x";
    fgen = "dlss";
  } else if (fg === "default" && profile.Frames === "FSR 2x") {
    fg = "2x";
    fgen = "fsr";
  } else if (fg === "default" && profile.Frames === "Apagado") {
    fg = "off";
  }

  const canPlay = !!(profile.Root && state.Game && !busy && !gameRunning);

  return (
    <div className="space-y-6 pb-8">
      {/* LapiFLAC-style clean Brand Header + Primary Action Bar */}
      <div className="relative overflow-hidden rounded-xl border border-border bg-card p-6 shadow-xs">
        <img
          src="/assets/hero.jpg"
          alt=""
          className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-[0.12] dark:opacity-[0.16]"
        />
        <div className="relative flex flex-col md:flex-row md:items-center md:justify-between gap-5">
          <div className="flex items-center gap-4 min-w-0">
            <img
              src="/assets/icon.png"
              alt="Vice Ports"
              className="w-14 h-14 rounded-xl border border-border shadow-md object-cover shrink-0"
            />
            <div className="min-w-0">
              <div className="flex items-center gap-2.5 flex-wrap">
                <h1 className="text-2xl md:text-3xl font-bold tracking-tight">Vice Ports</h1>
                <Badge variant="default" className="font-mono">
                  v{version}
                </Badge>
                {cpu.is_zen5 && (
                  <Badge variant="secondary" className="gap-1">
                    <Cpu className="w-3 h-3" /> Zen 5
                  </Badge>
                )}
              </div>
              <p className="text-xs text-muted-foreground font-mono truncate mt-1">
                {state.Game ? state.Game.replace(/\\game_scarlett_master\.exe$/i, "") : t("noGameSelected")}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <Button size="lg" onClick={onPlay} disabled={!canPlay} className="gap-2 px-6 shadow-md">
              <Play className="w-4 h-4 fill-current" />
              {useNative ? t("openNativePort") : t("btnPlay")} {PORT_NAMES[pid]}
            </Button>
            {canUpdatePort(pid) && <Button
              variant="outline"
              size="default"
              onClick={() => onUpdatePort(pid)}
              disabled={!state.Game || busy || gameRunning}
              className="gap-1.5"
            >
              <Download className="w-4 h-4" />
              {profile.Root ? t("btnUpdatePort") : t("btnDownloadPort")}
            </Button>}
            <Button
              variant="outline"
              size="icon"
              onClick={onQuickBackup}
              disabled={!saves?.exists || busy}
              title={t("btnQuickBackup")}
            >
              <Archive className="w-4 h-4" />
            </Button>
            <Button
              variant="outline"
              size="icon"
              onClick={onOpenSaves}
              disabled={!saves?.exists}
              title={t("btnOpenSaves")}
            >
              <FolderOpen className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </div>

      {/* Launcher Update Banner */}
      {launcherUpdate?.has_update && (
        <div className="flex items-center justify-between gap-4 flex-wrap rounded-xl border border-primary/40 bg-primary/10 px-4 py-3">
          <div className="flex items-center gap-3">
            <ArrowUpCircle className="w-5 h-5 text-primary shrink-0" />
            <div>
              <p className="text-sm font-semibold">
                {t("launcherUpdateReady")}: <span className="font-mono">v{launcherUpdate.latest_version}</span>
              </p>
              <p className="text-xs text-muted-foreground">
                {launcherUpdate.asset_name} · {formatBytes(launcherUpdate.size_bytes)}
              </p>
            </div>
          </div>
          <Button size="sm" onClick={onInstallLauncherUpdate} disabled={busy}>
            {t("installUpdate")}
          </Button>
        </div>
      )}

      {(pid === "vodka" || state.vodka.Root) && !state.DismissedVodkaNotice && (
        <Card className="border-amber-500/35">
          <CardHeader className="flex flex-row justify-between gap-3">
            <div>
              <CardTitle>{t("vodkaForksTitle")}</CardTitle>
              <CardDescription>{t("vodkaDiscontinuedDetails")}</CardDescription>
            </div>
            <Button variant="ghost" size="icon" aria-label={t("dismissVodkaNotice")} onClick={() => onUpdateState({ DismissedVodkaNotice: true })}>
              <X className="h-4 w-4" />
            </Button>
          </CardHeader>
          <div className="flex flex-wrap gap-2">
            {(["continued", "tequila", "vipt"] as const).map((id) => (
              <Button key={id} variant="secondary" size="sm" onClick={() => onSelectPort(id)}>
                {PORT_NAMES[id]}
              </Button>
            ))}
            {state.vodka.Root && !state.continued.Root && (
              <Button size="sm" disabled={busy || gameRunning || !state.Game} onClick={onMigrateVodka}>
                {t("migrateVodka")}
              </Button>
            )}
            <Button variant="outline" size="sm" onClick={() => onOpenUrl(portUpdates.vodka?.release_url || VODKA_STATUS_URL)}>
              {t("readVodkaNews")}
            </Button>
          </div>
        </Card>
      )}

      {/* Active Port Update Banner (immediately alerts VODKA v0.9.0-rc.4 etc.!) */}
      {activeUpd?.has_update && (
        <div className="flex items-center justify-between gap-4 flex-wrap rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-4 py-3">
          <div className="flex items-center gap-3">
            <Sparkles className="w-5 h-5 text-emerald-500 shrink-0" />
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <p className="text-sm font-semibold">
                  {t("portUpdateReady")} {PORT_NAMES[pid]}:{" "}
                  <span className="font-mono">v{activeUpd.latest_version}</span>
                </p>
                {activeUpd.is_prerelease && <Badge variant="warning">RC / Pre-release</Badge>}
              </div>
              <p className="text-xs text-muted-foreground">
                v{profile.Version || "?"} → v{activeUpd.latest_version} · {activeUpd.asset_name}
                {activeUpd.size_bytes > 0 ? ` (${formatBytes(activeUpd.size_bytes)})` : ""}
              </p>
            </div>
          </div>
          <Button size="sm" onClick={() => onUpdatePort(pid)} disabled={busy || gameRunning}>
            <Download className="w-3.5 h-3.5" />
            {t("updatePortNow")}
          </Button>
        </div>
      )}

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {visiblePorts(state).map((id) => {
          const p = state[id];
          const upd = portUpdates[id];
          const isSelected = pid === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelectPort(id)}
              aria-pressed={isSelected}
              className={cn(
                "group flex min-w-0 flex-col gap-3 rounded-xl border p-3 text-left transition-all cursor-pointer bg-card hover:border-primary/50",
                isSelected
                  ? "border-primary ring-2 ring-primary/20 bg-primary/[0.06]"
                  : "border-border"
              )}
            >
              <div className="flex w-full min-w-0 flex-1 items-start gap-2.5">
                {usesNativeLauncher(id) ? (
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg border border-border bg-primary/10 text-primary">
                    <Zap className="h-5 w-5" aria-hidden="true" />
                  </span>
                ) : (
                  <img
                    src={PORT_BADGES[id]}
                    alt=""
                    className="w-10 h-10 rounded-lg object-cover border border-border shrink-0"
                  />
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                    <span className="text-sm font-bold leading-tight break-words">
                      {id === "cnf" ? "CNF" : PORT_NAMES[id]}
                    </span>
                    {id === "vodka" && <Badge variant="warning">{t("discontinued")}</Badge>}
                    {id === "darner" && (
                      <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-emerald-500/20 text-emerald-500">
                        DLSS 5
                      </span>
                    )}
                    {id === "dagorhir" && (
                      <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-500">
                        {cpu.is_zen5 ? "ZEN 5" : "0.1%"}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                    <span className="text-[11px] font-mono text-muted-foreground truncate">
                      {!p.Root ? t("notDetected") : p.Version ? `v${p.Version}` : t("detected")}
                    </span>
                  </div>
                  {upd?.has_update && (
                    <span className="inline-block mt-1 text-[10px] font-mono font-bold text-emerald-500">
                      ↑ v{upd.latest_version}
                    </span>
                  )}
                </div>
              </div>
              <PortBenchmarkSummary id={id} lang={lang} t={t} />
            </button>
          );
        })}
      </div>

      <PortBenchmark id={pid} lang={lang} t={t} onOpenUrl={onOpenUrl} />
      {pid === "continued" && state.DismissedVodkaNotice && state.vodka.Root && !state.continued.Root && (
        <Button variant="outline" disabled={busy || gameRunning || !state.Game} onClick={onMigrateVodka}>
          {t("migrateVodka")}
        </Button>
      )}

      {useNative && (
        <Card>
          <CardHeader>
            <CardTitle>{t(`${pid}SetupTitle`)}</CardTitle>
            <CardDescription>{t(`${pid}Setup`)}</CardDescription>
          </CardHeader>
        </Card>
      )}
      {pid === "cnf" && <p className="text-xs text-muted-foreground">{t("larpcitySettingsHint")}</p>}
      {pid === "darner" && <p className="text-xs text-muted-foreground">{t("darnerSettingsHint")}</p>}
      <div className={cn("space-y-6", useNative && "hidden")}>
      {/* Detected Display Bar */}
      {monitors.length > 0 && (
        <Card className="py-3.5 px-4">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-3 min-w-0">
              <div className="h-8 w-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
                <Monitor className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold">{t("monitorDetectedTitle")}</p>
                <p className="text-xs text-muted-foreground truncate">
                  {monitors
                    .map(
                      (m) =>
                        `${m.resolution} @ ${m.refresh_hz} Hz (${m.aspect})${m.primary ? ` [${t("primary")}]` : ""}`
                    )
                    .join("  ·  ")}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1.5 flex-wrap">
              {Array.from(new Map(monitors.slice(0, 3).map((m) => [m.resolution, m])).values()).map(
                (m) => (
                  <Button
                    key={m.resolution}
                    variant={normalizedRes === m.resolution ? "default" : "outline"}
                    size="sm"
                    onClick={() => {
                      setShowCustomRes(false);
                      onUpdateProfile(
                        {
                          Resolution: m.resolution,
                          Ultrawide: m.ultrawide ? true : profile.Ultrawide,
                        },
                        { resolution: m.resolution }
                      );
                    }}
                  >
                    {t("useMonitorRes")} {m.resolution}
                  </Button>
                )
              )}
            </div>
          </div>
        </Card>
      )}

      {/* Graphics Presets */}
      <Card>
        <CardHeader>
          <div>
            <CardTitle>{t("presetsTitle")}</CardTitle>
            <CardDescription>{t("presetsSubtitle")}</CardDescription>
          </div>
          <Button variant="outline" size="sm" onClick={onOpenSavePresetModal}>
            <Plus className="w-3.5 h-3.5" />
            {t("saveCustomPreset")}
          </Button>
        </CardHeader>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {presets.map((pr) => {
            const active = profile.ActivePreset === pr.id;
            return (
              <button
                key={pr.id}
                type="button"
                onClick={() => onApplyBuiltinPreset(pr)}
                className={cn(
                  "flex flex-col gap-1.5 rounded-lg border p-3.5 text-left transition-all cursor-pointer hover:border-primary/50",
                  active
                    ? "border-primary bg-primary/[0.08] ring-1 ring-primary/30"
                    : "border-border bg-background/60"
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold">
                    {lang === "es" ? pr.name_es : pr.name_en}
                  </span>
                  <Badge variant={active ? "default" : "secondary"}>{pr.badge}</Badge>
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  {lang === "es" ? pr.desc_es : pr.desc_en}
                </p>
              </button>
            );
          })}

          {(state.CustomPresets || []).map((cp) => {
            const active = profile.ActivePreset === cp.id;
            return (
              <div
                key={cp.id}
                onClick={() => onApplyCustomPreset(cp)}
                className={cn(
                  "flex flex-col gap-1.5 rounded-lg border p-3.5 text-left transition-all cursor-pointer hover:border-primary/50",
                  active
                    ? "border-primary bg-primary/[0.08] ring-1 ring-primary/30"
                    : "border-border bg-background/60"
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold truncate">{cp.name}</span>
                  <div className="flex items-center gap-1 shrink-0">
                    <Badge variant="default">{t("customBadge")}</Badge>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteCustomPreset(cp.id);
                      }}
                      className="p-1 rounded hover:bg-destructive/15 text-muted-foreground hover:text-destructive cursor-pointer"
                      title={t("delete")}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <p className="text-xs text-muted-foreground">
                  {cp.console} · {cp.fps} FPS · {cp.upscaler || "Custom"}
                </p>
              </div>
            );
          })}
        </div>
      </Card>

      {/* Core Graphics & Launch Settings */}
      <Card>
        <CardHeader>
          <div className="min-w-0">
            <CardTitle>{t("quickConfigTitle")}</CardTitle>
            <CardDescription className="font-mono truncate">
              {profile.Root || t("noPortSelected")}
            </CardDescription>
          </div>
          <Button variant="ghost" size="sm" onClick={onJumpF10}>
            <SlidersHorizontal className="w-3.5 h-3.5" />
            {t("openAllF10")}
          </Button>
        </CardHeader>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <label className="space-y-1.5">
            <span className="text-xs font-medium text-muted-foreground">{t("lblResolution")}</span>
            <Select
              value={resSelectVal}
              onChange={(e) => {
                const v = e.target.value;
                if (v === "__custom__") {
                  setShowCustomRes(true);
                  setCustomResDraft(isKnownRes ? "" : normalizedRes);
                  return;
                }
                setShowCustomRes(false);
                onUpdateProfile(
                  { Resolution: v, ActivePreset: "" },
                  { resolution: v === "Original" ? "default" : v }
                );
              }}
            >
              {resOptions.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </Select>
          </label>

          {resSelectVal === "__custom__" && (
            <label className="space-y-1.5">
              <span className="text-xs font-medium text-muted-foreground">{t("lblCustomRes")}</span>
              <Input
                value={customResDraft}
                placeholder="2560x1440"
                onChange={(e) => setCustomResDraft(e.target.value)}
                onBlur={() => {
                  const val = customResDraft.trim().toLowerCase();
                  if (/^\d{3,5}x\d{3,5}$/.test(val)) {
                    onUpdateProfile({ Resolution: val }, { resolution: val });
                  }
                }}
              />
            </label>
          )}

          <label className="space-y-1.5">
            <span className="text-xs font-medium text-muted-foreground">{t("lblConsole")}</span>
            <Select
              value={profile.Console === "Series X" ? "Series X" : "Series S"}
              onChange={(e) => onUpdateProfile({ Console: e.target.value, ActivePreset: "" })}
            >
              <option value="Series S">Xbox Series S</option>
              <option value="Series X">Xbox Series X</option>
            </Select>
          </label>

          <label className="space-y-1.5">
            <span className="text-xs font-medium text-muted-foreground">{t("lblDisplay")}</span>
            <Select
              value={profile.Display === "Ventana" ? "Ventana" : "Sin bordes"}
              onChange={(e) => onUpdateProfile({ Display: e.target.value })}
            >
              <option value="Sin bordes">{t("borderless")}</option>
              <option value="Ventana">{t("windowed")}</option>
            </Select>
          </label>

          <label className="space-y-1.5">
            <span className="text-xs font-medium text-muted-foreground">{t("lblFps")}</span>
            <Select
              value={activeIni.frame_rate || profile.Fps || "60"}
              onChange={(e) =>
                onUpdateProfile({ Fps: e.target.value }, { frame_rate: e.target.value })
              }
            >
              <option value="default">Default (30)</option>
              <option value="20">20 FPS</option>
              <option value="30">30 FPS</option>
              <option value="40">40 FPS</option>
              <option value="60">60 FPS</option>
            </Select>
          </label>

          <label className="space-y-1.5">
            <span className="text-xs font-medium text-muted-foreground">{t("lblUpscaler")}</span>
            <Select
              value={upsc}
              onChange={(e) => {
                onUpdateProfile({ ActivePreset: "" });
                onSyncIniKey("upscaler", e.target.value);
              }}
            >
              <option value="default">Default</option>
              <option value="off">Off (TAAU)</option>
              <option value="dlss">NVIDIA DLSS</option>
              <option value="fsr">AMD FSR</option>
              <option value="xess">Intel XeSS</option>
              <option value="dittosr">DittoSR</option>
            </Select>
          </label>

          <label className="space-y-1.5">
            <span className="text-xs font-medium text-muted-foreground">{t("lblUpscalerMode")}</span>
            <Select
              value={umode}
              onChange={(e) => {
                onUpdateProfile({ ActivePreset: "" });
                onSyncIniKey("upscaler_mode", e.target.value);
              }}
            >
              <option value="default">Default</option>
              <option value="native">Native / DLAA</option>
              <option value="ultra quality">Ultra Quality</option>
              <option value="quality">Quality</option>
              <option value="balanced">Balanced</option>
              <option value="performance">Performance</option>
              <option value="ultra performance">Ultra Performance</option>
            </Select>
          </label>

          <label className="space-y-1.5">
            <span className="text-xs font-medium text-muted-foreground">{t("lblFrameGen")}</span>
            <Select
              value={fg}
              onChange={(e) => {
                onUpdateProfile({ ActivePreset: "" });
                onSyncIniKey("frame_generation", e.target.value);
              }}
            >
              <option value="default">Default</option>
              <option value="off">Off</option>
              <option value="2x">2x</option>
              <option value="3x">3x</option>
              <option value="4x">4x</option>
              <option value="5x">5x</option>
              <option value="6x">6x</option>
            </Select>
          </label>

          <label className="space-y-1.5">
            <span className="text-xs font-medium text-muted-foreground">{t("lblFrameGenerator")}</span>
            <Select
              value={fgen}
              onChange={(e) => {
                onUpdateProfile({ ActivePreset: "" });
                onSyncIniKey("frame_generator", e.target.value);
              }}
            >
              <option value="default">Default</option>
              <option value="dlss">NVIDIA DLSS (Streamline)</option>
              <option value="fsr">AMD FSR</option>
              <option value="xess">Intel XeSS</option>
              <option value="mvfg">MVFG</option>
              <option value="ditto">Ditto</option>
            </Select>
          </label>

          <label className="space-y-1.5">
            <span className="text-xs font-medium text-muted-foreground">{t("lblReflex")}</span>
            <Select
              value={activeIni.reflex || "default"}
              onChange={(e) => onSyncIniKey("reflex", e.target.value)}
            >
              <option value="default">Default</option>
              <option value="off">Off</option>
              <option value="on">On</option>
              <option value="boost">On + Boost</option>
            </Select>
          </label>

          <label className="space-y-1.5">
            <span className="text-xs font-medium text-muted-foreground">{t("lblStreamBudget")}</span>
            <Select
              value={profile.StreamBudget || "default"}
              onChange={(e) => onUpdateProfile({ StreamBudget: e.target.value })}
            >
              <option value="default">Default</option>
              <option value="2000">2000 MB</option>
              <option value="3000">3000 MB</option>
              <option value="4000">4000 MB</option>
              <option value="5000">5000 MB</option>
              <option value="6000">6000 MB</option>
            </Select>
          </label>
        </div>

        {/* Toggles Row */}
        <div className="pt-3 border-t border-border grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="flex items-center gap-2.5">
            <Switch
              checked={!!profile.Offline}
              onCheckedChange={(v) => onUpdateProfile({ Offline: v })}
            />
            <span className="text-xs font-medium flex items-center gap-1">
              <Shield className="w-3.5 h-3.5 text-primary" />
              {t("chkOffline")}
            </span>
          </div>
          <div className="flex items-center gap-2.5">
            <Switch
              checked={profile.SkipIntro !== false}
              onCheckedChange={(v) => onUpdateProfile({ SkipIntro: v })}
            />
            <span className="text-xs font-medium">{t("chkSkipIntro")}</span>
          </div>
          <div className="flex items-center gap-2.5">
            <Switch
              checked={!!profile.Ultrawide}
              onCheckedChange={(v) => onUpdateProfile({ Ultrawide: v })}
            />
            <span className="text-xs font-medium">{t("chkUltrawide")}</span>
          </div>
          <div className="flex items-center gap-2.5">
            <Switch
              checked={state.AutoBackupOnLaunch !== false}
              onCheckedChange={(v) => onUpdateState({ AutoBackupOnLaunch: v })}
            />
            <span className="text-xs font-medium">{t("chkAutoBackup")}</span>
          </div>
        </div>
      </Card>
      </div>
    </div>
  );
}
