'use client';

import React, { useState } from 'react';
import {
  Search,
  Filter,
  ArrowUpDown,
  AlertTriangle,
  Flame,
  Activity,
  Biohazard,
  Truck,
  Users,
  ChevronRight,
  Plus,
} from 'lucide-react';
import type { Incident, IncidentSeverity, IncidentStatus, IncidentType } from '@/lib/types';

interface IncidentTableProps {
  incidents: Incident[];
  selectedIncident: Incident | null;
  onSelectIncident: (incident: Incident) => void;
  onCreateIncidentClick: () => void;
  onPrioritize: (incident: Incident, severity: IncidentSeverity) => void;
}

export default function IncidentTable({
  incidents,
  selectedIncident,
  onSelectIncident,
  onCreateIncidentClick,
  onPrioritize,
}: IncidentTableProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [severityFilter, setSeverityFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'priority_score' | 'reported_at'>('priority_score');

  const filtered = incidents
    .filter((inc) => {
      if (severityFilter !== 'all' && inc.severity !== severityFilter) return false;
      if (statusFilter !== 'all' && inc.status !== statusFilter) return false;
      if (typeFilter !== 'all' && inc.type !== typeFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          inc.title.toLowerCase().includes(q) ||
          inc.incident_number.toLowerCase().includes(q) ||
          inc.location_name.toLowerCase().includes(q) ||
          inc.description.toLowerCase().includes(q)
        );
      }
      return true;
    })
    .sort((a, b) => {
      if (sortBy === 'priority_score') {
        return b.priority_score - a.priority_score;
      }
      return new Date(b.reported_at).getTime() - new Date(a.reported_at).getTime();
    });

  const getSeverityBadge = (sev: IncidentSeverity) => {
    switch (sev) {
      case 'critical':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-red-950/80 text-red-400 border border-red-800/50">
            <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-ping" />
            CRITICAL
          </span>
        );
      case 'high':
        return (
          <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-orange-950/70 text-orange-400 border border-orange-800/40">
            HIGH
          </span>
        );
      case 'medium':
        return (
          <span className="px-2 py-0.5 rounded text-[10px] font-mono font-medium bg-yellow-950/70 text-yellow-400 border border-yellow-800/40">
            MEDIUM
          </span>
        );
      default:
        return (
          <span className="px-2 py-0.5 rounded text-[10px] font-mono font-medium bg-blue-950/70 text-blue-400 border border-blue-800/40">
            LOW
          </span>
        );
    }
  };

  const getStatusBadge = (status: IncidentStatus) => {
    switch (status) {
      case 'reported':
        return (
          <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-slate-800 text-slate-300 border border-slate-700">
            REPORTED
          </span>
        );
      case 'dispatched':
        return (
          <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-indigo-950/80 text-indigo-300 border border-indigo-700/50">
            DISPATCHED
          </span>
        );
      case 'in_progress':
        return (
          <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-cyan-950/80 text-cyan-300 border border-cyan-700/50">
            IN PROGRESS
          </span>
        );
      case 'resolved':
        return (
          <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-emerald-950/80 text-emerald-300 border border-emerald-700/50">
            RESOLVED
          </span>
        );
      case 'closed':
        return (
          <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-slate-900 text-slate-400 border border-slate-800">
            CLOSED
          </span>
        );
    }
  };

  return (
    <div className="rounded-xl bg-[#080e1e] border border-[#172545] p-4 shadow-xl flex flex-col">
      {/* Header & Search Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3.5 border-b border-[#14203b]">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-red-950/60 border border-red-800/40 text-red-400">
            <AlertTriangle className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold font-mono tracking-wide text-white uppercase">
              Incident Management Console
            </h3>
            <p className="text-xs text-slate-400 font-mono">
              Displaying {filtered.length} of {incidents.length} active emergency files
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={onCreateIncidentClick}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold shadow-md transition-all border border-blue-400/30"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New Incident</span>
          </button>
        </div>
      </div>

      {/* Multi-parameter Filter Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 my-3 text-xs">
        {/* Search Input */}
        <div className="relative sm:col-span-2">
          <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400" />
          <input
            type="text"
            placeholder="Search incident number, address, keywords..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-[#0c1427] border border-[#1d2d52] text-slate-200 placeholder-slate-500 text-xs focus:outline-none focus:border-blue-500"
          />
        </div>

        {/* Severity Filter */}
        <select
          value={severityFilter}
          onChange={(e) => setSeverityFilter(e.target.value)}
          className="px-2.5 py-1.5 rounded-lg bg-[#0c1427] border border-[#1d2d52] text-slate-300 text-xs focus:outline-none focus:border-blue-500 font-mono"
        >
          <option value="all">Severity: All</option>
          <option value="critical">Critical</option>
          <option value="high">High</option>
          <option value="medium">Medium</option>
          <option value="low">Low</option>
        </select>

        {/* Status Filter */}
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-2.5 py-1.5 rounded-lg bg-[#0c1427] border border-[#1d2d52] text-slate-300 text-xs focus:outline-none focus:border-blue-500 font-mono"
        >
          <option value="all">Status: All</option>
          <option value="reported">Reported</option>
          <option value="dispatched">Dispatched</option>
          <option value="in_progress">In Progress</option>
          <option value="resolved">Resolved</option>
          <option value="closed">Closed</option>
        </select>

        {/* Sort Selector */}
        <button
          onClick={() => setSortBy(sortBy === 'priority_score' ? 'reported_at' : 'priority_score')}
          className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-[#0c1427] border border-[#1d2d52] text-slate-300 text-xs hover:border-slate-500 font-mono transition-all"
        >
          <span>Sort: {sortBy === 'priority_score' ? 'Priority' : 'Recent'}</span>
          <ArrowUpDown className="w-3 h-3 text-slate-400" />
        </button>
      </div>

      {/* Incident List Table */}
      <div className="overflow-x-auto rounded-lg border border-[#14203b]">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="bg-[#0b1429] text-slate-400 font-mono uppercase text-[10px] tracking-wider border-b border-[#14203b]">
              <th className="py-2.5 px-3">Priority</th>
              <th className="py-2.5 px-3">Incident File</th>
              <th className="py-2.5 px-3">Classification</th>
              <th className="py-2.5 px-3">Status</th>
              <th className="py-2.5 px-3">Location & Coordinates</th>
              <th className="py-2.5 px-3">Assigned Units</th>
              <th className="py-2.5 px-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#121c33] text-slate-300">
            {filtered.map((inc) => {
              const isSelected = selectedIncident?.id === inc.id;
              return (
                <tr
                  key={inc.id}
                  onClick={() => onSelectIncident(inc)}
                  className={`cursor-pointer transition-colors ${
                    isSelected
                      ? 'bg-blue-950/40 text-white border-l-2 border-l-blue-400'
                      : 'hover:bg-[#0c152a]'
                  }`}
                >
                  {/* Priority Score */}
                  <td className="py-2.5 px-3 font-mono font-bold">
                    <span
                      className={`inline-block w-8 text-center py-0.5 rounded text-[11px] ${
                        inc.priority_score >= 85
                          ? 'bg-red-950 text-red-400 border border-red-800'
                          : inc.priority_score >= 70
                          ? 'bg-orange-950 text-orange-400 border border-orange-800'
                          : 'bg-slate-800 text-slate-300'
                      }`}
                    >
                      {inc.priority_score}
                    </span>
                  </td>

                  {/* Incident Number & Title */}
                  <td className="py-2.5 px-3">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="font-mono font-bold text-white">
                        {inc.incident_number}
                      </span>
                      {inc.is_simulated && (
                        <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-amber-950/80 text-amber-400 border border-amber-800/40">
                          SIMULATED
                        </span>
                      )}
                    </div>
                    <p className="text-slate-300 font-medium line-clamp-1 mt-0.5">
                      {inc.title}
                    </p>
                  </td>

                  {/* Classification & Severity */}
                  <td className="py-2.5 px-3 space-y-1">
                    <div>{getSeverityBadge(inc.severity)}</div>
                    <span className="text-[10px] font-mono text-slate-400 uppercase">
                      {inc.type}
                    </span>
                  </td>

                  {/* Status */}
                  <td className="py-2.5 px-3">{getStatusBadge(inc.status)}</td>

                  {/* Location */}
                  <td className="py-2.5 px-3">
                    <p className="text-slate-200 line-clamp-1">{inc.location_name}</p>
                    <p className="text-[10px] font-mono text-slate-500">
                      {inc.latitude.toFixed(4)}, {inc.longitude.toFixed(4)}
                    </p>
                  </td>

                  {/* Assigned Units */}
                  <td className="py-2.5 px-3">
                    {inc.assigned_responders && inc.assigned_responders.length > 0 ? (
                      <div className="flex items-center gap-1 flex-wrap">
                        {inc.assigned_responders.map((r) => (
                          <span
                            key={r.id}
                            className="px-1.5 py-0.5 rounded bg-indigo-950 text-indigo-300 border border-indigo-800 text-[10px] font-mono font-semibold"
                          >
                            {r.unit_callsign}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <span className="text-[10px] font-mono text-slate-500 italic">
                        Unassigned
                      </span>
                    )}
                  </td>

                  {/* Actions */}
                  <td className="py-2.5 px-3 text-right">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectIncident(inc);
                      }}
                      className="p-1 rounded bg-[#131f3b] hover:bg-blue-600 hover:text-white text-slate-300 transition-all"
                      title="Inspect Incident"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
