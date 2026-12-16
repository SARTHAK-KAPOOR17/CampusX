// client/src/components/HealthCard.jsx
import React from 'react';
import { StatusBadge } from './StatusBadge';
import { Server, Database, Cpu, Clock, RefreshCw } from 'lucide-react';

export const HealthCard = ({ serverHealth, aiHealth, loading, onRefresh, lastChecked }) => {
  return (
    <div className="bg-cx-surface-raised/80 backdrop-blur rounded-2xl border border-cx-border/80 p-6 shadow-xl">
      <div className="flex items-center justify-between pb-4 border-b border-cx-border/60">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20">
            <Server className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-bold text-lg text-cx-text">System Health & Telemetry</h3>
            <p className="text-xs text-cx-text-muted">Live heartbeat of CampusX containerized services</p>
          </div>
        </div>

        <button
          onClick={onRefresh}
          disabled={loading}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cx-border/60 hover:bg-cx-border text-xs font-medium text-cx-text border border-cx-border transition disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          {loading ? 'Probing...' : 'Refresh'}
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-5">
        {/* Express Server Health */}
        <div className="p-4 rounded-xl bg-cx-surface/60 border border-cx-border/50 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-cx-text-muted flex items-center gap-1.5">
                <Server className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                Express API
              </span>
              <StatusBadge status={serverHealth?.status} />
            </div>
            <p className="text-sm font-medium text-cx-text">
              {serverHealth?.service || 'campusx-server'}
            </p>
            <div className="mt-2 space-y-1 text-xs text-cx-text-muted">
              <p className="flex justify-between">
                <span>Uptime:</span>
                <span className="font-mono text-cx-text-muted">
                  {serverHealth?.uptime ? `${Math.floor(serverHealth.uptime)}s` : 'N/A'}
                </span>
              </p>
              <p className="flex justify-between">
                <span>Environment:</span>
                <span className="font-mono text-cx-text-muted">
                  {serverHealth?.environment || 'development'}
                </span>
              </p>
            </div>
          </div>
          <div className="mt-3 pt-2 border-t border-cx-border text-[11px] text-cx-text-muted">
            Endpoint: <code className="text-blue-600 dark:text-blue-400">/api/health</code>
          </div>
        </div>

        {/* PostgreSQL / Prisma Health */}
        <div className="p-4 rounded-xl bg-cx-surface/60 border border-cx-border/50 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-cx-text-muted flex items-center gap-1.5">
                <Database className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                PostgreSQL DB
              </span>
              <StatusBadge status={serverHealth?.database?.status} />
            </div>
            <p className="text-sm font-medium text-cx-text">Prisma ORM Client</p>
            <div className="mt-2 space-y-1 text-xs text-cx-text-muted">
              <p className="flex justify-between">
                <span>Query Latency:</span>
                <span className="font-mono text-cx-text-muted">
                  {serverHealth?.database?.latencyMs != null
                    ? `${serverHealth.database.latencyMs}ms`
                    : 'N/A'}
                </span>
              </p>
              <p className="flex justify-between">
                <span>Dialect:</span>
                <span className="font-mono text-cx-text-muted">PostgreSQL 16</span>
              </p>
            </div>
          </div>
          <div className="mt-3 pt-2 border-t border-cx-border text-[11px] text-cx-text-muted">
            Schema: <code className="text-indigo-600 dark:text-indigo-400">users</code> (Placeholder Model)
          </div>
        </div>

        {/* FastAPI AI Service Health */}
        <div className="p-4 rounded-xl bg-cx-surface/60 border border-cx-border/50 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-cx-text-muted flex items-center gap-1.5">
                <Cpu className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" />
                FastAPI AI Service
              </span>
              <StatusBadge status={aiHealth?.status} />
            </div>
            <p className="text-sm font-medium text-cx-text">
              {aiHealth?.service || 'campusx-ai-service'}
            </p>
            <div className="mt-2 space-y-1 text-xs text-cx-text-muted">
              <p className="flex justify-between">
                <span>Status:</span>
                <span className="font-mono text-cx-text-muted">
                  {aiHealth?.status || 'offline'}
                </span>
              </p>
              <p className="flex justify-between">
                <span>Version:</span>
                <span className="font-mono text-cx-text-muted">{aiHealth?.version || '1.0.0'}</span>
              </p>
            </div>
          </div>
          <div className="mt-3 pt-2 border-t border-cx-border text-[11px] text-cx-text-muted">
            Endpoint: <code className="text-purple-600 dark:text-purple-400">:8000/health</code>
          </div>
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between text-xs text-cx-text-muted">
        <span className="flex items-center gap-1.5">
          <Clock className="w-3.5 h-3.5 text-cx-text-muted" />
          Last telemetry heartbeat: {lastChecked || 'Just now'}
        </span>
        <span className="text-cx-text-muted">
          All health checks strictly conform to standard JSON schema
        </span>
      </div>
    </div>
  );
};
