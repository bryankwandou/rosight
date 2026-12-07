import { NextResponse } from 'next/server';
import { EXTENDED_CATALOG_TOTAL, SHORTCUTS_TOTAL, TOOL_CATALOG } from '@/lib/tool-catalog';

export async function GET() {
  return NextResponse.json({
    ok: true,
    service: 'rosight-web-mcp',
    version: '2.2.0',
    protocolVersion: '2025-03-26',
    toolsCount: TOOL_CATALOG.length,
    extendedCatalogCount: EXTENDED_CATALOG_TOTAL,
    shortcutsCount: SHORTCUTS_TOTAL,
    resourcesCount: 5,
    endpoints: {
      mcp: '/mcp',
      apiMcp: '/api/mcp',
      workbench: '/workbench',
      tools: '/tools',
      docs: '/docs',
    },
  });
}
