# RoSight Brand Identity

## Summary

RoSight is a native Model Context Protocol (MCP) bridge and visual perception layer for Roblox Studio. It gives AI coding assistants direct sight of the live 3D viewport and full Roblox Studio IDE window alongside real-time editing, script authoring, playtesting, and Open Cloud publishing.

## Tone and Voice

- Direct, engineering-first, grounded in measurable facts (RTT milliseconds, exact tool counts, verified protocol behavior).
- Human and concrete: name exact APIs (`StudioCaptureService`, `ScriptEditorService`, `ChangeHistoryService`, `Open Cloud v1/v2`) rather than vague marketing adjectives.
- Zero emojis, zero exclamation-heavy hype, zero filler words.

## Logo Anatomy

The RoSight mark (`apps/web/public/logo.svg`) pairs:
1. An isometric architectural wireframe cube in stepped slate-graphite (`#E2E5EC` / `#646D7E` on dark, `#101218` / `#575D6B` on light) representing the 3D Roblox Workspace DataModel.
2. Precision corner optical aperture brackets and a central Signal Vermilion (`#FF4D2E`) targeting reticle representing real-time AI visual perception and raycast locking.

## Color System

| Semantic Role | Dark Value | Dark OKLCH | Light Value | Light OKLCH |
|---|---|---|---|---|
| Canvas | `#08090C` | `oklch(0.13 0.008 260)` | `#F7F6F2` | `oklch(0.97 0.006 85)` |
| Surface Elevated | `#101218` | `oklch(0.17 0.01 260)` | `#FFFFFF` | `oklch(1 0 0)` |
| Surface Panel | `#161922` | `oklch(0.21 0.014 260)` | `#EFECE5` | `oklch(0.94 0.008 85)` |
| Ink Primary | `#F4F5F7` | `oklch(0.97 0.004 260)` | `#101218` | `oklch(0.17 0.01 260)` |
| Ink Muted | `#949BA8` | `oklch(0.68 0.018 260)` | `#575D6B` | `oklch(0.47 0.02 260)` |
| Primary Brand Accent | `#FF4D2E` | `oklch(0.65 0.22 29)` | `#D9381E` | `oklch(0.56 0.21 29)` |
| Telemetry Connected | `#10B981` | `oklch(0.70 0.16 162)` | `#059669` | `oklch(0.59 0.15 162)` |
| Hairline Border | `rgba(255,255,255,0.08)` | `oklch(1 0 0 / 8%)` | `rgba(12,14,18,0.09)` | `oklch(0.17 0.01 260 / 9%)` |

## Typography Scale

- Display: `Space Grotesk` (`700`, `-0.035em` tracking)
- Body & UI: `Plus Jakarta Sans` (`400`, `500`, `600`)
- Code & Telemetry: `JetBrains Mono` (`400`, `500`, `font-variant-numeric: tabular-nums`)
