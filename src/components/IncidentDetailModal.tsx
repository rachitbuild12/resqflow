'use client';

import React, { useState, useEffect } from 'react';
import {
  X,
  AlertTriangle,
  Clock,
  MapPin,
  Users,
  Shield,
  Activity,
  CheckCircle2,
  Cpu,
  Flame,
  ArrowRight,
  Navigation,
  Box,
} from 'lucide-react';
import type {
  Incident,
  IncidentSeverity,
  IncidentStatus,
  Responder,
  Resource,
  IncidentActivityLog,
} from '@/lib/types';

interface IncidentDetailModalProps {
  incident: Incident | null;
  onClose: () => void;
  onUpdateStatus: (incidentId: string, newStatus: IncidentStatus) => Promise<void>;
  onPrioritize: (incidentId: string, newSeverity: IncidentSeverity) => Promise<void>;
  onAssignResponder: (incidentId: string, responderId: string) => Promise<void>;
  availableResponders: Responder[];
  resources?: Resource[];
}

export default function IncidentDetailModal({
  incident,
  onClose,
  onUpdateStatus,
  onPrioritize,
  onAssignResponder,
  availableResponders,
  resources = [],
}: IncidentDetailModalProps) {
  const [selectedResponderId, setSelectedResponderId] = useState<string>('');
  const [selectedResourceId, setSelectedResourceId] = useState<string>('');
  const [isUpdating, setIsUpdating] = useState<boolean>(false);
  const [timeline, setTimeline] = useState<IncidentActivityLog[]>([]);

  useEffect(() => {
    if (!incident) return;
    fetch(`/api/incidents/${incident.id}`)
      .then((res) => res.json())
      .then((data) => {
        if (data.success && data.data?.timeline) {
          setTimeline(data.data.timeline);
        }
      })
      .catch(() => {});
  }, [incident]);

  if (!incident) return null;

  const calculateETA = (rLat?: number | null, rLon?: number | null) => {
    if (!rLat || !rLon) return null;
    const distKm = Math.hypot(incident.latitude - rLat, incident.longitude - rLon) * 111;
    const distMiles = (distKm * 0.621371).toFixed(1);
    const etaMins = Math.max(3, Math.round((Number(distMiles) / 28) * 60));
    return { distMiles, etaMins };
  };

  const handleStatusChange = async (status: IncidentStatus) => {
    setIsUpdating(true);
    await onUpdateStatus(incident.id, status);
    setIsUpdating(false);
  };

  const handleSeverityChange = async (severity: IncidentSeverity) => {
    setIsUpdating(true);
    await onPrioritize(incident.id, severity);
    setIsUpdating(false);
  };

  const handleAssign = async () => {
    if (!selectedResponderId) return;
    setIsUpdating(true);
    await onAssignResponder(incident.id, selectedResponderId);
    setSelectedResponderId('');
    setIsUpdating(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm overflow-y-auto">
      <div className="relative w-full max-w-3xl rounded-xl bg-[#091022] border border-[#1d2d52] shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-[#172545] bg-[#070c1b]">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-red-950/70 border border-red-800/40 text-red-400">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-mono font-bold text-white tracking-wider">
                  {incident.incident_number}
                </span>
                {incident.is_simulated && (
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-950/80 text-amber-300 border border-amber-800/50">
                    SIMULATION DRILL
                  </span>
                )}
                <span className="text-xs font-mono font-bold text-cyan-400">
                  Priority Score: {incident.priority_score}/100
                </span>
              </div>
              <h2 className="text-base font-bold text-slate-100">{incident.title}</h2>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg bg-[#111c36] hover:bg-[#18284d] text-slate-400 hover:text-white transition-all"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-5 overflow-y-auto space-y-5 text-xs text-slate-300">
          {/* Incident Description & Intel */}
          <div className="p-3.5 rounded-lg bg-[#0b1428] border border-[#162547] space-y-2">
            <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
              Situational Intelligence
            </span>
            <p className="text-slate-200 text-sm leading-relaxed">{incident.description}</p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-[#14203b] font-mono text-[11px]">
              <div>
                <span className="text-slate-500 block">Reported By:</span>
                <span className="text-slate-200 font-semibold">{incident.reported_by}</span>
              </div>
              <div>
                <span className="text-slate-500 block">Location:</span>
                <span className="text-slate-200 font-semibold">{incident.location_name}</span>
              </div>
              <div>
                <span className="text-slate-500 block">Casualties:</span>
                <span className="text-red-400 font-bold">{incident.casualties_count} reported</span>
              </div>
              <div>
                <span className="text-slate-500 block">Evac Perimeter:</span>
                <span className="text-amber-400 font-bold">{incident.evacuation_radius_meters}m</span>
              </div>
            </div>
          </div>

          {/* Quick Actions Bar */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Status Transition */}
            <div className="p-3.5 rounded-lg bg-[#0b1428] border border-[#162547] space-y-2">
              <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 block">
                Update Status (Current: {incident.status.toUpperCase()})
              </span>
              <div className="flex items-center gap-1.5 flex-wrap">
                {(['reported', 'dispatched', 'in_progress', 'resolved', 'closed'] as IncidentStatus[]).map(
                  (st) => (
                    <button
                      key={st}
                      disabled={isUpdating || incident.status === st}
                      onClick={() => handleStatusChange(st)}
                      className={`px-2.5 py-1 rounded text-[11px] font-mono uppercase transition-all ${
                        incident.status === st
                          ? 'bg-blue-600 text-white font-bold'
                          : 'bg-[#121f3d] hover:bg-[#1a2d59] text-slate-300'
                      }`}
                    >
                      {st}
                    </button>
                  )
                )}
              </div>
            </div>

            {/* Severity Reclassification */}
            <div className="p-3.5 rounded-lg bg-[#0b1428] border border-[#162547] space-y-2">
              <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 block">
                Reclassify Severity (Current: {incident.severity.toUpperCase()})
              </span>
              <div className="flex items-center gap-1.5 flex-wrap">
                {(['critical', 'high', 'medium', 'low'] as IncidentSeverity[]).map((sev) => (
                  <button
                    key={sev}
                    disabled={isUpdating || incident.severity === sev}
                    onClick={() => handleSeverityChange(sev)}
                    className={`px-2.5 py-1 rounded text-[11px] font-mono uppercase transition-all ${
                      incident.severity === sev
                        ? 'bg-red-600 text-white font-bold'
                        : 'bg-[#121f3d] hover:bg-[#1a2d59] text-slate-300'
                    }`}
                  >
                    {sev}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Responder Dispatch Assigner with ETA */}
          <div className="p-3.5 rounded-lg bg-[#0b1428] border border-[#162547] space-y-3">
            <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 block">
              Dispatch Personnel & Tactical Units (with Proximity ETA)
            </span>

            {/* Currently Assigned */}
            {incident.assigned_responders && incident.assigned_responders.length > 0 && (
              <div className="space-y-1">
                <span className="text-[11px] text-slate-400">Currently Deployed on Scene:</span>
                <div className="flex items-center gap-2 flex-wrap">
                  {incident.assigned_responders.map((r) => (
                    <span
                      key={r.id}
                      className="px-2.5 py-1 rounded bg-indigo-950 border border-indigo-700/60 text-indigo-300 font-mono text-[11px] flex items-center gap-1.5"
                    >
                      <Users className="w-3 h-3" />
                      <strong>{r.unit_callsign}</strong> ({r.name} - {r.type.toUpperCase()})
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Assigner Input */}
            <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
              <select
                value={selectedResponderId}
                onChange={(e) => setSelectedResponderId(e.target.value)}
                className="flex-1 px-3 py-1.5 rounded-lg bg-[#0c1427] border border-[#1d2d52] text-slate-200 text-xs focus:outline-none focus:border-blue-500 font-mono"
              >
                <option value="">Select available responder unit...</option>
                {availableResponders.map((r) => {
                  const eta = calculateETA(r.latitude, r.longitude);
                  return (
                    <option key={r.id} value={r.id}>
                      {r.unit_callsign} — {r.name} ({r.type.toUpperCase()})
                      {eta ? ` [ETA: ~${eta.etaMins}m, ${eta.distMiles} mi]` : ''}
                    </option>
                  );
                })}
              </select>
              <button
                disabled={!selectedResponderId || isUpdating}
                onClick={handleAssign}
                className="px-4 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white font-semibold text-xs flex items-center gap-1.5 whitespace-nowrap transition-all"
              >
                <ArrowRight className="w-3.5 h-3.5" />
                <span>Dispatch Unit</span>
              </button>
            </div>
          </div>

          {/* Activity Timeline */}
          <div className="p-3.5 rounded-lg bg-[#0b1428] border border-[#162547] space-y-3">
            <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5" />
              Incident Audit Timeline & MCP Invocation Log
            </span>

            <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
              {timeline.length > 0 ? (
                timeline.map((entry) => (
                  <div
                    key={entry.id}
                    className="p-2.5 rounded bg-[#070d1c] border border-[#121c33] text-[11px] flex items-start justify-between gap-2"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-slate-200">
                          {entry.actor_name}
                        </span>
                        {entry.is_ai_action && (
                          <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-indigo-950 text-indigo-400 border border-indigo-800 flex items-center gap-1">
                            <Cpu className="w-2.5 h-2.5" />
                            AI AGENT
                          </span>
                        )}
                        {entry.mcp_method_invoked && (
                          <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-emerald-950 text-emerald-400 border border-emerald-800">
                            MCP: {entry.mcp_method_invoked}()
                          </span>
                        )}
                      </div>
                      <p className="text-slate-300 mt-1">{entry.message}</p>
                    </div>
                    <span className="text-[10px] font-mono text-slate-500 whitespace-nowrap">
                      {new Date(entry.created_at).toLocaleTimeString()}
                    </span>
                  </div>
                ))
              ) : (
                <p className="text-slate-500 italic font-mono text-[11px]">
                  No timeline activities recorded yet.
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
