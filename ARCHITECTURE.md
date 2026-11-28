# ResQFlow — System Architecture & Design Documentation

## 1. Architectural Vision
**ResQFlow** is architected as an intelligent, high-availability emergency operations control system that unites autonomous AI reasoning with deterministic backend execution through the **Model Context Protocol (MCP)** powered by **Graftcode Gateway**.

Rather than permitting AI agents to hallucinate emergency data or manipulate databases through unvalidated direct queries, ResQFlow routes all AI actions through formal, schema-validated MCP tool calls that inspect real-time state, calculate priority indices, and log auditable entries.

---

## 2. Core Architectural Layers

### Layer 1: Client & Operations Control Center (Frontend)
- **Framework:** Next.js (App Router, Turbopack)
- **Styling:** Tailwind CSS with emergency dark navy control room theme (`#050914`)
- **Key Modules:**
  - `IncidentMap`: High-resolution vector tactical radar plotting GPS coordinates with dynamic evacuation perimeters.
  - `IncidentTable`: Multi-parameter faceted filtering (severity, status, category) and search.
  - `IncidentDetailModal`: Complete timeline inspection, severity escalation, and responder unit dispatching.
  - `AIAssistantPanel`: Conversational agent interface displaying real-time MCP method execution cards with JSON payloads.
  - `MCPStatusPanel`: Truthful Graftcode Gateway diagnostic dashboard verifying endpoint connectivity and auto-discovered tools.

### Layer 2: Model Context Protocol (MCP) Integration Layer
- **Graftcode Gateway (`gg`):**
  - Runs against the backend service module (`graftcode-service/package.json`) using the provided project key.
  - Inspects exported functions and dynamically generates JSON Schema tool specifications.
  - Exposes Streamable HTTP endpoint (`POST /mcp`) on HTTP port 81 and binary Hypertube protocol over WebSocket port 80.
  - Provides visual developer inspection at `http://localhost:81/GV` (Graftcode Vision).
- **Streamable HTTP MCP Bridge (`/api/mcp`):**
  - Implements JSON-RPC 2.0 protocol specifications for `tools/list`, `tools/call`, and `initialize`.
  - Enables direct connectivity for any standard MCP client (Claude Desktop, Antigravity, Cursor) via `mcp-config.json`.
  - Truthful fallback routing: Automatically invokes validated backend methods and truthfully reports integration verification status.

### Layer 3: Backend Business Logic Module
- **File:** `src/lib/backend/resqflow-service.ts` & `graftcode-service/index.js`
- **11 Public Methods:**
  1. `createIncident()`
  2. `getIncidents()`
  3. `getIncidentById()`
  4. `prioritizeIncident()`
  5. `assignResponder()`
  6. `updateIncidentStatus()`
  7. `getAvailableResponders()`
  8. `registerResource()`
  9. `getResourceAvailability()`
  10. `getIncidentSummary()`
  11. `simulateEmergencyScenario()`
- **Triage Priority Algorithm:** Computes a composite priority score (1–100) taking into account baseline severity, casualty volume, hazard type, and required safety perimeter.

### Layer 4: Persistent Data Storage
- **Primary:** Supabase PostgreSQL with full relational schema (`supabase/schema.sql`), enum types, foreign key constraints, and Row Level Security (RLS) policies.
- **Fail-safe Persistent Engine:** Persistent local storage engine (`data/resqflow-store.json`) ensuring immediate functionality and data persistence across tests, restarts, and hackathon judging sessions without external network dependencies.

---

## 3. Data Flow Diagram

```
[ User / Operator / AI Agent ]
               │
               ▼
   [ Streamable HTTP Request ]
               │
               ├──> [ /api/chat ] ──> Parses Intent / Gemini Tool Calling
               │                           │
               │                           ▼
               │                [ invokeMCPTool(name, args) ]
               │                           │
               │            ┌──────────────┴──────────────┐
               │            ▼                             ▼
               │   [ Graftcode Gateway ]         [ Next.js MCP Route ]
               │   (http://localhost:81/mcp)      (http://localhost:3000/api/mcp)
               │            │                             │
               │            └──────────────┬──────────────┘
               │                           ▼
               │                [ JSON-RPC 2.0 Dispatch ]
               │                           │
               ▼                           ▼
[ ResQFlow Backend Module ] ──> Validate Parameters & Calculate Priority Score
               │
               ▼
[ Persistent Database Store ] ──> Write Record & Generate Activity Timeline Audit Log
               │
               ▼
[ Response Payload ] ──> Surface to UI & Live Operations Dashboard
```

---

## 4. Security & Safety Design
1. **Simulation Tagging:** All drill incidents are explicitly marked with `is_simulated: true` and prefixed with `[SIMULATED]` in titles to prevent confusion with real-world events.
2. **Audit Timeline:** Every mutation (priority change, responder assignment, status update) generates a permanent `incident_activity_log` entry recording the actor name, timestamp, and MCP method invoked.
3. **Truthful Status Reporting:** ResQFlow adheres strictly to truthful reporting guidelines: The Graftcode Gateway status badge only displays "Verified" when the HTTP port 81 endpoint returns valid JSON-RPC tool lists, avoiding simulated or mocked connection indicators.
