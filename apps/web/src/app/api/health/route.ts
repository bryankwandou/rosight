import { NextResponse } from 'next/server';
import { TOOL_CATALOG } from '@/lib/tool-catalog';

export async function GET() {
  return NextResponse.json({
    ok: true,
    service: 'rosight-web-mcp',
    version: '1.0.0',
    protocolVersion: '2025-03-26',
    toolsCount: TOOL_CATALOG.length,
    endpoints: {
      mcp: '/mcp',
      apiMcp: '/api/mcp',
      workbench: '/workbench',
      tools: '/tools',
      docs: '/docs',
    },
  });
}
