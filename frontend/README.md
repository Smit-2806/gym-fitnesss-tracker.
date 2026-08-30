# Behavioral Mirror Dashboard

You are a Principal UI/UX Frontend Engineer. We are designing the frontend dashboard for a "Behavioral Gym Tracker" using React, Tailwind CSS, Lucide Icons, and Recharts. 

IMPORTANT CONSTRAINT: Do NOT build any backend routing, databases, or API connections. This is strictly a frontend UI/UX visual prototype. Use hardcoded mock state data for all charts and inputs so the UI is fully visible and interactive.

### 1. BRAND DESIGN SYSTEM & THEME

- Typography: Import and use 'Space Grotesk' from Google Fonts globally.

- Background / Canvas: #090515 (Deep Slate/Black)

- Primary Accent / CTA / Glow Effects: #E1FF12 (Electric Neon Yellow)

- Surface Cards / Secondary Panels: #F2F2F2 (Off-White)

- Soft Highlight / Badges: #F6FFBE (Pale Yellow)

- Text Contrast: Use #FFFFFF for text on dark backgrounds, and #090515 for text on light backgrounds.

### 2. DASHBOARD LAYOUT (BENTO GRID ARCHITECTURE)

Build a responsive, single-page dashboard with the following 4 sections. Add smooth hover effects (framer-motion style) to all cards.

Section A: The Top Header

- A clean top navigation bar.

- Left side: Logo/Title "Behavioral Mirror".

- Right side: A pulsing status badge that says "Tracking Window Active (06:00 - 08:00 AM)".

Section B: Interactive Hero Check-In (Using 21st.dev style inspiration)

- Create a large, high-impact central card. Background: #090515 with a glowing #E1FF12 border.

- Include a massive, stylized button: "Log Morning Session".

- Below it, a sleek text-area input with placeholder: "Missed it? What friction prevented your session today?"

- A secondary button below the text area: "Analyze Friction".

Section C: Analytics & Insights (Use Recharts with mock data)

- Build a 2-column grid below the Hero section.

- Card 1 (ROI Burn Gauge): A circular progress ring (Gauge chart) showing "78% Subscription Value Extracted". Use #E1FF12 for the active progress stroke.

- Card 2 (Friction Breakdown): A Donut chart showing mock data for missed reasons (e.g., 40% Physical, 35% Logistical, 25% Social/Lifestyle). 

Section D: History Timeline Feed

- A vertical timeline list showing the last 3 days of mock data.

- E.g., "Aug 1: Logged (06:30 AM)", "July 31: Missed (Sickness - Physical)".

- Use Lucide icons (CheckCircle, AlertCircle) for the timeline nodes.

Ensure the entire layout looks cinematic, premium, and perfectly matches the provided color palette.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/bef57497-14d3-4577-af99-ada190470079).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
