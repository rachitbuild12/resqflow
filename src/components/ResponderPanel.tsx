'use client';

import React, { useState } from 'react';
import {
  Users,
  Shield,
  Phone,
  MapPin,
  CheckCircle2,
  Clock,
  Radio,
  Search,
} from 'lucide-react';
import type { Responder, ResponderStatus } from '@/lib/types';

interface ResponderPanelProps {
  responders: Responder[];
  onRefresh: () => void;
}

export default function ResponderPanel({
  responders,
  onRefresh,
}: ResponderPanelProps) {
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [search, setSearch] = useState<string>('');

  const filtered = responders.filter((r) => {
    if (statusFilter !== 'all' && r.status !== statusFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        r.name.toLowerCase().includes(q) ||
        r.unit_callsign.toLowerCase().includes(q) ||
        r.type.toLowerCase().includes(q) ||
        r.badge_number.toLowerCase().includes(q) ||
        r.current_location_name.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const getStatusBadge = (status: ResponderStatus) => {
    switch (status) {
      case 'available':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono bg-emerald-950/80 text-emerald-400 border border-emerald-800/60 font-semibold">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            AVAILABLE
          </span>
        );
      case 'dispatched':
        return (
          <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-indigo-950/80 text-indigo-300 border border-indigo-700/60 font-semibold">
            DISPATCHED
          </span>
        );
      case 'on_scene':
        return (
          <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-cyan-950/80 text-cyan-300 border border-cyan-700/60 font-semibold">
            ON SCENE
          </span>
        );
      case 'off_duty':
        return (
          <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-slate-800 text-slate-400 border border-slate-700">
            OFF DUTY
          </span>
        );
    }
  };

  return (
    <div className="rounded-xl bg-[#080e1e] border border-[#172545] p-4 shadow-xl flex flex-col space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#14203b]">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-emerald-950/60 border border-emerald-800/40 text-emerald-400">
            <Users className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold font-mono tracking-wide text-white uppercase">
              Field Responder & Tactical Unit Directory
            </h3>
            <p className="text-xs text-slate-400 font-mono">
              {responders.filter((r) => r.status === 'available').length} of {responders.length} units ready for immediate dispatch
            </p>
          </div>
        </div>

        {/* Filter controls */}
        <div className="flex items-center gap-2 flex-wrap">
          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-slate-400" />
            <input
              type="text"
              placeholder="Search units..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-7 pr-3 py-1.5 rounded-lg bg-[#0c1427] border border-[#1d2d52] text-slate-200 text-xs focus:outline-none focus:border-blue-500"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-2.5 py-1.5 rounded-lg bg-[#0c1427] border border-[#1d2d52] text-slate-300 text-xs focus:outline-none font-mono"
          >
            <option value="all">All Statuses</option>
            <option value="available">Available</option>
            <option value="dispatched">Dispatched</option>
            <option value="on_scene">On Scene</option>
            <option value="off_duty">Off Duty</option>
          </select>
        </div>
      </div>

      {/* Grid of Responders */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
        {filtered.map((r) => (
          <div
            key={r.id}
            className="p-3.5 rounded-xl bg-[#0c1427] border border-[#1b2b4e] hover:border-blue-500/40 transition-all flex flex-col justify-between space-y-3"
          >
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="font-mono font-bold text-sm text-white">
                  {r.unit_callsign}
                </span>
                {getStatusBadge(r.status)}
              </div>

              <div>
                <p className="text-xs font-semibold text-slate-200">{r.name}</p>
                <p className="text-[10px] font-mono text-cyan-400 uppercase tracking-wider">
                  {r.type.replace('_', ' ')} • {r.badge_number}
                </p>
              </div>
            </div>

            <div className="pt-2 border-t border-[#14203b] space-y-1 text-[11px] font-mono text-slate-400">
              <div className="flex items-center gap-1.5">
                <MapPin className="w-3 h-3 text-slate-500" />
                <span className="truncate">{r.current_location_name}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Phone className="w-3 h-3 text-slate-500" />
                <span>{r.contact_phone}</span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
