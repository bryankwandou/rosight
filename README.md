# RoSight

Native real-time Model Context Protocol (MCP) server, dual-layer visual perception bridge, and interactive 3D spatial workbench for Roblox Studio.

Live Showcase & Streamable HTTP MCP: https://rosight.vercel.app

## Capabilities

- **42 Production MCP Tools** across 6 categories: Vision & Spatial, Hierarchy & Selection, 3D World & Terrain, Script IDE & Luau, Playtest & Lifecycle, and RBXMX Export & Open Cloud v1/v2.
- **Dual-Layer Visual Perception**:
  - `studio_capture_viewport`: Captures raw PNG viewport buffers inside Roblox Studio via `StudioCaptureService:CaptureScreenshot()` (with automatic Win32 window capture fallback) and returns native MCP `image` blocks.
  - `studio_capture_window`: Captures the full Roblox Studio IDE desktop window (3D Viewport, Explorer, Properties, Output, Ribbon, RoSight telemetry widget) via Win32 `PrintWindow` / `CopyFromScreen`.
  - `studio_capture_multiview`: Orbits around any target `Model` or `BasePart` for multi-angle visual verification.
  - `studio_spatial_scan`: Projects visible `BasePart` bounds through `CurrentCamera:WorldToViewportPoint` and casts a screen raycast grid.
- **Shared-Broker Multi-AI Architecture**: Runs an authenticated loopback bridge on `127.0.0.1:44755` (`X-RoSight-Token`). Additional MCP `stdio` clients (Antigravity, Claude Desktop, Cursor, Codex CLI) automatically promote to proxy mode so multiple AI sessions can share one live Roblox Studio instance without `EADDRINUSE` conflicts.
- **Native Studio API Integration**:
  - `ChangeHistoryService:TryBeginRecording` / `FinishRecording` on every world, terrain, lighting, CSG, and script mutation for clean Ctrl+Z Undo.
  - `ScriptEditorService:GetEditorSource` / `UpdateSourceAsync` / `OpenScriptDocumentAsync` for safe live Luau editing without closing editor tabs.
  - `GeometryService` CSG Union, Subtract, Separate operations.
  - Bi-directional `.server.luau` / `.client.luau` / `.luau` filesystem sync.
  - Open Cloud v1/v2 asset upload, place publishing, universe operations, and DataStore v2 inspection.

## Quick Setup

1. Install dependencies inside `packages/mcp-server`:

```bash
cd packages/mcp-server
npm install
```

2. Install the Roblox Studio plugin (`RoSight.rbxmx` into `%LOCALAPPDATA%\Roblox\Plugins`) and register `rosight` in Antigravity MCP configuration:

```bash
node packages/mcp-server/bin/rosight.mjs install
node packages/mcp-server/bin/rosight.mjs doctor
```

3. Open Roblox Studio on your place (or `examples/rosight-sandbox.rbxlx`). Approve the one-time localhost HTTP permission prompt for `127.0.0.1:44755` if prompted.

4. Optional: Set `ROBLOX_OPEN_CLOUD_API_KEY` in your environment when using `cloud_upload_asset`, `cloud_publish_place`, `cloud_universe_ops`, or `cloud_datastore_ops`.

## Client Configurations

### Antigravity / Claude Desktop / Cursor / Windsurf (`stdio`)

```json
{
  "mcpServers": {
    "rosight": {
      "command": "node",
      "args": [
        "E:\\000VSCODE PROJECT MULAI DARI DESEMBER 2025\\rosight\\packages\\mcp-server\\bin\\rosight.mjs",
        "stdio"
      ],
      "env": {
        "ROSIGHT_BRIDGE_PORT": "44755"
      }
    }
  }
}
```

### Streamable HTTP MCP (`/mcp`)

Start the standalone bridge daemon:

```bash
node packages/mcp-server/bin/rosight.mjs bridge
```

Then connect any HTTP-capable MCP client to `http://127.0.0.1:44755/mcp`.

## Repository Layout

- `packages/mcp-server/`: MCP `stdio` + Streamable HTTP server, shared loopback broker, Win32 desktop vision helper, `.rbxmx` XML serializer/parser, Open Cloud v1/v2 client, and automated test suite.
- `plugin/RoSight.lua`: Companion Roblox Studio plugin with pure-Luau base64 buffer encoding, typed DataModel codec, dockable telemetry widget, and HTTP long-poll runtime.
- `examples/rosight-sandbox.rbxlx`: Minimal editable starter place for instant calibration.
- `apps/web/`: Next.js App Router showcase, interactive Three.js 3D Spatial Workbench, 42-tool explorer, multi-language UI (`EN` / `ID` / `JA`), and Streamable HTTP `/mcp` endpoint.

## Verification

```bash
node --test packages/mcp-server/test/mcp-protocol.test.mjs
node packages/mcp-server/bin/rosight.mjs doctor
```

## License

MIT
