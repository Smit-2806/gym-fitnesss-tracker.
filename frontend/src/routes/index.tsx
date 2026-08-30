import { createFileRoute } from "@tanstack/react-router";
import { CheckInHero } from "@/components/dashboard/CheckInHero";
import { FrictionDonut } from "@/components/dashboard/FrictionDonut";
import { Header } from "@/components/dashboard/Header";
import { HistoryTimeline } from "@/components/dashboard/HistoryTimeline";
import { RoiGauge } from "@/components/dashboard/RoiGauge";
import { ProfileModal } from "@/components/dashboard/ProfileModal";
import { AiCoachChat } from "@/components/dashboard/AiCoachChat";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { fetchDashboard, createSubscription, checkAthleteIdAvailability } from "@/lib/api";
import { useState, useEffect } from "react";
import { GlowCard } from "@/components/ui21/GlowCard";
import { ShinyButton } from "@/components/ui21/ShinyButton";
import { Calendar, CreditCard, Activity, Sparkles, User } from "lucide-react";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Behavioral Mirror — Morning Gym Accountability Dashboard" },
      {
        name: "description",
        content:
          "Log morning gym sessions, name the friction that stops you, and watch your subscription ROI in one cinematic dashboard.",
      },
    ],
  }),
  component: Index,
});

function Index() {
  const queryClient = useQueryClient();
  const [subscriptionId, setSubscriptionId] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  useEffect(() => {
    setMounted(true);
    const savedId = localStorage.getItem("gym_subscription_id");
    if (savedId) {
      setSubscriptionId(savedId);
    }
  }, []);

  const { data: dashboard, isLoading, error } = useQuery({
    queryKey: ["dashboard", subscriptionId],
    queryFn: () => fetchDashboard(subscriptionId!),
    enabled: !!subscriptionId,
    retry: false,
  });

  useEffect(() => {
    if (error && error.message.includes("Subscription not found")) {
      localStorage.removeItem("gym_subscription_id");
      setSubscriptionId(null);
      queryClient.setQueryData(["dashboard", subscriptionId], null);
    }
  }, [error, queryClient, subscriptionId]);

  const handleSubscriptionCreated = (id: string) => {
    localStorage.setItem("gym_subscription_id", id.toString());
    setSubscriptionId(id);
  };

  const handleResetSubscription = () => {
    localStorage.removeItem("gym_subscription_id");
    setSubscriptionId(null);
    queryClient.clear();
  };

  if (!mounted) {
    return <div suppressHydrationWarning className="min-h-screen bg-background" />;
  }

  if (!subscriptionId || !dashboard) {
    return (
      <div className="min-h-screen bg-background flex flex-col justify-between">
        <Header hasSubscription={false} />
        <main className="mx-auto flex w-full max-w-7xl flex-1 items-center justify-center px-5 py-12 md:px-8">
          <div className="w-full max-w-md">
            {isLoading ? (
              <div className="text-center text-muted-foreground py-8 animate-pulse">
                <p className="text-sm">Connecting to Behavioral Mirror API...</p>
              </div>
            ) : (
              <OnboardingForm onCreated={handleSubscriptionCreated} />
            )}
          </div>
        </main>
      </div>
    );
  }

  const todayStr = new Date().toISOString().split("T")[0] ?? "";
  const todayLog = dashboard.timeline.find((log) => log.log_date === todayStr);

  return (
    <div className="min-h-screen bg-background">
      <Header
        hasSubscription={true}
        onOpenProfile={() => setProfileOpen(true)}
      />
      <main className="relative mx-auto max-w-7xl px-5 pb-20 pt-8 md:px-8 md:pt-12">
        {/* Ambient background blobs */}
        <div className="pointer-events-none fixed inset-0 overflow-hidden -z-10" aria-hidden="true">
          <div className="absolute top-[-20%] left-[-10%] h-[500px] w-[500px] rounded-full bg-primary/[0.04] blur-[100px] animate-aurora" />
          <div className="absolute bottom-[-10%] right-[-10%] h-[400px] w-[400px] rounded-full bg-energy/[0.03] blur-[80px] animate-aurora" style={{ animationDelay: "-6s" }} />
          <div className="absolute top-[40%] right-[20%] h-[300px] w-[300px] rounded-full bg-accent/[0.03] blur-[90px] animate-aurora" style={{ animationDelay: "-12s" }} />
        </div>

        <div className="animate-fade-in-up">
          <CheckInHero 
            subscriptionId={subscriptionId} 
            todayLog={todayLog} 
            onLogged={() => queryClient.invalidateQueries({ queryKey: ["dashboard", subscriptionId] })}
          />
        </div>
        
        {dashboard.recovery_mode_active && (
          <div className="mt-6 rounded-2xl border border-accent/20 bg-accent/5 p-4 text-center text-sm text-accent animate-fade-in-up">
            ⚠️ <strong>Recovery Mode Active</strong> — ROI metrics are frozen. Take time to heal and rest.
          </div>
        )}

        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <div className="animate-fade-in-up" style={{ animationDelay: "100ms" }}>
            <RoiGauge 
              roi={dashboard.roi_utilisation_pct} 
              daysAttended={dashboard.days_attended} 
              totalDays={dashboard.total_days_in_subscription}
            />
          </div>
          <div className="animate-fade-in-up" style={{ animationDelay: "200ms" }}>
            <FrictionDonut timeline={dashboard.timeline} />
          </div>
        </div>
        <div className="mt-6 animate-fade-in-up" style={{ animationDelay: "300ms" }}>
          <HistoryTimeline timeline={dashboard.timeline} />
        </div>
      </main>

      {/* Athlete Profile & Membership Modal */}
      {subscriptionId && (
        <ProfileModal
          isOpen={profileOpen}
          onClose={() => setProfileOpen(false)}
          subscriptionId={subscriptionId}
          dashboard={dashboard}
          onResetSubscription={handleResetSubscription}
        />
      )}

      {/* Multi-Model AI Coach Chat */}
      <AiCoachChat />
    </div>
  );
}

function OnboardingForm({ onCreated }: { onCreated: (id: string) => void }) {
  const [athleteId, setAthleteId] = useState("");
  const [duration, setDuration] = useState("6 Months");
  const [cost, setCost] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Real-time Firewall validation & availability states
  const [checkingAvailability, setCheckingAvailability] = useState(false);
  const [idStatus, setIdStatus] = useState<{
    valid: boolean;
    available?: boolean;
    message?: string;
  } | null>(null);

  useEffect(() => {
    const raw = athleteId.trim().toLowerCase();
    if (!raw) {
      setIdStatus(null);
      return;
    }

    // Client-side instant pattern check (3-40 chars, alphanumeric + hyphens/underscores)
    const validPattern = /^[a-z0-9]([a-z0-9_-]{1,38}[a-z0-9])?$/;
    if (raw.length < 3) {
      setIdStatus({ valid: false, message: "Min 3 characters" });
      return;
    }
    if (!validPattern.test(raw)) {
      setIdStatus({
        valid: false,
        message: "Only lowercase a-z, 0-9, hyphens/underscores (no start/end symbols)",
      });
      return;
    }

    setCheckingAvailability(true);
    const timer = setTimeout(async () => {
      try {
        const res = await checkAthleteIdAvailability(raw);
        if (res.available) {
          setIdStatus({ valid: true, available: true, message: "ID available!" });
        } else {
          setIdStatus({
            valid: false,
            available: false,
            message: res.reason || "Username already registered",
          });
        }
      } catch {
        setIdStatus({ valid: true, message: "Ready to verify" });
      } finally {
        setCheckingAvailability(false);
      }
    }, 350);

    return () => clearTimeout(timer);
  }, [athleteId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (idStatus && !idStatus.valid) {
      setErrorMsg(idStatus.message || "Please choose a valid unique username.");
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);

    const cleanId = athleteId.trim().toLowerCase().replace(/[^a-z0-9_-]/g, "");

    try {
      const today = new Date();
      const startDateStr = today.toISOString().split("T")[0] ?? "";
      
      const endDate = new Date(today);
      if (duration === "1 Month") {
        endDate.setMonth(today.getMonth() + 1);
      } else if (duration === "3 Months") {
        endDate.setMonth(today.getMonth() + 3);
      } else {
        endDate.setMonth(today.getMonth() + 6);
      }
      const endDateStr = endDate.toISOString().split("T")[0] ?? "";

      const costPaid = parseFloat(cost);
      if (isNaN(costPaid) || costPaid <= 0) {
        throw new Error("Please enter a valid cost.");
      }

      const subscription = await createSubscription({
        id: cleanId,
        plan_duration: duration,
        start_date: startDateStr,
        end_date: endDateStr,
        cost_paid: costPaid,
      });

      onCreated(subscription.id);
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || "Failed to initialize subscription. Verify input.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <GlowCard neonBorder className="bg-background p-6 md:p-8">
      <div className="flex flex-col items-center text-center">
        <span className="flex h-12 w-12 items-center justify-center rounded-2xl energy-gradient text-primary-foreground shadow-lg shadow-primary/20">
          <Activity size={22} strokeWidth={2.5} />
        </span>
        <h1 className="mt-4 text-2xl font-bold tracking-tight font-display">Onboard Gym Protocol</h1>
        <p className="mt-2 text-xs text-muted-foreground max-w-xs">
          Anchor your routine. Choose your unique athlete handle and lock in the accountability stake.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="mt-8 space-y-5">
        {/* Custom Athlete Name / Username with Firewall Status */}
        <div className="space-y-2 animate-fade-in-up" style={{ animationDelay: "100ms" }}>
          <div className="flex items-center justify-between">
            <label htmlFor="athlete-id-input" className="text-xs font-medium text-muted-foreground flex items-center gap-2">
              <User size={14} /> Athlete Handle
            </label>
            {idStatus && (
              <span
                className={`text-[10px] font-medium font-data transition-all ${
                  idStatus.valid && idStatus.available
                    ? "text-accent font-semibold"
                    : "text-destructive"
                }`}
              >
                {checkingAvailability ? "Scanning..." : idStatus.message}
              </span>
            )}
          </div>
          <div className="relative">
            <input
              id="athlete-id-input"
              type="text"
              value={athleteId}
              onChange={(e) => setAthleteId(e.target.value.toLowerCase().replace(/\s+/g, "-"))}
              placeholder="e.g. smit"
              maxLength={40}
              className={`w-full rounded-xl border glass-card px-4 py-3.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 font-data tracking-wide transition-all duration-300 ${
                checkingAvailability
                  ? "animate-scan-border"
                  : idStatus?.valid && idStatus?.available
                  ? "border-accent/80 focus:ring-accent/30"
                  : idStatus?.valid === false
                  ? "border-destructive/80 focus:ring-destructive/30"
                  : "border-input focus:border-primary/60 focus:ring-primary/25"
              }`}
              required
              autoFocus
            />
          </div>
        </div>

        {/* Duration Pill Toggle */}
        <div className="space-y-2 animate-fade-in-up" style={{ animationDelay: "200ms" }}>
          <label className="text-xs font-medium text-muted-foreground flex items-center gap-2">
            <Calendar size={14} /> Subscription Duration
          </label>
          <div className="relative grid grid-cols-3 gap-1 rounded-2xl glass-card p-1">
            {["1 Month", "3 Months", "6 Months"].map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => setDuration(opt)}
                className={`relative z-10 rounded-xl py-3 text-xs font-semibold transition-all duration-300 cursor-pointer ${
                  duration === opt
                    ? "bg-primary text-primary-foreground shadow-lg shadow-primary/25"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {opt}
              </button>
            ))}
          </div>
        </div>

        {/* Cost Input */}
        <div className="space-y-2 animate-fade-in-up" style={{ animationDelay: "300ms" }}>
          <label htmlFor="cost-input" className="text-xs font-medium text-muted-foreground flex items-center justify-between">
            <span className="flex items-center gap-2">
              <CreditCard size={14} /> Total Cost Paid
            </span>
            {cost && !isNaN(parseFloat(cost)) && parseFloat(cost) > 0 && (
              <span className="text-[11px] text-accent font-semibold font-data">
                ~${(
                  parseFloat(cost) / (duration === "1 Month" ? 30 : duration === "3 Months" ? 90 : 180)
                ).toFixed(2)}/day
              </span>
            )}
          </label>
          <input
            id="cost-input"
            type="number"
            step="0.01"
            value={cost}
            onChange={(e) => setCost(e.target.value)}
            placeholder="e.g. 6000.00"
            className="w-full rounded-xl border border-input glass-card px-4 py-3.5 text-sm text-foreground font-data placeholder:text-muted-foreground focus:border-primary/60 focus:outline-none focus:ring-2 focus:ring-primary/25 transition-all duration-200"
            required
          />
        </div>

        {errorMsg && (
          <p className="text-xs text-destructive text-center font-medium bg-destructive/10 py-2.5 px-3 rounded-xl border border-destructive/20 animate-fade-in-up">
            {errorMsg}
          </p>
        )}

        <div className="animate-fade-in-up" style={{ animationDelay: "400ms" }}>
          <ShinyButton type="submit" size="lg" className={`w-full mt-2 ${submitting ? "pointer-events-none opacity-80" : "animate-pulse-glow"}`}>
            {submitting ? "Initializing Timeline..." : "Activate Accountability Timeline"}
          </ShinyButton>
        </div>
      </form>
    </GlowCard>
  );
}
