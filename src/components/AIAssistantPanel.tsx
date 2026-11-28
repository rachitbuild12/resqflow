'use client';

import React, { useState, useRef, useEffect } from 'react';
import {
  Send,
  Cpu,
  Bot,
  User,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  Terminal,
  RotateCw,
  Flame,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import type { ChatMessage, ToolCallExecution } from '@/lib/types';

interface AIAssistantPanelProps {
  onIncidentStateChange?: () => void;
}

export default function AIAssistantPanel({
  onIncidentStateChange,
}: AIAssistantPanelProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'init-1',
      role: 'assistant',
      content:
        '**ResQFlow Dispatch AI Online**\n\nI am connected to the emergency backend via the **Graftcode Model Context Protocol (MCP)** integration.\n\nAll my responses execute real backend operations (incident triage, priority reclassification, responder dispatching, resource querying, and scenario simulation) using standardized MCP JSON-RPC tool calls.\n\nSelect a quick command below or type your operational order.',
      timestamp: '2026-11-29T00:00:00.000Z',
    },
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [expandedToolIndex, setExpandedToolIndex] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  const handleSend = async (textToSend?: string) => {
    const userText = (textToSend || input).trim();
    if (!userText || isLoading) return;

    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      content: userText,
      timestamp: '2026-11-29T00:00:00.000Z',
    };

    setMessages((prev) => [...prev, userMessage]);
    if (!textToSend) setInput('');
    setIsLoading(true);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: [...messages, userMessage],
        }),
      });

      const data = await res.json();

      const assistantMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: data.content || 'Action executed successfully.',
        timestamp: '2026-11-29T00:00:00.000Z',
        toolCalls: data.toolCalls,
      };

      setMessages((prev) => [...prev, assistantMessage]);

      if (data.toolCalls && data.toolCalls.length > 0 && onIncidentStateChange) {
        onIncidentStateChange();
      }
    } catch (err: any) {
      setMessages((prev) => [
        ...prev,
        {
          id: (Date.now() + 1).toString(),
          role: 'assistant',
          content: `⚠️ Failed to execute emergency order: ${err.message}`,
          timestamp: '2026-11-29T00:00:00.000Z',
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const quickPrompts = [
    { label: '📊 Summarize Incidents', query: 'Summarize all current emergency incidents and operational readiness' },
    { label: '🚨 Prioritize INC-2026-081', query: 'Prioritize incident INC-2026-081 to critical severity with immediate dispatch' },
    { label: '🚒 Dispatch to INC-2026-082', query: 'Dispatch an available emergency unit to INC-2026-082' },
    { label: '✅ Progress INC-2026-084', query: 'Update status of INC-2026-084 to in_progress' },
    { label: '🧪 Simulate Toxic Spill', query: 'Simulate a toxic spill emergency scenario at the industrial harbor' },
    { label: '📦 Check Resources', query: 'Check available emergency logistics and specialized gear' },
  ];

  return (
    <div className="rounded-xl bg-[#080e1e] border border-[#172545] p-4 shadow-xl flex flex-col h-[640px]">
      {/* Header */}
      <div className="flex items-center justify-between pb-3 border-b border-[#14203b]">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-gradient-to-br from-indigo-600 to-purple-800 text-white shadow-md">
            <Bot className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold font-mono tracking-wide text-white uppercase flex items-center gap-2">
              <span>AI Emergency Operations Assistant</span>
              <span className="text-[10px] font-mono px-2 py-0.2 rounded bg-indigo-950 text-indigo-400 border border-indigo-800">
                MCP Tool Caller
              </span>
            </h3>
            <p className="text-[10px] text-slate-400 font-mono">
              Direct Method Discovery & Invocation over Streamable HTTP (:81/mcp)
            </p>
          </div>
        </div>

        <button
          onClick={() =>
            setMessages([
              {
                id: 'reset',
                role: 'assistant',
                content: 'Chat session reset. Ready for coordination commands.',
                timestamp: '2026-11-29T00:00:00.000Z',
              },
            ])
          }
          className="p-1.5 rounded-lg bg-[#0e172e] hover:bg-[#152347] text-slate-400 hover:text-white transition-all"
          title="Reset Conversation"
        >
          <RotateCw className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Messages Thread */}
      <div className="flex-1 overflow-y-auto py-3 space-y-3.5 pr-1">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex items-start gap-2.5 ${
              msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'
            }`}
          >
            {/* Avatar */}
            <div
              className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 text-xs ${
                msg.role === 'user'
                  ? 'bg-blue-600 text-white font-bold'
                  : 'bg-gradient-to-br from-indigo-700 to-purple-900 text-indigo-200 border border-indigo-500/30'
              }`}
            >
              {msg.role === 'user' ? <User className="w-3.5 h-3.5" /> : <Cpu className="w-3.5 h-3.5" />}
            </div>

            {/* Bubble */}
            <div
              className={`max-w-[85%] rounded-xl p-3 text-xs leading-relaxed space-y-2 ${
                msg.role === 'user'
                  ? 'bg-blue-600 text-white shadow-md'
                  : 'bg-[#0d162d] border border-[#1b2b4e] text-slate-200 shadow-lg'
              }`}
            >
              {/* Message text */}
              <div className="whitespace-pre-wrap font-sans">
                {msg.content}
              </div>

              {/* Tool Execution Cards */}
              {msg.toolCalls && msg.toolCalls.length > 0 && (
                <div className="pt-2 border-t border-[#1a294b] space-y-1.5 font-mono">
                  <span className="text-[10px] text-slate-400 uppercase tracking-wider block">
                    Real Backend MCP Methods Executed:
                  </span>
                  {msg.toolCalls.map((tc, idx) => {
                    const toolKey = `${msg.id}-tool-${idx}`;
                    const isExpanded = expandedToolIndex === toolKey;
                    return (
                      <div
                        key={toolKey}
                        className="rounded-lg bg-[#070c1b] border border-[#152345] p-2 space-y-1 text-[11px]"
                      >
                        <div
                          onClick={() =>
                            setExpandedToolIndex(isExpanded ? null : toolKey)
                          }
                          className="flex items-center justify-between cursor-pointer"
                        >
                          <div className="flex items-center gap-1.5">
                            <Terminal className="w-3 h-3 text-emerald-400" />
                            <span className="font-bold text-emerald-300">
                              {tc.toolName}()
                            </span>
                            <span className="text-[9px] px-1.5 py-0.2 rounded bg-indigo-950 text-indigo-400 border border-indigo-800">
                              {tc.viaMCP ? 'Graftcode Gateway' : 'ResQFlow MCP'}
                            </span>
                          </div>
                          {isExpanded ? (
                            <ChevronUp className="w-3 h-3 text-slate-400" />
                          ) : (
                            <ChevronDown className="w-3 h-3 text-slate-400" />
                          )}
                        </div>

                        {isExpanded && (
                          <div className="pt-1.5 space-y-1 text-[10px] border-t border-[#121c33] text-slate-400">
                            <div>
                              <span className="text-slate-500">Arguments:</span>{' '}
                              <code className="text-cyan-300">
                                {JSON.stringify(tc.arguments)}
                              </code>
                            </div>
                            <div>
                              <span className="text-slate-500">Result:</span>{' '}
                              <pre className="text-slate-300 bg-[#040813] p-1.5 rounded overflow-x-auto text-[9px] max-h-24">
                                {JSON.stringify(tc.result, null, 2)}
                              </pre>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              <span className="text-[9px] text-slate-500 block font-mono" suppressHydrationWarning>
                {new Date(msg.timestamp).toLocaleTimeString()}
              </span>
            </div>
          </div>
        ))}

        {isLoading && (
          <div className="flex items-center gap-2 p-2 rounded-lg bg-[#0d162d] border border-[#1b2b4e] text-slate-300 text-xs font-mono max-w-[260px] animate-pulse">
            <Cpu className="w-3.5 h-3.5 text-cyan-400 animate-spin" />
            <span>Invoking MCP Tool over Gateway...</span>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Quick Prompts Bar */}
      <div className="pt-2 pb-2 border-t border-[#14203b] overflow-x-auto flex items-center gap-1.5 no-scrollbar">
        {quickPrompts.map((p, idx) => (
          <button
            key={idx}
            disabled={isLoading}
            onClick={() => handleSend(p.query)}
            className="px-2.5 py-1 rounded-full bg-[#0d162d] hover:bg-[#142347] border border-[#192b52] hover:border-blue-500/50 text-[10px] font-mono text-slate-300 hover:text-white whitespace-nowrap transition-all"
          >
            {p.label}
          </button>
        ))}
      </div>

      {/* Input Form */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSend();
        }}
        className="flex items-center gap-2 pt-1"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Issue tactical instruction (e.g. 'Prioritize INC-2026-081 to critical', 'Dispatch unit')..."
          disabled={isLoading}
          className="flex-1 px-3.5 py-2 rounded-lg bg-[#0c1427] border border-[#1d2d52] text-slate-200 placeholder-slate-500 text-xs focus:outline-none focus:border-blue-500 font-sans"
        />
        <button
          type="submit"
          disabled={!input.trim() || isLoading}
          className="p-2 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white transition-all shadow-md"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
}
