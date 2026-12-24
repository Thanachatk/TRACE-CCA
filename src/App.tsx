import React, { useState } from 'react';
import { X } from 'lucide-react';
import { EVIDENCE_LIBRARY, INITIAL_CASES } from './data/mockData';
import {
  ChatCitation,
  EvidenceReference,
  Language,
  NavRoute,
  PathologyCase,
  VerificationStatus,
} from './types/onco';
import { AppShell, ClinicianRole } from './components/layout/AppShell';
import { ScreeningPage } from './pages/ScreeningPage';
import { PatientsPage, PatientDatasetProvider } from './pages/PatientsPage';
import { WorkspacePage } from './pages/WorkspacePage';
import { UploadPage } from './pages/UploadPage';
import { ChatPage } from './pages/ChatPage';
import { PillarTab } from './components/workspace/InspectorPanel';
import { CompareRefModal } from './components/evidence/CompareRefModal';
import { ChatPanel } from './components/chat/ChatPanel';
import { ToastBanner, ToastState } from './components/ui/primitives';

export default function App() {
  return <PatientDatasetProvider><AppContent /></PatientDatasetProvider>;
}

function AppContent() {
  const [route, setRoute] = useState<NavRoute>('workspace');
  const [patientSection, setPatientSection] = useState<'data' | 'upload'>('data');
  const [lang, setLang] = useState<Language>('th');
  const role: ClinicianRole = 'pathologist';
  const [cases, setCases] = useState<PathologyCase[]>(INITIAL_CASES);
  const [activeCaseId, setActiveCaseId] = useState<string>(INITIAL_CASES[0].id);
  const [selectedRoiId, setSelectedRoiId] = useState<string>(INITIAL_CASES[0].rois[0].id);
  const [activeTab, setActiveTab] = useState<PillarTab>('reason');
  const [highlightedClaimRoiId, setHighlightedClaimRoiId] = useState<string | null>(null);

  const [compareRef, setCompareRef] = useState<EvidenceReference | null>(null);
  const [chatDrawerOpen, setChatDrawerOpen] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);

  const activeCase = cases.find((c) => c.id === activeCaseId) || cases[0];
  const activeRoi = activeCase.rois.find((r) => r.id === selectedRoiId) || activeCase.rois[0];

  const notify = (message: string, tone: ToastState['tone'] = 'info') => {
    setToast({ id: Date.now(), message, tone });
  };

  const handleSelectCase = (caseId: string) => {
    const found = cases.find((c) => c.id === caseId);
    if (!found) return;
    setActiveCaseId(found.id);
    setSelectedRoiId(found.rois[0]?.id || '');
    setHighlightedClaimRoiId(null);
    setActiveTab(found.quality.isSufficient ? 'localize' : 'verify');
  };

  const handleOpenCaseFromQueue = (caseId: string) => {
    handleSelectCase(caseId);
    setRoute('workspace');
  };

  const handleCreateCase = (newCase: PathologyCase) => {
    setCases((prev) => [newCase, ...prev]);
    setActiveCaseId(newCase.id);
    setSelectedRoiId(newCase.rois[0]?.id || '');
    setActiveTab(newCase.quality.isSufficient ? 'localize' : 'verify');
    setRoute('workspace');
    notify(
      newCase.quality.isSufficient
        ? lang === 'th'
          ? `สร้างเคส ${newCase.id} และชี้ตำแหน่ง ROI เรียบร้อยแล้ว`
          : `Created case ${newCase.id} with localized ROIs.`
        : lang === 'th'
        ? `เคส ${newCase.id} ถูกระงับผลอัตโนมัติตามหลัก “ไม่มีหลักฐาน ไม่สรุป”`
        : `Case ${newCase.id} abstained by QC safety gate.`,
      newCase.quality.isSufficient ? 'success' : 'abstain'
    );
  };

  const handleVerifyClaim = (
    claimId: string,
    status: VerificationStatus,
    editedText?: string,
    note?: string
  ) => {
    if (role !== 'pathologist' || !activeCase.quality.isSufficient) return;
    const actor = lang === 'th' ? 'พญ. ณัฐธิดา ศิริวัฒน์' : 'Dr. Natthida Siriwat';
    const roleTh = 'แพทย์พยาธิวิทยา';
    const roleEn = 'Attending Pathologist';

    setCases((prev) =>
      prev.map((c) => {
        if (c.id !== activeCase.id) return c;
        const targetClaim = c.claims.find((cl) => cl.id === claimId);
        const updatedClaims = c.claims.map((cl) =>
          cl.id === claimId
            ? {
                ...cl,
                status,
                editedText: status === 'edited' ? editedText : undefined,
                reviewerNote: note !== undefined ? note : cl.reviewerNote,
                updatedAt: new Date().toISOString(),
                updatedBy: actor,
              }
            : cl
        );

        const allDone = updatedClaims.every((cl) => cl.status !== 'pending');
        const nextOverall: PathologyCase['overallStatus'] =
          c.overallStatus === 'abstained'
            ? 'abstained'
            : allDone
            ? 'verified'
            : 'in_review';

        const actionLabelTh =
          status === 'accepted' ? 'ยืนยันข้อสรุป' : status === 'edited' ? 'แก้ไขข้อสรุป' : 'ปฏิเสธข้อสรุป';
        const prevTextNote =
          status === 'edited' && targetClaim
            ? ` (แก้ไขจากข้อความเดิม: "${targetClaim.statementTh.slice(0, 48)}...")`
            : '';

        return {
          ...c,
          overallStatus: nextOverall,
          claims: updatedClaims,
          auditLog: [
            {
              id: `aud-${Date.now()}`,
              timestamp: new Date().toISOString(),
              actor,
              roleTh,
              roleEn,
              action: status === 'pending' ? 'accepted' : status,
              target: `Claim #${claimId}`,
              detailTh: `${actionLabelTh}${prevTextNote}${note ? ` — ${note}` : ''}`,
              detailEn: `${status.toUpperCase()} claim${note ? ` — ${note}` : ''}`,
            },
            ...c.auditLog,
          ],
        };
      })
    );

    notify(
      lang === 'th'
        ? status === 'accepted'
          ? 'ยืนยันข้อสรุปและบันทึกลง Audit Trail แล้ว'
          : status === 'edited'
          ? 'บันทึกการแก้ไขข้อสรุปเรียบร้อยแล้ว'
          : 'ปฏิเสธข้อสรุปและบันทึกเหตุผลแล้ว'
        : `Claim marked as ${status} and logged to audit trail.`,
      status === 'rejected' ? 'warning' : 'success'
    );
  };

  const handleRequestAction = (type: 'rescan' | 'review') => {
    const actor =
      role === 'pathologist'
        ? lang === 'th' ? 'พญ. ณัฐธิดา ศิริวัฒน์' : 'Dr. Natthida Siriwat'
        : lang === 'th' ? 'พว. สุภาพร เจริญสุข' : 'RN Supaporn Charoen';
    const roleTh = role === 'pathologist' ? 'แพทย์พยาธิวิทยา' : 'พยาบาลประสานงานมะเร็ง';
    const roleEn = role === 'pathologist' ? 'Attending Pathologist' : 'Oncology Care Nurse';

    const detailTh =
      type === 'rescan'
        ? 'ส่งคำขอสแกนสไลด์ซ้ำไปยังห้องปฏิบัติการเนื่องจากไม่ผ่านเกณฑ์คุณภาพภาพ'
        : 'แจ้งเตือนแพทย์พยาธิวิทยาเพื่อเข้าตรวจยืนยันข้อสรุปในเคสนี้';
    const detailEn =
      type === 'rescan'
        ? 'Requested slide re-scan from pathology lab due to failed optical QC.'
        : 'Notified attending pathologist for diagnostic claim review.';

    setCases((prev) =>
      prev.map((c) =>
        c.id !== activeCase.id
          ? c
          : {
              ...c,
              auditLog: [
                {
                  id: `aud-${Date.now()}`,
                  timestamp: new Date().toISOString(),
                  actor,
                  roleTh,
                  roleEn,
                  action: type === 'rescan' ? 'abstained' : 'uploaded',
                  target: activeCase.id,
                  detailTh,
                  detailEn,
                },
                ...c.auditLog,
              ],
            }
      )
    );

    notify(lang === 'th' ? detailTh : detailEn, type === 'rescan' ? 'abstain' : 'info');
  };

  const handleCitationClick = (citation: ChatCitation) => {
    if (citation.type === 'ref' && citation.refId) {
      if (citation.roiId) setSelectedRoiId(citation.roiId);
      const ref = EVIDENCE_LIBRARY.find((r) => r.id === citation.refId);
      if (ref) setCompareRef(ref);
      return;
    }
    if (citation.type === 'roi' && citation.roiId) {
      setSelectedRoiId(citation.roiId);
      setActiveTab('localize');
      setRoute('workspace');
      setChatDrawerOpen(false);
      return;
    }
    if (citation.type === 'metric' && citation.roiId) {
      setSelectedRoiId(citation.roiId);
      setActiveTab('reason');
      setRoute('workspace');
      setChatDrawerOpen(false);
      return;
    }
    if (citation.type === 'quality') {
      setActiveTab('verify');
      setRoute('workspace');
      setChatDrawerOpen(false);
    }
  };

  const abstainedCount = cases.filter((c) => c.overallStatus === 'abstained').length;
  const pendingCount = cases.filter(
    (c) => c.overallStatus === 'needs_review' || c.overallStatus === 'in_review'
  ).length;

  return (
    <>
      <AppShell
        route={route}
        onNavigate={(next) => {
          if (next === 'upload') { setPatientSection('upload'); setRoute('patients'); }
          else { if (next === 'patients') setPatientSection('data'); setRoute(next); }
        }}
        lang={lang}
        onToggleLang={() => setLang((l) => (l === 'th' ? 'en' : 'th'))}
        role={role}
        onChangeRole={() => {}}
        abstainedCount={abstainedCount}
        pendingCount={pendingCount}
        activeCaseId={activeCase.id}
        onOpenChatDrawer={() => setChatDrawerOpen(true)}
      >
        <div hidden={route !== 'screening'}><ScreeningPage lang={lang} onGoToPatients={() => { setPatientSection('data'); setRoute('patients'); }} /></div>
        <div hidden={route !== 'patients'} className="space-y-5">
          <div className="flex gap-2 border-b border-slate-200 pb-3" aria-label={lang === 'th' ? 'ส่วนข้อมูลผู้ป่วย' : 'Patient sections'}>
            {(['data', 'upload'] as const).map(section => <button key={section} onClick={() => setPatientSection(section)}
              aria-pressed={patientSection === section}
              className={patientSection === section ? 'rounded-lg bg-teal-700 text-white px-4 py-2 text-sm' : 'rounded-lg bg-white border border-slate-200 text-slate-700 px-4 py-2 text-sm'}>
              {section === 'data' ? lang === 'th' ? 'ข้อมูลผู้ป่วย' : 'Patient data' : lang === 'th' ? 'อัปโหลด & ตรวจคุณภาพ' : 'Upload & QC'}
            </button>)}
          </div>
          <div hidden={patientSection !== 'data'}><PatientsPage lang={lang} cases={cases} onOpenCase={handleOpenCaseFromQueue} /></div>
          {route === 'patients' && patientSection === 'upload' && <UploadPage onCreateCase={handleCreateCase} lang={lang} />}
        </div>
        {route === 'workspace' && (
          <WorkspacePage
            cases={cases}
            activeCase={activeCase}
            onSelectCase={handleSelectCase}
            selectedRoiId={activeRoi.id}
            onSelectRoi={setSelectedRoiId}
            activeTab={activeTab}
            onChangeTab={setActiveTab}
            highlightedClaimRoiId={highlightedClaimRoiId}
            onHoverClaimRoi={setHighlightedClaimRoiId}
            onOpenCompare={(ref) => setCompareRef(ref)}
            onVerifyClaim={handleVerifyClaim}
            onRequestAction={handleRequestAction}
            onOpenChat={() => setChatDrawerOpen(true)}
            onGoToUpload={() => { setPatientSection('upload'); setRoute('patients'); }}
            lang={lang}
            role={role}
          />
        )}

        {route === 'chat' && (
          <ChatPage
            cases={cases}
            activeCase={activeCase}
            onSelectCase={handleSelectCase}
            onCitationClick={handleCitationClick}
            lang={lang}
            role={role}
          />
        )}

      </AppShell>

      {/* Side-by-Side CBIR Comparison Modal */}
      <CompareRefModal
        open={Boolean(compareRef)}
        onClose={() => setCompareRef(null)}
        roi={activeRoi}
        reference={compareRef}
        caseImageUrl={activeCase.imageUrl}
        caseId={activeCase.id}
        lang={lang}
      />

      {/* Slide-out Grounded AI Chatbot Drawer */}
      {chatDrawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div
            className="fixed inset-0 bg-slate-950/35 backdrop-blur-[1px]"
            onClick={() => setChatDrawerOpen(false)}
          />
          <div className="relative z-10 w-full max-w-md h-full bg-white shadow-2xl border-l border-slate-200 flex flex-col">
            <button
              onClick={() => setChatDrawerOpen(false)}
              aria-label="Close assistant drawer"
              className="absolute top-3 right-3 z-20 p-1.5 rounded-lg text-slate-400 hover:text-slate-800 hover:bg-slate-100 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
            <div className="flex-1 min-h-0 pt-1">
              <ChatPanel
                activeCase={activeCase}
                lang={lang}
                defaultMode="clinical"
                onCitationClick={handleCitationClick}
                compact
              />
            </div>
          </div>
        </div>
      )}

      {/* Toast Feedback */}
      <ToastBanner toast={toast} onDismiss={() => setToast(null)} />
    </>
  );
}
