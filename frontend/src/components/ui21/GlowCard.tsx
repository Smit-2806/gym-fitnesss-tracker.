import { motion } from "motion/react";
import { useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

type GlowCardProps = {
  children: ReactNode;
  className?: string;
  /** Draws an animated neon conic border around the card. */
  neonBorder?: boolean;
  delay?: number;
};

export function GlowCard({
  children,
  className,
  neonBorder = false,
  delay = 0,
}: GlowCardProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [spot, setSpot] = useState({ x: 50, y: 0, active: false });

  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.6, delay, ease: [0.22, 1, 0.36, 1] }}
      whileHover={{ y: -6 }}
      onMouseMove={(event) => {
        const rect = ref.current?.getBoundingClientRect();
        if (!rect) return;
        setSpot({
          x: ((event.clientX - rect.left) / rect.width) * 100,
          y: ((event.clientY - rect.top) / rect.height) * 100,
          active: true,
        });
      }}
      onMouseLeave={() => setSpot((s) => ({ ...s, active: false }))}
      className={cn(
        "group relative overflow-hidden rounded-3xl border border-border bg-secondary/40 backdrop-blur-xl",
        "transition-shadow duration-500 hover:shadow-glow",
        neonBorder && "border-primary/60 shadow-glow hover:shadow-glow-strong",
        className,
      )}
    >
      {/* cursor spotlight */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        style={{
          background: `radial-gradient(420px circle at ${spot.x}% ${spot.y}%, oklch(0.951 0.234 116.5 / 12%), transparent 70%)`,
          opacity: spot.active ? 1 : 0,
        }}
      />
      <div className="relative z-10 h-full">{children}</div>
    </motion.div>
  );
}
