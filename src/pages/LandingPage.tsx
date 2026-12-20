import { motion } from 'framer-motion';
import {
  ArrowRight,
  BarChart3,
  Cpu,
  Gauge,
  Lightbulb,
  Upload,
} from 'lucide-react';
import React from 'react';
import { Link } from 'react-router-dom';
import { ApplianceIcon } from '../components/ApplianceIcon';
import { Logo } from '../components/Logo';
import type { ApplianceIconKey } from '../types/energy';

const HERO_IMAGE = '/src/assets/images/smart_home_energy_hero_1797783664844.jpg';

const FEATURES = [
  {
    icon: Cpu,
    title: 'Smart Appliance Monitoring',
    description:
      'Distinguish instantaneous power (W/kW) from accumulated energy (Wh/kWh) and inspect daily, weekly, and monthly consumption appliance by appliance.',
  },
  {
    icon: Gauge,
    title: 'AI Anomaly Detection',
    description:
      'Run appliance-level Isolation Forest models on uploaded CSV time series or simulated readings to surface unusual energy patterns early.',
  },
  {
    icon: Lightbulb,
    title: 'Explainable AI Insights',
    description:
      'Understand why a reading was flagged through baseline-normalized feature contribution scores and plain-language inspection recommendations.',
  },
  {
    icon: BarChart3,
    title: 'Energy Cost and Savings Estimation',
    description:
      'Compute estimated electricity bills using an editable ₹/kWh tariff and quantify excess energy strictly when valid baseline data exists.',
  },
];

const SUPPORTED_APPLIANCES: { name: string; iconKey: ApplianceIconKey; note: string }[] = [
  { name: 'Air conditioner', iconKey: 'ac', note: 'Cooling load' },
  { name: 'Refrigerator', iconKey: 'refrigerator', note: 'Continuous cycling' },
  { name: 'Washing machine', iconKey: 'washing_machine', note: 'Motor cycle' },
  { name: 'Television', iconKey: 'television', note: 'Active & standby' },
  { name: 'Ceiling fan', iconKey: 'fan', note: 'Daily ventilation' },
  { name: 'Water heater', iconKey: 'water_heater', note: 'Peak heating' },
  { name: 'Microwave oven', iconKey: 'microwave', note: 'Short bursts' },
  { name: 'Electric iron', iconKey: 'iron', note: 'Resistive load' },
  { name: 'Lighting', iconKey: 'lighting', note: 'Evening load' },
  { name: 'Water pump', iconKey: 'water_pump', note: 'Utility motor' },
  { name: 'Computer and laptop', iconKey: 'computer', note: 'Computing load' },
  { name: 'Other household appliances', iconKey: 'other', note: 'Custom CSV map' },
];

export const LandingPage: React.FC = () => {
  return (
    <div className="min-h-screen bg-[#071426] text-[#F1F5F9]">
      {/* Top Bar Contract: Brand | 4-5 concise links | 1 primary CTA */}
      <header className="sticky top-0 z-40 h-16 px-6 lg:px-10 bg-[#071426]/92 backdrop-blur-md border-b border-[rgba(148,163,184,0.14)] flex items-center justify-between gap-8">
        <Link to="/" className="whitespace-nowrap shrink-0">
          <Logo />
        </Link>

        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#A8B9CF]">
          <a href="#features" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
            Features
          </a>
          <a href="#how-it-works" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
            How It Works
          </a>
          <a href="#appliances" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
            Appliances
          </a>
          <Link to="/about" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
            About Project
          </Link>
        </nav>

        <Link
          to="/dashboard"
          className="inline-flex items-center justify-center px-4 py-2 rounded-lg text-sm font-semibold bg-[#19B9E8] text-[#071426] hover:bg-[#38C8F2] transition-colors whitespace-nowrap shrink-0"
        >
          Explore Dashboard
        </Link>
      </header>

      {/* Hero Section */}
      <section className="px-6 lg:px-10 pt-14 pb-20 lg:pt-20 lg:pb-24 max-w-[1320px] mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-6 flex flex-col justify-center gap-6"
          >
            <h1 className="font-display text-[clamp(2.4rem,4.5vw,3.9rem)] font-bold tracking-tight leading-[1.08] text-white">
              PowerLoss <span className="text-[#19B9E8]">AI</span>
            </h1>

            <p className="font-display text-lg sm:text-xl font-medium text-[#CBD5E1] leading-snug max-w-xl">
              An Intelligent AI-Based Household Appliance Power Consumption and Energy Wastage Monitoring System.
            </p>

            <p className="text-[15px] text-[#94A3B8] leading-relaxed max-w-xl">
              Monitor your household electricity consumption intelligently, understand appliance-wise energy usage, identify abnormal consumption, calculate electricity expenses, and discover opportunities to save energy using artificial intelligence and machine learning.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold bg-[#19B9E8] text-[#071426] hover:bg-[#38C8F2] transition-colors whitespace-nowrap shrink-0"
              >
                <span>Explore Dashboard</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/upload"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-medium bg-[#10233F] border border-[rgba(25,185,232,0.3)] text-[#F1F5F9] hover:border-[#19B9E8] transition-colors whitespace-nowrap shrink-0"
              >
                <Upload className="w-4 h-4 text-[#19B9E8]" />
                <span>Upload Dataset</span>
              </Link>
              <a
                href="#how-it-works"
                className="inline-flex items-center gap-1.5 px-3 py-2.5 text-sm font-medium text-[#A8B9CF] hover:text-white transition-colors whitespace-nowrap shrink-0"
              >
                How It Works
              </a>
            </div>
          </motion.div>

          {/* Animated smart home energy hero illustration */}
          <motion.div
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.55, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-6 relative rounded-2xl overflow-hidden bg-[#10233F] border border-[rgba(25,185,232,0.22)] min-h-[300px] lg:min-h-[420px] flex items-center justify-center"
          >
            <img
              src={HERO_IMAGE}
              alt="Isometric smart home illustration showing connected household appliances linked to an AI energy monitoring meter"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover lg:h-full"
            />
            {/* Subtle animated SVG energy telemetry arc overlay */}
            <svg
              viewBox="0 0 640 360"
              className="absolute inset-0 w-full h-full pointer-events-none"
              aria-hidden="true"
            >
              <path
                d="M168 238 C220 205, 275 182, 320 165"
                fill="none"
                stroke="#19B9E8"
                strokeWidth="2"
                strokeDasharray="6 10"
                className="animate-energy-flow"
                opacity="0.7"
              />
              <path
                d="M425 225 C390 200, 355 180, 320 165"
                fill="none"
                stroke="#19B9E8"
                strokeWidth="2"
                strokeDasharray="6 10"
                className="animate-energy-flow"
                opacity="0.7"
              />
              <path
                d="M356 88 C345 118, 332 142, 320 165"
                fill="none"
                stroke="#19B9E8"
                strokeWidth="2"
                strokeDasharray="6 10"
                className="animate-energy-flow"
                opacity="0.6"
              />
            </svg>
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#071426]/90 via-[#071426]/35 to-transparent p-5 flex items-end justify-between gap-4">
              <div className="text-xs text-[#CBD5E1]">
                Interactive Household Telemetry Model · Academic AIML Demonstration
              </div>
            </div>
          </motion.div>
        </div>

        {/* Full-width 4-item capability summary strip */}
        <div
          id="features"
          className="mt-16 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 scroll-mt-24"
        >
          {FEATURES.map((feat) => {
            const Icon = feat.icon;
            return (
              <div
                key={feat.title}
                className="rounded-xl bg-[#10233F] border border-[rgba(148,163,184,0.14)] p-6 flex flex-col gap-3 hover:border-[rgba(25,185,232,0.35)] transition-colors"
              >
                <div className="w-10 h-10 rounded-lg bg-[rgba(25,185,232,0.12)] flex items-center justify-center text-[#19B9E8]">
                  <Icon className="w-5 h-5" />
                </div>
                <h2 className="font-display text-base font-semibold text-white leading-snug">
                  {feat.title}
                </h2>
                <p className="text-sm text-[#94A3B8] leading-relaxed">{feat.description}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Problem & Solution */}
      <section
        id="how-it-works"
        className="px-6 lg:px-10 py-16 border-t border-[rgba(148,163,184,0.12)] max-w-[1320px] mx-auto scroll-mt-20"
      >
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
          <div className="rounded-xl bg-[#10233F] border border-[rgba(148,163,184,0.14)] p-7 flex flex-col gap-3">
            <span className="text-xs font-medium text-[#19B9E8]">Problem statement</span>
            <h2 className="font-display text-2xl font-semibold text-white">
              Aggregate bills hide appliance wastage
            </h2>
            <p className="text-[15px] text-[#A8B9CF] leading-relaxed">
              Households often receive electricity bills without understanding which appliances consume the most electricity. Appliances operating inefficiently, unusual consumption patterns, and unnecessary usage can increase electricity expenses.
            </p>
          </div>

          <div className="rounded-xl bg-[#10233F] border border-[rgba(148,163,184,0.14)] p-7 flex flex-col gap-3">
            <span className="text-xs font-medium text-emerald-400">Solution</span>
            <h2 className="font-display text-2xl font-semibold text-white">
              Explainable appliance-level monitoring
            </h2>
            <p className="text-[15px] text-[#A8B9CF] leading-relaxed">
              PowerLoss AI analyzes household electricity datasets, identifies appliance-wise consumption, detects unusual behaviour, estimates energy costs, and provides understandable recommendations to reduce electricity wastage.
            </p>
          </div>
        </div>
      </section>

      {/* Supported Appliances */}
      <section
        id="appliances"
        className="px-6 lg:px-10 py-16 border-t border-[rgba(148,163,184,0.12)] max-w-[1320px] mx-auto scroll-mt-20"
      >
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-white">
              Supported household appliances
            </h2>
            <p className="text-sm text-[#94A3B8] mt-1.5">
              Monitor built-in appliance profiles or map custom columns from your uploaded CSV dataset.
            </p>
          </div>
          <Link
            to="/appliances"
            className="text-sm font-medium text-[#19B9E8] hover:underline whitespace-nowrap shrink-0"
          >
            Open Appliance Monitoring
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {SUPPORTED_APPLIANCES.map((app) => (
            <Link
              key={app.name}
              to="/appliances"
              className="rounded-xl bg-[#10233F] border border-[rgba(148,163,184,0.12)] px-4 py-4 flex items-center gap-3.5 hover:border-[rgba(25,185,232,0.35)] transition-colors"
            >
              <div className="w-9 h-9 rounded-lg bg-[#071426] flex items-center justify-center text-[#19B9E8] shrink-0">
                <ApplianceIcon iconKey={app.iconKey} className="w-[18px] h-[18px]" />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-medium text-white truncate">{app.name}</div>
                <div className="text-xs text-[#7C93B0] truncate">{app.note}</div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Disclaimer Footer */}
      <footer className="px-6 lg:px-10 py-10 border-t border-[rgba(148,163,184,0.14)] bg-[#050f1d]">
        <div className="max-w-[1320px] mx-auto flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="max-w-2xl">
            <div className="text-xs font-semibold text-[#CBD5E1] mb-1">Educational Disclaimer</div>
            <p className="text-xs text-[#7C93B0] leading-relaxed">
              PowerLoss AI is an educational decision-support and energy-monitoring system. Its results depend on the quality and availability of uploaded data. It does not replace certified electrical protection equipment or professional electrical inspection.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-5 text-xs text-[#94A3B8] shrink-0">
            <Link to="/dashboard" className="hover:text-white transition-colors whitespace-nowrap">
              Dashboard
            </Link>
            <Link to="/upload" className="hover:text-white transition-colors whitespace-nowrap">
              Dataset Upload
            </Link>
            <Link to="/about" className="hover:text-white transition-colors whitespace-nowrap">
              About Project
            </Link>
            <span className="text-[#64748B]">Srinivas Institute of Technology, Mangalore</span>
          </div>
        </div>
      </footer>
    </div>
  );
};
