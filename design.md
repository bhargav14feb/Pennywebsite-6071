# Penny — Design System

## Identity
- App: Penny
- Tagline: "Your AI financial companion."
- Vibe: Minimal, elegant, emotionally calm. Apple meets Linear meets luxury fintech.

## Typography
- Font: Inter (via @fontsource/inter or Google Fonts CDN)
- Display: Inter 700–800, large
- Body: Inter 400–500, 15–16px
- Labels: Inter 500, 12–13px, uppercase tracking-wide
- Line height: generous (1.6–1.7 body, 1.2 display)

## Color Palette

### Light Mode (default)
- Background: #FAFAF8 (warm off-white)
- Surface: #FFFFFF
- Surface 2: #F4F4F0 (cards, inputs)
- Border: #E8E8E2
- Text primary: #0F0F0E
- Text secondary: #6B6B64
- Text muted: #A8A8A0
- Accent green: #4A7C59 (muted sage green)
- Accent green light: #E8F2EC
- Accent green glow: rgba(74,124,89,0.15)

### Dark Mode
- Background: #0C0C0B
- Surface: #161614
- Surface 2: #1F1F1C
- Border: #2A2A26
- Text primary: #F5F5F0
- Text secondary: #8A8A82
- Text muted: #4A4A44
- Accent green: #6AB882 (lighter for dark bg)
- Accent green light: #1A2E20

## Shadows
- sm: 0 1px 3px rgba(0,0,0,0.06), 0 1px 2px rgba(0,0,0,0.04)
- md: 0 4px 16px rgba(0,0,0,0.08), 0 2px 4px rgba(0,0,0,0.04)
- lg: 0 8px 32px rgba(0,0,0,0.10), 0 4px 8px rgba(0,0,0,0.06)
- glow-green: 0 0 20px rgba(74,124,89,0.25)

## Spacing
- Mobile-first, max-width 430px centered
- Section padding: 20px horizontal
- Card gap: 12px
- Section gap: 24px

## Animations
- Page enter: fade + slight translateY(8px) → 0
- Card hover: subtle scale(1.01) + shadow lift
- AI orb: gentle pulse/breathe loop
- Bottom nav: smooth indicator slide
- Progress bars: animated fill on mount

## Border Radius
- Cards: 20px (rounded-2xl equivalent)
- Inputs: 14px
- Pills/tags: 999px
- Buttons: 14px

## Anti-patterns
- No neon gradients
- No crypto vibes
- No cluttered dashboards
- No rainbow colors
- No harsh shadows
