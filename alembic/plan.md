## Behavioral Mirror — frontend-only dashboard (with 21st.dev-style components)

Single page at `/` (replacing the template placeholder), all data hardcoded. No backend, no routing beyond the index route.

### Design system (src/styles.css)
- Load **Space Grotesk** via `<link>` tags in `src/routes/__root.tsx` head (remote `@import` breaks the Tailwind v4 build), set `--font-sans` in `@theme`.
- Override tokens in oklch equivalents of the palette:
  - background `#090515`, foreground `#FFFFFF`
  - primary `#E1FF12`, primary-foreground `#090515`
  - card/surface `#F2F2F2`, card-foreground `#090515`
  - accent/badge `#F6FFBE`
- Add `--shadow-glow` / glow tokens for the neon border, plus `pulse-glow`, `shimmer`, and `aurora` keyframe utilities. Force the dark canvas on the page shell.

### 21st.dev-inspired component layer (`src/components/ui21/`)
Hand-built, dependency-free (Tailwind + Motion only) versions of the 21st.dev registry patterns, all styled with our tokens:
- **GlowCard** — bento card shell with animated gradient/neon border, spotlight that follows the cursor, hover lift.
- **ShinyButton** — oversized CTA with sweeping shine + neon glow ring (used for "Log Morning Session").
- **PulseBadge** — status pill with animated ping dot.
- **AuroraBackground** — subtle animated neon haze behind the hero.
- **AnimatedCounter** — number that counts up (used for the 78% gauge value).

### Layout (bento grid)
`src/routes/index.tsx` composes four sections from `src/components/dashboard/`:
- **Header.tsx** — sticky top bar: "Behavioral Mirror" wordmark left; right a `PulseBadge` "Tracking Window Active (06:00 – 08:00 AM)".
- **CheckInHero.tsx** — full-width `GlowCard` on `#090515` with glowing `#E1FF12` border and `AuroraBackground`: massive `ShinyButton` "Log Morning Session" (local `useState` toggles a confirmed "Logged" state), textarea with placeholder "Missed it? What friction prevented your session today?", secondary outline "Analyze Friction" button revealing a mock inline insight chip.
- **Analytics** — 2-column grid (stacks on mobile), each in a `GlowCard`:
  - `RoiGauge.tsx` — Recharts RadialBarChart ring at 78%, neon stroke, centered `AnimatedCounter` "78%" + "Subscription Value Extracted".
  - `FrictionDonut.tsx` — Recharts donut (40% Physical / 35% Logistical / 25% Social & Lifestyle) in neon / pale-yellow / muted tints, custom legend, styled tooltip.
- **HistoryTimeline.tsx** — vertical connector line with Lucide `CheckCircle2` / `AlertCircle` nodes for 3 mock days (Aug 1 logged 06:30 AM, Jul 31 missed – Sickness/Physical, Jul 30 logged 06:12 AM).

### Motion & polish
Install `motion` (Framer Motion v12) for staggered card entrances and hover lift/glow. Asymmetric bento spans on `lg+`, single column on mobile.

### SEO
Give `/` its own `head()`: unique title, description, og:title/og:description, og:type, twitter:card.
