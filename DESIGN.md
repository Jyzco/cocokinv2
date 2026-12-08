# CocokIn Design Direction

**Design Read:** Mobile-first place discovery & visit-planning web app for Indonesian students and young professionals, in a warm editorial hospitality & urban guide language aligned with Kelompok 7 PDF, dial ENERGY 2 / RHYTHM 2 / MOTION 2.

## Identity & Purpose
CocokIn answers one practical question: *"Where should I go right now that fits my mood, budget, distance, and crowd comfort?"* Instead of generic SaaS blue gradients, the interface uses a grounded, warm parchment hospitality palette with crisp editorial contrast, terracotta actions inspired by Kelompok 7 screens, and sage/ochre operational indicators.

## Color Palette (R-29: 2 Core + 1 Accent + Warm Neutrals)
- **Light Neutrals**:
  - Canvas: `#F7F4EF`
  - Card Surface: `#FFFFFF`
  - Subtle Surface: `#EFECE6`
  - Hairline Border: `#E4DED4`
  - Primary Ink: `#1C1917`
  - Secondary Ink: `#5C554D`
- **Dark Neutrals**:
  - Canvas: `#11100E`
  - Card Surface: `#1A1815`
  - Subtle Surface: `#24211D`
  - Hairline Border: `#2E2A24`
  - Primary Ink: `#F5F1EB`
  - Secondary Ink: `#A89F94`
- **Core 1 - Brand Terracotta**: `#B84A32` (hover `#9E3C27`, dark `#E06B51`)
  - Purpose: Primary CTAs, suitability score highlight, active navigation pill, and active filter tabs.
- **Core 2 - Sage Forest**: `#2A6F4E` (dark `#52B788`)
  - Purpose: Live "Sepi / Lengang" crowd state, "Buka" open badge, and curator verification badge.
- **Accent - Warm Ochre**: `#C27D23` (dark `#E9A84C`)
  - Purpose: Star ratings and "Kondusif / Sedang" moderate crowd indicators.

## Typography (R-06)
- **Headings (`--font-jakarta`)**: Plus Jakarta Sans (700/800) for tight, legible editorial titles.
- **Body & UI (`--font-dm-sans`)**: DM Sans (400/500/600/700) for calm readability in Indonesian copy, dense menu prices, and tabular figures (`.tabular-nums`).

## Craftsmanship & Guardrails
- **R-02**: Zero em dashes (`—`) anywhere in user-facing copy, alt text, share copy, or placeholders.
- **R-03**: Minimum 44x44px touch targets on interactive controls; zero horizontal overflow on 390px mobile and 1280px desktop.
- **R-04**: Zero decorative emojis in buttons, chips, presets, or toasts; rely on typography and purposeful Material Symbols.
- **R-10 / R-11 / R-12 / R-13 / R-19**: No decorative pulsing glow orbs on desktop backdrop, no `animate-pulse`/`animate-ping` loops on status dots, backdrop blur limited to sticky top bar and bottom dock, deliberate radius hierarchy (`rounded-2xl` cards, `rounded-xl` buttons/inputs, `rounded-lg` tags).
- **R-17 / R-38**: Live weather powered by Open-Meteo API (`/api/weather`) with honest unavailable state; hourly crowd bars labeled transparently as *"Prakiraan keramaian (estimasi pola kunjungan)"*.
- **R-32 / R-39 / R-40**: Single `<main>` landmark and single `<h1>` per route, visible `:focus-visible` ring, `prefers-reduced-motion` support, explicit Play/Pause control on ambient preview media, `fetchPriority="high"` on first fold image.
