import type { MCPMethodInfo } from './types';

export const RESQFLOW_MCP_TOOLS: MCPMethodInfo[] = [
  {
    name: 'createIncident',
    description: 'Create a new emergency incident record with severity, location coordinates, casualties count, and evacuation radius.',
    parameters: {
      type: 'object',
      properties: {
        title: { type: 'string', description: 'Brief descriptive title of the emergency' },
        description: { type: 'string', description: 'Detailed situational description of the emergency' },
        type: { type: 'string', enum: ['fire', 'medical', 'hazmat', 'rescue', 'weather', 'infrastructure', 'security', 'other'], description: 'Category of emergency' },
        severity: { type: 'string', enum: ['low', 'medium', 'high', 'critical'], description: 'Initial severity triage classification' },
        locationName: { type: 'string', description: 'Human-readable address or landmark' },
        latitude: { type: 'number', description: 'GPS Latitude coordinate' },
        longitude: { type: 'number', description: 'GPS Longitude coordinate' },
        reportedBy: { type: 'string', description: 'Caller or reporting entity' },
        casualtiesCount: { type: 'number', description: 'Estimated count of affected casualties' },
        evacuationRadiusMeters: { type: 'number', description: 'Required safety perimeter radius in meters' },
        isSimulated: { type: 'boolean', description: 'Whether this incident is part of a drill or simulation' },
      },
      required: ['title', 'description', 'locationName', 'latitude', 'longitude'],
    },
  },
  {
    name: 'getIncidents',
    description: 'Retrieve emergency incidents with multi-parameter filtering, full-text search, and priority sorting.',
    parameters: {
      type: 'object',
      properties: {
        status: { type: 'string', enum: ['reported', 'dispatched', 'in_progress', 'resolved', 'closed'], description: 'Filter by incident status' },
        severity: { type: 'string', enum: ['low', 'medium', 'high', 'critical'], description: 'Filter by incident severity' },
        type: { type: 'string', enum: ['fire', 'medical', 'hazmat', 'rescue', 'weather', 'infrastructure', 'security', 'other'], description: 'Filter by incident type' },
        searchQuery: { type: 'string', description: 'Search keywords across title, description, and location' },
        isSimulated: { type: 'boolean', description: 'Filter for simulated vs live incidents' },
        limit: { type: 'number', description: 'Maximum number of incidents to return' },
        sortBy: { type: 'string', enum: ['priority_score', 'reported_at', 'severity'], description: 'Sort field' },
        sortOrder: { type: 'string', enum: ['asc', 'desc'], description: 'Sort direction' },
      },
    },
  },
  {
    name: 'getIncidentById',
    description: 'Retrieve complete details for a single incident including assigned responders, allocated resources, and timeline activity logs.',
    parameters: {
      type: 'object',
      properties: {
        incidentId: { type: 'string', description: 'Incident UUID or incident number (e.g., INC-2026-081)' },
      },
      required: ['incidentId'],
    },
  },
  {
    name: 'prioritizeIncident',
    description: 'Reclassify incident severity and recalculate dynamic priority score with audit trail justification.',
    parameters: {
      type: 'object',
      properties: {
        incidentId: { type: 'string', description: 'UUID or incident number' },
        newSeverity: { type: 'string', enum: ['low', 'medium', 'high', 'critical'], description: 'New severity level' },
        reason: { type: 'string', description: 'Operational or tactical reasoning for the reclassification' },
        customPriorityScore: { type: 'number', description: 'Optional manual priority override score (1-100)' },
        actorName: { type: 'string', description: 'Name of the dispatch operator or AI agent making the change' },
      },
      required: ['incidentId', 'newSeverity'],
    },
  },
  {
    name: 'assignResponder',
    description: 'Dispatch an available emergency responder unit to an active incident and advance incident status.',
    parameters: {
      type: 'object',
      properties: {
        incidentId: { type: 'string', description: 'UUID or incident number to assign to' },
        responderId: { type: 'string', description: 'UUID or badge number of the responder unit' },
        notes: { type: 'string', description: 'Dispatch orders or routing instructions' },
        actorName: { type: 'string', description: 'Name of the dispatch coordinator or AI agent' },
      },
      required: ['incidentId', 'responderId'],
    },
  },
  {
    name: 'updateIncidentStatus',
    description: 'Transition incident lifecycle status (reported -> dispatched -> in_progress -> resolved -> closed).',
    parameters: {
      type: 'object',
      properties: {
        incidentId: { type: 'string', description: 'UUID or incident number' },
        newStatus: { type: 'string', enum: ['reported', 'dispatched', 'in_progress', 'resolved', 'closed'], description: 'New status' },
        notes: { type: 'string', description: 'Operational status update notes' },
        actorName: { type: 'string', description: 'Operator or AI agent name' },
      },
      required: ['incidentId', 'newStatus'],
    },
  },
  {
    name: 'getAvailableResponders',
    description: 'Query responder directory for available personnel and vehicles, optionally filtered by unit type or proximity.',
    parameters: {
      type: 'object',
      properties: {
        status: { type: 'string', enum: ['available', 'dispatched', 'on_scene', 'off_duty'], description: 'Filter by responder status' },
        type: { type: 'string', description: 'Filter by responder specialization (firefighter, paramedic, police, hazmat, search_rescue)' },
        nearLatitude: { type: 'number', description: 'Sort by geographic proximity to this latitude' },
        nearLongitude: { type: 'number', description: 'Sort by geographic proximity to this longitude' },
      },
    },
  },
  {
    name: 'registerResource',
    description: 'Register a new equipment, vehicle, or medical cache item into the regional resource inventory.',
    parameters: {
      type: 'object',
      properties: {
        name: { type: 'string', description: 'Name of the equipment or asset' },
        type: { type: 'string', enum: ['vehicle', 'medical_kit', 'heavy_machinery', 'comms', 'protective_gear', 'drone', 'shelter'], description: 'Resource category' },
        quantityTotal: { type: 'number', description: 'Total units registered' },
        storageLocation: { type: 'string', description: 'Depot, station, or warehouse storage location' },
        resourceCode: { type: 'string', description: 'Optional custom asset tag or code' },
      },
      required: ['name', 'type', 'quantityTotal', 'storageLocation'],
    },
  },
  {
    name: 'getResourceAvailability',
    description: 'Check stock levels and availability of emergency equipment, specialized vehicles, and medical assets.',
    parameters: {
      type: 'object',
      properties: {
        type: { type: 'string', enum: ['vehicle', 'medical_kit', 'heavy_machinery', 'comms', 'protective_gear', 'drone', 'shelter'], description: 'Filter by resource type' },
        minAvailable: { type: 'number', description: 'Minimum available quantity threshold' },
      },
    },
  },
  {
    name: 'getIncidentSummary',
    description: 'Calculate real-time operational metrics across all incidents, casualty counts, responder readiness, and resource levels.',
    parameters: {
      type: 'object',
      properties: {},
    },
  },
  {
    name: 'simulateEmergencyScenario',
    description: 'Inject a realistic multi-agency emergency scenario into the system with auto-generated casualties, coordinates, and recommendations.',
    parameters: {
      type: 'object',
      properties: {
        scenarioPreset: {
          type: 'string',
          enum: ['seismic_event', 'toxic_spill', 'wildfire_front', 'cyber_grid_failure', 'subway_derailment'],
          description: 'Preconfigured emergency drill scenario',
        },
        locationName: { type: 'string', description: 'Optional override for scenario location' },
        severity: { type: 'string', enum: ['low', 'medium', 'high', 'critical'], description: 'Optional severity override' },
      },
    },
  },
];
