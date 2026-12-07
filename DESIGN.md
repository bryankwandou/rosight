---
name: RoSight
version: 1.0.0
surface: marketing-and-workbench
canonical_canvas: dark
colors:
  canvas: "#08090C"
  canvas-light: "#F7F6F2"
  surface-1: "#101218"
  surface-2: "#161922"
  surface-3: "#1D212D"
  surface-1-light: "#FFFFFF"
  surface-2-light: "#EFECE5"
  ink: "#F4F5F7"
  ink-muted: "#949BA8"
  ink-subtle: "#656D7C"
  ink-light: "#101218"
  ink-muted-light: "#575D6B"
  primary: "#FF4D2E"
  primary-hover: "#FF664B"
  primary-light: "#D9381E"
  on-primary: "#FFFFFF"
  connected: "#10B981"
  connected-light: "#059669"
  warning: "#F59E0B"
  error: "#EF4444"
  hairline: "rgba(255, 255, 255, 0.08)"
  hairline-strong: "rgba(255, 255, 255, 0.16)"
  hairline-light: "rgba(12, 14, 18, 0.09)"
typography:
  display: "Space Grotesk"
  body: "Plus Jakarta Sans"
  mono: "JetBrains Mono"
  scale:
    display-xl: { size: "56px", weight: 700, lineHeight: 1.04, letterSpacing: "-0.035em" }
    display-lg: { size: "40px", weight: 700, lineHeight: 1.08, letterSpacing: "-0.03em" }
    headline: { size: "28px", weight: 600, lineHeight: 1.18, letterSpacing: "-0.025em" }
    title-md: { size: "18px", weight: 600, lineHeight: 1.35, letterSpacing: "-0.015em" }
    body-md: { size: "15px", weight: 400, lineHeight: 1.6, letterSpacing: "-0.005em" }
    body-sm: { size: "13px", weight: 400, lineHeight: 1.5, letterSpacing: "0em" }
    mono-sm: { size: "12px", weight: 500, lineHeight: 1.45, letterSpacing: "0em" }
rounded:
  xs: "4px"
  sm: "6px"
  md: "8px"
  lg: "12px"
  pill: "9999px"
spacing:
  base: "4px"
  section: "88px"
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    color: "{colors.on-primary}"
    borderRadius: "{rounded.md}"
  card-panel:
    backgroundColor: "{colors.surface-1}"
    border: "1px solid {colors.hairline}"
    borderRadius: "{rounded.lg}"
---

# RoSight Design System

RoSight uses a dark optical workstation canvas (`{colors.canvas}`) paired with a warm alabaster light mode (`{colors.canvas-light}`), anchored by a single vermilion signal accent (`{colors.primary}`) and an optical emerald telemetry state (`{colors.connected}`).

## Canonical Canvas and Brand Voltage

1. **Canonical Canvas**: Deep optical carbon `{colors.canvas}` (`oklch(0.13 0.008 260)`) with stepped elevation surfaces `{colors.surface-1}` and `{colors.surface-2}` separated strictly by 1px `{colors.hairline}` borders rather than heavy drop shadows.
2. **Brand Voltage**: Precision Signal Vermilion `{colors.primary}` reserved exclusively for primary CTAs, active optical reticles, focus indicators, and critical active states. Optical Emerald `{colors.connected}` is reserved strictly for live connected Studio session telemetry.

## Spatial Workbench Principles

- **Asymmetric Split Architecture**: Hero presents left-aligned engineering copy + CLI quick-connect alongside a live interactive 3D WebGL Studio Viewport on the right.
- **No Generic Boilerplate**: No violet/blue gradients, no uniform 3-column icon-circle feature grids, no decorative blurred blobs, and zero emojis anywhere in the interface.
- **Precision Typography**: `Space Grotesk` with tight negative tracking (`-0.03em`) on headings, `Plus Jakarta Sans` for crisp UI prose, and `JetBrains Mono` with `tabular-nums` for `CFrame` coordinates, latency telemetry, and JSON-RPC frames.
- **Motion Discipline**: Discrete duration tiers (`100ms` hover/press, `150ms` dropdowns, `220ms` panels, `350ms` scene transitions) using `cubic-bezier(0, 0, 0.2, 1)` deceleration curves, animating `transform` and `opacity` only, and honoring `prefers-reduced-motion: reduce`.

## Responsive Breakpoints

- **Desktop (`>= 1280px`)**: Full asymmetric split hero, 3-pane interactive workbench (Scene Tree + 3D Viewport + Tool Inspector), 1280px max container width.
- **Tablet (`768px - 1279px`)**: Stacked hero with interactive 3D viewport below header controls; collapsible inspector drawer.
- **Mobile (`< 768px`)**: Single-column flow, minimum 44px touch targets, compact horizontal tool category scroller, full-width code blocks with one-tap copy.

## Don't

- Don't use purple-blue gradients or glassmorphism cards over noisy backgrounds.
- Don't place emojis or decorative unicode symbols in buttons, labels, headers, or docs.
- Don't invent arbitrary font sizes or spacing values outside the 4px grid and scale.
- Don't hardcode hex colors inside components; always reference semantic CSS variables.

## Iteration Guide

- To refine workbench density: adjust `--panel-padding` in `apps/web/src/app/globals.css` while preserving `tabular-nums` alignment.
- To update brand contrast: edit Tier-1 OKLCH tokens in `:root` and `.dark` inside `apps/web/src/app/globals.css`.
