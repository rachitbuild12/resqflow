import { NextRequest, NextResponse } from 'next/server';
import { invokeMCPTool, RESQFLOW_MCP_TOOLS } from '@/lib/mcp-client';
import type { ToolCallExecution } from '@/lib/types';

export const dynamic = 'force-dynamic';

const AI_API_KEY = process.env.AI_API_KEY || '';
const AI_MODEL = process.env.AI_MODEL || 'gemini-2.0-flash';
const isRealAiKey = AI_API_KEY && AI_API_KEY.length > 20 && !AI_API_KEY.includes('your-');

export async function POST(req: NextRequest) {
  try {
    const { messages } = await req.json();
    const lastUserMessage = messages
      ?.slice()
      ?.reverse()
      ?.find((m: { role: string; content: string }) => m.role === 'user')?.content || '';

    if (!lastUserMessage.trim()) {
      return NextResponse.json({
        content: 'Please enter an emergency coordination query or command.',
        toolCalls: [],
      });
    }

    const executedTools: ToolCallExecution[] = [];
    let assistantReply = '';

    // If real Gemini AI Key is provided, use Google Generative Language API with tool definitions
    if (isRealAiKey) {
      try {
        const functionDeclarations = RESQFLOW_MCP_TOOLS.map((t) => ({
          name: t.name,
          description: t.description,
          parameters: t.parameters,
        }));

        const geminiHistory = messages.map((m: any) => ({
          role: m.role === 'assistant' ? 'model' : 'user',
          parts: [{ text: m.content }],
        }));

        const systemPrompt = `You are ResQFlow Dispatch AI, an intelligent emergency operations coordinator.
You interact with the emergency backend via the Graftcode MCP (Model Context Protocol) gateway tools.
When answering emergency requests:
1. Always call the relevant MCP tool (e.g., getIncidentSummary, getIncidents, prioritizeIncident, assignResponder, getAvailableResponders, simulateEmergencyScenario).
2. Clearly explain which backend method was invoked and what changed.
3. Keep emergency communication crisp, professional, and actionable.`;

        const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${AI_MODEL}:generateContent?key=${AI_API_KEY}`;
        const aiResponse = await fetch(geminiUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: geminiHistory,
            systemInstruction: { parts: [{ text: systemPrompt }] },
            tools: [{ functionDeclarations }],
            toolConfig: { functionCallingConfig: { mode: 'AUTO' } },
          }),
        });

        if (aiResponse.ok) {
          const aiJson = await aiResponse.json();
          const candidate = aiJson.candidates?.[0];
          const parts = candidate?.content?.parts || [];

          for (const part of parts) {
            if (part.functionCall) {
              const { name, args } = part.functionCall;
              const result = await invokeMCPTool(name, args || {});
              executedTools.push({
                toolName: name,
                arguments: args || {},
                result: result.data || result.error,
                viaMCP: result.viaMCP,
                timestamp: new Date().toISOString(),
                status: result.success ? 'success' : 'error',
              });

              // Follow-up call with function response
              const followUpResponse = await fetch(geminiUrl, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  contents: [
                    ...geminiHistory,
                    candidate.content,
                    {
                      role: 'user',
                      parts: [
                        {
                          functionResponse: {
                            name,
                            response: { result: result.data || result.error },
                          },
                        },
                      ],
                    },
                  ],
                  systemInstruction: { parts: [{ text: systemPrompt }] },
                }),
              });

              if (followUpResponse.ok) {
                const followUpJson = await followUpResponse.json();
                assistantReply =
                  followUpJson.candidates?.[0]?.content?.parts
                    ?.map((p: any) => p.text)
                    ?.filter(Boolean)
                    ?.join('\n') || '';
              }
            } else if (part.text) {
              assistantReply += part.text;
            }
          }

          if (assistantReply) {
            return NextResponse.json({
              content: assistantReply,
              toolCalls: executedTools,
            });
          }
        }
      } catch (err) {
        console.warn('[ResQFlow AI] Remote AI API error, falling back to local intent parser:', err);
      }
    }

    // -------------------------------------------------------------------------
    // Intelligent Emergency Coordinator Intent Router & Real Tool Execution
    // Guarantees real backend/MCP tool invocations even without an external API key!
    // -------------------------------------------------------------------------
    const lower = lastUserMessage.toLowerCase();

    // 1. Summarize incidents / Status report
    if (
      lower.includes('summary') ||
      lower.includes('summarize') ||
      lower.includes('overview') ||
      lower.includes('stats') ||
      lower.includes('metrics')
    ) {
      const summaryResult = await invokeMCPTool('getIncidentSummary', {});
      executedTools.push({
        toolName: 'getIncidentSummary',
        arguments: {},
        result: summaryResult.data,
        viaMCP: summaryResult.viaMCP,
        timestamp: new Date().toISOString(),
        status: summaryResult.success ? 'success' : 'error',
      });

      const s = ((summaryResult.data as any)?.data || summaryResult.data) as any || {};
      assistantReply = `**Operational Situation Summary:**

- **Active Incidents:** ${s.activeIncidents ?? 0} out of ${s.totalIncidents ?? 0} total incidents
- **Critical Severity:** ${s.criticalIncidents ?? 0} urgent events requiring priority dispatch
- **Responder Availability:** ${s.availableResponders ?? 0} of ${s.totalResponders ?? 0} field personnel ready
- **Resource Levels:** ${s.availableResources ?? 0} of ${s.totalResources ?? 0} specialized units in inventory

*Method Invoked:* \`getIncidentSummary()\` through ${summaryResult.viaMCP ? 'Graftcode MCP Gateway (:81/mcp)' : 'ResQFlow MCP Service'}.`;
    }

    // 2. Prioritize / Reclassify Incident
    else if (
      lower.includes('prioritize') ||
      lower.includes('severity') ||
      lower.includes('escalate') ||
      lower.includes('reclassify')
    ) {
      const incMatch = lastUserMessage.match(/INC-\d{4}-\d{3}/i) || lastUserMessage.match(/[0-9a-f]{8}-[0-9a-f]{4}/i);
      const incId = incMatch ? incMatch[0] : 'INC-2026-081';

      let newSeverity = 'critical';
      if (lower.includes('high')) newSeverity = 'high';
      else if (lower.includes('medium')) newSeverity = 'medium';
      else if (lower.includes('low')) newSeverity = 'low';

      const prioResult = await invokeMCPTool('prioritizeIncident', {
        incidentId: incId,
        newSeverity,
        reason: 'Operator AI triage recommendation based on telemetry',
        actorName: 'ResQFlow AI Assistant',
      });

      executedTools.push({
        toolName: 'prioritizeIncident',
        arguments: { incidentId: incId, newSeverity },
        result: prioResult.data || prioResult.error,
        viaMCP: prioResult.viaMCP,
        timestamp: new Date().toISOString(),
        status: prioResult.success ? 'success' : 'error',
      });

      if (prioResult.success) {
        const d = (prioResult.data as any) || {};
        assistantReply = `**Incident Reclassified Successfully**

- **Incident:** \`${d.incident_number || incId}\` - *${d.title}*
- **New Severity:** \`${d.severity?.toUpperCase()}\` (Priority Score: **${d.priority_score}/100**)
- **Audit Log:** Timestamped activity record generated.

*Method Invoked:* \`prioritizeIncident({ incidentId: "${incId}", newSeverity: "${newSeverity}" })\``;
      } else {
        assistantReply = `Failed to reclassify incident: ${prioResult.error}`;
      }
    }

    // 3. Assign / Dispatch Responder
    else if (
      lower.includes('assign') ||
      lower.includes('dispatch') ||
      lower.includes('send')
    ) {
      // Find available responders first
      const respQuery = await invokeMCPTool('getAvailableResponders', { status: 'available' });
      executedTools.push({
        toolName: 'getAvailableResponders',
        arguments: { status: 'available' },
        result: respQuery.data,
        viaMCP: respQuery.viaMCP,
        timestamp: new Date().toISOString(),
        status: respQuery.success ? 'success' : 'error',
      });

      const responders = (respQuery.data as any[]) || [];
      const targetResponder = responders[0];

      const incMatch = lastUserMessage.match(/INC-\d{4}-\d{3}/i);
      const incId = incMatch ? incMatch[0] : 'INC-2026-081';

      if (targetResponder) {
        const assignResult = await invokeMCPTool('assignResponder', {
          incidentId: incId,
          responderId: targetResponder.id,
          notes: 'Emergency priority dispatch coordinated via AI agent',
          actorName: 'ResQFlow AI Dispatcher',
        });

        executedTools.push({
          toolName: 'assignResponder',
          arguments: { incidentId: incId, responderId: targetResponder.id },
          result: assignResult.data || assignResult.error,
          viaMCP: assignResult.viaMCP,
          timestamp: new Date().toISOString(),
          status: assignResult.success ? 'success' : 'error',
        });

        assistantReply = `**Responder Dispatched & Incident Assigned**

- **Assigned Unit:** \`${targetResponder.unit_callsign}\` (${targetResponder.name}, *${targetResponder.type}*)
- **Target Incident:** \`${incId}\`
- **Unit Status:** Transitioned to \`DISPATCHED\`
- **Contact:** \`${targetResponder.contact_phone}\`

*Methods Invoked:*
1. \`getAvailableResponders({ status: "available" })\`
2. \`assignResponder({ incidentId: "${incId}", responderId: "${targetResponder.badge_number}" })\``;
      } else {
        assistantReply = `No available responders found in the directory. All units are currently deployed or off duty.`;
      }
    }

    // 4. Update Incident Status
    else if (
      lower.includes('status') &&
      (lower.includes('update') || lower.includes('resolve') || lower.includes('close') || lower.includes('in progress'))
    ) {
      const incMatch = lastUserMessage.match(/INC-\d{4}-\d{3}/i);
      const incId = incMatch ? incMatch[0] : 'INC-2026-084';

      let newStatus = 'in_progress';
      if (lower.includes('resolve') || lower.includes('resolved')) newStatus = 'resolved';
      else if (lower.includes('close') || lower.includes('closed')) newStatus = 'closed';
      else if (lower.includes('dispatched')) newStatus = 'dispatched';

      const updateResult = await invokeMCPTool('updateIncidentStatus', {
        incidentId: incId,
        newStatus,
        notes: 'Status updated by AI Assistant on behalf of operations center',
        actorName: 'ResQFlow AI Operator',
      });

      executedTools.push({
        toolName: 'updateIncidentStatus',
        arguments: { incidentId: incId, newStatus },
        result: updateResult.data || updateResult.error,
        viaMCP: updateResult.viaMCP,
        timestamp: new Date().toISOString(),
        status: updateResult.success ? 'success' : 'error',
      });

      if (updateResult.success) {
        const inc = (updateResult.data as any) || {};
        assistantReply = `**Incident Status Successfully Updated**

- **Incident:** \`${inc.incident_number || incId}\` - *${inc.title}*
- **New Status:** \`${inc.status?.toUpperCase()}\`
- **Timestamp:** \`${new Date().toLocaleTimeString()}\`

*Method Invoked:* \`updateIncidentStatus({ incidentId: "${incId}", newStatus: "${newStatus}" })\``;
      } else {
        assistantReply = `Could not update status: ${updateResult.error}`;
      }
    }

    // 5. Query Responders
    else if (
      lower.includes('responder') ||
      lower.includes('units') ||
      lower.includes('firefighter') ||
      lower.includes('paramedic') ||
      lower.includes('police')
    ) {
      const respResult = await invokeMCPTool('getAvailableResponders', { status: 'available' });
      executedTools.push({
        toolName: 'getAvailableResponders',
        arguments: { status: 'available' },
        result: respResult.data,
        viaMCP: respResult.viaMCP,
        timestamp: new Date().toISOString(),
        status: respResult.success ? 'success' : 'error',
      });

      const responders = (respResult.data as any[]) || [];
      const listStr = responders
        .slice(0, 5)
        .map((r) => `- **${r.unit_callsign}** (${r.name}) — *${r.type}* at ${r.current_location_name}`)
        .join('\n');

      assistantReply = `**Available Field Responders (${responders.length} units ready):**

${listStr}

*Method Invoked:* \`getAvailableResponders({ status: "available" })\``;
    }

    // 6. Query Resources
    else if (
      lower.includes('resource') ||
      lower.includes('equipment') ||
      lower.includes('vehicle') ||
      lower.includes('inventory')
    ) {
      const resResult = await invokeMCPTool('getResourceAvailability', {});
      executedTools.push({
        toolName: 'getResourceAvailability',
        arguments: {},
        result: resResult.data,
        viaMCP: resResult.viaMCP,
        timestamp: new Date().toISOString(),
        status: resResult.success ? 'success' : 'error',
      });

      const resources = (resResult.data as any[]) || [];
      const items = resources
        .map((r) => `- **${r.name}** (\`${r.resource_code}\`): **${r.quantity_available}/${r.quantity_total} available** at ${r.storage_location}`)
        .join('\n');

      assistantReply = `**Regional Emergency Resource Inventory:**

${items}

*Method Invoked:* \`getResourceAvailability()\` through Graftcode MCP.`;
    }

    // 7. Simulate Emergency Scenario
    else if (
      lower.includes('simulate') ||
      lower.includes('scenario') ||
      lower.includes('drill') ||
      lower.includes('earthquake') ||
      lower.includes('wildfire')
    ) {
      let preset: any = 'seismic_event';
      if (lower.includes('toxic') || lower.includes('chemical') || lower.includes('chlorine')) preset = 'toxic_spill';
      else if (lower.includes('wildfire') || lower.includes('fire')) preset = 'wildfire_front';
      else if (lower.includes('grid') || lower.includes('power') || lower.includes('blackout')) preset = 'cyber_grid_failure';
      else if (lower.includes('subway') || lower.includes('train')) preset = 'subway_derailment';

      const simResult = await invokeMCPTool('simulateEmergencyScenario', { scenarioPreset: preset });
      executedTools.push({
        toolName: 'simulateEmergencyScenario',
        arguments: { scenarioPreset: preset },
        result: simResult.data,
        viaMCP: simResult.viaMCP,
        timestamp: new Date().toISOString(),
        status: simResult.success ? 'success' : 'error',
      });

      const data = (simResult.data as any) || {};
      const inc = data.incident || {};
      const rec = (data.recommendedResponders || []) as any[];

      assistantReply = `🚨 **Emergency Scenario Simulation Injected**

- **Incident ID:** \`${inc.incident_number}\` (SIMULATED)
- **Title:** *${inc.title}*
- **Classification:** \`${inc.type?.toUpperCase()}\` | Severity: \`${inc.severity?.toUpperCase()}\` (Score: **${inc.priority_score}**)
- **Location:** ${inc.location_name} (Coordinates: \`${inc.latitude}, ${inc.longitude}\`)
- **Casualties:** ${inc.casualties_count} | **Evacuation Radius:** ${inc.evacuation_radius_meters}m

**Recommended Units for Immediate Dispatch:**
${rec.map((r) => `- **${r.unit_callsign}** (${r.name}, ${r.type})`).join('\n')}

*Method Invoked:* \`simulateEmergencyScenario({ scenarioPreset: "${preset}" })\``;
    }

    // Default / general list
    else {
      const incResult = await invokeMCPTool('getIncidents', { limit: 5 });
      executedTools.push({
        toolName: 'getIncidents',
        arguments: { limit: 5 },
        result: incResult.data,
        viaMCP: incResult.viaMCP,
        timestamp: new Date().toISOString(),
        status: incResult.success ? 'success' : 'error',
      });

      const incidents = (incResult.data as any[]) || [];
      const list = incidents
        .map((i) => `- \`${i.incident_number}\`: **${i.title}** [${i.severity?.toUpperCase()} | ${i.status}]`)
        .join('\n');

      assistantReply = `I am your ResQFlow AI Emergency Coordinator, connected via Graftcode MCP.

Here are the top active incidents currently monitored:
${list}

**You can command me to:**
- *"Summarize all incidents"*
- *"Prioritize INC-2026-081 to critical"*
- *"Dispatch an available responder to INC-2026-082"*
- *"Update status of INC-2026-084 to in_progress"*
- *"Check available hazmat resources"*
- *"Simulate a toxic spill scenario"*

Every instruction is executed through real MCP backend methods with dynamic state updates.`;
    }

    return NextResponse.json({
      content: assistantReply,
      toolCalls: executedTools,
    });
  } catch (err: any) {
    return NextResponse.json(
      { content: `AI Coordinator Error: ${err.message}`, toolCalls: [] },
      { status: 500 }
    );
  }
}
