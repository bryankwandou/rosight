'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowUpRight, CheckCircle2, Image as ImageIcon, Terminal } from 'lucide-react';
import { useApp } from './AppProvider';

export function LiveProofPanel() {
  const { capturedPng, triggerCapture, lastRpc, t } = useApp();

  const verifiedChecks = [
    {
      label: 'MCP Stdio Protocol (v2.3) — 5/5 Automated Tests Pass',
      detail: '61 core tools, OpenStreetMap OBB city converter, RBXMX round-trip, and multi-AI shared broker verified.',
    },
    {
      label: 'Live OpenStreetMap Downtown LA Scraper (56 Real Buildings, 20 Enterable)',
      detail: 'Real Gas Company Tower, Edison Building, Arcade Theatre & South Grand Ave with hollow doorways & interior cover.',
    },
    {
      label: 'Autonomous Win32 & CoreGui Modal Responder (Ignore / Review / Dismiss)',
      detail: 'Tested live against real WinForms Auto Recovery modals and Roblox CoreGui banners with InvokePattern + BM_CLICK + UIA fallbacks.',
    },
    {
      label: '50 / 50 Automated Player QA Audit: Realistic Street Cover & Crouch (C)',
      detail: '6 hollow containers, 28 Jersey barriers, 12 Metro bus shelters, 24 buses/vans/cars, 18 planters, 6 buggies, zero HUD overlap.',
    },
    {
      label: '1,375 Extended Actions, 315 Shortcuts & Fresh Studio 0.749 Playtest',
      detail: 'Verified Run Playtest in paintball-city-pro.rbxlx (12 OSM street bots, 0 Luau errors) and 1.37 MB RBXMX export.',
    },
  ];

  return (
    <section className="border-t border-[var(--border)] bg-[var(--card)]/30">
      <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <p className="font-mono text-xs font-semibold uppercase tracking-widest text-[var(--primary)]">
              {t.evidence.eyebrow}
            </p>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-[var(--foreground)] sm:text-4xl">
              Verified Protocol Telemetry & Live PNG Capture
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-[var(--muted-foreground)] sm:text-base">
              Trigger a live PNG capture from the 3D WebGL viewport above or inspect the verified MCP test results.
            </p>
          </div>
          <button
            type="button"
            onClick={() => triggerCapture()}
            className="inline-flex min-h-[42px] items-center gap-2 self-start rounded-md bg-[var(--primary)] px-4 py-2 text-xs font-semibold text-[var(--primary-foreground)] transition-colors duration-100 hover:bg-[var(--primary-hover)]"
          >
            <ImageIcon className="h-4 w-4" />
            <span>{t.actions.captureFrame}</span>
          </button>
        </div>

        <div className="mt-8 grid gap-6 lg:grid-cols-12">
          {/* Captured PNG Output or Instructions */}
          <div className="min-w-0 rounded-xl border border-[var(--border-strong)] bg-[var(--card)] p-5 lg:col-span-6">
            <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
              <span className="font-mono text-xs font-semibold text-[var(--foreground)]">
                {t.workbench.capturedFrame}
              </span>
              <span className="font-mono text-[11px] text-[var(--muted-foreground)]">
                image/png
              </span>
            </div>

            {capturedPng ? (
              <div className="mt-4">
                <img
                  src={capturedPng}
                  alt="Captured 3D Viewport PNG Frame"
                  className="w-full rounded-lg border border-[var(--border)] object-cover"
                />
                <p className="mt-2 font-mono text-[11px] text-[var(--connected)]">
                  Live WebGL PNG buffer captured directly from canvas.toDataURL(&apos;image/png&apos;).
                </p>
              </div>
            ) : (
              <div className="mt-4 flex h-64 flex-col items-center justify-center rounded-lg border border-dashed border-[var(--border-strong)] bg-[var(--background)] p-6 text-center">
                <ImageIcon className="h-7 w-7 text-[var(--muted-foreground)]" />
                <p className="mt-3 text-sm font-medium text-[var(--foreground)]">
                  Click &quot;{t.actions.captureFrame}&quot; to snapshot the live 3D WebGL scene
                </p>
                <p className="mt-1 max-w-sm text-xs text-[var(--muted-foreground)]">
                  In local Roblox Studio, RoSight uses StudioCaptureService:CaptureScreenshot() and Win32 PrintWindow to return PNG buffers identically.
                </p>
              </div>
            )}

            <div className="mt-4 rounded-lg border border-[var(--border)] bg-[var(--background)] p-3">
              <div className="mb-1.5 flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-[var(--muted-foreground)]">
                <Terminal className="h-3 w-3 text-[var(--primary)]" />
                <span>{t.actions.lastRpcLabel}</span>
              </div>
              <pre className="max-h-36 overflow-auto font-mono text-[11px] text-[var(--foreground)]">
                <code>{lastRpc}</code>
              </pre>
            </div>
          </div>

          {/* Verified Checklist */}
          <div className="flex min-w-0 flex-col justify-between rounded-xl border border-[var(--border-strong)] bg-[var(--card)] p-5 lg:col-span-6">
            <div>
              <h3 className="font-display text-lg font-semibold text-[var(--foreground)]">
                Automated Verification Suite
              </h3>
              <ul className="mt-4 space-y-3">
                {verifiedChecks.map((item) => (
                  <li
                    key={item.label}
                    className="flex items-start gap-3 rounded-lg border border-[var(--border)] bg-[var(--background)] p-3"
                  >
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--connected)]" />
                    <div>
                      <div className="text-xs font-semibold text-[var(--foreground)]">{item.label}</div>
                      <div className="mt-0.5 text-xs text-[var(--muted-foreground)]">{item.detail}</div>
                    </div>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-6 flex items-center justify-between border-t border-[var(--border)] pt-4">
              <span className="text-xs text-[var(--muted-foreground)]">
                Open Roblox Studio locally to connect live on port 44755.
              </span>
              <Link
                href="/docs"
                className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-[var(--primary)] hover:underline"
              >
                <span>Setup Guide</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>

        {/* Real Roblox Studio Captures (2x2 Proof Gallery) */}
        <div className="mt-6 grid gap-6 md:grid-cols-2">
          <div className="min-w-0 overflow-hidden rounded-xl border border-[var(--border-strong)] bg-[var(--card)] p-4">
            <div className="mb-3 flex items-center justify-between border-b border-[var(--border)] pb-2">
              <span className="font-mono text-xs font-semibold text-[var(--foreground)]">
                GTA-Scale Paintball City (1,024 x 1,024 Studs)
              </span>
              <span className="font-mono text-[10px] text-[var(--connected)]">LIVE STUDIO 0.749</span>
            </div>
            <img
              src="/evidence/studio-paintball-city.png"
              alt="Live Roblox Studio GTA-Scale Paintball City Skyline & Coastal Hills"
              className="w-full rounded-lg border border-[var(--border)] object-cover"
            />
            <p className="mt-2.5 text-xs text-[var(--muted-foreground)]">
              48 architectural buildings, waterfront terrain, sunlit sky & clouds, and 24 avenue cars injected directly via MCP.
            </p>
          </div>

          <div className="min-w-0 overflow-hidden rounded-xl border border-[var(--border-strong)] bg-[var(--card)] p-4">
            <div className="mb-3 flex items-center justify-between border-b border-[var(--border)] pb-2">
              <span className="font-mono text-xs font-semibold text-[var(--foreground)]">
                {t.evidence.windowTitle}
              </span>
              <span className="font-mono text-[10px] text-[var(--connected)]">WIN32 FULL IDE</span>
            </div>
            <img
              src="/evidence/studio-window-live.png"
              alt="Full Roblox Studio IDE Desktop Window Capture with Paintball City & Bots"
              className="w-full rounded-lg border border-[var(--border)] object-cover"
            />
            <p className="mt-2.5 text-xs text-[var(--muted-foreground)]">
              Full Studio Ribbon, Toolbox, live LA Radar minimap, Scoreboard, hollow enterable OSM buildings &amp; shipping container cover.
            </p>
          </div>

          <div className="min-w-0 overflow-hidden rounded-xl border border-[var(--border-strong)] bg-[var(--card)] p-4">
            <div className="mb-3 flex items-center justify-between border-b border-[var(--border)] pb-2">
              <span className="font-mono text-xs font-semibold text-[var(--foreground)]">
                Injected 3D Voxel Icon Blocks & Autonomous Bots
              </span>
              <span className="font-mono text-[10px] text-[var(--connected)]">CODE-TO-GAME</span>
            </div>
            <img
              src="/evidence/studio-game-injected.png"
              alt="Live Studio Central Plaza with 3D Voxel Icons and BlueBot AI"
              className="w-full rounded-lg border border-[var(--border)] object-cover"
            />
            <p className="mt-2.5 text-xs text-[var(--muted-foreground)]">
              Spinning neon Voxel Icon Blocks, KeyframeSequence animations, and BlueBot/OrangeBot AI patrolling the fountain plaza.
            </p>
          </div>

          <div className="min-w-0 overflow-hidden rounded-xl border border-[var(--border-strong)] bg-[var(--card)] p-4">
            <div className="mb-3 flex items-center justify-between border-b border-[var(--border)] pb-2">
              <span className="font-mono text-xs font-semibold text-[var(--foreground)]">
                Live Playtest Run Mode & Team HUD Verification
              </span>
              <span className="font-mono text-[10px] text-[var(--connected)]">RUN PLAYTEST PASS</span>
            </div>
            <img
              src="/evidence/studio-paintball-playtest.png"
              alt="Live Roblox Studio Playtest Run Mode with HUD & Zero Luau Errors"
              className="w-full rounded-lg border border-[var(--border)] object-cover"
            />
            <p className="mt-2.5 text-xs text-[var(--muted-foreground)]">
              Verified active simulation in Studio Run mode (12 bots spawned, zero Luau runtime errors in Output console).
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
