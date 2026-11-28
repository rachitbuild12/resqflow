'use client';

import React, { useState } from 'react';
import { X, ShieldAlert, Sparkles, Plus, MapPin } from 'lucide-react';
import type { IncidentSeverity, IncidentType } from '@/lib/types';

interface CreateIncidentModalProps {
  onClose: () => void;
  onSubmit: (formData: any) => Promise<void>;
}

export default function CreateIncidentModal({
  onClose,
  onSubmit,
}: CreateIncidentModalProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [type, setType] = useState<IncidentType>('fire');
  const [severity, setSeverity] = useState<IncidentSeverity>('high');
  const [locationName, setLocationName] = useState('');
  const [latitude, setLatitude] = useState<number>(37.7749);
  const [longitude, setLongitude] = useState<number>(-122.4194);
  const [casualtiesCount, setCasualtiesCount] = useState<number>(0);
  const [evacuationRadiusMeters, setEvacuationRadiusMeters] = useState<number>(300);
  const [reportedBy, setReportedBy] = useState('Emergency Operations Center');
  const [isSimulated, setIsSimulated] = useState<boolean>(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fillQuickPreset = () => {
    setTitle('Warehouse Gas Leak & Hazmat Alert');
    setDescription('Sulfur dioxide cylinder valve sheared off during forklift maneuvering. 4 warehouse personnel feeling acute dizziness. Cloud spreading downwind.');
    setType('hazmat');
    setSeverity('critical');
    setLocationName('South Bay Logistics Hub, Dock 14');
    setLatitude(37.7612);
    setLongitude(-122.3921);
    setCasualtiesCount(4);
    setEvacuationRadiusMeters(600);
    setIsSimulated(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !description.trim() || !locationName.trim()) {
      setError('Please fill in title, description, and location name.');
      return;
    }
    setError(null);
    setIsSubmitting(true);
    try {
      await onSubmit({
        title,
        description,
        type,
        severity,
        locationName,
        latitude: Number(latitude),
        longitude: Number(longitude),
        casualtiesCount: Number(casualtiesCount),
        evacuationRadiusMeters: Number(evacuationRadiusMeters),
        reportedBy,
        isSimulated,
      });
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to create incident');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm overflow-y-auto">
      <div className="relative w-full max-w-xl rounded-xl bg-[#091022] border border-[#1d2d52] shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-[#172545] bg-[#070c1b]">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-blue-950/70 border border-blue-800/40 text-blue-400">
              <Plus className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white tracking-wide">
                Log New Emergency Incident
              </h2>
              <p className="text-xs text-slate-400 font-mono">
                Initiate emergency ticket into ResQFlow command database
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={fillQuickPreset}
              className="px-2.5 py-1 rounded-lg bg-[#142347] hover:bg-[#1a2e5d] text-cyan-300 text-xs font-mono flex items-center gap-1 border border-cyan-800/40 transition-all"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Fill Demo</span>
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg bg-[#111c36] hover:bg-[#18284d] text-slate-400 hover:text-white transition-all"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-5 overflow-y-auto space-y-4 text-xs">
          {error && (
            <div className="p-3 rounded-lg bg-red-950/80 border border-red-800/60 text-red-300 font-mono text-xs">
              {error}
            </div>
          )}

          {/* Title */}
          <div className="space-y-1">
            <label className="font-mono text-slate-400 block font-medium">Incident Title *</label>
            <input
              type="text"
              required
              placeholder="e.g., Commercial Structure Fire on 4th Ave"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[#0c1427] border border-[#1d2d52] text-slate-200 placeholder-slate-500 text-xs focus:outline-none focus:border-blue-500"
            />
          </div>

          {/* Description */}
          <div className="space-y-1">
            <label className="font-mono text-slate-400 block font-medium">Situational Description *</label>
            <textarea
              required
              rows={3}
              placeholder="Provide tactical details, observed hazards, or trapped occupants..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[#0c1427] border border-[#1d2d52] text-slate-200 placeholder-slate-500 text-xs focus:outline-none focus:border-blue-500"
            />
          </div>

          {/* Type & Severity */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="font-mono text-slate-400 block font-medium">Emergency Category</label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as IncidentType)}
                className="w-full px-3 py-2 rounded-lg bg-[#0c1427] border border-[#1d2d52] text-slate-200 text-xs focus:outline-none focus:border-blue-500 font-mono"
              >
                <option value="fire">Fire Incident</option>
                <option value="medical">Medical / EMS</option>
                <option value="hazmat">Hazardous Material</option>
                <option value="rescue">Search & Rescue</option>
                <option value="weather">Weather / Flooding</option>
                <option value="infrastructure">Infrastructure Failure</option>
                <option value="security">Security Alert</option>
                <option value="other">Other / Multi-Agency</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="font-mono text-slate-400 block font-medium">Initial Severity</label>
              <select
                value={severity}
                onChange={(e) => setSeverity(e.target.value as IncidentSeverity)}
                className="w-full px-3 py-2 rounded-lg bg-[#0c1427] border border-[#1d2d52] text-slate-200 text-xs focus:outline-none focus:border-blue-500 font-mono"
              >
                <option value="critical">Critical (Immediate Life Safety Threat)</option>
                <option value="high">High (Major Escalation Risk)</option>
                <option value="medium">Medium (Contained Emergency)</option>
                <option value="low">Low (Non-Emergency Service)</option>
              </select>
            </div>
          </div>

          {/* Location Name */}
          <div className="space-y-1">
            <label className="font-mono text-slate-400 block font-medium">Location Address / Sector *</label>
            <input
              type="text"
              required
              placeholder="e.g., 500 Market St, Financial District"
              value={locationName}
              onChange={(e) => setLocationName(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[#0c1427] border border-[#1d2d52] text-slate-200 placeholder-slate-500 text-xs focus:outline-none focus:border-blue-500"
            />
          </div>

          {/* Coordinates */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="font-mono text-slate-400 block font-medium">Latitude</label>
              <input
                type="number"
                step="0.0001"
                value={latitude}
                onChange={(e) => setLatitude(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-lg bg-[#0c1427] border border-[#1d2d52] text-slate-200 text-xs focus:outline-none focus:border-blue-500 font-mono"
              />
            </div>
            <div className="space-y-1">
              <label className="font-mono text-slate-400 block font-medium">Longitude</label>
              <input
                type="number"
                step="0.0001"
                value={longitude}
                onChange={(e) => setLongitude(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-lg bg-[#0c1427] border border-[#1d2d52] text-slate-200 text-xs focus:outline-none focus:border-blue-500 font-mono"
              />
            </div>
          </div>

          {/* Casualties & Evac Radius */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="font-mono text-slate-400 block font-medium">Casualties Reported</label>
              <input
                type="number"
                min="0"
                value={casualtiesCount}
                onChange={(e) => setCasualtiesCount(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-lg bg-[#0c1427] border border-[#1d2d52] text-slate-200 text-xs focus:outline-none focus:border-blue-500 font-mono"
              />
            </div>
            <div className="space-y-1">
              <label className="font-mono text-slate-400 block font-medium">Evac Perimeter (Meters)</label>
              <input
                type="number"
                min="0"
                step="50"
                value={evacuationRadiusMeters}
                onChange={(e) => setEvacuationRadiusMeters(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-lg bg-[#0c1427] border border-[#1d2d52] text-slate-200 text-xs focus:outline-none focus:border-blue-500 font-mono"
              />
            </div>
          </div>

          {/* Simulation Toggle */}
          <div className="flex items-center gap-2 pt-2 border-t border-[#14203b]">
            <input
              type="checkbox"
              id="isSimulated"
              checked={isSimulated}
              onChange={(e) => setIsSimulated(e.target.checked)}
              className="rounded bg-[#0c1427] border-[#1d2d52] text-blue-600 focus:ring-0"
            />
            <label htmlFor="isSimulated" className="text-slate-300 font-mono text-xs cursor-pointer">
              Tag as Simulated Emergency Scenario (Safety Protocol)
            </label>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[#172545]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg bg-[#111c36] hover:bg-[#18284d] text-slate-300 text-xs transition-all"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white font-semibold text-xs flex items-center gap-1.5 transition-all shadow-lg shadow-blue-950/60"
            >
              <ShieldAlert className="w-4 h-4" />
              <span>{isSubmitting ? 'Logging...' : 'Create Incident'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
