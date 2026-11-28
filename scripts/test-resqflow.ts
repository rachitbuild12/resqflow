// ==============================================================================
// ResQFlow End-to-End Verification Test Suite
// Verifies all 11 backend methods, MCP tools, database persistence, and AI tool calling
// ==============================================================================

import {
  createIncident,
  getIncidents,
  getIncidentById,
  prioritizeIncident,
  assignResponder,
  updateIncidentStatus,
  getAvailableResponders,
  registerResource,
  getResourceAvailability,
  getIncidentSummary,
  simulateEmergencyScenario,
} from '../src/lib/backend/resqflow-service';

import { invokeMCPTool, RESQFLOW_MCP_TOOLS } from '../src/lib/mcp-client';
import { loadStore } from '../src/lib/db';

async function runTests() {
  console.log('===============================================================');
  console.log('       ResQFlow System & MCP Verification Test Suite           ');
  console.log('===============================================================\n');

  let passed = 0;
  let failed = 0;

  function assert(condition: boolean, testName: string, detail?: string) {
    if (condition) {
      console.log(`[PASS] ${testName}`);
      passed++;
    } else {
      console.error(`[FAIL] ${testName} ${detail ? `- ${detail}` : ''}`);
      failed++;
    }
  }

  // 1. Initial Database Seed Check
  console.log('--- 1. Database Persistence & Seed State ---');
  const initialStore = loadStore();
  assert(initialStore.incidents.length >= 4, 'Seed data initialized with simulated incidents');
  assert(initialStore.responders.length >= 6, 'Seed data initialized with tactical responders');
  assert(initialStore.resources.length >= 5, 'Seed data initialized with strategic resources');

  // 2. createIncident()
  console.log('\n--- 2. Backend Method: createIncident() ---');
  const createRes = await createIncident({
    title: 'Verification Test: Transformer Fire on 3rd St',
    description: 'High-voltage transformer explosion causing localized blackout and pole fire.',
    type: 'fire',
    severity: 'high',
    locationName: '3rd & Townsend St',
    latitude: 37.7785,
    longitude: -122.3932,
    reportedBy: 'Automated Test Runner',
    casualtiesCount: 1,
    evacuationRadiusMeters: 200,
    isSimulated: true,
  });
  assert(createRes.success, 'createIncident() executes successfully');
  assert(createRes.data?.incident_number.startsWith('INC-') ?? false, 'Incident number formatted properly');
  assert(createRes.data?.priority_score !== undefined, 'Priority score calculated');
  const createdIncidentId = createRes.data?.id!;

  // 3. getIncidents()
  console.log('\n--- 3. Backend Method: getIncidents() ---');
  const listRes = await getIncidents({ severity: 'high' });
  assert(listRes.success, 'getIncidents() with severity filter');
  assert(listRes.data?.some((i) => i.id === createdIncidentId) ?? false, 'Created incident returned in list');

  // 4. getIncidentById()
  console.log('\n--- 4. Backend Method: getIncidentById() ---');
  const getByIdRes = await getIncidentById(createdIncidentId);
  assert(getByIdRes.success, 'getIncidentById() executes successfully');
  assert(getByIdRes.data?.incident.id === createdIncidentId, 'Matched incident record by ID');
  assert(Array.isArray(getByIdRes.data?.timeline), 'Activity log timeline array populated');

  // 5. prioritizeIncident()
  console.log('\n--- 5. Backend Method: prioritizeIncident() ---');
  const prioRes = await prioritizeIncident({
    incidentId: createdIncidentId,
    newSeverity: 'critical',
    reason: 'Fire spreading to adjacent commercial structure',
    actorName: 'AI Triage Agent',
  });
  assert(prioRes.success, 'prioritizeIncident() reclassifies severity');
  assert(prioRes.data?.severity === 'critical', 'Severity updated to critical');
  assert(prioRes.data?.priority_score! >= 85, 'Priority score recalculated for critical status');

  // 6. getAvailableResponders()
  console.log('\n--- 6. Backend Method: getAvailableResponders() ---');
  const respRes = await getAvailableResponders({ status: 'available' });
  assert(respRes.success, 'getAvailableResponders() queries active units');
  assert((respRes.data?.length ?? 0) > 0, 'Found available responders');
  const targetResponder = respRes.data![0];

  // 7. assignResponder()
  console.log('\n--- 7. Backend Method: assignResponder() ---');
  const assignRes = await assignResponder({
    incidentId: createdIncidentId,
    responderId: targetResponder.id,
    notes: 'Immediate structural response dispatch',
    actorName: 'Operations Controller',
  });
  assert(assignRes.success, 'assignResponder() dispatches responder');
  assert(assignRes.data?.responder.status === 'dispatched', 'Responder status transitioned to dispatched');

  // 8. updateIncidentStatus()
  console.log('\n--- 8. Backend Method: updateIncidentStatus() ---');
  const statusRes = await updateIncidentStatus({
    incidentId: createdIncidentId,
    newStatus: 'in_progress',
    notes: 'Units on scene, fire attack initialized',
  });
  assert(statusRes.success, 'updateIncidentStatus() transitions status');
  assert(statusRes.data?.status === 'in_progress', 'Incident status transitioned to in_progress');

  // 9. registerResource()
  console.log('\n--- 9. Backend Method: registerResource() ---');
  const regRes = await registerResource({
    name: 'High-Volume Water Deluge Gun',
    type: 'heavy_machinery',
    quantityTotal: 3,
    storageLocation: 'Station 14 Main Cache',
  });
  assert(regRes.success, 'registerResource() adds asset');
  assert(regRes.data?.resource_code.startsWith('RES-') ?? false, 'Asset code assigned');

  // 10. getResourceAvailability()
  console.log('\n--- 10. Backend Method: getResourceAvailability() ---');
  const resAvail = await getResourceAvailability({ type: 'heavy_machinery' });
  assert(resAvail.success, 'getResourceAvailability() checks inventory');
  assert((resAvail.data?.length ?? 0) > 0, 'Inventory matches registered category');

  // 11. getIncidentSummary()
  console.log('\n--- 11. Backend Method: getIncidentSummary() ---');
  const summaryRes = await getIncidentSummary();
  assert(summaryRes.success, 'getIncidentSummary() computes statistics');
  assert(summaryRes.data?.totalIncidents! >= 5, 'Summary total incidents accurate');
  assert(summaryRes.data?.criticalIncidents! >= 1, 'Summary critical count accurate');

  // 12. simulateEmergencyScenario()
  console.log('\n--- 12. Backend Method: simulateEmergencyScenario() ---');
  const simRes = await simulateEmergencyScenario({ scenarioPreset: 'toxic_spill' });
  assert(simRes.success, 'simulateEmergencyScenario() generates drill scenario');
  assert(simRes.data?.incident.is_simulated === true, 'Incident tagged as simulated');
  assert(simRes.data?.recommendedResponders.length! > 0, 'Recommended responder apparatus provided');

  // 13. MCP Method Discovery Introspection
  console.log('\n--- 13. MCP Method Discovery & Schema Verification ---');
  assert(RESQFLOW_MCP_TOOLS.length === 11, 'All 11 backend methods registered in MCP tool catalog');
  const toolNames = RESQFLOW_MCP_TOOLS.map((t) => t.name);
  const requiredMethods = [
    'createIncident',
    'getIncidents',
    'getIncidentById',
    'prioritizeIncident',
    'assignResponder',
    'updateIncidentStatus',
    'getAvailableResponders',
    'registerResource',
    'getResourceAvailability',
    'getIncidentSummary',
    'simulateEmergencyScenario',
  ];
  for (const m of requiredMethods) {
    assert(toolNames.includes(m), `MCP Method discovered: ${m}()`);
  }

  // 14. Real MCP Method Invocation
  console.log('\n--- 14. Real MCP Tool Invocation ---');
  const mcpCallRes = await invokeMCPTool('getIncidentSummary', {});
  assert(mcpCallRes.success, 'invokeMCPTool("getIncidentSummary") executes');
  assert((mcpCallRes.data as any)?.totalIncidents !== undefined, 'MCP tool returned structured output');

  console.log('\n===============================================================');
  console.log(`Test Execution Completed: ${passed} PASSED, ${failed} FAILED`);
  console.log('===============================================================\n');

  if (failed > 0) {
    process.exit(1);
  }
}

runTests().catch((err) => {
  console.error('Test execution failed with fatal error:', err);
  process.exit(1);
});
