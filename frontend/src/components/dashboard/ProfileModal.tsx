import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  User,
  CreditCard,
  Calendar,
  Sparkles,
  Flame,
  CheckCircle2,
  AlertTriangle,
  Copy,
  Check,
  RefreshCw,
  X,
  Shield,
} from "lucide-react";
import { fetchSubscription, DashboardResponse } from "@/lib/api";
import { ShinyButton } from "@/components/ui21/ShinyButton";
import { GlowCard } from "@/components/ui21/GlowCard";

interface ProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  subscriptionId: string;
  dashboard?: DashboardResponse;
  onResetSubscription: () => void;
}

export function ProfileModal({
  isOpen,
  onClose,
  subscriptionId,
  dashboard,
  onResetSubscription,
}: ProfileModalProps) {
  const [copied, setCopied] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  const { data: subscription, isLoading } = useQuery({
    queryKey: ["subscription", subscriptionId],
    queryFn: () => fetchSubscription(subscriptionId),
    enabled: isOpen && !!subscriptionId,
  });

  if (!isOpen) return null;

  const handleCopyId = () => {
    navigator.clipboard.writeText(subscriptionId);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Calculations for financial review
  const costPaid = Number(subscription?.cost_paid ?? 0) || 0;
  const daysAttended = Number(dashboard?.days_attended ?? 0) || 0;
  const totalDays = Number(dashboard?.total_days_in_subscription ?? 1) || 1;
  const costPerDay = totalDays > 0 ? (costPaid / totalDays).toFixed(2) : "0.00";
  const costPerAttended = daysAttended > 0 ? (costPaid / daysAttended).toFixed(2) : "N/A";

  // Calculate days remaining
  let daysRemaining = 0;
  if (subscription?.end_date) {
    const end = new Date(subscription.end_date).getTime();
    const now = new Date().getTime();
    daysRemaining = Math.max(0, Math.ceil((end - now) / (1000 * 60 * 60 * 24)));
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/80 backdrop-blur-md transition-opacity animate-in fade-in"
        onClick={onClose}
      />

      {/* Modal Container */}
      <div className="relative z-10 w-full max-w-xl overflow-hidden rounded-3xl border border-border/80 glass-surface p-6 shadow-2xl backdrop-blur-2xl md:p-8 animate-in zoom-in-95 duration-200">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute right-5 top-5 flex h-9 w-9 items-center justify-center rounded-full glass-card text-muted-foreground transition hover:text-foreground cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
          aria-label="Close Profile Modal"
        >
          <X size={18} />
        </button>

        {/* Profile Header */}
        <div className="flex items-center gap-4">
          <div className="relative flex h-14 w-14 items-center justify-center rounded-2xl energy-gradient text-primary-foreground shadow-lg shadow-primary/20 border border-primary/40">
            <User size={28} className="text-primary-foreground" />
            <span className="absolute -bottom-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-accent ring-2 ring-background">
              <span className="h-1.5 w-1.5 rounded-full bg-background" />
            </span>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-bold tracking-tight text-foreground font-display">
                @{subscriptionId}
              </h2>
              <span className="rounded-full bg-accent/15 border border-accent/30 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-accent font-data">
                {subscription?.plan_duration || "Active Member"}
              </span>
            </div>
            <p className="text-xs text-muted-foreground mt-0.5 font-sans">
              Athlete Profile & Behavioral Accountability Mirror
            </p>
          </div>
        </div>

        {/* Content Body */}
        {isLoading ? (
          <div className="py-12 text-center text-sm text-muted-foreground animate-pulse font-data">
            Loading profile & subscription intelligence...
          </div>
        ) : (
          <div className="mt-6 space-y-5">
            {/* Quick Metrics Grid */}
            <div className="grid grid-cols-3 gap-3">
              <div className="rounded-2xl border border-border/70 glass-card p-3.5 text-center transition-all duration-200 hover:translate-y-[-2px]">
                <div className="flex items-center justify-center gap-1 text-[11px] uppercase tracking-wider text-muted-foreground font-sans">
                  <Flame size={13} className="text-energy" /> Streak
                </div>
                <p className="mt-1 text-2xl font-bold text-foreground font-data">
                  {dashboard?.current_streak ?? 0}{" "}
                  <span className="text-xs font-normal text-muted-foreground">days</span>
                </p>
              </div>

              <div className="rounded-2xl border border-border/70 glass-card p-3.5 text-center transition-all duration-200 hover:translate-y-[-2px]">
                <div className="flex items-center justify-center gap-1 text-[11px] uppercase tracking-wider text-muted-foreground font-sans">
                  <CheckCircle2 size={13} className="text-accent" /> Attendance
                </div>
                <p className="mt-1 text-2xl font-bold text-accent font-data">
                  {dashboard?.attendance_rate_pct ?? 0}%
                </p>
              </div>

              <div className="rounded-2xl border border-border/70 glass-card p-3.5 text-center transition-all duration-200 hover:translate-y-[-2px]">
                <div className="flex items-center justify-center gap-1 text-[11px] uppercase tracking-wider text-muted-foreground font-sans">
                  <Calendar size={13} className="text-primary" /> Remaining
                </div>
                <p className="mt-1 text-2xl font-bold text-foreground font-data">
                  {daysRemaining}{" "}
                  <span className="text-xs font-normal text-muted-foreground">days</span>
                </p>
              </div>
            </div>

            {/* Subscription & Financial Breakdown */}
            <div className="rounded-2xl border border-border/70 glass-card p-4 space-y-3">
              <div className="flex items-center justify-between border-b border-border/40 pb-2.5">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-foreground font-display">
                  <CreditCard size={14} className="text-primary" /> Membership & Financials
                </div>
                <span className="text-xs font-bold text-primary font-data">
                  ${costPaid.toFixed(2)} Total Paid
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <span className="text-muted-foreground">Plan Duration:</span>
                  <p className="font-semibold text-foreground mt-0.5 font-data">
                    {subscription?.plan_duration}
                  </p>
                </div>
                <div>
                  <span className="text-muted-foreground">Target Daily Cost:</span>
                  <p className="font-semibold text-foreground mt-0.5 font-data">
                    ${costPerDay} / day
                  </p>
                </div>
                <div>
                  <span className="text-muted-foreground">Start Date:</span>
                  <p className="font-semibold text-foreground mt-0.5 font-data">
                    {subscription?.start_date}
                  </p>
                </div>
                <div>
                  <span className="text-muted-foreground">End Date:</span>
                  <p className="font-semibold text-foreground mt-0.5 font-data">
                    {subscription?.end_date}
                  </p>
                </div>
                <div>
                  <span className="text-muted-foreground">Effective Cost / Session:</span>
                  <p className="font-semibold text-accent mt-0.5 font-data">
                    {costPerAttended === "N/A" ? "No sessions yet" : `$${costPerAttended}`}
                  </p>
                </div>
                <div>
                  <span className="text-muted-foreground">Sessions Completed:</span>
                  <p className="font-semibold text-foreground mt-0.5 font-data">
                    {daysAttended} / {totalDays}
                  </p>
                </div>
              </div>
            </div>

            {/* Recovery Mode Status */}
            {dashboard?.recovery_mode_active ? (
              <div className="flex items-center gap-3 rounded-2xl border border-accent/30 bg-accent/10 p-3.5 text-xs text-accent animate-pulse-glow">
                <Shield size={18} className="shrink-0 text-accent" />
                <div>
                  <p className="font-semibold">Recovery Mode is currently Active</p>
                  <p className="text-[11px] text-accent/80">
                    Your ROI metric is frozen to prioritize healing and prevent burnout.
                  </p>
                </div>
              </div>
            ) : null}

            {/* Subscription ID & Account Key */}
            <div className="flex items-center justify-between rounded-xl border border-border/50 glass-card px-3.5 py-2.5">
              <div className="truncate mr-2">
                <p className="text-[10px] uppercase tracking-wider text-muted-foreground">
                  Account Sync Key
                </p>
                <p className="text-xs font-data text-foreground truncate max-w-[280px]">
                  {subscriptionId}
                </p>
              </div>
              <button
                onClick={handleCopyId}
                className="flex shrink-0 items-center gap-1.5 rounded-lg border border-border glass-card px-2.5 py-1 text-xs text-foreground transition hover:border-primary/40 cursor-pointer"
              >
                {copied ? <Check size={12} className="text-accent" /> : <Copy size={12} />}
                {copied ? "Copied!" : "Copy"}
              </button>
            </div>

            {/* Danger Zone / Reset Action */}
            <div className="pt-2 border-t border-border/50 flex items-center justify-between">
              {confirmReset ? (
                <div className="flex w-full items-center justify-between gap-3 bg-destructive/10 border border-destructive/30 p-3 rounded-xl animate-fade-in-up">
                  <div className="text-xs text-destructive flex items-center gap-1.5">
                    <AlertTriangle size={15} /> Confirm reset this subscription?
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setConfirmReset(false)}
                      className="px-3 py-1 text-xs rounded-lg border border-border glass-card hover:bg-secondary/80 cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={() => {
                        onResetSubscription();
                        onClose();
                      }}
                      className="px-3 py-1 text-xs rounded-lg bg-destructive text-destructive-foreground font-semibold hover:opacity-90 cursor-pointer"
                    >
                      Yes, Reset
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <p className="text-xs text-muted-foreground">
                    Need to modify or restart your commitment?
                  </p>
                  <button
                    onClick={() => setConfirmReset(true)}
                    className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-destructive transition cursor-pointer"
                  >
                    <RefreshCw size={12} /> Switch / Reset Plan
                  </button>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
