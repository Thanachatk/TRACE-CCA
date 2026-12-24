import React, { useMemo, useState } from 'react';
import { Search, UserCheck, Calendar, CheckCircle2, ArrowUpRight } from 'lucide-react';
import { BILE_DUCT_REFERENCES } from '../data/mockData';
import { EvidenceReference, Language, OrganType } from '../types/onco';
import { Badge, Button, Card, Input, Modal, Select } from '../components/ui/primitives';
import { formatThaiDate } from '../lib/utils';

interface LibraryPageProps {
  lang: Language;
}

export function LibraryPage({ lang }: LibraryPageProps) {
  const [query, setQuery] = useState('');
  const [organ, setOrgan] = useState<'all' | OrganType>('all');
  const [selectedRef, setSelectedRef] = useState<EvidenceReference | null>(null);

  const items = useMemo(() => {
    const q = query.trim().toLowerCase();
    return BILE_DUCT_REFERENCES.filter((ref) => {
      const matchOrgan = organ === 'all' || ref.organ === organ;
      const matchQuery =
        !q ||
        ref.refCode.toLowerCase().includes(q) ||
        ref.titleTh.toLowerCase().includes(q) ||
        ref.titleEn.toLowerCase().includes(q) ||
        ref.diagnosisTh.toLowerCase().includes(q) ||
        ref.tags.some((t) => t.toLowerCase().includes(q));
      return matchOrgan && matchQuery;
    });
  }, [query, organ]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            {lang === 'th' ? 'คลังภาพกรณีอ้างอิงที่ผู้เชี่ยวชาญยืนยันแล้ว (CBIR)' : 'Expert-Verified Prototype Evidence Library (CBIR)'}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {lang === 'th'
              ? 'ภาพต้นแบบและค่าสัณฐานวิทยาที่ใช้เป็นหลักฐานเปรียบเทียบสำหรับ Content-Based Image Retrieval'
              : 'Labeled pathology prototypes powering transparent evidence retrieval and comparison.'}
          </p>
        </div>
        <div className="flex gap-2 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={lang === 'th' ? 'ค้นหา REF code, ชนิดมะเร็ง...' : 'Search REF code, diagnosis...'}
              className="pl-9 bg-white"
            />
          </div>
          <Select value={organ} onChange={(e) => setOrgan(e.target.value as 'all' | OrganType)} className="w-36">
            <option value="all">{lang === 'th' ? 'ทั้งหมด' : 'All'}</option>
            <option value="bile_duct">{lang === 'th' ? 'ท่อน้ำดี' : 'Bile duct'}</option>
          </Select>
        </div>
      </div>

      {items.length === 0 && <p className="rounded-xl bg-white border border-slate-200 p-5 text-sm text-slate-600">{lang === 'th' ? 'ยังไม่มีภาพอ้างอิงมะเร็งท่อน้ำดีในคลัง' : 'No bile duct reference slides are available yet.'}</p>}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {items.map((ref) => {
          const isBenign = ref.grade.toLowerCase().includes('benign');
          return (
            <Card
              key={ref.id}
              onClick={() => setSelectedRef(ref)}
              className="overflow-hidden flex flex-col hover:border-teal-300 transition-all cursor-pointer group"
            >
              <div className="relative h-44 bg-slate-950 overflow-hidden">
                <img
                  src={ref.imageUrl}
                  alt={ref.titleEn}
                  className="w-full h-full object-cover scale-[1.55] group-hover:scale-[1.7] transition-transform duration-300"
                  style={{ objectPosition: ref.cropOrigin }}
                />
                <div className="absolute top-3 left-3 flex items-center gap-1.5">
                  <span className="font-mono text-[10px] font-semibold px-2 py-0.5 rounded bg-slate-950/85 text-teal-300 border border-teal-500/30">
                    {ref.refCode}
                  </span>
                </div>
                <div className="absolute bottom-2.5 right-2.5">
                  <Badge variant={isBenign ? 'low' : 'teal'}>
                    {ref.grade}
                  </Badge>
                </div>
              </div>

              <div className="p-4 flex-1 flex flex-col space-y-3">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">
                    {lang === 'th' ? ref.titleTh : ref.titleEn}
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5 line-clamp-2">
                    {lang === 'th' ? ref.diagnosisTh : ref.diagnosisEn}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2 p-2.5 rounded-lg bg-slate-50 border border-slate-100 text-[11px] font-mono">
                  <div>
                    <span className="text-[10px] text-slate-400 font-sans block">N/C Ratio</span>
                    <span className="font-semibold text-slate-800">{ref.keyMetrics.ncRatio}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 font-sans block">Mitosis</span>
                    <span className="font-semibold text-slate-800">{ref.keyMetrics.mitosis}</span>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1">
                  {ref.tags.map((t) => (
                    <span
                      key={t}
                      className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px] font-mono"
                    >
                      {t}
                    </span>
                  ))}
                </div>

                <div className="mt-auto pt-2.5 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
                  <span className="inline-flex items-center gap-1 truncate">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span className="truncate">{ref.verifiedBy}</span>
                  </span>
                  <span className="text-teal-700 font-medium inline-flex items-center gap-0.5 shrink-0">
                    {lang === 'th' ? 'ดูรายละเอียด' : 'Inspect'}
                    <ArrowUpRight className="w-3 h-3" />
                  </span>
                </div>
              </div>
            </Card>
          );
        })}
      </div>

      {/* Reference Detail Modal */}
      <Modal
        open={Boolean(selectedRef)}
        onClose={() => setSelectedRef(null)}
        maxWidthClass="max-w-2xl"
        title={selectedRef ? `${selectedRef.refCode} — ${lang === 'th' ? selectedRef.titleTh : selectedRef.titleEn}` : ''}
        description={selectedRef?.sourceDataset}
      >
        {selectedRef && (
          <div className="p-5 space-y-4">
            <div className="relative h-60 rounded-xl overflow-hidden bg-slate-950 border border-slate-200">
              <img
                src={selectedRef.imageUrl}
                alt={selectedRef.titleEn}
                className="w-full h-full object-cover scale-[1.85]"
                style={{ objectPosition: selectedRef.cropOrigin }}
              />
              <div className="absolute bottom-3 left-3 px-2.5 py-1 rounded bg-slate-950/80 text-[10px] font-mono text-white border border-white/15">
                {selectedRef.grade} · 40× Reference Patch
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <MetricChip label="Pleomorphism" value={selectedRef.keyMetrics.pleomorphism} />
              <MetricChip label="N/C Ratio" value={selectedRef.keyMetrics.ncRatio} />
              <MetricChip label="Mitosis" value={selectedRef.keyMetrics.mitosis} />
              <MetricChip label="Architecture" value={selectedRef.keyMetrics.architecture} />
            </div>

            <div className="p-3.5 rounded-xl bg-teal-50/50 border border-teal-200/80 text-xs leading-relaxed text-slate-700">
              <p className="font-semibold text-teal-900 mb-1">
                {lang === 'th' ? 'ความเห็นฉันทามติจากแพทย์ผู้เชี่ยวชาญ' : 'Expert Pathologist Consensus Note'}
              </p>
              <p>{lang === 'th' ? selectedRef.consensusNoteTh : selectedRef.consensusNoteEn}</p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 pt-1">
              <div className="flex items-center gap-4">
                <span className="inline-flex items-center gap-1">
                  <UserCheck className="w-3.5 h-3.5 text-emerald-600" />
                  {selectedRef.verifiedBy}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-slate-400" />
                  {formatThaiDate(selectedRef.verifiedDate, lang)}
                </span>
              </div>
              <Button variant="outline" size="sm" onClick={() => setSelectedRef(null)}>
                {lang === 'th' ? 'ปิด' : 'Close'}
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

function MetricChip({ label, value }: { label: string; value: string }) {
  return (
    <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
      <span className="text-[10px] text-slate-400 block">{label}</span>
      <span className="text-xs font-mono font-semibold text-slate-900 tabular-nums">{value}</span>
    </div>
  );
}
