'use client';

import React, { useState } from 'react';
import { Check, Copy, Terminal } from 'lucide-react';
import { useApp } from './AppProvider';

type ClientId =
  | 'antigravity'
  | 'claude-desktop'
  | 'claude-code'
  | 'cursor'
  | 'windsurf'
  | 'vscode'
  | 'codex'
  | 'http';

const CLIENTS: Array<{ id: ClientId; label: string; fileHint: string }> = [
  { id: 'antigravity', label: 'Antigravity', fileHint: '~/.gemini/antigravity/mcp_config.json' },
  { id: 'claude-desktop', label: 'Claude Desktop', fileHint: 'claude_desktop_config.json' },
  { id: 'claude-code', label: 'Claude Code', fileHint: 'Terminal CLI' },
  { id: 'cursor', label: 'Cursor', fileHint: '.cursor/mcp.json' },
  { id: 'windsurf', label: 'Windsurf', fileHint: '~/.codeium/windsurf/mcp_config.json' },
  { id: 'vscode', label: 'VS Code', fileHint: '.vscode/mcp.json' },
  { id: 'codex', label: 'Codex CLI', fileHint: '~/.codex/config.toml' },
  { id: 'http', label: 'Streamable HTTP', fileHint: 'HTTP MCP 2025-03-26' },
];

function buildSnippet(client: ClientId, os: 'windows' | 'macos'): string {
  const cliPath =
    os === 'windows'
      ? 'E:\\000VSCODE PROJECT MULAI DARI DESEMBER 2025\\rosight\\packages\\mcp-server\\bin\\rosight.mjs'
      : '~/rosight/packages/mcp-server/bin/rosight.mjs';

  if (client === 'http') {
    return JSON.stringify(
      {
        mcpServers: {
          rosight: {
            url: 'http://127.0.0.1:44755/mcp',
          },
        },
      },
      null,
      2
    );
  }

  if (client === 'claude-code') {
    return `claude mcp add rosight -- node "${cliPath}" stdio`;
  }

  if (client === 'codex') {
    const escaped = os === 'windows' ? cliPath.replace(/\\/g, '\\\\') : cliPath;
    return `[mcp_servers.rosight]\ncommand = "node"\nargs = ["${escaped}", "stdio"]\n\n[mcp_servers.rosight.env]\nROSIGHT_BRIDGE_PORT = "44755"`;
  }

  if (client === 'vscode') {
    return JSON.stringify(
      {
        servers: {
          rosight: {
            type: 'stdio',
            command: 'node',
            args: [cliPath, 'stdio'],
            env: { ROSIGHT_BRIDGE_PORT: '44755' },
          },
        },
      },
      null,
      2
    );
  }

  return JSON.stringify(
    {
      mcpServers: {
        rosight: {
          command: 'node',
          args: [cliPath, 'stdio'],
          env: { ROSIGHT_BRIDGE_PORT: '44755' },
        },
      },
    },
    null,
    2
  );
}

export function ClientConfigHub() {
  const { t } = useApp();
  const [selectedClient, setSelectedClient] = useState<ClientId>('antigravity');
  const [os, setOs] = useState<'windows' | 'macos'>('windows');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const activeMeta = CLIENTS.find((c) => c.id === selectedClient) || CLIENTS[0];
  const snippet = buildSnippet(selectedClient, os);
  const installCmd = 'node packages/mcp-server/bin/rosight.mjs install';

  const copyText = async (id: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // Clipboard blocked in restricted context
    }
  };

  return (
    <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <p className="font-mono text-xs font-semibold uppercase tracking-widest text-[var(--primary)]">
            {t.clients.eyebrow}
          </p>
          <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-[var(--foreground)] sm:text-4xl">
            {t.clients.heading}
          </h2>
          <p className="mt-2 max-w-2xl text-sm text-[var(--muted-foreground)] sm:text-base">
            {t.clients.subheading}
          </p>
        </div>

        <div className="flex items-center rounded-md border border-[var(--border-strong)] bg-[var(--card)] p-0.5 self-start">
          {(['windows', 'macos'] as const).map((targetOs) => (
            <button
              key={targetOs}
              type="button"
              onClick={() => setOs(targetOs)}
              className={`rounded px-3 py-1.5 font-mono text-xs font-medium transition-colors duration-100 ${
                os === targetOs
                  ? 'bg-[var(--primary)] text-[var(--primary-foreground)]'
                  : 'text-[var(--muted-foreground)] hover:text-[var(--foreground)]'
              }`}
            >
              {targetOs === 'windows' ? t.clients.windows : t.clients.macos}
            </button>
          ))}
        </div>
      </div>

      {/* One-step install command */}
      <div className="mt-8 flex flex-col justify-between gap-3 rounded-xl border border-[var(--border-strong)] bg-[var(--card)] p-4 sm:flex-row sm:items-center">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-[var(--panel)] text-[var(--primary)]">
            <Terminal className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-medium text-[var(--muted-foreground)]">
              {t.clients.installCmdTitle}
            </div>
            <code className="block truncate font-mono text-xs text-[var(--foreground)] sm:text-sm">
              {installCmd}
            </code>
          </div>
        </div>
        <button
          type="button"
          onClick={() => copyText('install', installCmd)}
          className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-md border border-[var(--border-strong)] bg-[var(--panel)] px-3.5 py-1.5 font-mono text-xs font-medium text-[var(--foreground)] transition-colors duration-100 hover:border-[var(--primary)]"
        >
          {copiedId === 'install' ? <Check className="h-3.5 w-3.5 text-[var(--connected)]" /> : <Copy className="h-3.5 w-3.5" />}
          <span>{copiedId === 'install' ? t.hero.copied : t.hero.copy}</span>
        </button>
      </div>

      {/* Client Tabs + Config Box */}
      <div className="mt-4 overflow-hidden rounded-xl border border-[var(--border-strong)] bg-[var(--card)]">
        <div className="flex flex-wrap gap-1 border-b border-[var(--border)] bg-[var(--panel)]/60 p-2">
          {CLIENTS.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setSelectedClient(c.id)}
              className={`rounded-md px-3 py-2 text-xs font-medium transition-colors duration-100 ${
                selectedClient === c.id
                  ? 'bg-[var(--card)] text-[var(--foreground)] shadow-xs ring-1 ring-[var(--border-strong)]'
                  : 'text-[var(--muted-foreground)] hover:text-[var(--foreground)]'
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>

        <div className="min-w-0 p-5">
          <div className="flex items-center justify-between gap-2 pb-3">
            <span className="truncate font-mono text-xs text-[var(--muted-foreground)]">
              {activeMeta.fileHint}
            </span>
            <button
              type="button"
              onClick={() => copyText('snippet', snippet)}
              className="inline-flex min-h-[34px] shrink-0 items-center gap-1.5 rounded-md border border-[var(--border-strong)] bg-[var(--panel)] px-3 py-1 font-mono text-xs font-medium text-[var(--foreground)] transition-colors duration-100 hover:border-[var(--primary)]"
            >
              {copiedId === 'snippet' ? <Check className="h-3.5 w-3.5 text-[var(--connected)]" /> : <Copy className="h-3.5 w-3.5" />}
              <span>{copiedId === 'snippet' ? t.hero.copied : t.hero.copy}</span>
            </button>
          </div>
          <pre className="max-w-full overflow-x-auto rounded-lg border border-[var(--border)] bg-[var(--background)] p-4 font-mono text-xs leading-relaxed text-[var(--foreground)]">
            <code>{snippet}</code>
          </pre>
        </div>
      </div>
    </section>
  );
}
