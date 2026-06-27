# Realtime Caption Room Design System

## 1. Atmosphere & Identity

This is a calm assistive live-room tool for people who need speech to become readable immediately. The signature is a high-contrast caption stage: controls stay quiet at the edges while spoken words receive the visual weight.

## 2. Color

### Palette

| Role | Token | Light | Dark | Usage |
|------|-------|-------|------|-------|
| Surface/primary | --surface-primary | #F7F9F7 | #0B1210 | Main background |
| Surface/secondary | --surface-secondary | #EEF3F0 | #111B18 | Panels and role choices |
| Surface/elevated | --surface-elevated | #FFFFFF | #18231F | Caption stage and controls |
| Text/primary | --text-primary | #10201B | #F4FBF7 | Headlines and captions |
| Text/secondary | --text-secondary | #4D635A | #AFC2B8 | Secondary labels |
| Text/tertiary | --text-tertiary | #6F8279 | #809489 | Disabled or quiet text |
| Border/default | --border-default | #C9D8D0 | #30443B | Inputs, panels, dividers |
| Border/subtle | --border-subtle | #E1EBE6 | #21322C | Soft separation |
| Accent/primary | --accent-primary | #006C5B | #35D0B2 | Primary actions and focus |
| Accent/hover | --accent-hover | #005648 | #6BE4CE | Hover states |
| Status/success | --status-success | #118450 | #42D98A | Connected and ready |
| Status/warning | --status-warning | #B26B00 | #F2B84B | Waiting and retry states |
| Status/error | --status-error | #C7352D | #FF7A72 | Permission and STT failures |
| Status/info | --status-info | #1F5AA6 | #72A9FF | Neutral information |

### Rules

- Accent color is reserved for actions, focus rings, and live status.
- Caption text must always meet high contrast against the caption stage.
- No decorative gradients or color-only state indicators.

## 3. Typography

### Scale

| Level | Size | Weight | Line Height | Tracking | Usage |
|-------|------|--------|-------------|----------|-------|
| Display | 44px | 750 | 1.08 | 0 | Caption display |
| H1 | 34px | 750 | 1.16 | 0 | Page titles |
| H2 | 26px | 700 | 1.24 | 0 | Role titles |
| H3 | 20px | 650 | 1.35 | 0 | Panel headings |
| Body/lg | 18px | 500 | 1.55 | 0 | Lead copy |
| Body | 16px | 450 | 1.6 | 0 | General text |
| Body/sm | 14px | 450 | 1.5 | 0 | Secondary text |
| Caption | 12px | 650 | 1.4 | 0.04em | Status labels |

### Font Stack

- Primary: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif
- Mono: "SFMono-Regular", Consolas, "Liberation Mono", monospace

### Rules

- Korean text must not use negative tracking.
- Body text never falls below 14px.
- Caption display size is adjustable in the UI.

## 4. Spacing & Layout

### Base Unit

All spacing derives from a base of 4px.

| Token | Value | Usage |
|-------|-------|-------|
| --space-1 | 4px | Tight inline spacing |
| --space-2 | 8px | Icon to label |
| --space-3 | 12px | Compact controls |
| --space-4 | 16px | Standard padding |
| --space-5 | 20px | Mobile panel padding |
| --space-6 | 24px | Role panel padding |
| --space-8 | 32px | Section rhythm |
| --space-10 | 40px | Major group spacing |
| --space-12 | 48px | Page-level spacing |

### Grid

- Max content width: 960px
- Primary layout: single-column mobile-first
- Breakpoints: 480px, 768px, 1024px

### Rules

- Mobile is the primary surface.
- The caption stage must stay visible without needing to read instructions first.
- Controls use stable dimensions so connection state changes cannot shift layout.

## 5. Components

### App Shell

- Structure: header, main, status strip, bottom-safe content padding.
- Spacing: --space-4 to --space-8.
- States: normal, degraded, disconnected.
- Accessibility: page title and main landmark always present.

### Role Button

- Structure: icon, role label, one-line responsibility text.
- Variants: presenter, audience.
- Spacing: --space-5 inner padding, --space-3 internal gap.
- States: default, hover, active, focus.
- Accessibility: native button or link, visible focus ring.

### Caption Stage

- Structure: live partial caption, finalized history, status footer.
- Variants: normal, high contrast, waiting, error.
- Spacing: --space-5 padding on mobile, --space-8 on wider screens.
- Accessibility: aria-live polite for caption updates.

## 6. Motion & Interaction

### Timing

| Type | Duration | Easing | Usage |
|------|----------|--------|-------|
| Micro | 120ms | ease-out | Button press |
| Standard | 220ms | ease-in-out | Status changes |
| Emphasis | 360ms | cubic-bezier(0.16, 1, 0.3, 1) | Caption arrival |

### Rules

- Animate only transform and opacity.
- Respect `prefers-reduced-motion`.
- Every button has hover, active, and focus states.

## 7. Depth & Surface

### Strategy

Use borders-only with mild tonal shifts. Avoid shadows so the interface feels reliable and readable in bright rooms.

| Type | Value | Usage |
|------|-------|-------|
| Default | 1px solid var(--border-default) | Panels and controls |
| Subtle | 1px solid var(--border-subtle) | Secondary divisions |

