import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { ensureBridgeToken, getBridgePort, getBridgeTokenPath } from './auth.mjs';
import { probeRemoteBridge } from './bridge.mjs';
import { findRobloxStudioExe, getRobloxPluginsDir } from './desktop-vision.mjs';
import { buildPluginRbxmx, getRepoRoot } from './plugin-builder.mjs';

export function getAntigravityConfigPaths() {
  const home = os.homedir();
  return [
    path.join(home, '.gemini', 'config', 'mcp_config.json'),
    path.join(home, '.gemini', 'antigravity', 'mcp_config.json'),
  ];
}

export function getCliEntryPath() {
  return path.join(getRepoRoot(), 'packages', 'mcp-server', 'bin', 'rosight.mjs');
}

export function buildClientConfigSnippet(client = 'antigravity') {
  const cliPath = getCliEntryPath();
  const port = getBridgePort();
  const stdioEntry = {
    command: 'node',
    args: [cliPath, 'stdio'],
    env: {
      ROSIGHT_BRIDGE_PORT: String(port),
    },
  };

  switch (client.toLowerCase()) {
    case 'http':
      return {
        mcpServers: {
          rosight: {
            url: `http://127.0.0.1:${port}/mcp`,
          },
        },
      };
    case 'vscode':
      return {
        servers: {
          rosight: {
            type: 'stdio',
            ...stdioEntry,
          },
        },
      };
    case 'codex':
      return [
        '[mcp_servers.rosight]',
        'command = "node"',
        `args = ["${cliPath.replace(/\\/g, '\\\\')}", "stdio"]`,
        '',
        '[mcp_servers.rosight.env]',
        `ROSIGHT_BRIDGE_PORT = "${port}"`,
      ].join('\n');
    case 'claude-code':
      return `claude mcp add rosight -- node "${cliPath}" stdio`;
    case 'antigravity':
    case 'claude-desktop':
    case 'cursor':
    case 'windsurf':
    default:
      return {
        mcpServers: {
          rosight: stdioEntry,
        },
      };
  }
}

export function installAntigravityConfigs() {
  const cliPath = getCliEntryPath();
  const port = getBridgePort();
  const entry = {
    command: 'node',
    args: [cliPath, 'stdio'],
    env: {
      ROSIGHT_BRIDGE_PORT: String(port),
    },
  };

  const updated = [];
  for (const cfgPath of getAntigravityConfigPaths()) {
    fs.mkdirSync(path.dirname(cfgPath), { recursive: true });
    let parsed = { mcpServers: {} };
    if (fs.existsSync(cfgPath)) {
      const raw = fs.readFileSync(cfgPath, 'utf8').trim();
      if (raw) {
        parsed = JSON.parse(raw);
      }
    }
    if (!parsed.mcpServers || typeof parsed.mcpServers !== 'object') {
      parsed.mcpServers = {};
    }
    parsed.mcpServers.rosight = entry;
    fs.writeFileSync(cfgPath, JSON.stringify(parsed, null, 2) + '\n', 'utf8');
    updated.push(cfgPath);
  }
  return updated;
}

export function runInstall() {
  const token = ensureBridgeToken();
  const port = getBridgePort();
  const pluginResult = buildPluginRbxmx({
    bridgeToken: token,
    bridgePort: port,
  });
  const mcpConfigs = installAntigravityConfigs();
  const studioExe = findRobloxStudioExe();

  return {
    ok: true,
    pluginInstalled: pluginResult.outputPath,
    pluginBytes: pluginResult.bytes,
    bridgePort: port,
    tokenPath: getBridgeTokenPath(),
    mcpConfigsUpdated: mcpConfigs,
    robloxStudioExe: studioExe,
  };
}

export async function runDoctor() {
  const studioExe = findRobloxStudioExe();
  const pluginPath = path.join(getRobloxPluginsDir(), 'RoSight.rbxmx');
  const tokenPath = getBridgeTokenPath();
  const port = getBridgePort();
  const bridgeHealth = await probeRemoteBridge(port);

  const antigravityStatus = getAntigravityConfigPaths().map((cfgPath) => {
    if (!fs.existsSync(cfgPath)) {
      return { path: cfgPath, exists: false, registered: false };
    }
    try {
      const data = JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
      return {
        path: cfgPath,
        exists: true,
        registered: Boolean(data?.mcpServers?.rosight),
      };
    } catch {
      return { path: cfgPath, exists: true, registered: false };
    }
  });

  return {
    ok: Boolean(studioExe && fs.existsSync(pluginPath) && fs.existsSync(tokenPath) && antigravityStatus.every((a) => a.registered)),
    nodeVersion: process.version,
    platform: process.platform,
    robloxStudioFound: Boolean(studioExe),
    robloxStudioExe: studioExe,
    pluginExists: fs.existsSync(pluginPath),
    pluginPath,
    tokenExists: fs.existsSync(tokenPath),
    tokenPath,
    bridgePort: port,
    bridgeRunning: Boolean(bridgeHealth),
    bridgeConnectedSessions: bridgeHealth?.sessions?.length || 0,
    antigravityConfigs: antigravityStatus,
  };
}
