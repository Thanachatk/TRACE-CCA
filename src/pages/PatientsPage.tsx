import React, { createContext, useContext, useRef, useState } from 'react';
import { Download, FileSpreadsheet, UploadCloud, Trash2 } from 'lucide-react';
import { Language, PathologyCase } from '../types/onco';
import { CCRASD_HEADERS, CCRASD_ROWS } from '../data/ccrasdSample';

export type PatientRow = Record<string, string>;
type Row = PatientRow;
const SAMPLE_HEADERS = CCRASD_HEADERS;
const SAMPLE_ROWS: Row[] = CCRASD_ROWS;
const SAMPLE_NAME = 'CCRASD-40K · 50-row sample';
const PREVIEW_COLUMNS = ['patient_id', 'age', 'gender', 'bmi', 'liver_fluke_infection', 'jaundice', 'ca19_9', 'bile_duct_dilation', 'disease_class'];

export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [], field = '', quoted = false;
  text = text.replace(/^\uFEFF/, '');
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '"') {
      if (quoted && text[i + 1] === '"') { field += '"'; i++; }
      else quoted = !quoted;
    } else if (!quoted && c === ',') { row.push(field); field = ''; }
    else if (!quoted && (c === '\n' || c === '\r')) {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(field); if (row.some(v => v.trim())) rows.push(row);
      row = []; field = '';
    } else field += c;
  }
  if (quoted) throw new Error('Invalid CSV: unclosed quote.');
  row.push(field); if (row.some(v => v.trim())) rows.push(row);
  return rows;
}

function usePatientDatasetState() {
  const [headers, setHeaders] = useState<string[]>(SAMPLE_HEADERS);
  const [rows, setRows] = useState<Row[]>(SAMPLE_ROWS);
  const [name, setName] = useState(SAMPLE_NAME);
  return { headers, setHeaders, rows, setRows, name, setName };
}
const PatientDatasetContext = createContext<ReturnType<typeof usePatientDatasetState> | null>(null);
export function PatientDatasetProvider({ children }: { children: React.ReactNode }) {
  const dataset = usePatientDatasetState();
  return <PatientDatasetContext.Provider value={dataset}>{children}</PatientDatasetContext.Provider>;
}
export function usePatientDataset() {
  const dataset = useContext(PatientDatasetContext);
  if (!dataset) throw new Error('PatientDatasetProvider is required');
  return dataset;
}

export function PatientsPage({ lang, cases, onOpenCase }: { lang: Language; cases: PathologyCase[]; onOpenCase: (id: string) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const { headers, setHeaders, rows, setRows, name, setName } = usePatientDataset();
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(0);
  const [selected, setSelected] = useState<Row | null>(null);
  const [allColumns, setAllColumns] = useState(false);
  const t = (th: string, en: string) => lang === 'th' ? th : en;
  const load = async (file?: File) => {
    if (!file) return;
    try {
      if (!file.name.toLowerCase().endsWith('.csv')) throw new Error(t('กรุณาเลือกไฟล์ CSV', 'Please select a CSV file.'));
      if (file.size > 10 * 1024 * 1024) throw new Error(t('ไฟล์ต้องไม่เกิน 10 MB', 'File must be under 10 MB.'));
      const data = parseCsv(await file.text());
      const cols = data[0]?.map(v => v.trim().toLowerCase()) || [];
      if (!cols.includes('patient_id') || cols.some(v => !v) || new Set(cols).size !== cols.length)
        throw new Error(t('ต้องมีหัวคอลัมน์ patient_id และชื่อคอลัมน์ไม่ซ้ำกัน', 'A unique header row including patient_id is required.'));
      if (data.length < 2 || data.slice(1).some(r => r.length !== cols.length || !r[cols.indexOf('patient_id')].trim()))
        throw new Error(t('แต่ละแถวต้องมี patient_id และจำนวนคอลัมน์ครบ', 'Each row needs patient_id and the same number of columns.'));
      setHeaders(cols);
      setRows(data.slice(1).map(r => Object.fromEntries(cols.map((c, i) => [c, r[i].trim()]))));
      setSelected(null); setName(file.name); setError(''); setQuery(''); setPage(0);
    } catch (e) { setError(e instanceof Error ? e.message : 'Import failed.'); }
    if (input.current) input.current.value = '';
  };
  const template = () => {
    const url = URL.createObjectURL(new Blob(['patient_id,age,sex,organ,specimen\nP-001,62,M,bile_duct,bile duct biopsy\n'], { type: 'text/csv' }));
    const a = document.createElement('a'); a.href = url; a.download = 'patient-template.csv'; a.click();
    URL.revokeObjectURL(url);
  };
  const visibleHeaders = !allColumns && headers === SAMPLE_HEADERS ? PREVIEW_COLUMNS : headers;
  const filtered = rows.filter(r => headers.some(h => r[h].toLowerCase().includes(query.toLowerCase())));
  return <div className="max-w-6xl mx-auto space-y-5">
    <div className="workspace-heading">
      <div className="workspace-eyebrow"><span /> PATIENT DATA</div>
      <h2>{t('ข้อมูลผู้ป่วย', 'Patient dataset')}</h2>
      <p>{t('นำเข้าและตรวจสอบข้อมูลผู้ป่วยแบบตาราง', 'Import and inspect tabular patient records.')}</p>
    </div>
    <section className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="font-semibold text-slate-900 flex items-center gap-2"><FileSpreadsheet className="w-5 h-5 text-teal-700" />{t('นำเข้าชุดข้อมูล', 'Import dataset')}</h3>
        <button onClick={() => { setSelected(null); setHeaders(SAMPLE_HEADERS); setRows(SAMPLE_ROWS); setName(SAMPLE_NAME); setQuery(''); setPage(0); setError(''); }} className="text-sm text-teal-700">{t('โหลดตัวอย่าง CCRASD', 'Load CCRASD sample')}</button>
        <button onClick={template} className="text-sm text-teal-700 flex items-center gap-2"><Download className="w-4 h-4" />{t('ดาวน์โหลดตัวอย่าง', 'Download template')}</button>
      </div>
      <input ref={input} type="file" accept=".csv,text/csv" className="hidden" onChange={e => void load(e.target.files?.[0])} />
      <button type="button" onClick={() => input.current?.click()} onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); void load(e.dataTransfer.files[0]); }}
        className="w-full border-2 border-dashed border-teal-200 rounded-xl bg-teal-50/50 py-7 px-4 flex flex-col items-center gap-2 text-teal-800 hover:bg-teal-50">
        <UploadCloud className="w-6 h-6" /><span className="font-medium">{t('เลือกไฟล์ CSV หรือลากไฟล์มาวาง', 'Choose or drop a CSV file')}</span>
        <span className="text-xs text-slate-600">{t('ต้องมี patient_id · สูงสุด 10 MB', 'Requires patient_id · up to 10 MB')}</span>
      </button>
      {headers === SAMPLE_HEADERS && <p className="text-xs text-slate-600">{t('ตัวอย่าง 50 แถวจาก CCRASD-40K จำนวน 40,000 แถว สุ่มแยกตามรหัสกลุ่ม แทนที่รหัสผู้ป่วยเดิม ค่า disease_class ยังไม่ได้แปลความหมายทางคลินิก', '50 rows sampled by class from 40,000 CCRASD-40K records. Source IDs were replaced. Disease class codes are not clinically interpreted.')}</p>}
      <p className="text-xs text-slate-500">{t('ข้อมูลอยู่ในหน่วยความจำระหว่างใช้งาน และจะหายเมื่อรีเฟรช กรุณาใช้รหัสแทนชื่อจริง', 'Data is shared during this session and clears on refresh. Use pseudonymous IDs.')}</p>
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
    </section>
    {headers.length > 0 && <section className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><h3 className="font-semibold">{name}</h3><p className="text-xs text-slate-500">{rows.length} {t('แถว', 'rows')} · {headers.length} {t('คอลัมน์', 'columns')}</p></div>
        <button onClick={() => { setSelected(null); setRows([]); setHeaders([]); setName(''); setError(''); }} className="text-sm text-red-700 flex items-center gap-1"><Trash2 className="w-4 h-4" />{t('ล้างข้อมูล', 'Clear')}</button>
      </div>
      <input aria-label={t('ค้นหาข้อมูล', 'Search records')} placeholder={t('ค้นหาข้อมูล…', 'Search records…')} value={query} onChange={e => { setQuery(e.target.value); setPage(0); }} className="border border-slate-300 rounded-lg px-3 py-2 text-sm w-full sm:w-72" />
      {headers === SAMPLE_HEADERS && <label className="flex items-center gap-2 text-xs text-slate-600"><input type="checkbox" checked={allColumns} onChange={e => setAllColumns(e.target.checked)} />{t('แสดงทุกคอลัมน์', 'Show all columns')}</label>}
      <div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead className="bg-slate-100"><tr>{visibleHeaders.map(h => <th key={h} className="px-3 py-2 whitespace-nowrap">{h}</th>)}</tr></thead>
        <tbody>{filtered.slice(page * 50, page * 50 + 50).map((r, i) => <tr key={i} className="border-b border-slate-100">{visibleHeaders.map(h => <td key={h} className="px-3 py-2 whitespace-nowrap">{h === 'patient_id' ? <button className="text-teal-700 underline underline-offset-2" onClick={() => setSelected(r)}>{r[h]}</button> : r[h]}</td>)}</tr>)}</tbody></table></div>
      <div className="flex items-center gap-3 text-xs text-slate-600"><button disabled={!page} onClick={() => setPage(p => p - 1)} className="disabled:opacity-40">{t('ก่อนหน้า', 'Previous')}</button><span>{page + 1} / {Math.max(1, Math.ceil(filtered.length / 50))}</span><button disabled={(page + 1) * 50 >= filtered.length} onClick={() => setPage(p => p + 1)} className="disabled:opacity-40">{t('ถัดไป', 'Next')}</button></div>
    </section>}
    {selected && <section className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4" aria-label={t('รายละเอียดผู้ป่วย', 'Patient details')}>
      <div className="flex justify-between items-center gap-3">
        <h3 className="font-semibold text-lg">{t('รายละเอียดผู้ป่วย', 'Patient details')} · {selected.patient_id}</h3>
        <button className="text-sm text-teal-700" onClick={() => setSelected(null)}>{t('ปิด', 'Close')}</button>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {cases.filter(c => c.patientPseudonym === selected.patient_id).map(c =>
          <button key={c.id} onClick={() => onOpenCase(c.id)} className="rounded-lg bg-teal-700 text-white px-3 py-2 text-sm">
            {t('เปิดเคส', 'Open case')} {c.id}
          </button>
        )}
        {!cases.some(c => c.patientPseudonym === selected.patient_id) && <p className="text-sm text-slate-500">{t('ยังไม่มีเคสภาพสไลด์ที่เชื่อมกับรหัสนี้', 'No slide case is linked to this patient ID yet.')}</p>}
      </div>
      <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {headers.map(h => <div key={h} className="rounded-lg bg-slate-50 p-3 min-w-0">
          <dt className="text-xs text-slate-500">{h}</dt><dd className="text-sm font-medium break-words">{selected[h] || '—'}</dd>
        </div>)}
      </dl>
    </section>}
  </div>;
}
