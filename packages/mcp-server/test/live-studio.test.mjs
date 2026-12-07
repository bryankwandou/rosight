import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { getBridgePort } from '../src/auth.mjs';
import { probeRemoteBridge } from '../src/bridge.mjs';
import { launchOrFocusStudio } from '../src/desktop-vision.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..', '..', '..');
const CLI_PATH = path.join(REPO_ROOT, 'packages', 'mcp-server', 'bin', 'rosight.mjs');
const PLACE_PATH = path.join(REPO_ROOT, 'examples', 'rosight-sandbox.rbxlx');
const EVIDENCE_DIR = path.join(REPO_ROOT, 'apps', 'web', 'public', 'evidence');
const EXPORT_PATH = path.join(REPO_ROOT, 'examples', 'exported-observatory.rbxmx');

async function main() {
  fs.mkdirSync(EVIDENCE_DIR, { recursive: true });
  const port = getBridgePort();

  const client = new Client({ name: 'rosight-live-verifier', version: '1.0.0' });
  const transport = new StdioClientTransport({
    command: 'node',
    args: [CLI_PATH, 'stdio'],
    env: process.env,
  });

  await client.connect(transport);
  console.log('[1/10] MCP stdio client connected to RoSight bridge on port', port);

  let health = await probeRemoteBridge(port);
  if (!health?.connected) {
    console.log('[2/10] No active Roblox Studio session yet — launching RobloxStudioBeta.exe on sandbox place...');
    const launch = await launchOrFocusStudio({ placePath: PLACE_PATH });
    console.log('       Launched PID:', launch.pid);

    const deadline = Date.now() + 90_000;
    while (Date.now() < deadline) {
      await new Promise((r) => setTimeout(r, 2000));
      health = await probeRemoteBridge(port);
      if (health?.connected) break;
    }
  } else {
    console.log('[2/10] Active Roblox Studio session already connected!');
  }

  assert.ok(health && health.connected, 'Timed out waiting for Roblox Studio plugin RoSight.rbxmx to connect');
  console.log('       Connected Studio session:', JSON.stringify(health.sessions[0]));

  const call = async (name, args = {}) => {
    const res = await client.callTool({ name, arguments: args });
    assert.ok(!res.isError, `Tool ${name} returned error: ${JSON.stringify(res)}`);
    return res;
  };

  // 3. Build RoSight Calibration Observatory inside Workspace
  const buildRes = await call('studio_build_composite', {
    parentPath: 'game.Workspace',
    modelName: 'RoSightObservatory',
    origin: { x: 0, y: 0, z: 0 },
    primaryPartName: 'BeaconCore',
    nodes: [
      {
        className: 'Part',
        name: 'PlinthBase',
        properties: {
          Size: { x: 24, y: 2, z: 24 },
          Position: { x: 0, y: 1, z: 0 },
          Color: '#161922',
          Material: 'Enum.Material.SmoothPlastic',
        },
      },
      {
        className: 'Part',
        name: 'PlinthStep',
        properties: {
          Size: { x: 16, y: 1.5, z: 16 },
          Position: { x: 0, y: 2.75, z: 0 },
          Color: '#232836',
          Material: 'Enum.Material.Metal',
        },
      },
      {
        className: 'Part',
        name: 'PillarNorthWest',
        properties: {
          Size: { x: 2, y: 12, z: 2 },
          Position: { x: -6, y: 9.5, z: -6 },
          Color: '#E2E5EC',
          Material: 'Enum.Material.Metal',
        },
      },
      {
        className: 'Part',
        name: 'PillarNorthEast',
        properties: {
          Size: { x: 2, y: 12, z: 2 },
          Position: { x: 6, y: 9.5, z: -6 },
          Color: '#E2E5EC',
          Material: 'Enum.Material.Metal',
        },
      },
      {
        className: 'Part',
        name: 'PillarSouthWest',
        properties: {
          Size: { x: 2, y: 12, z: 2 },
          Position: { x: -6, y: 9.5, z: 6 },
          Color: '#E2E5EC',
          Material: 'Enum.Material.Metal',
        },
      },
      {
        className: 'Part',
        name: 'PillarSouthEast',
        properties: {
          Size: { x: 2, y: 12, z: 2 },
          Position: { x: 6, y: 9.5, z: 6 },
          Color: '#E2E5EC',
          Material: 'Enum.Material.Metal',
        },
      },
      {
        className: 'Part',
        name: 'BeaconCore',
        properties: {
          Size: { x: 4.5, y: 4.5, z: 4.5 },
          CFrame: { x: 0, y: 11, z: 0, rotationDeg: { x: 35, y: 45, z: 15 } },
          Color: '#FF4D2E',
          Material: 'Enum.Material.Neon',
        },
        children: [
          {
            className: 'PointLight',
            name: 'BeaconGlow',
            properties: {
              Color: '#FF4D2E',
              Brightness: 3.5,
              Range: 36,
              Shadows: true,
            },
          },
        ],
      },
      {
        className: 'Part',
        name: 'TelemetryBoard',
        properties: {
          Size: { x: 10, y: 4, z: 0.6 },
          Position: { x: 0, y: 5.5, z: 7.8 },
          Color: '#0A0C10',
          Material: 'Enum.Material.Glass',
        },
        children: [
          {
            className: 'SurfaceGui',
            name: 'BoardSurface',
            properties: {
              Face: 'Enum.NormalId.Front',
              LightInfluence: 0,
            },
            children: [
              {
                className: 'TextLabel',
                name: 'StatusText',
                properties: {
                  Size: { xs: 1, xo: 0, ys: 1, yo: 0 },
                  BackgroundColor3: '#08090C',
                  TextColor3: '#FF4D2E',
                  TextScaled: true,
                  Font: 'Enum.Font.Code',
                  Text: 'ROSIGHT MCP // LIVE STUDIO TELEMETRY',
                },
              },
            ],
          },
        ],
      },
    ],
  });
  console.log('[3/10] Built RoSightObservatory:', buildRes.content[0].text);

  // 4. Configure golden-hour lighting
  await call('studio_configure_lighting', {
    clockTime: 16.5,
    brightness: 2.6,
    globalShadows: true,
    atmosphere: { Density: 0.28, Offset: 0.1 },
    bloom: { Enabled: true, Intensity: 0.35, Size: 18, Threshold: 1.1 },
  });
  console.log('[4/10] Lighting configured');

  // 5. Write & verify Luau script
  const beaconLua = [
    '-- RoSight Live Observatory Beacon Controller',
    'local RunService = game:GetService("RunService")',
    'local obs = workspace:WaitForChild("RoSightObservatory")',
    'local core = obs:WaitForChild("BeaconCore")',
    '',
    'local angle = 0',
    'RunService.Heartbeat:Connect(function(dt)',
    '  angle += dt * 0.9',
    '  core.CFrame = CFrame.new(0, 11 + math.sin(angle * 2) * 0.6, 0) * CFrame.Angles(0.61, angle, 0.26)',
    'end)',
    '',
  ].join('\n');

  await call('studio_write_script', {
    path: 'game.ServerScriptService.RoSightBeaconSpin',
    className: 'Script',
    source: beaconLua,
  });
  const readBack = await call('studio_read_script', {
    path: 'game.ServerScriptService.RoSightBeaconSpin',
  });
  assert.match(readBack.content[0].text, /RoSightBeaconSpin|RoSightObservatory/);
  console.log('[5/10] Script written and read back cleanly');

  // 6. Frame observatory with camera
  await call('studio_set_camera', {
    focusPath: 'game.Workspace.RoSightObservatory',
    angle: 'iso',
    distanceMultiplier: 1.65,
  });
  await new Promise((r) => setTimeout(r, 400));
  console.log('[6/10] Camera framed on RoSightObservatory');

  // 7. Capture 3D viewport PNG
  const vpOut = path.join(EVIDENCE_DIR, 'studio-viewport-live.png');
  const vpCap = await call('studio_capture_viewport', { saveToPath: vpOut });
  const vpMeta = JSON.parse(vpCap.content.find((c) => c.type === 'text').text);
  assert.ok(fs.existsSync(vpOut) && fs.statSync(vpOut).size > 5000, 'Viewport PNG too small or missing');
  console.log('[7/10] Viewport PNG captured:', vpMeta.captureSource, vpMeta.bytes, 'bytes ->', vpOut);

  // 8. Capture full Studio desktop IDE window PNG
  const winOut = path.join(EVIDENCE_DIR, 'studio-window-live.png');
  const winCap = await call('studio_capture_window', { region: 'full', maxWidth: 1440, saveToPath: winOut });
  const winMeta = JSON.parse(winCap.content.find((c) => c.type === 'text').text);
  assert.ok(fs.existsSync(winOut) && fs.statSync(winOut).size > 10000, 'Window PNG too small or missing');
  console.log('[8/10] Studio Window PNG captured:', winMeta.width + 'x' + winMeta.height, 'title:', winMeta.windowTitle);

  // 9. Spatial scan + RBXMX export
  const scanRes = await call('studio_spatial_scan', {
    rootPath: 'game.Workspace.RoSightObservatory',
    raycastGrid: 3,
  });
  const scanData = JSON.parse(scanRes.content[0].text);
  assert.ok(scanData.visiblePartCount >= 5, `Expected >=5 visible parts, got ${scanData.visiblePartCount}`);

  await call('studio_export_rbxmx', {
    path: 'game.Workspace.RoSightObservatory',
    outputPath: EXPORT_PATH,
  });
  assert.ok(fs.existsSync(EXPORT_PATH) && fs.statSync(EXPORT_PATH).size > 500);
  console.log('[9/10] Spatial scan & RBXMX export verified. Visible parts:', scanData.visiblePartCount);

  // 10. Console output + final status
  const statusFinal = await call('studio_get_status', {});
  const consoleRes = await call('studio_get_console_output', { limit: 25 });
  console.log('[10/10] Final status:', statusFinal.content[0].text);
  console.log('        Console sample length:', consoleRes.content[0].text.length);

  await client.close();
}

main().catch((err) => {
  console.error('LIVE STUDIO VERIFICATION FAILED:', err);
  process.exit(1);
});
