import type { Lang } from '../data/sispickData';

export const CARD_CLASS =
  'bg-[#FFFDF9] rounded-lg border border-[#DFD0CA] p-4 space-y-5';

export const INSET_BOX_CLASS =
  'p-3 rounded-md bg-[#F5ECE9] border border-[#DFD0CA]';

export const PRIMARY_CTA_CLASS =
  'w-full min-h-[48px] py-3 px-4 rounded-md bg-[#1F4E79] hover:bg-[#183D5F] active:bg-[#122E48] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F4E79] focus-visible:ring-offset-2 border border-[#2E1426] text-[#FFFDF9] font-extrabold text-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-45';

export const PRIMARY_COMPACT_BTN_CLASS =
  'min-h-[44px] py-2.5 px-3 rounded-md bg-[#1F4E79] hover:bg-[#183D5F] active:bg-[#122E48] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F4E79] focus-visible:ring-offset-1 border border-[#2E1426] text-[#FFFDF9] font-extrabold text-xs flex items-center justify-center gap-1.5 transition-colors disabled:opacity-45';

export const SECONDARY_BTN_CLASS =
  'min-h-[44px] px-3.5 py-2 rounded-md border border-[#DFD0CA] bg-[#FFFDF9] hover:bg-[#F5ECE9] active:bg-[#EBE0DC] hover:border-[#2E1426] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F4E79] focus-visible:ring-offset-1 text-xs font-bold text-[#2E1426] transition-colors flex items-center justify-center gap-1.5';

export const INPUT_CLASS =
  'w-full min-h-[44px] px-3.5 py-2 rounded-md border border-[#DFD0CA] bg-[#FAF6F0] focus:bg-[#FFFDF9] focus:outline-none focus:border-[#2E1426] text-sm text-[#2E1426] placeholder:text-[#8E7382]';

export function chipClass(active: boolean, extra = ''): string {
  return `min-h-[44px] px-3 py-2 rounded-md border text-xs font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F4E79] focus-visible:ring-offset-1 ${
    active
      ? 'bg-[#EEF3F8] hover:bg-[#E2EBF4] active:bg-[#D5E2F0] text-[#2E1426] border-[#1F4E79] ring-1 ring-[#1F4E79]'
      : 'bg-[#FAF6F0] hover:bg-[#F5ECE9] active:bg-[#EBE0DC] text-[#2E1426] border-[#DFD0CA] hover:border-[#2E1426]'
  } ${extra}`.trim();
}

interface ScreenHeaderProps {
  title: string;
  subtitle: string;
  lang: Lang;
  onBackHome?: () => void;
  backLabel?: string;
}

export function ScreenHeader({
  title,
  subtitle,
  lang,
  onBackHome,
  backLabel,
}: ScreenHeaderProps) {
  return (
    <div className="flex items-center justify-between gap-2 border-b border-[#DFD0CA] pb-3">
      <div className="min-w-0">
        <h2 className="text-lg font-extrabold text-[#2E1426] leading-snug">{title}</h2>
        <p className="text-xs text-[#66485B] mt-0.5 leading-relaxed">{subtitle}</p>
      </div>
      {onBackHome && (
        <button
          type="button"
          onClick={onBackHome}
          className="min-h-[44px] px-3 py-2 text-xs font-bold text-[#2E1426] bg-[#FFFDF9] border border-[#DFD0CA] rounded-md hover:border-[#2E1426] whitespace-nowrap shrink-0"
        >
          {backLabel || (lang === 'en' ? 'Home' : '홈으로')}
        </button>
      )}
    </div>
  );
}
