import React from 'react';
import { CheckCircle2, ArrowLeftRight, UserCheck, Calendar } from 'lucide-react';
import { EvidenceReference, Language, ROIFinding } from '../../types/onco';
import { Badge, Button, Modal } from '../ui/primitives';
import { cn, formatThaiDate } from '../../lib/utils';

interface CompareRefModalProps {
  open: boolean;
  onClose: () => void;
  roi: ROIFinding | null;
  reference: EvidenceReference | null;
  caseImageUrl: string;
  caseId: string;
  lang: Language;
}

export function CompareRefModal({
  open,
  onClose,
  roi,
  reference,
  caseImageUrl,
  caseId,
  lang,
}: CompareRefModalProps) {
  if (!reference || !roi) return null;

  const getMetric = (key: string) => roi.concepts.find((c) => c.key === key);

  const rows = [
    {
      label: lang === 'th' ? 'ความหลากรูปนิวเคลียส (Pleomorphism)' : 'Nuclear Pleomorphism',
      current: `${getMetric('pleomorphism')?.measuredValue ?? '—'} ${getMetric('pleomorphism')?.unit ?? ''}`,
      ref: reference.keyMetrics.pleomorphism,
    },
    {
      label: lang === 'th' ? 'อัตราส่วน N/C (N/C Ratio)' : 'N/C Ratio',
      current: getMetric('nc_ratio')?.measuredValue ?? '—',
      ref: reference.keyMetrics.ncRatio,
    },
    {
      label: lang === 'th' ? 'การแบ่งตัวแบบไมโทซิส' : 'Mitotic Activity',
      current: `${getMetric('mitosis')?.measuredValue ?? '—'} ${getMetric('mitosis')?.unit ?? ''}`,
      ref: reference.keyMetrics.mitosis,
    },
    {
      label: lang === 'th' ? 'การเรียงตัวของเนื้อเยื่อ' : 'Architectural Pattern',
      current: `${getMetric('architecture')?.measuredValue ?? '—'} ${getMetric('architecture')?.unit ?? ''}`,
      ref: reference.keyMetrics.architecture,
    },
  ];

  return (
    <Modal
      open={open}
      onClose={onClose}
      maxWidthClass="max-w-4xl"
      title={
        lang === 'th'
          ? `เปรียบเทียบหลักฐาน: ${roi.code} กับ ${reference.refCode}`
          : `Evidence Comparison: ${roi.code} vs ${reference.refCode}`
      }
      description={
        lang === 'th'
          ? `Content-Based Image Retrieval (CBIR) · ความคล้ายคลึงทางสัณฐานวิทยา ${reference.similarity.toFixed(1)}%`
          : `Content-Based Image Retrieval (CBIR) · ${reference.similarity.toFixed(1)}% morphological similarity`
      }
    >
      <div className="p-5 space-y-5">
        {/* Side by side crops */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-xl border border-slate-200 overflow-hidden bg-white flex flex-col">
            <div className="px-3 py-2 bg-slate-900 border-b border-slate-800 flex items-center justify-between text-xs text-white">
              <span className="font-mono font-semibold text-teal-300">
                {caseId} · {roi.code}
              </span>
              <span className="text-[11px] text-slate-400">
                {lang === 'th' ? 'เคสปัจจุบัน (กำลังขยาย 40× crop)' : 'Current Case (40× Crop)'}
              </span>
            </div>
            <div className="relative aspect-[16/10] overflow-hidden bg-slate-950">
              <img
                src={caseImageUrl}
                alt={roi.titleEn}
                className="w-full h-full object-cover scale-[2.1]"
                style={{ objectPosition: roi.cropPosition }}
              />
              <div className="absolute bottom-2.5 left-2.5 px-2 py-0.5 rounded bg-slate-950/80 text-[10px] font-mono text-white border border-white/15">
                50 µm · {roi.coordinates}
              </div>
            </div>
            <div className="p-3 bg-white text-xs text-slate-700 leading-relaxed flex-1">
              <span className="font-semibold text-slate-900">
                {lang === 'th' ? roi.titleTh : roi.titleEn}:
              </span>{' '}
              {lang === 'th' ? roi.summaryTh : roi.summaryEn}
            </div>
          </div>

          <div className="rounded-xl border border-teal-200 overflow-hidden bg-white flex flex-col">
            <div className="px-3 py-2 bg-teal-950 border-b border-teal-800 flex items-center justify-between text-xs text-white">
              <span className="font-mono font-semibold text-teal-200">{reference.refCode}</span>
              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-300">
                <CheckCircle2 className="w-3 h-3" />
                {lang === 'th' ? `ความคล้าย ${reference.similarity}%` : `${reference.similarity}% Match`}
              </span>
            </div>
            <div className="relative aspect-[16/10] overflow-hidden bg-slate-950">
              <img
                src={reference.imageUrl}
                alt={reference.titleEn}
                className="w-full h-full object-cover scale-[2.1]"
                style={{ objectPosition: reference.cropOrigin }}
              />
              <div className="absolute bottom-2.5 left-2.5 px-2 py-0.5 rounded bg-slate-950/80 text-[10px] font-mono text-white border border-white/15">
                {reference.sourceDataset}
              </div>
            </div>
            <div className="p-3 bg-teal-50 text-xs text-slate-700 leading-relaxed flex-1">
              <div className="flex flex-wrap items-center gap-1.5 mb-1">
                <span className="font-semibold text-slate-900">
                  {lang === 'th' ? reference.titleTh : reference.titleEn}
                </span>
                <Badge variant="teal">{reference.grade}</Badge>
              </div>
              <p className="text-slate-700">
                {lang === 'th' ? reference.consensusNoteTh : reference.consensusNoteEn}
              </p>
            </div>
          </div>
        </div>

        {/* Comparison Metric Table */}
        <div className="rounded-xl border border-slate-200 overflow-hidden">
          <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center gap-2 text-xs font-semibold text-slate-800">
            <ArrowLeftRight className="w-3.5 h-3.5 text-teal-700" />
            {lang === 'th' ? 'ตารางเปรียบเทียบค่าสัณฐานวิทยาที่วัดได้' : 'Measured Morphology Feature Comparison'}
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-slate-100 text-slate-500 text-left">
                  <th className="py-2.5 px-4 font-medium">{lang === 'th' ? 'ลักษณะที่วัด (Concept)' : 'Morphological Concept'}</th>
                  <th className="py-2.5 px-4 font-medium">{roi.code} ({lang === 'th' ? 'ปัจจุบัน' : 'Current'})</th>
                  <th className="py-2.5 px-4 font-medium">{reference.refCode} ({lang === 'th' ? 'อ้างอิง' : 'Reference'})</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((row) => (
                  <tr key={row.label} className="hover:bg-slate-50/70">
                    <td className="py-2.5 px-4 font-medium text-slate-800">{row.label}</td>
                    <td className="py-2.5 px-4 font-mono text-slate-900 tabular-nums">{row.current}</td>
                    <td className="py-2.5 px-4 font-mono text-teal-800 tabular-nums">{row.ref}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Verification Meta */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-4 text-[11px] text-slate-500">
            <span className="inline-flex items-center gap-1.5">
              <UserCheck className="w-3.5 h-3.5 text-emerald-600" />
              {lang === 'th' ? `ยืนยันโดย: ${reference.verifiedBy}` : `Verified by: ${reference.verifiedBy}`}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-slate-400" />
              {formatThaiDate(reference.verifiedDate, lang)}
            </span>
          </div>
          <Button variant="outline" size="sm" onClick={onClose}>
            {lang === 'th' ? 'ปิดหน้าต่างเปรียบเทียบ' : 'Close Comparison'}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
