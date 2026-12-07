import fs from 'node:fs';
import path from 'node:path';

export const OSM_CITY_PRESETS = {
  los_angeles_pershing: {
    name: 'Downtown Los Angeles (Pershing Square & Bunker Hill)',
    minLat: 34.0472,
    minLon: -118.2555,
    maxLat: 34.0508,
    maxLon: -118.2512,
  },
  jakarta_sudirman: {
    name: 'Jakarta Sudirman CBD (Bundaran HI)',
    minLat: -6.1965,
    minLon: 106.8205,
    maxLat: -6.1925,
    maxLon: 106.8255,
  },
  tokyo_shibuya: {
    name: 'Tokyo Shibuya Crossing & Center-Gai',
    minLat: 35.6578,
    minLon: 139.6982,
    maxLat: 35.6614,
    maxLon: 139.7026,
  },
  nyc_midtown: {
    name: 'New York Midtown (Bryant Park & 5th Ave)',
    minLat: 40.7518,
    minLon: -73.9862,
    maxLat: 40.7554,
    maxLon: -73.9812,
  },
  miami_southbeach: {
    name: 'Miami Beach Ocean Drive',
    minLat: 25.7785,
    minLon: -80.1338,
    maxLat: 25.7825,
    maxLon: -80.1292,
  },
  london_soho: {
    name: 'London Soho & Piccadilly',
    minLat: 51.5104,
    minLon: -0.1372,
    maxLat: 51.5142,
    maxLon: -0.1318,
  },
  paris_louvre: {
    name: 'Paris Rue de Rivoli & Palais-Royal',
    minLat: 48.8615,
    minLon: 2.3335,
    maxLat: 48.8652,
    maxLon: 2.3388,
  },
  singapore_marina: {
    name: 'Singapore Raffles Place & Boat Quay',
    minLat: 1.2825,
    minLon: 103.8485,
    maxLat: 1.2865,
    maxLon: 103.8535,
  },
};

function round2(n) {
  return Math.round(n * 100) / 100;
}

/**
 * Converts OpenStreetMap `map.json` or Overpass API elements into Roblox Studio
 * world coordinates (oriented building boxes + road segments + street landmarks).
 */
export function convertOsmElementsToCitySpec(
  elements,
  { scaleStudsPerMeter = 3.0, maxBuildings = 64, enterableQuota = 20 } = {}
) {
  const nodeMap = new Map();
  for (const el of elements || []) {
    if (el.type === 'node' && typeof el.lat === 'number' && typeof el.lon === 'number') {
      nodeMap.set(el.id, { lat: el.lat, lon: el.lon });
    }
  }

  let sumLat = 0;
  let sumLon = 0;
  let ptCount = 0;
  for (const pt of nodeMap.values()) {
    sumLat += pt.lat;
    sumLon += pt.lon;
    ptCount += 1;
  }
  const originLat = ptCount > 0 ? sumLat / ptCount : 0;
  const originLon = ptCount > 0 ? sumLon / ptCount : 0;
  const metersPerDegLat = 111132.92;
  const metersPerDegLon = 111412.84 * Math.cos((originLat * Math.PI) / 180);

  const project = (lat, lon) => ({
    x: (lon - originLon) * metersPerDegLon * scaleStudsPerMeter,
    z: -(lat - originLat) * metersPerDegLat * scaleStudsPerMeter,
  });

  const buildings = [];
  const roads = [];
  const roadNames = new Set();

  let minX = Infinity;
  let maxX = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;

  for (const el of elements || []) {
    if (el.type !== 'way' || !Array.isArray(el.nodes) || !el.tags) continue;
    const pts = [];
    for (const nid of el.nodes) {
      const n = nodeMap.get(nid);
      if (n) pts.push(project(n.lat, n.lon));
    }
    if (pts.length < 2) continue;

    if (el.tags.building && pts.length >= 3) {
      // Compute dominant longest-edge yaw angle for tight Oriented Bounding Box
      let longestLen = 0;
      let yawRad = 0;
      const limit = pts.length > 1 && pts[0].x === pts[pts.length - 1].x ? pts.length - 1 : pts.length;
      for (let i = 0; i < limit; i++) {
        const a = pts[i];
        const b = pts[(i + 1) % pts.length];
        const len = Math.hypot(b.x - a.x, b.z - a.z);
        if (len > longestLen) {
          longestLen = len;
          yawRad = Math.atan2(b.z - a.z, b.x - a.x);
        }
      }

      const cosA = Math.cos(-yawRad);
      const sinA = Math.sin(-yawRad);
      let uMin = Infinity;
      let uMax = -Infinity;
      let vMin = Infinity;
      let vMax = -Infinity;
      for (const p of pts) {
        const u = p.x * cosA - p.z * sinA;
        const v = p.x * sinA + p.z * cosA;
        if (u < uMin) uMin = u;
        if (u > uMax) uMax = u;
        if (v < vMin) vMin = v;
        if (v > vMax) vMax = v;
      }

      const width = Math.max(18, Math.min(260, uMax - uMin));
      const depth = Math.max(18, Math.min(260, vMax - vMin));
      const uMid = (uMin + uMax) * 0.5;
      const vMid = (vMin + vMax) * 0.5;
      const cx = uMid * Math.cos(yawRad) - vMid * Math.sin(yawRad);
      const cz = uMid * Math.sin(yawRad) + vMid * Math.cos(yawRad);

      const rawHeightM = parseFloat(el.tags.height || '');
      const rawLevels = parseFloat(el.tags['building:levels'] || '');
      let heightStuds = 42;
      if (Number.isFinite(rawHeightM) && rawHeightM > 3) {
        heightStuds = rawHeightM * 2.1;
      } else if (Number.isFinite(rawLevels) && rawLevels >= 1) {
        heightStuds = rawLevels * 9.5;
      } else {
        heightStuds = 28 + ((el.id % 5) * 14);
      }
      heightStuds = Math.max(20, Math.min(220, heightStuds));

      const bType = String(el.tags.building || 'yes');
      const bName = el.tags.name || el.tags['addr:housename'] || '';
      const area = width * depth;

      minX = Math.min(minX, cx - width * 0.5);
      maxX = Math.max(maxX, cx + width * 0.5);
      minZ = Math.min(minZ, cz - depth * 0.5);
      maxZ = Math.max(maxZ, cz + depth * 0.5);

      buildings.push({
        osmId: el.id,
        name: bName,
        buildingType: bType,
        levels: Number.isFinite(rawLevels) ? Math.round(rawLevels) : Math.max(2, Math.round(heightStuds / 10)),
        cx: round2(cx),
        cz: round2(cz),
        width: round2(width),
        depth: round2(depth),
        heightStuds: round2(heightStuds),
        yawDeg: round2((yawRad * 180) / Math.PI),
        area: round2(area),
        enterable: false,
      });
    } else if (el.tags.highway) {
      const hw = String(el.tags.highway);
      const rName = el.tags.name || '';
      if (rName) roadNames.add(rName);
      const widthStuds =
        hw === 'primary' || hw === 'trunk'
          ? 34
          : hw === 'secondary'
            ? 28
            : hw === 'tertiary' || hw === 'residential'
              ? 22
              : hw === 'service'
                ? 14
                : 12;

      for (let i = 0; i < pts.length - 1; i++) {
        const a = pts[i];
        const b = pts[i + 1];
        const segLen = Math.hypot(b.x - a.x, b.z - a.z);
        if (segLen < 6) continue;
        roads.push({
          osmId: el.id,
          name: rName,
          highway: hw,
          cx: round2((a.x + b.x) * 0.5),
          cz: round2((a.z + b.z) * 0.5),
          length: round2(segLen + widthStuds * 0.45),
          width: widthStuds,
          yawDeg: round2((Math.atan2(b.z - a.z, b.x - a.x) * 180) / Math.PI),
        });
      }
    }
  }

  buildings.sort((a, b) => b.area - a.area);
  const selectedBuildings = buildings.slice(0, maxBuildings);

  // Mark generous street-facing buildings as enterable hollow ground-floor tactical zones
  let enterableAssigned = 0;
  for (const b of selectedBuildings) {
    if (enterableAssigned >= enterableQuota) break;
    if (b.width >= 30 && b.depth >= 30) {
      b.enterable = true;
      enterableAssigned += 1;
    }
  }

  return {
    source: 'OpenStreetMap API v0.6 / Overpass',
    origin: { lat: round2(originLat), lon: round2(originLon) },
    scaleStudsPerMeter,
    bounds: {
      minX: Number.isFinite(minX) ? round2(minX) : -400,
      maxX: Number.isFinite(maxX) ? round2(maxX) : 400,
      minZ: Number.isFinite(minZ) ? round2(minZ) : -400,
      maxZ: Number.isFinite(maxZ) ? round2(maxZ) : 400,
    },
    stats: {
      nodesParsed: nodeMap.size,
      totalBuildingsExtracted: buildings.length,
      selectedBuildings: selectedBuildings.length,
      enterableBuildingsCount: enterableAssigned,
      roadSegmentsCount: roads.length,
      namedRoadsCount: roadNames.size,
    },
    namedRoads: [...roadNames],
    buildings: selectedBuildings,
    roads,
  };
}

/**
 * Queries live OpenStreetMap API for real-world city geometry and writes optional JSON snapshot.
 */
export async function fetchRealCityOsm({
  preset = 'los_angeles_pershing',
  minLat,
  minLon,
  maxLat,
  maxLon,
  scaleStudsPerMeter = 3.0,
  maxBuildings = 56,
  enterableQuota = 20,
  saveSnapshotPath,
} = {}) {
  const chosen = OSM_CITY_PRESETS[preset] || OSM_CITY_PRESETS.los_angeles_pershing;
  const sLat = typeof minLat === 'number' ? minLat : chosen.minLat;
  const wLon = typeof minLon === 'number' ? minLon : chosen.minLon;
  const nLat = typeof maxLat === 'number' ? maxLat : chosen.maxLat;
  const eLon = typeof maxLon === 'number' ? maxLon : chosen.maxLon;

  const osmUrl = `https://api.openstreetmap.org/api/0.6/map.json?bbox=${wLon},${sLat},${eLon},${nLat}`;
  const res = await fetch(osmUrl, {
    headers: { 'User-Agent': 'RoSight-MCP/2.3 (https://rosight.vercel.app)' },
  });
  if (!res.ok) {
    throw new Error(`OpenStreetMap API error (${res.status}) for bbox ${wLon},${sLat},${eLon},${nLat}`);
  }
  const payload = await res.json();
  const citySpec = convertOsmElementsToCitySpec(payload.elements || [], {
    scaleStudsPerMeter,
    maxBuildings,
    enterableQuota,
  });
  citySpec.preset = preset;
  citySpec.label = chosen.name;

  if (saveSnapshotPath) {
    const abs = path.resolve(saveSnapshotPath);
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, JSON.stringify(citySpec, null, 2), 'utf8');
    citySpec.savedSnapshotPath = abs;
  }

  return citySpec;
}

