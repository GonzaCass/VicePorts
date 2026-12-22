import { useEffect, useState } from "react";
import { RefreshCw, RotateCcw, Search, Mouse } from "lucide-react";
import {
  KB_ROWS,
  KM_BINDINGS_SCHEMA,
  KM_CONTROLS_SCHEMA,
  formatBindSlots,
  keyEventToIniToken,
  normalizeKeyToken,
  parseBindSlots,
  type KmBindingItem,
} from "@/lib/catalog";
import type { ControlsPayload, Lang, PortId } from "@/lib/types";
import { Badge, Button, Card, CardDescription, CardHeader, CardTitle, Input, Modal, Select, Switch } from "@/components/ui/primitives";
import { cn } from "@/lib/utils";

interface ControlsPageProps {
  lang: Lang;
  t: (k: string) => string;
  portId: PortId;
  controls: ControlsPayload;
  onSaveUpdate: (updates: Record<string, string>) => void;
  onReload: () => void;
  onReset: () => void;
}

const CAT_COLORS: Record<KmBindingItem["cat"], string> = {
  move: "border-cyan-500/60 bg-cyan-500/15 text-cyan-600 dark:text-cyan-300",
  combat: "border-rose-500/60 bg-rose-500/15 text-rose-600 dark:text-rose-300",
  veh: "border-amber-500/60 bg-amber-500/15 text-amber-600 dark:text-amber-300",
  dpad: "border-violet-500/60 bg-violet-500/15 text-violet-600 dark:text-violet-300",
  sys: "border-emerald-500/60 bg-emerald-500/15 text-emerald-600 dark:text-emerald-300",
};

const CAT_DOTS: Record<KmBindingItem["cat"], string> = {
  move: "bg-cyan-500",
  combat: "bg-rose-500",
  veh: "bg-amber-500",
  dpad: "bg-violet-500",
  sys: "bg-emerald-500",
};

export function ControlsPage({
  lang,
  t,
  portId,
  controls,
  onSaveUpdate,
  onReload,
  onReset,
}: ControlsPageProps) {
  const [search, setSearch] = useState("");
  const [cat, setCat] = useState<string>("all");
  const [hoverText, setHoverText] = useState<string>("");
  const [capture, setCapture] = useState<{ item: KmBindingItem; slotIdx: 0 | 1 } | null>(null);

  const isVodka = portId === "vodka";
  const isBindings = controls.format === "bindings";
  const vals = controls.values || {};

  const schema = isBindings
    ? KM_BINDINGS_SCHEMA.filter((x) => !x.vodkaOnly || isVodka)
    : KM_CONTROLS_SCHEMA;

  // Build token -> bindings map for keyboard & mouse highlights
  const tokenMap = new Map<string, KmBindingItem[]>();
  for (const item of schema) {
    const [s0, s1] = parseBindSlots(vals[item.key]);
    for (const s of [s0, s1]) {
      if (!s) continue;
      const arr = tokenMap.get(s) || [];
      arr.push(item);
      tokenMap.set(s, arr);
    }
  }

  const commitKey = (token: string) => {
    if (!capture) return;
    const { item, slotIdx } = capture;
    const slots = parseBindSlots(vals[item.key]);
    slots[slotIdx] = normalizeKeyToken(token);
    if (slots[0] && slots[0] === slots[1]) slots[1] = "";
    const formatted = formatBindSlots(slots, controls.format);
    setCapture(null);
    const updates: Record<string, string> = { [item.key]: formatted };
    if (controls.format === "controls") updates.profile = "custom";
    onSaveUpdate(updates);
  };

  useEffect(() => {
    if (!capture) return;
    const onKeyDown = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (e.key === "Escape") {
        setCapture(null);
        return;
      }
      if (e.key === "Delete") {
        commitKey("");
        return;
      }
      const tok = keyEventToIniToken(e);
      if (tok) commitKey(tok);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [capture, vals, controls.format]);

  const q = search.trim().toLowerCase();
  const filtered = schema.filter((item) => {
    if (cat !== "all" && item.cat !== cat) return false;
    if (!q) return true;
    const label = (lang === "es" ? item.es : item.en).toLowerCase();
    const raw = (vals[item.key] || "").toLowerCase();
    return label.includes(q) || item.key.toLowerCase().includes(q) || raw.includes(q);
  });

  const handleVisualKeyClick = (tok: string) => {
    const bound = tokenMap.get(tok);
    if (bound && bound.length > 0) {
      setCapture({ item: bound[0], slotIdx: 0 });
    } else {
      setSearch(tok);
    }
  };

  const renderMouseBtn = (tok: string, label: string) => {
    const bound = tokenMap.get(tok);
    const primary = bound?.[0];
    return (
      <button
        key={tok}
        type="button"
        onClick={() => handleVisualKeyClick(tok)}
        onMouseEnter={() =>
          setHoverText(
            bound?.length
              ? `${tok}: ${bound.map((b) => (lang === "es" ? b.es : b.en)).join(" · ")}`
              : `${tok}: —`
          )
        }
        onMouseLeave={() => setHoverText("")}
        className={cn(
          "flex flex-col items-center justify-center rounded-lg border px-2 py-2.5 text-center transition-all cursor-pointer hover:scale-[1.02]",
          primary ? CAT_COLORS[primary.cat] : "border-border bg-secondary/40 text-muted-foreground"
        )}
      >
        <span className="text-[11px] font-bold font-mono">{label}</span>
        <span className="text-[10px] truncate max-w-full mt-0.5">
          {primary ? (lang === "es" ? primary.shortEs : primary.shortEn) : "—"}
        </span>
      </button>
    );
  };

  return (
    <div className="space-y-5 pb-8">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{t("tabControls")}</h1>
          <p className="text-xs font-mono text-muted-foreground mt-0.5">
            {controls.file_path || t("noPortSelected")}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={onReload}>
            <RefreshCw className="w-3.5 h-3.5" />
            {t("reloadControls")}
          </Button>
          <Button variant="destructive" size="sm" onClick={onReset}>
            <RotateCcw className="w-3.5 h-3.5" />
            {t("resetControls")}
          </Button>
        </div>
      </div>

      {/* Visual Keyboard + Mouse Map */}
      <Card>
        <CardHeader>
          <div>
            <CardTitle>{t("kmLayoutTitle")}</CardTitle>
            <CardDescription>{hoverText || t("kmHoverHint")}</CardDescription>
          </div>
          <div className="flex items-center gap-3 flex-wrap text-xs text-muted-foreground">
            {(["move", "combat", "veh", "dpad", "sys"] as const).map((c) => (
              <span key={c} className="inline-flex items-center gap-1.5">
                <i className={cn("w-2.5 h-2.5 rounded-full inline-block", CAT_DOTS[c])} />
                {t(
                  c === "move"
                    ? "kmCatMove"
                    : c === "combat"
                    ? "kmCatCombat"
                    : c === "veh"
                    ? "kmCatVehicle"
                    : c === "dpad"
                    ? "kmCatDpad"
                    : "kmCatSys"
                )}
              </span>
            ))}
          </div>
        </CardHeader>

        <div className="grid grid-cols-1 lg:grid-cols-[1fr_200px] gap-4 items-stretch">
          {/* QWERTY Board */}
          <div className="space-y-1.5 overflow-x-auto pb-1">
            {KB_ROWS.map((row, rIdx) => (
              <div key={rIdx} className="flex gap-1.5 min-w-[600px]">
                {row.map((k) => {
                  const bound = tokenMap.get(k.tok);
                  const primary = bound?.[0];
                  return (
                    <button
                      key={k.tok}
                      type="button"
                      style={{ flex: k.w || 1 }}
                      onClick={() => handleVisualKeyClick(k.tok)}
                      onMouseEnter={() =>
                        setHoverText(
                          bound?.length
                            ? `${k.tok}: ${bound.map((b) => (lang === "es" ? b.es : b.en)).join(" · ")}`
                            : `${k.tok}: —`
                        )
                      }
                      onMouseLeave={() => setHoverText("")}
                      className={cn(
                        "h-12 rounded-lg border px-1.5 flex flex-col items-center justify-center transition-all cursor-pointer hover:brightness-110 overflow-hidden",
                        primary
                          ? CAT_COLORS[primary.cat]
                          : "border-border bg-secondary/40 text-muted-foreground hover:border-primary/40"
                      )}
                    >
                      <span className="text-[11px] font-bold font-mono leading-none">{k.label}</span>
                      {primary && (
                        <span className="text-[9px] truncate max-w-full mt-1 opacity-90">
                          {lang === "es" ? primary.shortEs : primary.shortEn}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>

          {/* 5-Button Gaming Mouse Rig */}
          <div className="rounded-xl border border-border bg-background/60 p-3 flex flex-col justify-between gap-2">
            <div className="flex items-center justify-center gap-1.5 text-xs font-semibold text-muted-foreground">
              <Mouse className="w-3.5 h-3.5 text-primary" /> Mouse
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {renderMouseBtn("Mouse1", "LMB")}
              {renderMouseBtn("Mouse2", "RMB")}
            </div>
            {renderMouseBtn("Mouse3", "WHEEL")}
            <div className="grid grid-cols-2 gap-1.5">
              {renderMouseBtn("Mouse4", "M4")}
              {renderMouseBtn("Mouse5", "M5")}
            </div>
          </div>
        </div>

        {/* Built-in Hotkeys strip */}
        <div className="flex items-center gap-2 flex-wrap pt-2 border-t border-border text-[11px] text-muted-foreground">
          {[
            ["F5", "hkF5"],
            ["F6", "hkF6"],
            ["F7", "hkF7"],
            ["F8", "hkF8"],
            ["F9", "hkF9"],
            ["F10 / F1", "hkF10"],
            ["[ / ]", "hkSens"],
            ["Alt+Enter", "hkFs"],
          ].map(([hk, labelKey]) => (
            <span
              key={hk}
              className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-secondary/70 border border-border"
            >
              <strong className="font-mono text-foreground">{hk}</strong>
              {t(labelKey)}
            </span>
          ))}
        </div>
      </Card>

      {/* Mouse & Driving Behavior */}
      <Card>
        <CardHeader>
          <div>
            <CardTitle>{t("kmMouseTitle")}</CardTitle>
            <CardDescription>{t("kmMouseSubtitle")}</CardDescription>
          </div>
        </CardHeader>

        {isBindings ? (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <label className="space-y-1.5">
                <span className="text-xs font-medium text-muted-foreground">
                  {lang === "es" ? "Sensibilidad Mouse (cámara)" : "Mouse Sensitivity"}
                </span>
                <Input
                  defaultValue={vals.Sensitivity || ""}
                  key={`sens-${vals.Sensitivity}`}
                  onBlur={(e) => onSaveUpdate({ Sensitivity: e.target.value.trim() })}
                />
              </label>
              {isVodka && (
                <>
                  <label className="space-y-1.5">
                    <span className="text-xs font-medium text-muted-foreground">
                      {lang === "es" ? "Sensibilidad apuntado 1:1" : "1:1 Aim Sensitivity"}
                    </span>
                    <Input
                      defaultValue={vals.AimSensitivity || ""}
                      key={`aim-${vals.AimSensitivity}`}
                      onBlur={(e) => onSaveUpdate({ AimSensitivity: e.target.value.trim() })}
                    />
                  </label>
                  <label className="space-y-1.5">
                    <span className="text-xs font-medium text-muted-foreground">
                      {lang === "es" ? "Iconos en pantalla" : "On-screen Prompts"}
                    </span>
                    <Select
                      value={vals.Prompts || "auto"}
                      onChange={(e) => onSaveUpdate({ Prompts: e.target.value })}
                    >
                      <option value="auto">Auto</option>
                      <option value="keys">PC Keyboard Keys</option>
                      <option value="playstation">PlayStation</option>
                      <option value="xbox">Xbox</option>
                    </Select>
                  </label>
                  <label className="space-y-1.5">
                    <span className="text-xs font-medium text-muted-foreground">
                      {lang === "es" ? "Auto-centrado cámara vehículo" : "Vehicle Camera Auto-Center"}
                    </span>
                    <Select
                      value={vals.VehicleAutoCenter || "auto"}
                      onChange={(e) => onSaveUpdate({ VehicleAutoCenter: e.target.value })}
                    >
                      <option value="auto">Auto (1.5s)</option>
                      <option value="off">Off</option>
                      <option value="on">On</option>
                    </Select>
                  </label>
                  <label className="space-y-1.5">
                    <span className="text-xs font-medium text-muted-foreground">
                      {lang === "es" ? "Modo de Sprint" : "Sprint Mode"}
                    </span>
                    <Select
                      value={vals.SprintMode || "tap"}
                      onChange={(e) => onSaveUpdate({ SprintMode: e.target.value })}
                    >
                      <option value="tap">Tap A (Auto-tap)</option>
                      <option value="hold">Hold</option>
                    </Select>
                  </label>
                </>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-2 border-t border-border">
              {[
                ["NativeAim", "Apuntado nativo 1:1", "Native 1:1 Mouse Aim"],
                ["InvertY", "Invertir eje Y", "Invert Y Axis"],
                ["MenuMouse", "Clic del mouse en menús", "Mouse Clicks in Menus"],
                ...(isVodka
                  ? [
                      ["KeyboardDriving", "Conducción con teclado (WASD)", "Keyboard Driving (WASD)"],
                      ["NativeActions", "Acciones nativas RAGE (H/G/X)", "Native RAGE Actions (H/G/X)"],
                      ["WheelWeaponSwitch", "Cambiar arma con rueda", "Scroll-Wheel Weapon Switch"],
                    ]
                  : []),
              ].map(([k, es, en]) => (
                <div key={k} className="flex items-center gap-2.5">
                  <Switch
                    checked={vals[k] === "1" || vals[k]?.toLowerCase() === "on"}
                    onCheckedChange={(v) => onSaveUpdate({ [k]: v ? "1" : "0" })}
                  />
                  <span className="text-xs font-medium">{lang === "es" ? es : en}</span>
                </div>
              ))}
            </div>
          </>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <label className="space-y-1.5">
              <span className="text-xs font-medium text-muted-foreground">
                {lang === "es" ? "Perfil de controles" : "Controls Profile"}
              </span>
              <Select
                value={vals.profile || "classic"}
                onChange={(e) => onSaveUpdate({ profile: e.target.value })}
              >
                <option value="classic">Classic PC</option>
                <option value="modern">Modern</option>
                <option value="custom">Custom</option>
              </Select>
            </label>
            <label className="space-y-1.5">
              <span className="text-xs font-medium text-muted-foreground">
                {lang === "es" ? "Sensibilidad Mouse" : "Mouse Sensitivity"}
              </span>
              <Input
                defaultValue={vals.sensitivity || ""}
                key={`csens-${vals.sensitivity}`}
                onBlur={(e) => onSaveUpdate({ sensitivity: e.target.value.trim() })}
              />
            </label>
            <label className="space-y-1.5">
              <span className="text-xs font-medium text-muted-foreground">
                {lang === "es" ? "Sensibilidad ADS" : "ADS Sensitivity"}
              </span>
              <Input
                defaultValue={vals.ads_sensitivity || ""}
                key={`cads-${vals.ads_sensitivity}`}
                onBlur={(e) => onSaveUpdate({ ads_sensitivity: e.target.value.trim() })}
              />
            </label>
          </div>
        )}
      </Card>

      {/* Searchable Rebind List */}
      <Card>
        <div className="flex items-center gap-3 flex-wrap">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t("searchKmPlaceholder")}
              className="pl-9"
            />
          </div>
          <div className="flex items-center gap-1.5 flex-wrap">
            {[
              ["all", "catAll"],
              ["move", "kmCatMove"],
              ["combat", "kmCatCombat"],
              ["veh", "kmCatVehicle"],
              ["dpad", "kmCatDpad"],
              ["sys", "kmCatSys"],
            ].map(([id, i18nKey]) => (
              <button
                key={id}
                type="button"
                onClick={() => setCat(id)}
                className={cn(
                  "px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer border",
                  cat === id
                    ? "bg-primary text-primary-foreground border-primary"
                    : "bg-secondary/60 text-muted-foreground border-border hover:text-foreground"
                )}
              >
                {t(i18nKey)}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
          {filtered.map((item) => {
            const [s0, s1] = parseBindSlots(vals[item.key]);
            return (
              <div
                key={item.key}
                className="flex items-center justify-between gap-3 rounded-lg border border-border bg-background/50 px-3 py-2.5"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className={cn("w-2 h-2 rounded-full shrink-0", CAT_DOTS[item.cat])} />
                    <span className="text-sm font-medium truncate">
                      {lang === "es" ? item.es : item.en}
                    </span>
                    <Badge variant="secondary" className="font-mono text-[10px] py-0">
                      {item.pad}
                    </Badge>
                  </div>
                  <p className="text-[11px] font-mono text-muted-foreground">{item.key}</p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <Button
                    variant={s0 ? "secondary" : "outline"}
                    size="sm"
                    className="font-mono min-w-[64px]"
                    onClick={() => setCapture({ item, slotIdx: 0 })}
                  >
                    {s0 || "—"}
                  </Button>
                  <Button
                    variant={s1 ? "secondary" : "ghost"}
                    size="sm"
                    className="font-mono min-w-[54px] text-muted-foreground"
                    onClick={() => setCapture({ item, slotIdx: 1 })}
                  >
                    {s1 || "+ alt"}
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      {/* Live Key / Mouse Capture Modal */}
      <Modal
        open={!!capture}
        onClose={() => setCapture(null)}
        title={
          capture
            ? `${lang === "es" ? capture.item.es : capture.item.en} (${capture.slotIdx === 0 ? "1" : "Alt"})`
            : ""
        }
        description={t("capturePrompt")}
        maxWidth="max-w-md"
        footer={
          <>
            <Button variant="destructive" size="sm" onClick={() => commitKey("")}>
              {t("clearBind")}
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setCapture(null)}>
              {t("cancel")}
            </Button>
          </>
        }
      >
        <div
          onContextMenu={(e) => e.preventDefault()}
          onMouseDown={(e) => {
            e.preventDefault();
            const map: Record<number, string> = {
              0: "Mouse1",
              2: "Mouse2",
              1: "Mouse3",
              3: "Mouse4",
              4: "Mouse5",
            };
            if (map[e.button]) commitKey(map[e.button]);
          }}
          className="h-24 rounded-xl border-2 border-dashed border-primary/50 bg-primary/5 flex items-center justify-center gap-2 text-sm font-medium text-primary cursor-pointer"
        >
          <span className="w-2.5 h-2.5 rounded-full bg-primary animate-ping" />
          {t("captureWaiting")}
        </div>
        <div className="flex flex-wrap gap-1.5 justify-center pt-1">
          {["Mouse1", "Mouse2", "Mouse3", "Mouse4", "Mouse5"].map((m) => (
            <Button key={m} variant="outline" size="sm" className="font-mono" onClick={() => commitKey(m)}>
              {m}
            </Button>
          ))}
        </div>
      </Modal>
    </div>
  );
}
