'use client';

import React, { useMemo, useState } from 'react';
import { Play, Search } from 'lucide-react';
import {
  CATEGORY_LABELS,
  TOOL_CATALOG,
  type ToolCatalogEntry,
  type ToolCategory,
} from '@/lib/tool-catalog';
import { useApp } from './AppProvider';

export function ToolCatalogExplorer({ limit }: { limit?: number }) {
  const { t } = useApp();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<ToolCategory | 'all'>('all');
  const [selectedTool, setSelectedTool] = useState<ToolCatalogEntry>(TOOL_CATALOG[0]);
  const [argsText, setArgsText] = useState(JSON.stringify(TOOL_CATALOG[0].sampleArgs, null, 2));
  const [outputText, setOutputText] = useState<string>('');
  const [running, setRunning] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = TOOL_CATALOG.filter((tool) => {
      if (category !== 'all' && tool.category !== category) return false;
      if (!q) return true;
      return (
        tool.name.toLowerCase().includes(q) ||
        tool.description.toLowerCase().includes(q) ||
        tool.category.toLowerCase().includes(q)
      );
    });
    return limit ? list.slice(0, limit) : list;
  }, [category, limit, query]);

  const handleSelectTool = (tool: ToolCatalogEntry) => {
    setSelectedTool(tool);
    setArgsText(JSON.stringify(tool.sampleArgs, null, 2));
    setOutputText('');
  };

  const handleExecute = async () => {
    setRunning(true);
    try {
      const parsedArgs = argsText.trim() ? JSON.parse(argsText) : {};
      const res = await fetch('/api/mcp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          jsonrpc: '2.0',
          id: Date.now(),
          method: 'tools/call',
          params: { name: selectedTool.name, arguments: parsedArgs },
        }),
      });
      const json = await res.json();
      setOutputText(JSON.stringify(json, null, 2));
    } catch (err) {
      setOutputText(
        JSON.stringify({ error: err instanceof Error ? err.message : 'Execution failed' }, null, 2)
      );
    } finally {
      setRunning(false);
    }
  };

  return (
    <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
      <div className="max-w-2xl">
        <p className="font-mono text-xs font-semibold uppercase tracking-widest text-[var(--primary)]">
          {t.catalog.eyebrow}
        </p>
        <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-[var(--foreground)] sm:text-4xl">
          {t.catalog.heading}
        </h2>
        <p className="mt-2 text-sm text-[var(--muted-foreground)] sm:text-base">
          {t.catalog.subheading}
        </p>
      </div>

      {/* Filters */}
      <div className="mt-8 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted-foreground)]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.catalog.searchPlaceholder}
            className="h-10 w-full rounded-md border border-[var(--border-strong)] bg-[var(--card)] pl-9 pr-3 text-sm text-[var(--foreground)] placeholder:text-[var(--muted-foreground)]"
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setCategory('all')}
            className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors duration-100 ${
              category === 'all'
                ? 'bg-[var(--primary)] text-[var(--primary-foreground)]'
                : 'border border-[var(--border)] bg-[var(--card)] text-[var(--muted-foreground)] hover:text-[var(--foreground)]'
            }`}
          >
            {t.catalog.allCategories} ({TOOL_CATALOG.length})
          </button>
          {(Object.keys(CATEGORY_LABELS) as ToolCategory[]).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors duration-100 ${
                category === cat
                  ? 'bg-[var(--primary)] text-[var(--primary-foreground)]'
                  : 'border border-[var(--border)] bg-[var(--card)] text-[var(--muted-foreground)] hover:text-[var(--foreground)]'
              }`}
            >
              {CATEGORY_LABELS[cat]}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        {/* Tool List */}
        <div className="max-h-[540px] min-w-0 space-y-2 overflow-y-auto pr-1 lg:col-span-6">
          {filtered.map((tool) => {
            const active = selectedTool.name === tool.name;
            return (
              <button
                key={tool.name}
                type="button"
                onClick={() => handleSelectTool(tool)}
                className={`w-full rounded-lg border p-3.5 text-left transition-colors duration-100 ${
                  active
                    ? 'border-[var(--primary)] bg-[var(--card)]'
                    : 'border-[var(--border)] bg-[var(--card)]/50 hover:border-[var(--border-strong)]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <code className="font-mono text-xs font-semibold text-[var(--foreground)]">
                    {tool.name}
                  </code>
                  <span className="rounded bg-[var(--panel)] px-2 py-0.5 font-mono text-[10px] text-[var(--muted-foreground)]">
                    {CATEGORY_LABELS[tool.category]}
                  </span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-[var(--muted-foreground)]">
                  {tool.description}
                </p>
              </button>
            );
          })}
        </div>

        {/* Live Inspector & Playground */}
        <div className="min-w-0 rounded-xl border border-[var(--border-strong)] bg-[var(--card)] p-5 lg:col-span-6">
          <div className="flex flex-col items-start justify-between gap-3 border-b border-[var(--border)] pb-4 sm:flex-row">
            <div className="min-w-0">
              <code className="break-all font-mono text-sm font-semibold text-[var(--primary)]">
                {selectedTool.name}
              </code>
              <p className="mt-1 text-xs text-[var(--muted-foreground)]">{selectedTool.description}</p>
            </div>
            <button
              type="button"
              onClick={handleExecute}
              disabled={running}
              className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-md bg-[var(--primary)] px-3.5 py-2 text-xs font-semibold text-[var(--primary-foreground)] transition-colors duration-100 hover:bg-[var(--primary-hover)] disabled:opacity-60"
            >
              <Play className="h-3.5 w-3.5" />
              <span>{running ? 'Running...' : t.catalog.runInPlayground}</span>
            </button>
          </div>

          <div className="mt-4">
            <h3 className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
              {t.catalog.parameters}
            </h3>
            {selectedTool.params.length === 0 ? (
              <p className="mt-2 text-xs text-[var(--muted-foreground)]">{t.catalog.noParams}</p>
            ) : (
              <div className="mt-2 overflow-x-auto rounded-lg border border-[var(--border)]">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[var(--panel)]/60 font-mono text-[10px] uppercase text-[var(--muted-foreground)]">
                    <tr>
                      <th className="px-3 py-2">Param</th>
                      <th className="px-3 py-2">Type</th>
                      <th className="px-3 py-2">Req</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border)]">
                    {selectedTool.params.map((p) => (
                      <tr key={p.name}>
                        <td className="px-3 py-2 font-mono text-[var(--foreground)]">{p.name}</td>
                        <td className="px-3 py-2 font-mono text-[var(--muted-foreground)]">{p.type}</td>
                        <td className="px-3 py-2 font-mono text-[var(--muted-foreground)]">
                          {p.required ? 'yes' : 'no'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="mt-4">
            <label className="block font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
              JSON Arguments
            </label>
            <textarea
              value={argsText}
              onChange={(e) => setArgsText(e.target.value)}
              rows={5}
              className="mt-1.5 w-full rounded-lg border border-[var(--border)] bg-[var(--background)] p-3 font-mono text-xs text-[var(--foreground)]"
            />
          </div>

          {outputText && (
            <div className="mt-4">
              <div className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--connected)]">
                {t.catalog.response}
              </div>
              <pre className="mt-1.5 max-h-52 overflow-auto rounded-lg border border-[var(--border)] bg-[var(--background)] p-3 font-mono text-[11px] text-[var(--foreground)]">
                <code>{outputText}</code>
              </pre>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
