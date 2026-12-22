import { useEffect, useState } from "react";
import { RefreshCw, FolderOpen, FileText, ExternalLink } from "lucide-react";
import { invoke } from "@/lib/ipc";
import type { PortId } from "@/lib/types";
import { PORT_NAMES, PORT_ORDER } from "@/lib/types";
import { Badge, Button, Card, CardDescription, CardHeader, CardTitle, Select } from "@/components/ui/primitives";

export function LogsPage({
  t,
  activePort,
}: {
  t: (k: string) => string;
  activePort: PortId;
}) {
  const [portId, setPortId] = useState<PortId>(activePort);
  const [content, setContent] = useState("");
  const [logPath, setLogPath] = useState("");
  const [exists, setExists] = useState(false);

  const loadLog = async (id: PortId) => {
    try {
      const res = await invoke<{ exists: boolean; path: string; content: string }>(
        "read_latest_log",
        { port_id: id }
      );
      setExists(res.exists);
      setLogPath(res.path);
      setContent(res.content || "");
    } catch {
      setExists(false);
      setContent("");
    }
  };

  useEffect(() => {
    loadLog(portId);
  }, [portId]);

  return (
    <div className="space-y-4 pb-8">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{t("logsTitle")}</h1>
          <p className="text-xs text-muted-foreground mt-0.5">{t("logsSubtitle")}</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-40">
            <Select value={portId} onChange={(e) => setPortId(e.target.value as PortId)}>
              {PORT_ORDER.map((id) => (
                <option key={id} value={id}>
                  {PORT_NAMES[id]}
                </option>
              ))}
            </Select>
          </div>
          <Button variant="outline" size="sm" onClick={() => loadLog(portId)}>
            <RefreshCw className="w-3.5 h-3.5" />
            {t("refreshLog")}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            disabled={!exists}
            onClick={() => invoke("open_log_file", { port_id: portId }).catch(() => {})}
          >
            <FileText className="w-3.5 h-3.5" />
            Notepad
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => invoke("open_folder", { kind: "logs", port_id: portId }).catch(() => {})}
          >
            <FolderOpen className="w-3.5 h-3.5" />
            {t("openLogsFolder")}
          </Button>
        </div>
      </div>

      <Card className="p-4">
        <p className="text-[11px] font-mono text-muted-foreground truncate">{logPath || "—"}</p>
        {exists ? (
          <pre className="mt-1 max-h-[60vh] overflow-auto rounded-lg bg-background border border-border p-3.5 text-[11px] font-mono leading-relaxed whitespace-pre-wrap break-all text-foreground/90">
            {content}
          </pre>
        ) : (
          <p className="text-sm text-muted-foreground py-10 text-center">{t("noLogYet")}</p>
        )}
      </Card>
    </div>
  );
}

export function AboutPage({
  version,
  repo,
  t,
}: {
  version: string;
  repo: string;
  t: (k: string) => string;
}) {
  return (
    <div className="space-y-5 pb-8 max-w-2xl mx-auto">
      <Card className="items-center text-center py-8">
        <img
          src="/assets/icon.png"
          alt="Vice Ports"
          className="w-20 h-20 rounded-2xl border border-border shadow-lg object-cover"
        />
        <div className="space-y-1">
          <div className="flex items-center justify-center gap-2">
            <h1 className="text-2xl font-bold">Vice Ports</h1>
            <Badge variant="default" className="font-mono">
              v{version}
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground max-w-md">{t("aboutDesc")}</p>
        </div>
        <div className="flex flex-wrap justify-center gap-2 pt-2">
          <Badge variant="secondary">Rust + wry / WebView2</Badge>
          <Badge variant="secondary">React 19 + TypeScript</Badge>
          <Badge variant="secondary">Tailwind CSS v4 (OKLCH)</Badge>
          <Badge variant="secondary">Single-File Portable EXE</Badge>
        </div>
        <div className="flex items-center gap-2 pt-3">
          <Button
            onClick={() => invoke("open_url", { url: `https://github.com/${repo}` }).catch(() => {})}
          >
            <ExternalLink className="w-4 h-4" />
            GitHub ({repo})
          </Button>
          <Button
            variant="outline"
            onClick={() => invoke("open_url", { url: "https://lapiprogramas.jokerlan.xyz/" }).catch(() => {})}
          >
            Lapi Programas
          </Button>
        </div>
      </Card>
    </div>
  );
}
