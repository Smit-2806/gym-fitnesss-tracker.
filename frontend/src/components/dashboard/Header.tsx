import { Activity, User } from "lucide-react";
import { PulseBadge } from "@/components/ui21/PulseBadge";

interface HeaderProps {
  onOpenProfile?: () => void;
  hasSubscription?: boolean;
}

export function Header({ onOpenProfile, hasSubscription }: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-border/60 glass-surface">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 md:px-8">
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm shadow-primary/30">
            <Activity size={18} strokeWidth={2.5} />
          </span>
          <div className="leading-tight">
            <p className="text-lg font-bold tracking-tight font-display animate-neon-pulse">Behavioral Mirror</p>
            <p className="text-[10px] uppercase tracking-[0.25em] text-muted-foreground font-data">
              Gym Behavior Tracker
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden sm:block">
            <PulseBadge>Tracking Window Active (06:00 – 08:00 AM)</PulseBadge>
          </div>

          {hasSubscription && onOpenProfile && (
            <button
              onClick={onOpenProfile}
              className="flex items-center gap-2 rounded-xl border border-border/80 glass-card px-3 py-1.5 text-xs font-medium text-foreground transition-all duration-200 hover:border-primary/50 hover:translate-y-[-1px] hover:shadow-glow cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-offset-2 focus-visible:ring-offset-background"
              aria-label="Open Athlete Profile & Subscription Details"
            >
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-primary/20 text-primary">
                <User size={13} />
              </span>
              <span className="hidden md:inline">My Profile & Plan</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}

