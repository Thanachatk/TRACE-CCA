import React, { useMemo, useState } from 'react';
import {
  Search,
  UploadCloud,
  ShieldAlert,
  CheckCircle2,
  Clock,
  FileSearch,
  ArrowRight,
  Activity,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  AreaChart,
  Area,
  CartesianGrid,
} from 'recharts';
import { Language, OrganType, PathologyCase } from '../types/onco';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  Select,
} from '../components/ui/primitives';
import { cn, formatThaiDate } from '../lib/utils';

interface OverviewPageProps {
  cases: PathologyCase[];
  onOpenCase: (caseId: string) => void;
  onGoToUpload: () => void;
  lang: Language;
}

export function OverviewPage({ cases, onOpenCase, onGoToUpload, lang }: OverviewPageProps) {
  const [query, setQuery] = useState('');
  const [organFilter, setOrganFilter] = useState<'all' | OrganType>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  const filtered = useMemo(() => {
    return cases.filter((c) => {
      const q = query.trim().toLowerCase();
      const matchQuery =
        !q ||
        c.id.toLowerCase().includes(q) ||
        c.patientPseudonym.toLowerCase().includes(q) ||
        c.primaryFindingTh.toLowerCase().includes(q) ||
        c.primaryFindingEn.toLowerCase().includes(q) ||
        c.organLabelTh.toLowerCase().includes(q);
      const matchOrgan = organFilter === 'all' || c.organ === organFilter;
      const matchStatus = statusFilter === 'all' || c.overallStatus === statusFilter;
      return matchQuery && matchOrgan && matchStatus;
    });
  }, [cases, query, organFilter, statusFilter]);

  const totalClaims = cases.reduce((sum, c) => sum + c.claims.length, 0);
  const acceptedClaims = cases.reduce(
    (sum, c) => sum + c.claims.filter((cl) => cl.status === 'accepted').length,
    0
  );
  const editedClaims = cases.reduce(
    (sum, c) => sum + c.claims.filter((cl) => cl.status === 'edited').length,
    0
  );
  const rejectedClaims = cases.reduce(
    (sum, c) => sum + c.claims.filter((cl) => cl.status === 'rejected').length,
    0
  );
  const reviewedClaims = acceptedClaims + editedClaims + rejectedClaims;
  const abstainedCount = cases.filter((c) => c.overallStatus === 'abstained').length;
  const needsReviewCount = cases.filter(
    (c) => c.overallStatus === 'needs_review' || c.overallStatus === 'in_review'
  ).length;

  const statusChartData = [
    {
      name: lang === 'th' ? 'รอตรวจทาน' : 'Needs Review',
      count: cases.filter((c) => c.overallStatus === 'needs_review' || c.overallStatus === 'in_review').length,
    },
    {
      name: lang === 'th' ? 'ยืนยันแล้ว' : 'Verified',
      count: cases.filter((c) => c.overallStatus === 'verified').length,
    },
    {
      name: lang === 'th' ? 'งดสรุป (QC)' : 'Abstained',
      count: abstainedCount,
    },
  ];

  const trendData = [
    { week: 'W1', qcPass: 88, abstained: 12 },
    { week: 'W2', qcPass: 91, abstained: 9 },
    { week: 'W3', qcPass: 86, abstained: 14 },
    { week: 'W4', qcPass: 94, abstained: 6 },
    { week: 'W5', qcPass: 92, abstained: 8 },
  ];

  const statusBadge = (status: PathologyCase['overallStatus']) => {
    if (status === 'verified') return <Badge variant="low">{lang === 'th' ? 'ยืนยันแล้ว' : 'Verified'}</Badge>;
    if (status === 'abstained') return <Badge variant="abstain">{lang === 'th' ? 'งดสรุป (Abstain)' : 'Abstained'}</Badge>;
    if (status === 'in_review') return <Badge variant="teal">{lang === 'th' ? 'กำลังตรวจทาน' : 'In Review'}</Badge>;
    return <Badge variant="moderate">{lang === 'th' ? 'รอตรวจทาน' : 'Needs Review'}</Badge>;
  };

  return (
    <div className="space-y-5">
      {/* KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
        <KpiCard
          label={lang === 'th' ? 'เคสรอแพทย์ตรวจทาน' : 'Cases Awaiting Review'}
          value={String(needsReviewCount)}
          sub={lang === 'th' ? `จากทั้งหมด ${cases.length} เคสในคิว` : `of ${cases.length} total active cases`}
          icon={<Clock className="w-4 h-4 text-amber-600" />}
          accent="bg-amber-50 border-amber-200/80"
        />
        <KpiCard
          label={lang === 'th' ? 'ข้อสรุปที่ตรวจทานแล้ว' : 'Reviewed Claims'}
          value={`${reviewedClaims}/${totalClaims}`}
          sub={
            lang === 'th'
              ? `ยืนยัน ${acceptedClaims} · แก้ไข ${editedClaims} · ปฏิเสธ ${rejectedClaims}`
              : `${acceptedClaims} accepted · ${editedClaims} edited · ${rejectedClaims} rejected`
          }
          icon={<CheckCircle2 className="w-4 h-4 text-emerald-600" />}
          accent="bg-emerald-50 border-emerald-200/80"
        />
        <KpiCard
          label={lang === 'th' ? 'งดสรุป (ไม่มีหลักฐานไม่สรุป)' : 'Safety Abstentions'}
          value={String(abstainedCount)}
          sub={lang === 'th' ? 'แจ้งสแกนซ้ำเพื่อความปลอดภัย' : 'Blocked by optical QC gate'}
          icon={<ShieldAlert className="w-4 h-4 text-slate-600" />}
          accent="bg-slate-100 border-slate-300"
        />
        <KpiCard
          label={lang === 'th' ? 'ค่าเฉลี่ยความคมชัด QC' : 'Median Slide QC Score'}
          value={
            String(
              Math.round(cases.reduce((s, c) => s + c.quality.overallScore, 0) / Math.max(1, cases.length))
            ) + '/100'
          }
          sub={lang === 'th' ? 'เกณฑ์ขั้นต่ำของระบบคือ 70/100' : 'Minimum diagnostic threshold: 70'}
          icon={<Activity className="w-4 h-4 text-teal-700" />}
          accent="bg-teal-50 border-teal-200/80"
        />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle>{lang === 'th' ? 'สถานะคิวตรวจทานปัจจุบัน' : 'Current Queue Breakdown'}</CardTitle>
            <CardDescription>
              {lang === 'th'
                ? 'แบ่งตามผลการตรวจสอบคุณภาพและการยืนยันโดยแพทย์'
                : 'Cases grouped by verification & QC abstention status'}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-[200px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={statusChartData} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#475569' }} axisLine={false} tickLine={false} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <Tooltip
                    cursor={{ fill: '#F1F5F9' }}
                    contentStyle={{ fontSize: 12, borderRadius: 10, border: '1px solid #E2E8F0' }}
                  />
                  <Bar dataKey="count" fill="#0F766E" radius={[6, 6, 0, 0]} maxBarSize={48} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-7">
          <CardHeader className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
            <div>
              <CardTitle>{lang === 'th' ? 'แนวโน้มคุณภาพสไลด์ & อัตราการระงับผล (%)' : 'Weekly QC Pass vs Abstention Rate (%)'}</CardTitle>
              <CardDescription>
                {lang === 'th'
                  ? 'แสดงความโปร่งใสของด่านตรวจคุณภาพก่อนส่งเข้าสู่โมเดล (ข้อมูลจำลอง 5 สัปดาห์)'
                  : 'Simulated 5-week transparency report across hospital scanner batches'}
              </CardDescription>
            </div>
            <div className="flex items-center gap-3 text-[11px] shrink-0 pt-0.5">
              <span className="inline-flex items-center gap-1.5 text-teal-800 font-medium">
                <span className="w-3 h-0.5 bg-teal-700 rounded-full" />
                {lang === 'th' ? 'ผ่านเกณฑ์ QC' : 'QC Passed'}
              </span>
              <span className="inline-flex items-center gap-1.5 text-slate-600 font-medium">
                <span className="w-3 h-0.5 border-t-2 border-dashed border-slate-500" />
                {lang === 'th' ? 'งดสรุป / สแกนซ้ำ' : 'Abstained'}
              </span>
            </div>
          </CardHeader>
          <CardContent>
            <div className="h-[200px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trendData} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis dataKey="week" tick={{ fontSize: 11, fill: '#475569' }} axisLine={false} tickLine={false} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ fontSize: 12, borderRadius: 10, border: '1px solid #E2E8F0' }} />
                  <Area
                    type="monotone"
                    dataKey="qcPass"
                    name={lang === 'th' ? 'ผ่านเกณฑ์ (%)' : 'QC Passed (%)'}
                    stroke="#0F766E"
                    fill="#CCFBF1"
                    strokeWidth={2}
                  />
                  <Area
                    type="monotone"
                    dataKey="abstained"
                    name={lang === 'th' ? 'งดสรุป/สแกนซ้ำ (%)' : 'Abstained (%)'}
                    stroke="#64748B"
                    fill="#E2E8F0"
                    strokeWidth={1.8}
                    strokeDasharray="4 2"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Case Queue Table */}
      <Card>
        <CardHeader className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <CardTitle>{lang === 'th' ? 'รายการเคสตรวจวินิจฉัย' : 'Diagnostic Case Queue'}</CardTitle>
            <CardDescription>
              {lang === 'th'
                ? 'ค้นหาและกรองเคสตามอวัยวะหรือสถานะ เพื่อเปิดตรวจสอบในพื้นที่วิเคราะห์หลัก'
                : 'Search and filter cases to open interactive evidence review.'}
            </CardDescription>
          </div>
          <Button variant="primary" size="sm" onClick={onGoToUpload}>
            <UploadCloud className="w-3.5 h-3.5" />
            {lang === 'th' ? 'อัปโหลดสไลด์ใหม่' : 'Upload New Slide'}
          </Button>
        </CardHeader>

        {/* Filters */}
        <div className="px-5 py-3 bg-slate-50/70 border-b border-slate-100 flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                lang === 'th'
                  ? 'ค้นหา Case ID, รหัสผู้ป่วย, อวัยวะ หรือผลเบื้องต้น...'
                  : 'Search Case ID, pseudonym, organ, or finding...'
              }
              className="pl-9 bg-white"
            />
          </div>
          <Select
            value={organFilter}
            onChange={(e) => setOrganFilter(e.target.value as 'all' | OrganType)}
            className="sm:w-44"
          >
            <option value="all">{lang === 'th' ? 'ทุกเคส' : 'All cases'}</option>
            <option value="bile_duct">{lang === 'th' ? 'ท่อน้ำดี' : 'Bile duct'}</option>
          </Select>
          <Select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="sm:w-48"
          >
            <option value="all">{lang === 'th' ? 'ทุกสถานะ' : 'All Statuses'}</option>
            <option value="needs_review">{lang === 'th' ? 'รอตรวจทาน' : 'Needs Review'}</option>
            <option value="in_review">{lang === 'th' ? 'กำลังตรวจทาน' : 'In Review'}</option>
            <option value="verified">{lang === 'th' ? 'ยืนยันแล้ว' : 'Verified'}</option>
            <option value="abstained">{lang === 'th' ? 'งดสรุป (Abstain)' : 'Abstained'}</option>
          </Select>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-slate-100 text-slate-500 text-left bg-white">
                <th className="py-3 px-5 font-medium">{lang === 'th' ? 'สไลด์ / เคส' : 'Slide / Case'}</th>
                <th className="py-3 px-3 font-medium">{lang === 'th' ? 'อวัยวะ & ชนิดสิ่งส่งตรวจ' : 'Organ & Specimen'}</th>
                <th className="py-3 px-3 font-medium">{lang === 'th' ? 'ข้อสรุปเบื้องต้น' : 'Primary Finding'}</th>
                <th className="py-3 px-3 font-medium">{lang === 'th' ? 'คุณภาพภาพ' : 'Image QC'}</th>
                <th className="py-3 px-3 font-medium">{lang === 'th' ? 'สถานะ' : 'Status'}</th>
                <th className="py-3 px-5 font-medium text-right">{lang === 'th' ? 'เปิดตรวจ' : 'Action'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-slate-500">
                    <FileSearch className="w-6 h-6 mx-auto text-slate-300 mb-2" />
                    {lang === 'th' ? 'ไม่พบเคสที่ตรงกับเงื่อนไขการค้นหา' : 'No matching cases found.'}
                  </td>
                </tr>
              ) : (
                filtered.map((c) => (
                  <tr
                    key={c.id}
                    onClick={() => onOpenCase(c.id)}
                    className={cn(
                      'transition-colors cursor-pointer',
                      c.overallStatus === 'abstained'
                        ? 'bg-slate-50/70 hover:bg-slate-100/80'
                        : 'hover:bg-teal-50/35'
                    )}
                  >
                    <td className="py-3 px-5">
                      <div className="flex items-center gap-3">
                        <img
                          src={c.imageUrl}
                          alt={c.id}
                          className="w-11 h-11 rounded-lg object-cover border border-slate-200 shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="font-mono font-semibold text-slate-900">{c.id}</span>
                            {c.urgency === 'stat' && (
                              <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-rose-100 text-rose-700">
                                STAT
                              </span>
                            )}
                          </div>
                          <span className="text-[11px] text-slate-500 block">
                            {c.patientPseudonym} · {formatThaiDate(c.receivedDate, lang)}
                          </span>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-3">
                      <span className="font-medium text-slate-900 block">
                        {lang === 'th' ? c.organLabelTh : c.organLabelEn}
                      </span>
                      <span className="text-[11px] text-slate-500">
                        {lang === 'th' ? c.specimenTypeTh : c.specimenTypeEn}
                      </span>
                    </td>
                    <td className="py-3 px-3 max-w-[260px]">
                      <p className="text-slate-800 line-clamp-2 leading-snug">
                        {lang === 'th' ? c.primaryFindingTh : c.primaryFindingEn}
                      </p>
                    </td>
                    <td className="py-3 px-3">
                      <div className="flex items-center gap-2 font-mono tabular-nums">
                        <span
                          className={cn(
                            'font-semibold',
                            c.quality.isSufficient ? 'text-emerald-700' : 'text-amber-700'
                          )}
                        >
                          {c.quality.overallScore}
                        </span>
                        <span className="text-[10px] text-slate-400">±{c.epistemicUncertainty}%</span>
                      </div>
                    </td>
                    <td className="py-3 px-3">{statusBadge(c.overallStatus)}</td>
                    <td className="py-3 px-5 text-right">
                      <Button
                        variant="outline"
                        size="xs"
                        onClick={(e) => {
                          e.stopPropagation();
                          onOpenCase(c.id);
                        }}
                      >
                        {lang === 'th' ? 'เปิดวิเคราะห์' : 'Inspect'}
                        <ArrowRight className="w-3 h-3" />
                      </Button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

function KpiCard({
  label,
  value,
  sub,
  icon,
  accent,
}: {
  label: string;
  value: string;
  sub: string;
  icon: React.ReactNode;
  accent: string;
}) {
  return (
    <Card className="p-4 flex items-start justify-between gap-3">
      <div className="min-w-0">
        <p className="text-xs font-medium text-slate-500">{label}</p>
        <p className="text-2xl font-bold text-slate-900 mt-1 font-mono tabular-nums tracking-tight">
          {value}
        </p>
        <p className="text-[11px] text-slate-400 mt-0.5">{sub}</p>
      </div>
      <div className={cn('w-9 h-9 rounded-xl border flex items-center justify-center shrink-0', accent)}>
        {icon}
      </div>
    </Card>
  );
}
