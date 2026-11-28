'use client';

import React, { useEffect, useState } from 'react';
import {
  ShieldAlert,
  Radio,
  Cpu,
  Flame,
  CheckCircle2,
  AlertTriangle,
  Play,
  RotateCw,
  BarChart3,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { MCPStatus } from '@/lib/types';
import { soundEffects } from '@/lib/sound-effects';

interface HeaderProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  mcpStatus: MCPStatus | null;
  onRefresh: () => void;
  onSimulateClick: () => void;
}

export default function Header({
  activeTab,
  setActiveTab,
  mcpStatus,
  onRefresh,
  onSimulateClick,
}: HeaderProps) {
  const [timeStr, setTimeStr] = useState<string>('');
  const [soundActive, setSoundActive] = useState<boolean>(false);
  const [isMounted, setIsMounted] = useState<boolean>(false);

  useEffect(() => {
    setIsMounted(true);
    const updateTime = () => {
      const now = new Date();
      setTimeStr(
        now.toLocaleTimeString('en-US', { hour12: false }) +
          ' UTC ' +
          (now.getTimezoneOffset() <= 0 ? '+' : '-') +
          Math.abs(now.getTimezoneOffset() / 60)
      );
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  const toggleSound = () => {
    const next = !soundActive;
    setSoundActive(next);
    soundEffects.enabled = next;
    if (next) {
      soundEffects.playAckBeep();
    }
  };

  return (
    <header className="border-b border-[#17233e] bg-[#070d1d] sticky top-0 z-40 px-4 lg:px-8 py-3.5 shadow-xl">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        {/* Brand & Status */}
        <div className="flex items-center gap-3">
          <div className="relative flex items-center justify-center w-11 h-11 rounded-xl bg-gradient-to-br from-red-600 via-rose-700 to-indigo-900 shadow-lg shadow-red-950/60 border border-red-500/30">
            <ShieldAlert className="w-6 h-6 text-white animate-pulse" />
            <div className="absolute -top-1 -right-1 w-3.5 h-3.5 bg-emerald-500 rounded-full border-2 border-[#070d1d]" />
          </div>

          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-black tracking-wider text-white flex items-center gap-1.5">
                ResQ<span className="text-red-500">Flow</span>
              </h1>
              <span className="text-[10px] font-mono tracking-widest px-2 py-0.5 rounded-full bg-red-950/80 text-red-400 border border-red-800/40 font-semibold uppercase">
                AI EOC v2.6
              </span>
            </div>
            <p className="text-xs text-slate-400 font-mono flex items-center gap-2">
              <span>EMERGENCY COORDINATION & DISPATCH</span>
              <span className="text-slate-600">•</span>
              <span className="text-cyan-400" suppressHydrationWarning>
                {isMounted ? timeStr : 'LIVE EOC'}
              </span>
            </p>
          </div>
        </div>

        {/* Live MCP Status & Actions */}
        <div className="flex items-center flex-wrap gap-2.5">
          {/* Audio Chimes Toggle */}
          <button
            onClick={toggleSound}
            className={`p-1.5 rounded-lg border text-xs font-mono transition-all flex items-center gap-1.5 ${
              soundActive
                ? 'bg-emerald-950/50 border-emerald-500/40 text-emerald-300'
                : 'bg-[#111c35] border-[#1d2d52] text-slate-400 hover:text-slate-200'
            }`}
            title={soundActive ? 'Tactical Audio Active (Click to mute)' : 'Muted (Click to enable audio alerts)'}
          >
            {soundActive ? <Volume2 className="w-4 h-4 text-emerald-400" /> : <VolumeX className="w-4 h-4" />}
            <span className="text-[10px] hidden sm:inline">{soundActive ? 'AUDIO ON' : 'MUTED'}</span>
          </button>

          {/* MCP Status Indicator */}
          <div
            onClick={() => setActiveTab('mcp')}
            className={`cursor-pointer px-3 py-1.5 rounded-lg border text-xs font-mono flex items-center gap-2 transition-all ${
              mcpStatus?.verified
                ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-300 hover:bg-emerald-900/40'
                : 'bg-indigo-950/50 border-indigo-700/50 text-indigo-300 hover:bg-indigo-900/40'
            }`}
            title="Click to inspect Model Context Protocol tools"
          >
            <Cpu className="w-3.5 h-3.5" />
            <span>
              {mcpStatus?.verified
                ? `Graftcode Gateway: Verified (${mcpStatus.latencyMs}ms)`
                : `ResQFlow MCP Stream: 11 Tools Active`}
            </span>
            {mcpStatus?.verified ? (
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
            ) : (
              <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping" />
            )}
          </div>

          {/* Simulate Scenario Button */}
          <button
            onClick={() => {
              soundEffects.playEmergencyAlert();
              onSimulateClick();
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gradient-to-r from-red-600 to-rose-700 hover:from-red-500 hover:to-rose-600 text-white text-xs font-semibold shadow-md shadow-red-950/50 transition-all border border-red-400/30"
          >
            <Flame className="w-3.5 h-3.5" />
            <span>Drill Simulation</span>
          </button>

          {/* Refresh Button */}
          <button
            onClick={() => {
              soundEffects.playAckBeep();
              onRefresh();
            }}
            className="p-1.5 rounded-lg bg-[#111c36] border border-[#1d2d52] text-slate-300 hover:text-white hover:bg-[#18284b] transition-all"
            title="Refresh All Operations Data"
          >
            <RotateCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Navigation Tabs */}
      <nav className="mt-3 flex items-center gap-1 overflow-x-auto pb-1 text-xs font-medium text-slate-300">
        {[
          { id: 'overview', label: 'Operations Command', icon: Radio },
          { id: 'incidents', label: 'Incidents Directory', icon: ShieldAlert },
          { id: 'analytics', label: 'Analytics & Intelligence', icon: BarChart3 },
          { id: 'responders', label: 'Field Responders', icon: CheckCircle2 },
          { id: 'resources', label: 'Resource Logistics', icon: Cpu },
          { id: 'ai-assistant', label: 'AI Coordinator', icon: Flame },
          { id: 'mcp', label: 'Graftcode & MCP Tools', icon: Cpu },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => {
                setActiveTab(tab.id);
                soundEffects.playAckBeep();
              }}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md whitespace-nowrap transition-all ${
                isActive
                  ? 'bg-blue-600/20 text-blue-400 border border-blue-500/30 font-semibold shadow-sm'
                  : 'hover:bg-[#101b33] hover:text-white'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </nav>
    </header>
  );
}
