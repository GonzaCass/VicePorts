import { Minus, Maximize2, X, RefreshCw } from "lucide-react";
import { invoke } from "@/lib/ipc";
import type { Lang, PortId } from "@/lib/types";
import { PORT_NAMES } from "@/lib/types";
import { Badge } from "@/components/ui/primitives";
import { cn } from "@/lib/utils";

interface TitleBarProps {
  version: string;
  activePort: PortId;
  lang: Lang;
  onLangChange: (lang: Lang) => void;
  onCheckUpdates: () => void;
  checking: boolean;
  hasLauncherUpdate: boolean;
  onOpenUpdates: () => void;
}

export function TitleBar({
  version,
  activePort,
  lang,
  onLangChange,
  onCheckUpdates,
  checking,
  hasLauncherUpdate,
  onOpenUpdates,
}: TitleBarProps) {
  return (
    <header
      className="fixed top-0 left-14 right-0 h-10 z-40 bg-background/85 backdrop-blur-md border-b border-border/60 flex items-center justify-between px-4 select-none"
      onMouseDown={(e) => {
        if ((e.target as HTMLElement).closest("button")) return;
        if (e.buttons === 1) invoke("window_drag").catch(() => {});
      }}
      onDoubleClick={(e) => {
        if ((e.target as HTMLElement).closest("button")) return;
        invoke("window_toggle_maximize").catch(() => {});
      }}
    >
      <div className="flex items-center gap-2.5 min-w-0">
        <span className="text-xs font-semibold tracking-tight text-foreground">Vice Ports</span>
        <Badge variant="secondary" className="font-mono text-[10px] py-0">
          v{version}
        </Badge>
        <span className="text-muted-foreground/50 text-xs">·</span>
        <span className="text-xs font-medium text-primary truncate">{PORT_NAMES[activePort]}</span>
        {hasLauncherUpdate && (
          <button
            type="button"
            onClick={onOpenUpdates}
            className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-primary/15 text-primary border border-primary/30 hover:bg-primary/25 transition-colors cursor-pointer"
          >
            ↑ Update
          </button>
        )}
      </div>

      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={onCheckUpdates}
          disabled={checking}
          title={lang === "es" ? "Buscar actualizaciones" : "Check updates"}
          className="h-7 px-2 rounded-md text-xs text-muted-foreground hover:text-foreground hover:bg-muted flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
        >
          <RefreshCw className={cn("w-3.5 h-3.5", checking && "animate-spin text-primary")} />
        </button>

        <div className="flex items-center bg-secondary/70 rounded-md p-0.5 border border-border/60 mr-1">
          {(["es", "en"] as Lang[]).map((code) => (
            <button
              key={code}
              type="button"
              onClick={() => onLangChange(code)}
              className={cn(
                "px-2 py-0.5 text-[10px] font-bold uppercase rounded transition-colors cursor-pointer",
                lang === code
                  ? "bg-primary text-primary-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {code}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => invoke("window_minimize").catch(() => {})}
          aria-label="Minimize"
          className="w-8 h-7 flex items-center justify-center rounded hover:bg-muted text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
        >
          <Minus className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => invoke("window_toggle_maximize").catch(() => {})}
          aria-label="Maximize"
          className="w-8 h-7 flex items-center justify-center rounded hover:bg-muted text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
        >
          <Maximize2 className="w-3 h-3" />
        </button>
        <button
          type="button"
          onClick={() => invoke("window_close").catch(() => {})}
          aria-label="Close"
          className="w-8 h-7 flex items-center justify-center rounded hover:bg-destructive hover:text-white text-muted-foreground transition-colors cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </header>
  );
}
