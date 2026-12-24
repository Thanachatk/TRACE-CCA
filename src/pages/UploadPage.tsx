import React, { useEffect, useRef, useState } from 'react';
import {
  UploadCloud,
  FileImage,
  CheckCircle2,
  AlertTriangle,
  ShieldAlert,
  Sparkles,
  X,
  ArrowRight,
  Microscope,
} from 'lucide-react';
import { Language, OrganType, PathologyCase } from '../types/onco';
import { buildCaseFromUpload } from '../data/uploadBuilder';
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
  Textarea,
} from '../components/ui/primitives';
import { cn } from '../lib/utils';

interface UploadPageProps {
  onCreateCase: (newCase: PathologyCase) => void;
  lang: Language;
}

const SAMPLE_SLIDES = [
  {
    id: 'sample-qc',
    titleTh: 'ภาพทดสอบ QC · ภาพเบลอ',
    titleEn: 'Generic QC test · Blurred image',
    organ: 'bile_duct' as OrganType,
    url: '/images/slide-abstained-blur.jpg',
    simulateBadQc: true,
    widthPx: 2048,
    heightPx: 2048,
  },
];

export function UploadPage({ onCreateCase, lang }: UploadPageProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const timersRef = useRef<number[]>([]);
  const [dragActive, setDragActive] = useState(false);

  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [fileName, setFileName] = useState('');
  const [fileMeta, setFileMeta] = useState<{ size: string; dims: string; w: number; h: number } | null>(null);

  // Clinical Form
  const [patientId, setPatientId] = useState('DEMO-002');
  const [ageSex, setAgeSex] = useState('52 ปี · หญิง');
  const [organ, setOrgan] = useState<OrganType>('bile_duct');
  const [specimen, setSpecimen] = useState('Core Needle Biopsy');
  const [stain, setStain] = useState('H&E');
  const [urgency, setUrgency] = useState<'stat' | 'urgent' | 'routine'>('urgent');
  const [clinicalQuestion, setClinicalQuestion] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Pipeline simulation
  const [running, setRunning] = useState(false);
  const [stageIndex, setStageIndex] = useState(-1);

  useEffect(() => {
    return () => {
      timersRef.current.forEach((t) => window.clearTimeout(t));
      timersRef.current = [];
    };
  }, []);

  const stages = [
    {
      th: '1. Quality Gate — ตรวจความคมชัด สี และสิ่งรบกวน',
      en: '1. Quality Gate — Focus, stain & artifact check',
    },
    {
      th: '2. Localize — Vision Foundation Model + MIL Segmentation',
      en: '2. Localize — VFM + MIL region prioritization',
    },
    {
      th: '3. Reason — Instance Segmentation + Concept Bottleneck',
      en: '3. Reason — Morphological concept measurement',
    },
    {
      th: '4. Ground & Verify — CBIR Retrieval + Uncertainty Gate',
      en: '4. Ground & Verify — CBIR matching & uncertainty',
    },
  ];

  const loadLocalFile = (file: File) => {
    const valid = ['image/png', 'image/jpeg', 'image/webp', 'image/tiff'];
    if (!valid.includes(file.type) && !file.name.match(/\.(png|jpg|jpeg|webp|tif|tiff|svs)$/i)) {
      setErrors((e) => ({
        ...e,
        file:
          lang === 'th'
            ? 'รองรับไฟล์ภาพ .PNG, .JPG, .WEBP, .TIFF หรือ .SVS เท่านั้น'
            : 'Please upload a .PNG, .JPG, .WEBP, .TIFF, or .SVS file.',
      }));
      return;
    }

    setErrors((e) => ({ ...e, file: '' }));
    setFileName(file.name);
    const sizeLabel =
      file.size > 1024 * 1024
        ? `${(file.size / (1024 * 1024)).toFixed(2)} MB`
        : `${Math.round(file.size / 1024)} KB`;

    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      setPreviewUrl(result);
      const img = new Image();
      img.onload = () => {
        setFileMeta({
          size: sizeLabel,
          dims: `${img.naturalWidth} × ${img.naturalHeight} px`,
          w: img.naturalWidth,
          h: img.naturalHeight,
        });
      };
      img.src = result;
    };
    reader.readAsDataURL(file);
  };

  const loadSample = (sample: (typeof SAMPLE_SLIDES)[number]) => {
    setErrors((e) => ({ ...e, file: '' }));
    setPreviewUrl(sample.url);
    setFileName(`${sample.id}.jpg`);
    setOrgan(sample.organ);
    setFileMeta({
      size: sample.simulateBadQc ? '0.68 MB' : '1.28 MB',
      dims: `${sample.widthPx} × ${sample.heightPx} px`,
      w: sample.widthPx,
      h: sample.heightPx,
    });
  };

  const validate = () => {
    const next: Record<string, string> = {};
    if (!previewUrl) {
      next.file =
        lang === 'th'
          ? 'กรุณาอัปโหลดไฟล์ภาพหรือเลือกภาพตัวอย่างด้านล่าง'
          : 'Please upload an image or pick a sample slide.';
    }
    if (!patientId.trim()) {
      next.patientId = lang === 'th' ? 'กรุณาระบุรหัสผู้ป่วยแฝง (Pseudonym)' : 'Patient pseudonym is required.';
    }
    if (!specimen.trim()) {
      next.specimen = lang === 'th' ? 'กรุณาระบุชนิดสิ่งส่งตรวจ' : 'Specimen type is required.';
    }
    if (!clinicalQuestion.trim()) {
      next.clinicalQuestion =
        lang === 'th'
          ? 'กรุณาระบุคำถามทางคลินิกเพื่อช่วยจำกัดขอบเขตหลักฐาน'
          : 'Please enter a clinical question to guide grounded analysis.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate() || !previewUrl || running) return;

    timersRef.current.forEach((t) => window.clearTimeout(t));
    timersRef.current = [];
    setRunning(true);
    setStageIndex(0);

    const w = fileMeta?.w || 2048;
    const h = fileMeta?.h || 2048;

    timersRef.current = [
      window.setTimeout(() => setStageIndex(1), 650),
      window.setTimeout(() => setStageIndex(2), 1350),
      window.setTimeout(() => setStageIndex(3), 2050),
      window.setTimeout(() => {
        const newCase = buildCaseFromUpload({
          fileName,
          previewUrl,
          imageWidthPx: w,
          imageHeightPx: h,
          patientId,
          ageSex,
          organ,
          specimen,
          stain,
          urgency,
          clinicalQuestion,
          simulateBadQc: true,
        });
        setRunning(false);
        timersRef.current = [];
        onCreateCase(newCase);
      }, 2750),
    ];
  };

  return (
    <div className="max-w-5xl mx-auto space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            {lang === 'th' ? 'อัปโหลดภาพทางการแพทย์ & ตรวจคุณภาพก่อนวิเคราะห์' : 'Upload Medical Image & Pre-Analysis QC Gate'}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {lang === 'th'
              ? 'ต้นแบบรองรับการอัปโหลดภาพจริงจากเครื่อง (ประมวลผลฝั่ง Frontend เท่านั้น) พร้อมด่านจำลอง QC Gate เพื่อแสดงหลัก “ไม่มีหลักฐาน ไม่สรุป”'
              : 'Client-side preview only (no backend). Try uploading any local image or load a sample slide including a Low-QC test.'}
          </p>
        </div>
        <Badge variant="teal">
          <Sparkles className="w-3 h-3" />
          {lang === 'th' ? 'ประมวลผลฝั่ง Client Mockup' : 'Client-Side Prototype'}
        </Badge>
      </div>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <Card className="lg:col-span-6">
          <CardHeader>
            <CardTitle>{lang === 'th' ? '1. ไฟล์ภาพสไลด์ / พยาธิวิทยา' : '1. Medical Slide Image'}</CardTitle>
            <CardDescription>
              {lang === 'th'
                ? 'รองรับ PNG, JPG, WEBP (จำลองการรับไฟล์ WSI: .SVS / .TIFF)'
                : 'Supports PNG, JPG, WEBP (simulated WSI: .SVS / .TIFF)'}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <input
              ref={fileRef}
              type="file"
              accept="image/*,.svs,.tif,.tiff"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) loadLocalFile(file);
              }}
            />

            {!previewUrl ? (
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragActive(true);
                }}
                onDragLeave={() => setDragActive(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragActive(false);
                  const file = e.dataTransfer.files?.[0];
                  if (file) loadLocalFile(file);
                }}
                onClick={() => fileRef.current?.click()}
                className={cn(
                  'rounded-2xl border-2 border-dashed p-8 text-center transition-all cursor-pointer flex flex-col items-center justify-center gap-2.5 min-h-[240px]',
                  dragActive
                    ? 'border-teal-600 bg-teal-50/60'
                    : errors.file
                    ? 'border-rose-300 bg-rose-50/40'
                    : 'border-slate-200 hover:border-teal-400 hover:bg-slate-50/70'
                )}
              >
                <div className="w-12 h-12 rounded-2xl bg-teal-50 border border-teal-200 flex items-center justify-center">
                  <UploadCloud className="w-6 h-6 text-teal-700" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    {lang === 'th' ? 'ลากไฟล์มาวางที่นี่ หรือคลิกเพื่อเลือกไฟล์' : 'Drop slide image here, or click to browse'}
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    {lang === 'th'
                      ? 'ระบบจะตรวจสอบความคมชัดและสิ่งรบกวนก่อนส่งเข้า AI'
                      : 'Images pass through the automated optical QC gate before inference'}
                  </p>
                </div>
              </div>
            ) : (
              <div className="rounded-xl border border-slate-200 overflow-hidden bg-slate-950">
                <div className="relative aspect-[16/10] overflow-hidden">
                  <img src={previewUrl} alt="Uploaded preview" className="w-full h-full object-cover" />
                  <button
                    type="button"
                    onClick={() => {
                      setPreviewUrl(null);
                      setFileName('');
                      setFileMeta(null);
                    }}
                    className="absolute top-2.5 right-2.5 p-1.5 rounded-lg bg-slate-950/75 text-white hover:bg-rose-600 transition-colors cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                  <div className="absolute bottom-2.5 left-2.5 px-2.5 py-1 rounded-lg bg-slate-950/80 border border-white/15 text-[11px] font-mono text-white flex items-center gap-1.5">
                    <FileImage className="w-3.5 h-3.5 text-teal-400" />
                    <span className="truncate max-w-[200px]">{fileName}</span>
                  </div>
                </div>
                <div className="px-3.5 py-2.5 bg-white flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-mono text-slate-600">
                    {fileMeta?.dims} · {fileMeta?.size}
                  </span>
                  <Badge variant="outline">{lang === 'th' ? 'ยังไม่ได้ประเมิน QC' : 'QC not assessed'}</Badge>
                </div>
              </div>
            )}

            {errors.file && (
              <p className="text-xs text-rose-600 flex items-center gap-1">
                <AlertTriangle className="w-3.5 h-3.5" /> {errors.file}
              </p>
            )}

            <div className="space-y-2 pt-1">
              <p className="text-[11px] font-semibold text-slate-500">
                {lang === 'th' ? 'หรือเลือกภาพตัวอย่างเพื่อทดสอบทันที:' : 'Or load a sample slide immediately:'}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {SAMPLE_SLIDES.map((sample) => (
                  <button
                    key={sample.id}
                    type="button"
                    onClick={() => loadSample(sample)}
                    className={cn(
                      'flex flex-col rounded-xl border overflow-hidden text-left transition-all cursor-pointer',
                      fileName === `${sample.id}.jpg`
                        ? 'border-teal-600 ring-1 ring-teal-600/30'
                        : 'border-slate-200 hover:border-slate-300'
                    )}
                  >
                    <img src={sample.url} alt={sample.titleEn} className="w-full h-14 object-cover" />
                    <span className="p-2 text-[10px] font-medium text-slate-700 leading-snug bg-white">
                      {lang === 'th' ? sample.titleTh : sample.titleEn}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-6">
          <CardHeader>
            <CardTitle>{lang === 'th' ? '2. ข้อมูลบริบททางคลินิก' : '2. Clinical Context Metadata'}</CardTitle>
            <CardDescription>
              {lang === 'th'
                ? 'ใช้ข้อมูลแฝง (De-identified) เพื่อความปลอดภัยของข้อมูลผู้ป่วย'
                : 'Use de-identified patient pseudonyms only.'}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-medium text-slate-700 block mb-1">
                  {lang === 'th' ? 'รหัสผู้ป่วยแฝง (Pseudonym) *' : 'Patient Pseudonym *'}
                </label>
                <Input
                  value={patientId}
                  onChange={(e) => setPatientId(e.target.value)}
                  className={cn(errors.patientId && 'border-rose-400')}
                />
                {errors.patientId && <p className="text-[11px] text-rose-600 mt-1">{errors.patientId}</p>}
              </div>
              <div>
                <label className="text-xs font-medium text-slate-700 block mb-1">
                  {lang === 'th' ? 'อายุ / เพศ' : 'Age / Sex'}
                </label>
                <Input value={ageSex} onChange={(e) => setAgeSex(e.target.value)} />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-medium text-slate-700 block mb-1">
                  {lang === 'th' ? 'อวัยวะเป้าหมาย' : 'Target Organ'}
                </label>
                <Select value={organ} onChange={(e) => setOrgan(e.target.value as OrganType)}>
                  <option value="bile_duct">{lang === 'th' ? 'ท่อน้ำดี (Bile duct)' : 'Bile duct'}</option>
                </Select>
              </div>
              <div>
                <label className="text-xs font-medium text-slate-700 block mb-1">
                  {lang === 'th' ? 'เทคนิคการย้อมสี (Stain)' : 'Stain Protocol'}
                </label>
                <Select value={stain} onChange={(e) => setStain(e.target.value)}>
                  <option value="H&E">H&E (Hematoxylin & Eosin)</option>
                  <option value="IHC-HER2">IHC (HER2)</option>
                  <option value="IHC-Ki67">IHC (Ki-67)</option>
                  <option value="Pap">Pap Smear</option>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-medium text-slate-700 block mb-1">
                  {lang === 'th' ? 'ชนิดสิ่งส่งตรวจ *' : 'Specimen Type *'}
                </label>
                <Input
                  value={specimen}
                  onChange={(e) => setSpecimen(e.target.value)}
                  className={cn(errors.specimen && 'border-rose-400')}
                />
                {errors.specimen && <p className="text-[11px] text-rose-600 mt-1">{errors.specimen}</p>}
              </div>
              <div>
                <label className="text-xs font-medium text-slate-700 block mb-1">
                  {lang === 'th' ? 'ระดับความเร่งด่วน' : 'Priority'}
                </label>
                <Select value={urgency} onChange={(e) => setUrgency(e.target.value as 'stat' | 'urgent' | 'routine')}>
                  <option value="stat">STAT ({lang === 'th' ? 'ด่วนที่สุด' : 'Immediate'})</option>
                  <option value="urgent">{lang === 'th' ? 'ด่วน (Urgent)' : 'Urgent'}</option>
                  <option value="routine">{lang === 'th' ? 'ปกติ (Routine)' : 'Routine'}</option>
                </Select>
              </div>
            </div>

            <div>
              <label className="text-xs font-medium text-slate-700 block mb-1">
                {lang === 'th' ? 'คำถามทางคลินิกที่ต้องการให้ AI ชี้หลักฐาน *' : 'Clinical Question *'}
              </label>
              <Textarea
                rows={3}
                value={clinicalQuestion}
                onChange={(e) => setClinicalQuestion(e.target.value)}
                placeholder={
                  lang === 'th'
                    ? 'เช่น ประเมินความผิดปกติของนิวเคลียส และจัดลำดับ ROI จากชิ้นเนื้อท่อน้ำดี'
                    : 'e.g., Review glandular morphology in a bile duct biopsy.'
                }
                className={cn(errors.clinicalQuestion && 'border-rose-400')}
              />
              {errors.clinicalQuestion && (
                <p className="text-[11px] text-rose-600 mt-1">{errors.clinicalQuestion}</p>
              )}
            </div>

            <p className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-xs text-amber-900">
              {lang === 'th' ? 'ต้นแบบนี้รับภาพเพื่อดูตัวอย่างเท่านั้น ยังไม่มีระบบประเมิน QC หรือวินิจฉัยจริง เคสจะถูกพักรอตรวจสอบ' : 'This prototype previews images only. Automated QC and diagnosis are unavailable. Cases remain blocked for review.'}
            </p>

            {running ? (
              <div className="p-4 rounded-xl bg-slate-900 text-slate-100 space-y-2.5">
                <div className="flex items-center gap-2 text-xs font-semibold text-teal-300">
                  <Microscope className="w-4 h-4 animate-pulse" />
                  {lang === 'th'
                    ? 'กำลังวิเคราะห์ผ่านสถาปัตยกรรม 4 เสาหลักของ TRACE-CCA...'
                    : 'Running TRACE-CCA 4-pillar explainable pipeline...'}
                </div>
                <div className="space-y-1.5">
                  {stages.map((st, idx) => {
                    const done = stageIndex > idx;
                    const active = stageIndex === idx;
                    return (
                      <div
                        key={idx}
                        className={cn(
                          'flex items-center gap-2 text-[11px] px-2.5 py-1.5 rounded-lg transition-colors',
                          done
                            ? 'bg-emerald-950/70 text-emerald-200'
                            : active
                            ? 'bg-teal-900/70 text-white font-medium'
                            : 'text-slate-500'
                        )}
                      >
                        <CheckCircle2
                          className={cn(
                            'w-3.5 h-3.5 shrink-0',
                            done ? 'text-emerald-400' : active ? 'text-teal-300 animate-spin' : 'text-slate-600'
                          )}
                        />
                        <span>{lang === 'th' ? st.th : st.en}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              <Button type="submit" variant="primary" size="lg" className="w-full">
                {lang === 'th' ? 'เริ่มตรวจคุณภาพ & วิเคราะห์แบบอ้างหลักฐาน' : 'Run QC Gate & Grounded Analysis'}
                <ArrowRight className="w-4 h-4" />
              </Button>
            )}
          </CardContent>
        </Card>
      </form>
    </div>
  );
}
