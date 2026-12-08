import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown, ChevronUp, Receipt } from 'lucide-react';
import type { Lang, ProductCandidate, UnnieKey, UnniePersona } from '../data/sispickData';

/**
 * One-question-at-a-time chat with the chosen sister.
 * Collects: gut pick (revealed at the end) → why buying today → biggest worry → tester feel.
 * Everything is tap-only and every question can be skipped.
 */

type ChatStep = 'gut' | 'purpose' | 'worry' | 'tester' | 'done';
const ORDER: ChatStep[] = ['gut', 'purpose', 'worry', 'tester', 'done'];

export const PURPOSE_OPTIONS: Record<Lang, string[]> = {
  en: ['Ran out, restocking', 'Trying something new', 'Treating myself', 'Fixing a skin issue', 'On sale / 1+1', 'Saw it on social'],
  ko: ['다 써서 채우러', '새로운 거 써보려고', '나한테 주는 선물', '피부 고민 해결', '세일·1+1이라서', 'SNS에서 보고'],
};

const LINES: Record<UnnieKey, Record<Lang, { hi: string; worry: string; done: string }>> = {
  mina: {
    en: { hi: 'Okay, let me check these for you.', worry: 'What worries you most about these?', done: "Got it. I'll check the ingredients against your skin." },
    ko: { hi: '좋아, 성분부터 같이 보자.', worry: '이 중에 제일 걱정되는 건 뭐야?', done: '알겠어. 네 피부 기준으로 성분까지 따져볼게.' },
  },
  yuna: {
    en: { hi: 'Ooh, good shortlist. Let’s find your one.', worry: 'Anything you’re worried about?', done: 'Love it. Let me match the feel to what you want.' },
    ko: { hi: '오 후보 좋다. 너한테 맞는 거 찾아보자.', worry: '혹시 걱정되는 거 있어?', done: '좋아. 네가 원하는 느낌에 맞춰볼게.' },
  },
  sora: {
    en: { hi: 'Let’s make sure you get the best deal.', worry: 'What’s bugging you the most?', done: 'Okay. I’ll weigh price per ml too.' },
    ko: { hi: '제일 이득인 걸로 골라보자.', worry: '제일 마음에 걸리는 게 뭐야?', done: '오케이. ml당 가격까지 따져볼게.' },
  },
  hana: {
    en: { hi: 'Quick questions, then I’ll just tell you.', worry: 'Biggest worry?', done: 'Done. Here’s my call.' },
    ko: { hi: '빨리 몇 개만 묻고 딱 정해줄게.', worry: '제일 걱정되는 거?', done: '됐어. 바로 골라줄게.' },
  },
};

const T = {
  en: {
    gut: 'Don’t think too hard. Which one did your hand go to first?',
    purpose: 'What brings you here today?',
    tester: 'Did you try a tester? How did it feel?',
    notSure: 'Not sure',
    skip: 'Skip',
    noTester: 'Didn’t try one',
    showPick: 'Show my pick',
    compare: 'Compare side by side',
    hide: 'Hide comparison',
    edit: 'Tap an answer to change it',
    typing: 'typing',
  },
  ko: {
    gut: '고민하지 말고, 손이 먼저 간 거 하나만 골라봐.',
    purpose: '오늘은 무슨 일로 왔어?',
    tester: '테스터 발라봤어? 느낌 어땠어?',
    notSure: '모르겠어',
    skip: '건너뛰기',
    noTester: '안 발라봤어',
    showPick: '내 픽 보기',
    compare: '나란히 비교해보기',
    hide: '비교 닫기',
    edit: '답을 누르면 다시 고를 수 있어요',
    typing: '입력 중',
  },
};

interface SisterChatProps {
  lang: Lang;
  unnie: UnniePersona;
  unnieKey: UnnieKey | null;
  candidates: ProductCandidate[];
  displayName: (p: ProductCandidate) => string;
  worryOptions: string[];
  testerOptions: string[];
  gutPickId: string | null;
  setGutPickId: (id: string | null) => void;
  purpose: string | null;
  setPurpose: (p: string | null) => void;
  q2: string[];
  setQ2: (v: string[]) => void;
  testerTags: string[];
  setTesterTags: (v: string[]) => void;
  comparison: React.ReactNode;
  onShowPick: () => void;
}

export default function SisterChat(props: SisterChatProps) {
  const {
    lang, unnie, unnieKey, candidates, displayName, worryOptions, testerOptions,
    gutPickId, setGutPickId, purpose, setPurpose, q2, setQ2, testerTags, setTesterTags,
    comparison, onShowPick,
  } = props;
  const t = T[lang];
  const lines = LINES[unnieKey || 'hana'][lang];
  const sisterName = lang === 'en' ? unnie.nameEn.replace(/\s*Sister$/i, '') : unnie.name.replace(/\s*언니$/, '');

  const [step, setStep] = useState<ChatStep>('gut');
  const [typing, setTyping] = useState(true);
  const [showCompare, setShowCompare] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  // Short "typing" pause before each new sister message, so it reads like a chat.
  useEffect(() => {
    setTyping(true);
    const id = setTimeout(() => setTyping(false), step === 'gut' ? 550 : 420);
    return () => clearTimeout(id);
  }, [step]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [step, typing, showCompare]);

  const idx = ORDER.indexOf(step);
  const reached = (s: ChatStep) => ORDER.indexOf(s) <= idx;
  const answered = (s: ChatStep) => ORDER.indexOf(s) < idx;
  const goTo = (s: ChatStep) => setStep(s);
  const next = () => setStep(ORDER[Math.min(idx + 1, ORDER.length - 1)]);

  // Re-asking a question clears later answers so the flow stays consistent.
  const reask = (s: ChatStep) => {
    const i = ORDER.indexOf(s);
    if (i <= ORDER.indexOf('purpose')) setPurpose(null);
    if (i <= ORDER.indexOf('worry')) setQ2([]);
    if (i <= ORDER.indexOf('tester')) setTesterTags([]);
    if (s === 'gut') setGutPickId(null);
    setShowCompare(false);
    goTo(s);
  };

  const gutLabel = gutPickId ? displayName(candidates.find((c) => c.id === gutPickId) || candidates[0]) : t.notSure;

  return (
    <section
      aria-label={lang === 'en' ? `Chat with ${sisterName}` : `${sisterName}와 대화`}
      className="space-y-3"
    >
      <SisterMsg unnie={unnie} name={sisterName}>
        {lines.hi} {t.gut}
      </SisterMsg>

      {/* Q0: gut pick */}
      {step === 'gut' && !typing && (
        <Choices>
          {candidates.map((c) => (
            <Chip key={c.id} color={unnie.themeColor} onClick={() => { setGutPickId(c.id); next(); }}>
              {displayName(c)}
            </Chip>
          ))}
          <Chip ghost onClick={() => { setGutPickId(null); next(); }}>{t.notSure}</Chip>
        </Choices>
      )}
      {answered('gut') && <UserMsg onClick={() => reask('gut')}>{gutLabel}</UserMsg>}

      {/* Q1: why buying today */}
      {reached('purpose') && (step !== 'purpose' || !typing) && (
        <SisterMsg unnie={unnie} name={sisterName}>{t.purpose}</SisterMsg>
      )}
      {step === 'purpose' && typing && <Typing unnie={unnie} label={t.typing} />}
      {step === 'purpose' && !typing && (
        <Choices>
          {PURPOSE_OPTIONS[lang].map((o) => (
            <Chip key={o} color={unnie.themeColor} onClick={() => { setPurpose(o); next(); }}>{o}</Chip>
          ))}
          <Chip ghost onClick={() => { setPurpose(null); next(); }}>{t.skip}</Chip>
        </Choices>
      )}
      {answered('purpose') && <UserMsg onClick={() => reask('purpose')}>{purpose || t.skip}</UserMsg>}

      {/* Q2: biggest worry */}
      {reached('worry') && (step !== 'worry' || !typing) && (
        <SisterMsg unnie={unnie} name={sisterName}>{lines.worry}</SisterMsg>
      )}
      {step === 'worry' && typing && <Typing unnie={unnie} label={t.typing} />}
      {step === 'worry' && !typing && (
        <Choices>
          {worryOptions.map((o) => (
            <Chip key={o} color={unnie.themeColor} onClick={() => { setQ2([o]); next(); }}>{o}</Chip>
          ))}
          <Chip ghost onClick={() => { setQ2([]); next(); }}>{t.skip}</Chip>
        </Choices>
      )}
      {answered('worry') && <UserMsg onClick={() => reask('worry')}>{q2[0] || t.skip}</UserMsg>}

      {/* Q3: tester feel */}
      {reached('tester') && (step !== 'tester' || !typing) && (
        <SisterMsg unnie={unnie} name={sisterName}>{t.tester}</SisterMsg>
      )}
      {step === 'tester' && typing && <Typing unnie={unnie} label={t.typing} />}
      {step === 'tester' && !typing && (
        <Choices>
          {testerOptions.map((o) => (
            <Chip key={o} color={unnie.themeColor} onClick={() => { setTesterTags([o]); next(); }}>{o}</Chip>
          ))}
          <Chip ghost onClick={() => { setTesterTags([]); next(); }}>{t.noTester}</Chip>
        </Choices>
      )}
      {answered('tester') && <UserMsg onClick={() => reask('tester')}>{testerTags[0] || t.noTester}</UserMsg>}

      {/* Done */}
      {step === 'done' && typing && <Typing unnie={unnie} label={t.typing} />}
      {step === 'done' && !typing && (
        <>
          <SisterMsg unnie={unnie} name={sisterName}>{lines.done}</SisterMsg>
          <div className="pl-10 space-y-2">
            <button
              type="button"
              onClick={onShowPick}
              className="w-full min-h-[48px] rounded-lg text-white text-sm font-extrabold flex items-center justify-center gap-2 shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#1F4E79]"
              style={{ backgroundColor: unnie.themeColor }}
            >
              <Receipt className="w-4 h-4" />
              {t.showPick}
            </button>
            <button
              type="button"
              onClick={() => setShowCompare((v) => !v)}
              className="w-full min-h-[44px] rounded-lg border border-[#DFD0CA] bg-[#FFFDF9] text-xs font-bold text-[#2E1426] flex items-center justify-center gap-1.5"
            >
              {showCompare ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              {showCompare ? t.hide : t.compare}
            </button>
            <p className="text-[11px] text-center text-[#8E7382]">{t.edit}</p>
          </div>
          {showCompare && <div className="pt-1">{comparison}</div>}
        </>
      )}
      <div ref={endRef} />
    </section>
  );
}

function Avatar({ unnie, name }: { unnie: UniePersonaLike; name: string }) {
  return (
    <div
      aria-hidden="true"
      className="w-8 h-8 rounded-full shrink-0 flex items-center justify-center text-white text-xs font-extrabold"
      style={{ backgroundColor: unnie.themeColor }}
    >
      {name.slice(0, 1)}
    </div>
  );
}
type UniePersonaLike = Pick<UnniePersona, 'themeColor'>;

function SisterMsg({ unnie, name, children }: { unnie: UnniePersona; name: string; children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-2 animate-[fadeIn_.2s_ease-out]">
      <Avatar unnie={unnie} name={name} />
      <div className="min-w-0">
        <div className="text-[11px] font-bold text-[#66485B] mb-0.5">{name}</div>
        <div className="inline-block max-w-[34ch] rounded-2xl rounded-tl-md bg-[#FFFDF9] border border-[#DFD0CA] px-3.5 py-2.5 text-sm text-[#2E1426] leading-relaxed">
          {children}
        </div>
      </div>
    </div>
  );
}

function UserMsg({ children, onClick }: { children: React.ReactNode; onClick: () => void }) {
  return (
    <div className="flex justify-end">
      <button
        type="button"
        onClick={onClick}
        className="max-w-[80%] rounded-2xl rounded-tr-md bg-[#2E1426] text-[#FFFDF9] px-3.5 py-2 text-sm font-semibold text-left hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F4E79]"
      >
        {children}
      </button>
    </div>
  );
}

function Typing({ unnie, label }: { unnie: UnniePersona; label: string }) {
  return (
    <div className="flex items-center gap-2" aria-label={label}>
      <div className="w-8 h-8 rounded-full shrink-0" style={{ backgroundColor: unnie.themeColor, opacity: 0.35 }} />
      <div className="rounded-2xl rounded-tl-md bg-[#FFFDF9] border border-[#DFD0CA] px-3.5 py-3 flex gap-1">
        <span className="w-1.5 h-1.5 rounded-full bg-[#8E7382] animate-bounce [animation-delay:-0.2s]" />
        <span className="w-1.5 h-1.5 rounded-full bg-[#8E7382] animate-bounce [animation-delay:-0.1s]" />
        <span className="w-1.5 h-1.5 rounded-full bg-[#8E7382] animate-bounce" />
      </div>
    </div>
  );
}

function Choices({ children }: { children: React.ReactNode }) {
  return <div className="pl-10 flex flex-wrap gap-2">{children}</div>;
}

function Chip({
  children, onClick, color, ghost,
}: { children: React.ReactNode; onClick: () => void; color?: string; ghost?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`min-h-[40px] px-3.5 py-2 rounded-full text-[13px] font-semibold text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F4E79] ${
        ghost
          ? 'text-[#8E7382] bg-transparent border border-dashed border-[#C9B4BC] hover:bg-[#F5ECE9]'
          : 'bg-[#FFFDF9] text-[#2E1426] border hover:bg-[#F5ECE9]'
      }`}
      style={ghost ? undefined : { borderColor: color }}
    >
      {children}
    </button>
  );
}
