import {
  Activity,
  BarChart3,
  Bell,
  BookOpen,
  Cpu,
  FileText,
  Gauge,
  LayoutDashboard,
  Lightbulb,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  Upload,
  X,
} from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { useEnergy } from '../context/EnergyContext';
import { Logo } from './Logo';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/appliances', label: 'Appliances', icon: Cpu },
  { to: '/live', label: 'Live Monitoring', icon: Activity },
  { to: '/anomaly-detection', label: 'Anomaly Detection', icon: Gauge },
  { to: '/explainable-ai', label: 'Explainable AI', icon: Lightbulb },
  { to: '/analytics', label: 'Energy Analytics', icon: BarChart3 },
  { to: '/upload', label: 'Dataset Upload', icon: Upload },
  { to: '/alerts', label: 'Alert Management', icon: Bell },
  { to: '/reports', label: 'Reports', icon: FileText },
  { to: '/settings', label: 'Settings', icon: Settings },
  { to: '/about', label: 'About Project', icon: BookOpen },
];

export const AppShell: React.FC = () => {
  const {
    dataMode,
    setDataMode,
    uploadedDataset,
    isMonitoring,
    unreadAlertCount,
    settings,
    toastMessage,
  } = useEnergy();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [clockText, setClockText] = useState(() =>
    new Date().toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }),
  );
  const location = useLocation();

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const id = window.setInterval(() => {
      setClockText(
        new Date().toLocaleString('en-IN', {
          day: '2-digit',
          month: 'short',
          hour: '2-digit',
          minute: '2-digit',
          hour12: false,
        }),
      );
    }, 30000);
    return () => window.clearInterval(id);
  }, []);

  const currentNav = NAV_ITEMS.find((item) => location.pathname.startsWith(item.to));
  const pageTitle = currentNav?.label ?? 'Workspace';

  const renderNavLinks = (collapsed: boolean) => (
    <nav className="flex flex-col gap-1 px-2.5 py-3 flex-1 overflow-y-auto" aria-label="Main navigation">
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            key={item.to}
            to={item.to}
            title={collapsed ? item.label : undefined}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-lg text-[13.5px] font-medium transition-colors duration-150 whitespace-nowrap ${
                collapsed ? 'justify-center px-0' : ''
              } ${
                isActive
                  ? 'bg-[var(--accent-cyan-soft)] text-[var(--accent-cyan)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-panel-elevated)]'
              }`
            }
          >
            <Icon className="w-[18px] h-[18px] shrink-0" />
            {!collapsed && (
              <span className="flex-1 truncate">{item.label}</span>
            )}
            {!collapsed && item.to === '/alerts' && unreadAlertCount > 0 && (
              <span className="font-mono-data text-xs font-semibold text-red-500 dark:text-red-400 shrink-0">
                {unreadAlertCount}
              </span>
            )}
          </NavLink>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen flex bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {/* Desktop collapsible sidebar */}
      <aside
        className={`hidden lg:flex flex-col shrink-0 bg-[var(--bg-panel)] hairline-r transition-[width] duration-200 sticky top-0 h-screen ${
          sidebarCollapsed ? 'w-[72px]' : 'w-[252px]'
        }`}
      >
        <div
          className={`h-16 flex items-center hairline-b shrink-0 ${
            sidebarCollapsed ? 'justify-center px-2' : 'justify-between px-4'
          }`}
        >
          <Link to="/" aria-label="PowerLoss AI Home">
            <Logo compact={sidebarCollapsed} />
          </Link>
          {!sidebarCollapsed && (
            <button
              type="button"
              onClick={() => setSidebarCollapsed(true)}
              aria-label="Collapse sidebar"
              className="p-1.5 rounded-md text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-panel-elevated)] transition-colors"
            >
              <PanelLeftClose className="w-4 h-4" />
            </button>
          )}
        </div>

        {sidebarCollapsed && (
          <div className="flex justify-center pt-2.5">
            <button
              type="button"
              onClick={() => setSidebarCollapsed(false)}
              aria-label="Expand sidebar"
              className="p-1.5 rounded-md text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-panel-elevated)] transition-colors"
            >
              <PanelLeftOpen className="w-4 h-4" />
            </button>
          </div>
        )}

        {renderNavLinks(sidebarCollapsed)}

        {!sidebarCollapsed && (
          <div className="px-4 py-3.5 hairline-t text-xs text-[var(--text-muted)] flex flex-col gap-1">
            <span className="font-medium text-[var(--text-secondary)] truncate">
              {settings.householdName}
            </span>
            <span className="font-mono-data">Tariff: ₹{settings.tariffInrPerKwh}/kWh</span>
          </div>
        )}
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/60"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative w-[264px] max-w-[82vw] bg-[var(--bg-panel)] h-full flex flex-col shadow-2xl z-10">
            <div className="h-16 px-4 flex items-center justify-between hairline-b">
              <Link to="/">
                <Logo />
              </Link>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="p-2 rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-panel-elevated)]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {renderNavLinks(false)}
          </aside>
        </div>
      )}

      {/* Main viewport column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top workspace header */}
        <header className="h-16 px-4 lg:px-7 bg-[var(--bg-panel)] hairline-b sticky top-0 z-30 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-panel-elevated)] shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="font-display text-base sm:text-lg font-semibold text-[var(--text-primary)] truncate">
              {pageTitle}
            </h1>
            <span className="hidden md:inline text-[var(--text-muted)]" aria-hidden="true">
              ·
            </span>
            <span className="hidden md:inline text-xs text-[var(--text-secondary)] whitespace-nowrap shrink-0">
              {isMonitoring ? 'Simulation running' : 'Simulation paused'}
            </span>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            <span className="hidden xl:inline font-mono-data text-xs text-[var(--text-muted)] whitespace-nowrap">
              {clockText}
            </span>
            <Link
              to="/alerts"
              aria-label="Open Alert Management"
              className="relative inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors whitespace-nowrap shrink-0"
            >
              <Bell className="w-[18px] h-[18px]" />
              {unreadAlertCount > 0 && (
                <span className="font-mono-data text-xs font-semibold text-red-500 dark:text-red-400">
                  {unreadAlertCount}
                </span>
              )}
            </Link>
            <Link
              to="/settings"
              className="hidden sm:inline-flex items-center justify-center px-3 py-1.5 rounded-lg text-xs font-medium surface-elevated text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors whitespace-nowrap shrink-0"
            >
              Profile
            </Link>
          </div>
        </header>

        {/* Permanent visible data-source notice */}
        <div className="px-4 lg:px-7 py-2 bg-[var(--bg-panel-elevated)] hairline-b flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 text-[var(--text-secondary)] min-w-0">
            {dataMode === 'demo' ? (
              <span className="font-medium text-amber-600 dark:text-amber-400 tracking-wide">
                DEMO DATA – NOT CONNECTED TO PHYSICAL SENSORS
              </span>
            ) : (
              <span className="font-medium text-[var(--accent-cyan)] truncate">
                UPLOADED DATASET: {uploadedDataset?.fileName ?? 'Custom CSV'} ({uploadedDataset?.validRecords ?? 0} readings)
              </span>
            )}
          </div>
          {uploadedDataset && (
            <button
              type="button"
              onClick={() => setDataMode(dataMode === 'demo' ? 'uploaded' : 'demo')}
              className="text-xs font-medium text-[var(--accent-cyan)] hover:underline whitespace-nowrap shrink-0"
            >
              {dataMode === 'demo' ? 'Switch to uploaded CSV' : 'Switch to demo data'}
            </button>
          )}
        </div>

        {/* Route view content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-7 max-w-[1440px] w-full mx-auto">
          <Outlet />
        </main>

        {/* Toast confirmation banner */}
        {toastMessage && (
          <div
            role="status"
            className="fixed bottom-5 right-5 z-50 rounded-lg bg-[#071426] border border-[var(--accent-cyan)] text-[#F1F5F9] px-4 py-3 shadow-2xl text-sm max-w-sm"
          >
            {toastMessage}
          </div>
        )}
      </div>
    </div>
  );
};
