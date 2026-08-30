import { AnimatePresence, motion } from "motion/react";
import { CheckCircle2, Dumbbell, Sparkles, Loader2 } from "lucide-react";
import { useState } from "react";
import { AuroraBackground } from "@/components/ui21/AuroraBackground";
import { GlowCard } from "@/components/ui21/GlowCard";
import { ShinyButton } from "@/components/ui21/ShinyButton";
import { logAttendance, logMissedSession, GymLog } from "@/lib/api";

interface CheckInHeroProps {
  subscriptionId: string;
  todayLog: GymLog | undefined;
  onLogged: () => void;
}

export function CheckInHero({ subscriptionId, todayLog, onLogged }: CheckInHeroProps) {
  const [logging, setLogging] = useState(false);
  const [friction, setFriction] = useState("");
  const [insight, setInsight] = useState<string | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const isAttended = todayLog?.attended === true;

  const handleLogAttendance = async () => {
    if (isAttended || logging) return;
    setLogging(true);
    setErrorMsg(null);
    try {
      const todayStr = new Date().toISOString().split("T")[0] ?? "";
      const now = new Date();
      const currentHour = now.getHours();
      
      // If current client time is within 06:00–08:00, use exact time; otherwise default to standard morning time 07:00:00
      let checkInTimeStr = "07:00:00";
      if (currentHour >= 6 && currentHour < 8) {
        checkInTimeStr = now.toTimeString().split(" ")[0] ?? "07:00:00";
      }

      await logAttendance({
        log_date: todayStr,
        check_in_time: checkInTimeStr,
        subscription_id: subscriptionId,
      });

      onLogged();
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || "Failed to log morning session. Check-in must be between 06:00 – 08:00 AM.");
    } finally {
      setLogging(false);
    }
  };

  const handleAnalyzeFriction = async () => {
    if (analyzing) return;
    if (!friction.trim()) {
      setErrorMsg("Please type a reason explaining why you missed your gym session.");
      return;
    }
    setAnalyzing(true);
    setErrorMsg(null);
    setInsight(null);
    try {
      const todayStr = new Date().toISOString().split("T")[0] ?? "";
      await logMissedSession({
        log_date: todayStr,
        raw_user_note: friction.trim(),
        subscription_id: subscriptionId,
      });

      setInsight("Gemini NLP is analyzing your behavioral friction...");
      
      setTimeout(() => {
        onLogged();
        setAnalyzing(false);
        setInsight(null);
        setFriction("");
      }, 3000);
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || "Failed to submit missed session note.");
      setAnalyzing(false);
      setInsight(null);
    }
  };

  const todayInsight = todayLog?.missed_reason?.psychological_insight;
  const todayCategory = todayLog?.missed_reason?.category;
  const todaySubCategory = todayLog?.missed_reason?.sub_category;

  return (
    <GlowCard neonBorder className="bg-background p-6 md:p-12">
      <AuroraBackground />
      <div className="relative mx-auto flex max-w-2xl flex-col items-center text-center">
        <p className="text-[10px] uppercase tracking-[0.35em] text-primary/90 font-data">
          Morning Protocol · Daily Accountability
        </p>
        <h1 className="mt-4 text-3xl font-bold leading-tight tracking-tight md:text-5xl font-display">
          Did you show up for yourself today?
        </h1>
        <p className="mt-3 max-w-md text-sm text-muted-foreground font-sans">
          One tap closes the loop. Everything else is friction worth naming.
        </p>

        <div className="mt-9 w-full">
          <ShinyButton
            size="lg"
            onClick={handleLogAttendance}
            className={
              isAttended
                ? "bg-accent text-accent-foreground border-accent pointer-events-none opacity-90 font-data"
                : logging
                ? "pointer-events-none opacity-80"
                : "animate-pulse-glow"
            }
          >
            {logging ? (
              <>
                <Loader2 className="animate-spin" size={26} /> Logging Session...
              </>
            ) : isAttended ? (
              <>
                <CheckCircle2 size={26} className="text-accent-foreground" /> Session Logged ({todayLog?.check_in_time})
              </>
            ) : (
              <>
                <Dumbbell size={26} /> Log Morning Session
              </>
            )}
          </ShinyButton>
        </div>

        {errorMsg && (
          <p className="mt-4 text-xs text-destructive bg-destructive/10 border border-destructive/20 rounded-xl px-4 py-2.5 w-full text-center font-data">
            {errorMsg}
          </p>
        )}

        {!isAttended && (
          <div className="mt-8 w-full text-left">
            <textarea
              value={friction}
              onChange={(event) => setFriction(event.target.value)}
              rows={3}
              disabled={analyzing}
              placeholder="Missed it? What friction prevented your session today?"
              className="w-full resize-none rounded-2xl border border-input glass-card px-5 py-4 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary/60 focus:outline-none focus:ring-2 focus:ring-primary/25 font-sans transition-all duration-200"
            />
            <div className="mt-3">
              <ShinyButton
                variant="outline"
                onClick={handleAnalyzeFriction}
                className={analyzing ? "pointer-events-none opacity-80" : ""}
              >
                {analyzing ? (
                  <>
                    <Loader2 className="animate-spin" size={16} /> Parsing Note...
                  </>
                ) : (
                  <>
                    <Sparkles size={16} /> Analyze Friction
                  </>
                )}
              </ShinyButton>
            </div>
          </div>
        )}

        <AnimatePresence>
          {(insight || todayInsight) && (
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="mt-6 w-full rounded-2xl border border-accent/25 bg-accent/10 glass-card px-5 py-4 text-left text-xs leading-relaxed text-accent"
            >
              <div className="flex items-center gap-2 font-semibold uppercase tracking-wider text-[10px] text-accent/90 mb-2 font-display">
                <Sparkles size={12} /> Behavioral Profile Insight
              </div>
              <p className="text-foreground text-sm font-medium">
                {insight || todayInsight}
              </p>
              {todayCategory && (
                <div className="mt-3 flex flex-wrap gap-2">
                  <span className="rounded-full glass-card border border-border px-2.5 py-1 text-[10px] text-muted-foreground font-medium uppercase tracking-wider font-data">
                    Category: {todayCategory}
                  </span>
                  {todaySubCategory && (
                    <span className="rounded-full glass-card border border-border px-2.5 py-1 text-[10px] text-muted-foreground font-medium uppercase tracking-wider font-data">
                      Friction: {todaySubCategory}
                    </span>
                  )}
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </GlowCard>
  );
}
