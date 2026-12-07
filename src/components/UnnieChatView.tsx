import { Fragment, useEffect, useRef, useState } from 'react';
import {
  Camera,
  Loader2,
  Send,
  Trash2,
} from 'lucide-react';
import {
  DEFAULT_NEUTRAL_UNNIE,
  UNNIES,
  type Lang,
  type ProductCandidate,
  type UnnieKey,
  type UserAvatarProfile,
} from '../data/sispickData';
import {
  fileToImageAttachment,
  streamUnnieChat,
  type ImageAttachment,
} from '../services/aiClient';
import { AppleScrollOverlay } from './AppleScrollOverlay';
import { PRIMARY_COMPACT_BTN_CLASS } from './uiPrimitives';

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  imagePreview?: string;
}

interface UnnieChatViewProps {
  lang: Lang;
  unnieKey: UnnieKey | null;
  mbti: string | null;
  userProfile: UserAvatarProfile;
  activeCandidates: ProductCandidate[];
  initialPrompt?: string | null;
  onConsumeInitialPrompt: () => void;
}

const QUICK_PROMPTS: Record<Lang, string[]> = {
  ko: [
    '2만원 이하 추천템은?',
    '지성 피부에 괜찮을까?',
    '더 순한 대안은 뭐야?',
  ],
  en: [
    'Best pick under ₩20,000?',
    'Is this good for oily skin?',
    "What's a gentler option?",
  ],
};

function renderFormattedText(text: string) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.length > 4 && part.endsWith('**')) {
      return (
        <strong key={idx} className="font-bold text-[#2E1426]">
          {part}
        </strong>
      );
    }
    return <Fragment key={idx}>{part}</Fragment>;
  });
}

function getWelcomeMessage(unnieKey: UnnieKey | null, lang: Lang): string {
  const unnie = unnieKey ? UNNIES[unnieKey] : DEFAULT_NEUTRAL_UNNIE;
  return lang === 'en'
    ? `${unnie.dialogueEn} Send me a product name or ingredient photo and I'll cross-check it with your pouch right away!`
    : `${unnie.dialogue} 제품 이름이나 전성분표 사진을 보내주면 네 파우치 기록이랑 바로 대조해 줄게!`;
}

export function UnnieChatView({
  lang,
  unnieKey,
  mbti,
  userProfile,
  activeCandidates,
  initialPrompt,
  onConsumeInitialPrompt,
}: UnnieChatViewProps) {
  const unnie = unnieKey ? UNNIES[unnieKey] : DEFAULT_NEUTRAL_UNNIE;
  const aiUnnieKey: UnnieKey = unnieKey || 'hana';
  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    {
      id: 'welcome',
      role: 'assistant',
      content: getWelcomeMessage(unnieKey, lang),
    },
  ]);
  const [input, setInput] = useState('');
  const [image, setImage] = useState<ImageAttachment | null>(null);
  const [streaming, setStreaming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const hasMountedRef = useRef(false);

  useEffect(() => {
    setMessages((prev) =>
      prev.map((m) =>
        m.id === 'welcome'
          ? { ...m, content: getWelcomeMessage(unnieKey, lang) }
          : m
      )
    );
  }, [lang, unnieKey]);

  useEffect(() => {
    if (!hasMountedRef.current) {
      hasMountedRef.current = true;
      return;
    }
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: 'smooth',
    });
  }, [messages]);

  const sendMessage = async (textOverride?: string) => {
    const trimmed = (textOverride ?? input).trim();
    if ((!trimmed && !image) || streaming) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content:
        trimmed ||
        (lang === 'en'
          ? 'Please analyze this product photo!'
          : '첨부한 제품 사진을 분석해줘!'),
      imagePreview: image?.previewUrl,
    };

    const assistantId = `a-${Date.now() + 1}`;
    const nextHistory = [...messages, userMsg];
    setMessages([...nextHistory, { id: assistantId, role: 'assistant', content: '' }]);
    if (!textOverride) setInput('');
    const currentImage = image;
    setImage(null);
    setStreaming(true);
    setError(null);

    try {
      await streamUnnieChat({
        messages: nextHistory
          .filter((m) => m.id !== 'welcome')
          .map((m) => ({ role: m.role, content: m.content })),
        unnieKey: aiUnnieKey,
        mbti: mbti || '',
        userProfile,
        activeCandidates,
        image: currentImage
          ? { base64: currentImage.base64, mimeType: currentImage.mimeType }
          : null,
        lang,
        onChunk: (chunkText) => {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantId ? { ...m, content: m.content + chunkText } : m
            )
          );
        },
      });
    } catch (err) {
      const errMsg =
        err instanceof Error
          ? err.message
          : lang === 'en'
          ? 'Failed to receive AI response.'
          : 'AI 응답을 받아오지 못했습니다.';
      setError(errMsg);
      setMessages((prev) => prev.filter((m) => m.id !== assistantId || m.content !== ''));
    } finally {
      setStreaming(false);
    }
  };

  useEffect(() => {
    if (initialPrompt) {
      const prompt = initialPrompt;
      onConsumeInitialPrompt();
      void sendMessage(prompt);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialPrompt]);

  const handleImagePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const att = await fileToImageAttachment(file);
      setImage(att);
      setError(null);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : lang === 'en'
          ? 'Unable to load image.'
          : '이미지를 불러올 수 없습니다.'
      );
    }
  };

  return (
    <div className="bg-[#FFFDF9] rounded-lg border border-[#DFD0CA] flex flex-col flex-1 min-h-0 overflow-hidden">
      {/* Chat Header (Displays saved Eonni persona without selector) */}
      <div className="px-4 py-3 border-b border-[#DFD0CA] bg-[#FFFDF9] flex items-center gap-2.5 shrink-0">
        <div className="w-10 h-10 rounded-md bg-[#F5ECE9] border border-[#DFD0CA] text-[#2E1426] flex items-center justify-center text-sm font-extrabold shrink-0">
          {lang === 'en' ? unnie.nameEn[0] : unnie.name[0]}
        </div>
        <div className="min-w-0">
          <div className="text-sm font-extrabold text-[#2E1426] truncate">
            {lang === 'en'
              ? `${unnie.nameEn} · ${unnie.roleEn}`
              : `${unnie.name} · ${unnie.role}`}
          </div>
          <div className="text-xs text-[#66485B] truncate">
            {mbti
              ? lang === 'en'
                ? `${mbti} tone · ${userProfile.pouchItems.length} pouch items synced`
                : `${mbti} 말투 · 내 파우치 ${userProfile.pouchItems.length}개 연동됨`
              : lang === 'en'
              ? `${userProfile.pouchItems.length} pouch items synced`
              : `내 파우치 ${userProfile.pouchItems.length}개 연동됨`}
          </div>
        </div>
      </div>

      {/* Primary Scrollable Messages Feed */}
      <div className="relative flex-1 min-h-0 flex flex-col bg-[#FAF6F0]">
        <div
          ref={scrollRef}
          className="flex-1 min-h-0 overflow-y-auto overscroll-y-contain sispick-scroll-hidden p-3.5 space-y-3"
        >
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`max-w-[85%] rounded-lg px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-wrap break-words ${
                msg.role === 'user'
                  ? 'bg-[#2E1426] text-[#FFFDF9]'
                  : 'bg-[#FFFDF9] border border-[#DFD0CA] text-[#2E1426]'
              }`}
            >
              {msg.imagePreview && (
                <img
                  src={msg.imagePreview}
                  alt="Attached product"
                  referrerPolicy="no-referrer"
                  className="w-36 h-36 object-cover rounded-md mb-2 border border-[#DFD0CA]"
                />
              )}
              {msg.content ? (
                msg.role === 'assistant' ? (
                  renderFormattedText(msg.content)
                ) : (
                  msg.content
                )
              ) : (
                <span className="inline-flex items-center gap-1.5 text-[#66485B] text-xs">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>
                    {lang === 'en'
                      ? `${unnie.nameEn} is typing...`
                      : `${unnie.name}가 답변을 작성 중이에요...`}
                  </span>
                </span>
              )}
            </div>
          </div>
        ))}
        </div>
        <AppleScrollOverlay
          scrollRef={scrollRef}
          topInsetClass="top-1.5"
          bottomInsetClass="bottom-1.5"
        />
      </div>

      {/* Vertical Quick Prompts List (one question per row, wraps naturally) */}
      <div className="px-3 py-2 border-t border-[#DFD0CA] bg-[#FFFDF9] space-y-1.5 shrink-0">
        <div className="text-[11px] font-bold text-[#66485B]">
          {lang === 'en' ? 'Suggested Questions' : '추천 질문'}
        </div>
        <div className="flex flex-col gap-1.5">
          {QUICK_PROMPTS[lang].map((qp) => (
            <button
              key={qp}
              type="button"
              disabled={streaming}
              onClick={() => void sendMessage(qp)}
              className="w-full min-h-[44px] px-3 py-2 rounded-md border border-[#DFD0CA] bg-[#FAF6F0] hover:border-[#2E1426] hover:bg-[#F5ECE9] active:bg-[#EBE0DC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F4E79] text-left text-xs font-semibold text-[#2E1426] leading-snug whitespace-normal break-words transition-colors"
            >
              {qp}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="px-4 py-2 bg-[#FDECEF] border-t border-[#E7B9C4] text-xs text-[#9E1B3B] font-medium shrink-0">
          {error}
        </div>
      )}

      {image?.previewUrl && (
        <div className="px-3 py-2 border-t border-[#DFD0CA] bg-[#FAF6F0] flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <img
              src={image.previewUrl}
              alt="Preview"
              referrerPolicy="no-referrer"
              className="w-10 h-10 rounded-md object-cover border border-[#DFD0CA] shrink-0"
            />
            <span className="text-xs text-[#66485B] font-medium truncate">
              {lang === 'en'
                ? 'Photo attached'
                : '사진 첨부됨 (질문과 함께 전송)'}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setImage(null)}
            className="min-w-[44px] min-h-[44px] flex items-center justify-center text-[#66485B] hover:text-[#9E1B3B] shrink-0"
            aria-label={lang === 'en' ? 'Remove photo' : '첨부 사진 삭제'}
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Composer */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void sendMessage();
        }}
        className="p-2.5 border-t border-[#DFD0CA] bg-[#FFFDF9] flex items-center gap-2 shrink-0"
      >
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          onChange={handleImagePick}
          className="hidden"
        />
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          className="min-h-[44px] min-w-[44px] rounded-md border border-[#DFD0CA] bg-[#FAF6F0] hover:bg-[#F5ECE9] active:bg-[#EBE0DC] flex items-center justify-center text-[#2E1426] hover:border-[#2E1426] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F4E79] shrink-0 transition-colors"
          aria-label={lang === 'en' ? 'Attach product photo' : '제품 또는 성분표 사진 첨부'}
        >
          <Camera className="w-5 h-5" />
        </button>

        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={
            lang === 'en'
              ? `Ask ${unnie.nameEn}...`
              : `${unnie.name}에게 무엇이든 물어보세요...`
          }
          className="flex-1 min-w-0 min-h-[44px] px-3 rounded-md border border-[#DFD0CA] bg-[#FAF6F0] focus:bg-[#FFFDF9] focus:outline-none focus:border-[#2E1426] text-sm text-[#2E1426]"
        />

        <button
          type="submit"
          disabled={streaming || (!input.trim() && !image)}
          className={`${PRIMARY_COMPACT_BTN_CLASS} min-w-[44px] text-sm shrink-0`}
          aria-label={lang === 'en' ? 'Send message' : '메시지 전송'}
        >
          {streaming ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Send className="w-4 h-4" />
          )}
        </button>
      </form>
    </div>
  );
}
