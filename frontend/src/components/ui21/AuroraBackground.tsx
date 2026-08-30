export function AuroraBackground() {
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute -inset-20 overflow-hidden md:-inset-28"
    >

      <div className="animate-aurora absolute -left-24 -top-32 h-[26rem] w-[26rem] rounded-full bg-primary/20 blur-[120px]" />
      <div
        className="animate-aurora absolute -bottom-40 right-0 h-[24rem] w-[24rem] rounded-full bg-accent/15 blur-[130px]"
        style={{ animationDelay: "-6s" }}
      />
      <div className="grid-noise absolute inset-0 opacity-60" />
    </div>
  );
}
