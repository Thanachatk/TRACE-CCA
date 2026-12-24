import React, { useState } from 'react';
import {
  LayoutDashboard,
  Users,
  Microscope,
  UploadCloud,
  BookOpenCheck,
  MessageSquareText,
  FileCheck2,
  Menu,
  X,
  ShieldCheck,
  Globe,
  Sparkles,
  UserCheck,
  ChevronRight,
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { Language, NavRoute } from '../../types/onco';
import { Button } from '../ui/primitives';

export type ClinicianRole = 'pathologist' | 'nurse';

interface AppShellProps {
  route: NavRoute;
  onNavigate: (r: NavRoute) => void;
  lang: Language;
  onToggleLang: () => void;
  role: ClinicianRole;
  onChangeRole: (r: ClinicianRole) => void;
  abstainedCount: number;
  pendingCount: number;
  activeCaseId: string;
  onOpenChatDrawer: () => void;
  children: React.ReactNode;
}

export function TraceLogo({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      <div className="w-8 h-8 rounded-lg bg-slate-900 border border-teal-500/30 flex items-center justify-center shrink-0 shadow-xs">
        <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none">
          <circle cx="12" cy="12" r="7" stroke="#2DD4BF" strokeWidth="1.6" strokeDasharray="3 2" />
          <circle cx="12" cy="12" r="2.8" fill="#14B8A6" />
          <path d="M12 2.5V5.5M12 18.5V21.5M2.5 12H5.5M18.5 12H21.5" stroke="#99F6E4" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      </div>
      {!compact && (
        <div className="min-w-0 leading-tight">
          <div className="flex items-center gap-1.5">
            <span className="font-semibold text-[15px] tracking-tight text-slate-900">TRACE-CCA</span>
          </div>
          <p className="text-[10px] font-medium text-slate-500 tracking-wide truncate">
            Cholangiocarcinoma Screening
          </p>
        </div>
      )}
    </div>
  );
}

export function AppShell({
  route,
  onNavigate,
  lang,
  onToggleLang,
  role,
  onChangeRole,
  abstainedCount,
  pendingCount,
  activeCaseId,
  onOpenChatDrawer,
  children,
}: AppShellProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems: {
    id: NavRoute;
    icon: React.ComponentType<{ className?: string }>;
    labelTh: string;
    labelEn: string;
    badge?: number;
    badgeTone?: 'amber' | 'slate';
  }[] = [
    {
      id: 'screening', icon: ShieldCheck, labelTh: 'คัดกรองและตรวจทาน', labelEn: 'Screening & Review',
    },
    {
      id: 'workspace',
      icon: Microscope,
      labelTh: 'ภาพสไลด์สาธิต',
      labelEn: 'Slide demonstration',
    },
    {
      id: 'patients', icon: Users, labelTh: 'ข้อมูลผู้ป่วย & อัปโหลด / QC', labelEn: 'Patients & Upload / QC',
    },
    {
      id: 'chat',
      icon: MessageSquareText,
      labelTh: 'ผู้ช่วย AI อ้างหลักฐาน',
      labelEn: 'Grounded Assistant',
    },
  ];

  const currentItem = navItems.find((i) => i.id === route);

  const handleNav = (id: NavRoute) => {
    onNavigate(id);
    setMobileOpen(false);
  };

  const sidebarContent = (
    <div className="trace-sidebar flex flex-col h-full border-r border-slate-800">
      <div className="trace-sidebar-brand h-16 px-4 flex items-center justify-between border-b border-slate-100 shrink-0">
        <TraceLogo />
        <button
          onClick={() => setMobileOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Nav Links */}
      <nav className="flex-1 overflow-y-auto px-3 py-2 space-y-0.5">
        <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 px-2 mb-1.5 mt-1">
          {lang === 'th' ? 'ขั้นตอนการทำงาน' : 'Clinical Workflow'}
        </div>
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = route === item.id;
          return (
            <button
              key={item.id}
              onClick={() => handleNav(item.id)}
              className={cn(
                'w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg text-[13px] font-medium transition-colors cursor-pointer',
                active
                  ? 'trace-nav-active bg-teal-50 text-teal-900 border border-teal-200/80 shadow-[inset_2px_0_0_0_#0F766E]'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 border border-transparent'
              )}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Icon className={cn('w-4 h-4 shrink-0', active ? 'text-teal-700' : 'text-slate-400')} />
                <span className="truncate">{lang === 'th' ? item.labelTh : item.labelEn}</span>
              </span>
              {typeof item.badge === 'number' && item.badge > 0 && (
                <span
                  className={cn(
                    'text-[10px] font-semibold px-1.5 py-0.5 rounded-full tabular-nums',
                    item.badgeTone === 'amber'
                      ? 'bg-amber-100 text-amber-800'
                      : 'bg-slate-200 text-slate-700'
                  )}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Principle Callout */}
      <div className="mx-3 mb-3 p-3 rounded-xl bg-slate-50 border border-slate-200/80">
        <div className="flex items-center gap-1.5 text-[11px] font-semibold text-teal-800 mb-1">
          <ShieldCheck className="w-3.5 h-3.5 text-teal-700 shrink-0" />
          {lang === 'th' ? 'หลัก “ไม่มีหลักฐาน ไม่สรุป”' : 'No Evidence, No Claim'}
        </div>
        <p className="text-[11px] text-slate-500 leading-relaxed">
          {lang === 'th'
            ? 'ทุกข้อสรุปต้องย้อนกลับไปตรวจบนภาพและค่าที่วัดได้จริง หากคุณภาพภาพต่ำระบบจะระงับการสรุปอัตโนมัติ'
            : 'Every claim traces back to image coordinates and measured morphology. Low-quality slides trigger abstention.'}
        </p>
      </div>

      {/* Clinician Footer */}
      <div className="p-3 border-t border-slate-100 flex items-center gap-2.5 shrink-0">
        <div className="w-8 h-8 rounded-full bg-teal-700 text-white text-xs font-semibold flex items-center justify-center shrink-0">
          {role === 'pathologist' ? 'ณศ' : 'สจ'}
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold text-slate-900 truncate">
            {role === 'pathologist'
              ? lang === 'th' ? 'พญ. ณัฐธิดา ศิริวัฒน์' : 'Dr. Natthida Siriwat'
              : lang === 'th' ? 'พว. สุภาพร เจริญสุข' : 'RN Supaporn Charoen'}
          </p>
          <p className="text-[10px] text-slate-500 truncate flex items-center gap-1">
            <UserCheck className="w-3 h-3 text-emerald-600" />
            {role === 'pathologist'
              ? lang === 'th' ? 'แพทย์พยาธิวิทยา' : 'Attending Pathologist'
              : lang === 'th' ? 'พยาบาลประสานงานมะเร็ง' : 'Oncology Care Nurse'}
          </p>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F4F6F8] text-slate-900">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen print:hidden">{sidebarContent}</aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-slate-950/45" onClick={() => setMobileOpen(false)} />
          <div className="relative w-72 max-w-[85vw] h-full z-10 shadow-2xl">{sidebarContent}</div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 app-topbar h-16 bg-white/90 backdrop-blur-md border-b border-slate-200/90 px-4 lg:px-6 flex items-center justify-between gap-3 shrink-0 print:hidden">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
              className="lg:hidden p-2 -ml-2 rounded-lg text-slate-600 hover:bg-slate-100"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-[11px] text-slate-400 whitespace-nowrap overflow-hidden">
                <span className="hidden sm:inline">TRACE-CCA</span>
                <ChevronRight className="w-3 h-3 hidden sm:inline shrink-0" />
                <span className="text-slate-600 truncate">{lang === 'th' ? 'พื้นที่ทำงาน' : 'Workspace'}</span>
              </div>
              <div className="text-[15px] sm:text-base font-semibold text-slate-900 truncate">
                {lang === 'th' ? currentItem?.labelTh : currentItem?.labelEn}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-teal-50 border border-teal-200/80 text-[11px] font-medium text-teal-800">
              <span className="w-1.5 h-1.5 rounded-full bg-teal-600" />
              {lang === 'th' ? 'ต้นแบบอินเทอร์แอคทีฟ · Mock Data' : 'Interactive Prototype · Mock Data'}
            </span>

            <Button
              variant="outline"
              size="sm"
              onClick={onToggleLang}
              className="font-mono text-[11px] px-2.5"
              title="Toggle Thai / English"
            >
              <Globe className="w-3.5 h-3.5 text-slate-500" />
              {lang === 'th' ? 'TH / EN' : 'EN / TH'}
            </Button>

            {route !== 'patients' && (
              <Button variant="primary" size="sm" onClick={() => onNavigate('patients')}>
                <Users className="w-4 h-4" />
                <span className="hidden sm:inline">{lang === 'th' ? 'ข้อมูลผู้ป่วย' : 'Patient data'}</span>
              </Button>
            )}
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 min-w-0 p-4 lg:p-6">{children}</main>
      </div>
    </div>
  );
}
