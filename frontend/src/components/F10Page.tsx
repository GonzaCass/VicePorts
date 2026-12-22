import { useState } from "react";
import { Search, RotateCcw, RefreshCw } from "lucide-react";
import { F10_CATALOG } from "@/lib/catalog";
import type { Lang, PortId } from "@/lib/types";
import { Badge, Button, Card, Input, Select, Switch } from "@/components/ui/primitives";
import { cn } from "@/lib/utils";

interface F10PageProps {
  lang: Lang;
  t: (k: string) => string;
  portId: PortId;
  dataDir: string;
  ini: Record<string, string>;
  onSyncKey: (key: string, value: string) => void;
  onReload: () => void;
  onResetAll: () => void;
}

const CATEGORIES = [
  { id: "all", i18n: "catAll" },
  { id: "display", i18n: "catDisplay" },
  { id: "postfx", i18n: "catPostfx" },
  { id: "world", i18n: "catWorld" },
  { id: "rt", i18n: "catRt" },
  { id: "lighting", i18n: "catLighting" },
  { id: "water", i18n: "catWater" },
  { id: "engine", i18n: "catEngine" },
] as const;

export function F10Page({
  lang,
  t,
  portId,
  dataDir,
  ini,
  onSyncKey,
  onReload,
  onResetAll,
}: F10PageProps) {
  const [search, setSearch] = useState("");
  const [cat, setCat] = useState<string>("all");
  const [onlyMod, setOnlyMod] = useState(false);

  const q = search.trim().toLowerCase();
  const filtered = F10_CATALOG.filter((item) => {
    if (cat !== "all" && item.cat !== cat) return false;
    const cur = ini[item.key] || "default";
    if (onlyMod && cur === "default") return false;
    if (!q) return true;
    const label = (lang === "es" ? item.es : item.en).toLowerCase();
    const desc = (lang === "es" ? item.des : item.den).toLowerCase();
    return label.includes(q) || desc.includes(q) || item.key.toLowerCase().includes(q);
  });

  return (
    <div className="space-y-4 pb-8">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{t("tabF10")}</h1>
          <p className="text-xs font-mono text-muted-foreground mt-0.5">
            {dataDir ? `${t("iniSyncedTo")}: ${dataDir}\\7952987A\\settings.ini` : t("noPortSelected")}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={onReload}>
            <RefreshCw className="w-3.5 h-3.5" />
            {t("reloadIni")}
          </Button>
          <Button variant="destructive" size="sm" onClick={onResetAll}>
            <RotateCcw className="w-3.5 h-3.5" />
            {t("resetAllF10")}
          </Button>
        </div>
      </div>

      <Card className="p-4 gap-3">
        <div className="flex items-center gap-3 flex-wrap">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t("searchF10Placeholder")}
              className="pl-9"
            />
          </div>
          <div className="flex items-center gap-2">
            <Switch checked={onlyMod} onCheckedChange={setOnlyMod} />
            <span className="text-xs font-medium">{t("onlyModified")}</span>
          </div>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          {CATEGORIES.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setCat(c.id)}
              className={cn(
                "px-3 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer border",
                cat === c.id
                  ? "bg-primary text-primary-foreground border-primary"
                  : "bg-secondary/60 text-muted-foreground border-border hover:text-foreground"
              )}
            >
              {t(c.i18n)}
            </button>
          ))}
        </div>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {filtered.map((item) => {
          const curVal = ini[item.key] || "default";
          const isMod = curVal !== "default";
          const supported =
            item.ports.includes(portId) ||
            (item.ports.length === 3 && item.ports.includes("vodka") && item.ports.includes("cnf"));
          const vals = item.values.includes(curVal) ? item.values : [...item.values, curVal];

          return (
            <div
              key={item.key}
              className={cn(
                "flex items-center justify-between gap-3 rounded-xl border p-3.5 bg-card transition-colors",
                isMod ? "border-primary/60 bg-primary/[0.04]" : "border-border",
                !supported && "opacity-55"
              )}
            >
              <div className="min-w-0 flex-1 space-y-0.5">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-sm font-semibold">{lang === "es" ? item.es : item.en}</span>
                  <Badge variant={item.live ? "success" : "warning"}>
                    {item.live ? t("liveTag") : t("restartTag")}
                  </Badge>
                </div>
                <p className="text-[11px] font-mono text-muted-foreground">{item.key}</p>
                <p className="text-xs text-muted-foreground leading-snug">
                  {lang === "es" ? item.des : item.den}
                </p>
              </div>
              <div className="w-36 shrink-0">
                <Select value={curVal} onChange={(e) => onSyncKey(item.key, e.target.value)}>
                  {vals.map((v) => (
                    <option key={v} value={v}>
                      {v}
                    </option>
                  ))}
                </Select>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
