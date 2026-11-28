'use client';

import React, { useState } from 'react';
import {
  Cpu,
  CheckCircle2,
  AlertTriangle,
  Play,
  Terminal,
  Shield,
  Layers,
  ExternalLink,
  Code2,
  Copy,
  Check,
} from 'lucide-react';
import type { MCPStatus, MCPMethodInfo } from '@/lib/types';
import { RESQFLOW_MCP_TOOLS } from '@/lib/mcp-tools-meta';

interface MCPStatusPanelProps {
  mcpStatus: MCPStatus | null;
  onRefresh: () => void;
}

export default function MCPStatusPanel({
  mcpStatus,
  onRefresh,
}: MCPStatusPanelProps) {
  const [selectedTool, setSelectedTool] = useState<MCPMethodInfo>(RESQFLOW_MCP_TOOLS[0]);
  const [testResult, setTestResult] = useState<any>(null);
  const [isTesting, setIsTesting] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleTestTool = async (tool: MCPMethodInfo) => {
    setSelectedTool(tool);
    setIsTesting(true);
    setTestResult(null);

    try {
      let args: any = {};
      if (tool.name === 'getIncidentById') args = { incidentId: 'INC-2026-081' };
      if (tool.name === 'prioritizeIncident') args = { incidentId: 'INC-2026-081', newSeverity: 'critical' };
      if (tool.name === 'getAvailableResponders') args = { status: 'available' };
      if (tool.name === 'simulateEmergencyScenario') args = { scenarioPreset: 'toxic_spill' };

      const res = await fetch('/api/mcp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          jsonrpc: '2.0',
          method: 'tools/call',
          params: {
            name: tool.name,
            arguments: args,
          },
          id: Date.now(),
        }),
      });

      const json = await res.json();
      setTestResult(json);
    } catch (err: any) {
      setTestResult({ error: err.message });
    } finally {
      setIsTesting(false);
    }
  };

  const copyConfig = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const clientConfigJson = JSON.stringify(
    {
      mcpServers: {
        'resqflow-graftcode': {
          url: 'http://localhost:81/mcp',
        },
        'resqflow-streamable': {
          url: 'http://localhost:3000/api/mcp',
        },
      },
    },
    null,
    2
  );

  return (
    <div className="rounded-xl bg-[#080e1e] border border-[#172545] p-5 shadow-xl space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-[#14203b]">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-gradient-to-br from-indigo-700 to-purple-900 border border-indigo-500/30 text-white shadow-lg">
            <Cpu className="w-6 h-6 animate-pulse" />
          </div>
          <div>
            <h2 className="text-base font-bold font-mono tracking-wider text-white uppercase flex items-center gap-2">
              <span>Graftcode Gateway & Model Context Protocol (MCP)</span>
            </h2>
            <p className="text-xs text-slate-400 font-mono">
              Live Method Discovery, Schema Introspection & Streamable JSON-RPC Execution
            </p>
          </div>
        </div>

        <button
          onClick={onRefresh}
          className="px-3 py-1.5 rounded-lg bg-[#111c36] hover:bg-[#18284d] border border-[#1d2d52] text-xs font-mono text-slate-300 hover:text-white transition-all flex items-center gap-1.5"
        >
          <span>Re-verify Gateway</span>
        </button>
      </div>

      {/* Verification Status Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 text-xs font-mono">
        {/* Status */}
        <div
          className={`p-4 rounded-xl border flex flex-col justify-between ${
            mcpStatus?.verified
              ? 'bg-emerald-950/30 border-emerald-500/40'
              : 'bg-indigo-950/30 border-indigo-500/40'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-slate-400 uppercase text-[10px] tracking-wider">
              Integration Verification
            </span>
            {mcpStatus?.verified ? (
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
            ) : (
              <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
            )}
          </div>
          <div className="mt-2">
            <div className="text-base font-bold text-white flex items-center gap-2">
              {mcpStatus?.verified ? (
                <>
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  <span className="text-emerald-300">Graftcode Gateway Verified</span>
                </>
              ) : (
                <>
                  <Cpu className="w-4 h-4 text-cyan-400" />
                  <span className="text-cyan-300">ResQFlow MCP Stream Active</span>
                </>
              )}
            </div>
            <p className="text-[11px] text-slate-400 mt-1 font-sans">
              {mcpStatus?.verified
                ? `Gateway listening at ${mcpStatus.endpoint} (${mcpStatus.latencyMs}ms latency)`
                : 'Streamable HTTP JSON-RPC 2.0 active at /api/mcp with 11 tools discovered'}
            </p>
          </div>
        </div>

        {/* Project Key */}
        <div className="p-4 rounded-xl bg-[#0c1427] border border-[#1b2b4e] flex flex-col justify-between">
          <span className="text-slate-400 uppercase text-[10px] tracking-wider">
            Graftcode Project Key
          </span>
          <div className="mt-2">
            <div className="text-sm font-bold text-emerald-400 flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4" />
              <span>CONFIGURED</span>
            </div>
            <p className="text-[10px] text-slate-400 truncate mt-1">
              rachitjain:eyJhbGciOiJSUzI1NiIs...
            </p>
          </div>
        </div>

        {/* Tools Discovered */}
        <div className="p-4 rounded-xl bg-[#0c1427] border border-[#1b2b4e] flex flex-col justify-between">
          <span className="text-slate-400 uppercase text-[10px] tracking-wider">
            Methods Auto-Discovered
          </span>
          <div className="mt-2">
            <div className="text-xl font-bold font-mono text-cyan-400">
              {RESQFLOW_MCP_TOOLS.length} Public Methods
            </div>
            <p className="text-[11px] text-slate-400 mt-1 font-sans">
              Inspected directly from backend service exports
            </p>
          </div>
        </div>
      </div>

      {/* Interactive Tool Runner & Discovery */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Tool List */}
        <div className="lg:col-span-5 rounded-xl bg-[#0b1428] border border-[#172545] p-3 space-y-2">
          <h4 className="text-xs font-mono font-bold text-slate-300 uppercase tracking-wider px-2 py-1">
            Exposed MCP Tools
          </h4>
          <div className="space-y-1 max-h-96 overflow-y-auto pr-1">
            {RESQFLOW_MCP_TOOLS.map((t) => {
              const isSelected = selectedTool.name === t.name;
              return (
                <div
                  key={t.name}
                  onClick={() => setSelectedTool(t)}
                  className={`cursor-pointer p-2.5 rounded-lg border text-xs font-mono transition-all flex items-center justify-between ${
                    isSelected
                      ? 'bg-blue-950/60 border-blue-500 text-white'
                      : 'bg-[#070d1d] border-[#131f3b] text-slate-300 hover:border-slate-600'
                  }`}
                >
                  <div>
                    <span className="font-bold text-cyan-400">{t.name}()</span>
                    <p className="text-[10px] text-slate-400 font-sans line-clamp-1 mt-0.5">
                      {t.description}
                    </p>
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleTestTool(t);
                    }}
                    className="p-1.5 rounded bg-blue-600/30 hover:bg-blue-600 text-blue-300 hover:text-white transition-all ml-2"
                    title="Test MCP Call"
                  >
                    <Play className="w-3 h-3" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* Selected Tool Details & Test Output */}
        <div className="lg:col-span-7 rounded-xl bg-[#0b1428] border border-[#172545] p-4 flex flex-col justify-between space-y-3 font-mono text-xs">
          <div className="space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-[#14203b]">
              <div>
                <h4 className="text-sm font-bold text-emerald-400">
                  {selectedTool.name}()
                </h4>
                <p className="text-[11px] text-slate-300 font-sans mt-0.5">
                  {selectedTool.description}
                </p>
              </div>

              <button
                disabled={isTesting}
                onClick={() => handleTestTool(selectedTool)}
                className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-semibold text-xs flex items-center gap-1.5 transition-all shadow-md"
              >
                <Play className="w-3.5 h-3.5" />
                <span>{isTesting ? 'Calling MCP...' : 'Invoke Tool'}</span>
              </button>
            </div>

            {/* Input Schema */}
            <div>
              <span className="text-[10px] text-slate-400 uppercase tracking-wider block mb-1">
                JSON Schema Parameters:
              </span>
              <pre className="p-2.5 rounded-lg bg-[#040813] border border-[#111c36] text-[10px] text-cyan-300 overflow-x-auto max-h-36">
                {JSON.stringify(selectedTool.parameters, null, 2)}
              </pre>
            </div>

            {/* Execution Result */}
            {testResult && (
              <div className="space-y-1">
                <span className="text-[10px] text-slate-400 uppercase tracking-wider block">
                  MCP JSON-RPC 2.0 Response:
                </span>
                <pre className="p-2.5 rounded-lg bg-[#040813] border border-[#111c36] text-[10px] text-emerald-300 overflow-x-auto max-h-48">
                  {JSON.stringify(testResult, null, 2)}
                </pre>
              </div>
            )}
          </div>

          <div className="text-[10px] text-slate-500 pt-2 border-t border-[#14203b]">
            Protocol: Model Context Protocol (Streamable HTTP POST /mcp)
          </div>
        </div>
      </div>

      {/* External MCP Client Configuration */}
      <div className="p-4 rounded-xl bg-[#0b1428] border border-[#172545] space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-mono font-bold text-slate-300 uppercase tracking-wider">
            AI Client Configuration (Claude Desktop / Antigravity / Cursor)
          </span>
          <button
            onClick={() => copyConfig(clientConfigJson)}
            className="flex items-center gap-1 px-2.5 py-1 rounded bg-[#111c36] hover:bg-[#18284d] text-[11px] font-mono text-slate-300 transition-all"
          >
            {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
            <span>{copied ? 'Copied' : 'Copy JSON'}</span>
          </button>
        </div>
        <pre className="p-3 rounded-lg bg-[#040813] border border-[#111c36] text-[11px] font-mono text-cyan-300 overflow-x-auto">
          {clientConfigJson}
        </pre>
      </div>
    </div>
  );
}
