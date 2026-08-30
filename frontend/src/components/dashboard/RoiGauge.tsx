import { TrendingUp } from "lucide-react";
import { RadialBar, RadialBarChart, PolarAngleAxis, ResponsiveContainer } from "recharts";
import { AnimatedCounter } from "@/components/ui21/AnimatedCounter";
import { GlowCard } from "@/components/ui21/GlowCard";

interface RoiGaugeProps {
  roi: number | null;
  daysAttended: number;
  totalDays: number;
}

export function RoiGauge({ roi, daysAttended, totalDays }: RoiGaugeProps) {
  const displayValue = roi !== null ? Math.round(roi) : 0;
  const chartData = [{ name: "roi", value: displayValue }];

  return (
    <GlowCard className="p-6 md:p-8" delay={0.05}>
      <div className="flex items-center justify-between">
        <div>
          <p className="text-[10px] uppercase tracking-[0.25em] text-muted-foreground font-data">
            ROI Burn Gauge
          </p>
          <h2 className="mt-1 text-lg font-bold tracking-tight font-display">Subscription Value Extracted</h2>
        </div>
        <TrendingUp className="text-primary" size={20} />
      </div>

      <div className="relative mx-auto mt-4 h-56 w-full max-w-[16rem]">
        <ResponsiveContainer width="100%" height="100%">
          <RadialBarChart
            data={chartData}
            innerRadius="76%"
            outerRadius="100%"
            startAngle={90}
            endAngle={-270}
          >
            <PolarAngleAxis type="number" domain={[0, 100]} tick={false} />
            <RadialBar
              dataKey="value"
              cornerRadius={20}
              fill={roi === null ? "rgba(255,255,255,0.2)" : "var(--color-primary)"}
              background={{ fill: "rgba(255,255,255,0.06)" }}
            />
          </RadialBarChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          {roi !== null ? (
            <>
              <AnimatedCounter
                value={displayValue}
                suffix="%"
                className="text-4xl font-bold tracking-tight text-primary md:text-5xl font-data neon-text"
              />
              <p className="mt-1 text-[10px] uppercase tracking-[0.25em] text-muted-foreground font-data">
                extracted
              </p>
            </>
          ) : (
            <div className="text-center px-4">
              <span className="text-2xl font-bold text-accent font-display">PAUSED</span>
              <p className="mt-1 text-[10px] uppercase tracking-[0.20em] text-muted-foreground font-data">
                Recovery Mode
              </p>
            </div>
          )}
        </div>
      </div>

      <p className="mt-2 text-center text-xs text-muted-foreground font-data">
        {daysAttended} of {totalDays} planned sessions completed this cycle
      </p>
    </GlowCard>
  );
}
