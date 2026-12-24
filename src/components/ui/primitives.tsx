import React, { useEffect } from 'react';
import { X, AlertTriangle, CheckCircle2, Info, ShieldAlert } from 'lucide-react';
import { cn } from '../../lib/utils';
import { Language, RiskLevel, VerificationStatus } from '../../types/onco';

/* -------------------- Button -------------------- */
interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'success';
  size?: 'xs' | 'sm' | 'md' | 'lg';
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'primary', size = 'md', type = 'button', ...props }, ref) => {
    const variants: Record<string, string> = {
      primary:
        'bg-teal-700 text-white hover:bg-teal-800 active:bg-teal-900 shadow-xs border border-teal-800/20',
      secondary:
        'bg-slate-900 text-white hover:bg-slate-800 active:bg-slate-950 shadow-xs border border-slate-900',
      outline:
        'bg-white text-slate-700 hover:bg-slate-50 hover:text-slate-900 border border-slate-200 hover:border-slate-300 shadow-xs',
      ghost:
        'bg-transparent text-slate-600 hover:bg-slate-100 hover:text-slate-900 border border-transparent',
      danger:
        'bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200',
      success:
        'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200',
    };
    const sizes: Record<string, string> = {
      xs: 'h-7 px-2.5 text-xs rounded-md gap-1',
      sm: 'h-8 px-3 text-xs rounded-lg gap-1.5',
      md: 'h-9 px-3.5 text-sm rounded-lg gap-2',
      lg: 'h-10 px-4.5 text-sm rounded-xl gap-2',
    };

    return (
      <button
        ref={ref}
        type={type}
        className={cn(
          'inline-flex items-center justify-center font-medium transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600/40 whitespace-nowrap',
          variants[variant],
          sizes[size],
          className
        )}
        {...props}
      />
    );
  }
);
Button.displayName = 'Button';

/* -------------------- Badge -------------------- */
interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: 'default' | 'teal' | 'high' | 'moderate' | 'low' | 'abstain' | 'outline';
}

export function Badge({ className, variant = 'default', ...props }: BadgeProps) {
  const variants: Record<string, string> = {
    default: 'bg-slate-100 text-slate-700 border-slate-200',
    teal: 'bg-teal-50 text-teal-800 border-teal-200',
    high: 'bg-rose-50 text-rose-700 border-rose-200',
    moderate: 'bg-amber-50 text-amber-800 border-amber-200',
    low: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    abstain: 'bg-slate-100 text-slate-700 border-slate-300 border-dashed',
    outline: 'bg-white text-slate-600 border-slate-200',
  };
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium rounded-full border whitespace-nowrap',
        variants[variant],
        className
      )}
      {...props}
    />
  );
}

/* -------------------- Card -------------------- */
export function Card({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        'bg-white rounded-xl border border-slate-200/90 shadow-[0_1px_2px_rgba(15,23,42,0.03)]',
        className
      )}
      {...props}
    />
  );
}

export function CardHeader({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('px-5 py-4 border-b border-slate-100', className)} {...props} />;
}

export function CardTitle({ className, ...props }: React.HTMLAttributes<HTMLHeadingElement>) {
  return <h3 className={cn('text-sm font-semibold text-slate-900', className)} {...props} />;
}

export function CardDescription({ className, ...props }: React.HTMLAttributes<HTMLParagraphElement>) {
  return <p className={cn('text-xs text-slate-500 mt-0.5', className)} {...props} />;
}

export function CardContent({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('p-5', className)} {...props} />;
}

/* -------------------- Inputs -------------------- */
export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, ...props }, ref) => (
    <input
      ref={ref}
      className={cn(
        'flex h-9 w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:outline-none focus:ring-2 focus:ring-teal-600/25 focus:border-teal-600 disabled:opacity-50',
        className
      )}
      {...props}
    />
  )
);
Input.displayName = 'Input';

export const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className, ...props }, ref) => (
  <textarea
    ref={ref}
    className={cn(
      'flex min-h-[80px] w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:outline-none focus:ring-2 focus:ring-teal-600/25 focus:border-teal-600 disabled:opacity-50',
      className
    )}
    {...props}
  />
));
Textarea.displayName = 'Textarea';

export const Select = React.forwardRef<HTMLSelectElement, React.SelectHTMLAttributes<HTMLSelectElement>>(
  ({ className, ...props }, ref) => (
    <select
      ref={ref}
      className={cn(
        'flex h-9 w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-900 transition-colors focus:outline-none focus:ring-2 focus:ring-teal-600/25 focus:border-teal-600 disabled:opacity-50 cursor-pointer',
        className
      )}
      {...props}
    />
  )
);
Select.displayName = 'Select';

/* -------------------- Risk & Status Helpers -------------------- */
export function RiskBadge({ risk, lang }: { risk: RiskLevel; lang: Language }) {
  const map: Record<RiskLevel, { variant: BadgeProps['variant']; th: string; en: string; dot: string }> = {
    high: { variant: 'high', th: 'เสี่ยงสูง / เร่งตรวจ', en: 'High Priority', dot: 'bg-rose-500' },
    moderate: { variant: 'moderate', th: 'ก้ำกึ่ง / ปานกลาง', en: 'Moderate / Atypical', dot: 'bg-amber-500' },
    low: { variant: 'low', th: 'ปกติ / ต่ำ', en: 'Low / Benign', dot: 'bg-emerald-500' },
    insufficient: { variant: 'abstain', th: 'หลักฐานไม่พอ (Abstain)', en: 'Insufficient Evidence', dot: 'bg-slate-500' },
  };
  const info = map[risk];
  return (
    <Badge variant={info.variant}>
      <span className={cn('w-1.5 h-1.5 rounded-full', info.dot)} />
      {lang === 'th' ? info.th : info.en}
    </Badge>
  );
}

export function VerificationPill({ status, lang }: { status: VerificationStatus; lang: Language }) {
  const map: Record<VerificationStatus, { variant: BadgeProps['variant']; th: string; en: string }> = {
    pending: { variant: 'outline', th: 'รอตรวจทาน', en: 'Pending' },
    accepted: { variant: 'low', th: 'ยืนยันแล้ว', en: 'Accepted' },
    edited: { variant: 'teal', th: 'แก้ไขแล้ว', en: 'Edited' },
    rejected: { variant: 'high', th: 'ปฏิเสธ', en: 'Rejected' },
  };
  const info = map[status];
  return <Badge variant={info.variant}>{lang === 'th' ? info.th : info.en}</Badge>;
}

/* -------------------- Modal Dialog -------------------- */
interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: React.ReactNode;
  maxWidthClass?: string;
}

export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  maxWidthClass = 'max-w-3xl',
}: ModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-slate-950/55 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={onClose}
    >
      <div
        className={cn(
          'relative w-full bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]',
          maxWidthClass
        )}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 px-5 py-4 border-b border-slate-100 shrink-0">
          <div>
            <h2 className="text-base font-semibold text-slate-900">{title}</h2>
            {description && <p className="text-xs text-slate-500 mt-0.5">{description}</p>}
          </div>
          <button
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="overflow-y-auto flex-1">{children}</div>
      </div>
    </div>
  );
}

/* -------------------- Toast Notification -------------------- */
export interface ToastState {
  id: number;
  tone: 'success' | 'warning' | 'info' | 'abstain';
  message: string;
}

export function ToastBanner({ toast, onDismiss }: { toast: ToastState | null; onDismiss: () => void }) {
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(onDismiss, 3600);
    return () => clearTimeout(t);
  }, [toast, onDismiss]);

  if (!toast) return null;
  const styles = {
    success: 'bg-emerald-950 text-emerald-50 border-emerald-700',
    warning: 'bg-amber-950 text-amber-50 border-amber-700',
    info: 'bg-slate-900 text-slate-50 border-slate-700',
    abstain: 'bg-slate-800 text-slate-50 border-slate-500',
  };
  const icons = {
    success: <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />,
    warning: <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />,
    info: <Info className="w-4 h-4 text-teal-400 shrink-0" />,
    abstain: <ShieldAlert className="w-4 h-4 text-slate-300 shrink-0" />,
  };

  return (
    <div className="fixed bottom-5 right-5 z-[60] max-w-md animate-[fadeIn_0.2s_ease-out]">
      <div
        className={cn(
          'flex items-center gap-2.5 px-4 py-3 rounded-xl border shadow-xl text-xs font-medium',
          styles[toast.tone]
        )}
      >
        {icons[toast.tone]}
        <span className="leading-snug">{toast.message}</span>
        <button onClick={onDismiss} className="ml-2 opacity-60 hover:opacity-100 cursor-pointer">
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
