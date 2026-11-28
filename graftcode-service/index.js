// ==============================================================================
// ResQFlow Service — Graftcode Gateway Backend Service
// This module exports public methods inspected by Graftcode Gateway (gg)
// to automatically generate the Model Context Protocol (MCP) endpoint.
// ==============================================================================

const fs = require('fs');
const path = require('path');
const { v4: uuidv4 } = require('uuid');

const DATA_DIR = path.resolve(__dirname, '../data');
const DATA_FILE = path.join(DATA_DIR, 'resqflow-store.json');

function loadStore() {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (fs.existsSync(DATA_FILE)) {
      return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
    }
  } catch (e) {
    console.error('[Graftcode Service] Error reading data store:', e);
  }
  return { incidents: [], responders: [], resources: [], activityLogs: [] };
}

function saveStore(store) {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(DATA_FILE, JSON.stringify(store, null, 2), 'utf8');
  } catch (e) {
    console.error('[Graftcode Service] Error writing data store:', e);
  }
}

function calculatePriorityScore(severity, type, casualties, evacRadius) {
  let score = 40;
  if (severity === 'critical') score = 85;
  else if (severity === 'high') score = 70;
  else if (severity === 'medium') score = 50;
  else if (severity === 'low') score = 25;

  if (['hazmat', 'fire', 'rescue'].includes(type)) score += 8;
  if (casualties > 0) score += Math.min(10, casualties * 2);
  if (evacRadius > 200) score += 5;
  return Math.min(100, Math.max(1, score));
}

// -----------------------------------------------------------------------------
// 1. createIncident
// -----------------------------------------------------------------------------
async function createIncident(
  title,
  description,
  type = 'other',
  severity = 'medium',
  locationName = 'Unknown Location',
  latitude = 37.7749,
  longitude = -122.4194,
  reportedBy = 'Emergency Dispatch',
  casualtiesCount = 0,
  evacuationRadiusMeters = 0,
  isSimulated = false
) {
  if (!title || typeof title !== 'string' || title.trim() === '') {
    return { success: false, error: 'Title is required.' };
  }
  if (!description || typeof description !== 'string' || description.trim() === '') {
    return { success: false, error: 'Description is required.' };
  }

  const validSeverities = ['low', 'medium', 'high', 'critical'];
  const sev = validSeverities.includes(severity) ? severity : 'medium';

  const validTypes = ['fire', 'medical', 'hazmat', 'rescue', 'weather', 'infrastructure', 'security', 'other'];
  const typ = validTypes.includes(type) ? type : 'other';

  const lat = Number(latitude) || 37.7749;
  const lon = Number(longitude) || -122.4194;
  const casualties = Math.max(0, Number(casualtiesCount) || 0);
  const evacRadius = Math.max(0, Number(evacuationRadiusMeters) || 0);
  const priorityScore = calculatePriorityScore(sev, typ, casualties, evacRadius);

  const incidentId = uuidv4();
  const incidentNumber = `INC-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`;

  const incident = {
    id: incidentId,
    incident_number: incidentNumber,
    title: isSimulated && !title.startsWith('[SIMULATED]') ? `[SIMULATED] ${title}` : title,
    description,
    type: typ,
    severity: sev,
    status: 'reported',
    location_name: locationName,
    latitude: lat,
    longitude: lon,
    reported_by: reportedBy,
    reported_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    resolved_at: null,
    casualties_count: casualties,
    evacuation_radius_meters: evacRadius,
    is_simulated: Boolean(isSimulated),
    priority_score: priorityScore,
    metadata: { createdVia: 'Graftcode_Gateway_MCP' },
    assigned_responders: [],
  };

  const store = loadStore();
  store.incidents.unshift(incident);
  store.activityLogs.unshift({
    id: uuidv4(),
    incident_id: incidentId,
    activity_type: 'INCIDENT_CREATED',
    message: `Incident ${incidentNumber} created via Graftcode MCP tool invocation. Priority: ${priorityScore}.`,
    actor_name: reportedBy || 'Graftcode AI Agent',
    actor_role: 'ai_agent',
    is_ai_action: true,
    mcp_method_invoked: 'createIncident',
    created_at: new Date().toISOString(),
  });
  saveStore(store);

  return { success: true, data: incident };
}

// -----------------------------------------------------------------------------
// 2. getIncidents
// -----------------------------------------------------------------------------
async function getIncidents(status, severity, type, searchQuery, isSimulated, limit, sortBy, sortOrder) {
  const store = loadStore();
  let incidents = [...store.incidents];

  if (status) incidents = incidents.filter((i) => i.status === status);
  if (severity) incidents = incidents.filter((i) => i.severity === severity);
  if (type) incidents = incidents.filter((i) => i.type === type);
  if (isSimulated !== undefined && isSimulated !== null) {
    incidents = incidents.filter((i) => i.is_simulated === Boolean(isSimulated));
  }
  if (searchQuery) {
    const q = String(searchQuery).toLowerCase();
    incidents = incidents.filter(
      (i) =>
        i.title.toLowerCase().includes(q) ||
        i.description.toLowerCase().includes(q) ||
        i.location_name.toLowerCase().includes(q) ||
        i.incident_number.toLowerCase().includes(q)
    );
  }

  incidents = incidents.map((inc) => ({
    ...inc,
    assigned_responders: store.responders.filter((r) => r.assigned_incident_id === inc.id),
  }));

  const isAsc = sortOrder === 'asc';
  incidents.sort((a, b) => {
    if (sortBy === 'severity') {
      const order = { critical: 4, high: 3, medium: 2, low: 1 };
      return isAsc ? order[a.severity] - order[b.severity] : order[b.severity] - order[a.severity];
    }
    if (sortBy === 'reported_at') {
      return isAsc
        ? new Date(a.reported_at).getTime() - new Date(b.reported_at).getTime()
        : new Date(b.reported_at).getTime() - new Date(a.reported_at).getTime();
    }
    return isAsc ? a.priority_score - b.priority_score : b.priority_score - a.priority_score;
  });

  const parsedLimit = Number(limit);
  if (parsedLimit > 0) {
    incidents = incidents.slice(0, parsedLimit);
  }

  return { success: true, data: incidents, count: incidents.length };
}

// -----------------------------------------------------------------------------
// 3. getIncidentById
// -----------------------------------------------------------------------------
async function getIncidentById(incidentId) {
  if (!incidentId) return { success: false, error: 'incidentId is required.' };
  const store = loadStore();
  const incident = store.incidents.find((i) => i.id === incidentId || i.incident_number === incidentId);
  if (!incident) return { success: false, error: `Incident not found: ${incidentId}` };

  const assignedResponders = store.responders.filter((r) => r.assigned_incident_id === incident.id);
  const assignedResources = store.resources.filter((r) => r.assigned_incident_id === incident.id);
  const timeline = store.activityLogs
    .filter((log) => log.incident_id === incident.id)
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

  return {
    success: true,
    data: {
      incident: { ...incident, assigned_responders: assignedResponders },
      assignedResponders,
      assignedResources,
      timeline,
    },
  };
}

// -----------------------------------------------------------------------------
// 4. prioritizeIncident
// -----------------------------------------------------------------------------
async function prioritizeIncident(incidentId, newSeverity, reason = 'Automated AI Re-evaluation', customPriorityScore, actorName = 'Graftcode AI Agent') {
  if (!incidentId) return { success: false, error: 'incidentId is required.' };
  const validSeverities = ['low', 'medium', 'high', 'critical'];
  if (!validSeverities.includes(newSeverity)) {
    return { success: false, error: `Invalid severity. Choose from: ${validSeverities.join(', ')}` };
  }

  const store = loadStore();
  const incident = store.incidents.find((i) => i.id === incidentId || i.incident_number === incidentId);
  if (!incident) return { success: false, error: `Incident not found: ${incidentId}` };

  const oldSeverity = incident.severity;
  incident.severity = newSeverity;
  incident.priority_score = customPriorityScore
    ? Number(customPriorityScore)
    : calculatePriorityScore(newSeverity, incident.type, incident.casualties_count, incident.evacuation_radius_meters);
  incident.updated_at = new Date().toISOString();

  store.activityLogs.unshift({
    id: uuidv4(),
    incident_id: incident.id,
    activity_type: 'SEVERITY_RECLASSIFIED',
    message: `Severity updated from ${oldSeverity.toUpperCase()} to ${newSeverity.toUpperCase()}. Reason: ${reason}`,
    actor_name: actorName,
    actor_role: 'ai_agent',
    is_ai_action: true,
    mcp_method_invoked: 'prioritizeIncident',
    created_at: new Date().toISOString(),
  });
  saveStore(store);

  return { success: true, data: incident };
}

// -----------------------------------------------------------------------------
// 5. assignResponder
// -----------------------------------------------------------------------------
async function assignResponder(incidentId, responderId, notes = '', actorName = 'Graftcode AI Agent') {
  if (!incidentId || !responderId) return { success: false, error: 'incidentId and responderId are required.' };
  const store = loadStore();
  const incident = store.incidents.find((i) => i.id === incidentId || i.incident_number === incidentId);
  if (!incident) return { success: false, error: `Incident not found: ${incidentId}` };

  const responder = store.responders.find((r) => r.id === responderId || r.badge_number === responderId);
  if (!responder) return { success: false, error: `Responder not found: ${responderId}` };

  responder.assigned_incident_id = incident.id;
  responder.status = 'dispatched';
  responder.updated_at = new Date().toISOString();

  if (incident.status === 'reported') {
    incident.status = 'dispatched';
    incident.updated_at = new Date().toISOString();
  }

  store.activityLogs.unshift({
    id: uuidv4(),
    incident_id: incident.id,
    activity_type: 'RESPONDER_ASSIGNED',
    message: `Assigned unit ${responder.unit_callsign} (${responder.name}) to ${incident.incident_number}. ${notes}`,
    actor_name: actorName,
    actor_role: 'ai_agent',
    is_ai_action: true,
    mcp_method_invoked: 'assignResponder',
    created_at: new Date().toISOString(),
  });
  saveStore(store);

  return { success: true, data: { incident, responder } };
}

// -----------------------------------------------------------------------------
// 6. updateIncidentStatus
// -----------------------------------------------------------------------------
async function updateIncidentStatus(incidentId, newStatus, notes = '', actorName = 'Graftcode AI Agent') {
  if (!incidentId || !newStatus) return { success: false, error: 'incidentId and newStatus are required.' };
  const validStatuses = ['reported', 'dispatched', 'in_progress', 'resolved', 'closed'];
  if (!validStatuses.includes(newStatus)) {
    return { success: false, error: `Invalid status. Choose from: ${validStatuses.join(', ')}` };
  }

  const store = loadStore();
  const incident = store.incidents.find((i) => i.id === incidentId || i.incident_number === incidentId);
  if (!incident) return { success: false, error: `Incident not found: ${incidentId}` };

  const oldStatus = incident.status;
  incident.status = newStatus;
  incident.updated_at = new Date().toISOString();

  if (newStatus === 'resolved' || newStatus === 'closed') {
    incident.resolved_at = new Date().toISOString();
    store.responders
      .filter((r) => r.assigned_incident_id === incident.id)
      .forEach((r) => {
        r.assigned_incident_id = null;
        r.status = 'available';
        r.updated_at = new Date().toISOString();
      });
  }

  store.activityLogs.unshift({
    id: uuidv4(),
    incident_id: incident.id,
    activity_type: 'STATUS_UPDATED',
    message: `Status updated to ${newStatus.toUpperCase()}.${notes ? ` Notes: ${notes}` : ''}`,
    actor_name: actorName,
    actor_role: 'ai_agent',
    is_ai_action: true,
    mcp_method_invoked: 'updateIncidentStatus',
    created_at: new Date().toISOString(),
  });
  saveStore(store);

  return { success: true, data: incident };
}

// -----------------------------------------------------------------------------
// 7. getAvailableResponders
// -----------------------------------------------------------------------------
async function getAvailableResponders(status = 'available', type, nearLatitude, nearLongitude) {
  const store = loadStore();
  let responders = [...store.responders];

  if (status) responders = responders.filter((r) => r.status === status);
  if (type) responders = responders.filter((r) => r.type === type);

  if (nearLatitude !== undefined && nearLongitude !== undefined) {
    const lat = Number(nearLatitude);
    const lon = Number(nearLongitude);
    responders.sort((a, b) => {
      const distA = Math.hypot(a.latitude - lat, a.longitude - lon);
      const distB = Math.hypot(b.latitude - lat, b.longitude - lon);
      return distA - distB;
    });
  }

  return { success: true, data: responders, count: responders.length };
}

// -----------------------------------------------------------------------------
// 8. registerResource
// -----------------------------------------------------------------------------
async function registerResource(name, type, quantityTotal, storageLocation, resourceCode) {
  if (!name || !type || !quantityTotal || !storageLocation) {
    return { success: false, error: 'name, type, quantityTotal, and storageLocation are required.' };
  }
  const store = loadStore();
  const code = resourceCode || `RES-${type.slice(0, 3).toUpperCase()}-${Math.floor(10 + Math.random() * 90)}`;

  const newResource = {
    id: uuidv4(),
    resource_code: code,
    name: String(name).trim(),
    type,
    quantity_total: Number(quantityTotal),
    quantity_available: Number(quantityTotal),
    status: 'available',
    storage_location: String(storageLocation).trim(),
    updated_at: new Date().toISOString(),
  };

  store.resources.push(newResource);
  store.activityLogs.unshift({
    id: uuidv4(),
    activity_type: 'RESOURCE_REGISTERED',
    message: `Registered ${quantityTotal}x ${name} at ${storageLocation}.`,
    actor_name: 'Graftcode Logistics Agent',
    actor_role: 'logistics',
    is_ai_action: true,
    mcp_method_invoked: 'registerResource',
    created_at: new Date().toISOString(),
  });
  saveStore(store);

  return { success: true, data: newResource };
}

// -----------------------------------------------------------------------------
// 9. getResourceAvailability
// -----------------------------------------------------------------------------
async function getResourceAvailability(type, minAvailable) {
  const store = loadStore();
  let resources = [...store.resources];

  if (type) resources = resources.filter((r) => r.type === type);
  if (minAvailable !== undefined) {
    resources = resources.filter((r) => r.quantity_available >= Number(minAvailable));
  }

  return {
    success: true,
    data: resources,
    totalAvailableUnits: resources.reduce((acc, r) => acc + r.quantity_available, 0),
  };
}

// -----------------------------------------------------------------------------
// 10. getIncidentSummary
// -----------------------------------------------------------------------------
async function getIncidentSummary() {
  const store = loadStore();
  const incidents = store.incidents;
  const responders = store.responders;
  const resources = store.resources;

  const totalIncidents = incidents.length;
  const activeIncidents = incidents.filter((i) => ['reported', 'dispatched', 'in_progress'].includes(i.status)).length;
  const criticalIncidents = incidents.filter((i) => i.severity === 'critical' && i.status !== 'resolved' && i.status !== 'closed').length;
  const resolvedIncidents = incidents.filter((i) => i.status === 'resolved' || i.status === 'closed').length;

  const availableResponders = responders.filter((r) => r.status === 'available').length;
  const totalResponders = responders.length;

  const availableResources = resources.reduce((sum, r) => sum + r.quantity_available, 0);
  const totalResources = resources.reduce((sum, r) => sum + r.quantity_total, 0);

  const severityBreakdown = { low: 0, medium: 0, high: 0, critical: 0 };
  incidents.forEach((i) => {
    severityBreakdown[i.severity] = (severityBreakdown[i.severity] || 0) + 1;
  });

  const statusBreakdown = { reported: 0, dispatched: 0, in_progress: 0, resolved: 0, closed: 0 };
  incidents.forEach((i) => {
    statusBreakdown[i.status] = (statusBreakdown[i.status] || 0) + 1;
  });

  const typeBreakdown = { fire: 0, medical: 0, hazmat: 0, rescue: 0, weather: 0, infrastructure: 0, security: 0, other: 0 };
  incidents.forEach((i) => {
    typeBreakdown[i.type] = (typeBreakdown[i.type] || 0) + 1;
  });

  return {
    success: true,
    data: {
      totalIncidents,
      activeIncidents,
      criticalIncidents,
      resolvedIncidents,
      availableResponders,
      totalResponders,
      availableResources,
      totalResources,
      severityBreakdown,
      statusBreakdown,
      typeBreakdown,
    },
  };
}

// -----------------------------------------------------------------------------
// 11. simulateEmergencyScenario
// -----------------------------------------------------------------------------
async function simulateEmergencyScenario(scenarioPreset = 'seismic_event', locationName, severity = 'critical') {
  const presets = {
    seismic_event: {
      title: 'M6.2 Earthquake Damage & Gas Line Ruptures',
      description: 'Major seismic event triggered structural facade collapses along Financial District. Multiple underground natural gas leaks reported.',
      type: 'infrastructure',
      severity: 'critical',
      locationName: 'Financial District, Montgomery & California',
      latitude: 37.7925,
      longitude: -122.4028,
      casualtiesCount: 18,
      evacuationRadiusMeters: 600,
    },
    toxic_spill: {
      title: 'Chlorine Gas Release at Port Industrial Terminal',
      description: 'Pressurized ISO container valve failure during container offloading. Dense greenish gas plume migrating south-southeast toward residential quarters.',
      type: 'hazmat',
      severity: 'critical',
      locationName: 'Pier 80 Industrial Terminal',
      latitude: 37.7505,
      longitude: -122.3852,
      casualtiesCount: 9,
      evacuationRadiusMeters: 1200,
    },
    wildfire_front: {
      title: 'Rapid Wildland-Urban Interface Firestorm',
      description: 'Brush fire accelerated by 35mph dry gusts encroaching upon hill subdivisions. Multiple structures threatened; mandatory evacuation order triggered.',
      type: 'fire',
      severity: 'critical',
      locationName: 'Twin Peaks Foothills, Crestline Dr',
      latitude: 37.7544,
      longitude: -122.4477,
      casualtiesCount: 2,
      evacuationRadiusMeters: 1500,
    },
    cyber_grid_failure: {
      title: 'Regional Power Substation Failure & Traffic Gridlock',
      description: 'Cascade transformer explosion caused blackout across 8 zip codes. Traffic signals dead, hospital backup generators engaging.',
      type: 'infrastructure',
      severity: 'high',
      locationName: 'Central Substation, 8th & Harrison',
      latitude: 37.7738,
      longitude: -122.4082,
      casualtiesCount: 0,
      evacuationRadiusMeters: 150,
    },
    subway_derailment: {
      title: 'Transit Train Low-Speed Derailment in Tunnel',
      description: 'Two cars derailed near tunnel portal. Smoke in tunnel, 120 passengers onboard requiring evacuation via track walkway.',
      type: 'rescue',
      severity: 'high',
      locationName: 'Market Street Subway Tunnel, 5th St Station',
      latitude: 37.7842,
      longitude: -122.4071,
      casualtiesCount: 14,
      evacuationRadiusMeters: 250,
    },
  };

  const scenario = presets[scenarioPreset] || presets.seismic_event;
  const created = await createIncident(
    scenario.title,
    scenario.description,
    scenario.type,
    severity || scenario.severity,
    locationName || scenario.locationName,
    scenario.latitude,
    scenario.longitude,
    'Simulation Engine via Graftcode MCP',
    scenario.casualtiesCount,
    scenario.evacuationRadiusMeters,
    true
  );

  const availableResp = await getAvailableResponders('available', undefined, scenario.latitude, scenario.longitude);

  return {
    success: true,
    data: {
      incident: created.data,
      recommendedResponders: (availableResp.data || []).slice(0, 3),
      scenarioPreset,
    },
  };
}

// -----------------------------------------------------------------------------
// PUBLIC EXPORTS — Inspected by Graftcode Gateway to generate MCP Tools
// -----------------------------------------------------------------------------
module.exports = {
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
};
