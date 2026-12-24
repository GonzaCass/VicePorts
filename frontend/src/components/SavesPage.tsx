import { useState } from "react";
import { Archive, Download, Upload, FolderOpen, ArrowRightLeft, RotateCcw, Trash2 } from "lucide-react";
import type { BackupEntry, PortId, SaveSummary } from "@/lib/types";
import { PORT_NAMES, PORT_ORDER, usesNativeLauncher } from "@/lib/types";
import { Badge, Button, Card, CardDescription, CardHeader, CardTitle, Input, Select, Switch } from "@/components/ui/primitives";
import { cn, formatBytes } from "@/lib/utils";

interface SavesPageProps {
  t: (k: string) => string;
  selectedPort: PortId;
  onSelectPort: (id: PortId) => void;
  savesByPort: Record<PortId, SaveSummary>;
  backups: BackupEntry[];
  busy: boolean;
  onCreateBackup: (portId: PortId, label: string, incStorage: boolean, incIni: boolean) => void;
  onExportSaves: (portId: PortId, incStorage: boolean, incIni: boolean) => void;
  onImportSaves: (portId: PortId, incStorage: boolean, incIni: boolean) => void;
  onTransferSaves: (fromId: PortId, toId: PortId, incStorage: boolean) => void;
  onRestoreBackup: (backup: BackupEntry, targetPort: PortId, incStorage: boolean, incIni: boolean) => void;
  onDeleteBackup: (backup: BackupEntry) => void;
  onOpenBackupsFolder: () => void;
}

const SAVE_PORTS = PORT_ORDER.filter((id) => !usesNativeLauncher(id));

export function SavesPage({
  t,
  selectedPort,
  onSelectPort,
  savesByPort,
  backups,
  busy,
  onCreateBackup,
  onExportSaves,
  onImportSaves,
  onTransferSaves,
  onRestoreBackup,
  onDeleteBackup,
  onOpenBackupsFolder,
}: SavesPageProps) {
  const [label, setLabel] = useState("");
  const [incStorage, setIncStorage] = useState(true);
  const [incIni, setIncIni] = useState(true);
  const [transferTo, setTransferTo] = useState<PortId>(
    selectedPort === "vodka" ? "gimzzy" : "vodka"
  );
  const [filterPort, setFilterPort] = useState<string>("all");

  const effectiveTarget: PortId =
    transferTo === selectedPort
      ? SAVE_PORTS.find((x) => x !== selectedPort) || "gimzzy"
      : transferTo;

  const selInfo = savesByPort[selectedPort];
  const filteredBackups = backups.filter((b) => filterPort === "all" || b.port_id === filterPort);

  return (
    <div className="space-y-5 pb-8">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{t("tabSaves")}</h1>
          <p className="text-xs font-mono text-muted-foreground mt-0.5">
            {PORT_NAMES[selectedPort]} — {selInfo?.saves_dir || "—"}
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={onOpenBackupsFolder}>
          <FolderOpen className="w-3.5 h-3.5" />
          {t("openBackupsFolder")}
        </Button>
      </div>

      {/* Per-Port Save Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        {SAVE_PORTS.map((id) => {
          const info = savesByPort[id];
          const active = selectedPort === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelectPort(id)}
              className={cn(
                "flex flex-col gap-2 rounded-xl border p-3.5 text-left transition-all cursor-pointer bg-card hover:border-primary/50",
                active ? "border-primary ring-2 ring-primary/20 bg-primary/[0.05]" : "border-border"
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <strong className="text-sm">{id === "cnf" ? "CNF" : PORT_NAMES[id]}</strong>
                <Badge variant={info?.exists ? "success" : "secondary"}>
                  {info?.exists ? `${info.file_count} ${t("filesLabel")}` : t("noSavesFound")}
                </Badge>
              </div>
              <div className="text-[11px] text-muted-foreground flex justify-between">
                <span>{formatBytes(info?.total_bytes || 0)}</span>
                <span className="truncate ml-2">{info?.last_modified?.split(" ")[0] || "—"}</span>
              </div>
              <div className="flex flex-wrap gap-1">
                {(info?.containers || []).slice(0, 4).map((c) => (
                  <span
                    key={c}
                    className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-secondary text-secondary-foreground"
                  >
                    {c}
                  </span>
                ))}
              </div>
            </button>
          );
        })}
      </div>

      {/* Actions Card */}
      <Card>
        <CardHeader>
          <div>
            <CardTitle>{t("saveActionsTitle")}</CardTitle>
            <CardDescription>{PORT_NAMES[selectedPort]}</CardDescription>
          </div>
        </CardHeader>

        <div className="flex items-center gap-3 flex-wrap">
          <Input
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder={t("backupLabelPlaceholder")}
            className="flex-1 min-w-[220px]"
          />
          <div className="flex items-center gap-2">
            <Switch checked={incStorage} onCheckedChange={setIncStorage} />
            <span className="text-xs font-medium">{t("includeStorage")}</span>
          </div>
          <div className="flex items-center gap-2">
            <Switch checked={incIni} onCheckedChange={setIncIni} />
            <span className="text-xs font-medium">{t("includeIni")}</span>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap pt-1">
          <Button
            disabled={busy}
            onClick={() => {
              onCreateBackup(selectedPort, label.trim() || "Manual backup", incStorage, incIni);
              setLabel("");
            }}
          >
            <Archive className="w-4 h-4" />
            {t("createBackup")}
          </Button>
          <Button
            variant="secondary"
            disabled={busy}
            onClick={() => onExportSaves(selectedPort, incStorage, incIni)}
          >
            <Download className="w-4 h-4" />
            {t("exportSaves")}
          </Button>
          <Button
            variant="secondary"
            disabled={busy}
            onClick={() => onImportSaves(selectedPort, incStorage, incIni)}
          >
            <Upload className="w-4 h-4" />
            {t("importSaves")}
          </Button>

          <div className="flex items-center gap-2 ml-auto flex-wrap">
            <span className="text-xs text-muted-foreground">{t("transferTo")}</span>
            <div className="w-36">
              <Select
                value={effectiveTarget}
                onChange={(e) => setTransferTo(e.target.value as PortId)}
              >
                {SAVE_PORTS.filter((x) => x !== selectedPort).map((id) => (
                  <option key={id} value={id}>
                    {PORT_NAMES[id]}
                  </option>
                ))}
              </Select>
            </div>
            <Button
              variant="outline"
              size="sm"
              disabled={busy}
              onClick={() => onTransferSaves(selectedPort, effectiveTarget, incStorage)}
            >
              <ArrowRightLeft className="w-3.5 h-3.5" />
              {t("transferNow")}
            </Button>
          </div>
        </div>
      </Card>

      {/* Backup History */}
      <Card>
        <CardHeader>
          <div>
            <CardTitle>{t("backupHistoryTitle")}</CardTitle>
            <CardDescription>{t("backupHistorySubtitle")}</CardDescription>
          </div>
          <div className="w-44">
            <Select value={filterPort} onChange={(e) => setFilterPort(e.target.value)}>
              <option value="all">{t("allPorts")}</option>
              {SAVE_PORTS.map((id) => (
                <option key={id} value={id}>
                  {PORT_NAMES[id]}
                </option>
              ))}
            </Select>
          </div>
        </CardHeader>

        {filteredBackups.length === 0 ? (
          <p className="text-sm text-muted-foreground py-4 text-center">{t("noBackupsYet")}</p>
        ) : (
          <div className="space-y-2">
            {filteredBackups.map((b) => (
              <div
                key={b.path}
                className="flex items-center justify-between gap-3 flex-wrap rounded-lg border border-border bg-background/60 px-3.5 py-2.5"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <Badge variant="default">{b.port_name}</Badge>
                    <Badge variant={b.is_auto ? "success" : "warning"}>
                      {b.is_auto ? t("autoBadge") : t("manualBadge")}
                    </Badge>
                    <span className="text-sm font-medium truncate">{b.label || b.filename}</span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-0.5 font-mono">
                    {b.created_at} · {b.file_count} {t("filesLabel")} · {formatBytes(b.zip_bytes)} ZIP
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={busy}
                    onClick={() => onRestoreBackup(b, selectedPort, incStorage, incIni)}
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    {t("restore")} → {PORT_NAMES[selectedPort]}
                  </Button>
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={() => onDeleteBackup(b)}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
