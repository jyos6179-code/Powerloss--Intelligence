import { Bell, CheckCheck, Search, Trash2 } from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { EmptyState } from '../components/EmptyState';
import { StatusLabel } from '../components/StatusLabel';
import { useEnergy } from '../context/EnergyContext';
import type { AlertSeverity } from '../types/energy';
import { formatDateTime } from '../utils/formatters';

export const AlertManagementPage: React.FC = () => {
  const {
    alerts,
    appliances,
    updateAlertStatus,
    markAllAlertsReviewed,
    clearResolvedAlerts,
  } = useEnergy();

  const [severityFilter, setSeverityFilter] = useState<'all' | AlertSeverity>('all');
  const [applianceFilter, setApplianceFilter] = useState<string>('all');
  const [query, setQuery] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    return alerts.filter((a) => {
      if (severityFilter !== 'all' && a.severity !== severityFilter) return false;
      if (applianceFilter !== 'all' && a.applianceId !== applianceFilter) return false;
      if (query.trim()) {
        const q = query.toLowerCase();
        const hay = `${a.id} ${a.applianceName} ${a.parameter} ${a.explanation}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [alerts, severityFilter, applianceFilter, query]);

  const openCount = alerts.filter((a) => a.status === 'open').length;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl sm:text-2xl font-semibold text-[var(--text-primary)]">
            Alert Management
          </h2>
          <p className="text-sm text-[var(--text-secondary)] mt-0.5">
            {openCount} open alert(s) · {alerts.length} total recorded
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={markAllAlertsReviewed}
            disabled={openCount === 0}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium surface-panel hover:border-[var(--border-strong)] disabled:opacity-45 whitespace-nowrap shrink-0"
          >
            <CheckCheck className="w-3.5 h-3.5 text-[var(--accent-cyan)]" />
            <span>Mark All Reviewed</span>
          </button>
          <button
            type="button"
            onClick={clearResolvedAlerts}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium surface-panel hover:border-[var(--border-strong)] whitespace-nowrap shrink-0"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clear Resolved</span>
          </button>
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="surface-panel rounded-xl p-4 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search alert ID, appliance, or parameter..."
            className="w-full pl-9 pr-3 py-2 rounded-lg text-xs surface-elevated text-[var(--text-primary)]"
          />
        </div>

        <div className="flex items-center p-1 rounded-lg bg-[var(--bg-panel-elevated)]">
          {(['all', 'critical', 'warning', 'info'] as const).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setSeverityFilter(s)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium capitalize transition-colors whitespace-nowrap shrink-0 ${
                severityFilter === s
                  ? 'bg-[var(--bg-panel)] text-[var(--accent-cyan)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {s}
            </button>
          ))}
        </div>

        <select
          value={applianceFilter}
          onChange={(e) => setApplianceFilter(e.target.value)}
          aria-label="Filter by appliance"
          className="rounded-lg px-3 py-2 text-xs surface-elevated text-[var(--text-primary)]"
        >
          <option value="all">All appliances</option>
          {appliances.map((a) => (
            <option key={a.id} value={a.id}>
              {a.name}
            </option>
          ))}
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<Bell className="w-6 h-6" />}
          title="No alerts match the selected filters"
          description="Run Isolation Forest anomaly detection or adjust the severity/appliance filters to view recorded alerts."
          actionLabel="Open Anomaly Detection"
          actionTo="/anomaly-detection"
        />
      ) : (
        <div className="flex flex-col gap-3">
          {filtered.map((alert) => {
            const isExpanded = expandedId === alert.id;
            return (
              <div key={alert.id} className="surface-panel rounded-xl p-5 flex flex-col gap-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-3 flex-wrap">
                      <StatusLabel status={alert.severity} compact />
                      <span className="font-mono-data text-xs text-[var(--text-muted)]">
                        {alert.id}
                      </span>
                      <span className="text-xs text-[var(--text-muted)]">
                        · {formatDateTime(alert.timestamp)}
                      </span>
                      <span className="text-xs font-medium capitalize text-[var(--text-secondary)]">
                        · Status: {alert.status}
                      </span>
                    </div>
                    <h4 className="font-display text-base font-semibold text-[var(--text-primary)] mt-1.5">
                      {alert.applianceName} — {alert.parameter}
                    </h4>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {alert.status === 'open' && (
                      <button
                        type="button"
                        onClick={() => updateAlertStatus(alert.id, 'reviewed')}
                        className="px-3 py-1.5 rounded-lg text-xs font-medium surface-elevated hover:border-[var(--border-strong)]"
                      >
                        Mark Reviewed
                      </button>
                    )}
                    {alert.status !== 'resolved' && (
                      <button
                        type="button"
                        onClick={() => updateAlertStatus(alert.id, 'resolved')}
                        className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-500/15 text-emerald-500 hover:bg-emerald-500/25"
                      >
                        Resolve
                      </button>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs pt-2 hairline-t">
                  <div>
                    <span className="text-[var(--text-muted)]">Observed: </span>
                    <span className="font-mono-data font-medium text-[var(--text-primary)]">
                      {alert.observedValue}
                    </span>
                  </div>
                  <div>
                    <span className="text-[var(--text-muted)]">Expected: </span>
                    <span className="font-mono-data text-[var(--text-secondary)]">
                      {alert.expectedValue}
                    </span>
                  </div>
                  <div>
                    <span className="text-[var(--text-muted)]">Anomaly Score: </span>
                    <span className="font-mono-data font-medium text-[var(--accent-cyan)]">
                      {alert.anomalyScore.toFixed(2)}
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => setExpandedId(isExpanded ? null : alert.id)}
                    className="text-[var(--accent-cyan)] hover:underline font-medium"
                  >
                    {isExpanded ? 'Hide explanation' : 'View detailed explanation'}
                  </button>
                  <Link
                    to={`/explainable-ai?id=${alert.applianceId}`}
                    className="text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  >
                    Open in Explainable AI
                  </Link>
                </div>

                {isExpanded && (
                  <div className="pt-3 hairline-t flex flex-col gap-2 text-xs text-[var(--text-secondary)] leading-relaxed">
                    <p>
                      <strong className="text-[var(--text-primary)]">Explanation: </strong>
                      {alert.explanation}
                    </p>
                    <p>
                      <strong className="text-[var(--text-primary)]">Suggested inspection: </strong>
                      {alert.suggestedAction}
                    </p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
