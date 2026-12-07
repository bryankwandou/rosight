import fs from 'node:fs';
import path from 'node:path';

const OPEN_CLOUD_BASE = 'https://apis.roblox.com';

function resolveApiKey(explicitKey) {
  const key = explicitKey || process.env.ROBLOX_OPEN_CLOUD_API_KEY || '';
  if (!key || !key.trim()) {
    throw new Error(
      'Missing ROBLOX_OPEN_CLOUD_API_KEY. Set the ROBLOX_OPEN_CLOUD_API_KEY environment variable with an Open Cloud key from create.roblox.com/credentials.'
    );
  }
  return key.trim();
}

function guessMimeType(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  if (ext === '.png') return 'image/png';
  if (ext === '.jpg' || ext === '.jpeg') return 'image/jpeg';
  if (ext === '.mp3') return 'audio/mpeg';
  if (ext === '.ogg') return 'audio/ogg';
  if (ext === '.fbx' || ext === '.gltf' || ext === '.glb') return 'model/fbx';
  if (ext === '.rbxm' || ext === '.rbxmx' || ext === '.rbxl' || ext === '.rbxlx') {
    return 'application/octet-stream';
  }
  return 'application/octet-stream';
}

export async function uploadAsset({
  filePath,
  assetType,
  displayName,
  description = '',
  creatorUserId,
  creatorGroupId,
  expectedPrice = 0,
  pollOperation = true,
  apiKey,
}) {
  const key = resolveApiKey(apiKey);
  const absPath = path.resolve(filePath);
  if (!fs.existsSync(absPath)) {
    throw new Error(`Asset file does not exist: ${absPath}`);
  }
  if (!creatorUserId && !creatorGroupId) {
    throw new Error('Either creatorUserId or creatorGroupId is required for asset upload.');
  }

  const fileBytes = fs.readFileSync(absPath);
  const creationContext = {
    creator: creatorGroupId
      ? { groupId: String(creatorGroupId) }
      : { userId: String(creatorUserId) },
  };
  if (expectedPrice > 0) {
    creationContext.expectedPrice = expectedPrice;
  }

  const requestMeta = {
    assetType,
    displayName,
    description,
    creationContext,
  };

  const form = new FormData();
  form.append('request', JSON.stringify(requestMeta));
  form.append(
    'fileContent',
    new Blob([fileBytes], { type: guessMimeType(absPath) }),
    path.basename(absPath)
  );

  const response = await fetch(`${OPEN_CLOUD_BASE}/assets/v1/assets`, {
    method: 'POST',
    headers: { 'x-api-key': key },
    body: form,
  });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(
      `Open Cloud uploadAsset failed (${response.status}): ${JSON.stringify(payload)}`
    );
  }

  if (!pollOperation || !payload.path) {
    return payload;
  }

  const opId = payload.path.replace(/^operations\//, '');
  const deadline = Date.now() + 30_000;
  let latest = payload;
  while (Date.now() < deadline) {
    await new Promise((r) => setTimeout(r, 1500));
    const opResp = await fetch(`${OPEN_CLOUD_BASE}/assets/v1/operations/${opId}`, {
      headers: { 'x-api-key': key },
    });
    latest = await opResp.json().catch(() => latest);
    if (latest.done) {
      return latest;
    }
  }
  return latest;
}

export async function publishPlace({
  universeId,
  placeId,
  filePath,
  versionType = 'Published',
  apiKey,
}) {
  const key = resolveApiKey(apiKey);
  const absPath = path.resolve(filePath);
  if (!fs.existsSync(absPath)) {
    throw new Error(`Place file does not exist: ${absPath}`);
  }
  const ext = path.extname(absPath).toLowerCase();
  const contentType = ext === '.rbxlx' ? 'application/xml' : 'application/octet-stream';
  const bytes = fs.readFileSync(absPath);

  const url = `${OPEN_CLOUD_BASE}/universes/v1/${encodeURIComponent(
    String(universeId)
  )}/places/${encodeURIComponent(String(placeId))}/versions?versionType=${encodeURIComponent(
    versionType
  )}`;

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'x-api-key': key,
      'Content-Type': contentType,
    },
    body: bytes,
  });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(
      `Open Cloud publishPlace failed (${response.status}): ${JSON.stringify(payload)}`
    );
  }
  return payload;
}

export async function universeOps({ action, universeId, patch, apiKey }) {
  const key = resolveApiKey(apiKey);
  const base = `${OPEN_CLOUD_BASE}/cloud/v2/universes/${encodeURIComponent(String(universeId))}`;

  if (action === 'get') {
    const r = await fetch(base, { headers: { 'x-api-key': key } });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(`universe get failed (${r.status}): ${JSON.stringify(d)}`);
    return d;
  }

  if (action === 'update') {
    const updateMask = Object.keys(patch || {}).join(',');
    const url = updateMask ? `${base}?updateMask=${encodeURIComponent(updateMask)}` : base;
    const r = await fetch(url, {
      method: 'PATCH',
      headers: {
        'x-api-key': key,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(patch || {}),
    });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(`universe update failed (${r.status}): ${JSON.stringify(d)}`);
    return d;
  }

  if (action === 'restart_servers') {
    const r = await fetch(`${base}:restartServers`, {
      method: 'POST',
      headers: {
        'x-api-key': key,
        'Content-Type': 'application/json',
      },
      body: '{}',
    });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(`universe restart_servers failed (${r.status}): ${JSON.stringify(d)}`);
    return d;
  }

  throw new Error(`Unsupported universeOps action: ${action}`);
}

export async function datastoreOps({
  action,
  universeId,
  datastoreName,
  scope = 'global',
  entryKey,
  value,
  maxPageSize = 25,
  apiKey,
}) {
  const key = resolveApiKey(apiKey);
  const dsBase = `${OPEN_CLOUD_BASE}/cloud/v2/universes/${encodeURIComponent(
    String(universeId)
  )}/data-stores/${encodeURIComponent(datastoreName)}/scopes/${encodeURIComponent(
    scope
  )}/entries`;

  if (action === 'list') {
    const r = await fetch(`${dsBase}?maxPageSize=${maxPageSize}`, {
      headers: { 'x-api-key': key },
    });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(`datastore list failed (${r.status}): ${JSON.stringify(d)}`);
    return d;
  }

  if (!entryKey) {
    throw new Error('entryKey is required for get, set, and delete datastore operations.');
  }
  const entryUrl = `${dsBase}/${encodeURIComponent(entryKey)}`;

  if (action === 'get') {
    const r = await fetch(entryUrl, { headers: { 'x-api-key': key } });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(`datastore get failed (${r.status}): ${JSON.stringify(d)}`);
    return d;
  }

  if (action === 'set') {
    const r = await fetch(`${entryUrl}?allowMissing=true`, {
      method: 'PATCH',
      headers: {
        'x-api-key': key,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ value }),
    });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(`datastore set failed (${r.status}): ${JSON.stringify(d)}`);
    return d;
  }

  if (action === 'delete') {
    const r = await fetch(entryUrl, {
      method: 'DELETE',
      headers: { 'x-api-key': key },
    });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(`datastore delete failed (${r.status}): ${JSON.stringify(d)}`);
    return { deleted: true, entryKey, response: d };
  }

  throw new Error(`Unsupported datastoreOps action: ${action}`);
}
