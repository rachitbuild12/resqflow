'use client';

import React from 'react';
import {
  AlertOctagon,
  Users,
  Box,
  Activity,
  HeartPulse,
  TrendingUp,
} from 'lucide-react';
import type { IncidentSummary } from '@/lib/types';

interface OverviewCardsProps {
  summary: IncidentSummary | null;
  onFilterCritical?: () => void;
  onFilterActive?: () => void;
}

export default function OverviewCards({
  summary,
  onFilterCritical,
  onFilterActive,
}: OverviewCardsProps) {
  if (!summary) {
    return (
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 animate-pulse">
        {[1, 2, 3, 4].map((n) => (
          <div key={n} className="h-24 rounded-xl bg-[#0b1428] border border-[#17233e]" />
        ))}
      </div>
    );
  }

  const resourcePct =
    summary.totalResources > 0
      ? Math.round((summary.availableResources / summary.totalResources) * 100)
      : 0;

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
      {/* 1. Critical Emergency Alert Card */}
      <div
        onClick={onFilterCritical}
        className="cursor-pointer relative overflow-hidden p-4 rounded-xl bg-gradient-to-br from-red-950/40 via-[#0e162d] to-[#0c1427] border border-red-500/30 hover:border-red-500/60 transition-all shadow-lg group"
      >
        <div className="flex items-center justify-between">
          <span className="text-xs font-mono font-medium text-red-400 uppercase tracking-wider flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-red-500 animate-ping" />
            Critical Threat
          </span>
          <div className="p-2 rounded-lg bg-red-950/80 text-red-400 border border-red-800/40">
            <AlertOctagon className="w-4 h-4" />
          </div>
        </div>
        <div className="mt-2.5 flex items-baseline gap-2">
          <span className="text-3xl font-black font-mono text-red-400">
            {summary.criticalIncidents}
          </span>
          <span className="text-xs text-slate-400">active urgent events</span>
        </div>
        <div className="mt-2 flex items-center justify-between text-[11px] text-slate-400 border-t border-red-900/30 pt-2 font-mono">
          <span>Priority Triage Level</span>
          <span className="text-red-400 font-semibold">MAX PROTOCOL</span>
        </div>
      </div>

      {/* 2. Active Incidents Card */}
      <div
        onClick={onFilterActive}
        className="cursor-pointer relative overflow-hidden p-4 rounded-xl bg-[#0b1428] border border-[#1b2b4e] hover:border-cyan-500/50 transition-all shadow-lg"
      >
        <div className="flex items-center justify-between">
          <span className="text-xs font-mono font-medium text-cyan-400 uppercase tracking-wider">
            Active Incidents
          </span>
          <div className="p-2 rounded-lg bg-cyan-950/60 text-cyan-400 border border-cyan-800/40">
            <Activity className="w-4 h-4" />
          </div>
        </div>
        <div className="mt-2.5 flex items-baseline gap-2">
          <span className="text-3xl font-black font-mono text-white">
            {summary.activeIncidents}
          </span>
          <span className="text-xs text-slate-400">
            / {summary.totalIncidents} total logged
          </span>
        </div>
        <div className="mt-2 flex items-center justify-between text-[11px] text-slate-400 border-t border-[#192749] pt-2 font-mono">
          <span>Resolved Incidents</span>
          <span className="text-emerald-400 font-semibold">{summary.resolvedIncidents}</span>
        </div>
      </div>

      {/* 3. Field Responders Readiness */}
      <div className="relative overflow-hidden p-4 rounded-xl bg-[#0b1428] border border-[#1b2b4e] hover:border-emerald-500/50 transition-all shadow-lg">
        <div className="flex items-center justify-between">
          <span className="text-xs font-mono font-medium text-emerald-400 uppercase tracking-wider">
            Field Responders
          </span>
          <div className="p-2 rounded-lg bg-emerald-950/60 text-emerald-400 border border-emerald-800/40">
            <Users className="w-4 h-4" />
          </div>
        </div>
        <div className="mt-2.5 flex items-baseline gap-2">
          <span className="text-3xl font-black font-mono text-emerald-400">
            {summary.availableResponders}
          </span>
          <span className="text-xs text-slate-400">
            ready / {summary.totalResponders} total units
          </span>
        </div>
        <div className="mt-2 flex items-center justify-between text-[11px] text-slate-400 border-t border-[#192749] pt-2 font-mono">
          <span>Deployment Rate</span>
          <span className="text-slate-300 font-semibold">
            {summary.totalResponders > 0
              ? Math.round(
                  ((summary.totalResponders - summary.availableResponders) /
                    summary.totalResponders) *
                    100
                )
              : 0}
            % deployed
          </span>
        </div>
      </div>

      {/* 4. Strategic Logistics & Assets */}
      <div className="relative overflow-hidden p-4 rounded-xl bg-[#0b1428] border border-[#1b2b4e] hover:border-blue-500/50 transition-all shadow-lg">
        <div className="flex items-center justify-between">
          <span className="text-xs font-mono font-medium text-blue-400 uppercase tracking-wider">
            Logistics Reserve
          </span>
          <div className="p-2 rounded-lg bg-blue-950/60 text-blue-400 border border-blue-800/40">
            <Box className="w-4 h-4" />
          </div>
        </div>
        <div className="mt-2.5 flex items-baseline gap-2">
          <span className="text-3xl font-black font-mono text-blue-400">
            {resourcePct}%
          </span>
          <span className="text-xs text-slate-400">
            ({summary.availableResources} / {summary.totalResources} units)
          </span>
        </div>
        <div className="mt-2 flex items-center justify-between text-[11px] text-slate-400 border-t border-[#192749] pt-2 font-mono">
          <span>Asset Status</span>
          <span className="text-emerald-400 font-semibold">MISSION READY</span>
        </div>
      </div>
    </div>
  );
}
