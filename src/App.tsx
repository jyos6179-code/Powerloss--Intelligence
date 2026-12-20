/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from './components/AppShell';
import { EnergyProvider } from './context/EnergyContext';
import { AboutProjectPage } from './pages/AboutProjectPage';
import { AlertManagementPage } from './pages/AlertManagementPage';
import { AnomalyDetectionPage } from './pages/AnomalyDetectionPage';
import { ApplianceMonitoringPage } from './pages/ApplianceMonitoringPage';
import { DashboardPage } from './pages/DashboardPage';
import { DatasetUploadPage } from './pages/DatasetUploadPage';
import { EnergyAnalyticsPage } from './pages/EnergyAnalyticsPage';
import { ExplainableAIPage } from './pages/ExplainableAIPage';
import { LandingPage } from './pages/LandingPage';
import { LiveMonitoringPage } from './pages/LiveMonitoringPage';
import { ReportsPage } from './pages/ReportsPage';
import { SettingsPage } from './pages/SettingsPage';

export default function App() {
  return (
    <EnergyProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route element={<AppShell />}>
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/appliances" element={<ApplianceMonitoringPage />} />
            <Route path="/live" element={<LiveMonitoringPage />} />
            <Route path="/anomaly-detection" element={<AnomalyDetectionPage />} />
            <Route path="/explainable-ai" element={<ExplainableAIPage />} />
            <Route path="/analytics" element={<EnergyAnalyticsPage />} />
            <Route path="/upload" element={<DatasetUploadPage />} />
            <Route path="/alerts" element={<AlertManagementPage />} />
            <Route path="/reports" element={<ReportsPage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="/about" element={<AboutProjectPage />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </EnergyProvider>
  );
}
