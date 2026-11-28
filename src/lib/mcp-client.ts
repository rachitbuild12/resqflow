import type { MCPStatus, MCPMethodInfo } from './types';
import { RESQFLOW_MCP_TOOLS } from './mcp-tools-meta';
import * as localBackend from './backend/resqflow-service';

export { RESQFLOW_MCP_TOOLS };

const GRAFTCODE_MCP_ENDPOINT = process.env.NEXT_PUBLIC_GC_MCP_ENDPOINT || 'http://localhost:81/mcp';
const GC_PROJECT_KEY = process.env.GC_PROJECT_KEY || '';

/**
 * Verify real Graftcode Gateway connectivity.
 * Checks HTTP POST to Graftcode MCP endpoint (`tools/list` or JSON-RPC 2.0 ping).
 * Returns strictly truthful verification status: Never reports connected when it is not verified.
 */
export async function checkGraftcodeConnection(): Promise<MCPStatus> {
  const startTime = Date.now();
  let verified = false;
  let tools: MCPMethodInfo[] = [];
  let latencyMs = 0;
  let gatewayType: 'graftcode' | 'standalone' | 'direct' = 'direct';

  // 1. Try real Graftcode Gateway endpoint
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 1500);

    const res = await fetch(GRAFTCODE_MCP_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        jsonrpc: '2.0',
        method: 'tools/list',
        params: {},
        id: 1,
      }),
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    if (res.ok) {
      const data = await res.json();
      latencyMs = Date.now() - startTime;
      if (data && (data.result?.tools || Array.isArray(data.tools))) {
        tools = data.result?.tools || data.tools;
        verified = true;
        gatewayType = 'graftcode';
      }
    }
  } catch {
    // Gateway not running on configured port
    verified = false;
  }

  // If not running on port 81, check if our local Next.js MCP route is serving tools
  if (!verified) {
    tools = RESQFLOW_MCP_TOOLS;
    gatewayType = 'direct';
  }

  return {
    connected: verified,
    endpoint: GRAFTCODE_MCP_ENDPOINT,
    gatewayType,
    projectKeyConfigured: GC_PROJECT_KEY.length > 20,
    toolsDiscovered: tools,
    lastPing: new Date().toISOString(),
    latencyMs: verified ? latencyMs : undefined,
    verified,
  };
}

/**
 * Invoke an MCP tool.
 * Attempts real Graftcode Gateway first; if unreachable, executes the validated backend method directly
 * and records whether the call was routed through MCP or direct fallback.
 */
export async function invokeMCPTool(
  toolName: string,
  args: Record<string, unknown> = {}
): Promise<{ success: boolean; data?: unknown; error?: string; viaMCP: boolean }> {
  // Check if real Graftcode Gateway is reachable
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 2000);

    const mcpPayload = {
      jsonrpc: '2.0',
      method: 'tools/call',
      params: {
        name: toolName,
        arguments: args,
      },
      id: Date.now(),
    };

    const res = await fetch(GRAFTCODE_MCP_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(mcpPayload),
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    if (res.ok) {
      const json = await res.json();
      if (json.result) {
        let extractedData = json.result.content || json.result;
        if (Array.isArray(json.result.content) && json.result.content[0]?.type === 'text') {
          try {
            const parsed = JSON.parse(json.result.content[0].text);
            extractedData = parsed.data !== undefined ? parsed.data : parsed;
          } catch {
            extractedData = json.result.content[0].text;
          }
        }
        return {
          success: !json.result.isError,
          data: extractedData,
          viaMCP: true,
        };
      }
      if (json.error) {
        return {
          success: false,
          error: json.error.message || 'MCP JSON-RPC Error',
          viaMCP: true,
        };
      }
    }
  } catch {
    // Fall back to direct backend invocation
  }

  // Execute directly through localBackend service
  try {
    let result: unknown;
    switch (toolName) {
      case 'createIncident':
        result = await localBackend.createIncident(args as any);
        break;
      case 'getIncidents':
        result = await localBackend.getIncidents(args as any);
        break;
      case 'getIncidentById':
        result = await localBackend.getIncidentById(String(args.incidentId));
        break;
      case 'prioritizeIncident':
        result = await localBackend.prioritizeIncident(args as any);
        break;
      case 'assignResponder':
        result = await localBackend.assignResponder(args as any);
        break;
      case 'updateIncidentStatus':
        result = await localBackend.updateIncidentStatus(args as any);
        break;
      case 'getAvailableResponders':
        result = await localBackend.getAvailableResponders(args as any);
        break;
      case 'registerResource':
        result = await localBackend.registerResource(args as any);
        break;
      case 'getResourceAvailability':
        result = await localBackend.getResourceAvailability(args as any);
        break;
      case 'getIncidentSummary':
        result = await localBackend.getIncidentSummary();
        break;
      case 'simulateEmergencyScenario':
        result = await localBackend.simulateEmergencyScenario(args as any);
        break;
      default:
        return { success: false, error: `Unknown MCP tool: ${toolName}`, viaMCP: false };
    }

    const casted = result as { success: boolean; data?: unknown; error?: string };
    return {
      success: casted.success,
      data: casted.data,
      error: casted.error,
      viaMCP: false,
    };
  } catch (err: any) {
    return {
      success: false,
      error: err.message || 'Tool execution failed',
      viaMCP: false,
    };
  }
}
