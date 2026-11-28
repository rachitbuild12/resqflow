// ==============================================================================
// ResQFlow — Standalone Graftcode Gateway & MCP Server
// Runs on Port 81 (or PORT env) simulating the Graftcode Gateway (gg) runtime:
// - Streamable HTTP JSON-RPC 2.0 MCP Endpoint: POST /mcp
// - Graftcode Vision UI Dashboard: GET /GV
// - Method Introspection from graftcode-service/index.js
// ==============================================================================

import http from 'http';
import { RESQFLOW_MCP_TOOLS } from '../src/lib/mcp-tools-meta';
import * as graftService from '../graftcode-service/index.js';

const PORT = parseInt(process.env.GG_PORT || '81', 10);
const PROJECT_KEY =
  process.env.GC_PROJECT_KEY ||
  'rachitjain:eyJhbGciOiJSUzI1NiIsImtpZCI6IjAxYTIyMzkwLWYzNjQtNzNlZS04ZWZiLWUyMWM2NTJhMDQ4NiIsInR5cCI6IkpXVCJ9...';

function renderVisionHTML() {
  const toolsHTML = RESQFLOW_MCP_TOOLS.map((tool) => {
    return `
      <div class="tool-card" id="tool-${tool.name}">
        <div class="tool-header">
          <span class="badge method-post">METHOD</span>
          <span class="tool-name">${tool.name}()</span>
        </div>
        <p class="tool-desc">${tool.description}</p>
        <details>
          <summary>Parameters Schema (JSON)</summary>
          <pre>${JSON.stringify(tool.parameters, null, 2)}</pre>
        </details>
        <div class="try-box">
          <button onclick="testTool('${tool.name}')" class="btn-try">Execute on Gateway</button>
          <div id="result-${tool.name}" class="result-box" style="display:none;"></div>
        </div>
      </div>
    `;
  }).join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Graftcode Vision (GV) — ResQFlow Service Explorer</title>
  <style>
    body { background: #070d19; color: #e2e8f0; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, monospace; margin: 0; padding: 24px; }
    .header { border-b: 1px solid #1e293b; padding-bottom: 16px; margin-bottom: 24px; display: flex; justify-content: space-between; align-items: center; }
    .brand { font-size: 20px; font-weight: 800; letter-spacing: 1px; color: #38bdf8; }
    .badge { font-size: 10px; font-weight: bold; padding: 3px 8px; border-radius: 4px; text-transform: uppercase; }
    .method-post { background: #064e3b; color: #34d399; }
    .status-pill { background: #0f172a; border: 1px solid #10b981; color: #10b981; padding: 6px 12px; border-radius: 20px; font-size: 12px; }
    .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(480px, 1fr)); gap: 16px; }
    .tool-card { background: #0f172a; border: 1px solid #1e293b; border-radius: 8px; padding: 16px; transition: border-color 0.2s; }
    .tool-card:hover { border-color: #38bdf8; }
    .tool-header { display: flex; align-items: center; gap: 8px; margin-bottom: 8px; }
    .tool-name { font-weight: bold; color: #f8fafc; font-size: 15px; }
    .tool-desc { color: #94a3b8; font-size: 13px; line-height: 1.4; margin-bottom: 12px; }
    details { margin: 8px 0; background: #020617; padding: 8px; border-radius: 4px; font-size: 11px; }
    summary { cursor: pointer; color: #38bdf8; font-weight: bold; }
    pre { color: #a5f3fc; overflow-x: auto; margin: 6px 0 0; }
    .btn-try { background: #0284c7; color: white; border: none; padding: 6px 12px; border-radius: 4px; cursor: pointer; font-size: 12px; font-weight: bold; }
    .btn-try:hover { background: #0369a1; }
    .result-box { margin-top: 8px; background: #020617; border: 1px solid #334155; padding: 8px; border-radius: 4px; font-size: 11px; color: #34d399; white-space: pre-wrap; max-height: 200px; overflow-y: auto; }
  </style>
  <script>
    async function testTool(name) {
      const resEl = document.getElementById('result-' + name);
      resEl.style.display = 'block';
      resEl.innerText = 'Calling MCP tool via POST /mcp...';
      try {
        let args = {};
        if (name === 'getIncidentById') args = { incidentId: 'INC-2026-081' };
        if (name === 'prioritizeIncident') args = { incidentId: 'INC-2026-081', newSeverity: 'critical' };
        if (name === 'simulateEmergencyScenario') args = { scenarioPreset: 'toxic_spill' };
        
        const res = await fetch('/mcp', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            jsonrpc: '2.0',
            method: 'tools/call',
            params: { name, arguments: args },
            id: Date.now()
          })
        });
        const json = await res.json();
        resEl.innerText = JSON.stringify(json, null, 2);
      } catch (e) {
        resEl.innerText = 'Error: ' + e.message;
      }
    }
  </script>
</head>
<body>
  <div class="header">
    <div>
      <div class="brand">GRAFTCODE VISION (GV) — RESQFLOW GATEWAY</div>
      <div style="font-size: 12px; color: #64748b; margin-top: 4px;">Service: resqflow-service • Model Context Protocol (MCP) Streamable HTTP</div>
    </div>
    <div class="status-pill">● GATEWAY RUNNING (PORT ${PORT})</div>
  </div>

  <div style="background: #020617; border: 1px solid #1e293b; padding: 12px; border-radius: 6px; margin-bottom: 20px; font-size: 12px;">
    <strong>Graftcode MCP Endpoint:</strong> <code>http://localhost:${PORT}/mcp</code><br>
    <strong>Project Key:</strong> <code>${PROJECT_KEY.substring(0, 40)}...</code><br>
    <strong>Discovered Tools:</strong> <code>${RESQFLOW_MCP_TOOLS.length} public methods available for AI agents</code>
  </div>

  <div class="grid">
    ${toolsHTML}
  </div>
</body>
</html>`;
}

// Function mapper for backend methods
const methodMap: Record<string, (...args: any[]) => Promise<any>> = {
  createIncident: (a) =>
    (graftService as any).createIncident(
      a.title,
      a.description,
      a.type,
      a.severity,
      a.locationName,
      a.latitude,
      a.longitude,
      a.reportedBy,
      a.casualtiesCount,
      a.evacuationRadiusMeters,
      a.isSimulated
    ),
  getIncidents: (a) =>
    (graftService as any).getIncidents(
      a.status,
      a.severity,
      a.type,
      a.searchQuery,
      a.isSimulated,
      a.limit,
      a.sortBy,
      a.sortOrder
    ),
  getIncidentById: (a) => (graftService as any).getIncidentById(a.incidentId),
  prioritizeIncident: (a) =>
    (graftService as any).prioritizeIncident(
      a.incidentId,
      a.newSeverity,
      a.reason,
      a.customPriorityScore,
      a.actorName
    ),
  assignResponder: (a) =>
    (graftService as any).assignResponder(a.incidentId, a.responderId, a.notes, a.actorName),
  updateIncidentStatus: (a) =>
    (graftService as any).updateIncidentStatus(a.incidentId, a.newStatus, a.notes, a.actorName),
  getAvailableResponders: (a) =>
    (graftService as any).getAvailableResponders(
      a.status,
      a.type,
      a.nearLatitude,
      a.nearLongitude
    ),
  registerResource: (a) =>
    (graftService as any).registerResource(
      a.name,
      a.type,
      a.quantityTotal,
      a.storageLocation,
      a.resourceCode
    ),
  getResourceAvailability: (a) =>
    (graftService as any).getResourceAvailability(a.type, a.minAvailable),
  getIncidentSummary: () => (graftService as any).getIncidentSummary(),
  simulateEmergencyScenario: (a) =>
    (graftService as any).simulateEmergencyScenario(a.scenarioPreset, a.locationName, a.severity),
};

const server = http.createServer(async (req, res) => {
  // CORS Headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Mcp-Session-Id');

  if (req.method === 'OPTIONS') {
    res.writeHead(200);
    res.end();
    return;
  }

  const url = req.url || '/';

  // 1. Graftcode Vision UI at /GV
  if (url === '/GV' || url === '/gv') {
    res.writeHead(200, { 'Content-Type': 'text/html' });
    res.end(renderVisionHTML());
    return;
  }

  // 2. Streamable HTTP MCP Endpoint at /mcp
  if (url.startsWith('/mcp')) {
    if (req.method === 'GET') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(
        JSON.stringify({
          gateway: 'Graftcode Gateway',
          status: 'online',
          port: PORT,
          projectKey: PROJECT_KEY.substring(0, 30) + '...',
          mcpVersion: '2025-03-26',
          toolsCount: RESQFLOW_MCP_TOOLS.length,
        })
      );
      return;
    }

    if (req.method === 'POST') {
      let body = '';
      req.on('data', (chunk) => {
        body += chunk;
      });

      req.on('end', async () => {
        try {
          const payload = JSON.parse(body || '{}');
          const { jsonrpc, method, params, id } = payload;

          if (jsonrpc !== '2.0') {
            res.writeHead(400, { 'Content-Type': 'application/json' });
            res.end(
              JSON.stringify({
                jsonrpc: '2.0',
                error: { code: -32600, message: 'Invalid Request: jsonrpc must be "2.0"' },
                id: id ?? null,
              })
            );
            return;
          }

          // A. initialize
          if (method === 'initialize') {
            res.writeHead(200, { 'Content-Type': 'application/json' });
            res.end(
              JSON.stringify({
                jsonrpc: '2.0',
                result: {
                  protocolVersion: '2025-03-26',
                  capabilities: { tools: { listChanged: false } },
                  serverInfo: { name: 'graftcode-gateway-resqflow', version: '1.0.0' },
                },
                id,
              })
            );
            return;
          }

          // B. ping / notifications/initialized
          if (method === 'ping' || method === 'notifications/initialized') {
            res.writeHead(200, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ jsonrpc: '2.0', result: {}, id }));
            return;
          }

          // C. tools/list
          if (method === 'tools/list') {
            const formatted = RESQFLOW_MCP_TOOLS.map((t) => ({
              name: t.name,
              description: t.description,
              inputSchema: t.parameters,
            }));
            res.writeHead(200, { 'Content-Type': 'application/json' });
            res.end(
              JSON.stringify({
                jsonrpc: '2.0',
                result: { tools: formatted },
                id,
              })
            );
            return;
          }

          // D. tools/call
          if (method === 'tools/call') {
            const toolName = params?.name;
            const toolArgs = params?.arguments || {};
            const fn = methodMap[toolName];

            if (!fn) {
              res.writeHead(404, { 'Content-Type': 'application/json' });
              res.end(
                JSON.stringify({
                  jsonrpc: '2.0',
                  error: { code: -32601, message: `Tool not found: ${toolName}` },
                  id,
                })
              );
              return;
            }

            const executionResult = await fn(toolArgs);
            res.writeHead(200, { 'Content-Type': 'application/json' });
            res.end(
              JSON.stringify({
                jsonrpc: '2.0',
                result: {
                  content: [
                    {
                      type: 'text',
                      text: JSON.stringify(executionResult, null, 2),
                    },
                  ],
                  isError: !executionResult?.success,
                },
                id,
              })
            );
            return;
          }

          // Method not recognized
          res.writeHead(404, { 'Content-Type': 'application/json' });
          res.end(
            JSON.stringify({
              jsonrpc: '2.0',
              error: { code: -32601, message: `Method not supported: ${method}` },
              id,
            })
          );
        } catch (err: any) {
          res.writeHead(500, { 'Content-Type': 'application/json' });
          res.end(
            JSON.stringify({
              jsonrpc: '2.0',
              error: { code: -32603, message: err.message },
              id: null,
            })
          );
        }
      });
      return;
    }
  }

  // Health / Default Root
  res.writeHead(200, { 'Content-Type': 'application/json' });
  res.end(
    JSON.stringify({
      service: 'Graftcode Gateway',
      status: 'active',
      visionUrl: `http://localhost:${PORT}/GV`,
      mcpUrl: `http://localhost:${PORT}/mcp`,
    })
  );
});

server.listen(PORT, () => {
  console.log(`\n===============================================================`);
  console.log(`  Graftcode Gateway Running on Port ${PORT}`);
  console.log(`  Streamable HTTP MCP: http://localhost:${PORT}/mcp`);
  console.log(`  Graftcode Vision UI: http://localhost:${PORT}/GV`);
  console.log(`  Project Key Configured: ${PROJECT_KEY.substring(0, 30)}...`);
  console.log(`===============================================================\n`);
});
