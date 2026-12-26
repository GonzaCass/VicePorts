import { useCallback, useEffect, useRef, useState } from "react";
import { Toaster, toast } from "sonner";
import { invoke, onBackendEvent } from "@/lib/ipc";
import { I18N } from "@/lib/i18n";
import { F10_CATALOG } from "@/lib/catalog";
import { applyAccentTheme, applyThemeMode } from "@/lib/themes";
import type {
  AdminElevationInfo,
  BackupEntry,
  BootstrapPayload,
  BuiltinPreset,
  ControlsPayload,
  CpuInfo,
  CustomPreset,
  Lang,
  LauncherState,
  LauncherUpdateInfo,
  MonitorInfo,
  PageId,
  PortId,
  PortUpdateInfo,
  SaveSummary,
  TranslatedExitError,
} from "@/lib/types";
import { PORT_NAMES, PORT_ORDER, usesNativeLauncher, canUpdatePort } from "@/lib/types";
import { TitleBar } from "@/components/TitleBar";
import { Sidebar } from "@/components/Sidebar";
import { PlayPage } from "@/components/PlayPage";
import { F10Page } from "@/components/F10Page";
import { ControlsPage } from "@/components/ControlsPage";
import { SavesPage } from "@/components/SavesPage";
import { UpdatesPage } from "@/components/UpdatesPage";
import { AboutPage, LogsPage } from "@/components/LogsPage";
import { AdminUpdateModal, CrashModal, CustomPresetModal } from "@/components/Modals";

export default function App() {
  const [booted, setBooted] = useState(false);
  const [version, setVersion] = useState("3.0.0");
  const [repo, setRepo] = useState("GonzaCass/VicePorts");
  const [lang, setLang] = useState<Lang>("es");
  const [page, setPage] = useState<PageId>("play");

  const [state, setState] = useState<LauncherState | null>(null);
  const [cpu, setCpu] = useState<CpuInfo>({ name: "", is_zen5: false, dagorhir_variant: "Universal" });
  const [monitors, setMonitors] = useState<MonitorInfo[]>([]);
  const [presets, setPresets] = useState<BuiltinPreset[]>([]);
  const [iniByPort, setIniByPort] = useState<Record<PortId, Record<string, string>>>({
    vodka: {},
    hustler: {},
    lmb: {},
    continued: {},
    tequila: {},
    vipt: {},
    bogdy: {},
    coroq: {},
    suspect: {},
    rdna: {},
    darner: {},
    dagorhir: {},
    gimzzy: {},
    cnf: {},
  });
  const [controlsByPort, setControlsByPort] = useState<Record<PortId, ControlsPayload>>(
    {} as Record<PortId, ControlsPayload>
  );
  const [savesByPort, setSavesByPort] = useState<Record<PortId, SaveSummary>>(
    {} as Record<PortId, SaveSummary>
  );
  const [backups, setBackups] = useState<BackupEntry[]>([]);
  const [saveSelectedPort, setSaveSelectedPort] = useState<PortId>("vodka");

  const [portUpdates, setPortUpdates] = useState<Partial<Record<PortId, PortUpdateInfo>>>({});
  const [launcherUpdate, setLauncherUpdate] = useState<LauncherUpdateInfo | null>(null);

  const [busy, setBusy] = useState(false);
  const [checking, setChecking] = useState(false);
  const [gameRunning, setGameRunning] = useState(false);
  const [progress, setProgress] = useState<{ message: string; percent: number } | null>(null);

  const [presetModalOpen, setPresetModalOpen] = useState(false);
  const [crashInfo, setCrashInfo] = useState<{ portId: PortId; ei: TranslatedExitError } | null>(null);
  const [adminModal, setAdminModal] = useState<AdminElevationInfo | null>(null);
  const [adminNote, setAdminNote] = useState("");

  const stateRef = useRef<LauncherState | null>(null);
  stateRef.current = state;
  const langRef = useRef<Lang>(lang);
  langRef.current = lang;
  const launcherUpdateRef = useRef<LauncherUpdateInfo | null>(null);
  launcherUpdateRef.current = launcherUpdate;
  const bootedOnceRef = useRef(false);
  const notifiedKeysRef = useRef<Set<string>>(new Set());

  const t = useCallback(
    (k: string) => I18N[lang]?.[k] ?? I18N.en[k] ?? k,
    [lang]
  );

  const persistState = useCallback(async (next: LauncherState) => {
    setState(next);
    stateRef.current = next;
    try {
      await invoke("save_state", next);
    } catch (e: unknown) {
      toast.error(String((e as Error)?.message || e));
    }
  }, []);

  const triggerLauncherUpdate = useCallback(
    async (luOverride?: LauncherUpdateInfo | null) => {
      const lu = luOverride ?? launcherUpdateRef.current;
      if (!lu || !lu.download_url) return;
      try {
        setBusy(true);
        setProgress({ message: `Updating Vice Ports → v${lu.latest_version}...`, percent: 8 });
        const res = await invoke<{
          restarting?: boolean;
          needs_elevation?: boolean;
          target_dir?: string;
          target_exe?: string;
          already_elevated?: boolean;
        }>("apply_launcher_update", {
          download_url: lu.download_url,
          sha256: lu.sha256,
          size_bytes: lu.size_bytes,
        });
        if (res?.needs_elevation) {
          setBusy(false);
          setProgress(null);
          setAdminNote("");
          setAdminModal({
            needs_elevation: true,
            target_dir: res.target_dir || "",
            target_exe: res.target_exe || "",
            already_elevated: !!res.already_elevated,
          });
        }
      } catch (err: unknown) {
        setBusy(false);
        setProgress(null);
        toast.error(String((err as Error)?.message || err));
      }
    },
    []
  );

  const checkAllUpdates = useCallback(
    async (silent = false, includePrereleasesOverride?: boolean) => {
      setChecking(true);
      try {
        const incPre =
          includePrereleasesOverride !== undefined
            ? includePrereleasesOverride
            : stateRef.current?.IncludePrereleases !== false;
        await Promise.all([
          invoke("check_all_port_updates", { include_prereleases: incPre }).catch(() => {}),
          invoke("check_launcher_update").catch(() => {}),
        ]);
        if (!silent) toast.success(I18N[langRef.current].checkUpdates + " ✓");
      } finally {
        setChecking(false);
      }
    },
    []
  );

  // Listen to Rust push events
  useEffect(() => {
    return onBackendEvent((kind, raw) => {
      const data = raw as Record<string, any>;
      if (kind === "progress") {
        setProgress({ message: data.message || "", percent: data.percent || 0 });
      } else if (kind === "port_update_result") {
        const info = data as PortUpdateInfo;
        setPortUpdates((prev) => ({ ...prev, [info.port_id]: info }));
        if (info.has_update && info.latest_version) {
          const notifyKey = `port:${info.port_id}:${info.latest_version}`;
          if (!notifiedKeysRef.current.has(notifyKey)) {
            notifiedKeysRef.current.add(notifyKey);
            toast.info(
              `${PORT_NAMES[info.port_id]} v${info.latest_version}${info.is_prerelease ? " (RC)" : ""}`,
              { id: notifyKey, description: I18N[langRef.current].updateAvailable }
            );
          }
        }
      } else if (kind === "launcher_update_result") {
        const info = data as LauncherUpdateInfo;
        setLauncherUpdate(info);
        launcherUpdateRef.current = info;
        if (info.has_update && info.latest_version) {
          const notifyKey = `launcher:${info.latest_version}`;
          if (!notifiedKeysRef.current.has(notifyKey)) {
            notifiedKeysRef.current.add(notifyKey);
            toast.info(`Vice Ports v${info.latest_version}`, {
              id: notifyKey,
              description: I18N[langRef.current].launcherUpdateReady,
            });
          }
        }
      } else if (kind === "setup_status") {
        setProgress({ message: data.message || "", percent: 50 });
      } else if (kind === "game_restarting") {
        toast.info(I18N[langRef.current].restartingGame);
      } else if (kind === "game_exited") {
        setGameRunning(false);
        setProgress(null);
        const pid = data.port_id as PortId;
        if (data.ini) setIniByPort((p) => ({ ...p, [pid]: data.ini }));
        if (data.saves) setSavesByPort((p) => ({ ...p, [pid]: data.saves }));
        if (data.backups) setBackups(data.backups);
        if (data.exit_code === 0) {
          toast.success(I18N[langRef.current].gameClosedOk);
        } else if (data.error_info) {
          const ei = data.error_info as TranslatedExitError;
          setCrashInfo({ portId: pid, ei });
          toast.error(langRef.current === "es" ? ei.title_es : ei.title_en);
        } else {
          toast.error(`${I18N[langRef.current].gameClosedErr} ${data.exit_code}`);
        }
      }
    });
  }, []);

  // Boot & Theme init (runs strictly ONCE per window lifetime!)
  useEffect(() => {
    if (bootedOnceRef.current) return;
    bootedOnceRef.current = true;
    let mounted = true;
    (async () => {
      try {
        const data = await invoke<BootstrapPayload>("get_bootstrap");
        if (!mounted) return;
        setVersion(data.app_version);
        setRepo(data.repo);
        setCpu(data.cpu);
        setMonitors(data.monitors || []);
        setPresets(data.presets || []);
        setIniByPort(data.ini_by_port || ({} as any));
        setControlsByPort(data.controls_by_port || ({} as any));
        setSavesByPort(data.saves_by_port || ({} as any));
        setBackups(data.backups || []);
        setGameRunning(!!data.is_game_running);
        setState(data.state);
        stateRef.current = data.state;
        setSaveSelectedPort(usesNativeLauncher(data.state.Selected) ? "vodka" : data.state.Selected);

        // Apply LapiFLAC theme mode + OKLCH accent
        applyThemeMode(data.state.ThemeMode || "dark");
        applyAccentTheme(data.state.AccentTheme || "violet");

        const params = new URLSearchParams(window.location.search);
        const pLang = params.get("lang");
        const pTab = params.get("tab") as PageId | null;
        const resolvedLang: Lang =
          pLang === "en" || pLang === "es"
            ? pLang
            : data.state.Language === "en" || data.state.Language === "es"
            ? data.state.Language
            : data.system_language || "es";
        setLang(resolvedLang);
        langRef.current = resolvedLang;

        if (pTab && ["play", "f10", "controls", "saves", "updates", "logs", "about"].includes(pTab)) {
          setPage(pTab);
        }
        setBooted(true);

        // Auto-update immediately if relaunched as Administrator
        if (params.get("auto_update") === "1") {
          const lu = await invoke<LauncherUpdateInfo>("check_launcher_update");
          setLauncherUpdate(lu);
          launcherUpdateRef.current = lu;
          if (lu?.has_update && lu.download_url) {
            triggerLauncherUpdate(lu);
          }
          return;
        }

        if (data.state.AutoCheckPorts !== false) {
          invoke("check_all_port_updates", {
            include_prereleases: data.state.IncludePrereleases !== false,
          }).catch(() => {});
        }
        if (data.state.AutoCheckLauncher !== false) {
          invoke("check_launcher_update").catch(() => {});
        }
      } catch (err: unknown) {
        toast.error(`Boot error: ${(err as Error)?.message || err}`);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  if (!booted || !state) {
    return (
      <div className="h-screen w-screen bg-background text-foreground flex items-center justify-center">
        <div className="flex items-center gap-3 text-sm text-muted-foreground">
          <div className="w-4 h-4 rounded-full border-2 border-primary border-t-transparent animate-spin" />
          Vice Ports...
        </div>
      </div>
    );
  }

  const activePort = state.Selected;
  const activeProfile = state[activePort];
  const activeIni = iniByPort[activePort] || {};
  const activeControls = controlsByPort[activePort] || {
    port_id: activePort,
    format: activePort === "vodka" || activePort === "gimzzy" ? "bindings" : "controls",
    file_path: "",
    exists: false,
    values: {},
  };

  // Counts for Sidebar badges
  const f10ModifiedCount = F10_CATALOG.reduce(
    (acc, item) => (activeIni[item.key] && activeIni[item.key] !== "default" ? acc + 1 : acc),
    0
  );
  const updatesAvailCount =
    PORT_ORDER.filter((id) => portUpdates[id]?.has_update).length +
    (launcherUpdate?.has_update ? 1 : 0);

  // Handlers
  const syncIniKey = async (key: string, value: string) => {
    const pid = activePort;
    setIniByPort((prev) => ({
      ...prev,
      [pid]: { ...(prev[pid] || {}), [key]: value },
    }));
    if (!state[pid].Data) return;
    try {
      const updated = await invoke<Record<string, string>>("write_ini", {
        port_id: pid,
        settings: { [key]: value },
      });
      setIniByPort((prev) => ({ ...prev, [pid]: updated }));
    } catch (err: unknown) {
      toast.error(String((err as Error)?.message || err));
    }
  };

  const updateProfile = async (
    patch: Partial<LauncherState[PortId]>,
    iniPatch?: Record<string, string>
  ) => {
    const pid = activePort;
    const next: LauncherState = {
      ...state,
      [pid]: { ...state[pid], ...patch },
    };
    await persistState(next);
    if (iniPatch) {
      for (const [k, v] of Object.entries(iniPatch)) {
        await syncIniKey(k, v);
      }
    }
  };

  const updateState = async (patch: Partial<LauncherState>) => {
    await persistState({ ...state, ...patch });
  };

  const applyBuiltinPreset = async (pr: BuiltinPreset) => {
    const pid = activePort;
    const p = state[pid];
    // NEVER alter resolution!
    const preservedRes = p.Resolution;
    const preservedIniRes = activeIni.resolution;

    const nextState: LauncherState = {
      ...state,
      [pid]: {
        ...p,
        Console: pr.console,
        Fps: pr.fps,
        Upscaler: pr.upscaler,
        Frames: pr.frames,
        ActivePreset: pr.id,
        Resolution: preservedRes,
      },
    };

    const nextIni: Record<string, string> = {};
    const supported = new Set(F10_CATALOG.filter((item) => item.ports.includes(pid)).map((item) => item.key));
    for (const key of supported) nextIni[key] = "default";
    for (const [k, v] of Object.entries(pr.ini || {})) {
      if (!supported.has(k)) continue;
      nextIni[k] = v;
    }
    nextIni.frame_rate = pr.fps;
    if (preservedIniRes) nextIni.resolution = preservedIniRes;

    setIniByPort((prev) => ({ ...prev, [pid]: nextIni }));
    await persistState(nextState);
    if (p.Data) {
      try {
        const saved = await invoke<Record<string, string>>("write_ini", {
          port_id: pid,
          settings: nextIni,
        });
        setIniByPort((prev) => ({ ...prev, [pid]: saved }));
      } catch {}
    }
    toast.success(`Preset: ${lang === "es" ? pr.name_es : pr.name_en}`);
  };

  const applyCustomPreset = async (cp: CustomPreset) => {
    const pid = activePort;
    const p = state[pid];
    const preservedRes = p.Resolution;
    const preservedIniRes = activeIni.resolution;

    const nextState: LauncherState = {
      ...state,
      [pid]: {
        ...p,
        Console: cp.console,
        Fps: cp.fps,
        Display: cp.display,
        Upscaler: cp.upscaler,
        Frames: cp.frames,
        ActivePreset: cp.id,
        Resolution: preservedRes,
      },
    };

    const nextIni: Record<string, string> = {};
    const supported = new Set(F10_CATALOG.filter((item) => item.ports.includes(pid)).map((item) => item.key));
    for (const key of supported) nextIni[key] = "default";
    for (const [k, v] of Object.entries(cp.ini || {})) {
      if (!supported.has(k)) continue;
      nextIni[k] = v;
    }
    if (preservedIniRes) nextIni.resolution = preservedIniRes;

    setIniByPort((prev) => ({ ...prev, [pid]: nextIni }));
    await persistState(nextState);
    if (p.Data) {
      try {
        const saved = await invoke<Record<string, string>>("write_ini", {
          port_id: pid,
          settings: nextIni,
        });
        setIniByPort((prev) => ({ ...prev, [pid]: saved }));
      } catch {}
    }
    toast.success(`Preset: ${cp.name}`);
  };

  const handlePlay = async () => {
    if (busy || gameRunning) return;
    if (usesNativeLauncher(activePort)) {
      setBusy(true);
      try {
        await invoke("open_native_port", { port_id: activePort });
      } catch (err: unknown) {
        toast.error(String((err as Error)?.message || err));
      } finally {
        setBusy(false);
      }
      return;
    }
    try {
      setGameRunning(true);
      toast.info(`${t("runningGame")} ${PORT_NAMES[activePort]}...`);
      const res = await invoke<{ backups?: BackupEntry[] }>("launch_port", {
        port_id: activePort,
        state,
        ini: activeIni,
      });
      setProgress(null);
      if (res.backups) setBackups(res.backups);
    } catch (err: unknown) {
      setGameRunning(false);
      setProgress(null);
      toast.error(String((err as Error)?.message || err));
    }
  };

  const handleUpdatePort = async (pid: PortId, migrateVodka = false) => {
    if (busy || !canUpdatePort(pid)) return;
    try {
      setBusy(true);
      setProgress({ message: `${t("checking")} (${PORT_NAMES[pid]})...`, percent: 5 });
      const res = await invoke<{
        message: string;
        state: LauncherState;
        ini: Record<string, string>;
        saves: SaveSummary;
      }>("update_port", { port_id: pid, migrate_vodka: migrateVodka });
      setState(res.state);
      stateRef.current = res.state;
      setIniByPort((p) => ({ ...p, [pid]: res.ini }));
      setSavesByPort((p) => ({ ...p, [pid]: res.saves }));
      setPortUpdates((prev) => ({
        ...prev,
        [pid]: prev[pid]
          ? { ...prev[pid]!, has_update: false, installed_version: res.state[pid].Version }
          : prev[pid],
      }));
      toast.success(res.message);
    } catch (err: unknown) {
      toast.error(String((err as Error)?.message || err));
    } finally {
      setBusy(false);
      setProgress(null);
    }
  };

  const handleInstallRuntimes = async (pid: PortId) => {
    if (busy) return;
    try {
      setBusy(true);
      setProgress({
        message: `${PORT_NAMES[pid]}: verifying Streamline, DLSS, MFG, FSR & D3D12...`,
        percent: 20,
      });
      await invoke("install_port_runtimes", { port_id: pid });
      toast.success(`${PORT_NAMES[pid]}: ${t("runtimesInstalledOk")}`);
    } catch (err: unknown) {
      toast.error(String((err as Error)?.message || err));
    } finally {
      setBusy(false);
      setProgress(null);
    }
  };

  const handleApplyNvProfile = async (pid: PortId) => {
    try {
      toast.info("Applying NVIDIA Shader Heap profile (UAC)...");
      await invoke("apply_nvidia_profile", { port_id: pid });
      toast.success(`${PORT_NAMES[pid]}: ${t("nvAppliedOk")}`);
    } catch (err: unknown) {
      toast.error(String((err as Error)?.message || err));
    }
  };

  return (
    <div className="h-screen w-screen bg-background text-foreground flex overflow-hidden">
      <Toaster
        position="bottom-right"
        theme={state.ThemeMode === "light" ? "light" : state.ThemeMode === "auto" ? "system" : "dark"}
        visibleToasts={2}
        richColors
      />

      <Sidebar
        currentPage={page}
        onPageChange={(nextPage) => {
          if (usesNativeLauncher(activePort) && (nextPage === "f10" || nextPage === "controls")) {
            toast.info(t(`${activePort}Setup`));
            return;
          }
          setPage(nextPage);
        }}
        t={t}
        f10Count={f10ModifiedCount}
        backupsCount={backups.length}
        updatesCount={updatesAvailCount}
      />

      <TitleBar
        version={version}
        activePort={activePort}
        lang={lang}
        onLangChange={async (nextLang) => {
          setLang(nextLang);
          langRef.current = nextLang;
          await updateState({ Language: nextLang });
        }}
        onCheckUpdates={() => checkAllUpdates(false)}
        checking={checking}
        hasLauncherUpdate={!!launcherUpdate?.has_update}
        onOpenUpdates={() => setPage("updates")}
      />

      <main className="flex-1 ml-14 mt-10 h-[calc(100vh-2.5rem)] overflow-y-auto px-5 md:px-8 pt-6">
        <div className="max-w-5xl mx-auto">
          {page === "play" && (
            <PlayPage
              version={version}
              lang={lang}
              t={t}
              state={state}
              cpu={cpu}
              monitors={monitors}
              presets={presets}
              activeIni={activeIni}
              savesByPort={savesByPort}
              portUpdates={portUpdates}
              launcherUpdate={launcherUpdate}
              busy={busy}
              gameRunning={gameRunning}
              onSelectPort={async (id) => {
                if (!usesNativeLauncher(id)) setSaveSelectedPort(id);
                await updateState({ Selected: id });
              }}
              onUpdateProfile={updateProfile}
              onUpdateState={updateState}
              onSyncIniKey={syncIniKey}
              onApplyBuiltinPreset={applyBuiltinPreset}
              onApplyCustomPreset={applyCustomPreset}
              onDeleteCustomPreset={async (id) => {
                await updateState({
                  CustomPresets: (state.CustomPresets || []).filter((x) => x.id !== id),
                });
              }}
              onOpenSavePresetModal={() => setPresetModalOpen(true)}
              onPlay={handlePlay}
              onOpenUrl={(url) => invoke("open_url", { url }).catch(() => {})}
              onUpdatePort={handleUpdatePort}
              onMigrateVodka={() => {
                if (window.confirm(t("confirmVodkaMigration"))) void handleUpdatePort("continued", true);
              }}
              onQuickBackup={async () => {
                try {
                  const res = await invoke<{ backup: BackupEntry; backups: BackupEntry[] }>(
                    "create_backup",
                    { port_id: activePort, label: "Quick backup", include_storage: true, include_ini: true }
                  );
                  setBackups(res.backups);
                  toast.success(`Backup: ${res.backup.filename}`);
                } catch (err: unknown) {
                  toast.error(String((err as Error)?.message || err));
                }
              }}
              onOpenSaves={() => {
                invoke("open_folder", { kind: "saves", port_id: activePort }).catch((e) =>
                  toast.error(String(e?.message || e))
                );
              }}
              onJumpF10={() => setPage("f10")}
              onInstallLauncherUpdate={() => triggerLauncherUpdate()}
            />
          )}

          {page === "f10" && (
            <F10Page
              lang={lang}
              t={t}
              portId={activePort}
              dataDir={activeProfile.Data}
              ini={activeIni}
              onSyncKey={async (k, v) => {
                await updateProfile({ ActivePreset: "" });
                await syncIniKey(k, v);
                if (k === "frame_rate" && v !== "default") {
                  await updateProfile({ Fps: v });
                }
              }}
              onReload={async () => {
                try {
                  const fresh = await invoke<Record<string, string>>("read_ini", {
                    port_id: activePort,
                  });
                  setIniByPort((p) => ({ ...p, [activePort]: fresh }));
                  toast.success("settings.ini reloaded");
                } catch (err: unknown) {
                  toast.error(String((err as Error)?.message || err));
                }
              }}
              onResetAll={async () => {
                if (!window.confirm(t("confirmResetF10"))) return;
                const reset: Record<string, string> = {};
                for (const item of F10_CATALOG) {
                  if (item.ports.includes(activePort)) reset[item.key] = "default";
                }
                if (activeIni.resolution) reset.resolution = activeIni.resolution;
                setIniByPort((p) => ({ ...p, [activePort]: reset }));
                await updateProfile({ ActivePreset: "console_default" });
                if (activeProfile.Data) {
                  const saved = await invoke<Record<string, string>>("write_ini", {
                    port_id: activePort,
                    settings: reset,
                  });
                  setIniByPort((p) => ({ ...p, [activePort]: saved }));
                }
                toast.success("F10 defaults restored");
              }}
            />
          )}

          {page === "controls" && (
            <ControlsPage
              lang={lang}
              t={t}
              portId={activePort}
              controls={activeControls}
              onSaveUpdate={async (updates) => {
                try {
                  const updated = await invoke<ControlsPayload>("write_controls", {
                    port_id: activePort,
                    values: updates,
                  });
                  setControlsByPort((p) => ({ ...p, [activePort]: updated }));
                  const firstKey = Object.keys(updates)[0];
                  toast.success(`${t("controlsSaved")}: ${firstKey} = ${updates[firstKey]}`);
                } catch (err: unknown) {
                  toast.error(String((err as Error)?.message || err));
                }
              }}
              onReload={async () => {
                try {
                  const fresh = await invoke<ControlsPayload>("read_controls", {
                    port_id: activePort,
                  });
                  setControlsByPort((p) => ({ ...p, [activePort]: fresh }));
                  toast.success("Controls reloaded");
                } catch (err: unknown) {
                  toast.error(String((err as Error)?.message || err));
                }
              }}
              onReset={async () => {
                if (!window.confirm(t("confirmResetControls"))) return;
                try {
                  const fresh = await invoke<ControlsPayload>("reset_controls", {
                    port_id: activePort,
                  });
                  setControlsByPort((p) => ({ ...p, [activePort]: fresh }));
                  toast.success(t("controlsResetOk"));
                } catch (err: unknown) {
                  toast.error(String((err as Error)?.message || err));
                }
              }}
            />
          )}

          {page === "saves" && (
            <SavesPage
              t={t}
              selectedPort={saveSelectedPort}
              onSelectPort={setSaveSelectedPort}
              savesByPort={savesByPort}
              backups={backups}
              busy={busy}
              onCreateBackup={async (pid, lbl, incSt, incI) => {
                try {
                  const res = await invoke<{ backup: BackupEntry; backups: BackupEntry[] }>(
                    "create_backup",
                    { port_id: pid, label: lbl, include_storage: incSt, include_ini: incI }
                  );
                  setBackups(res.backups);
                  toast.success(`Backup: ${res.backup.filename}`);
                } catch (err: unknown) {
                  toast.error(String((err as Error)?.message || err));
                }
              }}
              onExportSaves={async (pid, incSt, incI) => {
                try {
                  const res = await invoke<{ cancelled?: boolean; path?: string }>("export_saves", {
                    port_id: pid,
                    include_storage: incSt,
                    include_ini: incI,
                  });
                  if (!res.cancelled) toast.success(`Exported: ${res.path}`);
                } catch (err: unknown) {
                  toast.error(String((err as Error)?.message || err));
                }
              }}
              onImportSaves={async (pid, incSt, incI) => {
                try {
                  const res = await invoke<{
                    cancelled?: boolean;
                    imported_files?: number;
                    saves?: SaveSummary;
                    ini?: Record<string, string>;
                    backups?: BackupEntry[];
                  }>("import_saves", {
                    port_id: pid,
                    restore_storage: incSt,
                    restore_ini: incI,
                  });
                  if (!res.cancelled) {
                    if (res.saves) setSavesByPort((p) => ({ ...p, [pid]: res.saves! }));
                    if (res.ini) setIniByPort((p) => ({ ...p, [pid]: res.ini! }));
                    if (res.backups) setBackups(res.backups);
                    toast.success(`Imported ${res.imported_files} ${t("filesLabel")}`);
                  }
                } catch (err: unknown) {
                  toast.error(String((err as Error)?.message || err));
                }
              }}
              onTransferSaves={async (fromId, toId, incSt) => {
                if (
                  !window.confirm(
                    t("confirmTransfer")
                      .replace("{from}", PORT_NAMES[fromId])
                      .replace("{to}", PORT_NAMES[toId])
                  )
                )
                  return;
                try {
                  const res = await invoke<{
                    transferred_files: number;
                    to_saves: SaveSummary;
                    backups: BackupEntry[];
                  }>("transfer_saves", {
                    from_port_id: fromId,
                    to_port_id: toId,
                    include_storage: incSt,
                  });
                  setSavesByPort((p) => ({ ...p, [toId]: res.to_saves }));
                  setBackups(res.backups);
                  toast.success(`${res.transferred_files} ${t("filesLabel")} → ${PORT_NAMES[toId]}`);
                } catch (err: unknown) {
                  toast.error(String((err as Error)?.message || err));
                }
              }}
              onRestoreBackup={async (b, targetPort, incSt, incI) => {
                if (!window.confirm(t("confirmRestore").replace("{port}", PORT_NAMES[targetPort])))
                  return;
                try {
                  setBusy(true);
                  const res = await invoke<{
                    restored_files: number;
                    saves: SaveSummary;
                    ini: Record<string, string>;
                    backups: BackupEntry[];
                  }>("restore_backup", {
                    backup_path: b.path,
                    target_port_id: targetPort,
                    restore_storage: incSt,
                    restore_ini: incI,
                  });
                  setSavesByPort((p) => ({ ...p, [targetPort]: res.saves }));
                  setIniByPort((p) => ({ ...p, [targetPort]: res.ini }));
                  setBackups(res.backups);
                  toast.success(`${res.restored_files} ${t("filesLabel")} restored`);
                } catch (err: unknown) {
                  toast.error(String((err as Error)?.message || err));
                } finally {
                  setBusy(false);
                }
              }}
              onDeleteBackup={async (b) => {
                if (!window.confirm(t("confirmDeleteBackup"))) return;
                try {
                  const res = await invoke<{ backups: BackupEntry[] }>("delete_backup", {
                    path: b.path,
                  });
                  setBackups(res.backups);
                  toast.success("Backup deleted");
                } catch (err: unknown) {
                  toast.error(String((err as Error)?.message || err));
                }
              }}
              onOpenBackupsFolder={() =>
                invoke("open_folder", { kind: "backups", port_id: saveSelectedPort }).catch(() => {})
              }
            />
          )}

          {page === "updates" && (
            <UpdatesPage
              version={version}
              repo={repo}
              lang={lang}
              t={t}
              state={state}
              cpu={cpu}
              portUpdates={portUpdates}
              launcherUpdate={launcherUpdate}
              busy={busy}
              onUpdateState={updateState}
              onLangChange={async (nextLang) => {
                setLang(nextLang);
                langRef.current = nextLang;
                await updateState({ Language: nextLang });
              }}
              onThemeModeChange={async (mode) => {
                applyThemeMode(mode);
                applyAccentTheme(state.AccentTheme || "violet");
                await updateState({ ThemeMode: mode });
              }}
              onAccentChange={async (accent) => {
                applyAccentTheme(accent);
                await updateState({ AccentTheme: accent });
              }}
              onCheckAll={(incPre) => checkAllUpdates(false, incPre)}
              onCheckLauncher={async () => {
                setChecking(true);
                try {
                  await invoke("check_launcher_update");
                } finally {
                  setChecking(false);
                }
              }}
              onInstallLauncherUpdate={() => triggerLauncherUpdate()}
              onUpdatePort={handleUpdatePort}
              onApplyNvProfile={handleApplyNvProfile}
              onOpenLog={(id) =>
                invoke("open_log_file", { port_id: id }).catch((e) =>
                  toast.error(String(e?.message || e))
                )
              }
              onChooseGame={async () => {
                try {
                  const res = await invoke<{ cancelled?: boolean; state?: LauncherState }>("choose_game");
                  if (!res.cancelled && res.state) {
                    setState(res.state);
                    toast.success("Game path updated");
                  }
                } catch (err: unknown) {
                  toast.error(String((err as Error)?.message || err));
                }
              }}
              onOpenGameDir={() =>
                invoke("open_folder", { kind: "game", port_id: activePort }).catch(() => {})
              }
              onPickPortDir={async (id) => {
                try {
                  const res = await invoke<{
                    cancelled?: boolean;
                    state?: LauncherState;
                    ini?: Record<string, string>;
                    saves?: SaveSummary;
                  }>("choose_port", { port_id: id });
                  if (!res.cancelled && res.state) {
                    setState(res.state);
                    if (res.ini) setIniByPort((p) => ({ ...p, [id]: res.ini! }));
                    if (res.saves) setSavesByPort((p) => ({ ...p, [id]: res.saves! }));
                    toast.success(`${PORT_NAMES[id]} saved`);
                  }
                } catch (err: unknown) {
                  toast.error(String((err as Error)?.message || err));
                }
              }}
              onPickDataDir={async (id) => {
                try {
                  const res = await invoke<{
                    cancelled?: boolean;
                    state?: LauncherState;
                    ini?: Record<string, string>;
                    saves?: SaveSummary;
                  }>("choose_data_dir", { port_id: id });
                  if (!res.cancelled && res.state) {
                    setState(res.state);
                    if (res.ini) setIniByPort((p) => ({ ...p, [id]: res.ini! }));
                    if (res.saves) setSavesByPort((p) => ({ ...p, [id]: res.saves! }));
                  }
                } catch (err: unknown) {
                  toast.error(String((err as Error)?.message || err));
                }
              }}
              onPickCacheDir={async (id) => {
                try {
                  const res = await invoke<{ cancelled?: boolean; state?: LauncherState }>(
                    "choose_cache_dir",
                    { port_id: id }
                  );
                  if (!res.cancelled && res.state) setState(res.state);
                } catch (err: unknown) {
                  toast.error(String((err as Error)?.message || err));
                }
              }}
              onOpenUrl={(url) => invoke("open_url", { url }).catch(() => {})}
            />
          )}

          {page === "logs" && <LogsPage t={t} activePort={activePort} />}

          {page === "about" && <AboutPage version={version} repo={repo} t={t} />}
        </div>
      </main>

      {/* LapiFLAC-style floating live progress bar */}
      {progress && (
        <div className="fixed bottom-4 left-20 right-6 md:left-auto md:w-96 z-40 rounded-xl border border-border bg-card/95 backdrop-blur-md p-3.5 shadow-xl space-y-2">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="font-medium truncate">{progress.message}</span>
            <span className="font-mono font-bold text-primary shrink-0">{progress.percent}%</span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-secondary overflow-hidden">
            <div
              className="h-full bg-primary transition-all duration-200"
              style={{ width: `${Math.min(100, Math.max(4, progress.percent))}%` }}
            />
          </div>
        </div>
      )}

      {/* Modals */}
      <CustomPresetModal
        open={presetModalOpen}
        onClose={() => setPresetModalOpen(false)}
        t={t}
        onSave={async (name) => {
          const id = `custom_${Date.now()}`;
          const savedIni = { ...activeIni };
          delete savedIni.resolution;
          const nextCustom: CustomPreset = {
            id,
            name,
            console: activeProfile.Console,
            resolution: "",
            fps: activeProfile.Fps,
            display: activeProfile.Display,
            upscaler: activeProfile.Upscaler,
            frames: activeProfile.Frames,
            ini: savedIni,
          };
          await persistState({
            ...state,
            [activePort]: { ...activeProfile, ActivePreset: id },
            CustomPresets: [...(state.CustomPresets || []), nextCustom],
          });
          toast.success(`Preset saved: ${name}`);
        }}
      />

      <CrashModal
        crash={crashInfo}
        lang={lang}
        t={t}
        onClose={() => setCrashInfo(null)}
        onInstallRuntimes={handleInstallRuntimes}
        onApplyNv={handleApplyNvProfile}
        onOpenLog={(pid, path) =>
          invoke("open_log_file", { port_id: pid, path }).catch((e) =>
            toast.error(String(e?.message || e))
          )
        }
      />

      <AdminUpdateModal
        info={adminModal}
        note={adminNote}
        busy={busy}
        t={t}
        onClose={() => setAdminModal(null)}
        onOpenDir={() => invoke("open_folder", { kind: "exe_dir", port_id: activePort }).catch(() => {})}
        onRelaunchAdmin={async () => {
          try {
            await invoke("relaunch_as_admin", { auto_update: true });
          } catch {
            setAdminNote(t("adminUacCancelled"));
          }
        }}
        onManualDownload={async () => {
          if (!launcherUpdate?.download_url || busy) return;
          try {
            setBusy(true);
            setProgress({ message: "Downloading VicePorts.exe...", percent: 15 });
            const res = await invoke<{ file_path: string }>("download_launcher_update_manual", {
              download_url: launcherUpdate.download_url,
              sha256: launcherUpdate.sha256,
              size_bytes: launcherUpdate.size_bytes,
            });
            setAdminNote(`${t("manualReplaceReady")} (${res.file_path})`);
            toast.success(t("manualReplaceReady"));
          } catch (err: unknown) {
            setAdminNote(String((err as Error)?.message || err));
          } finally {
            setBusy(false);
            setProgress(null);
          }
        }}
      />
    </div>
  );
}
