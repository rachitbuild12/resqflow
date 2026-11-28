# ResQFlow — AI Emergency Response & Coordination System

[![Track](https://img.shields.io/badge/Track-PS11%20AI%20Agents%20%26%20MCP-blue)](https://graftcode.com)
[![Next.js](https://img.shields.io/badge/Next.js-16%20App%20Router-black)](https://nextjs.org)
[![Graftcode](https://img.shields.io/badge/Graftcode-Gateway%20%26%20MCP-6366f1)](https://graftcode.com)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.0-blue)](https://www.typescriptlang.org/)
[![TailwindCSS](https://img.shields.io/badge/Tailwind-CSS-38bdf8)](https://tailwindcss.com/)

**ResQFlow** is an intelligent, mission-critical emergency coordination and dispatch platform designed for modern emergency operations centers (EOC). It coordinates simulated disaster incidents, field responder readiness, strategic logistics, priority reclassification, and tactical dispatch operations.

At the core of ResQFlow is the **Graftcode Gateway**, which inspects backend service methods and automatically exposes them as a native **Model Context Protocol (MCP)** endpoint over Streamable HTTP (`POST /mcp`). An autonomous conversational AI assistant interacts directly with this MCP endpoint to discover tools and execute live backend mutations.

---

## 🏛️ System Architecture

```
                                  ┌──────────────────────────────────────────────┐
                                  │      ResQFlow Emergency Operations Center    │
                                  │        (Next.js App Router + Tailwind)       │
                                  └──────────────────────┬───────────────────────┘
                                                         │
                                        HTTP & Real-Time State Sync
                                                         │
                                                         ▼
                     ┌────────────────────────────────────────────────────────────────────────┐
                     │                       ResQFlow MCP Integration Layer                   │
                     ├────────────────────────────────────┬───────────────────────────────────┤
                     │   Graftcode Gateway (:81/mcp)      │   Streamable HTTP MCP (:3000/api) │
                     │   • Automated Method Discovery     │   • JSON-RPC 2.0 Protocol         │
                     │   • Hypertube Protocol (Port 80)   │   • tools/list & tools/call       │
                     │   • Vision UI (:81/GV)             │   • Zero-downtime Fallback        │
                     └───────────────────┬────────────────┴───────────────────┬───────────────┘
                                         │                                    │
                         Auto-Discovered MCP Methods                          │
                                         │                                    │
                                         ▼                                    ▼
                     ┌────────────────────────────────────────────────────────────────────────┐
                     │            ResQFlow Backend Service Module (11 Public Methods)         │
                     ├────────────────────────────────────────────────────────────────────────┤
                     │  • createIncident()            • getAvailableResponders()              │
                     │  • getIncidents()              • registerResource()                    │
                     │  • getIncidentById()           • getResourceAvailability()             │
                     │  • prioritizeIncident()        • getIncidentSummary()                  │
                     │  • assignResponder()           • simulateEmergencyScenario()           │
                     │  • updateIncidentStatus()                                              │
                     └───────────────────────────────────┬────────────────────────────────────┘
                                                         │
                                              Database Operations
                                                         │
                                                         ▼
                     ┌────────────────────────────────────────────────────────────────────────┐
                     │                   Persistent Storage Layer                             │
                     ├────────────────────────────────────┬───────────────────────────────────┤
                     │   Supabase (PostgreSQL + RLS)      │   Persistent Local Storage Engine │
                     │   • schema.sql                     │   • data/resqflow-store.json      │
                     │   • Row Level Security             │   • Zero-config seed data         │
                     └────────────────────────────────────┴───────────────────────────────────┘
```

---

## 🚀 Core Features

1. **Live Emergency Dashboard:** Real-time tactical metrics covering active disasters, critical life-safety threats, casualty counts, and readiness rates.
2. **Geo-Spatial Tactical Radar:** High-resolution vector map plotting incidents by latitude and longitude with animated evacuation perimeters, live GPS crosshairs, and casualty callouts.
3. **Incident Lifecycle Management:** Create, filter, search, and manage emergency tickets across 8 disaster categories (Fire, Medical, Hazmat, Rescue, Weather, Infrastructure, Security, Other).
4. **Dynamic Severity Classification:** Real-time triage algorithm computing a 1–100 priority score based on severity, casualty volume, and hazard perimeter.
5. **Responder Directory & Dispatch:** Track apparatus status (Available, Dispatched, On Scene, Off Duty) with unit callsigns, specialties, and proximity calculations.
6. **Strategic Resource Cache:** Monitor specialized equipment, ALS ambulances, hazmat trailers, aerial recon drones, and mobile triage kits.
7. **Incident Activity Timeline:** Complete audit trail tracking operator actions, status transitions, and automated AI agent MCP invocations.
8. **Autonomous AI Emergency Copilot:** Natural language assistant that executes backend methods through MCP tool calling rather than just generating static prose.
9. **Emergency Drill Simulation Engine:** Safely generate multi-agency emergency drills (earthquake ruptures, chlorine leaks, wildland firestorms, subway derailments) with one click.
10. **Truthful MCP Inspector:** Real-time diagnostic panel verifying Graftcode Gateway connectivity, latency, configured project keys, and exposed tool schemas.

---

## 📦 The 11 Mandatory Backend Methods

All public methods enforce parameter validation, generate timestamped audit entries, and return structured payloads:

| # | Method | Description |
|---|--------|-------------|
| 1 | `createIncident()` | Logs new incident with coordinates, severity, casualties, and evac perimeter. |
| 2 | `getIncidents()` | Queries incidents with multi-parameter filtering, full-text search, and priority sorting. |
| 3 | `getIncidentById()` | Fetches full incident record, assigned units, resources, and activity logs. |
| 4 | `prioritizeIncident()` | Reclassifies severity (critical/high/medium/low) and recalculates priority score. |
| 5 | `assignResponder()` | Dispatches available responder apparatus to an active incident. |
| 6 | `updateIncidentStatus()` | Transitions incident lifecycle (`reported` → `dispatched` → `in_progress` → `resolved` → `closed`). |
| 7 | `getAvailableResponders()` | Queries responder directory by status, specialty, and proximity coordinates. |
| 8 | `registerResource()` | Registers new logistics assets into the disaster response inventory. |
| 9 | `getResourceAvailability()` | Checks stock levels and readiness across logistics depots. |
| 10 | `getIncidentSummary()` | Computes high-level operational statistics across all incidents and responders. |
| 11 | `simulateEmergencyScenario()`| Injects a simulated emergency scenario with automated responder dispatch recommendations. |

---

## ⚡ Graftcode Gateway Integration

ResQFlow uses the official **Graftcode Gateway (`gg`)** workflow:

### 1. Gateway Execution
The backend module is located in `graftcode-service/`:
```bash
cd graftcode-service
gg ./package.json --projectKey $GC_PROJECT_KEY
```

### 2. Auto-Generated MCP Endpoint
The Graftcode Gateway inspects `index.js` and exposes:
- **Streamable HTTP MCP Endpoint:** `http://localhost:81/mcp`
- **Hypertube WebSocket:** `ws://localhost/ws`
- **Graftcode Vision UI:** `http://localhost:81/GV`

### 3. Client Configuration (`mcp-config.json`)
Connect any external MCP-compliant AI client (such as Claude Desktop, Antigravity, or Cursor):
```json
{
  "mcpServers": {
    "graftcode-gateway": {
      "url": "http://localhost:81/mcp"
    }
  }
}
```

---

## 🛠️ Quickstart Guide

### 1. Clone & Install Dependencies
```bash
git clone https://github.com/your-org/resqflow.git
cd resqflow
npm install
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env.local`:
```bash
cp .env.example .env.local
```
The project key is pre-configured in `.env.local`:
```env
GC_PROJECT_KEY=rachitjain:eyJhbGciOiJSUzI1NiIs...
NEXT_PUBLIC_GC_MCP_ENDPOINT=http://localhost:81/mcp
```

### 3. Run Standalone Port 81 Gateway (Optional)
To run the local Port 81 Gateway & Vision server:
```bash
npm run mcp:gateway
```
- **Streamable HTTP MCP:** `http://localhost:81/mcp`
- **Graftcode Vision UI:** `http://localhost:81/GV`

### 4. Run Development Server
```bash
npm run dev
```
Open **[http://localhost:3000](http://localhost:3000)** in your browser.

---

## 🧪 Verification & Testing

To run the automated end-to-end verification test suite:
```bash
npm test
```
See **[TESTING.md](TESTING.md)** for detailed test logs, test cases, and verification results.
