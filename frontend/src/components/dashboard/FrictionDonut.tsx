import { PieChartIcon } from "lucide-react";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { GlowCard } from "@/components/ui21/GlowCard";
import { GymLog } from "@/lib/api";

interface FrictionDonutProps {
  timeline: GymLog[];
}

export function FrictionDonut({ timeline }: FrictionDonutProps) {
  const categoryCounts: Record<string, number> = {
    Physical: 0,
    Logistical: 0,
    "Social / Lifestyle": 0,
    Psychological: 0,
  };

  let totalMissedWithReason = 0;

  timeline.forEach((log) => {
    if (!log.attended && log.missed_reason?.category) {
      let cat = log.missed_reason.category;
      if (cat === "Social/Lifestyle") cat = "Social / Lifestyle";
      if (cat in categoryCounts) {
        categoryCounts[cat] = (categoryCounts[cat] ?? 0) + 1;
        totalMissedWithReason += 1;
      }
    }
  });

  const chartData = [
    {
      name: "Physical",
      value: totalMissedWithReason ? Math.round(((categoryCounts["Physical"] ?? 0) / totalMissedWithReason) * 100) : 0,
      color: "#E1FF12",
    },
    {
      name: "Logistical",
      value: totalMissedWithReason ? Math.round(((categoryCounts["Logistical"] ?? 0) / totalMissedWithReason) * 100) : 0,
      color: "#F6FFBE",
    },
    {
      name: "Social / Lifestyle",
      value: totalMissedWithReason ? Math.round(((categoryCounts["Social / Lifestyle"] ?? 0) / totalMissedWithReason) * 100) : 0,
      color: "#8E88AF",
    },
    {
      name: "Psychological",
      value: totalMissedWithReason ? Math.round(((categoryCounts["Psychological"] ?? 0) / totalMissedWithReason) * 100) : 0,
      color: "#4B4560",
    },
  ].filter((entry) => totalMissedWithReason === 0 || entry.value > 0);

  const displayData = chartData.length > 0 ? chartData : [
    { name: "No Missed Sessions Yet", value: 100, color: "rgba(255,255,255,0.1)" }
  ];

  return (
    <GlowCard className="p-6 md:p-8" delay={0.12}>
      <div className="flex items-center justify-between">
        <div>
          <p className="text-[11px] uppercase tracking-[0.24em] text-muted-foreground">
            Friction Breakdown
          </p>
          <h2 className="mt-1 text-lg font-semibold">Why sessions were missed</h2>
        </div>
        <PieChartIcon className="text-primary" size={20} />
      </div>

      <div className="mt-4 h-56 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={displayData}
              dataKey="value"
              nameKey="name"
              innerRadius="62%"
              outerRadius="92%"
              paddingAngle={4}
              stroke="none"
            >
              {displayData.map((entry) => (
                <Cell key={entry.name} fill={entry.color} />
              ))}
            </Pie>
            <Tooltip
              formatter={(val: number, name: string) => [`${val}%`, name]}
              contentStyle={{
                background: "var(--background)",
                border: "1px solid var(--border)",
                borderRadius: "0.85rem",
                fontSize: "0.75rem",
                color: "var(--foreground)",
              }}
              itemStyle={{ color: "var(--foreground)" }}
            />
          </PieChart>
        </ResponsiveContainer>
      </div>

      <ul className="mt-2 space-y-2">
        {chartData.map((entry) => (
          <li key={entry.name} className="flex items-center justify-between text-sm">
            <span className="flex items-center gap-2.5 text-muted-foreground">
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ background: entry.color }}
              />
              {entry.name}
            </span>
            <span className="font-semibold">{entry.value}%</span>
          </li>
        ))}
        {totalMissedWithReason === 0 && (
          <p className="text-center text-xs text-muted-foreground pt-2">
            No friction patterns detected yet.
          </p>
        )}
      </ul>
    </GlowCard>
  );
}
