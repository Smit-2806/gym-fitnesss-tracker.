import { motion } from "motion/react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type ShinyButtonProps = {
  children: ReactNode;
  onClick?: () => void;
  className?: string;
  variant?: "solid" | "outline";
  size?: "lg" | "md";
  type?: "button" | "submit" | "reset";
};

export function ShinyButton({
  children,
  onClick,
  className,
  variant = "solid",
  size = "md",
  type = "button",
}: ShinyButtonProps) {
  return (
    <motion.button
      type={type}
      onClick={onClick}
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      transition={{ type: "spring", stiffness: 420, damping: 26 }}
      className={cn(
        "relative isolate inline-flex w-full items-center justify-center overflow-hidden rounded-2xl font-semibold uppercase tracking-[0.18em] transition-colors",
        size === "lg" ? "px-8 py-7 text-xl md:text-2xl" : "px-6 py-4 text-sm",
        variant === "solid"
          ? "bg-primary text-primary-foreground shadow-glow hover:shadow-glow-strong"
          : "border border-primary/40 bg-transparent text-primary hover:border-primary hover:bg-primary/10",
        className,
      )}
    >
      <span className="relative z-10 flex items-center gap-3">{children}</span>
      {variant === "solid" && (
        <span
          aria-hidden
          className="animate-shimmer absolute inset-y-0 -left-1/3 z-0 w-1/3 bg-white/45 blur-md"
        />
      )}
    </motion.button>
  );
}
