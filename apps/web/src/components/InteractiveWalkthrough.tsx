'use client';

import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Pause, Play, SkipForward, Terminal } from 'lucide-react';
import { useApp } from './AppProvider';

const CHAPTER_SNIPPETS: Record<string, { request: string; response: string }> = {
  handshake: {
    request: `// Antigravity -> RoSight Shared Broker (127.0.0.1:44755)
{
  "jsonrpc": "2.0",
  "id": 1,
  "method": "tools/call",
  "params": { "name": "studio_get_status", "arguments": {} }
}`,
    response: `{
  "connected": true,
  "activeSessionId": "a94c-71b2",
  "sessions": [{
    "placeName": "rosight-sandbox.rbxlx",
    "mode": "Edit",
    "lastLatencyMs": 9
  }]
}`,
  },
  vision: {
    request: `{
  "jsonrpc": "2.0",
  "id": 2,
  "method": "tools/call",
  "params": {
    "name": "studio_capture_viewport",
    "arguments": { "uiMode": "ViewportOnly" }
  }
}`,
    response: `{
  "content": [
    { "type": "image", "mimeType": "image/png", "data": "<184KB PNG buffer>" },
    { "type": "text", "text": "{\\"captureSource\\":\\"StudioCaptureService\\",\\"rttMs\\":11}" }
  ]
}`,
  },
  world: {
    request: `{
  "jsonrpc": "2.0",
  "id": 3,
  "method": "tools/call",
  "params": {
    "name": "studio_build_composite",
    "arguments": {
      "modelName": "RoSightObservatory",
      "nodes": [{ "className": "Part", "name": "BeaconCore" }]
    }
  }
}`,
    response: `{
  "ok": true,
  "path": "game.Workspace.RoSightObservatory",
  "createdCount": 10,
  "undoRecorded": true
}`,
  },
  scripts: {
    request: `{
  "jsonrpc": "2.0",
  "id": 4,
  "method": "tools/call",
  "params": {
    "name": "studio_write_script",
    "arguments": {
      "path": "game.ServerScriptService.RoSightBeaconSpin",
      "source": "RunService.Heartbeat:Connect(function(dt) ... end)"
    }
  }
}`,
    response: `{
  "ok": true,
  "created": true,
  "path": "game.ServerScriptService.RoSightBeaconSpin",
  "bytes": 248
}`,
  },
  cloud: {
    request: `{
  "jsonrpc": "2.0",
  "id": 5,
  "method": "tools/call",
  "params": {
    "name": "cloud_publish_place",
    "arguments": {
      "universeId": "6841029481",
      "placeId": "19482710482",
      "versionType": "Published"
    }
  }
}`,
    response: `{
  "versionNumber": 42,
  "published": true,
  "endpoint": "apis.roblox.com/universes/v1"
}`,
  },
};

export function InteractiveWalkthrough() {
  const { t } = useApp();
  const chapters = t.walkthrough.chapters;
  const [activeIdx, setActiveIdx] = useState(0);
  const [playing, setPlaying] = useState(true);

  useEffect(() => {
    if (!playing) return;
    const timer = setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % chapters.length);
    }, 4800);
    return () => clearInterval(timer);
  }, [playing, chapters.length]);

  const current = chapters[activeIdx] || chapters[0];
  const code = CHAPTER_SNIPPETS[current.id] || CHAPTER_SNIPPETS.handshake;

  return (
    <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
        <div>
          <p className="font-mono text-xs font-semibold uppercase tracking-widest text-[var(--primary)]">
            {t.walkthrough.eyebrow}
          </p>
          <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-[var(--foreground)] sm:text-4xl">
            {t.walkthrough.heading}
          </h2>
          <p className="mt-2 max-w-2xl text-sm text-[var(--muted-foreground)] sm:text-base">
            {t.walkthrough.subheading}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setPlaying((v) => !v)}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-md border border-[var(--border-strong)] bg-[var(--card)] px-4 py-2 text-xs font-semibold text-[var(--foreground)] transition-colors duration-100 hover:bg-[var(--panel)]"
          >
            {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            <span>{playing ? t.walkthrough.pause : t.walkthrough.play}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setPlaying(false);
              setActiveIdx((prev) => (prev + 1) % chapters.length);
            }}
            aria-label="Next walkthrough stage"
            className="inline-flex min-h-[40px] items-center justify-center rounded-md border border-[var(--border-strong)] bg-[var(--card)] px-3 py-2 text-[var(--foreground)] transition-colors duration-100 hover:bg-[var(--panel)]"
          >
            <SkipForward className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Progress Scrubber */}
      <div className="mt-8 grid grid-cols-2 gap-2 sm:grid-cols-5">
        {chapters.map((ch, idx) => {
          const isCurrent = idx === activeIdx;
          return (
            <button
              key={ch.id}
              type="button"
              onClick={() => {
                setPlaying(false);
                setActiveIdx(idx);
              }}
              className="group text-left"
            >
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--panel)]">
                <div
                  className={`h-full transition-all duration-300 ${
                    isCurrent
                      ? 'w-full bg-[var(--primary)]'
                      : idx < activeIdx
                        ? 'w-full bg-[var(--connected)]'
                        : 'w-0'
                  }`}
                />
              </div>
              <span
                className={`mt-2 block truncate font-mono text-[11px] ${
                  isCurrent
                    ? 'font-semibold text-[var(--foreground)]'
                    : 'text-[var(--muted-foreground)] group-hover:text-[var(--foreground)]'
                }`}
              >
                {ch.tool}
              </span>
            </button>
          );
        })}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        {/* Stage List */}
        <div className="flex min-w-0 flex-col gap-2 lg:col-span-5">
          {chapters.map((ch, idx) => {
            const selected = idx === activeIdx;
            return (
              <button
                key={ch.id}
                type="button"
                onClick={() => {
                  setPlaying(false);
                  setActiveIdx(idx);
                }}
                className={`rounded-lg border p-4 text-left transition-colors duration-150 ${
                  selected
                    ? 'border-[var(--primary)] bg-[var(--card)]'
                    : 'border-[var(--border)] bg-[var(--card)]/40 hover:border-[var(--border-strong)]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display text-sm font-semibold text-[var(--foreground)]">
                    {ch.title}
                  </span>
                  <span className="rounded bg-[var(--panel)] px-2 py-0.5 font-mono text-[10px] text-[var(--muted-foreground)]">
                    {ch.tool}
                  </span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-[var(--muted-foreground)]">
                  {ch.summary}
                </p>
              </button>
            );
          })}
        </div>

        {/* Synchronized Wire Frame */}
        <div className="min-w-0 rounded-xl border border-[var(--border-strong)] bg-[var(--card)] p-5 lg:col-span-7">
          <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
            <div className="flex items-center gap-2 font-mono text-xs text-[var(--foreground)]">
              <Terminal className="h-4 w-4 text-[var(--primary)]" />
              <span>
                {t.walkthrough.stepOf} {activeIdx + 1}/{chapters.length} // {current.tool}
              </span>
            </div>
            <span className="font-mono text-[11px] text-[var(--connected)]">JSON-RPC 2.0</span>
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={current.id}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2, ease: [0, 0, 0.2, 1] }}
              className="mt-4 space-y-4"
            >
              <p className="text-sm text-[var(--foreground)]">{current.detail}</p>

              <div className="grid min-w-0 gap-3 md:grid-cols-2">
                <div className="min-w-0 rounded-lg border border-[var(--border)] bg-[var(--background)] p-3">
                  <div className="mb-2 font-mono text-[10px] uppercase tracking-wider text-[var(--muted-foreground)]">
                    Request
                  </div>
                  <pre className="max-w-full overflow-x-auto font-mono text-[11px] leading-relaxed text-[var(--foreground)]">
                    <code>{code.request}</code>
                  </pre>
                </div>

                <div className="min-w-0 rounded-lg border border-[var(--border)] bg-[var(--background)] p-3">
                  <div className="mb-2 font-mono text-[10px] uppercase tracking-wider text-[var(--connected)]">
                    Response
                  </div>
                  <pre className="max-w-full overflow-x-auto font-mono text-[11px] leading-relaxed text-[var(--foreground)]">
                    <code>{code.response}</code>
                  </pre>
                </div>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
