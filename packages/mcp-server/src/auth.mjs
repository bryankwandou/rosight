import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export function getStateDir() {
  return process.env.ROSIGHT_HOME || path.join(os.homedir(), '.rosight');
}

export function getBridgeTokenPath() {
  return path.join(getStateDir(), 'bridge-token');
}

export function getBridgePort() {
  const parsed = Number.parseInt(process.env.ROSIGHT_BRIDGE_PORT || '44755', 10);
  if (Number.isFinite(parsed) && parsed > 0 && parsed < 65536) {
    return parsed;
  }
  return 44755;
}

export function ensureBridgeToken() {
  if (process.env.ROSIGHT_BRIDGE_TOKEN && process.env.ROSIGHT_BRIDGE_TOKEN.trim().length >= 16) {
    return process.env.ROSIGHT_BRIDGE_TOKEN.trim();
  }
  const stateDir = getStateDir();
  const tokenPath = getBridgeTokenPath();
  fs.mkdirSync(stateDir, { recursive: true });
  if (fs.existsSync(tokenPath)) {
    const existing = fs.readFileSync(tokenPath, 'utf8').trim();
    if (existing.length >= 16) {
      return existing;
    }
  }
  const fresh = crypto.randomBytes(32).toString('hex');
  fs.writeFileSync(tokenPath, fresh + '\n', { encoding: 'utf8', mode: 0o600 });
  return fresh;
}

export function verifyRequestToken(headers, expectedToken) {
  const headerVal = headers['x-rosight-token'] || headers['X-RoSight-Token'];
  const token = Array.isArray(headerVal) ? headerVal[0] : headerVal;
  if (!token || typeof token !== 'string' || !expectedToken) {
    return false;
  }
  const a = Buffer.from(token.trim(), 'utf8');
  const b = Buffer.from(expectedToken, 'utf8');
  if (a.length !== b.length) {
    return false;
  }
  return crypto.timingSafeEqual(a, b);
}
