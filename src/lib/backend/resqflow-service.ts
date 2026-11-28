import { v4 as uuidv4 } from 'uuid';
import { loadStore, saveStore, supabaseClient } from '../db';
import type {
  Incident,
  IncidentSeverity,
  IncidentStatus,
  IncidentType,
  Responder,
  ResponderStatus,
  Resource,
  ResourceType,
  IncidentSummary,
  IncidentActivityLog,
} from '../types';

export interface MethodResult<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  metadata?: Record<string, unknown>;
}

// Helper: Calculate priority score (1-100) based on severity, type, and casualties
function calculatePriorityScore(
  severity: IncidentSeverity,
  type: IncidentType,
  casualties: number,
  evacRadius: number
): number {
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
// 1. createIncident()
// -----------------------------------------------------------------------------
export async function createIncident(params: {
  title: string;
  description: string;
  type?: IncidentType;
  severity?: IncidentSeverity;
  locationName: string;
  latitude: number;
  longitude: number;
  reportedBy?: string;
  casualtiesCount?: number;
  evacuationRadiusMeters?: number;
  isSimulated?: boolean;
  metadata?: Record<string, unknown>;
}): Promise<MethodResult<Incident>> {
  if (!params.title || typeof params.title !== 'string' || params.title.trim().length === 0) {
    return { success: false, error: 'Validation Error: "title" is required and cannot be empty.' };
  }
  if (!params.description || typeof params.description !== 'string' || params.description.trim().length === 0) {
    return { success: false, error: 'Validation Error: "description" is required and cannot be empty.' };
  }
  if (!params.locationName || typeof params.locationName !== 'string') {
    return { success: false, error: 'Validation Error: "locationName" is required.' };
  }
  if (typeof params.latitude !== 'number' || typeof params.longitude !== 'number') {
    return { success: false, error: 'Validation Error: "latitude" and "longitude" must be valid numeric coordinates.' };
  }

  const validSeverities: IncidentSeverity[] = ['low', 'medium', 'high', 'critical'];
  const severity: IncidentSeverity = params.severity && validSeverities.includes(params.severity) ? params.severity : 'medium';

  const validTypes: IncidentType[] = ['fire', 'medical', 'hazmat', 'rescue', 'weather', 'infrastructure', 'security', 'other'];
  const type: IncidentType = params.type && validTypes.includes(params.type) ? params.type : 'other';

  const casualties = Math.max(0, Number(params.casualtiesCount || 0));
  const evacRadius = Math.max(0, Number(params.evacuationRadiusMeters || 0));
  const isSimulated = Boolean(params.isSimulated);
  const priorityScore = calculatePriorityScore(severity, type, casualties, evacRadius);

  const incidentId = uuidv4();
  const incidentNumber = `INC-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`;

  const newIncident: Incident = {
    id: incidentId,
    incident_number: incidentNumber,
    title: isSimulated && !params.title.startsWith('[SIMULATED]') ? `[SIMULATED] ${params.title}` : params.title,
    description: params.description,
    type,
    severity,
    status: 'reported',
    location_name: params.locationName,
    latitude: params.latitude,
    longitude: params.longitude,
    reported_by: params.reportedBy || 'Emergency Operator',
    reported_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    resolved_at: null,
    casualties_count: casualties,
    evacuation_radius_meters: evacRadius,
    is_simulated: isSimulated,
    priority_score: priorityScore,
    metadata: params.metadata || {},
    assigned_responders: [],
  };

  const activityLog: IncidentActivityLog = {
    id: uuidv4(),
    incident_id: incidentId,
    activity_type: 'INCIDENT_CREATED',
    message: `Incident ${incidentNumber} created with ${severity.toUpperCase()} severity. Priority score assigned: ${priorityScore}.`,
    actor_name: params.reportedBy || 'System Dispatcher',
    actor_role: 'dispatcher',
    is_ai_action: false,
    mcp_method_invoked: 'createIncident',
    created_at: new Date().toISOString(),
  };

  if (supabaseClient) {
    try {
      const { data, error } = await supabaseClient.from('incidents').insert(newIncident).select().single();
      if (!error && data) {
        await supabaseClient.from('incident_activity_log').insert(activityLog);
        return { success: true, data: data as Incident, metadata: { source: 'supabase' } };
      }
    } catch (err) {
      console.warn('[ResQFlow Service] Supabase insert failed, falling back to local store:', err);
    }
  }

  const store = loadStore();
  store.incidents.unshift(newIncident);
  store.activityLogs.unshift(activityLog);
  saveStore(store);

  return {
    success: true,
    data: newIncident,
    metadata: { source: 'persistent_store', priorityScore },
  };
}

// -----------------------------------------------------------------------------
// 2. getIncidents()
// -----------------------------------------------------------------------------
export async function getIncidents(filter?: {
  status?: IncidentStatus;
  severity?: IncidentSeverity;
  type?: IncidentType;
  searchQuery?: string;
  isSimulated?: boolean;
  limit?: number;
  sortBy?: 'priority_score' | 'reported_at' | 'severity';
  sortOrder?: 'asc' | 'desc';
}): Promise<MethodResult<Incident[]>> {
  let incidents: Incident[] = [];

  if (supabaseClient) {
    try {
      let query = supabaseClient.from('incidents').select('*');
      if (filter?.status) query = query.eq('status', filter.status);
      if (filter?.severity) query = query.eq('severity', filter.severity);
      if (filter?.type) query = query.eq('type', filter.type);
      if (filter?.isSimulated !== undefined) query = query.eq('is_simulated', filter.isSimulated);
      if (filter?.searchQuery) {
        query = query.or(`title.ilike.%${filter.searchQuery}%,description.ilike.%${filter.searchQuery}%,location_name.ilike.%${filter.searchQuery}%`);
      }
      const orderColumn = filter?.sortBy || 'reported_at';
      query = query.order(orderColumn, { ascending: filter?.sortOrder === 'asc' });
      if (filter?.limit) query = query.limit(filter.limit);

      const { data, error } = await query;
      if (!error && data) {
        incidents = data as Incident[];
      }
    } catch {
      incidents = [];
    }
  }

  if (incidents.length === 0) {
    const store = loadStore();
    incidents = [...store.incidents];

    if (filter?.status) incidents = incidents.filter((i) => i.status === filter.status);
    if (filter?.severity) incidents = incidents.filter((i) => i.severity === filter.severity);
    if (filter?.type) incidents = incidents.filter((i) => i.type === filter.type);
    if (filter?.isSimulated !== undefined) incidents = incidents.filter((i) => i.is_simulated === filter.isSimulated);
    if (filter?.searchQuery) {
      const q = filter.searchQuery.toLowerCase();
      incidents = incidents.filter(
        (i) =>
          i.title.toLowerCase().includes(q) ||
          i.description.toLowerCase().includes(q) ||
          i.location_name.toLowerCase().includes(q) ||
          i.incident_number.toLowerCase().includes(q)
      );
    }

    // Attach responders
    incidents = incidents.map((inc) => ({
      ...inc,
      assigned_responders: store.responders.filter((r) => r.assigned_incident_id === inc.id),
    }));

    // Sorting
    const sortCol = filter?.sortBy || 'priority_score';
    const isAsc = filter?.sortOrder === 'asc';
    incidents.sort((a, b) => {
      if (sortCol === 'priority_score') {
        return isAsc ? a.priority_score - b.priority_score : b.priority_score - a.priority_score;
      }
      if (sortCol === 'severity') {
        const order = { critical: 4, high: 3, medium: 2, low: 1 };
        return isAsc ? order[a.severity] - order[b.severity] : order[b.severity] - order[a.severity];
      }
      return isAsc
        ? new Date(a.reported_at).getTime() - new Date(b.reported_at).getTime()
        : new Date(b.reported_at).getTime() - new Date(a.reported_at).getTime();
    });

    if (filter?.limit && filter.limit > 0) {
      incidents = incidents.slice(0, filter.limit);
    }
  }

  return {
    success: true,
    data: incidents,
    metadata: { totalCount: incidents.length },
  };
}

// -----------------------------------------------------------------------------
// 3. getIncidentById()
// -----------------------------------------------------------------------------
export async function getIncidentById(incidentId: string): Promise<
  MethodResult<{
    incident: Incident;
    assignedResponders: Responder[];
    assignedResources: Resource[];
    timeline: IncidentActivityLog[];
  }>
> {
  if (!incidentId || typeof incidentId !== 'string') {
    return { success: false, error: 'Validation Error: Valid "incidentId" string is required.' };
  }

  const store = loadStore();
  const incident = store.incidents.find((i) => i.id === incidentId || i.incident_number === incidentId);
  if (!incident) {
    return { success: false, error: `Incident not found for identifier: ${incidentId}` };
  }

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
// 4. prioritizeIncident()
// -----------------------------------------------------------------------------
export async function prioritizeIncident(params: {
  incidentId: string;
  newSeverity: IncidentSeverity;
  reason?: string;
  customPriorityScore?: number;
  actorName?: string;
}): Promise<MethodResult<Incident>> {
  if (!params.incidentId) {
    return { success: false, error: 'Validation Error: "incidentId" is required.' };
  }
  const validSeverities: IncidentSeverity[] = ['low', 'medium', 'high', 'critical'];
  if (!params.newSeverity || !validSeverities.includes(params.newSeverity)) {
    return {
      success: false,
      error: `Validation Error: "newSeverity" must be one of: ${validSeverities.join(', ')}`,
    };
  }

  const store = loadStore();
  const incidentIndex = store.incidents.findIndex((i) => i.id === params.incidentId || i.incident_number === params.incidentId);
  if (incidentIndex === -1) {
    return { success: false, error: `Incident with id "${params.incidentId}" not found.` };
  }

  const incident = store.incidents[incidentIndex];
  const oldSeverity = incident.severity;
  incident.severity = params.newSeverity;
  incident.priority_score = params.customPriorityScore !== undefined
    ? Math.max(1, Math.min(100, params.customPriorityScore))
    : calculatePriorityScore(params.newSeverity, incident.type, incident.casualties_count, incident.evacuation_radius_meters);
  incident.updated_at = new Date().toISOString();

  const activityLog: IncidentActivityLog = {
    id: uuidv4(),
    incident_id: incident.id,
    activity_type: 'SEVERITY_RECLASSIFIED',
    message: `Severity updated from ${oldSeverity.toUpperCase()} to ${params.newSeverity.toUpperCase()}. Score: ${incident.priority_score}. Reason: ${params.reason || 'Operational reassessment'}`,
    actor_name: params.actorName || 'ResQFlow AI / MCP Coordinator',
    actor_role: 'ai_agent',
    is_ai_action: true,
    mcp_method_invoked: 'prioritizeIncident',
    created_at: new Date().toISOString(),
  };

  store.activityLogs.unshift(activityLog);
  saveStore(store);

  return {
    success: true,
    data: incident,
    metadata: { oldSeverity, newSeverity: params.newSeverity, priorityScore: incident.priority_score },
  };
}

// -----------------------------------------------------------------------------
// 5. assignResponder()
// -----------------------------------------------------------------------------
export async function assignResponder(params: {
  incidentId: string;
  responderId: string;
  notes?: string;
  actorName?: string;
}): Promise<MethodResult<{ incident: Incident; responder: Responder }>> {
  if (!params.incidentId) return { success: false, error: 'Validation Error: "incidentId" is required.' };
  if (!params.responderId) return { success: false, error: 'Validation Error: "responderId" is required.' };

  const store = loadStore();
  const incident = store.incidents.find((i) => i.id === params.incidentId || i.incident_number === params.incidentId);
  if (!incident) return { success: false, error: `Incident "${params.incidentId}" not found.` };

  const responder = store.responders.find((r) => r.id === params.responderId || r.badge_number === params.responderId);
  if (!responder) return { success: false, error: `Responder "${params.responderId}" not found.` };

  if (responder.status === 'off_duty') {
    return { success: false, error: `Responder "${responder.name}" is currently off duty.` };
  }

  // Update responder assignment
  responder.assigned_incident_id = incident.id;
  responder.status = 'dispatched';
  responder.updated_at = new Date().toISOString();

  // If incident was just reported, advance to dispatched
  if (incident.status === 'reported') {
    incident.status = 'dispatched';
    incident.updated_at = new Date().toISOString();
  }

  const activityLog: IncidentActivityLog = {
    id: uuidv4(),
    incident_id: incident.id,
    activity_type: 'RESPONDER_ASSIGNED',
    message: `Assigned ${responder.unit_callsign} (${responder.name}, ${responder.type.toUpperCase()}) to ${incident.incident_number}. ${params.notes ? `Notes: ${params.notes}` : ''}`,
    actor_name: params.actorName || 'ResQFlow AI Dispatch Coordinator',
    actor_role: 'dispatch',
    is_ai_action: true,
    mcp_method_invoked: 'assignResponder',
    created_at: new Date().toISOString(),
  };

  store.activityLogs.unshift(activityLog);
  saveStore(store);

  return {
    success: true,
    data: { incident, responder },
  };
}

// -----------------------------------------------------------------------------
// 6. updateIncidentStatus()
// -----------------------------------------------------------------------------
export async function updateIncidentStatus(params: {
  incidentId: string;
  newStatus: IncidentStatus;
  notes?: string;
  actorName?: string;
}): Promise<MethodResult<Incident>> {
  if (!params.incidentId) return { success: false, error: 'Validation Error: "incidentId" is required.' };

  const validStatuses: IncidentStatus[] = ['reported', 'dispatched', 'in_progress', 'resolved', 'closed'];
  if (!params.newStatus || !validStatuses.includes(params.newStatus)) {
    return {
      success: false,
      error: `Validation Error: "newStatus" must be one of: ${validStatuses.join(', ')}`,
    };
  }

  const store = loadStore();
  const incident = store.incidents.find((i) => i.id === params.incidentId || i.incident_number === params.incidentId);
  if (!incident) return { success: false, error: `Incident "${params.incidentId}" not found.` };

  const oldStatus = incident.status;
  incident.status = params.newStatus;
  incident.updated_at = new Date().toISOString();

  if (params.newStatus === 'resolved' || params.newStatus === 'closed') {
    incident.resolved_at = new Date().toISOString();
    // Release assigned responders to available
    store.responders
      .filter((r) => r.assigned_incident_id === incident.id)
      .forEach((r) => {
        r.assigned_incident_id = null;
        r.status = 'available';
        r.updated_at = new Date().toISOString();
      });
  }

  const activityLog: IncidentActivityLog = {
    id: uuidv4(),
    incident_id: incident.id,
    activity_type: 'STATUS_UPDATED',
    message: `Status transitioned from ${oldStatus.toUpperCase()} to ${params.newStatus.toUpperCase()}.${params.notes ? ` Note: ${params.notes}` : ''}`,
    actor_name: params.actorName || 'Emergency Ops Coordinator',
    actor_role: 'coordinator',
    is_ai_action: false,
    mcp_method_invoked: 'updateIncidentStatus',
    created_at: new Date().toISOString(),
  };

  store.activityLogs.unshift(activityLog);
  saveStore(store);

  return {
    success: true,
    data: incident,
    metadata: { oldStatus, newStatus: params.newStatus },
  };
}

// -----------------------------------------------------------------------------
// 7. getAvailableResponders()
// -----------------------------------------------------------------------------
export async function getAvailableResponders(filter?: {
  status?: ResponderStatus;
  type?: string;
  nearLatitude?: number;
  nearLongitude?: number;
}): Promise<MethodResult<Responder[]>> {
  const store = loadStore();
  let responders = [...store.responders];

  if (filter?.status) {
    responders = responders.filter((r) => r.status === filter.status);
  } else {
    // Default to available
    responders = responders.filter((r) => r.status === 'available');
  }

  if (filter?.type) {
    responders = responders.filter((r) => r.type === filter.type);
  }

  // Sort by distance if coordinates provided
  if (filter?.nearLatitude !== undefined && filter?.nearLongitude !== undefined) {
    const lat = filter.nearLatitude;
    const lon = filter.nearLongitude;
    responders.sort((a, b) => {
      const distA = Math.hypot(a.latitude - lat, a.longitude - lon);
      const distB = Math.hypot(b.latitude - lat, b.longitude - lon);
      return distA - distB;
    });
  }

  return {
    success: true,
    data: responders,
    metadata: { availableCount: responders.length },
  };
}

// -----------------------------------------------------------------------------
// 8. registerResource()
// -----------------------------------------------------------------------------
export async function registerResource(params: {
  name: string;
  type: ResourceType;
  quantityTotal: number;
  storageLocation: string;
  resourceCode?: string;
}): Promise<MethodResult<Resource>> {
  if (!params.name || typeof params.name !== 'string' || params.name.trim().length === 0) {
    return { success: false, error: 'Validation Error: "name" is required.' };
  }
  const validTypes: ResourceType[] = ['vehicle', 'medical_kit', 'heavy_machinery', 'comms', 'protective_gear', 'drone', 'shelter'];
  if (!params.type || !validTypes.includes(params.type)) {
    return {
      success: false,
      error: `Validation Error: "type" must be one of: ${validTypes.join(', ')}`,
    };
  }
  if (!params.quantityTotal || params.quantityTotal <= 0) {
    return { success: false, error: 'Validation Error: "quantityTotal" must be greater than 0.' };
  }
  if (!params.storageLocation || typeof params.storageLocation !== 'string') {
    return { success: false, error: 'Validation Error: "storageLocation" is required.' };
  }

  const store = loadStore();
  const code = params.resourceCode || `RES-${params.type.slice(0, 3).toUpperCase()}-${Math.floor(10 + Math.random() * 90)}`;

  const newResource: Resource = {
    id: uuidv4(),
    resource_code: code,
    name: params.name.trim(),
    type: params.type,
    quantity_total: params.quantityTotal,
    quantity_available: params.quantityTotal,
    status: 'available',
    storage_location: params.storageLocation.trim(),
    updated_at: new Date().toISOString(),
  };

  store.resources.push(newResource);

  const activityLog: IncidentActivityLog = {
    id: uuidv4(),
    activity_type: 'RESOURCE_REGISTERED',
    message: `Registered ${params.quantityTotal}x ${params.name} (${code}) at ${params.storageLocation}.`,
    actor_name: 'Logistics Manager',
    actor_role: 'logistics',
    is_ai_action: false,
    mcp_method_invoked: 'registerResource',
    created_at: new Date().toISOString(),
  };

  store.activityLogs.unshift(activityLog);
  saveStore(store);

  return {
    success: true,
    data: newResource,
  };
}

// -----------------------------------------------------------------------------
// 9. getResourceAvailability()
// -----------------------------------------------------------------------------
export async function getResourceAvailability(filter?: {
  type?: ResourceType;
  minAvailable?: number;
}): Promise<MethodResult<Resource[]>> {
  const store = loadStore();
  let resources = [...store.resources];

  if (filter?.type) {
    resources = resources.filter((r) => r.type === filter.type);
  }
  if (filter?.minAvailable !== undefined) {
    resources = resources.filter((r) => r.quantity_available >= filter.minAvailable!);
  }

  return {
    success: true,
    data: resources,
    metadata: {
      totalUnits: resources.reduce((acc, r) => acc + r.quantity_total, 0),
      availableUnits: resources.reduce((acc, r) => acc + r.quantity_available, 0),
    },
  };
}

// -----------------------------------------------------------------------------
// 10. getIncidentSummary()
// -----------------------------------------------------------------------------
export async function getIncidentSummary(): Promise<MethodResult<IncidentSummary>> {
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

  const severityBreakdown: Record<IncidentSeverity, number> = { low: 0, medium: 0, high: 0, critical: 0 };
  incidents.forEach((i) => {
    severityBreakdown[i.severity] = (severityBreakdown[i.severity] || 0) + 1;
  });

  const statusBreakdown: Record<IncidentStatus, number> = { reported: 0, dispatched: 0, in_progress: 0, resolved: 0, closed: 0 };
  incidents.forEach((i) => {
    statusBreakdown[i.status] = (statusBreakdown[i.status] || 0) + 1;
  });

  const typeBreakdown: Record<IncidentType, number> = { fire: 0, medical: 0, hazmat: 0, rescue: 0, weather: 0, infrastructure: 0, security: 0, other: 0 };
  incidents.forEach((i) => {
    typeBreakdown[i.type] = (typeBreakdown[i.type] || 0) + 1;
  });

  const summary: IncidentSummary = {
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
  };

  return {
    success: true,
    data: summary,
  };
}

// -----------------------------------------------------------------------------
// 11. simulateEmergencyScenario()
// -----------------------------------------------------------------------------
export async function simulateEmergencyScenario(params?: {
  scenarioPreset?: 'seismic_event' | 'toxic_spill' | 'wildfire_front' | 'cyber_grid_failure' | 'subway_derailment';
  locationName?: string;
  severity?: IncidentSeverity;
}): Promise<MethodResult<{ incident: Incident; recommendedResponders: Responder[] }>> {
  const presets: Record<
    string,
    {
      title: string;
      description: string;
      type: IncidentType;
      severity: IncidentSeverity;
      locationName: string;
      latitude: number;
      longitude: number;
      casualtiesCount: number;
      evacuationRadiusMeters: number;
      metadata: Record<string, unknown>;
    }
  > = {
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
      metadata: { magnitude: 6.2, epicenter_km: 8.4, secondary_hazards: ['gas_fire', 'aftershocks'] },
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
      metadata: { chem_agent: 'Chlorine (Cl2)', vapor_density: 'Heavier than air', wind_speed_knots: 11 },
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
      metadata: { acres_burned: 45, containment_pct: 0, fuel_type: 'Chaparral' },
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
      metadata: { affected_customers: 62000, hospitals_on_gensets: 2 },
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
      metadata: { cars_derailed: 2, smoke_present: true },
    },
  };

  const chosenPresetKey = params?.scenarioPreset || 'seismic_event';
  const scenario = presets[chosenPresetKey] || presets.seismic_event;

  const result = await createIncident({
    title: scenario.title,
    description: scenario.description,
    type: scenario.type,
    severity: params?.severity || scenario.severity,
    locationName: params?.locationName || scenario.locationName,
    latitude: scenario.latitude,
    longitude: scenario.longitude,
    reportedBy: 'ResQFlow Scenario Engine (Simulation Mode)',
    casualtiesCount: scenario.casualtiesCount,
    evacuationRadiusMeters: scenario.evacuationRadiusMeters,
    isSimulated: true,
    metadata: { ...scenario.metadata, scenarioPreset: chosenPresetKey, simulatedAt: new Date().toISOString() },
  });

  if (!result.success || !result.data) {
    return { success: false, error: result.error || 'Failed to simulate scenario' };
  }

  // Find recommended responders
  const availableRespondersResult = await getAvailableResponders({
    nearLatitude: scenario.latitude,
    nearLongitude: scenario.longitude,
  });

  return {
    success: true,
    data: {
      incident: result.data,
      recommendedResponders: (availableRespondersResult.data || []).slice(0, 3),
    },
  };
}
