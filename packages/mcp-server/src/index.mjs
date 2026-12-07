import crypto from 'node:crypto';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import { z } from 'zod';
import { StudioBridgeBroker } from './bridge.mjs';
import { CATALOG_STATS, SHORTCUT_CATALOG } from './tools/catalog-1000.mjs';
import { createToolExecutor } from './tools/handlers.mjs';
import { TOOL_DEFINITIONS } from './tools/schemas.mjs';

export function createRoSightMcpServer(bridge) {
  const server = new McpServer(
    {
      name: 'rosight',
      version: '1.0.0',
    },
    {
      capabilities: {
        tools: {},
        resources: {},
        prompts: {},
      },
    }
  );

  const executeTool = createToolExecutor(bridge);

  for (const def of TOOL_DEFINITIONS) {
    server.registerTool(
      def.name,
      {
        description: def.description,
        inputSchema: def.schema.shape,
      },
      async (args) => {
        try {
          return await executeTool(def.name, args || {});
        } catch (err) {
          return {
            isError: true,
            content: [
              {
                type: 'text',
                text: JSON.stringify(
                  {
                    ok: false,
                    tool: def.name,
                    error: err?.message || String(err),
                  },
                  null,
                  2
                ),
              },
            ],
          };
        }
      }
    );
  }

  server.registerResource(
    'rosight-status',
    'rosight://status',
    {
      title: 'RoSight Bridge Status',
      description: 'Live Roblox Studio connection state, active sessions, and RTT latency.',
      mimeType: 'application/json',
    },
    async (uri) => {
      const status = await bridge.getStatusAsync();
      return {
        contents: [
          {
            uri: uri.href,
            mimeType: 'application/json',
            text: JSON.stringify(status, null, 2),
          },
        ],
      };
    }
  );

  server.registerResource(
    'rosight-scene-tree',
    'rosight://scene/tree',
    {
      title: 'Workspace Instance Tree',
      description: 'Live Workspace hierarchy snapshot from the active Roblox Studio place.',
      mimeType: 'application/json',
    },
    async (uri) => {
      let data;
      try {
        data = await bridge.dispatch('get_tree', { rootPath: 'game.Workspace', maxDepth: 3, maxChildren: 100 });
      } catch (err) {
        data = { connected: false, error: err.message };
      }
      return {
        contents: [
          {
            uri: uri.href,
            mimeType: 'application/json',
            text: JSON.stringify(data, null, 2),
          },
        ],
      };
    }
  );

  server.registerResource(
    'rosight-console-recent',
    'rosight://console/recent',
    {
      title: 'Recent Studio Console Output',
      description: 'Latest 100 print/warn/error entries streamed from Roblox Studio.',
      mimeType: 'application/json',
    },
    async (uri) => {
      const logs = await bridge.getConsoleLogsAsync(100, 'all');
      return {
        contents: [
          {
            uri: uri.href,
            mimeType: 'application/json',
            text: JSON.stringify(logs, null, 2),
          },
        ],
      };
    }
  );

  server.registerResource(
    'rosight-catalog-summary',
    'rosight://catalog/summary',
    {
      title: 'RoSight 1,250+ Extended Catalog Summary',
      description: 'Category counts and metadata for all 1,250+ executable Studio tools and keyboard shortcuts.',
      mimeType: 'application/json',
    },
    async (uri) => ({
      contents: [
        {
          uri: uri.href,
          mimeType: 'application/json',
          text: JSON.stringify({ coreToolsCount: TOOL_DEFINITIONS.length, ...CATALOG_STATS }, null, 2),
        },
      ],
    })
  );

  server.registerResource(
    'rosight-shortcuts-all',
    'rosight://shortcuts/all',
    {
      title: 'RoSight Roblox Studio Keyboard Shortcuts',
      description: 'Complete list of all supported Ctrl, Shift, Alt, and Function keyboard shortcuts.',
      mimeType: 'application/json',
    },
    async (uri) => ({
      contents: [
        {
          uri: uri.href,
          mimeType: 'application/json',
          text: JSON.stringify(
            {
              count: SHORTCUT_CATALOG.length,
              shortcuts: SHORTCUT_CATALOG.map((s) => ({
                id: s.id,
                name: s.name,
                shortcut: s.shortcut,
                modifiers: s.modifiers,
                key: s.key,
              })),
            },
            null,
            2
          ),
        },
      ],
    })
  );

  server.registerPrompt(
    'inspect-and-fix-scene',
    {
      description: 'Capture live Studio viewport + window screenshots, scan geometry, and repair alignment or lighting issues.',
      argsSchema: {
        targetPath: z.string().optional().describe('Instance path to inspect (default game.Workspace)'),
      },
    },
    async ({ targetPath }) => ({
      messages: [
        {
          role: 'user',
          content: {
            type: 'text',
            text: `Inspect ${targetPath || 'game.Workspace'} in Roblox Studio. First call studio_get_status, studio_get_tree, studio_spatial_scan, and studio_capture_viewport + studio_capture_window to see the live scene. Identify any floating geometry, clipping, or lighting defects, fix them using studio_transform_instance / studio_set_properties / studio_configure_lighting, and capture a verification screenshot.`,
          },
        },
      ],
    })
  );

  server.registerPrompt(
    'build-playable-mechanic',
    {
      description: 'Author a complete 3D prefab + Luau server/client scripts and verify it in Studio Run mode.',
      argsSchema: {
        feature: z.string().describe('Mechanic to build (e.g. rotating checkpoint beacon or door trigger)'),
      },
    },
    async ({ feature }) => ({
      messages: [
        {
          role: 'user',
          content: {
            type: 'text',
            text: `Build "${feature}" inside the connected Roblox Studio place. Create the 3D parts via studio_build_composite, write modular Luau scripts via studio_write_script, frame the result with studio_set_camera, run a playtest via studio_playtest_control, verify zero errors with studio_get_console_output, and capture proof with studio_capture_viewport.`,
          },
        },
      ],
    })
  );

  server.registerPrompt(
    'visual-qa-audit',
    {
      description: 'Perform a 4-angle orbital visual audit and UI bounds check on a Roblox Studio model or interface.',
      argsSchema: {
        targetPath: z.string().optional().describe('Model or ScreenGui path'),
      },
    },
    async ({ targetPath }) => ({
      messages: [
        {
          role: 'user',
          content: {
            type: 'text',
            text: `Run a thorough visual QA audit on ${targetPath || 'game.Workspace'}. Call studio_capture_multiview and studio_get_gui_layout, inspect every rendered frame for visual alignment, contrast, lighting, and ZIndex issues, and summarize concrete fixes.`,
          },
        },
      ],
    })
  );

  return server;
}

export function attachStreamableHttpMcp(bridge) {
  const transports = new Map();

  bridge.setHttpMcpHandler(async (req, res) => {
    const sessionHeader = req.headers['mcp-session-id'];
    const sessionId = Array.isArray(sessionHeader) ? sessionHeader[0] : sessionHeader;

    if (sessionId && transports.has(sessionId)) {
      const entry = transports.get(sessionId);
      await entry.transport.handleRequest(req, res);
      return;
    }

    if (req.method === 'POST') {
      const transport = new StreamableHTTPServerTransport({
        sessionIdGenerator: () => crypto.randomUUID(),
        onsessioninitialized: (sid) => {
          transports.set(sid, { transport, server });
        },
      });
      transport.onclose = () => {
        if (transport.sessionId) {
          transports.delete(transport.sessionId);
        }
      };
      const server = createRoSightMcpServer(bridge);
      await server.connect(transport);
      await transport.handleRequest(req, res);
      return;
    }

    res.writeHead(400, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'Invalid or missing MCP session' }));
  });
}

export async function runStdioServer() {
  const bridge = new StudioBridgeBroker();
  await bridge.start();
  if (bridge.mode === 'broker') {
    attachStreamableHttpMcp(bridge);
  }
  const server = createRoSightMcpServer(bridge);
  const transport = new StdioServerTransport();
  await server.connect(transport);

  const shutdown = async () => {
    await server.close().catch(() => {});
    await bridge.stop().catch(() => {});
    process.exit(0);
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

export async function runBridgeDaemon() {
  const bridge = new StudioBridgeBroker();
  const info = await bridge.start();
  if (info.mode === 'proxy') {
    process.stdout.write(
      JSON.stringify({ ok: true, mode: 'already_running', port: info.port, health: info.remote }) + '\n'
    );
    return bridge;
  }
  attachStreamableHttpMcp(bridge);
  process.stdout.write(
    JSON.stringify({
      ok: true,
      mode: 'broker',
      port: info.port,
      mcpEndpoint: `http://127.0.0.1:${info.port}/mcp`,
      healthEndpoint: `http://127.0.0.1:${info.port}/health`,
    }) + '\n'
  );
  return bridge;
}
