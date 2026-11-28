'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Header from '@/components/Header';
import OverviewCards from '@/components/OverviewCards';
import IncidentMap from '@/components/IncidentMap';
import IncidentTable from '@/components/IncidentTable';
import IncidentDetailModal from '@/components/IncidentDetailModal';
import CreateIncidentModal from '@/components/CreateIncidentModal';
import ResponderPanel from '@/components/ResponderPanel';
import ResourcePanel from '@/components/ResourcePanel';
import AIAssistantPanel from '@/components/AIAssistantPanel';
import MCPStatusPanel from '@/components/MCPStatusPanel';
import AnalyticsPanel from '@/components/AnalyticsPanel';
import { soundEffects } from '@/lib/sound-effects';

import type {
  Incident,
  IncidentSummary,
  Responder,
  Resource,
  MCPStatus,
  IncidentSeverity,
  IncidentStatus,
} from '@/lib/types';

export default function Home() {
  const [activeTab, setActiveTab] = useState<string>('overview');
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [responders, setResponders] = useState<Responder[]>([]);
  const [resources, setResources] = useState<Resource[]>([]);
  const [summary, setSummary] = useState<IncidentSummary | null>(null);
  const [mcpStatus, setMcpStatus] = useState<MCPStatus | null>(null);

  const [selectedIncident, setSelectedIncident] = useState<Incident | null>(null);
  const [showCreateModal, setShowCreateModal] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Load all operations data
  const fetchData = useCallback(async () => {
    try {
      const [incRes, respRes, resRes, sumRes, mcpRes] = await Promise.all([
        fetch('/api/incidents').then((r) => r.json()),
        fetch('/api/responders?status=').then((r) => r.json()),
        fetch('/api/resources').then((r) => r.json()),
        fetch('/api/summary').then((r) => r.json()),
        fetch('/api/mcp/status').then((r) => r.json()),
      ]);

      if (incRes.success && incRes.data) setIncidents(incRes.data);
      if (respRes.success && respRes.data) setResponders(respRes.data);
      if (resRes.success && resRes.data) setResources(resRes.data);
      if (sumRes.success && sumRes.data) setSummary(sumRes.data);
      if (mcpRes) setMcpStatus(mcpRes);
    } catch (err) {
      console.error('[ResQFlow] Failed to load data:', err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 8000); // 8-second refresh loop
    return () => clearInterval(interval);
  }, [fetchData]);

  // Create Incident
  const handleCreateIncident = async (formData: any) => {
    const res = await fetch('/api/incidents', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(formData),
    });
    const json = await res.json();
    if (json.success) {
      soundEffects.playEmergencyAlert();
      await fetchData();
    } else {
      throw new Error(json.error || 'Failed to create incident');
    }
  };

  // Update Status
  const handleUpdateStatus = async (incidentId: string, newStatus: IncidentStatus) => {
    const res = await fetch(`/api/incidents/${incidentId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ newStatus, actorName: 'EOC Dispatcher' }),
    });
    const json = await res.json();
    if (json.success) {
      soundEffects.playAckBeep();
      await fetchData();
      if (selectedIncident && selectedIncident.id === incidentId) {
        setSelectedIncident(json.data);
      }
    }
  };

  // Re-prioritize Severity
  const handlePrioritize = async (incidentId: string, newSeverity: IncidentSeverity) => {
    const res = await fetch(`/api/incidents/${incidentId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ newSeverity, actorName: 'EOC Dispatcher' }),
    });
    const json = await res.json();
    if (json.success) {
      if (newSeverity === 'critical') {
        soundEffects.playEmergencyAlert();
      } else {
        soundEffects.playAckBeep();
      }
      await fetchData();
      if (selectedIncident && selectedIncident.id === incidentId) {
        setSelectedIncident(json.data);
      }
    }
  };

  // Assign Responder
  const handleAssignResponder = async (incidentId: string, responderId: string) => {
    const res = await fetch('/api/assignments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ incidentId, responderId, actorName: 'EOC Dispatcher' }),
    });
    const json = await res.json();
    if (json.success) {
      soundEffects.playDispatchChime();
      await fetchData();
      const incRes = await fetch(`/api/incidents/${incidentId}`).then((r) => r.json());
      if (incRes.success && incRes.data?.incident) {
        setSelectedIncident(incRes.data.incident);
      }
    }
  };

  // Register Resource
  const handleRegisterResource = async (data: any) => {
    const res = await fetch('/api/resources', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    const json = await res.json();
    if (json.success) {
      soundEffects.playAckBeep();
      await fetchData();
    }
  };

  // Trigger Emergency Scenario Drill
  const handleSimulateScenario = async () => {
    try {
      const presets = ['seismic_event', 'toxic_spill', 'wildfire_front', 'cyber_grid_failure', 'subway_derailment'];
      const randomPreset = presets[Math.floor(Math.random() * presets.length)];

      const res = await fetch('/api/simulate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ scenarioPreset: randomPreset }),
      });
      const json = await res.json();
      if (json.success && json.data?.incident) {
        soundEffects.playEmergencyAlert();
        await fetchData();
        setSelectedIncident(json.data.incident);
      }
    } catch (err) {
      console.error('Simulation failed:', err);
    }
  };

  const availableResponders = responders.filter((r) => r.status === 'available');

  return (
    <div className="min-h-screen bg-[#050914] text-slate-100 flex flex-col">
      {/* Top Header */}
      <Header
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        mcpStatus={mcpStatus}
        onRefresh={fetchData}
        onSimulateClick={handleSimulateScenario}
      />

      {/* Main Control Center Body */}
      <main className="flex-1 p-4 lg:p-8 space-y-6 max-w-[1600px] w-full mx-auto">
        {/* Operations Overview Tab */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            <OverviewCards
              summary={summary}
              onFilterCritical={() => setActiveTab('incidents')}
              onFilterActive={() => setActiveTab('incidents')}
            />

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Tactical Geo Map (7 cols) */}
              <div className="lg:col-span-7">
                <IncidentMap
                  incidents={incidents}
                  selectedIncident={selectedIncident}
                  onSelectIncident={(inc) => {
                    setSelectedIncident(inc);
                    soundEffects.playAckBeep();
                  }}
                />
              </div>

              {/* AI Assistant (5 cols) */}
              <div className="lg:col-span-5">
                <AIAssistantPanel onIncidentStateChange={fetchData} />
              </div>
            </div>

            {/* Incidents Table */}
            <IncidentTable
              incidents={incidents}
              selectedIncident={selectedIncident}
              onSelectIncident={(inc) => {
                setSelectedIncident(inc);
                soundEffects.playAckBeep();
              }}
              onCreateIncidentClick={() => setShowCreateModal(true)}
              onPrioritize={(inc, sev) => handlePrioritize(inc.id, sev)}
            />
          </div>
        )}

        {/* Incidents Directory Tab */}
        {activeTab === 'incidents' && (
          <div className="space-y-6">
            <OverviewCards summary={summary} />
            <IncidentTable
              incidents={incidents}
              selectedIncident={selectedIncident}
              onSelectIncident={(inc) => {
                setSelectedIncident(inc);
                soundEffects.playAckBeep();
              }}
              onCreateIncidentClick={() => setShowCreateModal(true)}
              onPrioritize={(inc, sev) => handlePrioritize(inc.id, sev)}
            />
          </div>
        )}

        {/* Analytics Tab */}
        {activeTab === 'analytics' && (
          <AnalyticsPanel
            incidents={incidents}
            summary={summary}
            responders={responders}
            resources={resources}
          />
        )}

        {/* Responders Tab */}
        {activeTab === 'responders' && (
          <ResponderPanel responders={responders} onRefresh={fetchData} />
        )}

        {/* Logistics Resources Tab */}
        {activeTab === 'resources' && (
          <ResourcePanel
            resources={resources}
            onRegisterResource={handleRegisterResource}
            onRefresh={fetchData}
          />
        )}

        {/* Dedicated AI Assistant Tab */}
        {activeTab === 'ai-assistant' && (
          <div className="max-w-4xl mx-auto">
            <AIAssistantPanel onIncidentStateChange={fetchData} />
          </div>
        )}

        {/* Graftcode Gateway & MCP Tab */}
        {activeTab === 'mcp' && (
          <MCPStatusPanel mcpStatus={mcpStatus} onRefresh={fetchData} />
        )}
      </main>

      {/* Incident Detail Modal */}
      {selectedIncident && (
        <IncidentDetailModal
          incident={selectedIncident}
          onClose={() => setSelectedIncident(null)}
          onUpdateStatus={handleUpdateStatus}
          onPrioritize={handlePrioritize}
          onAssignResponder={handleAssignResponder}
          availableResponders={availableResponders}
          resources={resources}
        />
      )}

      {/* Create Incident Modal */}
      {showCreateModal && (
        <CreateIncidentModal
          onClose={() => setShowCreateModal(false)}
          onSubmit={handleCreateIncident}
        />
      )}
    </div>
  );
}
