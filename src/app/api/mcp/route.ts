import { NextRequest, NextResponse } from 'next/server';
import { RESQFLOW_MCP_TOOLS, invokeMCPTool } from '@/lib/mcp-client';

export const dynamic = 'force-dynamic';

/**
 * Model Context Protocol (MCP) Streamable HTTP endpoint
 * Implements JSON-RPC 2.0 specification for tools/list and tools/call.
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { jsonrpc, method, params, id } = body;

    if (jsonrpc !== '2.0') {
      return NextResponse.json({
        jsonrpc: '2.0',
        error: { code: -32600, message: 'Invalid Request: jsonrpc must be "2.0"' },
        id: id ?? null,
      }, { status: 400 });
    }

    // 1. initialize
    if (method === 'initialize') {
      return NextResponse.json({
        jsonrpc: '2.0',
        result: {
          protocolVersion: '2025-03-26',
          capabilities: {
            tools: { listChanged: false },
          },
          serverInfo: {
            name: 'ResQFlow-MCP-Gateway',
            version: '1.0.0',
          },
        },
        id,
      });
    }

    // 2. notifications/initialized or ping
    if (method === 'notifications/initialized' || method === 'ping') {
      return NextResponse.json({
        jsonrpc: '2.0',
        result: {},
        id,
      });
    }

    // 3. tools/list
    if (method === 'tools/list') {
      const formattedTools = RESQFLOW_MCP_TOOLS.map((t) => ({
        name: t.name,
        description: t.description,
        inputSchema: t.parameters,
      }));

      return NextResponse.json({
        jsonrpc: '2.0',
        result: {
          tools: formattedTools,
        },
        id,
      });
    }

    // 4. tools/call
    if (method === 'tools/call') {
      const toolName = params?.name;
      const toolArgs = params?.arguments || {};

      if (!toolName) {
        return NextResponse.json({
          jsonrpc: '2.0',
          error: { code: -32602, message: 'Missing tool name in params' },
          id,
        }, { status: 400 });
      }

      const execution = await invokeMCPTool(toolName, toolArgs);

      if (!execution.success) {
        return NextResponse.json({
          jsonrpc: '2.0',
          result: {
            isError: true,
            content: [
              {
                type: 'text',
                text: JSON.stringify({ error: execution.error || 'Execution failed' }),
              },
            ],
          },
          id,
        });
      }

      return NextResponse.json({
        jsonrpc: '2.0',
        result: {
          isError: false,
          content: [
            {
              type: 'text',
              text: JSON.stringify(execution.data, null, 2),
            },
          ],
        },
        id,
      });
    }

    // Method not recognized
    return NextResponse.json({
      jsonrpc: '2.0',
      error: { code: -32601, message: `Method not found: ${method}` },
      id,
    }, { status: 404 });
  } catch (err: any) {
    return NextResponse.json({
      jsonrpc: '2.0',
      error: { code: -32603, message: err?.message || 'Internal JSON-RPC Error' },
      id: null,
    }, { status: 500 });
  }
}

export async function GET() {
  return NextResponse.json({
    status: 'online',
    protocol: 'Model Context Protocol (MCP) Streamable HTTP',
    endpoint: '/api/mcp',
    toolsCount: RESQFLOW_MCP_TOOLS.length,
    tools: RESQFLOW_MCP_TOOLS.map((t) => t.name),
  });
}
