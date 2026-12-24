import React from 'react';
import {
  ShieldAlert,
  ShieldCheck,
  Clock,
  HeartHandshake,
  AlertTriangle,
  MessageSquareText,
  UploadCloud,
} from 'lucide-react';
import {
  EvidenceReference,
  Language,
  PathologyCase,
  VerificationStatus,
} from '../types/onco';
import { SlideViewer } from '../components/viewer/SlideViewer';
import { InspectorPanel, PillarTab } from '../components/workspace/InspectorPanel';
import { Badge, Button, RiskBadge } from '../components/ui/primitives';
import { cn, formatThaiDate } from '../lib/utils';
import { ClinicianRole } from '../components/layout/AppShell';

interface WorkspacePageProps {
  cases: PathologyCase[];
  activeCase: PathologyCase;
  onSelectCase: (caseId: string) => void;
  selectedRoiId: string;
  onSelectRoi: (roiId: string) => void;
  activeTab: PillarTab;
  onChangeTab: (tab: PillarTab) => void;
  highlightedClaimRoiId: string | null;
  onHoverClaimRoi: (roiId: string | null) => void;
  onOpenCompare: (ref: EvidenceReference) => void;
  onVerifyClaim: (
    claimId: string,
    status: VerificationStatus,
    editedText?: string,
    note?: string
  ) => void;
  onRequestAction: (type: 'rescan' | 'review') => void;
  onOpenChat: () => void;
  onGoToUpload: () => void;
  lang: Language;
  role: ClinicianRole;
}

export function WorkspacePage({
  cases,
  activeCase,
  onSelectCase,
  selectedRoiId,
  onSelectRoi,
  activeTab,
  onChangeTab,
  highlightedClaimRoiId,
  onHoverClaimRoi,
  onOpenCompare,
  onVerifyClaim,
  onRequestAction,
  onOpenChat,
  onGoToUpload,
  lang,
  role,
}: WorkspacePageProps) {
  const selectedRoi = activeCase.rois.find((r) => r.id === selectedRoiId) || activeCase.rois[0];
  const pendingClaims = activeCase.claims.filter((c) => c.status === 'pending').length;

  return (
    <div className="workspace-page space-y-4">
      <div className="workspace-heading">
        <h2>{lang === 'th' ? 'พื้นที่วิเคราะห์มะเร็งท่อน้ำดี' : 'Cholangiocarcinoma workspace'}</h2>
        <p>{lang === 'th' ? 'ตรวจสอบภาพสไลด์และหลักฐานประกอบข้อสรุป' : 'Review slide imagery and evidence behind each finding.'}</p>
      </div>
      {/* Case Switcher Ribbon */}
      <section className="case-picker">
      <h3>{lang === 'th' ? 'เลือกเคส' : 'Select case'}</h3>
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {cases.map((c) => {
          const isActive = c.id === activeCase.id;
          const isAbstain = c.overallStatus === 'abstained';
          return (
            <button
              key={c.id}
              onClick={() => onSelectCase(c.id)}
              className={cn(
                'flex items-center gap-2.5 px-3 py-2 rounded-xl border text-left transition-all cursor-pointer shrink-0',
                isActive
                  ? isAbstain
                    ? 'bg-slate-800 text-white border-slate-900 shadow-sm'
                    : 'bg-white text-slate-900 border-teal-600 shadow-sm ring-1 ring-teal-600/20'
                  : isAbstain
                  ? 'bg-slate-100/90 text-slate-700 border-slate-300 border-dashed hover:bg-slate-200/70'
                  : 'bg-white/80 text-slate-600 border-slate-200 hover:bg-white hover:border-slate-300'
              )}
            >
              <img
                src={c.imageUrl}
                alt={c.id}
                className="w-8 h-8 rounded-lg object-cover border border-black/10 shrink-0"
              />
              <div className="min-w-0 leading-tight">
                <div className="flex items-center gap-1.5">
                  <span className="font-mono text-[11px] font-semibold">{c.id}</span>
                  {c.isUserUploaded && (
                    <span className="px-1 py-0.2 rounded bg-teal-600 text-white text-[9px] font-semibold">
                      NEW
                    </span>
                  )}
                  {isAbstain && (
                    <ShieldAlert
                      className={cn('w-3 h-3', isActive ? 'text-amber-300' : 'text-amber-600')}
                    />
                  )}
                </div>
                <p
                  className={cn(
                    'text-[10px] truncate max-w-[140px]',
                    isActive && isAbstain ? 'text-slate-300' : 'text-slate-500'
                  )}
                >
                  {isAbstain
                    ? lang === 'th' ? 'งดสรุป (คุณภาพต่ำ)' : 'Abstained (Low QC)'
                    : lang === 'th' ? c.organLabelTh : c.organLabelEn}
                </p>
              </div>
            </button>
          );
        })}

        <button
          onClick={onGoToUpload}
          className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-dashed border-slate-300 text-xs font-medium text-slate-600 hover:text-teal-800 hover:border-teal-400 hover:bg-teal-50/40 transition-colors cursor-pointer shrink-0 h-[50px]"
        >
          <UploadCloud className="w-4 h-4" />
          <span>{lang === 'th' ? 'อัปโหลดเพิ่ม' : 'Add Slide'}</span>
        </button>
      </div>

      </section>
      {/* Case Clinical Header Strip */}
      <div className="case-summary bg-white rounded-2xl border border-slate-200/90 px-4 py-3.5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-xs font-semibold text-slate-500">
              {activeCase.patientPseudonym}
            </span>
            <span className="text-slate-300">·</span>
            <span className="text-xs text-slate-600">{activeCase.ageSex}</span>
            <span className="text-slate-300">·</span>
            <span className="text-xs text-slate-600">
              {lang === 'th' ? activeCase.specimenTypeTh : activeCase.specimenTypeEn}
            </span>
            {activeCase.quality.isSufficient ? (
              <Badge variant="low">
                <ShieldCheck className="w-3 h-3" />
                QC {activeCase.quality.overallScore}/100
              </Badge>
            ) : (
              <Badge variant="abstain">
                <ShieldAlert className="w-3 h-3 text-amber-600" />
                QC {activeCase.quality.overallScore}/100 · Abstained
              </Badge>
            )}
            <Badge variant={activeCase.epistemicUncertainty > 15 ? 'moderate' : 'outline'}>
              ±{activeCase.epistemicUncertainty}% {lang === 'th' ? 'ความไม่แน่นอน' : 'uncertainty'}
            </Badge>
          </div>
          <h2 className="text-sm sm:text-[15px] font-semibold text-slate-900">
            {lang === 'th' ? activeCase.primaryFindingTh : activeCase.primaryFindingEn}
          </h2>
          <p className="text-xs text-slate-500 flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span>
              {formatThaiDate(activeCase.receivedDate, lang)} ·{' '}
              {lang === 'th' ? activeCase.clinicalQuestionTh : activeCase.clinicalQuestionEn}
            </span>
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-right">
            <span className="block text-[10px] text-slate-400 uppercase font-medium">
              {lang === 'th' ? 'รอตรวจยืนยัน' : 'Claims Pending'}
            </span>
            <span className="font-mono text-sm font-bold text-slate-900 tabular-nums">
              {pendingClaims} / {activeCase.claims.length}
            </span>
          </div>
          <Button variant="outline" size="sm" onClick={onOpenChat}>
            <MessageSquareText className="w-3.5 h-3.5 text-teal-700" />
            {lang === 'th' ? 'ถามเรื่องเคสนี้' : 'Ask AI'}
          </Button>
        </div>
      </div>

      {/* Nurse Mode Contextual Summary Card */}
      {role === 'nurse' && (
        <div className="rounded-xl bg-teal-50/75 border border-teal-200 px-4 py-3 flex items-start gap-3">
          <HeartHandshake className="w-5 h-5 text-teal-700 shrink-0 mt-0.5" />
          <div className="text-xs leading-relaxed text-teal-950">
            <p className="font-semibold mb-0.5">
              {lang === 'th'
                ? 'สรุปภาษาเข้าใจง่ายสำหรับทีมพยาบาลและผู้ประสานงาน'
                : 'Care Team / Nurse Plain-Language Briefing'}
            </p>
            <p>
              {lang === 'th'
                ? activeCase.plainLanguageSummaryTh
                : activeCase.plainLanguageSummaryEn}
            </p>
          </div>
        </div>
      )}

      {/* Low-Quality Abstention Warning */}
      {!activeCase.quality.isSufficient && (
        <div className="rounded-xl bg-amber-50 border border-amber-300 border-dashed px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 text-xs text-amber-950">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">
                {lang === 'th'
                  ? 'คำเตือน: เคสนี้ถูกระงับการออกคำวินิจฉัยตามหลัก “ไม่มีหลักฐาน ไม่สรุป”'
                  : 'Safety Gate Triggered: "No Evidence, No Claim" Abstention Active'}
              </p>
              <p className="text-amber-900/80 mt-0.5">
                {lang === 'th'
                  ? 'กรุณาประสานห้องแล็บสแกนสไลด์ซ้ำ หรือตรวจสไลด์จริงใต้กล้องจุลทรรศน์ก่อนให้ข้อมูลแก่ผู้ป่วย'
                  : 'Please request a slide re-scan or perform direct microscope inspection before reporting.'}
              </p>
            </div>
          </div>
          <Button variant="outline" size="sm" onClick={() => onChangeTab('verify')} className="border-amber-300 bg-white text-amber-900 hover:bg-amber-100 shrink-0">
            {lang === 'th' ? 'ดูรายงานคุณภาพภาพ' : 'Inspect QC Report'}
          </Button>
        </div>
      )}

      {/* Main Split Workspace */}
      <div className="workspace-grid grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
        {/* Left: Optical Stage Viewer + Quick ROI Strip */}
        <div className="xl:col-span-7 space-y-3 min-w-0">
          <SlideViewer
            activeCase={activeCase}
            selectedRoiId={selectedRoi.id}
            onSelectRoi={onSelectRoi}
            highlightedClaimRoiId={highlightedClaimRoiId}
            lang={lang}
          />

          {/* Compact ROI Quick Selector Strip */}
          <section className="roi-section">
          <h3>{lang === 'th' ? 'บริเวณที่ควรตรวจ' : 'Regions of interest'}</h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {activeCase.rois.map((roi) => {
              const isSelected = roi.id === selectedRoi.id;
              return (
                <button
                  key={`strip-${roi.id}`}
                  onClick={() => onSelectRoi(roi.id)}
                  className={cn(
                    'flex items-center gap-2.5 p-2.5 rounded-xl border text-left transition-all cursor-pointer',
                    isSelected
                      ? 'bg-white border-teal-600 ring-1 ring-teal-600/20 shadow-xs'
                      : 'bg-white border-slate-200 hover:border-slate-300'
                  )}
                >
                  <div className="w-12 h-12 rounded-lg overflow-hidden shrink-0 border border-slate-200 bg-slate-900">
                    <img
                      src={activeCase.imageUrl}
                      alt={roi.code}
                      className="w-full h-full object-cover scale-[2.0]"
                      style={{ objectPosition: roi.cropPosition }}
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1 mb-0.5">
                      <span className="font-mono text-[11px] font-bold text-slate-900">
                        {roi.code}
                      </span>
                      <span className="font-mono text-[10px] text-slate-500 tabular-nums">
                        {roi.risk === 'insufficient' ? 'QC FAIL' : `MIL ${roi.milAttentionScore}`}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-600 truncate">
                      {lang === 'th' ? roi.titleTh : roi.titleEn}
                    </p>
                    <div className="mt-1">
                      <RiskBadge risk={roi.risk} lang={lang} />
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
          </section>
        </div>

        {/* Right: 4-Pillar Explainability Inspector */}
        <div className="xl:col-span-5 min-w-0 xl:sticky xl:top-20">
          <InspectorPanel
            activeCase={activeCase}
            selectedRoi={selectedRoi}
            activeTab={activeTab}
            onChangeTab={onChangeTab}
            onSelectRoi={onSelectRoi}
            onHoverClaimRoi={onHoverClaimRoi}
            onOpenCompare={onOpenCompare}
            onVerifyClaim={onVerifyClaim}
            onRequestAction={onRequestAction}
            lang={lang}
            role={role}
          />
        </div>
      </div>
    </div>
  );
}
