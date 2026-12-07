import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ensureBridgeToken, getBridgePort } from './auth.mjs';
import { getRobloxPluginsDir } from './desktop-vision.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export function getRepoRoot() {
  return path.resolve(__dirname, '..', '..', '..');
}

export function getPluginLuaSourcePath() {
  return path.join(getRepoRoot(), 'plugin', 'RoSight.lua');
}

function escapeXml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export function buildPluginRbxmx({
  outputPath = path.join(getRobloxPluginsDir(), 'RoSight.rbxmx'),
  bridgeToken = ensureBridgeToken(),
  bridgePort = getBridgePort(),
} = {}) {
  const luaPath = getPluginLuaSourcePath();
  if (!fs.existsSync(luaPath)) {
    throw new Error(`Plugin source not found: ${luaPath}`);
  }
  let luaSource = fs.readFileSync(luaPath, 'utf8');
  luaSource = luaSource
    .replace('__ROSIGHT_BRIDGE_PORT__', String(bridgePort))
    .replace('__ROSIGHT_BRIDGE_TOKEN__', bridgeToken);

  const safeSource = luaSource.includes(']]>')
    ? escapeXml(luaSource)
    : `<![CDATA[${luaSource}]]>`;

  const rbxmx = [
    '<roblox xmlns:xmime="http://www.w3.org/2005/05/xmlmime" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xsi:noNamespaceSchemaLocation="http://www.roblox.com/roblox.xsd" version="4">',
    '  <External>null</External>',
    '  <External>nil</External>',
    '  <Item class="Script" referent="RBX_ROSIGHT_PLUGIN">',
    '    <Properties>',
    '      <string name="Name">RoSight</string>',
    `      <ProtectedString name="Source">${safeSource}</ProtectedString>`,
    '    </Properties>',
    '  </Item>',
    '</roblox>',
    '',
  ].join('\n');

  const absOut = path.resolve(outputPath);
  fs.mkdirSync(path.dirname(absOut), { recursive: true });
  fs.writeFileSync(absOut, rbxmx, 'utf8');
  return { outputPath: absOut, bridgePort, bytes: Buffer.byteLength(rbxmx, 'utf8') };
}
