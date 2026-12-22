import {
  Home,
  SlidersHorizontal,
  Keyboard,
  HardDrive,
  Terminal,
  Settings,
  Info,
} from "lucide-react";
import type { PageId } from "@/lib/types";
import { cn } from "@/lib/utils";

interface SidebarProps {
  currentPage: PageId;
  onPageChange: (page: PageId) => void;
  t: (k: string) => string;
  f10Count: number;
  backupsCount: number;
  updatesCount: number;
}

export function Sidebar({
  currentPage,
  onPageChange,
  t,
  f10Count,
  backupsCount,
  updatesCount,
}: SidebarProps) {
  const topItems: { id: PageId; icon: typeof Home; label: string; badge?: number; accent?: boolean }[] = [
    { id: "play", icon: Home, label: t("tabPlay") },
    { id: "f10", icon: SlidersHorizontal, label: t("tabF10"), badge: f10Count > 0 ? f10Count : undefined },
    { id: "controls", icon: Keyboard, label: t("tabControls") },
    { id: "saves", icon: HardDrive, label: t("tabSaves"), badge: backupsCount > 0 ? backupsCount : undefined },
    { id: "logs", icon: Terminal, label: t("tabLogs") },
    {
      id: "updates",
      icon: Settings,
      label: t("tabUpdates"),
      badge: updatesCount > 0 ? updatesCount : undefined,
      accent: updatesCount > 0,
    },
  ];

  const renderNavBtn = (item: (typeof topItems)[number]) => {
    const Icon = item.icon;
    const active = currentPage === item.id;
    return (
      <div key={item.id} className="relative group flex items-center justify-center">
        <button
          type="button"
          onClick={() => onPageChange(item.id)}
          aria-label={item.label}
          className={cn(
            "relative h-10 w-10 rounded-lg flex items-center justify-center transition-all cursor-pointer",
            active
              ? "bg-primary/15 text-primary shadow-xs"
              : "text-muted-foreground hover:bg-primary/10 hover:text-primary"
          )}
        >
          <Icon className="w-[19px] h-[19px]" />
          {item.badge !== undefined && (
            <span
              className={cn(
                "absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full text-[9px] font-bold flex items-center justify-center leading-none border border-card",
                item.accent
                  ? "bg-primary text-primary-foreground animate-pulse"
                  : "bg-secondary text-secondary-foreground"
              )}
            >
              {item.badge > 99 ? "99" : item.badge}
            </span>
          )}
        </button>

        {/* LapiFLAC-style hover tooltip on right */}
        <span className="pointer-events-none absolute left-12 top-1/2 -translate-y-1/2 px-2.5 py-1 rounded-md bg-popover text-popover-foreground border border-border text-xs font-medium whitespace-nowrap shadow-md opacity-0 translate-x-[-4px] group-hover:opacity-100 group-hover:translate-x-0 transition-all z-50">
          {item.label}
        </span>
      </div>
    );
  };

  return (
    <aside className="fixed left-0 top-0 h-full w-14 bg-card border-r border-border flex flex-col items-center py-3 z-40">
      {/* App Logo top */}
      <button
        type="button"
        onClick={() => onPageChange("play")}
        className="mb-5 rounded-lg p-1 hover:bg-primary/10 transition-colors cursor-pointer"
        title="Vice Ports"
      >
        <img
          src="/assets/icon.png"
          alt="Vice Ports"
          className="w-8 h-8 rounded-md object-cover shadow-xs"
        />
      </button>

      {/* Main navigation icons */}
      <div className="flex flex-col gap-2 flex-1">{topItems.map(renderNavBtn)}</div>

      {/* Bottom About icon */}
      <div className="mt-auto pt-3 border-t border-border/60 flex flex-col gap-2">
        {renderNavBtn({ id: "about", icon: Info, label: t("tabAbout") })}
      </div>
    </aside>
  );
}
