import { useRef } from 'react';
import { X } from 'lucide-react';
import type { Lang, UnniePersona } from '../data/sispickData';
import { AppleScrollOverlay } from './AppleScrollOverlay';

interface SituationGuideModalProps {
  open: boolean;
  lang: Lang;
  unnie: UnniePersona;
  onClose: () => void;
  onSelectCompare: () => void;
  onSelectDiagnosis: () => void;
  onSelectPouch: () => void;
  onSelectQuickPick: () => void;
}

export function SituationGuideModal({
  open,
  lang,
  unnie,
  onClose,
  onSelectCompare,
  onSelectDiagnosis,
  onSelectPouch,
  onSelectQuickPick,
}: SituationGuideModalProps) {
  const modalScrollRef = useRef<HTMLDivElement>(null);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#2E1426]/60 flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[430px] bg-[#FFFDF9] rounded-t-lg sm:rounded-lg border border-[#2E1426] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sm:hidden w-10 h-1 bg-[#DFD0CA] rounded-xs mx-auto mt-3" />

        <div className="px-5 py-4 border-b border-[#DFD0CA] flex items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-extrabold text-[#2E1426]">
              {lang === 'en' ? 'SisPick Shelf Guide' : 'SisPick 사용 가이드'}
            </h2>
            <p className="text-xs text-[#66485B] mt-0.5">
              {lang === 'en'
                ? 'Choose what you need at the shelf right now.'
                : '지금 매대 앞에서 필요한 기능을 바로 시작해 보세요.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] rounded-md flex items-center justify-center text-[#66485B] hover:bg-[#F5ECE9] active:bg-[#EBE0DC] hover:text-[#2E1426] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F4E79] transition-colors shrink-0"
            aria-label={lang === 'en' ? 'Close guide' : '사용 가이드 닫기'}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="relative">
          <div
            ref={modalScrollRef}
            className="p-4 space-y-2.5 max-h-[75vh] overflow-y-auto overscroll-y-contain sispick-scroll-hidden bg-[#FAF6F0]"
          >
            <button
              type="button"
              onClick={() => {
                onClose();
                onSelectCompare();
              }}
              className="w-full p-4 rounded-md bg-[#FFFDF9] border border-[#1F4E79] hover:bg-[#EEF3F8] active:bg-[#DCE6F0] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F4E79] text-left transition-colors"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-bold text-[#2E1426]">
                  {lang === 'en'
                    ? '1. Comparing 2–3 items at the store shelf'
                    : '1. 매대 앞에서 2~3개 제품 고민 중일 때'}
                </span>
                <span className="text-[11px] font-extrabold px-2 py-0.5 rounded-sm bg-[#1F4E79] text-[#FFFDF9] shrink-0">
                  {lang === 'en' ? 'Main' : '가장 추천'}
                </span>
              </div>
            <p className="text-xs text-[#66485B] mt-1.5 leading-relaxed">
              {lang === 'en'
                ? 'Compare price, reviews, ingredients & skin fit against your saved budget and avoid rules.'
                : '저장한 예산·성분 조건을 기준으로 가격·리뷰·성분·피부 궁합을 비교하고 결정 영수증을 받아요.'}
            </p>
          </button>

          <button
            type="button"
            onClick={() => {
              onClose();
              onSelectDiagnosis();
            }}
            className="w-full p-4 rounded-md bg-[#FFFDF9] border border-[#DFD0CA] hover:border-[#2E1426] text-left transition-colors"
          >
            <div className="text-sm font-bold text-[#2E1426]">
              {lang === 'en'
                ? '2. Need a skin & ingredient quiz first'
                : '2. 내 피부 진단 퀴즈부터 해보고 싶을 때'}
            </div>
            <p className="text-xs text-[#66485B] mt-1.5 leading-relaxed">
              {lang === 'en'
                ? 'Take the Skin Quiz so SisPick maps your ideal and avoid ingredients.'
                : '밸런스 퀴즈로 피부 타입과 추천·주의 성분을 진단해 프로필에 저장합니다.'}
            </p>
          </button>

          <button
            type="button"
            onClick={() => {
              onClose();
              onSelectPouch();
            }}
            className="w-full p-4 rounded-md bg-[#FFFDF9] border border-[#DFD0CA] hover:border-[#2E1426] text-left transition-colors"
          >
            <div className="text-sm font-bold text-[#2E1426]">
              {lang === 'en'
                ? '3. Log products & reviews to your Pouch'
                : '3. 산 제품과 후기를 파우치에 기록할 때'}
            </div>
            <p className="text-xs text-[#66485B] mt-1.5 leading-relaxed">
              {lang === 'en'
                ? 'Scan a product photo to auto-fill its name, write your review, and reuse it in future picks.'
                : '사진으로 제품명을 불러오고 내 후기를 저장하면 다음 매대 비교 때 반영됩니다.'}
            </p>
          </button>

          <button
            type="button"
            onClick={() => {
              onClose();
              onSelectQuickPick();
            }}
            className="w-full p-4 rounded-md bg-[#FFFDF9] border border-[#DFD0CA] hover:border-[#2E1426] text-left transition-colors"
          >
            <div className="text-sm font-bold text-[#2E1426]">
              {lang === 'en'
                ? '4. Skip steps and jump straight to the receipt'
                : '4. 빠른 비교 없이 바로 최종 영수증만 보고 싶을 때'}
            </div>
            <p className="text-xs text-[#66485B] mt-1.5 leading-relaxed">
              {lang === 'en'
                ? `Applies your constraints right away and generates a quick ${unnie.nameEn} pick receipt.`
                : '저장된 조건을 바로 적용해 핵심 결론 영수증을 즉시 확인합니다.'}
            </p>
          </button>
          </div>
          <AppleScrollOverlay
            scrollRef={modalScrollRef}
            topInsetClass="top-1.5"
            bottomInsetClass="bottom-1.5"
            resetKey={open ? 'open' : 'closed'}
          />
        </div>
      </div>
    </div>
  );
}
