import { useState } from "react";
import { PortBenchmark } from "@/components/PortBenchmark";
import {
  RefreshCw,
  ExternalLink,
  FolderOpen,
  Download,
  Cpu,
  FileText,
  Palette,
  Settings,
} from "lucide-react";
import { THEMES } from "@/lib/themes";
import type {
  CpuInfo,
  Lang,
  LauncherState,
  LauncherUpdateInfo,
  PortId,
  PortUpdateInfo,
} from "@/lib/types";
import { PORT_NAMES, usesNativeLauncher, visiblePorts, canUpdatePort, VODKA_STATUS_URL } from "@/lib/types";
import { Badge, Button, Card, CardDescription, CardHeader, CardTitle, Select, Switch } from "@/components/ui/primitives";
import { cn, formatBytes } from "@/lib/utils";

interface UpdatesPageProps {
  version: string;
  repo: string;
  lang: Lang;
  t: (k: string) => string;
  state: LauncherState;
  cpu: CpuInfo;
  portUpdates: Partial<Record<PortId, PortUpdateInfo>>;
  launcherUpdate: LauncherUpdateInfo | null;
  busy: boolean;
  onUpdateState: (patch: Partial<LauncherState>) => void;
  onLangChange: (lang: Lang) => void;
  onThemeModeChange: (mode: string) => void;
  onAccentChange: (accent: string) => void;
  onCheckAll: (includePrereleases?: boolean) => void;
  onCheckLauncher: () => void;
  onInstallLauncherUpdate: () => void;
  onUpdatePort: (id: PortId) => void;
  onApplyNvProfile: (id: PortId) => void;
  onOpenLog: (id: PortId) => void;
  onChooseGame: () => void;
  onOpenGameDir: () => void;
  onPickPortDir: (id: PortId) => void;
  onPickDataDir: (id: PortId) => void;
  onPickCacheDir: (id: PortId) => void;
  onOpenUrl: (url: string) => void;
}

export function UpdatesPage({
  version,
  repo,
  lang,
  t,
  state,
  cpu,
  portUpdates,
  launcherUpdate,
  busy,
  onUpdateState,
  onLangChange,
  onThemeModeChange,
  onAccentChange,
  onCheckAll,
  onCheckLauncher,
  onInstallLauncherUpdate,
  onUpdatePort,
  onApplyNvProfile,
  onOpenLog,
  onChooseGame,
  onOpenGameDir,
  onPickPortDir,
  onPickDataDir,
  onPickCacheDir,
  onOpenUrl,
}: UpdatesPageProps) {
  const [subtab, setSubtab] = useState<"ports" | "appearance">("ports");
  const isDark = document.documentElement.classList.contains("dark");

  return (
    <div className="space-y-5 pb-8">
      {/* LapiFLAC-style Settings Header + Sub-tabs */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <h1 className="text-2xl font-bold tracking-tight">{t("tabUpdates")}</h1>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => onCheckAll()} disabled={busy}>
            <RefreshCw className="w-3.5 h-3.5" />
            {t("checkAllPorts")}
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onOpenUrl(`https://github.com/${repo}`)}
          >
            <ExternalLink className="w-3.5 h-3.5" />
            {t("openRepo")}
          </Button>
        </div>
      </div>

      {/* LapiFLAC underline-style tabs */}
      <div className="flex gap-2 border-b border-border">
        <Button
          variant={subtab === "ports" ? "default" : "ghost"}
          size="sm"
          onClick={() => setSubtab("ports")}
          className="rounded-b-none gap-2"
        >
          <Settings className="w-4 h-4" />
          {t("subtabPorts")}
        </Button>
        <Button
          variant={subtab === "appearance" ? "default" : "ghost"}
          size="sm"
          onClick={() => setSubtab("appearance")}
          className="rounded-b-none gap-2"
        >
          <Palette className="w-4 h-4" />
          {t("subtabAppearance")}
        </Button>
      </div>

      {subtab === "ports" && (
        <div className="space-y-5">
          {/* Launcher Auto-Updater */}
          <Card>
            <CardHeader>
              <div>
                <CardTitle>{t("launcherUpdatesTitle")}</CardTitle>
                <CardDescription className="font-mono">
                  Vice Ports v{version} · github.com/{repo}
                </CardDescription>
              </div>
              <Button variant="outline" size="sm" onClick={onCheckLauncher} disabled={busy}>
                <RefreshCw className="w-3.5 h-3.5" />
                {t("checkNow")}
              </Button>
            </CardHeader>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="flex items-center gap-3">
                <Switch
                  checked={state.IncludePrereleases !== false}
                  onCheckedChange={(v) => {
                    onUpdateState({ IncludePrereleases: v });
                    onCheckAll(v);
                  }}
                />
                <span className="text-xs font-medium">{t("includePrereleases")}</span>
              </div>
              <div className="flex items-center gap-3">
                <Switch
                  checked={state.AutoCheckPorts !== false}
                  onCheckedChange={(v) => onUpdateState({ AutoCheckPorts: v })}
                />
                <span className="text-xs font-medium">{t("autoCheckPorts")}</span>
              </div>
              <div className="flex items-center gap-3">
                <Switch
                  checked={state.AutoCheckLauncher !== false}
                  onCheckedChange={(v) => onUpdateState({ AutoCheckLauncher: v })}
                />
                <span className="text-xs font-medium">{t("autoCheckLauncher")}</span>
              </div>
              <div className="flex items-center gap-3">
                <Switch
                  checked={state.AutoSetupOnLaunch !== false}
                  onCheckedChange={(v) => onUpdateState({ AutoSetupOnLaunch: v })}
                />
                <span className="text-xs font-medium">{t("autoSetupOnLaunch")}</span>
              </div>
            </div>

            <div className="rounded-lg border border-border bg-background/60 px-4 py-3 flex items-center justify-between gap-3 flex-wrap">
              {launcherUpdate?.has_update ? (
                <>
                  <div>
                    <p className="text-sm font-semibold">
                      {t("launcherUpdateReady")}: v{launcherUpdate.latest_version}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {launcherUpdate.asset_name} · {formatBytes(launcherUpdate.size_bytes)}
                    </p>
                  </div>
                  <Button size="sm" onClick={onInstallLauncherUpdate} disabled={busy}>
                    {t("installUpdate")}
                  </Button>
                </>
              ) : (
                <p className="text-xs text-muted-foreground">
                  {launcherUpdate?.error || `${t("launcherUpToDate")} (v${version}).`}
                </p>
              )}
            </div>
          </Card>

          {/* Game Executable */}
          <Card>
            <CardHeader>
              <div>
                <CardTitle>{t("portsUpdatesTitle")}</CardTitle>
                <CardDescription>{t("portsUpdatesSubtitle")}</CardDescription>
              </div>
            </CardHeader>

            <div className="rounded-lg border border-border bg-background/60 p-3.5 flex items-center justify-between gap-3 flex-wrap">
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  {t("gameExeLabel")}
                </p>
                <p className="text-xs font-mono truncate mt-0.5">
                  {state.Game || t("noGameSelected")}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Button variant="secondary" size="sm" onClick={onChooseGame}>
                  {t("browseGame")}
                </Button>
                <Button variant="ghost" size="sm" onClick={onOpenGameDir}>
                  <FolderOpen className="w-3.5 h-3.5" />
                  {t("openFolder")}
                </Button>
              </div>
            </div>

            {/* Per-Port Cards (VODKA first!) */}
            <div className="space-y-3">
              {visiblePorts(state, true).map((id) => {
                const p = state[id];
                const upd = portUpdates[id];
                return (
                  <div
                    key={id}
                    className="rounded-xl border border-border bg-background/50 p-4 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-3 flex-wrap">
                      <div className="flex items-center gap-2 flex-wrap">
                        <strong className="text-sm">{PORT_NAMES[id]}</strong>
                        <Badge variant="secondary" className="font-mono">
                          {p.Root ? (p.Version ? `v${p.Version}` : t("detected")) : t("notDetected")}
                        </Badge>
                        {id === "dagorhir" && (
                          <Badge variant="default">{cpu.dagorhir_variant}</Badge>
                        )}
                        {id === "darner" && <Badge variant="success">DLSS 5</Badge>}
                        {id === "vodka" && <Badge variant="warning">{t("discontinued")}</Badge>}
                        {id !== "vodka" && !canUpdatePort(id) && <Badge variant="secondary">{t("legacyPort")}</Badge>}
                        {upd?.has_update && (
                          <Badge variant={upd.is_prerelease ? "warning" : "success"} className="font-mono">
                            ↑ v{upd.latest_version} {upd.is_prerelease ? "(RC)" : t("updateAvailable")}
                          </Badge>
                        )}
                        {upd && !upd.has_update && upd.latest_version && !upd.error && p.Root && (
                          <Badge variant="success">
                            {t("upToDate")} (v{upd.latest_version})
                          </Badge>
                        )}
                        {upd && !p.Root && upd.latest_version && !upd.error && (
                          <Badge variant="outline" className="font-mono">
                            Latest: v{upd.latest_version}
                          </Badge>
                        )}
                        {upd?.error && (
                          <span className="text-xs text-muted-foreground">{upd.error}</span>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5 flex-wrap">
                        {canUpdatePort(id) && (
                          <Button size="sm" disabled={busy || !state.Game} onClick={() => onUpdatePort(id)}>
                            <Download className="w-3.5 h-3.5" />
                            {p.Root ? t("btnUpdatePort") : t("btnDownloadPort")}
                          </Button>
                        )}
                        {id === "vodka" && (
                          <Button variant="outline" size="sm" onClick={() => onOpenUrl(upd?.release_url || VODKA_STATUS_URL)}>
                            {t("readVodkaNews")}
                          </Button>
                        )}
                        {p.Root && !usesNativeLauncher(id) && (
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => onApplyNvProfile(id)}
                          >
                            <Cpu className="w-3.5 h-3.5" />
                            {t("nvProfileShort")}
                          </Button>
                        )}
                        {p.Root && !usesNativeLauncher(id) && (
                          <Button variant="ghost" size="sm" onClick={() => onOpenLog(id)}>
                            <FileText className="w-3.5 h-3.5" />
                            {t("openLogShort")}
                          </Button>
                        )}
                        <Button variant="outline" size="sm" onClick={() => onPickPortDir(id)}>
                          {t("choosePortDir")}
                        </Button>
                        {!usesNativeLauncher(id) && (
                          <>
                            <Button variant="ghost" size="sm" onClick={() => onPickDataDir(id)}>
                              {t("chooseDataDir")}
                            </Button>
                            <Button variant="ghost" size="sm" onClick={() => onPickCacheDir(id)}>
                              {t("chooseCacheDir")}
                            </Button>
                          </>
                        )}
                      </div>
                    </div>

                    <PortBenchmark id={id} lang={lang} t={t} onOpenUrl={onOpenUrl} />
                    {id === "vodka" && !state.DismissedVodkaNotice && <p className="text-xs text-muted-foreground">{t("vodkaDiscontinuedDetails")}</p>}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-2 text-[11px]">
                      <div className="rounded-md bg-secondary/40 px-2.5 py-1.5 truncate">
                        <span className="text-muted-foreground mr-1.5 font-semibold">Root:</span>
                        <span className="font-mono">{p.Root || "—"}</span>
                      </div>
                      <div className="rounded-md bg-secondary/40 px-2.5 py-1.5 truncate">
                        <span className="text-muted-foreground mr-1.5 font-semibold">Data:</span>
                        <span className="font-mono">{p.Data || "—"}</span>
                      </div>
                      <div className="rounded-md bg-secondary/40 px-2.5 py-1.5 truncate">
                        <span className="text-muted-foreground mr-1.5 font-semibold">Cache:</span>
                        <span className="font-mono">{p.Cache || "—"}</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>
        </div>
      )}

      {subtab === "appearance" && (
        <Card>
          <CardHeader>
            <div>
              <CardTitle>{t("subtabAppearance")}</CardTitle>
              <CardDescription>LapiFLAC OKLCH Theme Engine</CardDescription>
            </div>
          </CardHeader>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <label className="space-y-1.5 block">
                <span className="text-xs font-medium text-muted-foreground">{t("themeModeLabel")}</span>
                <Select
                  value={state.ThemeMode || "dark"}
                  onChange={(e) => onThemeModeChange(e.target.value)}
                >
                  <option value="dark">{t("themeDark")}</option>
                  <option value="light">{t("themeLight")}</option>
                  <option value="auto">{t("themeAuto")}</option>
                </Select>
              </label>

              <label className="space-y-1.5 block">
                <span className="text-xs font-medium text-muted-foreground">{t("languageLabel")}</span>
                <Select value={lang} onChange={(e) => onLangChange(e.target.value as Lang)}>
                  <option value="es">Español</option>
                  <option value="en">English</option>
                </Select>
              </label>
            </div>

            <div className="space-y-2">
              <span className="text-xs font-medium text-muted-foreground block">
                {t("accentLabel")}
              </span>
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                {THEMES.map((th) => {
                  const active = (state.AccentTheme || "violet") === th.name;
                  const swatch = isDark ? th.cssVars.dark.primary : th.cssVars.light.primary;
                  return (
                    <button
                      key={th.name}
                      type="button"
                      onClick={() => onAccentChange(th.name)}
                      className={cn(
                        "flex items-center gap-2 rounded-lg border px-2.5 py-2 text-xs font-medium transition-all cursor-pointer",
                        active
                          ? "border-primary bg-primary/15 text-foreground ring-1 ring-primary/40"
                          : "border-border bg-background/60 text-muted-foreground hover:text-foreground"
                      )}
                    >
                      <span
                        className="w-3 h-3 rounded-full shrink-0 border border-black/15"
                        style={{ backgroundColor: swatch }}
                      />
                      <span className="truncate">{th.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </Card>
      )}
    </div>
  );
}
