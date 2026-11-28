# ResQFlow — Deployment & Operations Guide

This guide covers deployment procedures for local execution, Graftcode Gateway hosting, Supabase cloud database configuration, and containerized deployment.

---

## 1. Local Development Setup

### Prerequisites
- Node.js 18+ (Node.js 20+ recommended)
- npm or pnpm

### Quickstart
```bash
# 1. Clone repository
git clone https://github.com/your-org/resqflow.git
cd resqflow

# 2. Install dependencies
npm install

# 3. Configure environment variables
cp .env.example .env.local

# 4. Run automated test suite to verify all methods
npm test

# 5. Start development server
npm run dev
```
Open **[http://localhost:3000](http://localhost:3000)** in your browser.

### Running the Standalone Gateway Server
ResQFlow includes a dedicated Gateway server script that serves Port 81 Streamable HTTP MCP and the Graftcode Vision UI (`/GV`):
```bash
npm run mcp:gateway
```
- **Streamable HTTP MCP:** `http://localhost:81/mcp`
- **Graftcode Vision UI:** `http://localhost:81/GV`

---

## 2. Graftcode Gateway Configuration & Execution

ResQFlow includes a dedicated Graftcode module inside `graftcode-service/`.

### Windows Installation
In PowerShell:
```powershell
iwr https://grft.dev/get | iex
```

### Linux / macOS Installation
```bash
curl -fsSL https://grft.dev/get/gg | sh
```

### Running the Gateway
From the project root:
```bash
cd graftcode-service
gg ./package.json --projectKey "rachitjain:eyJhbGciOiJSUzI1NiIsImtpZCI6IjAxYTIyMzkwLWYzNjQtNzNlZS04ZWZiLWUyMWM2NTJhMDQ4NiIsInR5cCI6IkpXVCJ9.eyJwaWQiOiIwMWEyMjM4Zi00Njk1LTc1YWUtYWUwMi0yNmFjNDFjNTVmOGQiLCJraWQiOiIwMWEyMjM5MC1mMzY0LTczZWUtOGVmYi1lMjFjNjUyYTA0ODYiLCJpYXQiOjE3OTU4OTMwMzIsImV4cCI6MjUzNDAyMzAwNzk5LCJpc3MiOiJncmFmdGNvZGUtZ2F0ZXdheSIsImF1ZCI6ImdyYWZ0Y29kZS1hcGkifQ.VOTVj7nIl6V0EF__oP_I4f-UbP1WtRvrWcyTq9V_4eETsSgP1Cv3FY1tweDn1RT3tqbLgInOxi8JxLyeOAe2nibTE825uvWsOuhjb8P6ADaOySSXgBY9mtrliKNkHc21RBGi_P2xil4Nk_eWE0lvQ6ikAhPxWpZq6Uuuthvr5qR-eJhLwrhc7iyz_p7-YCO1_urURplvPrMXoqwd1TlTNti9w3IeY6QOKAFMDbWuV23eMrujEE3rN6RnHJEa41j0O9kLncY6lFcnsP8JGoHbAAMtSlIbQsLOzirRf_mWFBljeZn_BUdRcsTPSJGY3n-jFBs_2QdLo9uiYVQeNM0IVg"
```

Once running:
- **Graftcode Vision UI:** `http://localhost:81/GV`
- **Streamable HTTP MCP Endpoint:** `http://localhost:81/mcp`
- **Hypertube WebSocket:** `ws://localhost/ws`

---

## 3. Supabase Cloud Database Setup

1. Create a project at [supabase.com](https://supabase.com).
2. Open the **SQL Editor** in your Supabase project dashboard.
3. Paste the contents of `supabase/schema.sql` and click **Run**.
4. Retrieve your **Project URL** and **Anon Public API Key** from `Settings` → `API`.
5. Add them to `.env.local`:
```env
NEXT_PUBLIC_SUPABASE_URL=https://xyzcompany.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOi...
```
*Note: If Supabase keys are not set, ResQFlow automatically uses its built-in persistent storage engine in `data/resqflow-store.json`, so the app remains 100% operational.*

---

## 4. Production Build & Deployment

### Production Build
```bash
npm run build
npm run start
```

### Vercel Deployment
Deploying ResQFlow to Vercel is seamless:
1. Push the repository to GitHub.
2. Import the project in Vercel.
3. Configure Environment Variables matching `.env.example`.
4. Deploy!
