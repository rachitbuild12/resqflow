import fs from 'fs';
import path from 'path';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import type {
  Incident,
  Responder,
  Resource,
  IncidentActivityLog,
} from './types';

// Check if real Supabase credentials are provided
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';
const isSupabaseConfigured =
  supabaseUrl.startsWith('https://') &&
  !supabaseUrl.includes('your-project') &&
  supabaseAnonKey.length > 20 &&
  !supabaseAnonKey.includes('your-anon-key');

export let supabaseClient: SupabaseClient | null = null;
if (isSupabaseConfigured) {
  try {
    supabaseClient = createClient(supabaseUrl, supabaseAnonKey);
  } catch (err) {
    console.warn('[ResQFlow DB] Supabase initialization failed, falling back to persistent local storage:', err);
    supabaseClient = null;
  }
}

// Local Persistent Store Path (ensures persistent storage for hackathon testing)
const DATA_DIR = path.join(process.cwd(), 'data');
const DATA_FILE = path.join(DATA_DIR, 'resqflow-store.json');

export interface DatabaseState {
  incidents: Incident[];
  responders: Responder[];
  resources: Resource[];
  activityLogs: IncidentActivityLog[];
}

function getInitialState(): DatabaseState {
  return {
    incidents: [
      {
        id: '1a2b3c4d-0001-4000-8000-000000000001',
        incident_number: 'INC-2026-081',
        title: '[SIMULATED] Chemical Tanker Rupture on Hwy 101',
        description: 'Hazardous material spill involving anhydrous ammonia following a multi-vehicle collision. Vapor cloud dispersing northeast.',
        type: 'hazmat',
        severity: 'critical',
        status: 'dispatched',
        location_name: 'Highway 101, Mile Marker 42',
        latitude: 37.774929,
        longitude: -122.419416,
        reported_by: 'Highway Patrol (Unit 4B)',
        reported_at: new Date(Date.now() - 45 * 60 * 1000).toISOString(),
        updated_at: new Date(Date.now() - 10 * 60 * 1000).toISOString(),
        casualties_count: 3,
        evacuation_radius_meters: 800,
        is_simulated: true,
        priority_score: 95,
        metadata: { hazmat_un_number: 'UN 1005', wind_speed_mph: 14, wind_dir: 'NE' },
      },
      {
        id: '1a2b3c4d-0002-4000-8000-000000000002',
        incident_number: 'INC-2026-082',
        title: '[SIMULATED] High-Rise Commercial Electrical Fire',
        description: 'Active fire on 14th floor of 28-story corporate plaza. Sprinkler failure reported on northwest corner. Occupants trapped.',
        type: 'fire',
        severity: 'critical',
        status: 'in_progress',
        location_name: 'Metropolitan Center, 500 Market St',
        latitude: 37.789172,
        longitude: -122.401449,
        reported_by: 'Building Automated Alarm',
        reported_at: new Date(Date.now() - 75 * 60 * 1000).toISOString(),
        updated_at: new Date(Date.now() - 15 * 60 * 1000).toISOString(),
        casualties_count: 12,
        evacuation_radius_meters: 300,
        is_simulated: true,
        priority_score: 92,
        metadata: { floor_level: 14, sprinkler_compromised: true },
      },
      {
        id: '1a2b3c4d-0003-4000-8000-000000000003',
        incident_number: 'INC-2026-083',
        title: '[SIMULATED] Urban Flash Flood & Stranded Commuters',
        description: 'Rapid water accumulation in underground transit corridor. 4 vehicles partially submerged with occupants on roofs.',
        type: 'weather',
        severity: 'high',
        status: 'in_progress',
        location_name: 'Lower Transit District, 4th & Mission',
        latitude: 37.783451,
        longitude: -122.403211,
        reported_by: 'Transit Authority',
        reported_at: new Date(Date.now() - 120 * 60 * 1000).toISOString(),
        updated_at: new Date(Date.now() - 30 * 60 * 1000).toISOString(),
        casualties_count: 8,
        evacuation_radius_meters: 200,
        is_simulated: true,
        priority_score: 78,
        metadata: { water_depth_feet: 3.5 },
      },
      {
        id: '1a2b3c4d-0004-4000-8000-000000000004',
        incident_number: 'INC-2026-084',
        title: '[SIMULATED] Structural Defect in Pedestrian Overpass',
        description: 'Large structural crack detected during routine inspection. Concrete debris falling onto active railway below.',
        type: 'infrastructure',
        severity: 'medium',
        status: 'reported',
        location_name: 'East Rail Junction, 7th St Overpass',
        latitude: 37.769821,
        longitude: -122.400192,
        reported_by: 'Civil Engineering Inspector',
        reported_at: new Date(Date.now() - 180 * 60 * 1000).toISOString(),
        updated_at: new Date(Date.now() - 60 * 60 * 1000).toISOString(),
        casualties_count: 0,
        evacuation_radius_meters: 100,
        is_simulated: true,
        priority_score: 55,
        metadata: { railway_halt_requested: true },
      },
      {
        id: '1a2b3c4d-0005-4000-8000-000000000005',
        incident_number: 'INC-2026-085',
        title: '[SIMULATED] Multi-Patient Respiratory Distress Incident',
        description: 'Suspected carbon monoxide leak in community senior living facility. 6 patients with acute symptoms.',
        type: 'medical',
        severity: 'high',
        status: 'dispatched',
        location_name: 'Sunrise Gardens Facility, 1200 Pine St',
        latitude: 37.790512,
        longitude: -122.418290,
        reported_by: 'Staff Nurse Rodriguez',
        reported_at: new Date(Date.now() - 30 * 60 * 1000).toISOString(),
        updated_at: new Date(Date.now() - 5 * 60 * 1000).toISOString(),
        casualties_count: 6,
        evacuation_radius_meters: 50,
        is_simulated: true,
        priority_score: 84,
        metadata: { co_ppm_reading: 180 },
      },
    ],
    responders: [
      {
        id: '2b3c4d5e-0001-4000-8000-000000000001',
        badge_number: 'RESP-101',
        name: 'Captain Elena Rostova',
        type: 'firefighter',
        status: 'available',
        unit_callsign: 'Engine-14',
        current_location_name: 'Station 14 - Downtown',
        latitude: 37.7833,
        longitude: -122.4167,
        contact_phone: '+1-555-0141',
        updated_at: new Date().toISOString(),
      },
      {
        id: '2b3c4d5e-0002-4000-8000-000000000002',
        badge_number: 'RESP-102',
        name: 'Dr. Marcus Vance',
        type: 'paramedic',
        status: 'available',
        unit_callsign: 'Medic-7',
        current_location_name: 'General Hospital Trauma Bay',
        latitude: 37.7558,
        longitude: -122.4058,
        contact_phone: '+1-555-0142',
        updated_at: new Date().toISOString(),
      },
      {
        id: '2b3c4d5e-0003-4000-8000-000000000003',
        badge_number: 'RESP-103',
        name: 'Officer Kenji Sato',
        type: 'police',
        status: 'available',
        unit_callsign: 'Patrol-32',
        current_location_name: 'Civic Center Sector',
        latitude: 37.7793,
        longitude: -122.4192,
        contact_phone: '+1-555-0143',
        updated_at: new Date().toISOString(),
      },
      {
        id: '2b3c4d5e-0004-4000-8000-000000000004',
        badge_number: 'RESP-104',
        name: 'Specialist Sarah Al-Mansoor',
        type: 'hazmat',
        status: 'available',
        unit_callsign: 'Hazmat-1',
        current_location_name: 'Industrial Sector HQ',
        latitude: 37.7490,
        longitude: -122.3870,
        contact_phone: '+1-555-0144',
        updated_at: new Date().toISOString(),
      },
      {
        id: '2b3c4d5e-0005-4000-8000-000000000005',
        badge_number: 'RESP-105',
        name: "Lt. David O'Connor",
        type: 'search_rescue',
        status: 'available',
        unit_callsign: 'Rescue-3',
        current_location_name: 'Marina Docks Facility',
        latitude: 37.8044,
        longitude: -122.4381,
        contact_phone: '+1-555-0145',
        updated_at: new Date().toISOString(),
      },
      {
        id: '2b3c4d5e-0006-4000-8000-000000000006',
        badge_number: 'RESP-106',
        name: 'Commander Rachel Hayes',
        type: 'incident_commander',
        status: 'available',
        unit_callsign: 'Command-1',
        current_location_name: 'Central Operations Center',
        latitude: 37.7749,
        longitude: -122.4194,
        contact_phone: '+1-555-0146',
        updated_at: new Date().toISOString(),
      },
      {
        id: '2b3c4d5e-0007-4000-8000-000000000007',
        badge_number: 'RESP-107',
        name: 'Tech Tyler Ramos',
        type: 'firefighter',
        status: 'dispatched',
        unit_callsign: 'Ladder-9',
        current_location_name: 'En Route to Market St',
        latitude: 37.7850,
        longitude: -122.4080,
        contact_phone: '+1-555-0147',
        assigned_incident_id: '1a2b3c4d-0002-4000-8000-000000000002',
        updated_at: new Date().toISOString(),
      },
      {
        id: '2b3c4d5e-0008-4000-8000-000000000008',
        badge_number: 'RESP-108',
        name: 'Paramedic Chloe Zhang',
        type: 'paramedic',
        status: 'on_scene',
        unit_callsign: 'Medic-12',
        current_location_name: 'At Market St Fire Scene',
        latitude: 37.7891,
        longitude: -122.4014,
        contact_phone: '+1-555-0148',
        assigned_incident_id: '1a2b3c4d-0002-4000-8000-000000000002',
        updated_at: new Date().toISOString(),
      },
    ],
    resources: [
      {
        id: '3c4d5e6f-0001-4000-8000-000000000001',
        resource_code: 'RES-VEH-01',
        name: 'Heavy Rescue Pumper Truck',
        type: 'vehicle',
        quantity_total: 4,
        quantity_available: 3,
        status: 'available',
        storage_location: 'Station 14 Main Bay',
        updated_at: new Date().toISOString(),
      },
      {
        id: '3c4d5e6f-0002-4000-8000-000000000002',
        resource_code: 'RES-VEH-02',
        name: 'Advanced Life Support Ambulance',
        type: 'vehicle',
        quantity_total: 8,
        quantity_available: 6,
        status: 'available',
        storage_location: 'Central EMS Depot',
        updated_at: new Date().toISOString(),
      },
      {
        id: '3c4d5e6f-0003-4000-8000-000000000003',
        resource_code: 'RES-HAZ-01',
        name: 'Level-A Hazmat Containment Trailer',
        type: 'protective_gear',
        quantity_total: 2,
        quantity_available: 2,
        status: 'available',
        storage_location: 'Industrial Hazardous Facility',
        updated_at: new Date().toISOString(),
      },
      {
        id: '3c4d5e6f-0004-4000-8000-000000000004',
        resource_code: 'RES-DRN-01',
        name: 'Thermal Imaging Aerial Recon Drone',
        type: 'drone',
        quantity_total: 5,
        quantity_available: 4,
        status: 'available',
        storage_location: 'Mobile Command Alpha',
        updated_at: new Date().toISOString(),
      },
      {
        id: '3c4d5e6f-0005-4000-8000-000000000005',
        resource_code: 'RES-COM-01',
        name: 'Tactical Satellite Mesh Comms Array',
        type: 'comms',
        quantity_total: 10,
        quantity_available: 8,
        status: 'available',
        storage_location: 'Emergency Ops Cache B',
        updated_at: new Date().toISOString(),
      },
      {
        id: '3c4d5e6f-0006-4000-8000-000000000006',
        resource_code: 'RES-MED-01',
        name: 'Mass Casualty Triage Field Kits',
        type: 'medical_kit',
        quantity_total: 25,
        quantity_available: 20,
        status: 'available',
        storage_location: 'Regional Medical Supply',
        updated_at: new Date().toISOString(),
      },
      {
        id: '3c4d5e6f-0007-4000-8000-000000000007',
        resource_code: 'RES-SHL-01',
        name: 'Inflatable Rapid-Deploy Decontamination Tent',
        type: 'shelter',
        quantity_total: 6,
        quantity_available: 5,
        status: 'available',
        storage_location: 'North Sector Warehouse',
        updated_at: new Date().toISOString(),
      },
    ],
    activityLogs: [
      {
        id: '4d5e6f7a-0001-4000-8000-000000000001',
        incident_id: '1a2b3c4d-0001-4000-8000-000000000001',
        activity_type: 'INCIDENT_CREATED',
        message: 'Initial 911 dispatch notification: Anhydrous ammonia spill detected.',
        actor_name: 'Highway Patrol Dispatch',
        actor_role: 'dispatch',
        is_ai_action: false,
        created_at: new Date(Date.now() - 45 * 60 * 1000).toISOString(),
      },
      {
        id: '4d5e6f7a-0002-4000-8000-000000000002',
        incident_id: '1a2b3c4d-0001-4000-8000-000000000001',
        activity_type: 'PRIORITY_EVALUATED',
        message: 'AI Agent evaluated incident through Graftcode MCP: elevated to CRITICAL severity (score 95).',
        actor_name: 'ResQFlow AI Coordinator',
        actor_role: 'ai_agent',
        is_ai_action: true,
        mcp_method_invoked: 'prioritizeIncident',
        created_at: new Date(Date.now() - 40 * 60 * 1000).toISOString(),
      },
      {
        id: '4d5e6f7a-0003-4000-8000-000000000003',
        incident_id: '1a2b3c4d-0002-4000-8000-000000000002',
        activity_type: 'RESPONDER_ASSIGNED',
        message: 'Assigned Ladder-9 (Tech Tyler Ramos) and Medic-12 (Paramedic Chloe Zhang) to High-Rise Fire.',
        actor_name: 'Incident Commander Hayes',
        actor_role: 'commander',
        is_ai_action: false,
        mcp_method_invoked: 'assignResponder',
        created_at: new Date(Date.now() - 65 * 60 * 1000).toISOString(),
      },
    ],
  };
}

export function loadStore(): DatabaseState {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (fs.existsSync(DATA_FILE)) {
      const data = fs.readFileSync(DATA_FILE, 'utf-8');
      return JSON.parse(data);
    }
  } catch (err) {
    console.warn('[ResQFlow DB] Could not read local persistent store, using initial seed:', err);
  }

  const initial = getInitialState();
  saveStore(initial);
  return initial;
}

export function saveStore(state: DatabaseState): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(DATA_FILE, JSON.stringify(state, null, 2), 'utf-8');
  } catch (err) {
    console.error('[ResQFlow DB] Failed to save local store:', err);
  }
}
