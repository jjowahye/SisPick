import { useRef, useState } from 'react';
import { Camera, Check, ChevronDown, Edit3, Loader2, Plus, Star, Trash2 } from 'lucide-react';
import {
  localizePouchItem,
  localizeTerm,
  POUCH_QUICK_TAGS,
  REPURCHASE_OPTIONS,
  type Lang,
  type PouchItem,
  type UnniePersona,
} from '../data/sispickData';
import {
  analyzePouchItem,
  type ImageAttachment,
} from '../services/aiClient';
import {
  ProductPhotoScanner,
  useProductPhotoScan,
  type ConfirmedScanResult,
} from './ProductPhotoScanner';
import {
  CARD_CLASS,
  PRIMARY_COMPACT_BTN_CLASS,
  PRIMARY_CTA_CLASS,
  ScreenHeader,
  chipClass,
} from './uiPrimitives';

interface PouchViewProps {
  lang: Lang;
  pouchItems: PouchItem[];
  unnie: UnniePersona;
  onAddItem: (item: PouchItem) => void;
  onUpdateItem: (item: PouchItem) => void;
  onRemoveItem: (id: number) => void;
}

const REACTION_STYLES = {
  love: {
    selectedButton:
      'bg-[var(--sp-reaction-love)] hover:bg-[#8E4528] active:bg-[#783920] text-[#FFFDF9] border-[#783920] ring-2 ring-[#2E1426] ring-offset-1',
    unselectedButton:
      'bg-[#FBF0EB] hover:bg-[#F5E0D6] active:bg-[#EDCEBF] text-[#2E1426] border-[#DEB8A8] hover:border-[var(--sp-reaction-love)] active:border-[#783920]',
    labelText: 'text-[var(--sp-reaction-love)]',
  },
  bad: {
    selectedButton:
      'bg-[var(--sp-reaction-bad)] hover:bg-[#20555D] active:bg-[#19444B] text-[#FFFDF9] border-[#1A474E] ring-2 ring-[#2E1426] ring-offset-1',
    unselectedButton:
      'bg-[#EAF4F5] hover:bg-[#D8EAEB] active:bg-[#C6DFE2] text-[#2E1426] border-[#9FC6CC] hover:border-[var(--sp-reaction-bad)] active:border-[#1A474E]',
    labelText: 'text-[var(--sp-reaction-bad)]',
  },
} as const;

function reactionButtonClass(
  kind: 'love' | 'bad',
  selected: boolean,
  compact = false
) {
  const sizing = compact ? 'min-h-[44px] px-3 py-1.5' : 'min-h-[44px] px-3.5 py-2';
  const base = `${sizing} rounded-md text-xs font-bold border inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F4E79]`;
  const styles = REACTION_STYLES[kind];

  return `${base} ${selected ? styles.selectedButton : styles.unselectedButton}`;
}

function starButtonClass(selected: boolean, isEdit = false) {
  const base =
    'flex-1 min-h-[44px] rounded-md text-xs font-bold flex items-center justify-center gap-1 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F4E79]';
  if (selected) {
    return `${base} bg-[#FDF4E6] hover:bg-[#FAE8CE] active:bg-[#F5DAB4] border border-[#854909] ring-1 ring-[#854909] text-[#854909]`;
  }
  const neutralBg = isEdit
    ? 'bg-[#FFFDF9] hover:bg-[#FAF6F0] active:bg-[#F2EAE2]'
    : 'bg-[#FAF6F0] hover:bg-[#F2EAE2] active:bg-[#E8DCD2]';
  return `${base} ${neutralBg} border border-[#DFD0CA] hover:border-[#854909] text-[#66485B]`;
}

export function PouchView({
  lang,
  pouchItems,
  unnie,
  onAddItem,
  onUpdateItem,
  onRemoveItem,
}: PouchViewProps) {
  const [name, setName] = useState('');
  const [scannedNames, setScannedNames] = useState<{
    ko?: string;
    en?: string;
  } | null>(null);
  const [scannedVariant, setScannedVariant] = useState<{
    ko?: string;
    en?: string;
  } | null>(null);
  const [entrySource, setEntrySource] = useState<'manual' | 'photo_scan'>('manual');
  const [reaction, setReaction] = useState<'love' | 'bad'>('love');
  // Start with only 1 star filled by default
  const [rating, setRating] = useState<number>(1);
  const [repurchase, setRepurchase] = useState<'yes' | 'maybe' | 'no'>('yes');
  const [quickTags, setQuickTags] = useState<string[]>([]);
  const [reason, setReason] = useState('');
  const [store, setStore] = useState('올리브영');
  const [image, setImage] = useState<ImageAttachment | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const productNameInputRef = useRef<HTMLInputElement>(null);
  const pouchPhotoScan = useProductPhotoScan(lang);

  // Inline review editor state for existing pouch items (including DecisionFlow items!)
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editReaction, setEditReaction] = useState<'love' | 'bad'>('love');
  const [editRating, setEditRating] = useState<number>(1);
  const [editRepurchase, setEditRepurchase] = useState<'yes' | 'maybe' | 'no'>('yes');
  const [editQuickTags, setEditQuickTags] = useState<string[]>([]);
  const [editReason, setEditReason] = useState('');

  const toggleQuickTag = (tagId: string) => {
    setQuickTags((prev) =>
      prev.includes(tagId) ? prev.filter((id) => id !== tagId) : [...prev, tagId]
    );
  };

  const toggleEditQuickTag = (tagId: string) => {
    setEditQuickTags((prev) =>
      prev.includes(tagId) ? prev.filter((id) => id !== tagId) : [...prev, tagId]
    );
  };

  const handleReactionChange = (next: 'love' | 'bad') => {
    setReaction(next);
    setRepurchase(next === 'love' ? 'yes' : 'no');
  };

  const startEditReview = (item: PouchItem) => {
    setEditingId(item.id);
    setEditReaction(item.reaction);
    setEditRating(item.rating ?? 1);
    setEditRepurchase(item.repurchase ?? (item.reaction === 'love' ? 'yes' : 'no'));
    setEditQuickTags(item.quickTags || []);
    const loc = localizePouchItem(item, lang);
    const isAutoDecisionReason =
      item.reason.includes('추천으로 선택') ||
      (item.reasonEn && item.reasonEn.startsWith('Picked via'));
    setEditReason(isAutoDecisionReason ? '' : loc.reason);
  };

  const handleSaveEditReview = (item: PouchItem) => {
    const selectedTagKo = editQuickTags
      .map((id) => POUCH_QUICK_TAGS.find((t) => t.id === id)?.ko)
      .filter(Boolean) as string[];
    const selectedTagEn = editQuickTags
      .map((id) => POUCH_QUICK_TAGS.find((t) => t.id === id)?.en)
      .filter(Boolean) as string[];

    const fallbackKo = selectedTagKo.join(' · ') || item.reason;
    const fallbackEn = selectedTagEn.join(' · ') || item.reasonEn || item.reason;
    const finalReasonKo = editReason.trim() || fallbackKo;
    const finalReasonEn = editReason.trim() || fallbackEn;

    onUpdateItem({
      ...item,
      reaction: editReaction,
      rating: editRating,
      repurchase: editRepurchase,
      quickTags: editQuickTags.length > 0 ? editQuickTags : undefined,
      status: editReaction === 'love' ? '사용 중 (만족)' : '사용 중단',
      statusEn: editReaction === 'love' ? 'In use (Loved)' : 'Stopped using',
      reason: finalReasonKo,
      reasonEn: finalReasonEn,
    });
    setEditingId(null);
  };

  // Scan photo -> match packaging + text -> show confirmation before prefilling product name & variant
  const handleImagePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setError(null);
    await pouchPhotoScan.runScanFile(file);
  };

  const handleConfirmPouchScan = (confirmed: ConfirmedScanResult) => {
    const { match, capturedImage } = confirmed;
    const varKo = match.verifiedShadeOrSize ? match.variant : '';
    const varEn = match.verifiedShadeOrSize ? match.variantEn || match.variant : '';
    const baseKo = match.name || match.brand;
    const baseEn = match.nameEn || match.name || match.brandEn;
    const fullKo =
      varKo && !baseKo.includes(varKo) ? `${baseKo} (${varKo})` : baseKo;
    const fullEn =
      varEn && !baseEn.includes(varEn) ? `${baseEn} (${varEn})` : baseEn;

    setScannedNames({ ko: fullKo, en: fullEn });
    setScannedVariant(varKo || varEn ? { ko: varKo, en: varEn } : null);
    setEntrySource('photo_scan');
    setName(lang === 'en' ? fullEn : fullKo);
    setImage(capturedImage);
    setError(null);
    pouchPhotoScan.resetScan();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError(
        lang === 'en'
          ? 'Please enter or scan a product name.'
          : '제품 이름을 입력하거나 사진 스캔으로 제품명을 불러와 주세요.'
      );
      return;
    }

    const selectedTagKo = quickTags
      .map((id) => POUCH_QUICK_TAGS.find((t) => t.id === id)?.ko)
      .filter(Boolean) as string[];
    const selectedTagEn = quickTags
      .map((id) => POUCH_QUICK_TAGS.find((t) => t.id === id)?.en)
      .filter(Boolean) as string[];

    if (!reason.trim() && quickTags.length === 0) {
      setError(
        lang === 'en'
          ? 'Please pick at least one quick review tag or write your review.'
          : '빠른 후기 선택지를 고르거나 사용 후기를 직접 입력한 뒤 저장해 주세요.'
      );
      return;
    }

    const fallbackKo = selectedTagKo.join(' · ');
    const fallbackEn = selectedTagEn.join(' · ');
    const finalReasonKo = reason.trim() || fallbackKo;
    const finalReasonEn = reason.trim() || fallbackEn;

    setSaving(true);
    setError(null);
    try {
      const aiResult = await analyzePouchItem({
        name: name.trim(),
        reaction,
        reason: `${finalReasonKo || finalReasonEn} (${rating}/5★)`,
        store,
        image: null,
        lang,
      });

      onAddItem({
        id: Date.now(),
        name: scannedNames?.ko || aiResult.nameKo || name.trim(),
        nameEn: scannedNames?.en || aiResult.nameEn || name.trim(),
        variant: scannedVariant?.ko || undefined,
        variantEn: scannedVariant?.en || undefined,
        entrySource,
        status: reaction === 'love' ? '사용 중 (만족)' : '사용 중단',
        statusEn: reaction === 'love' ? 'In use (Loved)' : 'Stopped using',
        reaction,
        rating,
        repurchase,
        quickTags: quickTags.length > 0 ? quickTags : undefined,
        reason: finalReasonKo,
        reasonEn: finalReasonEn,
        store,
        storeEn: localizeTerm(store, 'en'),
        keySignals: aiResult.keySignals,
        keySignalsEn: aiResult.keySignalsEn,
        aiMemoryNote: aiResult.aiMemoryNote,
        aiMemoryNoteEn: aiResult.aiMemoryNoteEn,
      });

      setName('');
      setScannedNames(null);
      setScannedVariant(null);
      setEntrySource('manual');
      setReason('');
      setQuickTags([]);
      setRating(1);
      setRepurchase('yes');
      setReaction('love');
      setImage(null);
    } catch (err) {
      onAddItem({
        id: Date.now(),
        name: scannedNames?.ko || name.trim(),
        nameEn: scannedNames?.en || name.trim(),
        variant: scannedVariant?.ko || undefined,
        variantEn: scannedVariant?.en || undefined,
        entrySource,
        status: reaction === 'love' ? '사용 중 (만족)' : '사용 중단',
        statusEn: reaction === 'love' ? 'In use (Loved)' : 'Stopped using',
        reaction,
        rating,
        repurchase,
        quickTags: quickTags.length > 0 ? quickTags : undefined,
        reason: finalReasonKo,
        reasonEn: finalReasonEn,
        store,
        storeEn: localizeTerm(store, 'en'),
      });
      setName('');
      setScannedNames(null);
      setScannedVariant(null);
      setEntrySource('manual');
      setReason('');
      setQuickTags([]);
      setRating(1);
      setImage(null);
      setError(
        err instanceof Error
          ? `${err.message} (${
              lang === 'en'
                ? 'Saved with your review.'
                : '작성하신 후기와 제품명은 파우치에 저장되었습니다.'
            })`
          : null
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <ScreenHeader
        title={lang === 'en' ? 'My Beauty Pouch' : '내 파우치 도감'}
        subtitle={
          lang === 'en'
            ? 'Photo scan fills ONLY the product name—rate, tap quick tags, or write your review.'
            : '사진 스캔 시 제품명만 자동 입력되며, 별점·빠른 선택지·후기를 직접 남길 수 있습니다.'
        }
        lang={lang}
      />

      {/* Add New Pouch Item */}
      <form
        onSubmit={handleSubmit}
        className={`${CARD_CLASS} overflow-hidden`}
      >
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-extrabold text-[#2E1426] flex items-center gap-1.5">
            <Plus className="w-4 h-4 shrink-0" />
            <span>
              {lang === 'en'
                ? 'Register Product to Pouch'
                : '새 화장품 파우치에 등록하기'}
            </span>
          </h3>
          <span className="text-xs text-[#66485B] whitespace-nowrap">
            {lang === 'en' ? 'Scan Name · Quick Review' : '제품명 스캔 · 빠른 후기'}
          </span>
        </div>

        {/* Product Name + Photo Scan Button strictly contained inside border */}
        <div className="space-y-2.5">
          <div>
            <label
              htmlFor="pouch-product-name"
              className="block text-xs font-bold text-[#2E1426] mb-1"
            >
              {lang === 'en' ? 'Product Name' : '제품명'}
            </label>
            <div className="flex items-center gap-2 w-full">
              <input
                ref={productNameInputRef}
                id="pouch-product-name"
                type="text"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  setScannedNames(null);
                  setScannedVariant(null);
                  setEntrySource('manual');
                }}
                placeholder={
                  lang === 'en'
                    ? 'e.g., AESTURA Atobarrier 365 Cream'
                    : '예: 에스트라 아토베리어 365 크림'
                }
                className="flex-1 min-w-0 min-h-[44px] w-full px-3 py-2.5 text-sm rounded-md border border-[#DFD0CA] bg-[#FAF6F0] text-[#2E1426] focus:bg-[#FFFDF9] focus:outline-none focus:border-[#2E1426]"
              />
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                onChange={handleImagePick}
                className="hidden"
              />
              <button
                type="button"
                disabled={pouchPhotoScan.scanning}
                onClick={() => fileRef.current?.click()}
                className="min-h-[44px] px-3 py-2 rounded-md border border-[#DFD0CA] bg-[#FAF6F0] text-xs font-bold text-[#2E1426] hover:border-[#2E1426] flex items-center gap-1.5 shrink-0 whitespace-nowrap disabled:opacity-50"
              >
                {pouchPhotoScan.scanning ? (
                  <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                ) : (
                  <Camera className="w-4 h-4 shrink-0" />
                )}
                <span>
                  {pouchPhotoScan.scanning
                    ? lang === 'en'
                      ? 'Scanning...'
                      : '스캔 중...'
                    : lang === 'en'
                    ? 'Scan Photo'
                    : '사진 스캔'}
                </span>
              </button>
            </div>
          </div>

          <ProductPhotoScanner
            lang={lang}
            mode="pouch"
            image={pouchPhotoScan.image}
            scanning={pouchPhotoScan.scanning}
            scanResult={pouchPhotoScan.scanResult}
            scanError={pouchPhotoScan.scanError}
            onRetakePhoto={() => fileRef.current?.click()}
            onEnterManually={() => {
              pouchPhotoScan.resetScan();
              productNameInputRef.current?.focus();
            }}
            onConfirmMatch={handleConfirmPouchScan}
          />
        </div>

        {/* Reaction Row */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            aria-pressed={reaction === 'love'}
            onClick={() => handleReactionChange('love')}
            className={reactionButtonClass('love', reaction === 'love')}
          >
            {reaction === 'love' && (
              <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            )}
            <span>{lang === 'en' ? 'Holy Grail' : '인생 찰떡템'}</span>
          </button>
          <button
            type="button"
            aria-pressed={reaction === 'bad'}
            onClick={() => handleReactionChange('bad')}
            className={reactionButtonClass('bad', reaction === 'bad')}
          >
            {reaction === 'bad' && (
              <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            )}
            <span>{lang === 'en' ? 'Not For Me' : '피부 비추템'}</span>
          </button>
        </div>

        {/* Store Select Field aligned with surrounding form fields */}
        <div>
          <label
            htmlFor="pouch-store"
            className="block text-xs font-bold text-[#2E1426] mb-1"
          >
            {lang === 'en' ? 'Purchase Channel' : '구매처'}
          </label>
          <div className="relative w-full">
            <select
              id="pouch-store"
              value={store}
              onChange={(e) => setStore(e.target.value)}
              className="w-full min-h-[44px] appearance-none pl-3.5 pr-9 py-2.5 text-xs font-bold rounded-md border border-[#DFD0CA] bg-[#FAF6F0] text-[#2E1426] focus:bg-[#FFFDF9] focus:outline-none focus:border-[#2E1426]"
            >
              <option value="올리브영">{lang === 'en' ? 'Olive Young' : '올리브영'}</option>
              <option value="온라인몰">{lang === 'en' ? 'Online Store' : '온라인몰'}</option>
              <option value="다이소">{lang === 'en' ? 'Daiso' : '다이소'}</option>
              <option value="백화점">{lang === 'en' ? 'Dept. Store' : '백화점'}</option>
            </select>
            <ChevronDown
              aria-hidden="true"
              className="w-4 h-4 text-[#66485B] pointer-events-none absolute right-3 top-1/2 -translate-y-1/2"
            />
          </div>
        </div>

        {/* Star Rating + Repurchase Intent */}
        <div className="space-y-3 pt-1">
          <div>
            <div className="text-xs font-bold text-[#2E1426] mb-1.5">
              {lang === 'en' ? 'Star Rating (1–5)' : '별점 선택 (1~5점)'}
            </div>
            <div
              role="group"
              aria-label={lang === 'en' ? 'Star Rating (1–5)' : '별점 선택 (1~5점)'}
              className="flex items-center gap-1.5"
            >
              {[1, 2, 3, 4, 5].map((star) => {
                const selected = rating === star;
                return (
                  <button
                    key={star}
                    type="button"
                    aria-pressed={selected}
                    aria-label={
                      lang === 'en'
                        ? `${star} out of 5 stars`
                        : `별점 5점 중 ${star}점`
                    }
                    onClick={() => setRating(star)}
                    className={starButtonClass(selected, false)}
                  >
                    <Star
                      aria-hidden="true"
                      className={`w-3.5 h-3.5 ${
                        selected ? 'fill-[#854909] text-[#854909]' : ''
                      }`}
                    />
                    <span>{star}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <div className="text-xs font-bold text-[#2E1426] mb-1.5">
              {lang === 'en' ? 'Repurchase Intent' : '재구매 의향'}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {REPURCHASE_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setRepurchase(opt.value)}
                  className={chipClass(repurchase === opt.value, 'whitespace-nowrap')}
                >
                  {lang === 'en' ? opt.en : opt.ko}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Quick Review Chips */}
        <div>
          <div className="text-xs font-bold text-[#2E1426] mb-1.5">
            {lang === 'en'
              ? 'Quick Review Tags (Tap to select)'
              : '빠른 후기 선택 (지속력·가성비·사용감 등)'}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {POUCH_QUICK_TAGS.map((tag) => {
              const active = quickTags.includes(tag.id);
              return (
                <button
                  key={tag.id}
                  type="button"
                  onClick={() => toggleQuickTag(tag.id)}
                  className={chipClass(active)}
                >
                  {lang === 'en' ? tag.en : tag.ko}
                </button>
              );
            })}
          </div>
        </div>

        {/* Manual Review Textarea */}
        <div>
          <label
            htmlFor="pouch-manual-review"
            className="block text-xs font-bold text-[#2E1426] mb-1"
          >
            {lang === 'en'
              ? 'Detailed Review (Optional if quick tags picked)'
              : '상세 후기 직접 입력 (선택지 외 추가 메모)'}
          </label>
          <textarea
            id="pouch-manual-review"
            rows={2}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder={
              lang === 'en'
                ? 'Write extra notes on texture, scent, or skin reaction...'
                : '지속력, 가성비, 피부 반응 등 추가로 남기고 싶은 후기를 적어주세요...'
            }
            className="w-full px-3.5 py-2.5 text-sm rounded-md border border-[#DFD0CA] bg-[#FAF6F0] text-[#2E1426] focus:bg-[#FFFDF9] focus:outline-none focus:border-[#2E1426]"
          />
        </div>

        {image?.previewUrl && (
          <div className="flex items-center gap-3 p-2.5 rounded-md bg-[#F5ECE9] border border-[#DFD0CA]">
            <img
              src={image.previewUrl}
              alt="Scanned cosmetic product"
              referrerPolicy="no-referrer"
              className="w-12 h-12 rounded-md object-cover border border-[#DFD0CA] shrink-0"
            />
            <div className="flex-1 min-w-0 text-xs text-[#66485B]">
              {lang === 'en'
                ? 'Confirmed scanned product! Rate and review below before saving.'
                : '확인된 스캔 제품이에요! 별점과 후기를 남긴 뒤 저장하세요.'}
            </div>
            <button
              type="button"
              onClick={() => setImage(null)}
              className="min-h-[44px] min-w-[44px] text-xs font-bold text-[#66485B] hover:text-[#2E1426] px-2.5 py-1 shrink-0"
            >
              {lang === 'en' ? 'Remove' : '제거'}
            </button>
          </div>
        )}

        {error && (
          <div className="p-3 rounded-md bg-[#FDECEF] border border-[#E7B9C4] text-xs text-[#9E1B3B] font-medium">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={saving || pouchPhotoScan.scanning}
          className={PRIMARY_CTA_CLASS}
        >
          {saving ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>{lang === 'en' ? 'Saving...' : '후기와 함께 파우치에 저장 중...'}</span>
            </>
          ) : (
            <span>
              {lang === 'en' ? 'Save Review to Pouch' : '내 후기와 함께 파우치에 저장하기'}
            </span>
          )}
        </button>
      </form>

      {/* Pouch List */}
      <div className="space-y-3">
        {pouchItems.map((item) => {
          const loc = localizePouchItem(item, lang);
          const isEditing = editingId === item.id;
          const needsReview = !item.rating && (!item.quickTags || item.quickTags.length === 0);

          return (
            <div
              key={item.id}
              className="bg-[#FFFDF9] p-4 rounded-lg border border-[#DFD0CA] space-y-2.5"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h4 className="text-sm font-bold text-[#2E1426]">{loc.name}</h4>
                  <div className="text-xs text-[#66485B] mt-0.5 flex flex-wrap items-center gap-1.5">
                    <span
                      className={`font-bold ${
                        REACTION_STYLES[item.reaction === 'bad' ? 'bad' : 'love']
                          .labelText
                      }`}
                    >
                      {item.reaction === 'love'
                        ? lang === 'en'
                          ? 'Holy Grail'
                          : '인생 찰떡템'
                        : lang === 'en'
                        ? 'Not For Me'
                        : '피부 비추템'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{loc.store}</span>
                    <span aria-hidden="true">·</span>
                    <span>{loc.status}</span>
                    {typeof item.rating === 'number' && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-bold text-[#854909]">
                          ★ {item.rating}/5
                        </span>
                      </>
                    )}
                    {loc.repurchaseLabel && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-bold text-[#2E1426]">
                          {loc.repurchaseLabel}
                        </span>
                      </>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      isEditing ? setEditingId(null) : startEditReview(item)
                    }
                    className="min-h-[44px] px-2.5 py-1 rounded-md border border-[#DFD0CA] bg-[#FAF6F0] text-xs font-bold text-[#2E1426] hover:border-[#2E1426] flex items-center gap-1 whitespace-nowrap"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>
                      {isEditing
                        ? lang === 'en'
                          ? 'Close'
                          : '닫기'
                        : needsReview
                        ? lang === 'en'
                          ? 'Write Review'
                          : '후기 등록하기'
                        : lang === 'en'
                        ? 'Edit Review'
                        : '후기 수정'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onRemoveItem(item.id)}
                    className="min-h-[44px] min-w-[44px] rounded-md flex items-center justify-center text-[#66485B] hover:text-[#9E1B3B] hover:bg-[#FDECEF] transition-colors"
                    aria-label={`${loc.name} ${lang === 'en' ? 'remove' : '삭제'}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {isEditing ? (
                <div className="p-3.5 rounded-md bg-[#F5ECE9] border border-[#DFD0CA] space-y-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      aria-pressed={editReaction === 'love'}
                      onClick={() => {
                        setEditReaction('love');
                        setEditRepurchase('yes');
                      }}
                      className={reactionButtonClass('love', editReaction === 'love', true)}
                    >
                      {editReaction === 'love' && (
                        <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      )}
                      <span>{lang === 'en' ? 'Holy Grail' : '인생 찰떡템'}</span>
                    </button>
                    <button
                      type="button"
                      aria-pressed={editReaction === 'bad'}
                      onClick={() => {
                        setEditReaction('bad');
                        setEditRepurchase('no');
                      }}
                      className={reactionButtonClass('bad', editReaction === 'bad', true)}
                    >
                      {editReaction === 'bad' && (
                        <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      )}
                      <span>{lang === 'en' ? 'Not For Me' : '피부 비추템'}</span>
                    </button>
                  </div>

                  <div className="space-y-3">
                    <div>
                      <div className="text-xs font-bold text-[#2E1426] mb-1">
                        {lang === 'en' ? 'Star Rating (1–5)' : '별점 선택 (1~5점)'}
                      </div>
                      <div
                        role="group"
                        aria-label={lang === 'en' ? 'Star Rating (1–5)' : '별점 선택 (1~5점)'}
                        className="flex items-center gap-1.5"
                      >
                        {[1, 2, 3, 4, 5].map((star) => {
                          const selected = editRating === star;
                          return (
                            <button
                              key={star}
                              type="button"
                              aria-pressed={selected}
                              aria-label={
                                lang === 'en'
                                  ? `${star} out of 5 stars`
                                  : `별점 5점 중 ${star}점`
                              }
                              onClick={() => setEditRating(star)}
                              className={starButtonClass(selected, true)}
                            >
                              <Star
                                aria-hidden="true"
                                className={`w-3.5 h-3.5 ${
                                  selected ? 'fill-[#854909] text-[#854909]' : ''
                                }`}
                              />
                              <span>{star}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div>
                      <div className="text-xs font-bold text-[#2E1426] mb-1">
                        {lang === 'en' ? 'Repurchase Intent' : '재구매 의향'}
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {REPURCHASE_OPTIONS.map((opt) => (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() => setEditRepurchase(opt.value)}
                            className={chipClass(editRepurchase === opt.value, 'whitespace-nowrap')}
                          >
                            {lang === 'en' ? opt.en : opt.ko}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div>
                    <div className="text-xs font-bold text-[#2E1426] mb-1">
                      {lang === 'en' ? 'Quick Review Tags' : '빠른 후기 선택'}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {POUCH_QUICK_TAGS.map((tag) => {
                        const active = editQuickTags.includes(tag.id);
                        return (
                          <button
                            key={tag.id}
                            type="button"
                            onClick={() => toggleEditQuickTag(tag.id)}
                            className={chipClass(active, 'px-2.5')}
                          >
                            {lang === 'en' ? tag.en : tag.ko}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <textarea
                    rows={2}
                    value={editReason}
                    onChange={(e) => setEditReason(e.target.value)}
                    placeholder={
                      lang === 'en'
                        ? 'Write your review (optional if quick tags selected)...'
                        : '추가로 남기고 싶은 사용 후기를 입력해 주세요...'
                    }
                    className="w-full px-3 py-2 text-sm rounded-md border border-[#DFD0CA] bg-[#FFFDF9] text-[#2E1426] focus:outline-none focus:border-[#2E1426]"
                  />

                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => handleSaveEditReview(item)}
                      className={`${PRIMARY_COMPACT_BTN_CLASS} flex-1`}
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>{lang === 'en' ? 'Save Review' : '후기 저장하기'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingId(null)}
                      className="min-h-[44px] px-4 rounded-md bg-[#FFFDF9] hover:bg-[#F5ECE9] active:bg-[#EBE0DC] border border-[#DFD0CA] hover:border-[#2E1426] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F4E79] text-xs font-bold text-[#66485B] transition-colors"
                    >
                      {lang === 'en' ? 'Cancel' : '취소'}
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  {loc.quickTags.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {loc.quickTags.map((tagLabel) => (
                        <span
                          key={tagLabel}
                          className="text-[11px] font-bold px-2 py-0.5 rounded-sm bg-[#F5ECE9] text-[#2E1426] border border-[#DFD0CA]"
                        >
                          {tagLabel}
                        </span>
                      ))}
                    </div>
                  )}

                  <div className="p-2.5 rounded-md bg-[#FAF6F0] border border-[#DFD0CA] text-xs text-[#2E1426]">
                    <span className="font-bold">
                      {lang === 'en' ? 'My Review: ' : '내 후기: '}
                    </span>
                    {loc.reason}
                  </div>
                </>
              )}

              {loc.keySignals && loc.keySignals.length > 0 && (
                <div className="text-xs text-[#66485B]">
                  <span className="font-bold text-[#2E1426]">
                    {lang === 'en' ? 'Key Signals: ' : '추출 키워드: '}
                  </span>
                  {loc.keySignals.join(' · ')}
                </div>
              )}

              {loc.aiMemoryNote && (
                <div className="text-xs text-[#66485B]">
                  <span className="font-bold text-[#2E1426]">
                    {lang === 'en' ? 'AI Note: ' : 'AI 기억 메모: '}
                  </span>
                  {loc.aiMemoryNote}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
