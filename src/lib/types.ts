export type IncidentSeverity = 'low' | 'medium' | 'high' | 'critical';
export type IncidentStatus = 'reported' | 'dispatched' | 'in_progress' | 'resolved' | 'closed';
export type IncidentType = 'fire' | 'medical' | 'hazmat' | 'rescue' | 'weather' | 'infrastructure' | 'security' | 'other';

export type ResponderStatus = 'available' | 'dispatched' | 'on_scene' | 'off_duty';
export type ResponderType = 'firefighter' | 'paramedic' | 'police' | 'hazmat' | 'search_rescue' | 'incident_commander';

export type ResourceType = 'vehicle' | 'medical_kit' | 'heavy_machinery' | 'comms' | 'protective_gear' | 'drone' | 'shelter';
export type ResourceStatus = 'available' | 'in_use' | 'maintenance' | 'depleted';

export interface Incident {
  id: string;
  incident_number: string;
  title: string;
  description: string;
  type: IncidentType;
  severity: IncidentSeverity;
  status: IncidentStatus;
  location_name: string;
  latitude: number;
  longitude: number;
  reported_by: string;
  reported_at: string;
  updated_at: string;
  resolved_at?: string | null;
  casualties_count: number;
  evacuation_radius_meters: number;
  is_simulated: boolean;
  priority_score: number;
  metadata?: Record<string, unknown>;
  assigned_responders?: Responder[];
}

export interface Responder {
  id: string;
  badge_number: string;
  name: string;
  type: ResponderType;
  status: ResponderStatus;
  unit_callsign: string;
  current_location_name: string;
  latitude: number;
  longitude: number;
  contact_phone: string;
  assigned_incident_id?: string | null;
  updated_at: string;
}

export interface Resource {
  id: string;
  resource_code: string;
  name: string;
  type: ResourceType;
  quantity_total: number;
  quantity_available: number;
  status: ResourceStatus;
  storage_location: string;
  assigned_incident_id?: string | null;
  updated_at: string;
}

export interface IncidentActivityLog {
  id: string;
  incident_id?: string | null;
  activity_type: string;
  message: string;
  actor_name: string;
  actor_role: string;
  is_ai_action: boolean;
  mcp_method_invoked?: string | null;
  created_at: string;
}

export interface IncidentSummary {
  totalIncidents: number;
  activeIncidents: number;
  criticalIncidents: number;
  resolvedIncidents: number;
  availableResponders: number;
  totalResponders: number;
  availableResources: number;
  totalResources: number;
  severityBreakdown: Record<IncidentSeverity, number>;
  statusBreakdown: Record<IncidentStatus, number>;
  typeBreakdown: Record<IncidentType, number>;
}

export interface MCPMethodInfo {
  name: string;
  description: string;
  parameters: {
    type: string;
    properties: Record<string, { type: string; description: string; enum?: string[] }>;
    required?: string[];
  };
}

export interface MCPStatus {
  connected: boolean;
  endpoint: string;
  gatewayType: 'graftcode' | 'standalone' | 'direct';
  projectKeyConfigured: boolean;
  toolsDiscovered: MCPMethodInfo[];
  lastPing: string;
  latencyMs?: number;
  verified: boolean;
}

export interface ToolCallExecution {
  toolName: string;
  arguments: Record<string, unknown>;
  result: unknown;
  viaMCP: boolean;
  timestamp: string;
  status: 'success' | 'error';
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: string;
  toolCalls?: ToolCallExecution[];
}
