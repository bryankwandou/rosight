'use client';

import React from 'react';
import { ClientConfigHub } from '@/components/ClientConfigHub';

export default function DocsPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="max-w-3xl">
        <p className="font-mono text-xs font-semibold uppercase tracking-widest text-[var(--primary)]">
          NATIVE SETUP & PROTOCOL GUIDE
        </p>
        <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-[var(--foreground)] sm:text-4xl">
          Connect Roblox Studio to Antigravity and any MCP client
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-[var(--muted-foreground)] sm:text-base">
          RoSight uses a dual-transport local architecture: your AI client speaks MCP over stdio or Streamable HTTP to the shared localhost broker on 127.0.0.1:44755, while the RoSight.rbxmx plugin inside Roblox Studio executes commands in real time.
        </p>
      </div>

      <div className="mt-10 grid gap-6 md:grid-cols-3">
        {[
          {
            step: 'STEP 01',
            title: 'Install Plugin & MCP Config',
            body: 'Run `node packages/mcp-server/bin/rosight.mjs install` to compile RoSight.rbxmx into %LOCALAPPDATA%\\Roblox\\Plugins, generate ~/.rosight/bridge-token, and register rosight inside Antigravity mcp_config.json.',
          },
          {
            step: 'STEP 02',
            title: 'Open Roblox Studio',
            body: 'Open any place or examples/rosight-sandbox.rbxlx in Roblox Studio. Allow localhost HTTP requests if prompted once for 127.0.0.1:44755. Click the RoSight MCP toolbar button to view live RTT latency.',
          },
          {
            step: 'STEP 03',
            title: 'Verify & Operate Live',
            body: 'Run `node packages/mcp-server/bin/rosight.mjs doctor` to confirm Studio, plugin, and config health. Set ROBLOX_OPEN_CLOUD_API_KEY in your environment when publishing places or uploading assets.',
          },
        ].map((card) => (
          <div
            key={card.step}
            className="rounded-xl border border-[var(--border-strong)] bg-[var(--card)] p-5"
          >
            <div className="font-mono text-xs font-semibold text-[var(--primary)]">{card.step}</div>
            <h2 className="mt-2 font-display text-lg font-semibold text-[var(--foreground)]">
              {card.title}
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-[var(--muted-foreground)]">{card.body}</p>
          </div>
        ))}
      </div>

      <div className="mt-8">
        <ClientConfigHub />
      </div>
    </div>
  );
}
