import React from 'react';
import {
  Download,
  Printer,
  ShieldCheck,
  ShieldAlert,
  Clock,
  CheckCircle2,
  Pencil,
  XCircle,
  UploadCloud,
} from 'lucide-react';
import { Language, PathologyCase } from '../types/onco';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  VerificationPill,
} from '../components/ui/primitives';
import { cn, formatThaiDate, formatTime } from '../lib/utils';

interface ReportsPageProps {
  activeCase: PathologyCase;
  cases: PathologyCase[];
  onSelectCase: (id: string) => void;
  onNotify: (msg: string, tone?: 'success' | 'info') => void;
  lang: Language;
}

export function ReportsPage({
  activeCase,
  cases,
  onSelectCase,
  onNotify,
  lang,
}: ReportsPageProps) {
  const acceptedCount = activeCase.claims.filter((c) => c.status === 'accepted').length;
  const editedCount = activeCase.claims.filter((c) => c.status === 'edited').length;
  const rejectedCount = activeCase.claims.filter((c) => c.status === 'rejected').length;
  const pendingCount = activeCase.claims.filter((c) => c.status === 'pending').length;

  const handleDownloadMarkdown = () => {
    const isTh = lang === 'th';
    const md = [
      `# TRACE-CCA Structured Diagnostic Report`,
      `- **Case ID:** ${activeCase.id}`,
      `- **Patient Pseudonym:** ${activeCase.patientPseudonym} (${activeCase.ageSex})`,
      `- **Organ / Specimen:** ${isTh ? activeCase.organLabelTh : activeCase.organLabelEn} — ${isTh ? activeCase.specimenTypeTh : activeCase.specimenTypeEn}`,
      `- **Image Quality Score:** ${activeCase.quality.overallScore}/100 (${activeCase.quality.isSufficient ? 'PASS' : 'ABSTAINED'})`,
      `- **Epistemic Uncertainty:** ±${activeCase.epistemicUncertainty}%`,
      ``,
      `## ${isTh ? 'ข้อสรุปหลัก' : 'Primary Finding'}`,
      isTh ? activeCase.primaryFindingTh : activeCase.primaryFindingEn,
      ``,
      `## ${isTh ? 'ตารางข้อสรุปและหลักฐานอ้างอิง' : 'Claim-by-Claim Verification Matrix'}`,
      ...activeCase.claims.flatMap((c, i) => {
        const original = isTh ? c.statementTh : c.statementEn;
        const lines = [
          `${i + 1}. **[${c.status.toUpperCase()}]** ${c.editedText || original} (${isTh ? 'หลักฐาน' : 'Evidence'}: ${c.evidenceTags.join(', ')})`,
        ];
        if (c.editedText) {
          lines.push(`   - *${isTh ? 'ข้อสรุปเดิมจาก AI' : 'Original AI Claim'}:* ${original}`);
        }
        if (c.reviewerNote) {
          lines.push(`   - *${isTh ? 'หมายเหตุผู้ตรวจ' : 'Reviewer Note'}:* ${c.reviewerNote}`);
        }
        return lines;
      }),
      ``,
      `## ${isTh ? 'ประวัติการตรวจสอบย้อนกลับ (Audit Trail)' : 'Audit Trail'}`,
      ...activeCase.auditLog.map(
        (a) =>
          `- ${a.timestamp} | ${a.actor} (${isTh ? a.roleTh : a.roleEn}) | ${a.action.toUpperCase()} — ${isTh ? a.detailTh : a.detailEn}`
      ),
    ].join('\n');

    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${activeCase.id}-trace-report.md`;
    link.click();
    URL.revokeObjectURL(url);

    onNotify(
      lang === 'th'
        ? `ดาวน์โหลดรายงาน ${activeCase.id}-trace-report.md เรียบร้อยแล้ว`
        : `Exported ${activeCase.id}-trace-report.md`,
      'success'
    );
  };

  const handlePrint = () => {
    window.print();
  };

  const actionIcon = (action: string) => {
    if (action === 'accepted') return <CheckCircle2 className="w-4 h-4 text-emerald-600" />;
    if (action === 'edited') return <Pencil className="w-4 h-4 text-teal-700" />;
    if (action === 'rejected') return <XCircle className="w-4 h-4 text-rose-600" />;
    if (action === 'abstained') return <ShieldAlert className="w-4 h-4 text-amber-600" />;
    return <UploadCloud className="w-4 h-4 text-slate-500" />;
  };

  return (
    <div className="max-w-5xl mx-auto space-y-5">
      {/* Header Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            {lang === 'th' ? 'รายงานผลตรวจแบบอ้างหลักฐาน & ประวัติตรวจทาน' : 'Evidence-Grounded Report & Audit Trail'}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {lang === 'th'
              ? 'ทุกการยืนยัน แก้ไข ปฏิเสธ หรือระงับผลถูกบันทึกอย่างโปร่งใสเพื่อตรวจสอบย้อนกลับ'
              : 'Immutable traceability log linking every claim back to image evidence and human sign-off.'}
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap print:hidden">
          <select
            value={activeCase.id}
            onChange={(e) => onSelectCase(e.target.value)}
            className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs font-mono text-slate-900 cursor-pointer"
          >
            {cases.map((c) => {
              const statusLabel =
                lang === 'th'
                  ? c.overallStatus === 'verified'
                    ? 'ยืนยันแล้ว'
                    : c.overallStatus === 'abstained'
                    ? 'งดสรุป (QC)'
                    : c.overallStatus === 'in_review'
                    ? 'กำลังตรวจทาน'
                    : 'รอตรวจทาน'
                  : c.overallStatus === 'verified'
                  ? 'Verified'
                  : c.overallStatus === 'abstained'
                  ? 'Abstained'
                  : c.overallStatus === 'in_review'
                  ? 'In Review'
                  : 'Needs Review';
              return (
                <option key={c.id} value={c.id}>
                  {c.id} · {statusLabel}
                </option>
              );
            })}
          </select>
          <Button variant="outline" size="sm" onClick={handlePrint}>
            <Printer className="w-3.5 h-3.5" />
            {lang === 'th' ? 'พิมพ์' : 'Print'}
          </Button>
          <Button variant="primary" size="sm" onClick={handleDownloadMarkdown}>
            <Download className="w-3.5 h-3.5" />
            {lang === 'th' ? 'ส่งออกรายงาน (.md)' : 'Export Report (.md)'}
          </Button>
        </div>
      </div>

      {/* Report Sheet */}
      <Card className="overflow-hidden">
        <div className="p-5 bg-slate-900 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs text-teal-300 font-semibold">{activeCase.id}</span>
              <span className="text-slate-600">|</span>
              <span className="text-xs text-slate-300">{activeCase.patientPseudonym}</span>
            </div>
            <h3 className="text-base font-semibold mt-1">
              {lang === 'th' ? activeCase.primaryFindingTh : activeCase.primaryFindingEn}
            </h3>
            <p className="text-[11px] text-slate-400 mt-0.5">
              {lang === 'th' ? activeCase.organLabelTh : activeCase.organLabelEn} ·{' '}
              {lang === 'th' ? activeCase.specimenTypeTh : activeCase.specimenTypeEn} · {activeCase.stain}
            </p>
          </div>
          <div className="flex flex-col items-start sm:items-end gap-1.5 shrink-0">
            {activeCase.quality.isSufficient ? (
              <Badge variant="low" className="bg-emerald-950 text-emerald-300 border-emerald-700">
                <ShieldCheck className="w-3 h-3" />
                QC PASS ({activeCase.quality.overallScore}/100)
              </Badge>
            ) : (
              <Badge variant="abstain" className="bg-amber-950 text-amber-300 border-amber-600">
                <ShieldAlert className="w-3 h-3" />
                ABSTAINED · NO EVIDENCE, NO CLAIM
              </Badge>
            )}
            <span className="text-[11px] font-mono text-slate-400">
              Uncertainty ±{activeCase.epistemicUncertainty}%
            </span>
          </div>
        </div>

        <CardContent className="space-y-5">
          {/* Summary counts */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <SummaryBox label={lang === 'th' ? 'ยืนยันแล้ว' : 'Accepted'} count={acceptedCount} tone="emerald" />
            <SummaryBox label={lang === 'th' ? 'แพทย์แก้ไข' : 'Edited'} count={editedCount} tone="teal" />
            <SummaryBox label={lang === 'th' ? 'ปฏิเสธ' : 'Rejected'} count={rejectedCount} tone="rose" />
            <SummaryBox label={lang === 'th' ? 'รอตรวจทาน' : 'Pending'} count={pendingCount} tone="slate" />
          </div>

          {/* Claim Matrix */}
          <div>
            <h4 className="text-xs font-semibold text-slate-900 mb-2.5">
              {lang === 'th' ? 'ตารางข้อสรุปและหลักฐานอ้างอิง' : 'Traceable Claim & Evidence Matrix'}
            </h4>
            <div className="rounded-xl border border-slate-200 overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-left text-slate-500">
                    <th className="py-2.5 px-4 font-medium">#</th>
                    <th className="py-2.5 px-3 font-medium">{lang === 'th' ? 'ข้อสรุป / คำอธิบาย' : 'Claim Statement'}</th>
                    <th className="py-2.5 px-3 font-medium">{lang === 'th' ? 'หลักฐานอ้างอิง' : 'Evidence Cited'}</th>
                    <th className="py-2.5 px-4 font-medium">{lang === 'th' ? 'สถานะการตรวจ' : 'Status'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {activeCase.claims.map((claim, idx) => (
                    <tr key={claim.id}>
                      <td className="py-3 px-4 font-mono text-slate-400">{idx + 1}</td>
                      <td className="py-3 px-3 text-slate-800 max-w-md leading-relaxed">
                        {claim.editedText || (lang === 'th' ? claim.statementTh : claim.statementEn)}
                        {claim.reviewerNote && (
                          <span className="block text-[11px] text-teal-800 mt-1">
                            Note: {claim.reviewerNote}
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-3">
                        <div className="flex flex-wrap gap-1">
                          {claim.evidenceTags.map((t) => (
                            <span
                              key={t}
                              className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px] font-mono"
                            >
                              {t}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <VerificationPill status={claim.status} lang={lang} />
                        {claim.updatedBy && (
                          <span className="block text-[10px] text-slate-400 mt-1">
                            {claim.updatedBy}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Care Team Plain Language Note */}
          <div className="p-4 rounded-xl bg-teal-50/60 border border-teal-200/80 text-xs text-slate-800 leading-relaxed">
            <span className="font-semibold text-teal-900 block mb-1">
              {lang === 'th' ? 'สรุปสำหรับพยาบาลและการสื่อสารผู้ป่วย' : 'Nurse / Care Team Summary'}
            </span>
            {lang === 'th' ? activeCase.plainLanguageSummaryTh : activeCase.plainLanguageSummaryEn}
          </div>
        </CardContent>
      </Card>

      {/* Audit Trail */}
      <Card>
        <CardHeader>
          <CardTitle>{lang === 'th' ? 'ประวัติการตรวจสอบย้อนกลับ (Audit Trail)' : 'Immutable Review Audit Trail'}</CardTitle>
          <CardDescription>
            {lang === 'th'
              ? 'แสดงลำดับเหตุการณ์ทั้งหมดของเคสนี้ตั้งแต่นำเข้าภาพจนถึงการลงนามยืนยัน'
              : 'Chronological log of uploads, automated QC gates, and clinician decisions.'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {activeCase.auditLog.map((entry) => (
              <div
                key={entry.id}
                className="flex items-start gap-3 p-3 rounded-xl bg-slate-50/70 border border-slate-100"
              >
                <div className="w-8 h-8 rounded-full bg-white border border-slate-200 flex items-center justify-center shrink-0">
                  {actionIcon(entry.action)}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-xs">
                      <span className="font-semibold text-slate-900">{entry.actor}</span>{' '}
                      <span className="text-slate-500">
                        ({lang === 'th' ? entry.roleTh : entry.roleEn})
                      </span>
                    </div>
                    <span className="inline-flex items-center gap-1 text-[10px] font-mono text-slate-400">
                      <Clock className="w-3 h-3" />
                      {formatThaiDate(entry.timestamp, lang)} · {formatTime(entry.timestamp)}
                    </span>
                  </div>
                  <p className="text-xs text-slate-700 mt-1">
                    {lang === 'th' ? entry.detailTh : entry.detailEn}
                  </p>
                  <span className="inline-block mt-1 text-[10px] font-mono text-slate-400">
                    Target: {entry.target}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function SummaryBox({
  label,
  count,
  tone,
}: {
  label: string;
  count: number;
  tone: 'emerald' | 'teal' | 'rose' | 'slate';
}) {
  const styles = {
    emerald: 'bg-emerald-50 border-emerald-200 text-emerald-900',
    teal: 'bg-teal-50 border-teal-200 text-teal-900',
    rose: 'bg-rose-50 border-rose-200 text-rose-900',
    slate: 'bg-slate-50 border-slate-200 text-slate-800',
  };
  return (
    <div className={cn('p-3 rounded-xl border', styles[tone])}>
      <span className="text-[11px] opacity-80 block">{label}</span>
      <span className="text-xl font-bold font-mono tabular-nums">{count}</span>
    </div>
  );
}
