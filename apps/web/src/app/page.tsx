'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Camera,
  Check,
  Copy,
  Crosshair,
  Layers,
  Moon,
  Plus,
  RotateCcw,
  Sun,
} from 'lucide-react';
import { ArchitectureFlow } from '@/components/ArchitectureFlow';
import { useApp } from '@/components/AppProvider';
import { ClientConfigHub } from '@/components/ClientConfigHub';
import { HeroViewport3D } from '@/components/HeroViewport3D';
import { InteractiveWalkthrough } from '@/components/InteractiveWalkthrough';
import { LiveProofPanel } from '@/components/LiveProofPanel';
import { ShortcutMatrixSection } from '@/components/ShortcutMatrixSection';
import { ToolCatalogExplorer } from '@/components/ToolCatalogExplorer';

export default function HomePage() {
  const {
    t,
    spawnSignalPart,
    injectIconBlockInScene,
    injectPaintballScene,
    setLightingPreset,
    toggleTerrainRing,
    triggerCapture,
    triggerSpatialScan,
    resetObservatory,
    lighting,
    terrainRing,
    spatialScanResult,
    clearSpatialScan,
    capturedPng,
    clearCapturedPng,
  } = useApp();

  const [copiedCli, setCopiedCli] = useState(false);
  const quickCmd = 'node packages/mcp-server/bin/rosight.mjs install';

  const copyQuickCmd = async () => {
    try {
      await navigator.clipboard.writeText(quickCmd);
      setCopiedCli(true);
      setTimeout(() => setCopiedCli(false), 1800);
    } catch {
      // Clipboard unavailable
    }
  };

  return (
    <div className="relative">
      {/* Asymmetric Precision Hero */}
      <section className="optical-grid-bg relative border-b border-[var(--border)]">
        <div className="mx-auto max-w-7xl px-4 pb-16 pt-12 sm:px-6 lg:px-8 lg:pb-20 lg:pt-16">
          <div className="grid items-center gap-10 lg:grid-cols-12">
            {/* Left Copy Column */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25, ease: [0, 0, 0.2, 1] }}
              className="min-w-0 lg:col-span-5"
            >
              <div className="inline-flex items-center gap-2 rounded-full border border-[var(--border-strong)] bg-[var(--card)] px-3 py-1 font-mono text-[11px] font-medium text-[var(--primary)]">
                <span className="h-1.5 w-1.5 rounded-full bg-[var(--primary)]" />
                <span>{t.hero.eyebrow}</span>
              </div>

              <h1 className="mt-5 font-display text-4xl font-bold tracking-tight text-[var(--foreground)] sm:text-5xl lg:leading-[1.05]">
                {t.hero.title}
              </h1>

              <p className="mt-5 text-base leading-relaxed text-[var(--muted-foreground)]">
                {t.hero.subtitle}
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Link
                  href="/workbench"
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-md bg-[var(--primary)] px-5 py-2.5 text-sm font-semibold text-[var(--primary-foreground)] transition-colors duration-100 hover:bg-[var(--primary-hover)]"
                >
                  <span>{t.hero.primaryCta}</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/tools"
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-md border border-[var(--border-strong)] bg-[var(--card)] px-5 py-2.5 text-sm font-semibold text-[var(--foreground)] transition-colors duration-100 hover:bg-[var(--panel)]"
                >
                  <span>{t.hero.secondaryCta}</span>
                </Link>
              </div>

              <div className="mt-7 min-w-0 rounded-lg border border-[var(--border-strong)] bg-[var(--card)] p-3.5">
                <div className="text-[11px] font-medium text-[var(--muted-foreground)]">
                  {t.hero.quickInstallLabel}
                </div>
                <div className="mt-1.5 flex min-w-0 items-center justify-between gap-2">
                  <code className="min-w-0 truncate font-mono text-xs text-[var(--foreground)]">
                    {quickCmd}
                  </code>
                  <button
                    type="button"
                    onClick={copyQuickCmd}
                    className="inline-flex shrink-0 items-center gap-1 rounded border border-[var(--border)] bg-[var(--panel)] px-2.5 py-1 font-mono text-[11px] text-[var(--foreground)] hover:border-[var(--primary)]"
                  >
                    {copiedCli ? (
                      <Check className="h-3 w-3 text-[var(--connected)]" />
                    ) : (
                      <Copy className="h-3 w-3" />
                    )}
                    <span>{copiedCli ? t.hero.copied : t.hero.copy}</span>
                  </button>
                </div>
              </div>
            </motion.div>

            {/* Right Interactive 3D Viewport */}
            <motion.div
              initial={{ opacity: 0, scale: 0.985 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.3, delay: 0.05, ease: [0, 0, 0.2, 1] }}
              className="min-w-0 lg:col-span-7"
            >
              <HeroViewport3D heightClass="h-[380px] sm:h-[440px] lg:h-[470px]" />

              {/* Live MCP Mutation Toolbar */}
              <div className="mt-3 rounded-xl border border-[var(--border-strong)] bg-[var(--card)] p-3">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-xs font-semibold text-[var(--foreground)]">
                    {t.actions.heading}
                  </span>
                  <span className="hidden font-mono text-[11px] text-[var(--muted-foreground)] sm:inline">
                    JSON-RPC 2.0
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={spawnSignalPart}
                    className="inline-flex min-h-[36px] items-center gap-1.5 rounded-md bg-[var(--primary)] px-3 py-1.5 text-xs font-semibold text-[var(--primary-foreground)] transition-colors duration-100 hover:bg-[var(--primary-hover)]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>{t.actions.spawnBeacon}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setLightingPreset('golden_hour')}
                    className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors duration-100 ${
                      lighting === 'golden_hour'
                        ? 'border-[var(--primary)] bg-[var(--panel)] text-[var(--foreground)]'
                        : 'border-[var(--border)] bg-[var(--background)] text-[var(--muted-foreground)] hover:text-[var(--foreground)]'
                    }`}
                  >
                    <Sun className="h-3.5 w-3.5" />
                    <span>{t.actions.goldenHour}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setLightingPreset('midnight_lab')}
                    className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors duration-100 ${
                      lighting === 'midnight_lab'
                        ? 'border-[var(--primary)] bg-[var(--panel)] text-[var(--foreground)]'
                        : 'border-[var(--border)] bg-[var(--background)] text-[var(--muted-foreground)] hover:text-[var(--foreground)]'
                    }`}
                  >
                    <Moon className="h-3.5 w-3.5" />
                    <span>{t.actions.midnightNeon}</span>
                  </button>
                  <button
                    type="button"
                    onClick={toggleTerrainRing}
                    className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors duration-100 ${
                      terrainRing
                        ? 'border-[var(--connected)] bg-[var(--panel)] text-[var(--foreground)]'
                        : 'border-[var(--border)] bg-[var(--background)] text-[var(--muted-foreground)]'
                    }`}
                  >
                    <Layers className="h-3.5 w-3.5" />
                    <span>{t.actions.sculptTerrain}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => triggerCapture()}
                    className="inline-flex min-h-[36px] items-center gap-1.5 rounded-md border border-[var(--border-strong)] bg-[var(--panel)] px-3 py-1.5 text-xs font-medium text-[var(--foreground)] hover:border-[var(--primary)]"
                  >
                    <Camera className="h-3.5 w-3.5" />
                    <span>{t.actions.captureFrame}</span>
                  </button>
                  <button
                    type="button"
                    onClick={triggerSpatialScan}
                    className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors duration-100 ${
                      spatialScanResult
                        ? 'border-[var(--connected)] bg-[var(--panel)] text-[var(--foreground)]'
                        : 'border-[var(--border)] bg-[var(--background)] text-[var(--muted-foreground)] hover:text-[var(--foreground)]'
                    }`}
                  >
                    <Crosshair className="h-3.5 w-3.5" />
                    <span>{t.actions.spatialScan}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => injectIconBlockInScene('crown')}
                    className="inline-flex min-h-[36px] items-center gap-1.5 rounded-md border border-[var(--border)] bg-[var(--background)] px-3 py-1.5 text-xs font-medium text-[var(--muted-foreground)] hover:border-[var(--primary)] hover:text-[var(--foreground)]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Inject Icon Block</span>
                  </button>
                  <button
                    type="button"
                    onClick={injectPaintballScene}
                    className="inline-flex min-h-[36px] items-center gap-1.5 rounded-md border border-[var(--border)] bg-[var(--background)] px-3 py-1.5 text-xs font-medium text-[var(--muted-foreground)] hover:border-[var(--primary)] hover:text-[var(--foreground)]"
                  >
                    <Layers className="h-3.5 w-3.5" />
                    <span>Load Paintball City</span>
                  </button>
                  <button
                    type="button"
                    onClick={resetObservatory}
                    className="inline-flex min-h-[36px] items-center gap-1.5 rounded-md border border-[var(--border)] bg-[var(--background)] px-3 py-1.5 text-xs font-medium text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>{t.actions.resetScene}</span>
                  </button>
                </div>

                {/* Live Spatial Raycast & Viewport Capture Result Drawer */}
                {spatialScanResult && (
                  <div
                    data-testid="spatial-scan-results"
                    className="mt-3 rounded-lg border border-[var(--connected)]/40 bg-[var(--background)] p-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] pb-2">
                      <div className="flex items-center gap-2 font-mono text-xs font-semibold text-[var(--connected)]">
                        <Crosshair className="h-3.5 w-3.5" />
                        <span>
                          studio_spatial_scan: {spatialScanResult.hitCount}/{spatialScanResult.raysCast} Raycast Hits ({spatialScanResult.visiblePartCount} Parts @ {spatialScanResult.timestamp})
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={clearSpatialScan}
                        className="rounded border border-[var(--border)] px-2 py-0.5 font-mono text-[10px] text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
                      >
                        Clear Rays
                      </button>
                    </div>
                    <div className="mt-2 grid gap-1.5 sm:grid-cols-3">
                      {spatialScanResult.hits.map((hit) => (
                        <div
                          key={hit.index}
                          className="rounded border border-[var(--border)] bg-[var(--card)] px-2.5 py-1.5 font-mono text-[10px]"
                        >
                          <div className="flex items-center justify-between">
                            <span className={hit.isPrimaryPart ? 'font-semibold text-[var(--connected)]' : 'font-semibold text-[var(--primary)]'}>
                              Ray #{hit.index}: {hit.targetName}
                            </span>
                            <span className="text-[var(--muted-foreground)]">{hit.distance}u</span>
                          </div>
                          <div className="mt-0.5 text-[var(--muted-foreground)]">
                            Hit ({hit.position.join(', ')})
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {capturedPng && (
                  <div
                    data-testid="captured-frame-preview"
                    className="mt-3 flex flex-col gap-3 rounded-lg border border-[var(--border-strong)] bg-[var(--background)] p-3 sm:flex-row sm:items-center"
                  >
                    <img
                      src={capturedPng}
                      alt="Captured Live WebGL Viewport PNG"
                      className="h-24 w-40 shrink-0 rounded border border-[var(--border)] object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="font-mono text-xs font-semibold text-[var(--foreground)]">
                        studio_capture_viewport -&gt; Live PNG Buffer Ready (~{Math.round((capturedPng.length * 3) / 4 / 1024)} KB)
                      </div>
                      <p className="mt-1 text-xs text-[var(--muted-foreground)]">
                        Snapshot captured directly from the live Three.js render buffer above. Scroll down to Verified Telemetry or download below.
                      </p>
                      <div className="mt-2 flex flex-wrap gap-2">
                        <a
                          href={capturedPng}
                          download="rosight-viewport-capture.png"
                          className="rounded border border-[var(--border-strong)] bg-[var(--panel)] px-2.5 py-1 font-mono text-[11px] text-[var(--foreground)] hover:border-[var(--primary)]"
                        >
                          Download PNG
                        </a>
                        <button
                          type="button"
                          onClick={clearCapturedPng}
                          className="rounded border border-[var(--border)] px-2.5 py-1 font-mono text-[11px] text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
                        >
                          Dismiss
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          </div>

          {/* 4-column Telemetry Strip */}
          <div className="mt-12 grid grid-cols-2 gap-4 border-t border-[var(--border)] pt-8 lg:grid-cols-4">
            {[
              { value: t.metrics.toolsCount, label: t.metrics.toolsLabel },
              { value: t.metrics.latencyValue, label: t.metrics.latencyLabel },
              { value: t.metrics.visionValue, label: t.metrics.visionLabel },
              { value: t.metrics.clientsValue, label: t.metrics.clientsLabel },
            ].map((stat) => (
              <div key={stat.label} className="rounded-lg border border-[var(--border)] bg-[var(--card)]/70 p-4">
                <div className="font-display text-2xl font-bold tracking-tight text-[var(--foreground)] sm:text-3xl">
                  {stat.value}
                </div>
                <div className="mt-1 text-xs text-[var(--muted-foreground)]">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <InteractiveWalkthrough />
      <ArchitectureFlow />
      <ClientConfigHub />
      <LiveProofPanel />
      <ShortcutMatrixSection />
      <ToolCatalogExplorer limit={12} />
    </div>
  );
}
