-- ============================================================
-- ResQFlow: AI Emergency Response & Coordination System
-- Database Schema for Supabase / PostgreSQL
-- ============================================================

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Enum Types
DO $$ BEGIN
    CREATE TYPE incident_severity AS ENUM ('low', 'medium', 'high', 'critical');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE incident_status AS ENUM ('reported', 'dispatched', 'in_progress', 'resolved', 'closed');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE incident_type AS ENUM ('fire', 'medical', 'hazmat', 'rescue', 'weather', 'infrastructure', 'security', 'other');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE responder_status AS ENUM ('available', 'dispatched', 'on_scene', 'off_duty');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE responder_type AS ENUM ('firefighter', 'paramedic', 'police', 'hazmat', 'search_rescue', 'incident_commander');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE resource_type AS ENUM ('vehicle', 'medical_kit', 'heavy_machinery', 'comms', 'protective_gear', 'drone', 'shelter');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE resource_status AS ENUM ('available', 'in_use', 'maintenance', 'depleted');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- 1. Incidents Table
CREATE TABLE IF NOT EXISTS incidents (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    incident_number VARCHAR(32) UNIQUE NOT NULL,
    title VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    type incident_type NOT NULL DEFAULT 'other',
    severity incident_severity NOT NULL DEFAULT 'medium',
    status incident_status NOT NULL DEFAULT 'reported',
    location_name VARCHAR(255) NOT NULL,
    latitude DECIMAL(10, 7) NOT NULL,
    longitude DECIMAL(10, 7) NOT NULL,
    reported_by VARCHAR(100) NOT NULL DEFAULT 'Emergency Dispatch',
    reported_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    resolved_at TIMESTAMPTZ,
    casualties_count INT NOT NULL DEFAULT 0,
    evacuation_radius_meters INT DEFAULT 0,
    is_simulated BOOLEAN NOT NULL DEFAULT false,
    priority_score INT NOT NULL DEFAULT 50, -- 1-100 derived scale
    metadata JSONB DEFAULT '{}'::jsonb
);

-- 2. Responders Table
CREATE TABLE IF NOT EXISTS responders (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    badge_number VARCHAR(32) UNIQUE NOT NULL,
    name VARCHAR(150) NOT NULL,
    type responder_type NOT NULL,
    status responder_status NOT NULL DEFAULT 'available',
    unit_callsign VARCHAR(64) NOT NULL,
    current_location_name VARCHAR(255),
    latitude DECIMAL(10, 7),
    longitude DECIMAL(10, 7),
    contact_phone VARCHAR(32) NOT NULL,
    assigned_incident_id UUID REFERENCES incidents(id) ON DELETE SET NULL,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Resources Table
CREATE TABLE IF NOT EXISTS resources (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    resource_code VARCHAR(32) UNIQUE NOT NULL,
    name VARCHAR(150) NOT NULL,
    type resource_type NOT NULL,
    quantity_total INT NOT NULL DEFAULT 1,
    quantity_available INT NOT NULL DEFAULT 1,
    status resource_status NOT NULL DEFAULT 'available',
    storage_location VARCHAR(255) NOT NULL,
    assigned_incident_id UUID REFERENCES incidents(id) ON DELETE SET NULL,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Incident Activity Log / Timeline Table
CREATE TABLE IF NOT EXISTS incident_activity_log (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    incident_id UUID REFERENCES incidents(id) ON DELETE CASCADE,
    activity_type VARCHAR(64) NOT NULL,
    message TEXT NOT NULL,
    actor_name VARCHAR(100) NOT NULL DEFAULT 'System',
    actor_role VARCHAR(64) NOT NULL DEFAULT 'coordinator',
    is_ai_action BOOLEAN NOT NULL DEFAULT false,
    mcp_method_invoked VARCHAR(100),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes for high performance querying
CREATE INDEX IF NOT EXISTS idx_incidents_status ON incidents(status);
CREATE INDEX IF NOT EXISTS idx_incidents_severity ON incidents(severity);
CREATE INDEX IF NOT EXISTS idx_incidents_type ON incidents(type);
CREATE INDEX IF NOT EXISTS idx_incidents_reported_at ON incidents(reported_at DESC);
CREATE INDEX IF NOT EXISTS idx_responders_status ON responders(status);
CREATE INDEX IF NOT EXISTS idx_responders_type ON responders(type);
CREATE INDEX IF NOT EXISTS idx_resources_status ON resources(status);
CREATE INDEX IF NOT EXISTS idx_resources_type ON resources(type);
CREATE INDEX IF NOT EXISTS idx_activity_incident ON incident_activity_log(incident_id);
CREATE INDEX IF NOT EXISTS idx_activity_created_at ON incident_activity_log(created_at DESC);

-- Enable Row Level Security (RLS) with open read/write for hackathon demo
ALTER TABLE incidents ENABLE ROW LEVEL SECURITY;
ALTER TABLE responders ENABLE ROW LEVEL SECURITY;
ALTER TABLE resources ENABLE ROW LEVEL SECURITY;
ALTER TABLE incident_activity_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow public read access on incidents" ON incidents FOR SELECT USING (true);
CREATE POLICY "Allow public insert/update access on incidents" ON incidents FOR ALL USING (true);

CREATE POLICY "Allow public read access on responders" ON responders FOR SELECT USING (true);
CREATE POLICY "Allow public insert/update access on responders" ON responders FOR ALL USING (true);

CREATE POLICY "Allow public read access on resources" ON resources FOR SELECT USING (true);
CREATE POLICY "Allow public insert/update access on resources" ON resources FOR ALL USING (true);

CREATE POLICY "Allow public read access on incident_activity_log" ON incident_activity_log FOR SELECT USING (true);
CREATE POLICY "Allow public insert access on incident_activity_log" ON incident_activity_log FOR ALL USING (true);

-- Seed Data
INSERT INTO incidents (incident_number, title, description, type, severity, status, location_name, latitude, longitude, reported_by, casualties_count, evacuation_radius_meters, is_simulated, priority_score)
VALUES
('INC-2026-081', '[SIMULATED] Chemical Tanker Rupture on Hwy 101', 'Hazardous material spill involving anhydrous ammonia following a multi-vehicle collision. Vapor cloud dispersing northeast.', 'hazmat', 'critical', 'dispatched', 'Highway 101, Mile Marker 42', 37.774929, -122.419416, 'Highway Patrol (Unit 4B)', 3, 800, true, 95),
('INC-2026-082', '[SIMULATED] High-Rise Commercial Electrical Fire', 'Active fire on 14th floor of 28-story corporate plaza. Sprinkler failure reported on northwest corner. Occupants trapped.', 'fire', 'critical', 'in_progress', 'Metropolitan Center, 500 Market St', 37.789172, -122.401449, 'Building Automated Alarm', 12, 300, true, 92),
('INC-2026-083', '[SIMULATED] Urban Flash Flood & Stranded Commuters', 'Rapid water accumulation in underground transit corridor. 4 vehicles partially submerged with occupants on roofs.', 'weather', 'high', 'in_progress', 'Lower Transit District, 4th & Mission', 37.783451, -122.403211, 'Transit Authority', 8, 200, true, 78),
('INC-2026-084', '[SIMULATED] Structural Defect in Pedestrian Overpass', 'Large structural crack detected during routine inspection. Debris falling onto active railway below.', 'infrastructure', 'medium', 'reported', 'East Rail Junction, 7th St Overpass', 37.769821, -122.400192, 'Civil Engineering Inspector', 0, 100, true, 55),
('INC-2026-085', '[SIMULATED] Multi-Patient Respiratory Distress Incident', 'Suspected carbon monoxide leak in community senior living facility. 6 patients with severe symptoms.', 'medical', 'high', 'dispatched', 'Sunrise Gardens Facility, 1200 Pine St', 37.790512, -122.418290, 'Staff Nurse Rodriguez', 6, 50, true, 84)
ON CONFLICT (incident_number) DO NOTHING;

INSERT INTO responders (badge_number, name, type, status, unit_callsign, current_location_name, latitude, longitude, contact_phone)
VALUES
('RESP-101', 'Captain Elena Rostova', 'firefighter', 'available', 'Engine-14', 'Station 14 - Downtown', 37.7833, -122.4167, '+1-555-0141'),
('RESP-102', 'Dr. Marcus Vance', 'paramedic', 'available', 'Medic-7', 'General Hospital Trauma Bay', 37.7558, -122.4058, '+1-555-0142'),
('RESP-103', 'Officer Kenji Sato', 'police', 'available', 'Patrol-32', 'Civic Center Sector', 37.7793, -122.4192, '+1-555-0143'),
('RESP-104', 'Specialist Sarah Al-Mansoor', 'hazmat', 'available', 'Hazmat-1', 'Industrial Sector HQ', 37.7490, -122.3870, '+1-555-0144'),
('RESP-105', 'Lt. David O''Connor', 'search_rescue', 'available', 'Rescue-3', 'Marina Docks Facility', 37.8044, -122.4381, '+1-555-0145'),
('RESP-106', 'Commander Rachel Hayes', 'incident_commander', 'available', 'Command-1', 'Central Operations Center', 37.7749, -122.4194, '+1-555-0146'),
('RESP-107', 'Tech Tyler Ramos', 'firefighter', 'dispatched', 'Ladder-9', 'En Route to Market St', 37.7850, -122.4080, '+1-555-0147'),
('RESP-108', 'Paramedic Chloe Zhang', 'paramedic', 'on_scene', 'Medic-12', 'At Market St Fire Scene', 37.7891, -122.4014, '+1-555-0148')
ON CONFLICT (badge_number) DO NOTHING;

INSERT INTO resources (resource_code, name, type, quantity_total, quantity_available, status, storage_location)
VALUES
('RES-VEH-01', 'Heavy Rescue Pumper Truck', 'vehicle', 4, 3, 'available', 'Station 14 Main Bay'),
('RES-VEH-02', 'Advanced Life Support Ambulance', 'vehicle', 8, 6, 'available', 'Central EMS Depot'),
('RES-HAZ-01', 'Level-A Hazmat Containment Trailer', 'protective_gear', 2, 2, 'available', 'Industrial Hazardous Facility'),
('RES-DRN-01', 'Thermal Imaging Aerial Recon Drone', 'drone', 5, 4, 'available', 'Mobile Command Alpha'),
('RES-COM-01', 'Tactical Satellite Mesh Comms Array', 'comms', 10, 8, 'available', 'Emergency Ops Cache B'),
('RES-MED-01', 'Mass Casualty Triage Field Kits', 'medical_kit', 25, 20, 'available', 'Regional Medical Supply'),
('RES-SHL-01', 'Inflatable Rapid-Deploy Decontamination Tent', 'shelter', 6, 5, 'available', 'North Sector Warehouse')
ON CONFLICT (resource_code) DO NOTHING;
