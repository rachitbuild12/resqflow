'use client';

import React from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';
import {
  TrendingUp,
  BarChart3,
  PieChart as PieIcon,
  Download,
  ShieldAlert,
  Users,
  Box,
  FileSpreadsheet,
} from 'lucide-react';
import type { Incident, IncidentSummary, Responder, Resource } from '@/lib/types';

interface AnalyticsPanelProps {
  incidents: Incident[];
  summary: IncidentSummary | null;
  responders: Responder[];
  resources: Resource[];
}

export default function AnalyticsPanel({
  incidents,
  summary,
  responders,
  resources,
}: AnalyticsPanelProps) {
  // 1. Severity Distribution Data
  const severityData = [
    { name: 'Critical', value: summary?.severityBreakdown.critical || 0, color: '#ef4444' },
    { name: 'High', value: summary?.severityBreakdown.high || 0, color: '#f97316' },
    { name: 'Medium', value: summary?.severityBreakdown.medium || 0, color: '#eab308' },
    { name: 'Low', value: summary?.severityBreakdown.low || 0, color: '#3b82f6' },
  ].filter((d) => d.value > 0);

  // 2. Category Distribution Data
  const categoryData = Object.entries(summary?.typeBreakdown || {}).map(([key, count]) => ({
    category: key.toUpperCase(),
    count,
  }));

  // 3. Status Lifecycle Data
  const statusData = [
    { status: 'Reported', count: summary?.statusBreakdown.reported || 0, fill: '#64748b' },
    { status: 'Dispatched', count: summary?.statusBreakdown.dispatched || 0, fill: '#6366f1' },
    { status: 'In Progress', count: summary?.statusBreakdown.in_progress || 0, fill: '#06b6d4' },
    { status: 'Resolved', count: summary?.statusBreakdown.resolved || 0, fill: '#10b981' },
    { status: 'Closed', count: summary?.statusBreakdown.closed || 0, fill: '#334155' },
  ];

  // 4. Export CSV Handler
  const exportCSV = () => {
    const headers = [
      'Incident Number',
      'Title',
      'Severity',
      'Status',
      'Type',
      'Priority Score',
      'Location',
      'Casualties',
      'Evac Radius (m)',
      'Reported At',
      'Is Simulated',
    ];

    const rows = incidents.map((i) => [
      i.incident_number,
      `"${i.title.replace(/"/g, '""')}"`,
      i.severity,
      i.status,
      i.type,
      i.priority_score,
      `"${i.location_name.replace(/"/g, '""')}"`,
      i.casualties_count,
      i.evacuation_radius_meters,
      i.reported_at,
      i.is_simulated,
    ]);

    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `ResQFlow_Dispatch_Log_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Export JSON Handler
  const exportJSON = () => {
    const dataStr =
      'data:text/json;charset=utf-8,' +
      encodeURIComponent(JSON.stringify({ incidents, summary, exportedAt: new Date().toISOString() }, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `ResQFlow_EOC_Snapshot_${Date.now()}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  const totalCasualties = incidents.reduce((sum, i) => sum + (i.casualties_count || 0), 0);
  const avgPriorityScore =
    incidents.length > 0
      ? Math.round(incidents.reduce((sum, i) => sum + i.priority_score, 0) / incidents.length)
      : 0;

  return (
    <div className="space-y-6">
      {/* Top Controls & Metrics Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl bg-[#080e1e] border border-[#172545] shadow-xl">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-blue-950/70 border border-blue-800/40 text-blue-400">
            <BarChart3 className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold font-mono tracking-wider text-white uppercase">
              Incident Analytics & Operations Intelligence
            </h2>
            <p className="text-xs text-slate-400 font-mono">
              Real-time statistical synthesis across multi-agency emergency operations
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={exportCSV}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#111c36] hover:bg-[#18284d] border border-[#1d2d52] text-xs font-mono text-slate-200 hover:text-white transition-all shadow-md"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-400" />
            <span>Export CSV</span>
          </button>
          <button
            onClick={exportJSON}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#111c36] hover:bg-[#18284d] border border-[#1d2d52] text-xs font-mono text-slate-200 hover:text-white transition-all shadow-md"
          >
            <Download className="w-3.5 h-3.5 text-cyan-400" />
            <span>Export JSON</span>
          </button>
        </div>
      </div>

      {/* KPI Highlight Strip */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs font-mono">
        <div className="p-3.5 rounded-xl bg-[#0c1427] border border-[#1b2b4e]">
          <span className="text-slate-400 uppercase text-[10px] tracking-wider block">
            Avg Priority Index
          </span>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-2xl font-bold font-mono text-cyan-400">
              {avgPriorityScore} / 100
            </span>
          </div>
          <span className="text-[10px] text-slate-500 mt-1 block">Active incident composite</span>
        </div>

        <div className="p-3.5 rounded-xl bg-[#0c1427] border border-[#1b2b4e]">
          <span className="text-slate-400 uppercase text-[10px] tracking-wider block">
            Cumulative Casualties
          </span>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-2xl font-bold font-mono text-red-400">
              {totalCasualties}
            </span>
            <span className="text-[10px] text-slate-400">individuals affected</span>
          </div>
          <span className="text-[10px] text-slate-500 mt-1 block">Triage protocols engaged</span>
        </div>

        <div className="p-3.5 rounded-xl bg-[#0c1427] border border-[#1b2b4e]">
          <span className="text-slate-400 uppercase text-[10px] tracking-wider block">
            Apparatus Utilization
          </span>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-2xl font-bold font-mono text-indigo-400">
              {responders.length > 0
                ? Math.round(
                    ((responders.length - (summary?.availableResponders || 0)) / responders.length) * 100
                  )
                : 0}
              %
            </span>
          </div>
          <span className="text-[10px] text-slate-500 mt-1 block">Units actively dispatched</span>
        </div>

        <div className="p-3.5 rounded-xl bg-[#0c1427] border border-[#1b2b4e]">
          <span className="text-slate-400 uppercase text-[10px] tracking-wider block">
            Resolution Ratio
          </span>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-2xl font-bold font-mono text-emerald-400">
              {incidents.length > 0
                ? Math.round(((summary?.resolvedIncidents || 0) / incidents.length) * 100)
                : 0}
              %
            </span>
          </div>
          <span className="text-[10px] text-slate-500 mt-1 block">Containment efficacy</span>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Chart 1: Severity Distribution (Pie Chart) */}
        <div className="p-4 rounded-xl bg-[#080e1e] border border-[#172545] shadow-xl space-y-3">
          <div className="flex items-center gap-2 pb-2 border-b border-[#14203b]">
            <PieIcon className="w-4 h-4 text-cyan-400" />
            <h3 className="text-xs font-mono font-bold tracking-wider text-white uppercase">
              Incident Severity Triage Distribution
            </h3>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={severityData}
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={85}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {severityData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0c1427',
                    borderColor: '#1d2d52',
                    fontSize: '11px',
                    fontFamily: 'monospace',
                  }}
                />
                <Legend
                  wrapperStyle={{
                    fontSize: '11px',
                    fontFamily: 'monospace',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 2: Category Breakdown (Bar Chart) */}
        <div className="p-4 rounded-xl bg-[#080e1e] border border-[#172545] shadow-xl space-y-3">
          <div className="flex items-center gap-2 pb-2 border-b border-[#14203b]">
            <BarChart3 className="w-4 h-4 text-blue-400" />
            <h3 className="text-xs font-mono font-bold tracking-wider text-white uppercase">
              Incidents by Emergency Category
            </h3>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryData} margin={{ top: 10, right: 10, left: -20, bottom: 20 }}>
                <XAxis
                  dataKey="category"
                  stroke="#64748b"
                  fontSize={10}
                  tickLine={false}
                  angle={-25}
                  textAnchor="end"
                />
                <YAxis stroke="#64748b" fontSize={10} allowDecimals={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0c1427',
                    borderColor: '#1d2d52',
                    fontSize: '11px',
                    fontFamily: 'monospace',
                  }}
                />
                <Bar dataKey="count" fill="#3b82f6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 3: Incident Lifecycle Pipeline */}
        <div className="lg:col-span-2 p-4 rounded-xl bg-[#080e1e] border border-[#172545] shadow-xl space-y-3">
          <div className="flex items-center gap-2 pb-2 border-b border-[#14203b]">
            <TrendingUp className="w-4 h-4 text-emerald-400" />
            <h3 className="text-xs font-mono font-bold tracking-wider text-white uppercase">
              Operational Lifecycle Pipeline (Status Funnel)
            </h3>
          </div>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={statusData} layout="vertical" margin={{ top: 5, right: 20, left: 30, bottom: 5 }}>
                <XAxis type="number" stroke="#64748b" fontSize={10} allowDecimals={false} />
                <YAxis dataKey="status" type="category" stroke="#64748b" fontSize={11} width={80} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0c1427',
                    borderColor: '#1d2d52',
                    fontSize: '11px',
                    fontFamily: 'monospace',
                  }}
                />
                <Bar dataKey="count" radius={[0, 4, 4, 0]}>
                  {statusData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
