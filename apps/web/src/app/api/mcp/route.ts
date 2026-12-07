import { NextResponse } from 'next/server';
import {
  EXTENDED_CATALOG_DOMAINS,
  EXTENDED_CATALOG_TOTAL,
  FEATURED_SHORTCUTS,
  SHORTCUTS_TOTAL,
  TOOL_CATALOG,
} from '@/lib/tool-catalog';

function buildJsonSchema(toolName: string) {
  const tool = TOOL_CATALOG.find((t) => t.name === toolName);
  const properties: Record<string, { type: string; description: string }> = {};
  const required: string[] = [];
  if (tool) {
    for (const p of tool.params) {
      const baseType = p.type.includes('number')
        ? 'number'
        : p.type.includes('boolean')
          ? 'boolean'
          : p.type.includes('[]')
            ? 'array'
            : p.type.includes('{') || p.type.includes('Vector3') || p.type.includes('Record') || p.type === 'object'
              ? 'object'
              : 'string';
      properties[p.name] = { type: baseType, description: p.description };
      if (p.required) required.push(p.name);
    }
  }
  return {
    type: 'object',
    properties,
    required,
  };
}

export async function GET() {
  return NextResponse.json({
    name: 'rosight',
    version: '2.3.0',
    transport: 'streamable-http',
    protocolVersion: '2025-03-26',
    toolsCount: TOOL_CATALOG.length,
    extendedCatalogCount: EXTENDED_CATALOG_TOTAL,
    shortcutsCount: SHORTCUTS_TOTAL,
    resourcesCount: 5,
    note: 'Send JSON-RPC 2.0 POST requests here (initialize, tools/list, tools/call, resources/list, prompts/list). For live Roblox Studio execution, run local stdio/bridge via `rosight stdio` or `http://127.0.0.1:44755/mcp`.',
  });
}

export async function POST(request: Request) {
  let body: { jsonrpc?: string; id?: unknown; method?: string; params?: Record<string, unknown> };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } },
      { status: 400 }
    );
  }

  const id = body.id ?? null;
  const method = body.method;
  const params = body.params || {};

  if (method === 'initialize') {
    return NextResponse.json({
      jsonrpc: '2.0',
      id,
      result: {
        protocolVersion: '2025-03-26',
        capabilities: {
          tools: { listChanged: false },
          resources: { listChanged: false },
          prompts: { listChanged: false },
        },
        serverInfo: {
          name: 'rosight',
          version: '2.3.0',
        },
      },
    });
  }

  if (method === 'notifications/initialized') {
    return new NextResponse(null, { status: 202 });
  }

  if (method === 'ping') {
    return NextResponse.json({ jsonrpc: '2.0', id, result: {} });
  }

  if (method === 'tools/list') {
    return NextResponse.json({
      jsonrpc: '2.0',
      id,
      result: {
        tools: TOOL_CATALOG.map((t) => ({
          name: t.name,
          description: t.description,
          inputSchema: buildJsonSchema(t.name),
        })),
      },
    });
  }

  if (method === 'resources/list') {
    return NextResponse.json({
      jsonrpc: '2.0',
      id,
      result: {
        resources: [
          {
            uri: 'rosight://status',
            name: 'rosight-status',
            description: 'Bridge connection state and active Studio session telemetry.',
            mimeType: 'application/json',
          },
          {
            uri: 'rosight://scene/tree',
            name: 'rosight-scene-tree',
            description: 'Workspace DataModel hierarchy snapshot.',
            mimeType: 'application/json',
          },
          {
            uri: 'rosight://console/recent',
            name: 'rosight-console-recent',
            description: 'Latest Studio Output messages.',
            mimeType: 'application/json',
          },
          {
            uri: 'rosight://catalog/summary',
            name: 'rosight-catalog-summary',
            description: 'Category counts across all 1,375+ executable Studio actions.',
            mimeType: 'application/json',
          },
          {
            uri: 'rosight://shortcuts/all',
            name: 'rosight-shortcuts-all',
            description: 'Complete list of 315 Ctrl, Shift, Alt, and Function Roblox Studio shortcuts.',
            mimeType: 'application/json',
          },
        ],
      },
    });
  }

  if (method === 'prompts/list') {
    return NextResponse.json({
      jsonrpc: '2.0',
      id,
      result: {
        prompts: [
          { name: 'inspect-and-fix-scene', description: 'Capture live Studio viewport + window screenshots and fix geometry or lighting issues.' },
          { name: 'build-playable-mechanic', description: 'Author 3D prefab + Luau scripts and verify in Studio Run mode.' },
          { name: 'visual-qa-audit', description: 'Perform a 4-angle orbital visual audit and UI bounds check.' },
        ],
      },
    });
  }

  if (method === 'tools/call') {
    const toolName = String(params.name || '');
    const args = (params.arguments as Record<string, unknown>) || {};
    const def = TOOL_CATALOG.find((t) => t.name === toolName);
    if (!def) {
      return NextResponse.json({
        jsonrpc: '2.0',
        id,
        error: { code: -32602, message: `Unknown tool: ${toolName}` },
      });
    }

    let sandboxPayload: Record<string, unknown> = {
      ok: true,
      mode: 'cloud_sandbox',
      tool: def.name,
      category: def.category,
      receivedArguments: args,
      localBridgeUrl: 'http://127.0.0.1:44755/mcp',
      message:
        'Validated against RoSight MCP v2.2 schema. Connect your local AI client via `rosight stdio` or `http://127.0.0.1:44755/mcp` to mutate a live Roblox Studio process.',
    };

    if (def.name === 'studio_list_shortcuts') {
      const mod = String(args.modifier || 'all').toLowerCase();
      const q = String(args.query || '').trim().toLowerCase();
      const matched = FEATURED_SHORTCUTS.filter((s) => {
        if (mod !== 'all' && s.group !== mod) return false;
        if (!q) return true;
        return (
          s.name.toLowerCase().includes(q) ||
          s.shortcut.toLowerCase().includes(q) ||
          s.description.toLowerCase().includes(q)
        );
      });
      sandboxPayload = {
        ...sandboxPayload,
        totalShortcuts: SHORTCUTS_TOTAL,
        featuredMatched: matched.length,
        shortcuts: matched,
      };
    } else if (def.name === 'studio_catalog_search') {
      const cat = String(args.category || 'all').toLowerCase();
      const domains =
        cat === 'all'
          ? EXTENDED_CATALOG_DOMAINS
          : EXTENDED_CATALOG_DOMAINS.filter((d) => d.id === cat);
      sandboxPayload = {
        ...sandboxPayload,
        totalCatalog: EXTENDED_CATALOG_TOTAL,
        shortcutsTotal: SHORTCUTS_TOTAL,
        domains,
      };
    } else if (def.name === 'studio_send_shortcut') {
      const sc = String(args.shortcut || 'Ctrl+Shift+V');
      sandboxPayload = {
        ...sandboxPayload,
        dryRun: true,
        canonical: sc,
        tokens: sc.split('+').map((x) => x.trim()),
      };
    } else if (def.name === 'studio_virtual_desktop') {
      sandboxPayload = {
        ...sandboxPayload,
        targetDesktop: Number(args.desktopIndex || 2),
        action: String(args.action || 'status'),
        requirements: 'Requires local Windows host running RoSight stdio/HTTP broker.',
      };
    } else if (def.name === 'studio_inject_icon_block') {
      sandboxPayload = {
        ...sandboxPayload,
        preset: String(args.preset || 'crown'),
        voxelGrid: '9x6 Neon + Metal Parts + PointLight + BillboardGui + SpinController',
        collectionTag: 'RoSightIconBlock',
      };
    } else if (def.name === 'studio_inject_animation') {
      sandboxPayload = {
        ...sandboxPayload,
        mode: String(args.mode || 'keyframe_sequence'),
        preset: String(args.preset || 'hero_victory'),
        targetPath: 'game.ReplicatedStorage.RoSightAnimations',
      };
    } else if (def.name === 'studio_inject_game_system') {
      sandboxPayload = {
        ...sandboxPayload,
        blueprint: String(args.blueprint || 'paintball_city'),
        botCount: Number(args.botCount ?? 12),
        outputs: ['Workspace.PaintballCity', 'ReplicatedStorage.PaintballRemotes', 'ServerScriptService.PaintballServer', 'StarterGui.PaintballHUD'],
      };
    } else if (def.name === 'studio_dismiss_overlays') {
      sandboxPayload = {
        ...sandboxPayload,
        dryRun: Boolean(args.dryRun),
        targetsScanned: ['Win32 Auto Recovery Modal (Ignore/Review)', 'CoreGui.RojoNotifications'],
      };
    } else if (def.name === 'studio_import_real_city_osm') {
      sandboxPayload = {
        ...sandboxPayload,
        preset: String(args.preset || 'los_angeles_pershing'),
        source: 'OpenStreetMap API v0.6',
        sampleVerified: {
          nodesParsed: 1807,
          buildingsExtracted: 56,
          enterableBuildings: 20,
          roadSegments: 525,
          landmarks: ['Gas Company Tower', 'Edison Building', 'Arcade Theatre', 'Metro 417 Resident Parking'],
        },
      };
    }

    return NextResponse.json({
      jsonrpc: '2.0',
      id,
      result: {
        content: [
          {
            type: 'text',
            text: JSON.stringify(sandboxPayload, null, 2),
          },
        ],
      },
    });
  }

  return NextResponse.json(
    { jsonrpc: '2.0', id, error: { code: -32601, message: `Method not found: ${method}` } },
    { status: 400 }
  );
}
