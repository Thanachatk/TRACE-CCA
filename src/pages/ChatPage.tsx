import React from 'react';
import { ShieldAlert, ShieldCheck } from 'lucide-react';
import { ChatCitation, Language, PathologyCase } from '../types/onco';
import { ChatPanel } from '../components/chat/ChatPanel';
import { ClinicianRole } from '../components/layout/AppShell';
import { cn } from '../lib/utils';

interface ChatPageProps {
  cases: PathologyCase[];
  activeCase: PathologyCase;
  onSelectCase: (caseId: string) => void;
  onCitationClick: (citation: ChatCitation) => void;
  lang: Language;
  role: ClinicianRole;
}

export function ChatPage({
  cases,
  activeCase,
  onSelectCase,
  onCitationClick,
  lang,
  role,
}: ChatPageProps) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 h-[calc(100vh-116px)] min-h-[560px]">
      {/* Left Case Context Rail */}
      <div className="lg:col-span-3 bg-white rounded-2xl border border-slate-200 overflow-hidden flex flex-col">
        <div className="px-4 py-3 border-b border-slate-100">
          <h3 className="text-xs font-semibold text-slate-900">
            {lang === 'th' ? 'เลือกเคสอ้างอิงบทสนทนา' : 'Select Case Context'}
          </h3>
          <p className="text-[11px] text-slate-500 mt-0.5">
            {lang === 'th'
              ? 'ผู้ช่วยจะตอบเฉพาะหลักฐานในเคสที่เลือกเท่านั้น'
              : 'Responses are strictly grounded to the active case.'}
          </p>
        </div>

        <div className="flex-1 overflow-y-auto p-2.5 space-y-1.5">
          {cases.map((c) => {
            const active = c.id === activeCase.id;
            const isAbstain = !c.quality.isSufficient;
            return (
              <button
                key={c.id}
                onClick={() => onSelectCase(c.id)}
                className={cn(
                  'w-full flex items-center gap-2.5 p-2.5 rounded-xl border text-left transition-all cursor-pointer',
                  active
                    ? 'bg-teal-50/70 border-teal-500 ring-1 ring-teal-500/20'
                    : isAbstain
                    ? 'bg-slate-50 border-slate-300 border-dashed hover:bg-slate-100'
                    : 'bg-white border-slate-200 hover:bg-slate-50'
                )}
              >
                <img
                  src={c.imageUrl}
                  alt={c.id}
                  className="w-10 h-10 rounded-lg object-cover border border-slate-200 shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-mono text-[11px] font-semibold text-slate-900 truncate">
                      {c.id}
                    </span>
                    {isAbstain ? (
                      <ShieldAlert className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                    ) : (
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    )}
                  </div>
                  <p className="text-[11px] text-slate-500 truncate">
                    {lang === 'th' ? c.organLabelTh : c.organLabelEn}
                  </p>
                  <p className="text-[10px] text-slate-400 truncate">
                    QC {c.quality.overallScore}/100 · ±{c.epistemicUncertainty}%
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Right Full Chat Panel */}
      <div className="lg:col-span-9 rounded-2xl border border-slate-200 overflow-hidden shadow-xs flex flex-col">
        <ChatPanel
          activeCase={activeCase}
          lang={lang}
          defaultMode={role === 'nurse' ? 'plain' : 'clinical'}
          onCitationClick={onCitationClick}
        />
      </div>
    </div>
  );
}
