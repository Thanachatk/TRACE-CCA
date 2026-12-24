import React, { useState } from 'react';
import {
  MapPin,
  BrainCircuit,
  BookOpenCheck,
  ShieldCheck,
  Check,
  Pencil,
  X,
  AlertTriangle,
  ShieldAlert,
  ArrowUpRight,
  FileText,
  Scale,
} from 'lucide-react';
import {
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  Radar,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
} from 'recharts';
import {
  ClinicalClaim,
  EvidenceReference,
  Language,
  PathologyCase,
  ROIFinding,
  VerificationStatus,
} from '../../types/onco';
import { EVIDENCE_LIBRARY } from '../../data/mockData';
import { cn } from '../../lib/utils';
import { Badge, Button, Modal, RiskBadge, Textarea, VerificationPill } from '../ui/primitives';

import { ClinicianRole } from '../layout/AppShell';

export type PillarTab = 'localize' | 'reason' | 'ground' | 'verify';

interface InspectorPanelProps {
  activeCase: PathologyCase;
  selectedRoi: ROIFinding;
  activeTab: PillarTab;
  onChangeTab: (t: PillarTab) => void;
  onSelectRoi: (roiId: string) => void;
  onHoverClaimRoi: (roiId: string | null) => void;
  onOpenCompare: (ref: EvidenceReference) => void;
  onVerifyClaim: (
    claimId: string,
    status: VerificationStatus,
    editedText?: string,
    note?: string
  ) => void;
  onRequestAction: (type: 'rescan' | 'review') => void;
  lang: Language;
  role: ClinicianRole;
}

export function InspectorPanel({
  activeCase,
  selectedRoi,
  activeTab,
  onChangeTab,
  onSelectRoi,
  onHoverClaimRoi,
  onOpenCompare,
  onVerifyClaim,
  onRequestAction,
  lang,
  role,
}: InspectorPanelProps) {
  const [editingClaim, setEditingClaim] = useState<ClinicalClaim | null>(null);
  const [editText, setEditText] = useState('');
  const [editNote, setEditNote] = useState('');

  const tabs: { id: PillarTab; icon: React.ComponentType<{ className?: string }>; th: string; en: string }[] = [
    { id: 'localize', icon: MapPin, th: 'ชี้ตำแหน่ง', en: 'Localize' },
    { id: 'reason', icon: BrainCircuit, th: 'อธิบายสัณฐาน', en: 'Reason' },
    { id: 'ground', icon: BookOpenCheck, th: 'อ้างหลักฐาน', en: 'Ground' },
    { id: 'verify', icon: ShieldCheck, th: 'รู้ขีดจำกัด', en: 'Verify' },
  ];

  const matchedRefs = selectedRoi.matchedRefIds
    .map((id) => EVIDENCE_LIBRARY.find((r) => r.id === id))
    .filter((r): r is EvidenceReference => Boolean(r));

  const radarData = selectedRoi.concepts.map((c) => ({
    metric:
      c.key === 'pleomorphism'
        ? lang === 'th' ? 'หลากรูปนิวเคลียส' : 'Pleomorph.'
        : c.key === 'nc_ratio'
        ? 'N/C Ratio'
        : c.key === 'mitosis'
        ? lang === 'th' ? 'ไมโทซิส' : 'Mitosis'
        : c.key === 'architecture'
        ? lang === 'th' ? 'เรียงตัว' : 'Arch.'
        : lang === 'th' ? 'ความเข้มสี' : 'Hyperchrom.',
    current: c.score,
    benign: c.benignBaseline,
    malignant: c.malignantPrototype,
  }));

  const reviewedCount = activeCase.claims.filter((c) => c.status !== 'pending').length;
  const reviewPct =
    activeCase.claims.length > 0 ? Math.round((reviewedCount / activeCase.claims.length) * 100) : 0;

  const openEditModal = (claim: ClinicalClaim) => {
    setEditingClaim(claim);
    setEditText(claim.editedText || (lang === 'th' ? claim.statementTh : claim.statementEn));
    setEditNote(claim.reviewerNote || '');
  };

  const handleSaveEdit = () => {
    if (!editingClaim) return;
    onVerifyClaim(editingClaim.id, 'edited', editText.trim(), editNote.trim());
    setEditingClaim(null);
  };

  return (
    <div className="inspector-surface bg-white rounded-2xl border border-slate-200/90 shadow-xs flex flex-col h-full overflow-hidden">
      <div className="inspector-heading">
        <h3>{lang === 'th' ? 'หลักฐานและการตรวจยืนยัน' : 'Evidence review'}</h3>
        <p>{lang === 'th' ? 'ตรวจสอบข้อมูลของบริเวณที่เลือก' : 'Review evidence for the selected region.'}</p>
      </div>
      {/* 4-Pillar Tabs */}
      <div className="grid grid-cols-4 border-b border-slate-200 bg-slate-50/70 p-1.5 gap-1 shrink-0">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => onChangeTab(tab.id)}
              className={cn(
                'flex flex-col items-center justify-center gap-0.5 py-2 px-1 rounded-xl text-[11px] font-medium transition-all cursor-pointer',
                active
                  ? 'bg-white text-teal-800 shadow-xs border border-teal-200/80'
                  : 'text-slate-500 hover:text-slate-800 hover:bg-white/60 border border-transparent'
              )}
            >
              <Icon className={cn('w-3.5 h-3.5', active ? 'text-teal-700' : 'text-slate-400')} />
              <span className="truncate max-w-full">{lang === 'th' ? tab.th : tab.en}</span>
            </button>
          );
        })}
      </div>

      {/* Tab Body */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 max-h-[680px]">
        {/* ================= 1. LOCALIZE ================= */}
        {activeTab === 'localize' && (
          <div className="space-y-3.5">
            <div>
              <h4 className="text-xs font-semibold text-slate-900">
                {lang === 'th'
                  ? 'ลำดับบริเวณที่ควรตรวจก่อน (MIL Prioritization)'
                  : 'Prioritized Regions of Interest (MIL + Segmentation)'}
              </h4>
              <p className="text-[11px] text-slate-500 mt-0.5">
                {lang === 'th'
                  ? 'Vision Foundation Model แบ่งขอบเขตและจัดลำดับจากคะแนนความสนใจ Click เพื่อซิงก์ภาพ'
                  : 'Click any ROI below to synchronize morphological reasoning and evidence.'}
              </p>
            </div>

            <div className="space-y-2.5">
              {activeCase.rois.map((roi) => {
                const isSelected = roi.id === selectedRoi.id;
                return (
                  <button
                    key={roi.id}
                    onClick={() => onSelectRoi(roi.id)}
                    className={cn(
                      'w-full text-left p-3 rounded-xl border transition-all cursor-pointer',
                      isSelected
                        ? 'bg-teal-50/50 border-teal-500 ring-1 ring-teal-500/20'
                        : 'bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50/70'
                    )}
                  >
                    <div className="flex items-start justify-between gap-2 mb-1.5">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-mono text-[11px] font-semibold px-1.5 py-0.5 rounded bg-slate-900 text-white shrink-0">
                          {roi.code}
                        </span>
                        <span className="text-xs font-semibold text-slate-900 truncate">
                          {lang === 'th' ? roi.titleTh : roi.titleEn}
                        </span>
                      </div>
                      <RiskBadge risk={roi.risk} lang={lang} />
                    </div>

                    <p className="text-[11px] text-slate-600 leading-relaxed mb-2.5 line-clamp-2">
                      {lang === 'th' ? roi.summaryTh : roi.summaryEn}
                    </p>

                    <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-100 text-[10px] font-mono">
                      <div>
                        <span className="text-slate-400 block font-sans">MIL Score</span>
                        <span className="font-semibold text-slate-900 tabular-nums">
                          {roi.risk === 'insufficient' ? 'BLOCKED' : `${roi.milAttentionScore} / 100`}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-400 block font-sans">{lang === 'th' ? 'พื้นที่' : 'Area'}</span>
                        <span className="font-semibold text-slate-900 tabular-nums">
                          {roi.areaMm2.toFixed(2)} mm²
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-400 block font-sans">{lang === 'th' ? 'ความไม่แน่นอน' : 'Uncertainty'}</span>
                        <span
                          className={cn(
                            'font-semibold tabular-nums',
                            roi.uncertaintyMargin > 15 ? 'text-amber-700' : 'text-slate-900'
                          )}
                        >
                          ±{roi.uncertaintyMargin}%
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* ================= 2. REASON ================= */}
        {activeTab === 'reason' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="font-mono text-[11px] font-semibold px-1.5 py-0.5 rounded bg-slate-900 text-white">
                    {selectedRoi.code}
                  </span>
                  <h4 className="text-xs font-semibold text-slate-900">
                    {lang === 'th' ? 'คำอธิบายสัณฐานวิทยา (CBM)' : 'Morphological Concepts (CBM)'}
                  </h4>
                </div>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  {lang === 'th'
                    ? 'วัดลักษณะจริงที่แพทย์พยาธิวิทยาใช้ ไม่ใช่คะแนนกล่องดำ'
                    : 'Interpretable histological concepts measured via instance segmentation.'}
                </p>
              </div>
              <RiskBadge risk={selectedRoi.risk} lang={lang} />
            </div>

            {!activeCase.quality.isSufficient ? (
              <div className="p-4 rounded-xl bg-abstain-hatch border border-slate-300 border-dashed text-center space-y-2">
                <ShieldAlert className="w-6 h-6 text-slate-600 mx-auto" />
                <p className="text-xs font-semibold text-slate-800">
                  {lang === 'th'
                    ? 'ระงับการคำนวณสัณฐานวิทยา (Quality Gate Blocked)'
                    : 'Concept Measurements Suppressed'}
                </p>
                <p className="text-[11px] text-slate-600 leading-relaxed">
                  {lang === 'th'
                    ? 'ภาพเบลอและมีสิ่งรบกวนสูง จึงไม่สามารถวัดขอบเขตนิวเคลียสหรือนับไมโทซิสอย่างปลอดภัยได้'
                    : 'Severe blur and tissue fold artifacts prevent reliable nuclear segmentation or mitotic counts.'}
                </p>
              </div>
            ) : (
              <>
                {/* Radar Fingerprint Chart — requires >= 3 axes */}
                {radarData.length >= 3 && (
                  <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[11px] font-semibold text-slate-700">
                      {lang === 'th' ? 'เทียบลายนิ้วมือสัณฐานกับกลุ่มอ้างอิง' : 'Concept Profile vs Prototypes'}
                    </span>
                    <div className="flex items-center gap-2 text-[10px]">
                      <span className="inline-flex items-center gap-1 text-teal-800">
                        <span className="w-2 h-2 rounded-full bg-teal-600" /> {selectedRoi.code}
                      </span>
                      <span className="inline-flex items-center gap-1 text-rose-700">
                        <span className="w-2 h-2 rounded-full bg-rose-400" /> {lang === 'th' ? 'มะเร็ง' : 'Malig.'}
                      </span>
                      <span className="inline-flex items-center gap-1 text-emerald-700">
                        <span className="w-2 h-2 rounded-full bg-emerald-400" /> {lang === 'th' ? 'ปกติ' : 'Benign'}
                      </span>
                    </div>
                  </div>
                  <div className="h-[190px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <RadarChart data={radarData} outerRadius="68%">
                        <PolarGrid stroke="#CBD5E1" />
                        <PolarAngleAxis dataKey="metric" tick={{ fontSize: 10, fill: '#475569' }} />
                        <RechartsTooltip
                          contentStyle={{
                            fontSize: 11,
                            borderRadius: 8,
                            border: '1px solid #E2E8F0',
                          }}
                        />
                        <Radar
                          name={lang === 'th' ? 'ปกติ (Benign)' : 'Benign'}
                          dataKey="benign"
                          stroke="#10B981"
                          fill="#10B981"
                          fillOpacity={0.1}
                          strokeDasharray="3 2"
                          isAnimationActive={false}
                        />
                        <Radar
                          name={lang === 'th' ? 'มะเร็งอ้างอิง' : 'Malignant Proto'}
                          dataKey="malignant"
                          stroke="#F43F5E"
                          fill="#F43F5E"
                          fillOpacity={0.08}
                          strokeDasharray="4 2"
                          isAnimationActive={false}
                        />
                        <Radar
                          name={selectedRoi.code}
                          dataKey="current"
                          stroke="#0F766E"
                          fill="#0D9488"
                          fillOpacity={0.28}
                          strokeWidth={2}
                          isAnimationActive={false}
                        />
                      </RadarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
                )}

                {/* Concept Gauges */}
                <div className="space-y-2.5">
                  {selectedRoi.concepts.map((c) => {
                    const barColor =
                      c.status === 'high'
                        ? 'bg-rose-500'
                        : c.status === 'moderate'
                        ? 'bg-amber-500'
                        : 'bg-emerald-500';
                    return (
                      <div key={c.id} className="p-3 rounded-xl border border-slate-200 bg-white space-y-1.5">
                        <div className="flex items-start justify-between gap-2">
                          <span className="text-xs font-semibold text-slate-900">
                            {lang === 'th' ? c.labelTh : c.labelEn}
                          </span>
                          <span className="font-mono text-xs font-semibold text-slate-900 tabular-nums shrink-0">
                            {c.measuredValue}{' '}
                            <span className="text-[10px] font-normal text-slate-500">{c.unit}</span>
                          </span>
                        </div>
                        <div className="relative h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                          {/* Benign threshold marker */}
                          <div
                            className="absolute top-0 bottom-0 w-[2px] bg-emerald-600/60 z-10"
                            style={{ left: `${c.benignBaseline}%` }}
                            title={lang === 'th' ? 'ค่าอ้างอิงเนื้อเยื่อปกติ' : 'Benign baseline'}
                          />
                          <div
                            className={cn('h-full rounded-full transition-all duration-300', barColor)}
                            style={{ width: `${c.score}%` }}
                          />
                        </div>
                        <div className="flex items-center justify-between text-[10px] text-slate-500">
                          <span>{c.normalRangeLabel}</span>
                          <span className="font-mono text-slate-400">{c.methodology}</span>
                        </div>
                        <p className="text-[11px] text-slate-600 leading-snug pt-0.5">
                          {lang === 'th' ? c.descriptionTh : c.descriptionEn}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        )}

        {/* ================= 3. GROUND ================= */}
        {activeTab === 'ground' && (
          <div className="space-y-4">
            <div>
              <h4 className="text-xs font-semibold text-slate-900">
                {lang === 'th'
                  ? `ภาพตัดขยายและหลักฐานอ้างอิงสำหรับ ${selectedRoi.code}`
                  : `Evidence Crops & CBIR References (${selectedRoi.code})`}
              </h4>
              <p className="text-[11px] text-slate-500 mt-0.5">
                {lang === 'th'
                  ? 'จับคู่กับกรณีศึกษาที่ผู้เชี่ยวชาญติดป้ายกำกับแล้วด้วย Content-Based Image Retrieval'
                  : 'Matched against expert-labeled prototypes for visual verification.'}
              </p>
            </div>

            {/* Active Crop Strip */}
            <div className="rounded-xl border border-slate-200 overflow-hidden bg-slate-950">
              <div className="relative h-32 overflow-hidden">
                <img
                  src={activeCase.imageUrl}
                  alt={selectedRoi.titleEn}
                  className="w-full h-full object-cover scale-[2.2]"
                  style={{ objectPosition: selectedRoi.cropPosition }}
                />
                <div className="absolute top-2 left-2 px-2 py-0.5 rounded bg-slate-950/80 text-[10px] font-mono text-teal-300 border border-teal-500/30">
                  {selectedRoi.code} · {selectedRoi.coordinates}
                </div>
                <div className="absolute bottom-2 right-2 px-2 py-0.5 rounded bg-slate-950/80 text-[10px] font-mono text-white border border-white/15">
                  Crop 40× · 50 µm
                </div>
              </div>
              <div className="px-3 py-2 bg-slate-50 border-t border-slate-200 text-[11px] text-slate-600 flex items-center justify-between">
                <span>{selectedRoi.tileCount} tiles ({selectedRoi.areaMm2} mm²)</span>
                <span className="font-mono text-slate-800 font-medium">
                  {lang === 'th' ? 'ความมั่นใจ' : 'Conf.'} {selectedRoi.confidence}% (±{selectedRoi.uncertaintyMargin}%)
                </span>
              </div>
            </div>

            {/* Matched CBIR Prototypes */}
            {matchedRefs.length === 0 ? (
              <div className="p-4 rounded-xl bg-slate-100 border border-slate-300 border-dashed text-center space-y-1.5">
                <Scale className="w-5 h-5 text-slate-500 mx-auto" />
                <p className="text-xs font-semibold text-slate-700">
                  {lang === 'th' ? 'ไม่พบกรณีอ้างอิงที่ผ่านเกณฑ์ความน่าเชื่อถือ' : 'No Qualified CBIR Match'}
                </p>
                <p className="text-[11px] text-slate-500">
                  {lang === 'th'
                    ? 'ระบบปฏิเสธการจับคู่เพื่อป้องกันการนำภาพหลักฐานที่ไม่เกี่ยวข้องมาสนับสนุนข้อสรุป'
                    : 'Matching is disabled on degraded slides to avoid misleading citations.'}
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {matchedRefs.map((ref) => (
                  <div
                    key={ref.id}
                    className="rounded-xl border border-slate-200 p-3 hover:border-teal-300 transition-colors bg-white"
                  >
                    <div className="flex gap-3">
                      <div className="w-20 h-20 rounded-lg overflow-hidden shrink-0 border border-slate-200 bg-slate-900">
                        <img
                          src={ref.imageUrl}
                          alt={ref.titleEn}
                          className="w-full h-full object-cover scale-[2.0]"
                          style={{ objectPosition: ref.cropOrigin }}
                        />
                      </div>
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-start justify-between gap-2">
                          <span className="font-mono text-[10px] font-semibold text-teal-800 bg-teal-50 border border-teal-200 px-1.5 py-0.5 rounded">
                            {ref.refCode}
                          </span>
                          <Badge variant={ref.similarity >= 85 ? 'teal' : 'outline'}>
                            Sim {ref.similarity.toFixed(1)}%
                          </Badge>
                        </div>
                        <p className="text-xs font-semibold text-slate-900 truncate">
                          {lang === 'th' ? ref.titleTh : ref.titleEn}
                        </p>
                        <p className="text-[11px] text-slate-500 truncate">{ref.verifiedBy}</p>
                        <div className="pt-1">
                          <Button
                            variant="outline"
                            size="xs"
                            onClick={() => onOpenCompare(ref)}
                            className="text-teal-800 border-teal-200 hover:bg-teal-50"
                          >
                            {lang === 'th' ? 'เปรียบเทียบ Side-by-Side' : 'Compare Side-by-Side'}
                            <ArrowUpRight className="w-3 h-3" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ================= 4. VERIFY ================= */}
        {activeTab === 'verify' && (
          <div className="space-y-4">
            {/* Image Quality Gate */}
            <div
              className={cn(
                'p-3.5 rounded-xl border space-y-2.5',
                activeCase.quality.isSufficient
                  ? 'bg-emerald-50/50 border-emerald-200'
                  : 'bg-slate-100 border-slate-400 border-dashed'
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-900">
                  {activeCase.quality.isSufficient ? (
                    <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  ) : (
                    <ShieldAlert className="w-4 h-4 text-amber-600" />
                  )}
                  {lang === 'th' ? 'ด่านตรวจคุณภาพภาพ (QC Gate)' : 'Image Quality Gate'}
                </span>
                <span className="font-mono text-xs font-bold tabular-nums text-slate-900">
                  {activeCase.quality.overallScore}/100
                </span>
              </div>

              <div className="grid grid-cols-2 gap-x-3 gap-y-2 text-[11px]">
                <QualityBar
                  label={lang === 'th' ? 'โฟกัสความคมชัด' : 'Focus Sharpness'}
                  value={activeCase.quality.focusSharpness}
                />
                <QualityBar
                  label={lang === 'th' ? 'ความสม่ำเสมอสี' : 'Stain Consistency'}
                  value={activeCase.quality.stainConsistency}
                />
                <QualityBar
                  label={lang === 'th' ? 'สัดส่วนเนื้อเยื่อ' : 'Tissue Coverage'}
                  value={activeCase.quality.tissueCoverage}
                />
                <QualityBar
                  label={lang === 'th' ? 'สิ่งรบกวน (ยิ่งต่ำยิ่งดี)' : 'Artifacts (lower better)'}
                  value={Math.round(activeCase.quality.artifactRatio)}
                  invert
                />
              </div>

              {(lang === 'th' ? activeCase.quality.warningsTh : activeCase.quality.warningsEn).map((w, i) => (
                <div
                  key={i}
                  className="flex items-start gap-1.5 text-[11px] text-amber-900 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5"
                >
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                  <span>{w}</span>
                </div>
              ))}
            </div>

            {/* Review Progress */}
            <div className="flex items-center justify-between gap-3 px-1">
              <div className="flex-1">
                <div className="flex items-center justify-between text-[11px] mb-1">
                  <span className="font-semibold text-slate-700">
                    {lang === 'th' ? 'ความคืบหน้าการตรวจทานรายข้อ' : 'Claim Verification Progress'}
                  </span>
                  <span className="font-mono font-semibold text-teal-800 tabular-nums">
                    {reviewedCount}/{activeCase.claims.length} ({reviewPct}%)
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full bg-teal-600 rounded-full transition-all duration-300"
                    style={{ width: `${reviewPct}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Claim-by-Claim Cards */}
            <div className="space-y-2.5">
              {activeCase.claims.map((claim) => (
                <div
                  key={claim.id}
                  onMouseEnter={() => onHoverClaimRoi(claim.roiId)}
                  onMouseLeave={() => onHoverClaimRoi(null)}
                  className={cn(
                    'p-3 rounded-xl border transition-all space-y-2',
                    claim.status === 'accepted'
                      ? 'bg-emerald-50/30 border-emerald-200'
                      : claim.status === 'rejected'
                      ? 'bg-rose-50/30 border-rose-200'
                      : claim.status === 'edited'
                      ? 'bg-teal-50/30 border-teal-200'
                      : 'bg-white border-slate-200 hover:border-teal-300'
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1">
                      <VerificationPill status={claim.status} lang={lang} />
                      <span className="text-[10px] font-mono text-slate-400">
                        {lang === 'th' ? 'ความมั่นใจ' : 'Conf.'} {claim.confidence}%
                      </span>
                    </div>
                    <button
                      onClick={() => onSelectRoi(claim.roiId)}
                      className="text-[10px] font-mono text-teal-700 hover:underline cursor-pointer"
                    >
                      {lang === 'th' ? 'ดูบนภาพ →' : 'Locate →'}
                    </button>
                  </div>

                  {claim.editedText && (
                    <div className="text-[11px] text-slate-500 bg-slate-50 border border-slate-200/70 rounded-lg px-2.5 py-1.5">
                      <span className="font-semibold text-slate-600 block mb-0.5">
                        {lang === 'th' ? 'ข้อสรุปเดิมจาก AI:' : 'Original AI Claim:'}
                      </span>
                      <span className="line-through decoration-slate-300">
                        {lang === 'th' ? claim.statementTh : claim.statementEn}
                      </span>
                    </div>
                  )}

                  <p className="text-xs text-slate-800 leading-relaxed">
                    {claim.editedText || (lang === 'th' ? claim.statementTh : claim.statementEn)}
                  </p>

                  {claim.reviewerNote && (
                    <p className="text-[11px] text-teal-900 bg-teal-50 border border-teal-100 rounded-lg px-2.5 py-1.5">
                      <span className="font-semibold">{lang === 'th' ? 'หมายเหตุแพทย์: ' : 'Note: '}</span>
                      {claim.reviewerNote}
                    </p>
                  )}

                  {(claim.uncertaintyNoteTh || claim.uncertaintyNoteEn) && (
                    <p className="text-[11px] text-amber-800 flex items-start gap-1">
                      <AlertTriangle className="w-3 h-3 shrink-0 mt-0.5 text-amber-600" />
                      {lang === 'th' ? claim.uncertaintyNoteTh : claim.uncertaintyNoteEn}
                    </p>
                  )}

                  <div className="flex flex-wrap gap-1">
                    {claim.evidenceTags.map((tag) => (
                      <span
                        key={tag}
                        className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px] font-mono"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>

                  {/* Accept / Edit / Reject Controls — role & abstention aware */}
                  {!activeCase.quality.isSufficient ? (
                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200/80">
                      <span className="text-[10px] font-medium text-amber-800">
                        {lang === 'th' ? 'ล็อกการยืนยันผลวินิจฉัยจนกว่าจะสแกนซ้ำ' : 'Diagnostic sign-off locked until re-scan'}
                      </span>
                      <Button
                        size="xs"
                        variant="outline"
                        onClick={() => onRequestAction('rescan')}
                        className="border-amber-300 text-amber-900 bg-amber-50 hover:bg-amber-100 shrink-0"
                      >
                        {lang === 'th' ? 'ขอสแกนสไลด์ซ้ำ' : 'Request Re-scan'}
                      </Button>
                    </div>
                  ) : role === 'nurse' ? (
                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
                      <span className="text-[10px] text-slate-500">
                        {lang === 'th' ? 'สิทธิ์การยืนยันผลสำหรับแพทย์พยาธิวิทยาเท่านั้น' : 'Pathologist sign-off required'}
                      </span>
                      <Button
                        size="xs"
                        variant="outline"
                        onClick={() => onRequestAction('review')}
                        className="border-teal-200 text-teal-800 hover:bg-teal-50 shrink-0"
                      >
                        {lang === 'th' ? 'แจ้งแพทย์ตรวจข้อนี้' : 'Notify Pathologist'}
                      </Button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-1.5 pt-1.5 border-t border-slate-100">
                      <Button
                        size="xs"
                        variant={claim.status === 'accepted' ? 'success' : 'outline'}
                        onClick={() => onVerifyClaim(claim.id, 'accepted')}
                        className="flex-1"
                      >
                        <Check className="w-3 h-3" />
                        {lang === 'th' ? 'ยืนยัน' : 'Accept'}
                      </Button>
                      <Button
                        size="xs"
                        variant={claim.status === 'edited' ? 'primary' : 'outline'}
                        onClick={() => openEditModal(claim)}
                        className="flex-1"
                      >
                        <Pencil className="w-3 h-3" />
                        {lang === 'th' ? 'แก้ไข' : 'Edit'}
                      </Button>
                      <Button
                        size="xs"
                        variant={claim.status === 'rejected' ? 'danger' : 'outline'}
                        onClick={() => onVerifyClaim(claim.id, 'rejected')}
                        className="flex-1"
                      >
                        <X className="w-3 h-3" />
                        {lang === 'th' ? 'ปฏิเสธ' : 'Reject'}
                      </Button>
                    </div>
                  )}
                </div>
              ))}
            </div>

          </div>
        )}
      </div>

      {/* Edit Claim Modal */}
      <Modal
        open={Boolean(editingClaim)}
        onClose={() => setEditingClaim(null)}
        maxWidthClass="max-w-lg"
        title={lang === 'th' ? 'แก้ไขข้อสรุปและบันทึกเหตุผลแพทย์' : 'Edit Claim & Add Clinical Rationale'}
        description={
          lang === 'th'
            ? 'การแก้ไขจะถูกบันทึกไว้ใน Audit Trail พร้อมระบุชื่อผู้ตรวจทานและเวลา'
            : 'Changes are logged immutably in the case audit trail.'
        }
      >
        <div className="p-5 space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700">
              {lang === 'th' ? 'ข้อความข้อสรุปที่ปรับปรุง' : 'Revised Claim Statement'}
            </label>
            <Textarea value={editText} onChange={(e) => setEditText(e.target.value)} rows={3} />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700">
              {lang === 'th' ? 'หมายเหตุเพิ่มเติม (เช่น แนะนำตรวจ IHC)' : 'Reviewer Note (Optional)'}
            </label>
            <Textarea
              value={editNote}
              onChange={(e) => setEditNote(e.target.value)}
              rows={2}
              placeholder={
                lang === 'th'
                  ? 'เช่น ตรวจนับไมโทซิสซ้ำบนกำลังขยาย 40× ได้ 6/10 HPF'
                  : 'e.g., Recounted at 40× high-power field.'
              }
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" size="sm" onClick={() => setEditingClaim(null)}>
              {lang === 'th' ? 'ยกเลิก' : 'Cancel'}
            </Button>
            <Button variant="primary" size="sm" onClick={handleSaveEdit} disabled={!editText.trim()}>
              {lang === 'th' ? 'บันทึกการแก้ไข' : 'Save Revision'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

function QualityBar({
  label,
  value,
  invert = false,
}: {
  label: string;
  value: number;
  invert?: boolean;
}) {
  const isGood = invert ? value <= 10 : value >= 75;
  const isWarn = invert ? value > 10 && value <= 20 : value >= 55 && value < 75;
  const barClass = isGood ? 'bg-emerald-500' : isWarn ? 'bg-amber-500' : 'bg-rose-500';
  return (
    <div>
      <div className="flex justify-between mb-1">
        <span className="text-slate-600 truncate">{label}</span>
        <span className="font-mono font-semibold text-slate-800 tabular-nums">
          {value}
          {invert ? '%' : ''}
        </span>
      </div>
      <div className="h-1.5 rounded-full bg-slate-200/80 overflow-hidden">
        <div
          className={cn('h-full rounded-full', barClass)}
          style={{ width: `${Math.min(100, Math.max(4, value))}%` }}
        />
      </div>
    </div>
  );
}
