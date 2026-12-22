import { useState } from "react";
import { ShieldAlert, Download, FolderOpen, Wrench, Cpu, FileText } from "lucide-react";
import type { AdminElevationInfo, Lang, PortId, TranslatedExitError } from "@/lib/types";
import { PORT_NAMES } from "@/lib/types";
import { Badge, Button, Input, Modal } from "@/components/ui/primitives";

export function CustomPresetModal({
  open,
  onClose,
  onSave,
  t,
}: {
  open: boolean;
  onClose: () => void;
  onSave: (name: string) => void;
  t: (k: string) => string;
}) {
  const [name, setName] = useState("");
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={t("saveCustomPresetTitle")}
      description={t("saveCustomPresetDesc")}
      maxWidth="max-w-md"
      footer={
        <>
          <Button variant="ghost" size="sm" onClick={onClose}>
            {t("cancel")}
          </Button>
          <Button
            size="sm"
            disabled={!name.trim()}
            onClick={() => {
              onSave(name.trim());
              setName("");
              onClose();
            }}
          >
            {t("save")}
          </Button>
        </>
      }
    >
      <Input
        autoFocus
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="Mi preset RTX"
        onKeyDown={(e) => {
          if (e.key === "Enter" && name.trim()) {
            onSave(name.trim());
            setName("");
            onClose();
          }
        }}
      />
    </Modal>
  );
}

export function CrashModal({
  crash,
  lang,
  t,
  onClose,
  onInstallRuntimes,
  onApplyNv,
  onOpenLog,
}: {
  crash: { portId: PortId; ei: TranslatedExitError } | null;
  lang: Lang;
  t: (k: string) => string;
  onClose: () => void;
  onInstallRuntimes: (portId: PortId) => void;
  onApplyNv: (portId: PortId) => void;
  onOpenLog: (portId: PortId, path: string) => void;
}) {
  if (!crash) return null;
  const { portId, ei } = crash;
  const tips = lang === "es" ? ei.tips_es : ei.tips_en;

  return (
    <Modal
      open={!!crash}
      onClose={onClose}
      maxWidth="max-w-2xl"
      headerExtra={
        <div className="flex items-center gap-2 flex-wrap mb-1">
          <Badge variant="destructive" className="font-mono">
            {ei.symbolic || "PORT_ERROR"}
          </Badge>
          <Badge variant="secondary" className="font-mono">
            {ei.hex_code} ({ei.exit_code})
          </Badge>
        </div>
      }
      title={`${PORT_NAMES[portId]}: ${lang === "es" ? ei.title_es : ei.title_en}`}
      description={lang === "es" ? ei.detail_es : ei.detail_en}
      footer={
        <>
          {ei.suggest_streamline && (
            <Button size="sm" onClick={() => onInstallRuntimes(portId)}>
              <Wrench className="w-3.5 h-3.5" />
              {t("installRuntimesBtn")}
            </Button>
          )}
          {ei.suggest_nvprofile && (
            <Button size="sm" onClick={() => onApplyNv(portId)}>
              <Cpu className="w-3.5 h-3.5" />
              {t("applyNvProfile")}
            </Button>
          )}
          <Button variant="secondary" size="sm" onClick={() => onOpenLog(portId, ei.log_path)}>
            <FileText className="w-3.5 h-3.5" />
            {t("openFullLog")}
          </Button>
          <Button variant="ghost" size="sm" onClick={onClose}>
            {t("close")}
          </Button>
        </>
      }
    >
      {tips && tips.length > 0 && (
        <ul className="space-y-1.5 text-sm list-disc pl-5 text-foreground/90">
          {tips.map((tip, i) => (
            <li key={i}>{tip}</li>
          ))}
        </ul>
      )}
      {ei.log_tail && ei.log_tail.trim() && (
        <div className="space-y-1.5 pt-2">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            {t("logExcerptLabel")}
          </span>
          <pre className="max-h-52 overflow-auto rounded-lg border border-border bg-background p-3 text-[11px] font-mono leading-relaxed whitespace-pre-wrap break-all">
            {ei.log_tail}
          </pre>
        </div>
      )}
    </Modal>
  );
}

export function AdminUpdateModal({
  info,
  note,
  busy,
  t,
  onClose,
  onRelaunchAdmin,
  onManualDownload,
  onOpenDir,
}: {
  info: AdminElevationInfo | null;
  note: string;
  busy: boolean;
  t: (k: string) => string;
  onClose: () => void;
  onRelaunchAdmin: () => void;
  onManualDownload: () => void;
  onOpenDir: () => void;
}) {
  if (!info) return null;
  return (
    <Modal
      open={!!info}
      onClose={onClose}
      maxWidth="max-w-xl"
      headerExtra={
        <div className="flex items-center gap-2 flex-wrap mb-1">
          <Badge variant="destructive" className="gap-1">
            <ShieldAlert className="w-3 h-3" />
            {t("adminReqBadge")}
          </Badge>
          <Badge variant="secondary" className="font-mono max-w-[340px] truncate">
            {info.target_dir}
          </Badge>
        </div>
      }
      title={t("adminUpdateTitle")}
      description={info.already_elevated ? t("adminAlreadyElevatedDesc") : t("adminUpdateDesc")}
      footer={
        <>
          {!info.already_elevated && (
            <Button size="sm" onClick={onRelaunchAdmin} disabled={busy}>
              <ShieldAlert className="w-3.5 h-3.5" />
              {t("relaunchAsAdminBtn")}
            </Button>
          )}
          <Button variant="secondary" size="sm" onClick={onManualDownload} disabled={busy}>
            <Download className="w-3.5 h-3.5" />
            {t("downloadManualReplaceBtn")}
          </Button>
          <Button variant="ghost" size="sm" onClick={onOpenDir}>
            <FolderOpen className="w-3.5 h-3.5" />
            {t("openFolder")}
          </Button>
          <Button variant="ghost" size="sm" onClick={onClose}>
            {t("close")}
          </Button>
        </>
      }
    >
      {note && (
        <div className="rounded-lg border border-amber-500/35 bg-amber-500/10 p-3 text-xs text-foreground">
          {note}
        </div>
      )}
    </Modal>
  );
}
