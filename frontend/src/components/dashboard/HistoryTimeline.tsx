import { AlertCircle, CheckCircle2, History, Clock } from "lucide-react";
import { motion } from "motion/react";
import { GlowCard } from "@/components/ui21/GlowCard";
import { GymLog } from "@/lib/api";

interface HistoryTimelineProps {
  timeline: GymLog[];
}

export function HistoryTimeline({ timeline }: HistoryTimelineProps) {
  const sortedTimeline = [...timeline].reverse();

  return (
    <GlowCard className="p-6 md:p-8" delay={0.18}>
      <div className="flex items-center justify-between">
        <div>
          <p className="text-[11px] uppercase tracking-[0.24em] text-muted-foreground">
            History Feed
          </p>
          <h2 className="mt-1 text-lg font-semibold">Session Activity Timeline</h2>
        </div>
        <History className="text-primary" size={20} />
      </div>

      {sortedTimeline.length === 0 ? (
        <p className="mt-6 text-sm text-muted-foreground">No sessions logged yet in this subscription window.</p>
      ) : (
        <ol className="relative mt-7 space-y-7 pl-2">
          <span
            aria-hidden
            className="absolute left-[1.05rem] top-2 bottom-4 w-px bg-gradient-to-b from-primary/50 via-border to-transparent"
          />
          {sortedTimeline.map((item, index) => {
            const isLogged = item.attended;
            const isPending = item.is_pending;

            let label = isLogged ? "Logged" : isPending ? "Pending Cutoff" : "Missed";
            let detail = isLogged
              ? `Session completed at ${item.check_in_time || "06:30 AM"}`
              : item.missed_reason
              ? `${item.missed_reason.category || "Uncategorised"} — ${item.missed_reason.sub_category || item.missed_reason.raw_user_note}`
              : isPending
              ? "Awaiting check-in or reason entry"
              : "Session missed";

            return (
              <motion.li
                key={item.id}
                initial={{ opacity: 0, x: -12 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.45, delay: index * 0.08 }}
                className="relative flex gap-5"
              >
                <span
                  className={`relative z-10 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border ${
                    isLogged
                      ? "border-primary/50 bg-primary/15 text-primary"
                      : isPending
                      ? "border-accent/40 bg-accent/10 text-accent"
                      : "border-border bg-secondary text-muted-foreground"
                  }`}
                >
                  {isLogged ? (
                    <CheckCircle2 size={18} />
                  ) : isPending ? (
                    <Clock size={18} />
                  ) : (
                    <AlertCircle size={18} />
                  )}
                </span>
                <div className="pt-1">
                  <p className="text-sm font-semibold">
                    {item.log_date}:{" "}
                    <span
                      className={
                        isLogged
                          ? "text-primary"
                          : isPending
                          ? "text-accent"
                          : "text-muted-foreground"
                      }
                    >
                      {label}
                    </span>
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground">{detail}</p>
                  {item.missed_reason?.psychological_insight && (
                    <p className="mt-1.5 text-xs text-accent/90 italic bg-accent/5 p-2 rounded-lg border border-accent/15">
                      "{item.missed_reason.psychological_insight}"
                    </p>
                  )}
                </div>
              </motion.li>
            );
          })}
        </ol>
      )}
    </GlowCard>
  );
}
