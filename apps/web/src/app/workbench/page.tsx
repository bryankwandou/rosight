'use client';

import React, { useState } from 'react';
import {
  Box,
  Camera,
  ChevronRight,
  Crosshair,
  Film,
  Gamepad2,
  Layers,
  LayoutTemplate,
  Monitor,
  Moon,
  Play,
  Plus,
  RotateCcw,
  Sun,
  Terminal,
} from 'lucide-react';
import { useApp } from '@/components/AppProvider';
import { HeroViewport3D } from '@/components/HeroViewport3D';
import { TOOL_CATALOG } from '@/lib/tool-catalog';

type StudioRibbonTab = 'Home' | 'Model' | 'Avatar' | 'UI' | 'Script' | 'Plugins';

export default function WorkbenchPage() {
  const {
    t,
    bridge,
    parts,
    selectedPartId,
    setSelectedPartId,
    lighting,
    terrainRing,
    consoleLogs,
    capturedPng,
    spatialScanResult,
    spawnSignalPart,
    injectIconBlockInScene,
    injectPaintballScene,
    setLightingPreset,
    toggleTerrainRing,
    triggerCapture,
    triggerSpatialScan,
    resetObservatory,
  } = useApp();

  const [viewMode, setViewMode] = useState<'viewport' | 'full_studio'>('viewport');
  const [ribbonTab, setRibbonTab] = useState<StudioRibbonTab>('Plugins');
  const [ideCanvasSource, setIdeCanvasSource] = useState<'webgl' | 'desktop_capture'>('webgl');
  const [commandInput, setCommandInput] = useState('studio_inject_game_system({ blueprint = "paintball_city", botCount = 12 })');
  const [selectedTool, setSelectedTool] = useState(TOOL_CATALOG[0].name);
  const [rpcArgs, setRpcArgs] = useState(JSON.stringify(TOOL_CATALOG[0].sampleArgs, null, 2));
  const [rpcResult, setRpcResult] = useState('');
  const [busy, setBusy] = useState(false);

  const selectedPart = parts.find((p) => p.id === selectedPartId) || parts[0];

  const handleToolChange = (name: string) => {
    setSelectedTool(name);
    const entry = TOOL_CATALOG.find((x) => x.name === name);
    setRpcArgs(JSON.stringify(entry?.sampleArgs || {}, null, 2));
  };

  const runCommandBar = () => {
    const cmd = commandInput.toLowerCase();
    if (cmd.includes('paintball')) {
      injectPaintballScene();
    } else if (cmd.includes('icon')) {
      injectIconBlockInScene('crown');
    } else if (cmd.includes('raycast') || cmd.includes('scan')) {
      triggerSpatialScan();
    } else {
      spawnSignalPart();
    }
  };

  const handleDispatch = async () => {
    setBusy(true);
    try {
      const parsed = rpcArgs.trim() ? JSON.parse(rpcArgs) : {};
      const res = await fetch('/api/mcp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          jsonrpc: '2.0',
          id: Date.now(),
          method: 'tools/call',
          params: { name: selectedTool, arguments: parsed },
        }),
      });
      const json = await res.json();
      setRpcResult(JSON.stringify(json, null, 2));
    } catch (err) {
      setRpcResult(
        JSON.stringify({ error: err instanceof Error ? err.message : 'Request failed' }, null, 2)
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-[var(--border)] pb-6 md:flex-row md:items-center">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[var(--foreground)] sm:text-3xl">
            {t.workbench.title}
          </h1>
          <p className="mt-1 text-sm text-[var(--muted-foreground)]">{t.workbench.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* View Mode Switcher: 3D Viewport vs Full Studio IDE */}
          <div
            className="inline-flex rounded-lg border border-[var(--border-strong)] bg-[var(--card)] p-1 font-mono text-xs"
            role="group"
            aria-label="Workbench view mode"
          >
            <button
              type="button"
              onClick={() => setViewMode('viewport')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 font-medium transition-colors ${
                viewMode === 'viewport'
                  ? 'bg-[var(--primary)] text-[var(--primary-foreground)]'
                  : 'text-[var(--muted-foreground)] hover:text-[var(--foreground)]'
              }`}
            >
              <Box className="h-3.5 w-3.5" />
              <span>3D Viewport</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('full_studio')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 font-medium transition-colors ${
                viewMode === 'full_studio'
                  ? 'bg-[var(--primary)] text-[var(--primary-foreground)]'
                  : 'text-[var(--muted-foreground)] hover:text-[var(--foreground)]'
              }`}
            >
              <Monitor className="h-3.5 w-3.5" />
              <span>Full Studio IDE</span>
            </button>
          </div>

          <div className="flex items-center gap-2 rounded-lg border border-[var(--border-strong)] bg-[var(--card)] px-3.5 py-2 font-mono text-xs">
            <span
              className={`h-2.5 w-2.5 rounded-full ${
                bridge.connected ? 'bg-[var(--connected)]' : 'bg-[var(--primary)]'
              }`}
            />
            <span className="text-[var(--foreground)]">
              {bridge.connected ? t.workbench.bridgeOnline : t.workbench.bridgeOffline}
            </span>
          </div>
        </div>
      </div>

      {/* Full Studio IDE Ribbon Shell (shown when Full Studio IDE mode is active) */}
      {viewMode === 'full_studio' && (
        <div
          data-testid="full-studio-ide-ribbon"
          className="mt-5 overflow-hidden rounded-xl border border-[var(--border-strong)] bg-[var(--card)]"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] bg-[var(--panel)] px-4 py-2 font-mono text-xs">
            <div className="flex flex-wrap items-center gap-1">
              {(['Home', 'Model', 'Avatar', 'UI', 'Script', 'Plugins'] as StudioRibbonTab[]).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setRibbonTab(tab)}
                  className={`rounded px-2.5 py-1 transition-colors ${
                    ribbonTab === tab
                      ? 'bg-[var(--primary)] text-[var(--primary-foreground)]'
                      : 'text-[var(--muted-foreground)] hover:bg-[var(--card)] hover:text-[var(--foreground)]'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2 text-[11px] text-[var(--muted-foreground)]">
              <span className="rounded border border-[var(--border)] bg-[var(--background)] px-2 py-0.5">Move: 1 stud</span>
              <span className="rounded border border-[var(--border)] bg-[var(--background)] px-2 py-0.5">Rotate: 45 deg</span>
              <button
                type="button"
                onClick={() => setIdeCanvasSource((s) => (s === 'webgl' ? 'desktop_capture' : 'webgl'))}
                className="inline-flex items-center gap-1 rounded border border-[var(--border-strong)] bg-[var(--background)] px-2.5 py-0.5 text-[var(--foreground)] hover:border-[var(--primary)]"
              >
                <LayoutTemplate className="h-3 w-3 text-[var(--connected)]" />
                <span>{ideCanvasSource === 'webgl' ? 'Show Real Studio Capture' : 'Show Live WebGL 3D'}</span>
              </button>
            </div>
          </div>

          {/* Real-Time Code-to-Game / Icon Block / Animation / Rules Injection Strip */}
          <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--primary)]">
                [{ribbonTab} Injector]
              </span>
              <button
                type="button"
                onClick={() => injectIconBlockInScene('crown')}
                className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-strong)] bg-[var(--background)] px-2.5 py-1 font-mono text-[11px] text-[var(--foreground)] hover:border-[var(--primary)]"
              >
                <Plus className="h-3 w-3 text-[var(--primary)]" />
                <span>Inject 3D Icon Block</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  handleToolChange('studio_inject_animation');
                  injectIconBlockInScene('star');
                }}
                className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-strong)] bg-[var(--background)] px-2.5 py-1 font-mono text-[11px] text-[var(--foreground)] hover:border-[var(--primary)]"
              >
                <Film className="h-3 w-3 text-[var(--connected)]" />
                <span>Inject Keyframe Anim</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  handleToolChange('studio_inject_game_system');
                  injectPaintballScene();
                }}
                className="inline-flex items-center gap-1.5 rounded-md bg-[var(--primary)] px-2.5 py-1 font-mono text-[11px] font-semibold text-[var(--primary-foreground)] hover:bg-[var(--primary-hover)]"
              >
                <Gamepad2 className="h-3 w-3" />
                <span>Inject GTA Paintball City</span>
              </button>
            </div>

            <div className="flex min-w-[240px] flex-1 items-center gap-1.5 sm:max-w-md">
              <input
                type="text"
                value={commandInput}
                onChange={(e) => setCommandInput(e.target.value)}
                aria-label="Studio Luau Command Bar"
                className="h-8 min-w-0 flex-1 rounded border border-[var(--border)] bg-[var(--background)] px-2.5 font-mono text-[11px] text-[var(--foreground)]"
              />
              <button
                type="button"
                onClick={runCommandBar}
                className="h-8 shrink-0 rounded border border-[var(--border-strong)] bg-[var(--panel)] px-2.5 font-mono text-[11px] font-semibold text-[var(--foreground)] hover:border-[var(--primary)]"
              >
                Run Bar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 3-Pane Spatial Layout */}
      <div className="mt-6 grid gap-5 lg:grid-cols-12">
        {/* Left Explorer Pane */}
        <aside className="min-w-0 rounded-xl border border-[var(--border-strong)] bg-[var(--card)] p-4 lg:col-span-3">
          <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
            <span className="font-mono text-xs font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
              {t.workbench.explorerTitle}
            </span>
            <span className="font-mono text-[11px] text-[var(--muted-foreground)]">
              {parts.length} parts
            </span>
          </div>

          <div className="mt-3 space-y-1">
            <div className="flex items-center gap-1.5 px-2 py-1 font-mono text-xs font-semibold text-[var(--foreground)]">
              <ChevronRight className="h-3.5 w-3.5 text-[var(--primary)]" />
              <span>Workspace.RoSightObservatory</span>
            </div>
            <div className="max-h-[340px] space-y-1 overflow-y-auto pl-4">
              {parts.map((part) => {
                const active = part.id === selectedPartId;
                return (
                  <button
                    key={part.id}
                    type="button"
                    onClick={() => setSelectedPartId(part.id)}
                    className={`flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-left font-mono text-xs transition-colors duration-100 ${
                      active
                        ? 'bg-[var(--primary)]/15 text-[var(--primary)] ring-1 ring-[var(--primary)]/40'
                        : 'text-[var(--muted-foreground)] hover:bg-[var(--panel)] hover:text-[var(--foreground)]'
                    }`}
                  >
                    <span className="truncate">{part.name}</span>
                    <span className="text-[10px] opacity-70">{part.material}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {selectedPart && (
            <div className="mt-4 rounded-lg border border-[var(--border)] bg-[var(--background)] p-3 font-mono text-[11px]">
              <div className="font-semibold text-[var(--foreground)]">Properties</div>
              <div className="mt-2 space-y-1 text-[var(--muted-foreground)]">
                <div className="break-all">Path: {selectedPart.path}</div>
                <div>Pos: ({selectedPart.position.join(', ')})</div>
                <div>Size: ({selectedPart.size.join(', ')})</div>
                <div>Material: {selectedPart.material}</div>
              </div>
            </div>
          )}
        </aside>

        {/* Center 3D Viewport + Controls */}
        <div className="min-w-0 space-y-4 lg:col-span-5">
          {viewMode === 'full_studio' && ideCanvasSource === 'desktop_capture' ? (
            <div className="overflow-hidden rounded-xl border border-[var(--border-strong)] bg-[var(--card)]">
              <div className="flex items-center justify-between border-b border-[var(--border)] bg-[var(--panel)] px-3 py-2 font-mono text-[11px]">
                <span className="text-[var(--foreground)]">LIVE ROBLOX STUDIO 0.749 WINDOW CAPTURE</span>
                <span className="text-[var(--connected)]">PAINTBALL CITY + BOTS</span>
              </div>
              <img
                src="/evidence/studio-window-live.png"
                alt="Live Full Roblox Studio IDE Window Capture"
                className="h-[400px] w-full object-cover object-left-top"
              />
            </div>
          ) : (
            <HeroViewport3D heightClass="h-[400px] sm:h-[440px]" />
          )}

          <div className="flex flex-wrap gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--card)] p-3">
            <button
              type="button"
              onClick={spawnSignalPart}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-md bg-[var(--primary)] px-3 py-1.5 text-xs font-semibold text-[var(--primary-foreground)] hover:bg-[var(--primary-hover)]"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>{t.actions.spawnBeacon}</span>
            </button>
            <button
              type="button"
              onClick={() => setLightingPreset(lighting === 'golden_hour' ? 'midnight_lab' : 'golden_hour')}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-md border border-[var(--border)] bg-[var(--panel)] px-3 py-1.5 text-xs font-medium text-[var(--foreground)]"
            >
              {lighting === 'golden_hour' ? <Moon className="h-3.5 w-3.5" /> : <Sun className="h-3.5 w-3.5" />}
              <span>{lighting === 'golden_hour' ? t.actions.midnightNeon : t.actions.goldenHour}</span>
            </button>
            <button
              type="button"
              onClick={toggleTerrainRing}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-md border border-[var(--border)] bg-[var(--panel)] px-3 py-1.5 text-xs font-medium text-[var(--foreground)]"
            >
              <Layers className="h-3.5 w-3.5" />
              <span>{terrainRing ? 'Terrain: ON' : 'Terrain: OFF'}</span>
            </button>
            <button
              type="button"
              onClick={() => triggerCapture()}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-md border border-[var(--border)] bg-[var(--panel)] px-3 py-1.5 text-xs font-medium text-[var(--foreground)]"
            >
              <Camera className="h-3.5 w-3.5" />
              <span>{t.actions.captureFrame}</span>
            </button>
            <button
              type="button"
              onClick={triggerSpatialScan}
              className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium ${
                spatialScanResult
                  ? 'border-[var(--connected)] bg-[var(--panel)] text-[var(--foreground)]'
                  : 'border-[var(--border)] bg-[var(--panel)] text-[var(--foreground)]'
              }`}
            >
              <Crosshair className="h-3.5 w-3.5" />
              <span>Scan ({spatialScanResult ? `${spatialScanResult.hitCount}/9` : '3x3'})</span>
            </button>
            <button
              type="button"
              onClick={resetObservatory}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-md border border-[var(--border)] bg-[var(--background)] px-3 py-1.5 text-xs font-medium text-[var(--muted-foreground)]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset</span>
            </button>
          </div>

          {/* Output Console */}
          <div className="rounded-xl border border-[var(--border-strong)] bg-[var(--card)] p-4">
            <div className="flex items-center gap-2 border-b border-[var(--border)] pb-2.5 font-mono text-xs font-semibold text-[var(--foreground)]">
              <Terminal className="h-3.5 w-3.5 text-[var(--primary)]" />
              <span>{t.workbench.consoleTitle}</span>
            </div>
            <div className="mt-2.5 max-h-40 space-y-1.5 overflow-y-auto font-mono text-[11px]">
              {consoleLogs.map((entry) => (
                <div key={entry.id} className="text-[var(--muted-foreground)]">
                  <span className="text-[var(--connected)]">[{entry.level}]</span> {entry.message}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right MCP JSON-RPC Dispatcher + Captured Frame */}
        <aside className="min-w-0 space-y-4 lg:col-span-4">
          <div className="rounded-xl border border-[var(--border-strong)] bg-[var(--card)] p-4">
            <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
              <span className="font-mono text-xs font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
                {t.workbench.inspectorTitle}
              </span>
              <button
                type="button"
                onClick={handleDispatch}
                disabled={busy}
                className="inline-flex items-center gap-1.5 rounded-md bg-[var(--primary)] px-3 py-1.5 text-xs font-semibold text-[var(--primary-foreground)] hover:bg-[var(--primary-hover)] disabled:opacity-60"
              >
                <Play className="h-3 w-3" />
                <span>{busy ? 'Sending...' : t.workbench.executeTool}</span>
              </button>
            </div>

            <div className="mt-3 space-y-3">
              <select
                value={selectedTool}
                onChange={(e) => handleToolChange(e.target.value)}
                aria-label="Select MCP tool"
                className="h-10 w-full rounded-md border border-[var(--border-strong)] bg-[var(--background)] px-3 font-mono text-xs text-[var(--foreground)]"
              >
                {TOOL_CATALOG.map((tool) => (
                  <option key={tool.name} value={tool.name}>
                    {tool.name}
                  </option>
                ))}
              </select>

              <textarea
                value={rpcArgs}
                onChange={(e) => setRpcArgs(e.target.value)}
                rows={6}
                aria-label="MCP JSON arguments"
                className="w-full rounded-md border border-[var(--border)] bg-[var(--background)] p-3 font-mono text-xs text-[var(--foreground)]"
              />

              {rpcResult && (
                <pre className="max-h-52 overflow-auto rounded-md border border-[var(--border)] bg-[var(--background)] p-3 font-mono text-[11px] text-[var(--foreground)]">
                  <code>{rpcResult}</code>
                </pre>
              )}
            </div>
          </div>

          {capturedPng && (
            <div className="rounded-xl border border-[var(--border-strong)] bg-[var(--card)] p-4">
              <div className="mb-2 font-mono text-xs font-semibold text-[var(--connected)]">
                {t.workbench.capturedFrame}
              </div>
              <img
                src={capturedPng}
                alt="Workbench Captured PNG"
                className="w-full rounded-lg border border-[var(--border)]"
              />
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
