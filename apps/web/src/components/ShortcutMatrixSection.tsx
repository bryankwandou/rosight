'use client';

import React, { useMemo, useState } from 'react';
import { Command, Keyboard, Layers, Monitor, Play } from 'lucide-react';
import {
  EXTENDED_CATALOG_DOMAINS,
  EXTENDED_CATALOG_TOTAL,
  FEATURED_SHORTCUTS,
  SHORTCUTS_TOTAL,
  type FeaturedShortcut,
} from '@/lib/tool-catalog';

type GroupFilter =
  | 'all'
  | 'ctrl'
  | 'shift'
  | 'alt'
  | 'ctrl_shift'
  | 'ctrl_alt'
  | 'shift_alt'
  | 'function_camera';

const FILTER_TABS: Array<{ id: GroupFilter; label: string }> = [
  { id: 'all', label: 'All Combos' },
  { id: 'ctrl', label: 'Ctrl' },
  { id: 'shift', label: 'Shift' },
  { id: 'alt', label: 'Alt' },
  { id: 'ctrl_shift', label: 'Ctrl+Shift' },
  { id: 'ctrl_alt', label: 'Ctrl+Alt' },
  { id: 'shift_alt', label: 'Shift+Alt' },
  { id: 'function_camera', label: 'Function / Camera' },
];

export function ShortcutMatrixSection() {
  const [groupFilter, setGroupFilter] = useState<GroupFilter>('all');
  const [selectedShortcut, setSelectedShortcut] = useState<FeaturedShortcut>(FEATURED_SHORTCUTS[12]);
  const [rpcOutput, setRpcOutput] = useState<string>('');
  const [testing, setTesting] = useState(false);

  const visibleShortcuts = useMemo(() => {
    return FEATURED_SHORTCUTS.filter((item) => {
      if (groupFilter === 'all') return true;
      if (groupFilter === 'function_camera') {
        return item.group === 'function' || item.group === 'camera';
      }
      return item.group === groupFilter;
    });
  }, [groupFilter]);

  const dispatchPreview = async (toolName: string, args: Record<string, unknown>) => {
    setTesting(true);
    try {
      const res = await fetch('/api/mcp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          jsonrpc: '2.0',
          id: Date.now(),
          method: 'tools/call',
          params: { name: toolName, arguments: args },
        }),
      });
      const json = await res.json();
      setRpcOutput(JSON.stringify(json, null, 2));
    } catch (err) {
      setRpcOutput(
        JSON.stringify({ error: err instanceof Error ? err.message : 'Request failed' }, null, 2)
      );
    } finally {
      setTesting(false);
    }
  };

  const activeMods = new Set(selectedShortcut.modifiers.map((m) => m.toLowerCase()));

  return (
    <section className="border-t border-[var(--border)] bg-[var(--panel)]/25">
      <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <p className="font-mono text-xs font-semibold uppercase tracking-widest text-[var(--primary)]">
              {SHORTCUTS_TOTAL} KEYBOARD SHORTCUTS &amp; {EXTENDED_CATALOG_TOTAL.toLocaleString()}+ STUDIO COMMANDS
            </p>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-[var(--foreground)] sm:text-4xl">
              Full Ctrl, Shift, Alt, Mouse &amp; Desktop 2 Control
            </h2>
            <p className="mt-2 text-sm text-[var(--muted-foreground)] sm:text-base">
              Every Studio ribbon shortcut, modifier chord, Luau template, prefab generator, and Virtual Desktop action is callable natively over MCP.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-strong)] bg-[var(--card)] px-3 py-1.5 font-mono text-xs text-[var(--foreground)]">
              <Keyboard className="h-3.5 w-3.5 text-[var(--primary)]" />
              <span>{SHORTCUTS_TOTAL} Shortcuts</span>
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-strong)] bg-[var(--card)] px-3 py-1.5 font-mono text-xs text-[var(--foreground)]">
              <Layers className="h-3.5 w-3.5 text-[var(--connected)]" />
              <span>{EXTENDED_CATALOG_TOTAL.toLocaleString()}+ Actions</span>
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-strong)] bg-[var(--card)] px-3 py-1.5 font-mono text-xs text-[var(--foreground)]">
              <Monitor className="h-3.5 w-3.5 text-[var(--primary)]" />
              <span>Desktop 2 Ready</span>
            </span>
          </div>
        </div>

        {/* Interactive Keycap Deck + Shortcut Grid */}
        <div className="mt-8 grid gap-6 lg:grid-cols-12">
          <div className="min-w-0 rounded-xl border border-[var(--border-strong)] bg-[var(--card)] p-5 lg:col-span-7">
            <div className="flex flex-wrap gap-1.5 border-b border-[var(--border)] pb-4">
              {FILTER_TABS.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setGroupFilter(tab.id)}
                  className={`rounded-md px-2.5 py-1.5 font-mono text-[11px] font-medium transition-colors duration-100 ${
                    groupFilter === tab.id
                      ? 'bg-[var(--primary)] text-[var(--primary-foreground)]'
                      : 'border border-[var(--border)] bg-[var(--background)] text-[var(--muted-foreground)] hover:text-[var(--foreground)]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="mt-4 grid max-h-[360px] gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
              {visibleShortcuts.map((item) => {
                const isSelected = selectedShortcut.id === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelectedShortcut(item)}
                    className={`flex min-w-0 flex-col justify-between rounded-lg border p-3 text-left transition-colors duration-100 ${
                      isSelected
                        ? 'border-[var(--primary)] bg-[var(--panel)]'
                        : 'border-[var(--border)] bg-[var(--background)]/70 hover:border-[var(--border-strong)]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-xs font-semibold text-[var(--foreground)]">
                        {item.name}
                      </span>
                      <kbd className="shrink-0 rounded border border-[var(--border-strong)] bg-[var(--card)] px-2 py-0.5 font-mono text-[11px] font-semibold text-[var(--primary)]">
                        {item.shortcut}
                      </kbd>
                    </div>
                    <p className="mt-1.5 line-clamp-1 text-[11px] text-[var(--muted-foreground)]">
                      {item.description}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Keycap Visualizer & MCP Dispatch */}
          <div className="flex min-w-0 flex-col justify-between rounded-xl border border-[var(--border-strong)] bg-[var(--card)] p-5 lg:col-span-5">
            <div>
              <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
                <span className="font-mono text-xs font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
                  Win32 SendInput Chord
                </span>
                <span className="font-mono text-xs font-semibold text-[var(--primary)]">
                  {selectedShortcut.shortcut}
                </span>
              </div>

              {/* Visual Keycaps */}
              <div className="mt-5 flex flex-wrap items-center gap-2">
                {(['Ctrl', 'Shift', 'Alt', 'Win'] as const).map((mod) => {
                  const active = activeMods.has(mod.toLowerCase());
                  return (
                    <div
                      key={mod}
                      className={`flex h-11 min-w-[60px] items-center justify-center rounded-lg border px-3 font-mono text-xs font-bold transition-all duration-100 ${
                        active
                          ? 'border-[var(--primary)] bg-[var(--primary)] text-[var(--primary-foreground)] shadow-sm'
                          : 'border-[var(--border)] bg-[var(--background)] text-[var(--muted-foreground)] opacity-55'
                      }`}
                    >
                      {mod}
                    </div>
                  );
                })}
                <span className="font-mono text-sm text-[var(--muted-foreground)]">+</span>
                <div className="flex h-11 min-w-[68px] items-center justify-center rounded-lg border border-[var(--connected)] bg-[var(--panel)] px-4 font-mono text-sm font-bold text-[var(--connected)]">
                  {selectedShortcut.key}
                </div>
              </div>

              <p className="mt-4 text-xs leading-relaxed text-[var(--muted-foreground)]">
                {selectedShortcut.description}
              </p>

              <div className="mt-4 rounded-lg border border-[var(--border)] bg-[var(--background)] p-3">
                <div className="mb-1.5 flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-[var(--muted-foreground)]">
                  <span>MCP studio_send_shortcut</span>
                  <span>catalogId: {selectedShortcut.id}</span>
                </div>
                <pre className="max-w-full overflow-x-auto font-mono text-[11px] text-[var(--foreground)]">
                  <code>
                    {JSON.stringify(
                      {
                        tool: 'studio_send_shortcut',
                        arguments: {
                          shortcut: selectedShortcut.shortcut,
                          holdMs: 35,
                          focusStudio: true,
                        },
                      },
                      null,
                      2
                    )}
                  </code>
                </pre>
              </div>
            </div>

            <div className="mt-4 space-y-3">
              <button
                type="button"
                disabled={testing}
                onClick={() =>
                  dispatchPreview('studio_send_shortcut', {
                    shortcut: selectedShortcut.shortcut,
                    holdMs: 35,
                    dryRun: true,
                  })
                }
                className="inline-flex min-h-[40px] w-full items-center justify-center gap-2 rounded-md bg-[var(--primary)] px-4 py-2 text-xs font-semibold text-[var(--primary-foreground)] transition-colors duration-100 hover:bg-[var(--primary-hover)] disabled:opacity-60"
              >
                <Play className="h-3.5 w-3.5" />
                <span>{testing ? 'Validating...' : `Test ${selectedShortcut.shortcut} via MCP`}</span>
              </button>

              {rpcOutput && (
                <pre className="max-h-36 max-w-full overflow-auto rounded-lg border border-[var(--border)] bg-[var(--background)] p-3 font-mono text-[11px] text-[var(--foreground)]">
                  <code>{rpcOutput}</code>
                </pre>
              )}
            </div>
          </div>
        </div>

        {/* 10-Domain Extended Command Matrix */}
        <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {EXTENDED_CATALOG_DOMAINS.map((dom) => (
            <button
              key={dom.id}
              type="button"
              onClick={() =>
                dispatchPreview('studio_catalog_search', {
                  category: dom.id,
                  limit: 20,
                })
              }
              className="flex min-w-0 flex-col justify-between rounded-xl border border-[var(--border)] bg-[var(--card)] p-4 text-left transition-colors duration-100 hover:border-[var(--primary)]"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <Command className="h-4 w-4 shrink-0 text-[var(--primary)]" />
                  <span className="rounded bg-[var(--panel)] px-2 py-0.5 font-mono text-[11px] font-semibold text-[var(--foreground)]">
                    {dom.count}
                  </span>
                </div>
                <div className="mt-2.5 text-xs font-semibold text-[var(--foreground)]">
                  {dom.label}
                </div>
                <p className="mt-1 text-[11px] leading-relaxed text-[var(--muted-foreground)]">
                  {dom.description}
                </p>
              </div>
              <div className="mt-3 truncate font-mono text-[10px] text-[var(--primary)]">
                {dom.sampleToolId}
              </div>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
