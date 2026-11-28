'use client';

import React, { useState } from 'react';
import {
  Box,
  Truck,
  HeartPulse,
  Biohazard,
  Radio,
  Tent,
  Plus,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import type { Resource, ResourceType } from '@/lib/types';

interface ResourcePanelProps {
  resources: Resource[];
  onRegisterResource: (data: any) => Promise<void>;
  onRefresh: () => void;
}

export default function ResourcePanel({
  resources,
  onRegisterResource,
  onRefresh,
}: ResourcePanelProps) {
  const [showRegisterModal, setShowRegisterModal] = useState(false);
  const [name, setName] = useState('');
  const [type, setType] = useState<ResourceType>('vehicle');
  const [quantityTotal, setQuantityTotal] = useState<number>(5);
  const [storageLocation, setStorageLocation] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !storageLocation.trim()) return;
    setIsSubmitting(true);
    await onRegisterResource({
      name,
      type,
      quantityTotal: Number(quantityTotal),
      storageLocation,
    });
    setName('');
    setStorageLocation('');
    setIsSubmitting(false);
    setShowRegisterModal(false);
  };

  const getResourceIcon = (type: ResourceType) => {
    switch (type) {
      case 'vehicle':
        return <Truck className="w-4 h-4 text-blue-400" />;
      case 'medical_kit':
        return <HeartPulse className="w-4 h-4 text-red-400" />;
      case 'protective_gear':
        return <Biohazard className="w-4 h-4 text-amber-400" />;
      case 'comms':
        return <Radio className="w-4 h-4 text-cyan-400" />;
      case 'shelter':
        return <Tent className="w-4 h-4 text-emerald-400" />;
      default:
        return <Box className="w-4 h-4 text-indigo-400" />;
    }
  };

  return (
    <div className="rounded-xl bg-[#080e1e] border border-[#172545] p-4 shadow-xl flex flex-col space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#14203b]">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-blue-950/60 border border-blue-800/40 text-blue-400">
            <Box className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold font-mono tracking-wide text-white uppercase">
              Emergency Logistics & Equipment Cache
            </h3>
            <p className="text-xs text-slate-400 font-mono">
              Regional disaster caches, specialized apparatus, and inventory readiness
            </p>
          </div>
        </div>

        <button
          onClick={() => setShowRegisterModal(true)}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold shadow-md transition-all border border-blue-400/30"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Register Asset</span>
        </button>
      </div>

      {/* Grid of Resources */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {resources.map((res) => {
          const pct = Math.round((res.quantity_available / res.quantity_total) * 100);
          return (
            <div
              key={res.id}
              className="p-4 rounded-xl bg-[#0c1427] border border-[#1b2b4e] hover:border-blue-500/40 transition-all flex flex-col justify-between space-y-3"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="p-1.5 rounded bg-[#131f3b] border border-[#1a2d59]">
                      {getResourceIcon(res.type)}
                    </div>
                    <span className="font-mono text-xs font-bold text-slate-300">
                      {res.resource_code}
                    </span>
                  </div>
                  <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-emerald-950/70 text-emerald-400 border border-emerald-800/40 uppercase">
                    {res.status}
                  </span>
                </div>

                <div>
                  <h4 className="text-sm font-bold text-white">{res.name}</h4>
                  <p className="text-[11px] font-mono text-slate-400">
                    Depot: {res.storage_location}
                  </p>
                </div>
              </div>

              {/* Stock Bar */}
              <div className="space-y-1.5 pt-2 border-t border-[#14203b]">
                <div className="flex items-center justify-between text-xs font-mono">
                  <span className="text-slate-400">Stock Readiness:</span>
                  <span className="text-cyan-400 font-bold">
                    {res.quantity_available} / {res.quantity_total} ({pct}%)
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-[#121c33] overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${
                      pct > 50 ? 'bg-emerald-500' : pct > 20 ? 'bg-amber-500' : 'bg-red-500'
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Register Asset Modal */}
      {showRegisterModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-xl bg-[#091022] border border-[#1d2d52] p-5 shadow-2xl space-y-4 text-xs">
            <div className="flex items-center justify-between border-b border-[#172545] pb-3">
              <h4 className="text-sm font-bold font-mono text-white uppercase">
                Register Strategic Asset
              </h4>
              <button
                onClick={() => setShowRegisterModal(false)}
                className="text-slate-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleRegister} className="space-y-3 font-mono">
              <div className="space-y-1">
                <label className="text-slate-400 block">Asset Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g., Heavy Water Tender Unit"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-1.5 rounded-lg bg-[#0c1427] border border-[#1d2d52] text-slate-200 text-xs focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="space-y-1">
                <label className="text-slate-400 block">Resource Type</label>
                <select
                  value={type}
                  onChange={(e) => setType(e.target.value as ResourceType)}
                  className="w-full px-3 py-1.5 rounded-lg bg-[#0c1427] border border-[#1d2d52] text-slate-200 text-xs focus:outline-none focus:border-blue-500"
                >
                  <option value="vehicle">Specialized Vehicle</option>
                  <option value="medical_kit">Medical / Triage Kits</option>
                  <option value="protective_gear">Hazmat / Protective Gear</option>
                  <option value="drone">Aerial Recon Drone</option>
                  <option value="comms">Tactical Comms</option>
                  <option value="shelter">Emergency Shelter Unit</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-slate-400 block">Total Quantity</label>
                <input
                  type="number"
                  min="1"
                  required
                  value={quantityTotal}
                  onChange={(e) => setQuantityTotal(Number(e.target.value))}
                  className="w-full px-3 py-1.5 rounded-lg bg-[#0c1427] border border-[#1d2d52] text-slate-200 text-xs focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="space-y-1">
                <label className="text-slate-400 block">Storage Cache Location *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g., Station 14 Main Bay"
                  value={storageLocation}
                  onChange={(e) => setStorageLocation(e.target.value)}
                  className="w-full px-3 py-1.5 rounded-lg bg-[#0c1427] border border-[#1d2d52] text-slate-200 text-xs focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#172545]">
                <button
                  type="button"
                  onClick={() => setShowRegisterModal(false)}
                  className="px-3 py-1.5 rounded-lg bg-[#111c36] text-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-4 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-semibold"
                >
                  {isSubmitting ? 'Registering...' : 'Save Asset'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
