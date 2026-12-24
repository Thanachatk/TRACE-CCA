import React, { useEffect, useRef, useState } from 'react';
import { Activity, ScanLine, Microscope, ClipboardCheck, UploadCloud, Info } from 'lucide-react';
import { Language } from '../types/onco';
import { usePatientDataset } from './PatientsPage';

type ImageKind = 'ultrasound' | 'ct' | 'histology';
type Review = { note: string; status: 'pending' | 'reviewed' | 'refer'; reviewer: string };
type Attachment = { url: string; name: string };
const riskFields = ['age', 'residence', 'raw_freshwater_fish', 'liver_fluke_infection', 'praziquantel_history', 'family_history_biliary_disease', 'family_history_cancer'];
const labels: Record<string, [string, string]> = {
  age: ['อายุ', 'Age'], residence: ['ภูมิลำเนา', 'Residence'],
  raw_freshwater_fish: ['ประวัติกินปลาน้ำจืดดิบ', 'Raw freshwater fish history'],
  liver_fluke_infection: ['ประวัติติดพยาธิใบไม้ตับ', 'Liver fluke infection'],
  praziquantel_history: ['ประวัติรับยาพราซิควอนเทล', 'Praziquantel history'],
  family_history_biliary_disease: ['ประวัติโรคทางเดินน้ำดีในครอบครัว', 'Family history of biliary disease'],
  family_history_cancer: ['ประวัติมะเร็งในครอบครัว', 'Family history of cancer'],
};

export function ScreeningPage({ lang, onGoToPatients }: { lang: Language; onGoToPatients: () => void }) {
  const { rows, name } = usePatientDataset();
  const [patientId, setPatientId] = useState('');
  const [step, setStep] = useState(0);
  const [attachments, setAttachments] = useState<Record<string, Partial<Record<ImageKind, Attachment>>>>({});
  const [reviews, setReviews] = useState<Record<string, Review>>({});
  const [message, setMessage] = useState('');
  const t = (th: string, en: string) => lang === 'th' ? th : en;
  const patient = rows.find(r => r.patient_id === patientId) || rows[0];
  const id = patient?.patient_id || '';
  const images = attachments[id] || {};
  const review = reviews[id] || { note: '', status: 'pending' as const, reviewer: '' };
  const stageNames = ['Stratify', 'Detect', 'Ground', 'Verify'];
  const stageIcons = [Activity, ScanLine, Microscope, ClipboardCheck];
  const steps = [t('คัดกรองความเสี่ยง', 'Stratify'), t('ดูภาพรังสี', 'Detect'), t('ดูพยาธิวิทยา', 'Ground'), t('ตรวจทาน', 'Verify')];

  const urls = useRef(new Set<string>());
  useEffect(() => {
    const activeUrls = urls.current;
    return () => { activeUrls.forEach(url => URL.revokeObjectURL(url)); activeUrls.clear(); };
  }, []);
  useEffect(() => {
    urls.current.forEach(url => URL.revokeObjectURL(url));
    urls.current.clear();
    setAttachments({});
    setReviews({});
    setPatientId('');
    setMessage('');
  }, [rows]);

  const attach = (kind: ImageKind, file?: File) => {
    if (!file || !id) return;
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type) || file.size > 10 * 1024 * 1024) {
      setMessage(t('รองรับ PNG, JPEG, WEBP ไม่เกิน 10 MB', 'Use PNG, JPEG or WEBP up to 10 MB.'));
      return;
    }
    const attachment = { url: URL.createObjectURL(file), name: file.name };
    const previous = attachments[id]?.[kind];
    if (previous && urls.current.has(previous.url)) { URL.revokeObjectURL(previous.url); urls.current.delete(previous.url); }
    urls.current.add(attachment.url);
    setAttachments(prev => ({ ...prev, [id]: { ...prev[id], [kind]: attachment } }));
    setReviews(prev => ({ ...prev, [id]: { note: '', reviewer: '', status: 'pending' } }));
    setMessage('');
  };
  const selectDemo = (kind: 'ct' | 'histology', path: string, name: string) => {
    if (!id) return;
    const previous = attachments[id]?.[kind];
    if (previous && urls.current.has(previous.url)) { URL.revokeObjectURL(previous.url); urls.current.delete(previous.url); }
    setAttachments(prev => ({ ...prev, [id]: { ...prev[id], [kind]: { url: path, name } } }));
    setReviews(prev => ({ ...prev, [id]: { note: '', reviewer: '', status: 'pending' } }));
    setMessage('');
  };
  const updateReview = (patch: Partial<Review>) => {
    setReviews(prev => ({ ...prev, [id]: { ...review, ...patch } }));
    setMessage('');
  };
  const save = () => {
    if (!review.reviewer.trim() || !review.note.trim()) {
      setMessage(t('กรุณาระบุผู้ตรวจทานและบันทึกเหตุผล', 'Enter reviewer and review notes.'));
      return;
    }
    updateReview({ status: review.status === 'refer' ? 'refer' : 'reviewed' });
    setMessage(t('บันทึกในเซสชันนี้แล้ว', 'Saved for this session.'));
  };

  return <div className="screening-layout max-w-7xl mx-auto space-y-6">
    <div className="screening-intro">
      <div className="workspace-heading"><p className="screening-kicker">TRACE-CCA</p>
        <h2>{t('คัดกรองมะเร็งท่อน้ำดี', 'Cholangiocarcinoma screening')}</h2>
        <p>{t('ตรวจปัจจัยเสี่ยง ดูภาพ และบันทึกการตรวจทานรายบุคคล', 'Review risk factors, images and individual review notes.')}</p>
      </div>
      <span className="demo-indicator"><span />{t('โหมดสาธิต', 'Demo mode')}</span>
    </div>
    <div className="demo-notice"><Info className="w-4 h-4 shrink-0" />
      <span>{t('ยังไม่มีโมเดลที่ผ่านการตรวจสอบ ใช้เพื่อสาธิตเท่านั้น', 'No validated model is connected. For demonstration only.')}</span>
    </div>
    <section className="patient-bar">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="font-semibold">{t('ผู้ป่วยที่เลือก', 'Selected patient')}</h3>
        <button onClick={onGoToPatients} className="text-sm text-teal-700 underline">{t('จัดการชุดข้อมูล', 'Manage dataset')}</button>
      </div>
      <div className="patient-bar-control"><select aria-label={t('เลือกผู้ป่วย', 'Select patient')} value={id} onChange={e => { setPatientId(e.target.value); setMessage(''); }}
        className="w-full sm:w-80 rounded-lg border border-slate-300 bg-white px-3 py-2">
        {!rows.length && <option value="">{t('ไม่มีข้อมูลผู้ป่วย', 'No patient records')}</option>}
        {rows.map((r, i) => <option key={i} value={r.patient_id}>{r.patient_id} · {r.age || '—'}</option>)}
      </select><p className="text-xs text-slate-500">{name}</p></div>
    </section>
    <div className="stage-navigation">
      {steps.map((s, i) => {
        const Icon = stageIcons[i];
        return <button key={s} onClick={() => { setStep(i); setMessage(''); }} aria-pressed={step === i}
          className={step === i ? 'stage-button selected' : 'stage-button'}>
          <Icon className="w-5 h-5 shrink-0" />
          <span><strong>{stageNames[i]}</strong><small>{s}</small></span>
        </button>;
      })}
    </div>
    {patient && <section className="screening-panel space-y-5">
      <div className="panel-title"><div><h3>{steps[step]}</h3><p>{t('รหัสผู้ป่วย', 'Patient ID')} · {id}</p></div>
        <span className="stage-count">{step + 1} / 4</span></div>
      {step === 0 && <>
        <p className="text-sm text-slate-600">{t('แสดงปัจจัยที่มีในชุดข้อมูล ค่าไม่ครบจะระบุว่าไม่มีข้อมูล ยังไม่มีคะแนนความเสี่ยงทางคลินิก', 'Available factors are shown below. Missing values are indicated. No clinical risk score is calculated.')}</p>
        <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {riskFields.map(key => <div key={key} className="bg-slate-50 rounded-lg p-3"><dt className="text-xs text-slate-600">{t(...labels[key])}</dt>
            <dd className="font-medium">{patient[key] || t('ไม่มีข้อมูล', 'Not available')}</dd></div>)}
        </dl>
        <p className="text-xs text-slate-500">{t('รหัส 0/1 และรหัสกลุ่มคงตามไฟล์ต้นทาง โปรดตรวจพจนานุกรมข้อมูลก่อนตีความ', 'Codes are displayed as supplied. Consult the data dictionary before interpreting them.')}</p>
      </>}
      {(step === 1 || step === 2) && (() => {
        const kind: ImageKind = step === 1 ? 'ultrasound' : 'histology';
        const galleryKinds: ('ct' | 'histology')[] = step === 1 ? ['ct'] : ['histology'];
        return <div className="space-y-4">
          <p className="text-sm text-slate-600">{t('แนบภาพเพื่อดูด้วยตนเอง ยังไม่มีการชี้ตำแหน่งอัตโนมัติ', 'Attach an image for manual viewing. Automated localization is unavailable.')}</p>
          <label className="upload-strip">{<UploadCloud className="w-5 h-5 text-teal-700" />}<span>{step === 1 ? t('แนบภาพอัลตราซาวด์', 'Attach ultrasound') : t('แนบภาพ H&E', 'Attach H&E')}</span>
            <input type="file" accept="image/png,image/jpeg,image/webp" onChange={e => attach(kind, e.target.files?.[0])}
              className="block mt-2 text-sm file:rounded-lg file:border-0 file:bg-teal-50 file:text-teal-800 file:px-3 file:py-2" />
          </label>
          {galleryKinds.map(g => <div key={g} className="space-y-2">
            <h4 className="font-semibold text-sm">{g === 'ct' ? t('ตัวอย่าง CT จากภาพที่แนบ', 'CT examples from supplied image') : t('ตัวอย่าง H&E จากภาพที่แนบ', 'H&E examples from supplied image')}</h4>
            <p className="text-xs text-slate-500">{t('ภาพประกอบสาธิต ไม่ใช่หลักฐานยืนยันการวินิจฉัย และไม่ได้เป็นภาพของผู้ป่วยที่เลือก', 'Illustrative examples only. These are not verified diagnoses or images of the selected patient.')}</p>
            <div className="scan-gallery">
              {(g === 'ct' ? ['ct-axial', 'ct-coronal'] : ['he']).flatMap(view => [1, 2, 3, 4, 5].map(n => {
                const path = `/images/cca-demo/${view}-${n}.png`;
                const label = `${view.toUpperCase()} · ${n}`;
                return <button key={path} onClick={() => selectDemo(g, path, `Demo ${label}`)}
                  className={`overflow-hidden rounded-xl border text-left ${images[g]?.url === path ? 'border-teal-600 ring-2 ring-teal-600/30' : 'border-slate-200 hover:border-teal-400'}`}>
                  <img src={path} alt={label} className="w-full aspect-[4/3] object-contain bg-slate-950" />
                  <span className="block px-2 py-2 text-xs text-slate-700">{label} · Demo</span>
                </button>;
              }))}
            </div>
          </div>)}
          {(step === 1 ? [images.ultrasound, images.ct] : [images.histology]).filter((a): a is Attachment => Boolean(a)).map(a =>
            <figure key={a.url}><img src={a.url} alt={a.name} className="max-h-[480px] max-w-full rounded-xl object-contain bg-slate-900" /><figcaption className="text-xs text-slate-500 mt-2">{a.name}</figcaption></figure>
          )}
        </div>;
      })()}
      {step === 3 && <div className="space-y-3">
        <p className="text-sm text-slate-600">{t('สถานะภาพ', 'Images')} · {t('อัลตราซาวด์', 'Ultrasound')} {images.ultrasound ? '✓' : '—'} · CT {images.ct ? '✓' : '—'} · H&E {images.histology ? '✓' : '—'}</p>
        <label className="block text-sm">{t('ผู้ตรวจทาน', 'Reviewer')}<input value={review.reviewer} onChange={e => updateReview({ reviewer: e.target.value })} className="block w-full border border-slate-300 rounded-lg px-3 py-2 mt-1" /></label>
        <label className="block text-sm">{t('บันทึกการตรวจทาน', 'Review notes')}<textarea value={review.note} onChange={e => updateReview({ note: e.target.value })} className="block w-full border border-slate-300 rounded-lg px-3 py-2 mt-1" /></label>
        <select value={review.status} onChange={e => updateReview({ status: e.target.value as Review['status'] })} className="border border-slate-300 rounded-lg px-3 py-2">
          <option value="pending">{t('รอการตรวจทาน', 'Pending review')}</option>
          <option value="reviewed">{t('ตรวจทานแล้ว', 'Reviewed')}</option><option value="refer">{t('ส่งต่อผู้เชี่ยวชาญ', 'Refer to specialist')}</option>
        </select>
        <button onClick={save} className="rounded-lg bg-teal-700 text-white px-4 py-2 text-sm">{t('บันทึกการตรวจทาน', 'Save review')}</button>
        <p className="text-xs text-slate-500">{t('สถานะ', 'Status')} · {review.status === 'pending' ? t('รอตรวจทาน', 'Pending') : review.status === 'refer' ? t('ส่งต่อ', 'Referral') : t('ตรวจทานแล้ว', 'Reviewed')}</p>
      </div>}
      {message && <p role="status" className="text-sm text-teal-800">{message}</p>}
    </section>}
  </div>;
}
