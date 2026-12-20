import { Edit3, Save } from 'lucide-react';
import React, { useState } from 'react';
import { ArchitectureDiagram } from '../components/ArchitectureDiagram';
import { useEnergy } from '../context/EnergyContext';

const TEAM_MEMBERS = [
  { name: 'Sakshi', usn: '4SN24AI039' },
  { name: 'Jyoti S B', usn: '4SN24AI015' },
  { name: 'Vaibhavi', usn: '4SN24AI043' },
  { name: 'Megha', usn: '4SN24AI022' },
];

const OBJECTIVES = [
  'Monitor household electricity consumption.',
  'Calculate individual appliance power and energy consumption.',
  'Identify the highest-consuming household appliances.',
  'Detect abnormal appliance consumption using Isolation Forest.',
  'Classify known consumption patterns using Random Forest or XGBoost.',
  'Explain anomalies using Explainable AI.',
  'Estimate household electricity bills.',
  'Calculate excess energy consumption.',
  'Identify opportunities to reduce electricity wastage.',
];

const METHODOLOGY = [
  'Household electricity data acquisition.',
  'CSV dataset preprocessing.',
  'Appliance identification and column mapping.',
  'Feature engineering.',
  'Appliance-wise power and energy calculations.',
  'Machine learning anomaly detection.',
  'Explainable AI.',
  'Electricity cost and excess consumption estimation.',
  'Dashboard and alert generation.',
];

const RESEARCH_GAP = [
  'Traditional electricity monitoring often reports only total household consumption.',
  'Users may not know which individual appliances contribute most to their electricity bills.',
  'Abnormal appliance consumption is not always identified.',
  'Machine learning anomaly detection can be difficult for users to interpret.',
  'Many systems do not combine appliance-wise energy analysis with cost estimation.',
  'Real-world appliance-level validation remains important.',
];

export const AboutProjectPage: React.FC = () => {
  const { literatureReferences, updateLiteratureReference, showToast } = useEnergy();
  const [editingSlot, setEditingSlot] = useState<number | null>(null);

  return (
    <div className="flex flex-col gap-8">
      {/* Project Header */}
      <section className="surface-panel rounded-2xl p-6 sm:p-8 flex flex-col gap-4">
        <div className="text-xs font-medium text-[var(--accent-cyan)]">
          Department of Artificial Intelligence and Machine Learning
        </div>
        <h2 className="font-display text-2xl sm:text-3xl font-bold text-[var(--text-primary)] leading-tight">
          PowerLoss AI
        </h2>
        <p className="text-base text-[var(--text-secondary)] max-w-3xl leading-relaxed">
          An Intelligent AI-Based Household Appliance Power Consumption, Anomaly Detection and Energy Wastage Monitoring System.
        </p>
        <div className="pt-3 hairline-t flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-[var(--text-secondary)]">
          <span>
            <strong className="text-[var(--text-primary)]">Institution:</strong> Srinivas Institute of Technology, Mangalore
          </span>
          <span>
            <strong className="text-[var(--text-primary)]">Project Guide:</strong> Nivin K S, Department of AIML
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2">
          {TEAM_MEMBERS.map((member) => (
            <div key={member.usn} className="surface-elevated rounded-xl px-4 py-3">
              <div className="text-sm font-semibold text-[var(--text-primary)]">{member.name}</div>
              <div className="font-mono-data text-xs text-[var(--text-muted)] mt-0.5">
                {member.usn}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Interactive System Architecture */}
      <section className="flex flex-col gap-4">
        <div>
          <h3 className="font-display text-xl font-semibold text-[var(--text-primary)]">
            Data Flow & System Architecture
          </h3>
          <p className="text-sm text-[var(--text-secondary)] mt-0.5">
            Select any pipeline stage to inspect its role and output.
          </p>
        </div>
        <ArchitectureDiagram />
      </section>

      {/* Objectives, Methodology, Research Gap */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="surface-panel rounded-xl p-6 flex flex-col gap-3">
          <h3 className="font-display text-base font-semibold text-[var(--text-primary)]">
            Project Objectives
          </h3>
          <ol className="flex flex-col gap-2 text-sm text-[var(--text-secondary)] list-decimal pl-5 leading-relaxed">
            {OBJECTIVES.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ol>
        </div>

        <div className="surface-panel rounded-xl p-6 flex flex-col gap-3">
          <h3 className="font-display text-base font-semibold text-[var(--text-primary)]">
            Methodology
          </h3>
          <ol className="flex flex-col gap-2 text-sm text-[var(--text-secondary)] list-decimal pl-5 leading-relaxed">
            {METHODOLOGY.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ol>
        </div>

        <div className="surface-panel rounded-xl p-6 flex flex-col gap-3">
          <h3 className="font-display text-base font-semibold text-[var(--text-primary)]">
            Research Gap
          </h3>
          <ul className="flex flex-col gap-2 text-sm text-[var(--text-secondary)] list-disc pl-5 leading-relaxed">
            {RESEARCH_GAP.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
      </section>

      {/* Literature Review — Honest 8 slots (no fabricated citations) */}
      <section className="surface-panel rounded-xl p-6 flex flex-col gap-4">
        <div>
          <h3 className="font-display text-xl font-semibold text-[var(--text-primary)]">
            Literature Review (8 Reference Slots)
          </h3>
          <p className="text-sm text-[var(--text-secondary)] mt-1 leading-relaxed">
            To preserve academic integrity, PowerLoss AI does not invent research papers. The original project presentation containing the eight exact citations was not attached in this session—add or edit your exact eight references below and they will persist locally in the browser.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {literatureReferences.map((ref) => {
            const isEditing = editingSlot === ref.slot;
            return (
              <div key={ref.slot} className="surface-elevated rounded-xl p-4 flex flex-col gap-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono-data text-xs font-semibold text-[var(--accent-cyan)]">
                    Reference [{ref.slot}]
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      if (isEditing) {
                        setEditingSlot(null);
                        showToast(`Saved Reference [${ref.slot}].`);
                      } else {
                        setEditingSlot(ref.slot);
                      }
                    }}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  >
                    {isEditing ? (
                      <>
                        <Save className="w-3.5 h-3.5 text-[var(--accent-cyan)]" />
                        <span>Done</span>
                      </>
                    ) : (
                      <>
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>{ref.isConfigured ? 'Edit' : 'Add exact citation'}</span>
                      </>
                    )}
                  </button>
                </div>

                {isEditing ? (
                  <div className="flex flex-col gap-2 text-xs">
                    <input
                      value={ref.title}
                      onChange={(e) =>
                        updateLiteratureReference(ref.slot, { title: e.target.value })
                      }
                      placeholder="Exact paper title"
                      className="rounded px-2.5 py-1.5 bg-[var(--bg-panel)] text-[var(--text-primary)]"
                    />
                    <input
                      value={ref.authors}
                      onChange={(e) =>
                        updateLiteratureReference(ref.slot, { authors: e.target.value })
                      }
                      placeholder="Author names"
                      className="rounded px-2.5 py-1.5 bg-[var(--bg-panel)] text-[var(--text-primary)]"
                    />
                    <div className="grid grid-cols-3 gap-2">
                      <input
                        value={ref.publication}
                        onChange={(e) =>
                          updateLiteratureReference(ref.slot, { publication: e.target.value })
                        }
                        placeholder="Journal / Conference"
                        className="col-span-2 rounded px-2.5 py-1.5 bg-[var(--bg-panel)] text-[var(--text-primary)]"
                      />
                      <input
                        value={ref.year}
                        onChange={(e) =>
                          updateLiteratureReference(ref.slot, { year: e.target.value })
                        }
                        placeholder="Year"
                        className="rounded px-2.5 py-1.5 bg-[var(--bg-panel)] font-mono-data text-[var(--text-primary)]"
                      />
                    </div>
                    <textarea
                      rows={2}
                      value={ref.citation}
                      onChange={(e) =>
                        updateLiteratureReference(ref.slot, { citation: e.target.value })
                      }
                      placeholder="Full IEEE/APA citation (optional)"
                      className="rounded px-2.5 py-1.5 bg-[var(--bg-panel)] text-[var(--text-primary)]"
                    />
                  </div>
                ) : ref.isConfigured ? (
                  <div className="text-xs leading-relaxed">
                    {ref.title && (
                      <div className="font-semibold text-[var(--text-primary)]">{ref.title}</div>
                    )}
                    {(ref.authors || ref.publication || ref.year) && (
                      <div className="text-[var(--text-secondary)] mt-0.5">
                        {[ref.authors, ref.publication, ref.year].filter(Boolean).join(' · ')}
                      </div>
                    )}
                    {ref.citation && (
                      <div className="text-[var(--text-muted)] mt-1">{ref.citation}</div>
                    )}
                  </div>
                ) : (
                  <p className="text-xs text-[var(--text-muted)] italic">
                    Awaiting exact citation from the original project presentation.
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
