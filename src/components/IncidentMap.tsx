'use client';

import React, { useState, useMemo } from 'react';
import {
  MapPin,
  Crosshair,
  Flame,
  Activity,
  Biohazard,
  ShieldAlert,
  Wind,
  Maximize2,
  Navigation,
} from 'lucide-react';
import type { Incident } from '@/lib/types';

interface IncidentMapProps {
  incidents: Incident[];
  selectedIncident: Incident | null;
  onSelectIncident: (incident: Incident) => void;
}

export default function IncidentMap({
  incidents,
  selectedIncident,
  onSelectIncident,
}: IncidentMapProps) {
  const [filterType, setFilterType] = useState<string>('all');
  const [showEvacPerimeters, setShowEvacPerimeters] = useState<boolean>(true);
  const [mouseCoords, setMouseCoords] = useState<{ lat: number; lng: number } | null>(null);

  // Geographic bounds for Bay Area / San Francisco scenario
  const bounds = {
    minLat: 37.74,
    maxLat: 37.81,
    minLng: -122.45,
    maxLng: -122.38,
  };

  // Convert GPS coordinates to SVG percentages (0-100)
  const toSVGCoords = (lat: number, lng: number) => {
    const x = ((lng - bounds.minLng) / (bounds.maxLng - bounds.minLng)) * 100;
    const y = ((bounds.maxLat - lat) / (bounds.maxLat - bounds.minLat)) * 100;
    return {
      x: Math.max(5, Math.min(95, x)),
      y: Math.max(5, Math.min(95, y)),
    };
  };

  const filteredIncidents = useMemo(() => {
    return incidents.filter((inc) => {
      if (filterType === 'all') return true;
      if (filterType === 'critical') return inc.severity === 'critical';
      return inc.type === filterType;
    });
  }, [incidents, filterType]);

  const handleMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    const lat = bounds.maxLat - py * (bounds.maxLat - bounds.minLat);
    const lng = bounds.minLng + px * (bounds.maxLng - bounds.minLng);
    setMouseCoords({
      lat: Number(lat.toFixed(5)),
      lng: Number(lng.toFixed(5)),
    });
  };

  const getSeverityColor = (sev: string) => {
    switch (sev) {
      case 'critical':
        return '#ef4444';
      case 'high':
        return '#f97316';
      case 'medium':
        return '#eab308';
      default:
        return '#3b82f6';
    }
  };

  return (
    <div className="relative rounded-xl bg-[#080e1e] border border-[#172545] p-3.5 shadow-xl overflow-hidden flex flex-col h-[520px]">
      {/* Map Control Bar */}
      <div className="flex items-center justify-between pb-3 border-b border-[#14203b] gap-2 flex-wrap">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-blue-950/60 border border-blue-800/40 text-blue-400">
            <Crosshair className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-xs font-mono font-bold tracking-wider text-white uppercase flex items-center gap-2">
              <span>Geo-Spatial Tactical Radar</span>
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            </h2>
            <p className="text-[10px] text-slate-400 font-mono">
              Sector: Central Operations Grid • Lat: 37.77° N • Lng: 122.41° W
            </p>
          </div>
        </div>

        {/* Filters */}
        <div className="flex items-center gap-1.5 flex-wrap">
          {['all', 'critical', 'hazmat', 'fire', 'medical'].map((type) => (
            <button
              key={type}
              onClick={() => setFilterType(type)}
              className={`px-2 py-1 rounded text-[11px] font-mono uppercase tracking-wider transition-all ${
                filterType === type
                  ? 'bg-blue-600/30 text-blue-300 border border-blue-500/50 font-semibold'
                  : 'bg-[#101930] text-slate-400 hover:text-white border border-transparent'
              }`}
            >
              {type}
            </button>
          ))}

          <button
            onClick={() => setShowEvacPerimeters(!showEvacPerimeters)}
            className={`px-2 py-1 rounded text-[11px] font-mono transition-all border ${
              showEvacPerimeters
                ? 'bg-amber-950/50 border-amber-600/40 text-amber-300'
                : 'bg-[#101930] border-transparent text-slate-400'
            }`}
          >
            Evac Perimeters
          </button>
        </div>
      </div>

      {/* SVG Map Canvas */}
      <div className="relative flex-1 mt-2 rounded-lg bg-[#040813] border border-[#111c36] overflow-hidden select-none">
        <svg
          className="w-full h-full cursor-crosshair"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          onMouseMove={handleMouseMove}
          onMouseLeave={() => setMouseCoords(null)}
        >
          {/* Tactical Background Grid */}
          <defs>
            <pattern id="grid" width="10" height="10" patternUnits="userSpaceOnUse">
              <path d="M 10 0 L 0 0 0 10" fill="none" stroke="#0e172e" strokeWidth="0.3" />
            </pattern>
            <radialGradient id="radarSweep" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#06b6d4" stopOpacity="0.08" />
              <stop offset="100%" stopColor="#06b6d4" stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* Background pattern */}
          <rect width="100" height="100" fill="url(#grid)" />

          {/* Simulated Geographic Coastline & Waterways */}
          <path
            d="M 5,95 Q 30,85 45,70 T 70,40 T 95,15"
            fill="none"
            stroke="#16294d"
            strokeWidth="1.2"
            strokeDasharray="2,2"
          />
          <path
            d="M 70,5 Q 80,30 90,60"
            fill="none"
            stroke="#152647"
            strokeWidth="0.8"
          />

          {/* Radar Circles */}
          <circle cx="50" cy="50" r="45" fill="none" stroke="#0f1f3d" strokeWidth="0.4" strokeDasharray="1,2" />
          <circle cx="50" cy="50" r="30" fill="none" stroke="#0f1f3d" strokeWidth="0.4" strokeDasharray="1,2" />
          <circle cx="50" cy="50" r="15" fill="none" stroke="#0f1f3d" strokeWidth="0.4" strokeDasharray="1,2" />

          {/* Crosshairs */}
          <line x1="50" y1="0" x2="50" y2="100" stroke="#0f1f3d" strokeWidth="0.3" strokeDasharray="1,3" />
          <line x1="0" y1="50" x2="100" y2="50" stroke="#0f1f3d" strokeWidth="0.3" strokeDasharray="1,3" />

          {/* Radar Sweep Effect */}
          <circle cx="50" cy="50" r="48" fill="url(#radarSweep)" />

          {/* Evacuation Perimeters & Radius */}
          {showEvacPerimeters &&
            filteredIncidents.map((inc) => {
              const { x, y } = toSVGCoords(inc.latitude, inc.longitude);
              const radiusSVG = Math.max(3, Math.min(18, (inc.evacuation_radius_meters || 300) / 75));
              const color = getSeverityColor(inc.severity);
              return (
                <g key={`evac-${inc.id}`}>
                  <circle
                    cx={x}
                    cy={y}
                    r={radiusSVG}
                    fill={color}
                    fillOpacity="0.12"
                    stroke={color}
                    strokeWidth="0.4"
                    strokeDasharray="1,1"
                  />
                </g>
              );
            })}

          {/* Incident Pins */}
          {filteredIncidents.map((inc) => {
            const { x, y } = toSVGCoords(inc.latitude, inc.longitude);
            const isSelected = selectedIncident?.id === inc.id;
            const color = getSeverityColor(inc.severity);
            const isCritical = inc.severity === 'critical';

            return (
              <g
                key={inc.id}
                onClick={() => onSelectIncident(inc)}
                className="cursor-pointer group"
              >
                {/* Pulsing ring for critical events */}
                {isCritical && (
                  <circle
                    cx={x}
                    cy={y}
                    r={isSelected ? '4.5' : '3.5'}
                    fill="none"
                    stroke={color}
                    strokeWidth="0.6"
                    opacity="0.8"
                    className="animate-ping"
                  />
                )}

                {/* Outer Ring */}
                <circle
                  cx={x}
                  cy={y}
                  r={isSelected ? '3.2' : '2.2'}
                  fill={color}
                  fillOpacity={isSelected ? '0.5' : '0.2'}
                  stroke={isSelected ? '#ffffff' : color}
                  strokeWidth={isSelected ? '0.8' : '0.5'}
                />

                {/* Center Core */}
                <circle
                  cx={x}
                  cy={y}
                  r={isSelected ? '1.5' : '1.0'}
                  fill={isSelected ? '#ffffff' : color}
                />

                {/* Callout Label on hover or selected */}
                {(isSelected || isCritical) && (
                  <text
                    x={x + 2.5}
                    y={y - 1.5}
                    fill={isSelected ? '#ffffff' : '#94a3b8'}
                    fontSize="2.4"
                    fontFamily="monospace"
                    fontWeight="bold"
                  >
                    {inc.incident_number}
                  </text>
                )}
              </g>
            );
          })}
        </svg>

        {/* Live Coordinate Overlay */}
        <div className="absolute bottom-2 left-2 px-2.5 py-1 rounded bg-[#091124]/90 border border-[#192b52] text-[10px] font-mono text-slate-400 flex items-center gap-3">
          <span>
            LAT: <span className="text-cyan-400">{mouseCoords?.lat ?? '37.7749'}</span>
          </span>
          <span>
            LNG: <span className="text-cyan-400">{mouseCoords?.lng ?? '-122.4194'}</span>
          </span>
          <span className="text-slate-500">•</span>
          <span className="text-emerald-400">GPS LOCK ACTIVE</span>
        </div>

        {/* Map Legend */}
        <div className="absolute top-2 right-2 p-2 rounded-lg bg-[#091124]/95 border border-[#192b52] text-[10px] font-mono space-y-1">
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
            <span className="text-slate-300">Critical Threat</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-orange-500" />
            <span className="text-slate-300">High Severity</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-yellow-500" />
            <span className="text-slate-300">Medium Severity</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-blue-500" />
            <span className="text-slate-300">Low Severity</span>
          </div>
        </div>
      </div>
    </div>
  );
}
