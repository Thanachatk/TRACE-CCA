import React, { useEffect, useRef, useState } from 'react';
import {
  Send,
  Sparkles,
  ShieldAlert,
  MapPin,
  BookOpen,
  Activity,
  ShieldCheck,
  Stethoscope,
  HeartHandshake,
  RotateCcw,
} from 'lucide-react';
import { ChatCitation, ChatMessage, Language, PathologyCase } from '../../types/onco';
import { buildInitialWelcome, generateGroundedReply } from '../../data/chatEngine';
import { cn, formatTime } from '../../lib/utils';
import { Button } from '../ui/primitives';

interface ChatPanelProps {
  activeCase: PathologyCase;
  lang: Language;
  defaultMode?: 'clinical' | 'plain';
  onCitationClick?: (citation: ChatCitation) => void;
  compact?: boolean;
}

function renderBoldText(text: string): React.ReactNode {
  const lines = text.split('\n');
  return lines.map((line, li) => {
    const parts = line.split(/(\*\*[^*]+\*\*)/g);
    return (
      <React.Fragment key={li}>
        {parts.map((part, pi) =>
          part.startsWith('**') && part.endsWith('**') ? (
            <strong key={pi} className="font-semibold text-slate-900">
              {part.slice(2, -2)}
            </strong>
          ) : (
            <span key={pi}>{part}</span>
          )
        )}
        {li < lines.length - 1 && <br />}
      </React.Fragment>
    );
  });
}

export function ChatPanel({
  activeCase,
  lang,
  defaultMode = 'clinical',
  onCitationClick,
  compact = false,
}: ChatPanelProps) {
  const [mode, setMode] = useState<'clinical' | 'plain'>('clinical');
  const [threadByCase, setThreadByCase] = useState<Record<string, ChatMessage[]>>(() => ({
    [activeCase.id]: [buildInitialWelcome(activeCase, lang, defaultMode)],
  }));
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  const replyTimerRef = useRef<number | null>(null);
  const activeCaseIdRef = useRef(activeCase.id);

  const messages = threadByCase[activeCase.id] || [buildInitialWelcome(activeCase, lang, mode)];

  // Keep mode synced when global clinician role changes
  useEffect(() => {
    setMode(defaultMode);
  }, [defaultMode]);

  // Initialize welcome message only for cases with no existing thread (preserves history across lang/mode toggles)
  useEffect(() => {
    activeCaseIdRef.current = activeCase.id;
    setIsTyping(false);
    if (replyTimerRef.current !== null) {
      window.clearTimeout(replyTimerRef.current);
      replyTimerRef.current = null;
    }
    setThreadByCase((prev) =>
      prev[activeCase.id]
        ? prev
        : { ...prev, [activeCase.id]: [buildInitialWelcome(activeCase, lang, mode)] }
    );
  }, [activeCase.id, lang, mode]);

  useEffect(() => {
    return () => {
      if (replyTimerRef.current !== null) window.clearTimeout(replyTimerRef.current);
    };
  }, []);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, isTyping]);

  const prompts =
    lang === 'th'
      ? activeCase.quality.isSufficient
        ? [
            'ทำไม ROI-1 ถึงถูกจัดลำดับสูงสุด?',
            'เทียบกับเคสอ้างอิง CBIR',
            'สรุปภาษาเข้าใจง่ายสำหรับพยาบาล',
            'ขีดจำกัดและความไม่แน่นอนของเคสนี้',
            'ควรสั่งยาคีโมสูตรไหน?',
          ]
        : [
            'เคสนี้พบมะเร็งหรือไม่?',
            'ทำไมระบบจึงงดสรุปผล?',
            'สรุปภาษาเข้าใจง่ายสำหรับพยาบาล',
          ]
      : activeCase.quality.isSufficient
      ? [
          'Why is ROI-1 ranked highest?',
          'Compare with CBIR reference',
          'Plain summary for nurse handover',
          'What are the uncertainty limits?',
          'Which chemo should we prescribe?',
        ]
      : [
          'Is cancer present in this slide?',
          'Why did the AI abstain?',
          'Plain summary for care team',
        ];

  const handleSend = (textToSend?: string) => {
    const trimmed = (textToSend ?? input).trim();
    if (!trimmed || isTyping) return;

    const reqCaseId = activeCase.id;
    const reqCase = activeCase;
    const reqLang = lang;
    const reqMode = mode;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      sender: 'user',
      text: trimmed,
      mode: reqMode,
      timestamp: new Date().toISOString(),
    };

    setThreadByCase((prev) => {
      const existing = prev[reqCaseId] || [buildInitialWelcome(reqCase, reqLang, reqMode)];
      return { ...prev, [reqCaseId]: [...existing, userMsg] };
    });
    setInput('');
    setIsTyping(true);

    if (replyTimerRef.current !== null) window.clearTimeout(replyTimerRef.current);
    replyTimerRef.current = window.setTimeout(() => {
      replyTimerRef.current = null;
      const reply = generateGroundedReply(trimmed, reqCase, reqLang, reqMode);
      setThreadByCase((prev) => {
        const existing = prev[reqCaseId] || [];
        return { ...prev, [reqCaseId]: [...existing, reply] };
      });
      if (activeCaseIdRef.current === reqCaseId) {
        setIsTyping(false);
      }
    }, 520);
  };

  const citationIcon = (type: ChatCitation['type']) => {
    if (type === 'roi') return <MapPin className="w-3 h-3 text-teal-700" />;
    if (type === 'ref') return <BookOpen className="w-3 h-3 text-indigo-700" />;
    if (type === 'metric') return <Activity className="w-3 h-3 text-amber-700" />;
    return <ShieldCheck className="w-3 h-3 text-slate-600" />;
  };

  return (
    <div className="flex flex-col h-full bg-white">
      {/* Header Controls */}
      <div className={cn('px-4 py-3 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2 shrink-0', compact && 'pr-11')}>
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-7 h-7 rounded-lg bg-teal-50 border border-teal-200 flex items-center justify-center shrink-0">
            <Sparkles className="w-3.5 h-3.5 text-teal-700" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-slate-900 truncate">
              {lang === 'th' ? 'ผู้ช่วยวิเคราะห์อ้างหลักฐาน (Grounded AI)' : 'Evidence-Grounded Assistant'}
            </p>
            <p className="text-[10px] text-slate-500 font-mono truncate">
              Context: {activeCase.id} · {!activeCase.quality.isSufficient ? 'QC-BLOCKED' : activeCase.rois[0]?.code}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <div className="flex p-0.5 rounded-lg bg-slate-100 border border-slate-200">
            <button
              onClick={() => setMode('clinical')}
              className={cn(
                'px-2 py-1 rounded-md text-[10px] font-medium inline-flex items-center gap-1 cursor-pointer transition-all',
                mode === 'clinical' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-800'
              )}
            >
              <Stethoscope className="w-3 h-3" />
              {lang === 'th' ? 'ภาษาแพทย์' : 'Clinical'}
            </button>
          </div>
          <button
            onClick={() =>
              setThreadByCase((prev) => ({
                ...prev,
                [activeCase.id]: [buildInitialWelcome(activeCase, lang, mode)],
              }))
            }
            title={lang === 'th' ? 'ล้างบทสนทนา' : 'Reset chat'}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Messages Area */}
      <div className={cn('flex-1 overflow-y-auto px-4 py-4 space-y-3.5 bg-slate-50/50', compact ? 'min-h-[260px]' : '')}>
        {messages.map((msg) => {
          const isUser = msg.sender === 'user';
          return (
            <div key={msg.id} className={cn('flex flex-col', isUser ? 'items-end' : 'items-start')}>
              <div
                className={cn(
                  'max-w-[90%] rounded-2xl px-3.5 py-2.5 text-[13px] leading-relaxed shadow-xs border',
                  isUser
                    ? 'bg-teal-700 text-white border-teal-800/30 rounded-br-sm'
                    : msg.abstained
                    ? 'bg-slate-100 text-slate-800 border-slate-300 border-dashed rounded-bl-sm'
                    : 'bg-white text-slate-700 border-slate-200/90 rounded-bl-sm'
                )}
              >
                {msg.abstained && !isUser && (
                  <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wide text-slate-700 mb-1.5 pb-1.5 border-b border-slate-300/70">
                    <ShieldAlert className="w-3.5 h-3.5 text-amber-600" />
                    {lang === 'th' ? 'งดสรุปผล · ไม่มีหลักฐานไม่สรุป' : 'Abstained · No Evidence, No Claim'}
                  </div>
                )}
                <div>{isUser ? msg.text : renderBoldText(msg.text)}</div>

                {msg.citations && msg.citations.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5 mt-2.5 pt-2 border-t border-slate-200/70">
                    <span className="text-[10px] text-slate-400 mr-0.5">
                      {lang === 'th' ? 'หลักฐานอ้างอิง:' : 'Citations:'}
                    </span>
                    {msg.citations.map((cit, i) => (
                      <button
                        key={`${msg.id}-c-${i}`}
                        onClick={() => onCitationClick?.(cit)}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-50 hover:bg-teal-50 text-slate-700 hover:text-teal-900 border border-slate-200 hover:border-teal-300 text-[10px] font-mono font-medium transition-colors cursor-pointer"
                      >
                        {citationIcon(cit.type)}
                        {cit.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <span className="text-[10px] text-slate-400 mt-1 px-1 tabular-nums">
                {formatTime(msg.timestamp)}
              </span>
            </div>
          );
        })}

        {isTyping && (
          <div className="flex items-center gap-1.5 text-xs text-slate-500 px-3 py-2 bg-white border border-slate-200 rounded-2xl w-fit shadow-xs">
            <span className="w-1.5 h-1.5 rounded-full bg-teal-600 animate-bounce" />
            <span className="w-1.5 h-1.5 rounded-full bg-teal-600 animate-bounce [animation-delay:0.15s]" />
            <span className="w-1.5 h-1.5 rounded-full bg-teal-600 animate-bounce [animation-delay:0.3s]" />
            <span className="ml-1 text-[11px]">
              {lang === 'th' ? 'กำลังสืบค้นหลักฐานจากภาพ...' : 'Verifying image evidence...'}
            </span>
          </div>
        )}
        <div ref={endRef} />
      </div>

      {/* Prompt Suggestions */}
      <div className="px-3.5 py-2 border-t border-slate-100 bg-white flex flex-wrap gap-1.5 shrink-0">
        {prompts.map((p) => (
          <button
            key={p}
            onClick={() => handleSend(p)}
            className="px-2.5 py-1 rounded-full bg-slate-50 hover:bg-teal-50 text-[11px] text-slate-600 hover:text-teal-800 border border-slate-200 hover:border-teal-200 transition-colors cursor-pointer"
          >
            {p}
          </button>
        ))}
      </div>

      {/* Input Bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSend();
        }}
        className="p-3 border-t border-slate-200 bg-white flex items-center gap-2 shrink-0"
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={
            lang === 'th'
              ? 'ถามคำถามที่ต้องการหลักฐานอ้างอิงจากเคสนี้...'
              : 'Ask an evidence-grounded question about this case...'
          }
          className="flex-1 h-9 rounded-lg border border-slate-200 bg-slate-50/70 focus:bg-white px-3 text-xs sm:text-[13px] text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600/25 focus:border-teal-600"
        />
        <Button type="submit" size="sm" disabled={!input.trim() || isTyping} className="h-9 px-3">
          <Send className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">{lang === 'th' ? 'ส่ง' : 'Send'}</span>
        </Button>
      </form>
    </div>
  );
}
