'use client';

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { DICTIONARIES, type Dictionary, type Locale } from '@/lib/i18n';

export type LightingPreset = 'golden_hour' | 'midnight_lab' | 'studio_daylight';

export interface ScenePart {
  id: string;
  name: string;
  className: string;
  path: string;
  position: [number, number, number];
  size: [number, number, number];
  color: string;
  material: 'SmoothPlastic' | 'Metal' | 'Neon' | 'Glass';
  rotationDeg?: [number, number, number];
}

export interface BridgeHealth {
  reachable: boolean;
  connected: boolean;
  placeName: string | null;
  mode: string | null;
  latencyMs: number | null;
  sessionsCount: number;
}

export interface ConsoleEntry {
  id: string;
  level: 'Output' | 'Info' | 'Warning';
  message: string;
}

const INITIAL_PARTS: ScenePart[] = [
  {
    id: 'plinth-base',
    name: 'PlinthBase',
    className: 'Part',
    path: 'game.Workspace.RoSightObservatory.PlinthBase',
    position: [0, 0.5, 0],
    size: [14, 1, 14],
    color: '#1A1F2B',
    material: 'SmoothPlastic',
  },
  {
    id: 'plinth-step',
    name: 'PlinthStep',
    className: 'Part',
    path: 'game.Workspace.RoSightObservatory.PlinthStep',
    position: [0, 1.35, 0],
    size: [9.5, 0.7, 9.5],
    color: '#2A3142',
    material: 'Metal',
  },
  {
    id: 'pillar-nw',
    name: 'PillarNorthWest',
    className: 'Part',
    path: 'game.Workspace.RoSightObservatory.PillarNorthWest',
    position: [-3.4, 4.7, -3.4],
    size: [1, 6, 1],
    color: '#D9DEE8',
    material: 'Metal',
  },
  {
    id: 'pillar-ne',
    name: 'PillarNorthEast',
    className: 'Part',
    path: 'game.Workspace.RoSightObservatory.PillarNorthEast',
    position: [3.4, 4.7, -3.4],
    size: [1, 6, 1],
    color: '#D9DEE8',
    material: 'Metal',
  },
  {
    id: 'pillar-sw',
    name: 'PillarSouthWest',
    className: 'Part',
    path: 'game.Workspace.RoSightObservatory.PillarSouthWest',
    position: [-3.4, 4.7, 3.4],
    size: [1, 6, 1],
    color: '#D9DEE8',
    material: 'Metal',
  },
  {
    id: 'pillar-se',
    name: 'PillarSouthEast',
    className: 'Part',
    path: 'game.Workspace.RoSightObservatory.PillarSouthEast',
    position: [3.4, 4.7, 3.4],
    size: [1, 6, 1],
    color: '#D9DEE8',
    material: 'Metal',
  },
  {
    id: 'beacon-core',
    name: 'BeaconCore',
    className: 'Part',
    path: 'game.Workspace.RoSightObservatory.BeaconCore',
    position: [0, 5.4, 0],
    size: [2.4, 2.4, 2.4],
    color: '#FF4D2E',
    material: 'Neon',
    rotationDeg: [35, 45, 15],
  },
  {
    id: 'telemetry-board',
    name: 'TelemetryBoard',
    className: 'Part',
    path: 'game.Workspace.RoSightObservatory.TelemetryBoard',
    position: [0, 2.8, 4.5],
    size: [5.6, 2.1, 0.35],
    color: '#11151E',
    material: 'Glass',
  },
];

interface AppContextValue {
  theme: 'dark' | 'light';
  toggleTheme: () => void;
  locale: Locale;
  setLocale: (loc: Locale) => void;
  t: Dictionary;
  bridge: BridgeHealth;
  parts: ScenePart[];
  lighting: LightingPreset;
  terrainRing: boolean;
  selectedPartId: string;
  setSelectedPartId: (id: string) => void;
  lastRpc: string;
  consoleLogs: ConsoleEntry[];
  capturedPng: string | null;
  registerCaptureFn: (fn: (() => string | null) | null) => void;
  spawnSignalPart: () => void;
  setLightingPreset: (preset: LightingPreset) => void;
  toggleTerrainRing: () => void;
  triggerCapture: () => string | null;
  triggerSpatialScan: () => void;
  resetObservatory: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [locale, setLocale] = useState<Locale>('en');
  const [parts, setParts] = useState<ScenePart[]>(INITIAL_PARTS);
  const [lighting, setLighting] = useState<LightingPreset>('golden_hour');
  const [terrainRing, setTerrainRing] = useState<boolean>(true);
  const [selectedPartId, setSelectedPartId] = useState<string>('beacon-core');
  const [capturedPng, setCapturedPng] = useState<string | null>(null);
  const [lastRpc, setLastRpc] = useState<string>(
    JSON.stringify(
      {
        jsonrpc: '2.0',
        id: 1,
        method: 'tools/call',
        params: {
          name: 'studio_build_composite',
          arguments: { modelName: 'RoSightObservatory', parentPath: 'game.Workspace' },
        },
      },
      null,
      2
    )
  );
  const [consoleLogs, setConsoleLogs] = useState<ConsoleEntry[]>([
    { id: 'log-1', level: 'Info', message: '[RoSight] Spatial WebGL viewport initialized (42 MCP tools loaded).' },
    { id: 'log-2', level: 'Output', message: '[RoSight] Built RoSightObservatory (8 instances, Undo recording committed).' },
  ]);
  const [bridge, setBridge] = useState<BridgeHealth>({
    reachable: false,
    connected: false,
    placeName: null,
    mode: null,
    latencyMs: null,
    sessionsCount: 0,
  });

  const captureFnRef = useRef<(() => string | null) | null>(null);
  const spawnCounterRef = useRef(1);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme]);

  useEffect(() => {
    const isLocalHost =
      typeof window !== 'undefined' &&
      (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');
    if (!isLocalHost) {
      return;
    }

    let cancelled = false;
    const pollBridge = async () => {
      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 1200);
        const res = await fetch('http://127.0.0.1:44755/health', { signal: controller.signal });
        clearTimeout(timer);
        if (!res.ok) throw new Error('offline');
        const data = await res.json();
        if (!cancelled && data?.service === 'rosight-bridge') {
          const active = Array.isArray(data.sessions) && data.sessions[0] ? data.sessions[0] : null;
          setBridge({
            reachable: true,
            connected: Boolean(data.connected),
            placeName: active?.placeName || null,
            mode: active?.mode || null,
            latencyMs: typeof active?.lastLatencyMs === 'number' ? active.lastLatencyMs : null,
            sessionsCount: Array.isArray(data.sessions) ? data.sessions.length : 0,
          });
        }
      } catch {
        if (!cancelled) {
          setBridge({
            reachable: false,
            connected: false,
            placeName: null,
            mode: null,
            latencyMs: null,
            sessionsCount: 0,
          });
        }
      }
    };
    pollBridge();
    const interval = setInterval(pollBridge, 6000);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, []);

  const appendLog = useCallback((level: ConsoleEntry['level'], message: string) => {
    setConsoleLogs((prev) => [
      ...prev.slice(-18),
      { id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, level, message },
    ]);
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const registerCaptureFn = useCallback((fn: (() => string | null) | null) => {
    captureFnRef.current = fn;
  }, []);

  const spawnSignalPart = useCallback(() => {
    const idx = spawnCounterRef.current++;
    const angle = (idx * 52 * Math.PI) / 180;
    const radius = 5.4 + (idx % 3) * 1.4;
    const x = Math.round(Math.cos(angle) * radius * 10) / 10;
    const z = Math.round(Math.sin(angle) * radius * 10) / 10;
    const y = 1.6 + (idx % 3) * 0.9;
    const id = `signal-${idx}`;
    const name = `SignalNode_${idx}`;
    const newPart: ScenePart = {
      id,
      name,
      className: 'Part',
      path: `game.Workspace.RoSightObservatory.${name}`,
      position: [x, y, z],
      size: [1.4, 1.4, 1.4],
      color: idx % 2 === 0 ? '#10B981' : '#FF4D2E',
      material: 'Neon',
      rotationDeg: [0, Math.round((angle * 180) / Math.PI), 0],
    };
    setParts((prev) => [...prev, newPart]);
    setSelectedPartId(id);
    setLastRpc(
      JSON.stringify(
        {
          jsonrpc: '2.0',
          id: idx + 10,
          method: 'tools/call',
          params: {
            name: 'studio_create_instance',
            arguments: {
              className: 'Part',
              parentPath: 'game.Workspace.RoSightObservatory',
              name,
              properties: { Position: { x, y, z }, Size: { x: 1.4, y: 1.4, z: 1.4 }, Color: newPart.color, Material: 'Enum.Material.Neon' },
            },
          },
        },
        null,
        2
      )
    );
    appendLog('Output', `[MCP] studio_create_instance -> ${newPart.path} @ (${x}, ${y}, ${z})`);
  }, [appendLog]);

  const setLightingPreset = useCallback(
    (preset: LightingPreset) => {
      setLighting(preset);
      const clockTime = preset === 'golden_hour' ? 16.5 : preset === 'midnight_lab' ? 23.0 : 12.5;
      setLastRpc(
        JSON.stringify(
          {
            jsonrpc: '2.0',
            id: 21,
            method: 'tools/call',
            params: {
              name: 'studio_configure_lighting',
              arguments: { clockTime, globalShadows: true, brightness: preset === 'midnight_lab' ? 1.4 : 2.6 },
            },
          },
          null,
          2
        )
      );
      appendLog('Info', `[MCP] studio_configure_lighting -> ClockTime=${clockTime}`);
    },
    [appendLog]
  );

  const toggleTerrainRing = useCallback(() => {
    setTerrainRing((prev) => {
      const next = !prev;
      setLastRpc(
        JSON.stringify(
          {
            jsonrpc: '2.0',
            id: 31,
            method: 'tools/call',
            params: {
              name: 'studio_edit_terrain',
              arguments: {
                action: next ? 'fill_cylinder' : 'clear_region',
                position: { x: 0, y: -0.5, z: 0 },
                material: 'Basalt',
              },
            },
          },
          null,
          2
        )
      );
      appendLog('Output', `[MCP] studio_edit_terrain -> ${next ? 'fill_cylinder (Basalt)' : 'clear_region'}`);
      return next;
    });
  }, [appendLog]);

  const triggerCapture = useCallback(() => {
    const dataUrl = captureFnRef.current ? captureFnRef.current() : null;
    if (dataUrl) {
      setCapturedPng(dataUrl);
      setLastRpc(
        JSON.stringify(
          {
            jsonrpc: '2.0',
            id: 41,
            method: 'tools/call',
            params: { name: 'studio_capture_viewport', arguments: { uiMode: 'ViewportOnly' } },
            resultSummary: { mimeType: 'image/png', bytes: Math.round((dataUrl.length * 3) / 4) },
          },
          null,
          2
        )
      );
      appendLog('Info', '[MCP] studio_capture_viewport -> PNG buffer encoded & attached.');
    }
    return dataUrl;
  }, [appendLog]);

  const triggerSpatialScan = useCallback(() => {
    setLastRpc(
      JSON.stringify(
        {
          jsonrpc: '2.0',
          id: 51,
          method: 'tools/call',
          params: { name: 'studio_spatial_scan', arguments: { rootPath: 'game.Workspace.RoSightObservatory', raycastGrid: 3 } },
          resultSummary: {
            visiblePartCount: parts.length,
            rayHits: 9,
            selectedPart: parts.find((p) => p.id === selectedPartId)?.path || 'none',
          },
        },
        null,
        2
      )
    );
    appendLog('Output', `[MCP] studio_spatial_scan -> ${parts.length} BaseParts projected; 9/9 raycast hits.`);
  }, [appendLog, parts, selectedPartId]);

  const resetObservatory = useCallback(() => {
    spawnCounterRef.current = 1;
    setParts(INITIAL_PARTS);
    setLighting('golden_hour');
    setTerrainRing(true);
    setSelectedPartId('beacon-core');
    setCapturedPng(null);
    appendLog('Info', '[MCP] studio_undo_redo -> Observatory reset to baseline.');
  }, [appendLog]);

  return (
    <AppContext.Provider
      value={{
        theme,
        toggleTheme,
        locale,
        setLocale,
        t: DICTIONARIES[locale],
        bridge,
        parts,
        lighting,
        terrainRing,
        selectedPartId,
        setSelectedPartId,
        lastRpc,
        consoleLogs,
        capturedPng,
        registerCaptureFn,
        spawnSignalPart,
        setLightingPreset,
        toggleTerrainRing,
        triggerCapture,
        triggerSpatialScan,
        resetObservatory,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
