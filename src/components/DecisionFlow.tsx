import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronUp,
  Clock,
  Edit3,
  Loader2,
  MessageSquare,
  Plus,
  Receipt,
  RotateCcw,
  SlidersHorizontal,
  Star,
} from 'lucide-react';
import {
  BUDGET_RANGE_OPTIONS,
  BUDGET_STRICTNESS_OPTIONS,
  DECISION_PRIORITY_OPTIONS,
  INGREDIENT_AVOID_MODE_OPTIONS,
  POUCH_QUICK_TAGS,
  REPURCHASE_OPTIONS,
  localizeTerm,
  type BudgetRange,
  type BudgetStrictness,
  type IngredientAvoidMode,
  type Lang,
  type PouchItem,
  type ProductCandidate,
  type TodayPreferences,
  type UnnieKey,
  type UnniePersona,
  type UserAvatarProfile,
} from '../data/sispickData';
import { catalogMatchToProductCandidate } from '../data/oliveYoungCatalog';
import {
  analyzeDecision,
  lookupOliveYoung,
  type FinalVerdictResponse,
  type PouchCheckResponse,
} from '../services/aiClient';
import {
  displayBudgetLabel,
  evaluateDecisionRecommendation,
  type EvaluatedCandidate,
} from '../utils/recommendationEngine';
import {
  ProductPhotoScanner,
  ScannedSourceBadge,
  useProductPhotoScan,
  type ConfirmedScanResult,
} from './ProductPhotoScanner';
import {
  CARD_CLASS,
  INPUT_CLASS,
  INSET_BOX_CLASS,
  PRIMARY_COMPACT_BTN_CLASS,
  PRIMARY_CTA_CLASS,
  SECONDARY_BTN_CLASS,
  chipClass,
} from './uiPrimitives';

interface DecisionFlowProps {
  lang: Lang;
  category: string;
  initialCandidates: ProductCandidate[];
  allCategoryPresets: ProductCandidate[];
  unnie: UnniePersona;
  unnieKey: UnnieKey | null;
  mbti: string | null;
  userProfile: UserAvatarProfile;
  autoQuickPick?: boolean;
  onConsumeAutoQuickPick: () => void;
  onBackHome: () => void;
  onRegisterToPouch: (item: PouchItem) => void;
  onUpdatePouchItem: (item: PouchItem) => void;
  onAskInChat: (prompt: string, candidates: ProductCandidate[]) => void;
}

const Q2_OPTIONS: Record<Lang, string[]> = {
  ko: ['트러블/피부 뒤집힘', '건조함/속당김', '다크닝/지속력', '가격/가성비'],
  en: [
    'Breakouts / Irritation',
    'Dryness / Tightness',
    'Oxidation / Longevity',
    'Price / Value',
  ],
};

function ProductThumbnail({
  candidate,
  isSelectedOrWinner,
}: {
  candidate: ProductCandidate;
  isSelectedOrWinner?: boolean;
}) {
  if (candidate.imageUrl) {
    return (
      <img
        src={candidate.imageUrl}
        alt={candidate.name}
        referrerPolicy="no-referrer"
        className={`w-9 h-9 object-cover rounded-sm border shrink-0 ${
          isSelectedOrWinner ? 'border-[#1F4E79]' : 'border-[#DFD0CA]'
        }`}
      />
    );
  }

  return (
    <div
      className={`w-9 h-9 rounded-sm border flex items-center justify-center shrink-0 ${
        isSelectedOrWinner
          ? 'bg-[#EEF3F8] border-[#1F4E79] text-[#1F4E79]'
          : 'bg-[#F5ECE9] border-[#DFD0CA] text-[#66485B]'
      }`}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 24 24"
        className="w-5 h-5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
      >
        <rect x="8" y="3" width="8" height="3" rx="0.8" />
        <path d="M7 8h10l1 12a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1L7 8Z" />
        <line x1="9" y1="13" x2="15" y2="13" />
      </svg>
    </div>
  );
}

export function DecisionFlow({
  lang,
  category,
  initialCandidates,
  allCategoryPresets,
  unnie,
  unnieKey,
  mbti,
  userProfile,
  autoQuickPick,
  onConsumeAutoQuickPick,
  onBackHome,
  onRegisterToPouch,
  onUpdatePouchItem,
  onAskInChat,
}: DecisionFlowProps) {
  // Step 0: Shelf selection (+ optional custom/missing-data item entry & photo scan)
  // Step 1: Compact A/B Comparison + "Today" Overrides + Optional Tester/Pouch Check
  // Step 2: SisPick Receipt Verdict & Final Decision
  // Step 3: Post-decision Wrap-up, Pouch Review & Follow-up Chat
  const [step, setStep] = useState(0);
  const [seconds, setSeconds] = useState(0);

  // Shelf items (presets + any items added during this comparison session)
  const [customCandidates, setCustomCandidates] = useState<ProductCandidate[]>(() => {
    const presetIds = new Set(allCategoryPresets.map((p) => p.id));
    return initialCandidates.filter((c) => !presetIds.has(c.id));
  });
  const shelfProducts = useMemo(
    () => [...allCategoryPresets, ...customCandidates],
    [allCategoryPresets, customCandidates]
  );

  // Photo-scanned items have no price/reviews/ingredients: fill them from Olive Young.
  const oyLookupAttempted = useRef<Set<string>>(new Set());
  useEffect(() => {
    const targets = customCandidates.filter(
      (c) =>
        c.entrySource === 'photo_scan' &&
        !oyLookupAttempted.current.has(c.id) &&
        (typeof c.price !== 'number' || !(c.keyIngredients && c.keyIngredients.length) || !c.reviews)
    );
    targets.forEach((target) => {
      oyLookupAttempted.current.add(target.id);
      const originalContrast = target.contrast;
      const originalContrastEn = target.contrastEn;
      setCustomCandidates((prev) =>
        prev.map((c) =>
          c.id === target.id
            ? { ...c, contrast: '올리브영몰에서 정보 찾는 중…', contrastEn: 'Looking up on Olive Young…' }
            : c
        )
      );
      lookupOliveYoung({
        brand: target.brand,
        brandEn: target.brandEn,
        name: target.name,
        nameEn: target.nameEn,
        variant: target.variant || target.spec || '',
        lang,
      })
        .then((oy) => {
          setCustomCandidates((prev) =>
            prev.map((c) => {
              if (c.id !== target.id) return c;
              if (!oy.found) {
                return { ...c, contrast: originalContrast, contrastEn: originalContrastEn };
              }
              const ko = oy.keyIngredientsKo || [];
              const en = oy.keyIngredientsEn && oy.keyIngredientsEn.length ? oy.keyIngredientsEn : ko;
              return {
                ...c,
                price: typeof c.price === 'number' ? c.price : oy.price ?? null,
                pricePerUnit: c.pricePerUnit || oy.pricePerUnit || undefined,
                pricePerUnitEn: c.pricePerUnitEn || (oy.pricePerUnit ? oy.pricePerUnit.replace(/(\d+)\s*(ml|g)당\s*([\d,]+)\s*원/, '₩$3 per $1$2') : undefined),
                spec: c.spec || oy.volume || undefined,
                specEn: c.specEn || oy.volume || undefined,
                keyIngredients: c.keyIngredients && c.keyIngredients.length ? c.keyIngredients : ko,
                keyIngredientsEn:
                  c.keyIngredientsEn && c.keyIngredientsEn.length ? c.keyIngredientsEn : en,
                reviews:
                  c.reviews ||
                  (oy.rating != null
                    ? { rating: oy.rating, reviewCount: oy.reviewCount ?? undefined }
                    : undefined),
                contrast: oy.summaryKo ? `${oy.summaryKo} (올리브영 기준)` : originalContrast,
                contrastEn: oy.summaryEn ? `${oy.summaryEn} (via Olive Young)` : originalContrastEn,
                hazardNote: ko.length ? '웹 검색 기준 주요 성분입니다.' : c.hazardNote,
                hazardNoteEn: ko.length ? 'Key ingredients from web search results.' : c.hazardNoteEn,
              };
            })
          );
        })
        .catch(() => {
          setCustomCandidates((prev) =>
            prev.map((c) =>
              c.id === target.id ? { ...c, contrast: originalContrast, contrastEn: originalContrastEn } : c
            )
          );
        });
    });
  }, [customCandidates, lang]);

  // Pre-select any confirmed scanned/typed items passed from Home, or start unselected for presets
  const [selectedIds, setSelectedIds] = useState<string[]>(() =>
    initialCandidates.map((c) => c.id)
  );

  // Shared product photo scanner inside Step 0
  const shelfPhotoScan = useProductPhotoScan(lang);
  const shelfScanInputRef = useRef<HTMLInputElement>(null);
  const customShelfNameRef = useRef<HTMLInputElement>(null);

  // Optional custom shelf item form (supports missing price / missing ingredients / review info)
  const [addItemOpen, setAddItemOpen] = useState(false);
  const [newBrand, setNewBrand] = useState('');
  const [newName, setNewName] = useState('');
  const [newPrice, setNewPrice] = useState('');
  const [newIngredients, setNewIngredients] = useState('');
  const [newContrast, setNewContrast] = useState('');
  const [newReviewRating, setNewReviewRating] = useState('');
  const [newSimilarRate, setNewSimilarRate] = useState('');

  // Ephemeral "Today" preferences (NEVER overwrites userProfile or localStorage)
  const [todayOpen, setTodayOpen] = useState(false);
  const [todayPrefs, setTodayPrefs] = useState<TodayPreferences>({});
  const [todayCustomCapInput, setTodayCustomCapInput] = useState('');
  const [todayAvoidInput, setTodayAvoidInput] = useState('');

  // Optional comparison context (gut pick, concerns, tester feel, AI pouch cross-check)
  const [gutPickId, setGutPickId] = useState<string | null>(null);
  const [q2, setQ2] = useState<string[]>([]);
  const [testerTags, setTesterTags] = useState<string[]>([]);

  const [pouchCheck, setPouchCheck] = useState<PouchCheckResponse | null>(null);
  const [pouchCheckLoading, setPouchCheckLoading] = useState(false);
  const [pouchCheckError, setPouchCheckError] = useState<string | null>(null);

  // Optional AI tone enrichment for the receipt (never overrides deterministic winner/constraints)
  const [aiEnrichment, setAiEnrichment] = useState<FinalVerdictResponse | null>(null);
  const [aiEnrichLoading, setAiEnrichLoading] = useState(false);
  const [aiEnrichError, setAiEnrichError] = useState<string | null>(null);
  const [lastReceiptMode, setLastReceiptMode] = useState<'final_verdict' | 'quick_pick'>(
    'final_verdict'
  );

  // Post-receipt state
  const [outcome, setOutcome] = useState<
    'buy_this' | 'buy_both' | 'buy_neither' | 'buy_later'
  >('buy_this');
  const [rating, setRating] = useState(0);
  const [savedToPouch, setSavedToPouch] = useState(false);
  const [savedPouchItem, setSavedPouchItem] = useState<PouchItem | null>(null);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [reviewSaved, setReviewSaved] = useState(false);
  const [revReaction, setRevReaction] = useState<'love' | 'bad'>('love');
  const [revRating, setRevRating] = useState<number>(1);
  const [revRepurchase, setRevRepurchase] = useState<'yes' | 'maybe' | 'no'>('yes');
  const [revQuickTags, setRevQuickTags] = useState<string[]>([]);
  const [revReason, setRevReason] = useState('');

  useEffect(() => {
    const timer = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(timer);
  }, []);

  const selectedCandidates = useMemo(
    () => shelfProducts.filter((p) => selectedIds.includes(p.id)),
    [shelfProducts, selectedIds]
  );

  const effectiveCandidates = useMemo(() => {
    if (selectedCandidates.length >= 2) return selectedCandidates;
    return shelfProducts.slice(0, Math.min(2, shelfProducts.length));
  }, [selectedCandidates, shelfProducts]);

  // Deterministic constrained recommendation engine
  const recommendation = useMemo(
    () =>
      evaluateDecisionRecommendation({
        candidates: effectiveCandidates,
        userProfile,
        todayPreferences: todayPrefs,
        testerTags,
        q2Concerns: q2,
        unnie,
        unnieKey,
        mbti,
        lang,
      }),
    [effectiveCandidates, userProfile, todayPrefs, testerTags, q2, unnie, unnieKey, mbti, lang]
  );

  // Strict winner lookup — NEVER falls back to candidates[0] when winnerId is absent or invalid
  const verifiedWinner = useMemo(() => {
    if (recommendation.verdictStatus !== 'clear_winner' || !recommendation.winnerId) {
      return null;
    }
    return (
      effectiveCandidates.find((c) => c.id === recommendation.winnerId) || null
    );
  }, [effectiveCandidates, recommendation.verdictStatus, recommendation.winnerId]);

  const hasConfirmedPick =
    recommendation.verdictStatus === 'clear_winner' && Boolean(verifiedWinner);

  const testerOptions =
    lang === 'en'
      ? category === '선크림'
        ? ['Hydrating', 'Lightweight', 'Sticky', 'White cast']
        : category === '쿠션'
        ? ['Good shade', 'Too bright', 'Too dark', 'Dewy glow', 'Soft matte']
        : ['Great pigment', 'Too bold', 'Too sheer', 'Matches my tone']
      : category === '선크림'
      ? ['촉촉함', '가벼움', '끈적임', '백탁 있음']
      : category === '쿠션'
      ? ['톤 맞음', '너무 밝음', '너무 어두움', '촉촉한 광채', '보송한 매트']
      : ['발색 좋음', '생각보다 진함', '생각보다 연함', '내 톤에 찰떡'];

  const toggleCandidateSelection = (id: string) => {
    setSelectedIds((prev) => {
      if (prev.includes(id)) return prev.filter((item) => item !== id);
      if (prev.length >= 3) return [...prev.slice(1), id];
      return [...prev, id];
    });
  };

  const handleAddCustomCandidate = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = newName.trim();
    if (!trimmedName) return;

    const nextIdx = shelfProducts.length;
    const code = String.fromCharCode(65 + (nextIdx % 26));
    const parsedPriceNum = Number(newPrice.replace(/[^0-9]/g, ''));
    const hasValidPrice =
      newPrice.trim().length > 0 && Number.isFinite(parsedPriceNum) && parsedPriceNum > 0;
    const parsedIngredients = newIngredients
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const parsedRating = Number(newReviewRating);
    const parsedSimRate = Number(newSimilarRate);
    const hasReviews =
      (newReviewRating.trim() && Number.isFinite(parsedRating) && parsedRating > 0) ||
      (newSimilarRate.trim() && Number.isFinite(parsedSimRate) && parsedSimRate > 0);

    const added: ProductCandidate = {
      id: `${code}${customCandidates.length + 1}`,
      name: trimmedName,
      nameEn: trimmedName,
      brand: newBrand.trim() || (lang === 'en' ? 'Shelf Item' : '직접 입력'),
      brandEn: newBrand.trim() || 'Shelf Item',
      entrySource: 'manual',
      price: hasValidPrice ? parsedPriceNum : null,
      spec: '',
      specEn: '',
      contrast:
        newContrast.trim() ||
        (lang === 'en' ? 'Custom shelf comparison item' : '직접 추가한 매대 비교 제품'),
      contrastEn: newContrast.trim() || 'Custom shelf comparison item',
      keyIngredients: parsedIngredients,
      keyIngredientsEn: parsedIngredients,
      reviews: hasReviews
        ? {
            rating:
              Number.isFinite(parsedRating) && parsedRating > 0 ? parsedRating : undefined,
            similarSkinPositiveRate:
              Number.isFinite(parsedSimRate) && parsedSimRate > 0
                ? parsedSimRate
                : undefined,
          }
        : undefined,
      hazard: false,
      hazardNote:
        parsedIngredients.length > 0
          ? lang === 'en'
            ? 'Ingredients entered manually.'
            : '직접 입력된 성분 기준입니다.'
          : lang === 'en'
          ? 'No ingredient list entered.'
          : '전성분이 입력되지 않았습니다.',
      hazardNoteEn:
        parsedIngredients.length > 0
          ? 'Ingredients entered manually.'
          : 'No ingredient list entered.',
      altTip: '',
      altTipEn: '',
    };

    setCustomCandidates((prev) => [...prev, added]);
    setSelectedIds((prev) => {
      const next = [...prev, added.id];
      return next.length > 3 ? next.slice(next.length - 3) : next;
    });
    setNewBrand('');
    setNewName('');
    setNewPrice('');
    setNewIngredients('');
    setNewContrast('');
    setNewReviewRating('');
    setNewSimilarRate('');
    setAddItemOpen(false);
  };

  const handleShelfScanPick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    await shelfPhotoScan.runScanFile(file);
  };

  const handleConfirmShelfScan = (confirmed: ConfirmedScanResult) => {
    const { match, capturedImage, detectedCategory } = confirmed;
    const nextIdx = shelfProducts.length;
    const code = String.fromCharCode(65 + (nextIdx % 26));
    const added = catalogMatchToProductCandidate(
      {
        id: `${code}S${customCandidates.length + 1}`,
        brand: match.brand,
        brandEn: match.brandEn,
        name: match.name,
        nameEn: match.nameEn,
        variant: match.verifiedShadeOrSize ? match.variant : '',
        variantEn: match.verifiedShadeOrSize ? match.variantEn : '',
        category: match.category || detectedCategory,
        spec: match.spec,
        specEn: match.specEn,
        price: match.price,
        contrast: match.contrast,
        contrastEn: match.contrastEn,
        keyIngredients: match.keyIngredients,
        keyIngredientsEn: match.keyIngredientsEn,
        catalogSource: match.catalogSource,
        catalogId: match.catalogId,
        capturedThumbnailUrl: capturedImage.previewUrl,
        referenceImageUrl: match.referenceImageUrl,
      },
      lang
    );

    setCustomCandidates((prev) => [...prev, added]);
    setSelectedIds((prev) => {
      const next = [...prev, added.id];
      return next.length > 3 ? next.slice(next.length - 3) : next;
    });
    shelfPhotoScan.resetScan();
  };

  const toggleQ2 = (opt: string) => {
    setQ2((prev) =>
      prev.includes(opt)
        ? prev.filter((o) => o !== opt)
        : prev.length < 3
        ? [...prev, opt]
        : prev
    );
  };

  const toggleTester = (tag: string) => {
    setTesterTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const resetTodayPreferences = () => {
    setTodayPrefs({});
    setTodayCustomCapInput('');
    setTodayAvoidInput('');
  };

  const aiUnnieKey: UnnieKey = unnieKey || 'hana';
  const aiMbti: string = mbti || '';

  const runPouchCheck = async () => {
    setPouchCheckLoading(true);
    setPouchCheckError(null);
    try {
      const res = (await analyzeDecision({
        mode: 'pouch_check',
        unnieKey: aiUnnieKey,
        mbti: aiMbti,
        category,
        userProfile,
        shoppingPreferences: userProfile.shoppingPreferences,
        todayPreferences: todayPrefs,
        candidates: effectiveCandidates,
        gutPickId,
        q2,
        lang,
      })) as PouchCheckResponse;
      setPouchCheck(res);
    } catch (err) {
      setPouchCheckError(
        err instanceof Error
          ? err.message
          : lang === 'en'
          ? 'Could not run AI pouch check right now.'
          : 'AI 파우치 대조 연결이 원활하지 않아요. 아래 비교표 기준으로 진행할 수 있어요.'
      );
    } finally {
      setPouchCheckLoading(false);
    }
  };

  const runAiEnrichment = async (mode: 'final_verdict' | 'quick_pick') => {
    setAiEnrichLoading(true);
    setAiEnrichError(null);
    try {
      const finalRes = (await analyzeDecision({
        mode,
        unnieKey: aiUnnieKey,
        mbti: aiMbti,
        category,
        userProfile,
        shoppingPreferences: userProfile.shoppingPreferences,
        todayPreferences: todayPrefs,
        constrainedVerdict: {
          verdictStatus: recommendation.verdictStatus,
          winnerId: recommendation.winnerId,
          disqualifiedIds: recommendation.evaluatedCandidates
            .filter((e) => e.status === 'disqualified')
            .map((e) => e.candidate.id),
          unverifiedIds: recommendation.evaluatedCandidates
            .filter((e) => e.status === 'unverified')
            .map((e) => e.candidate.id),
        },
        candidates: effectiveCandidates,
        gutPickId,
        q2,
        testerTags,
        lang,
      })) as FinalVerdictResponse;

      // Never allow AI to override deterministic winnerId
      if (finalRes.winnerId === recommendation.winnerId) {
        setAiEnrichment(finalRes);
      }
    } catch {
      setAiEnrichError(
        lang === 'en'
          ? 'AI voice note unavailable — showing verified shelf verdict.'
          : 'AI 언니 한마디를 불러오지 못했어요. 검증된 기준 결과만 표시합니다.'
      );
    } finally {
      setAiEnrichLoading(false);
    }
  };

  const openReceiptVerdict = (mode: 'final_verdict' | 'quick_pick' = 'final_verdict') => {
    setLastReceiptMode(mode);
    setStep(2);
    setAiEnrichment(null);
    setAiEnrichError(null);
    void runAiEnrichment(mode);
  };

  useEffect(() => {
    if (autoQuickPick) {
      onConsumeAutoQuickPick();
      openReceiptVerdict('quick_pick');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoQuickPick]);

  const handleSaveOutcome = (nextOutcome: typeof outcome) => {
    setOutcome(nextOutcome);
    setStep(3);
    if (
      !savedToPouch &&
      verifiedWinner &&
      (nextOutcome === 'buy_this' || nextOutcome === 'buy_both')
    ) {
      const winner = verifiedWinner;
      const signalsKo = winner.keyIngredients || [];
      const signalsEn =
        winner.keyIngredientsEn || signalsKo.map((k) => localizeTerm(k, 'en'));
      const newItem: PouchItem = {
        id: Date.now(),
        name: winner.name,
        nameEn: winner.nameEn || localizeTerm(winner.name, 'en'),
        status: '방금 구매함',
        statusEn: 'Just purchased',
        reaction: 'love',
        reason: recommendation.whyItFits[0] || `${unnie.name} 영수증 추천`,
        reasonEn: recommendation.whyItFits[0] || `Picked via ${unnie.nameEn} Receipt`,
        store: '올리브영',
        storeEn: 'Olive Young',
        keySignals: signalsKo,
        keySignalsEn: signalsEn,
        aiMemoryNote: recommendation.headline,
        aiMemoryNoteEn: recommendation.headline,
      };
      onRegisterToPouch(newItem);
      setSavedPouchItem(newItem);
      setSavedToPouch(true);
    }
  };

  const toggleReviewQuickTag = (tagId: string) => {
    setRevQuickTags((prev) =>
      prev.includes(tagId) ? prev.filter((id) => id !== tagId) : [...prev, tagId]
    );
  };

  const handleSaveDecisionReview = () => {
    if (!savedPouchItem) return;
    const selectedTagKo = revQuickTags
      .map((id) => POUCH_QUICK_TAGS.find((t) => t.id === id)?.ko)
      .filter(Boolean) as string[];
    const selectedTagEn = revQuickTags
      .map((id) => POUCH_QUICK_TAGS.find((t) => t.id === id)?.en)
      .filter(Boolean) as string[];

    const finalReasonKo =
      revReason.trim() || selectedTagKo.join(' · ') || savedPouchItem.reason;
    const finalReasonEn =
      revReason.trim() ||
      selectedTagEn.join(' · ') ||
      savedPouchItem.reasonEn ||
      savedPouchItem.reason;

    const updated: PouchItem = {
      ...savedPouchItem,
      reaction: revReaction,
      rating: revRating,
      repurchase: revRepurchase,
      quickTags: revQuickTags.length > 0 ? revQuickTags : undefined,
      status: revReaction === 'love' ? '사용 중 (만족)' : '사용 중단',
      statusEn: revReaction === 'love' ? 'In use (Loved)' : 'Stopped using',
      reason: finalReasonKo,
      reasonEn: finalReasonEn,
    };
    onUpdatePouchItem(updated);
    setSavedPouchItem(updated);
    setReviewOpen(false);
    setReviewSaved(true);
  };

  const displayName = (p: ProductCandidate) =>
    lang === 'en' && p.nameEn ? p.nameEn : p.name;
  const displayBrand = (p: ProductCandidate) =>
    lang === 'en' && p.brandEn ? p.brandEn : p.brand;
  const displaySpec = (p: ProductCandidate) =>
    lang === 'en' && p.specEn ? p.specEn : p.spec;
  const displayVariant = (p: ProductCandidate) =>
    lang === 'en' && p.variantEn ? p.variantEn : p.variant;

  const effPrefs = recommendation.effectivePreferences;
  const eonniVoiceLine =
    (unnieKey && aiEnrichment?.eonniOneLiner?.trim()) ||
    recommendation.eonniOneLiner;

  const statusBadgeText = (ev: EvaluatedCandidate) => {
    if (ev.status === 'disqualified') {
      return lang === 'en' ? 'Excluded' : '조건 미충족';
    }
    if (ev.status === 'unverified') {
      return lang === 'en' ? 'Unverified' : '미확인';
    }
    if (hasConfirmedPick && verifiedWinner?.id === ev.candidate.id) {
      return lang === 'en' ? 'SisPick · Top Match' : 'SisPick · 1순위';
    }
    return lang === 'en' ? 'Eligible' : '후보 가능';
  };

  const statusBadgeClass = (ev: EvaluatedCandidate) => {
    if (ev.status === 'disqualified') {
      return 'bg-[#FDECEF] text-[#9E1B3B] border-[#E7B9C4]';
    }
    if (ev.status === 'unverified') {
      return 'bg-[#FEF3D6] text-[#6E4905] border-[#DFC078]';
    }
    if (hasConfirmedPick && verifiedWinner?.id === ev.candidate.id) {
      // Reserve lime strictly for the small SisPick winner marker
      return 'bg-[#D4F25E] text-[#2E1426] border-[#2E1426]';
    }
    return 'bg-[#F5ECE9] text-[#2E1426] border-[#DFD0CA]';
  };

  const colGridClass =
    recommendation.evaluatedCandidates.length >= 3 ? 'grid-cols-3' : 'grid-cols-2';

  const savedIngredientMode =
    userProfile.shoppingPreferences?.ingredientAvoidMode || 'none_not_sure';

  return (
    <div className="space-y-4">
      {/* Unified Screen Header matching Profile / Pouch / Quiz */}
      <div className="border-b border-[#DFD0CA] pb-3 space-y-2.5">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h2 className="text-lg font-extrabold text-[#2E1426] leading-snug break-words">
              {localizeTerm(category, lang)} {lang === 'en' ? 'Shelf' : '매대'}
            </h2>
            <p className="text-xs text-[#66485B] mt-0.5 leading-relaxed">
              {lang === 'en'
                ? 'Compare side by side and check constraints before picking.'
                : '가격·리뷰·성분·필수 기준을 확인한 뒤 영수증으로 확정해요.'}
            </p>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <span className="min-h-[44px] px-2.5 rounded-md bg-[#F5ECE9] border border-[#DFD0CA] text-xs font-mono-num font-bold text-[#2E1426] inline-flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-[#66485B]" />
              <span>{seconds}s</span>
            </span>
            <button
              type="button"
              onClick={onBackHome}
              className="min-h-[44px] px-3 py-2 text-xs font-bold text-[#2E1426] bg-[#FFFDF9] hover:bg-[#F5ECE9] active:bg-[#EBE0DC] border border-[#DFD0CA] rounded-md hover:border-[#2E1426] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F4E79] whitespace-nowrap transition-colors"
            >
              {lang === 'en' ? 'Home' : '홈으로'}
            </button>
          </div>
        </div>

        {/* Navigation / Quick Pick Action Strip */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            {step > 0 && (
              <button
                type="button"
                onClick={() => setStep((s) => Math.max(0, s - 1))}
                className={SECONDARY_BTN_CLASS}
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span>{lang === 'en' ? 'Back' : '이전'}</span>
              </button>
            )}
            <span className="text-[11px] font-mono-num font-bold text-[#66485B]">
              {lang === 'en' ? `Step ${Math.min(step + 1, 3)} / 3` : `단계 ${Math.min(step + 1, 3)} / 3`}
            </span>
          </div>

          <button
            type="button"
            onClick={() => openReceiptVerdict('quick_pick')}
            className={`${PRIMARY_COMPACT_BTN_CLASS} px-3.5 whitespace-nowrap`}
          >
            {lang === 'en' ? 'Just Pick One' : '바로 영수증 보기'}
          </button>
        </div>
      </div>

      {/* Ephemeral "Today" Preferences Strip (Never edits saved profile) */}
      <section
        aria-label={lang === 'en' ? "Today's preferences" : '오늘의 비교 기준'}
        className="bg-[#FFFDF9] rounded-lg border border-[#DFD0CA] overflow-hidden"
      >
        <button
          type="button"
          onClick={() => setTodayOpen((o) => !o)}
          aria-expanded={todayOpen}
          className="w-full min-h-[48px] px-3.5 py-2.5 flex items-center justify-between gap-2 text-left hover:bg-[#FAF6F0] active:bg-[#F5ECE9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#1F4E79] transition-colors"
        >
          <div className="min-w-0 flex-1 space-y-0.5">
            <div className="flex items-center gap-1.5 flex-wrap">
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#1F4E79] shrink-0" />
              <span className="text-xs font-extrabold text-[#2E1426]">
                {lang === 'en' ? "Today's priorities & limits" : '오늘의 우선순위 · 예산 기준'}
              </span>
              {effPrefs.hasTodayOverrides && (
                <span className="px-1.5 py-0.5 rounded-sm bg-[#EEF3F8] border border-[#1F4E79] text-[10px] font-extrabold text-[#1F4E79]">
                  {lang === 'en' ? 'Today only' : '오늘만 적용'}
                </span>
              )}
            </div>
            <div className="text-[11px] text-[#66485B] break-words">
              {displayBudgetLabel(effPrefs, lang)}
              {effPrefs.priorities.length > 0 &&
                ` · ${effPrefs.priorities
                  .map((p) => {
                    const opt = DECISION_PRIORITY_OPTIONS.find((o) => o.value === p);
                    return opt ? (lang === 'en' ? opt.en : opt.ko) : p;
                  })
                  .join(' + ')}`}
              {effPrefs.avoidedIngredients.length > 0 &&
                ` · ${
                  effPrefs.ingredientAvoidMode === 'must_avoid'
                    ? lang === 'en'
                      ? 'Must avoid'
                      : '절대 제외'
                    : lang === 'en'
                    ? 'Avoid'
                    : '피하기'
                }: ${effPrefs.avoidedIngredients
                  .slice(0, 2)
                  .map((x) => localizeTerm(x, lang))
                  .join(', ')}`}
            </div>
          </div>
          {todayOpen ? (
            <ChevronUp className="w-4 h-4 text-[#66485B] shrink-0" />
          ) : (
            <ChevronDown className="w-4 h-4 text-[#66485B] shrink-0" />
          )}
        </button>

        {todayOpen && (
          <div className="p-3.5 pt-3 border-t border-dashed border-[#C9B4BC] bg-[#FAF6F0] space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <p className="text-[11px] text-[#66485B]">
                {lang === 'en'
                  ? 'Applies to this comparison only. Saved Profile stays unchanged.'
                  : '이번 비교에만 임시 적용되며 저장된 프로필은 바뀌지 않아요.'}
              </p>
              {effPrefs.hasTodayOverrides && (
                <button
                  type="button"
                  onClick={resetTodayPreferences}
                  className={SECONDARY_BTN_CLASS}
                >
                  {lang === 'en' ? 'Reset to Saved' : '프로필 기준 복원'}
                </button>
              )}
            </div>

            {/* Today Priority */}
            <div className="space-y-1.5">
              <div className="text-[11px] font-bold text-[#2E1426]">
                {lang === 'en' ? 'What matters most today?' : '오늘 가장 중요한 기준'}
              </div>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setTodayPrefs((p) => ({ ...p, priority: null }))}
                  className={chipClass(!todayPrefs.priority)}
                >
                  {lang === 'en' ? 'Use Saved' : '프로필 그대로'}
                </button>
                {DECISION_PRIORITY_OPTIONS.map((opt) => {
                  const active = todayPrefs.priority === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() =>
                        setTodayPrefs((p) => ({
                          ...p,
                          priority: p.priority === opt.value ? null : opt.value,
                        }))
                      }
                      className={chipClass(active)}
                    >
                      {lang === 'en' ? opt.en : opt.ko}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Today Budget Override */}
            <div className="space-y-1.5">
              <div className="text-[11px] font-bold text-[#2E1426]">
                {lang === 'en' ? "Today's budget cap" : '오늘의 예산 상한'}
              </div>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setTodayCustomCapInput('');
                    setTodayPrefs((p) => ({
                      ...p,
                      budgetRange: null,
                      budgetCap: null,
                    }));
                  }}
                  className={chipClass(
                    !todayPrefs.budgetRange && todayPrefs.budgetCap == null
                  )}
                >
                  {lang === 'en' ? 'Use Saved' : '프로필 그대로'}
                </button>
                {[
                  { cap: 15000, ko: '15,000원', en: '₩15,000' },
                  { cap: 20000, ko: '20,000원', en: '₩20,000' },
                  { cap: 30000, ko: '30,000원', en: '₩30,000' },
                ].map((preset) => {
                  const active = todayPrefs.budgetCap === preset.cap;
                  return (
                    <button
                      key={preset.cap}
                      type="button"
                      onClick={() => {
                        setTodayCustomCapInput(String(preset.cap));
                        setTodayPrefs((p) => ({
                          ...p,
                          budgetCap: preset.cap,
                          budgetRange: null,
                        }));
                      }}
                      className={chipClass(active, 'font-mono-num')}
                    >
                      {lang === 'en' ? preset.en : preset.ko}
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => {
                    setTodayCustomCapInput('');
                    setTodayPrefs((p) => ({
                      ...p,
                      budgetCap: null,
                      budgetRange: 'no_fixed' as BudgetRange,
                    }));
                  }}
                  className={chipClass(todayPrefs.budgetRange === 'no_fixed')}
                >
                  {BUDGET_RANGE_OPTIONS.find((b) => b.value === 'no_fixed')?.[
                    lang === 'en' ? 'en' : 'ko'
                  ]}
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <input
                  id="today-custom-cap"
                  type="number"
                  min={0}
                  step={1000}
                  value={todayCustomCapInput}
                  onChange={(e) => {
                    const val = e.target.value;
                    setTodayCustomCapInput(val);
                    const num = Number(val);
                    setTodayPrefs((p) => ({
                      ...p,
                      budgetRange: null,
                      budgetCap:
                        val.trim() && Number.isFinite(num) && num > 0 ? num : null,
                    }));
                  }}
                  placeholder={lang === 'en' ? 'Custom cap (KRW)' : '직접 입력 (원)'}
                  className="w-36 min-h-[44px] px-2.5 py-1.5 rounded-md border border-[#DFD0CA] bg-[#FFFDF9] text-xs font-mono-num text-[#2E1426] focus:outline-none focus:border-[#2E1426]"
                />

                <div className="flex flex-wrap gap-1.5">
                  {BUDGET_STRICTNESS_OPTIONS.map((opt) => {
                    const active =
                      (todayPrefs.budgetStrictness ||
                        userProfile.shoppingPreferences?.budgetStrictness ||
                        'flexible') === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() =>
                          setTodayPrefs((p) => ({
                            ...p,
                            budgetStrictness: opt.value as BudgetStrictness,
                          }))
                        }
                        className={chipClass(active)}
                      >
                        {lang === 'en' ? opt.en : opt.ko}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Extra avoid ingredient today + Today strictness */}
            <div className="space-y-2">
              <div className="space-y-1">
                <label
                  htmlFor="today-extra-avoid"
                  className="block text-[11px] font-bold text-[#2E1426]"
                >
                  {lang === 'en'
                    ? 'Extra ingredient to skip today (optional)'
                    : '오늘 추가로 피하고 싶은 성분 (선택)'}
                </label>
                <input
                  id="today-extra-avoid"
                  type="text"
                  value={todayAvoidInput}
                  onChange={(e) => {
                    const val = e.target.value;
                    setTodayAvoidInput(val);
                    setTodayPrefs((p) => ({
                      ...p,
                      extraAvoidIngredient: val.trim() || null,
                    }));
                  }}
                  placeholder={
                    lang === 'en' ? 'e.g., Essential Oils, Fragrance' : '예: 에센셜 오일, 향료'
                  }
                  className={INPUT_CLASS}
                />
              </div>

              <div className="space-y-1.5">
                <div className="text-[11px] font-bold text-[#2E1426]">
                  {lang === 'en'
                    ? 'Ingredient strictness today'
                    : '오늘 성분 제외 강도'}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      setTodayPrefs((p) => ({ ...p, ingredientAvoidMode: null }))
                    }
                    className={chipClass(!todayPrefs.ingredientAvoidMode)}
                  >
                    {lang === 'en'
                      ? `Saved (${
                          savedIngredientMode === 'must_avoid'
                            ? 'Must avoid'
                            : savedIngredientMode === 'prefer_to_avoid'
                            ? 'Prefer'
                            : 'None'
                        })`
                      : '프로필 그대로'}
                  </button>
                  {INGREDIENT_AVOID_MODE_OPTIONS.filter(
                    (o) => o.value !== 'none_not_sure'
                  ).map((opt) => {
                    const active = todayPrefs.ingredientAvoidMode === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() =>
                          setTodayPrefs((p) => ({
                            ...p,
                            ingredientAvoidMode:
                              p.ingredientAvoidMode === opt.value
                                ? null
                                : (opt.value as IngredientAvoidMode),
                          }))
                        }
                        className={chipClass(active)}
                      >
                        {lang === 'en' ? opt.en : opt.ko}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* STEP 0: Select Shelf Products (+ Optional Add Custom Shelf Item) */}
      {step === 0 && (
        <div className={CARD_CLASS}>
          <div className="space-y-1">
            <div className="text-xs font-mono-num font-bold uppercase tracking-wider text-[#66485B]">
              {lang === 'en' ? 'STEP 1 · PICK 2–3 ITEMS' : '1단계 · 비교할 2~3개 고르기'}
            </div>
            <h3 className="text-sm font-extrabold text-[#2E1426]">
              {lang === 'en'
                ? 'Select items on the shelf to compare side by side.'
                : '매대에서 고민 중인 제품 2~3개를 선택해 주세요.'}
            </h3>
          </div>

          <div className="space-y-2">
            {shelfProducts.map((p) => {
              const isSelected = selectedIds.includes(p.id);
              const hasPrice = typeof p.price === 'number' && p.price > 0;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => toggleCandidateSelection(p.id)}
                  className={`w-full min-h-[68px] p-3 rounded-md border text-left transition-colors flex items-start gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F4E79] ${
                    isSelected
                      ? 'bg-[#EEF3F8]/75 hover:bg-[#E2EBF4] active:bg-[#D5E2F0] border-[#1F4E79] ring-1 ring-[#1F4E79]'
                      : 'bg-[#FAF6F0] hover:bg-[#F5ECE9] active:bg-[#EBE0DC] border-[#DFD0CA] hover:border-[#2E1426]'
                  }`}
                >
                  <ProductThumbnail candidate={p} isSelectedOrWinner={isSelected} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-[#66485B] break-words">
                        [{p.id}] {displayBrand(p)}
                      </span>
                      <span
                        className={`w-5 h-5 rounded-sm flex items-center justify-center border shrink-0 ${
                          isSelected
                            ? 'bg-[#1F4E79] border-[#1F4E79] text-[#FFFDF9]'
                            : 'bg-[#FFFDF9] border-[#DFD0CA] text-transparent'
                        }`}
                      >
                        <Check className="w-3.5 h-3.5" />
                      </span>
                    </div>
                    <div className="text-sm font-extrabold text-[#2E1426] mt-0.5 break-words leading-snug">
                      {displayName(p)}
                    </div>
                    {(p.entrySource === 'photo_scan' || displayVariant(p)) && (
                      <div className="flex flex-wrap items-center gap-1.5 mt-1">
                        {p.entrySource === 'photo_scan' && (
                          <ScannedSourceBadge lang={lang} compact />
                        )}
                        {displayVariant(p) && (
                          <span className="text-[11px] font-bold text-[#1F4E79]">
                            {displayVariant(p)}
                          </span>
                        )}
                      </div>
                    )}
                    <div className="text-xs font-mono-num font-bold text-[#2E1426] mt-1">
                      {hasPrice
                        ? lang === 'en'
                          ? `₩${p.price!.toLocaleString()}`
                          : `${p.price!.toLocaleString()}원`
                        : lang === 'en'
                        ? 'Price not listed'
                        : '가격 미기재'}
                      {displaySpec(p) ? ` · ${displaySpec(p)}` : ''}
                    </div>
                    <div className="text-[11px] text-[#66485B] mt-0.5 break-words">
                      {p.keyIngredients?.length || p.keyIngredientsEn?.length
                        ? (lang === 'en' && p.keyIngredientsEn?.length
                            ? p.keyIngredientsEn
                            : p.keyIngredients || []
                          ).join(', ')
                        : lang === 'en'
                        ? 'Ingredient list missing'
                        : '전성분 정보 없음'}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Scan product photo OR Add custom shelf product manually */}
          <div className="pt-3 border-t border-dashed border-[#C9B4BC] space-y-2.5">
            <input
              ref={shelfScanInputRef}
              type="file"
              accept="image/*"
              onChange={handleShelfScanPick}
              className="hidden"
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                type="button"
                disabled={shelfPhotoScan.scanning}
                onClick={() => shelfScanInputRef.current?.click()}
                className={`w-full ${SECONDARY_BTN_CLASS}`}
              >
                <Camera className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {shelfPhotoScan.scanning
                    ? lang === 'en'
                      ? 'Scanning photo...'
                      : '사진 스캔 중...'
                    : lang === 'en'
                    ? 'Scan product photo'
                    : '사진으로 제품 스캔'}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setAddItemOpen((o) => !o)}
                className={`w-full ${SECONDARY_BTN_CLASS}`}
              >
                <Plus className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {addItemOpen
                    ? lang === 'en'
                      ? 'Close manual form'
                      : '직접 추가 닫기'
                    : lang === 'en'
                    ? 'Add manually'
                    : '제품 직접 입력'}
                </span>
              </button>
            </div>

            <ProductPhotoScanner
              lang={lang}
              mode="pick"
              image={shelfPhotoScan.image}
              scanning={shelfPhotoScan.scanning}
              scanResult={shelfPhotoScan.scanResult}
              scanError={shelfPhotoScan.scanError}
              onRetakePhoto={() => shelfScanInputRef.current?.click()}
              onEnterManually={() => {
                shelfPhotoScan.resetScan();
                setAddItemOpen(true);
                setTimeout(() => customShelfNameRef.current?.focus(), 80);
              }}
              onConfirmMatch={handleConfirmShelfScan}
            />

            {addItemOpen && (
              <form
                onSubmit={handleAddCustomCandidate}
                className={`${INSET_BOX_CLASS} space-y-2.5`}
              >
                <div className="text-[11px] text-[#66485B]">
                  {lang === 'en'
                    ? 'Leave price or ingredients blank if missing from the shelf tag.'
                    : '매대에 가격이나 전성분 표시가 없다면 빈칸으로 두세요.'}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={newBrand}
                    onChange={(e) => setNewBrand(e.target.value)}
                    placeholder={lang === 'en' ? 'Brand (optional)' : '브랜드 (선택)'}
                    className={INPUT_CLASS}
                  />
                  <input
                    ref={customShelfNameRef}
                    id="custom-shelf-name"
                    type="text"
                    required
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder={lang === 'en' ? 'Product name *' : '제품명 *'}
                    className={INPUT_CLASS}
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    id="custom-shelf-price"
                    type="number"
                    min={0}
                    value={newPrice}
                    onChange={(e) => setNewPrice(e.target.value)}
                    placeholder={
                      lang === 'en'
                        ? 'Price in KRW (blank if missing)'
                        : '가격 원 (없으면 빈칸)'
                    }
                    className={`${INPUT_CLASS} font-mono-num`}
                  />
                  <input
                    id="custom-shelf-contrast"
                    type="text"
                    value={newContrast}
                    onChange={(e) => setNewContrast(e.target.value)}
                    placeholder={
                      lang === 'en' ? 'Finish / skin claim' : '제형 / 특징 (선택)'
                    }
                    className={INPUT_CLASS}
                  />
                </div>
                <input
                  id="custom-shelf-ingredients"
                  type="text"
                  value={newIngredients}
                  onChange={(e) => setNewIngredients(e.target.value)}
                  placeholder={
                    lang === 'en'
                      ? 'Key ingredients, comma-separated (blank if missing)'
                      : '주요 성분 쉼표로 구분 (없으면 빈칸)'
                  }
                  className={INPUT_CLASS}
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="number"
                    step="0.1"
                    min={1}
                    max={5}
                    value={newReviewRating}
                    onChange={(e) => setNewReviewRating(e.target.value)}
                    placeholder={lang === 'en' ? 'Rating e.g. 4.8' : '평점 예: 4.8'}
                    className={`${INPUT_CLASS} font-mono-num`}
                  />
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={newSimilarRate}
                    onChange={(e) => setNewSimilarRate(e.target.value)}
                    placeholder={
                      lang === 'en' ? 'Similar skin % e.g. 92' : '유사피부 긍정 %'
                    }
                    className={`${INPUT_CLASS} font-mono-num`}
                  />
                </div>
                <button
                  type="submit"
                  className="w-full min-h-[44px] rounded-md bg-[#2E1426] hover:bg-[#431F38] text-[#FFFDF9] text-xs font-bold transition-colors"
                >
                  {lang === 'en' ? 'Add & Select Item' : '추가하고 비교에 포함'}
                </button>
              </form>
            )}
          </div>

          <button
            type="button"
            disabled={selectedCandidates.length < 2}
            onClick={() => setStep(1)}
            className={PRIMARY_CTA_CLASS}
          >
            {selectedCandidates.length < 2
              ? lang === 'en'
                ? `Select 2–3 products above (${selectedCandidates.length}/2 min)`
                : `비교할 제품을 2~3개 선택하세요 (${selectedCandidates.length}/2 최소)`
              : lang === 'en'
              ? `Compare ${selectedCandidates.length} Selected Products`
              : `선택한 ${selectedCandidates.length}개 제품 비교하기`}
          </button>
        </div>
      )}

      {/* STEP 1 & 2+: Compact Aligned A/B Comparison Matrix */}
      {step >= 1 && (
        <section
          aria-label={lang === 'en' ? 'Side-by-side comparison' : '제품 비교표'}
          className="bg-[#FFFDF9] rounded-lg border border-[#DFD0CA] overflow-hidden"
        >
          <div className="px-3.5 py-2.5 bg-[#F5ECE9] border-b border-[#DFD0CA] flex items-center justify-between gap-2">
            <span className="text-xs font-extrabold text-[#2E1426]">
              {lang === 'en'
                ? 'Side-by-Side Comparison'
                : '나란히 스펙 · 제약 비교표'}
            </span>
            {step === 1 && (
              <button
                type="button"
                onClick={() => setStep(0)}
                className="min-h-[44px] px-2 text-xs font-bold text-[#1F4E79] hover:text-[#183D5F] active:text-[#122E48] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F4E79] underline underline-offset-2"
              >
                {lang === 'en' ? 'Change items' : '제품 다시 고르기'}
              </button>
            )}
          </div>

          {/* Row 1: Products (Image / Placeholder + Wrapping Long Names + Status Badge) */}
          <div className="p-3 border-b border-dashed border-[#C9B4BC]">
            <div className={`grid ${colGridClass} gap-2 items-stretch`}>
              {recommendation.evaluatedCandidates.map((ev) => {
                const c = ev.candidate;
                const isWinner = hasConfirmedPick && verifiedWinner?.id === c.id;
                return (
                  <div
                    key={c.id}
                    className={`min-w-0 p-2 rounded-md border flex flex-col justify-between gap-2 ${
                      isWinner
                        ? 'bg-[#EEF3F8]/60 border-[#1F4E79]'
                        : 'bg-[#FAF6F0] border-[#DFD0CA]'
                    }`}
                  >
                    <div className="flex items-start gap-2 min-w-0">
                      <ProductThumbnail
                        candidate={c}
                        isSelectedOrWinner={isWinner}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="text-[10px] font-mono-num font-bold text-[#66485B] [overflow-wrap:anywhere]">
                          [{c.id}] {displayBrand(c)}
                        </div>
                        <div className="text-xs font-extrabold text-[#2E1426] leading-snug [overflow-wrap:anywhere] mt-0.5">
                          {displayName(c)}
                        </div>
                        {displayVariant(c) && (
                          <div className="text-[10px] font-bold text-[#1F4E79] [overflow-wrap:anywhere] mt-0.5">
                            {displayVariant(c)}
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-1">
                      {c.entrySource === 'photo_scan' && (
                        <ScannedSourceBadge lang={lang} compact />
                      )}
                      <span
                        className={`inline-block self-start px-1.5 py-0.5 rounded-sm border text-[10px] font-extrabold [overflow-wrap:anywhere] ${statusBadgeClass(
                          ev
                        )}`}
                      >
                        {statusBadgeText(ev)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Aligned Rows: Price, Reviews, Ingredients, Skin Fit */}
          {[
            {
              key: 'price',
              label: lang === 'en' ? 'Price' : '가격',
              getCell: (ev: EvaluatedCandidate) => ({
                text: ev.rowSummary.priceLine,
                badge: ev.rowSummary.priceBadge,
                tone:
                  ev.budgetStatus === 'over_cap' &&
                  effPrefs.budgetStrictness === 'hard_limit'
                    ? 'danger'
                    : ev.budgetStatus === 'missing_price' &&
                      effPrefs.budgetCap != null &&
                      effPrefs.budgetStrictness === 'hard_limit'
                    ? 'warn'
                    : 'neutral',
              }),
            },
            {
              key: 'reviews',
              label: lang === 'en' ? 'Reviews' : '리뷰',
              getCell: (ev: EvaluatedCandidate) => ({
                text: ev.rowSummary.reviewsLine,
                badge: ev.rowSummary.reviewsBadge,
                tone: ev.reviewStatus === 'available' ? 'good' : 'neutral',
              }),
            },
            {
              key: 'ingredients',
              label: lang === 'en' ? 'Ingredients' : '성분',
              getCell: (ev: EvaluatedCandidate) => ({
                text: ev.rowSummary.ingredientsLine,
                badge: ev.rowSummary.ingredientsBadge,
                tone:
                  ev.ingredientStatus === 'must_avoid_hit'
                    ? 'danger'
                    : ev.ingredientStatus === 'missing_list' &&
                      effPrefs.ingredientAvoidMode === 'must_avoid' &&
                      effPrefs.avoidedIngredients.length > 0
                    ? 'warn'
                    : ev.matchedPreferredIngredients.length > 0
                    ? 'good'
                    : 'neutral',
              }),
            },
            {
              key: 'fit',
              label: lang === 'en' ? 'Skin fit' : '피부 궁합',
              getCell: (ev: EvaluatedCandidate) => ({
                text: ev.rowSummary.skinFitLine,
                badge: ev.rowSummary.skinFitBadge,
                tone:
                  ev.ingredientStatus === 'missing_list' &&
                  effPrefs.ingredientAvoidMode === 'must_avoid'
                    ? 'warn'
                    : ev.matchedGoals.length > 0
                    ? 'good'
                    : 'neutral',
              }),
            },
          ].map((row, idx, arr) => (
            <div
              key={row.key}
              className={`p-3 space-y-1.5 ${
                idx < arr.length - 1 ? 'border-b border-dashed border-[#DFD0CA]' : ''
              }`}
            >
              <div className="text-[11px] font-mono-num font-bold uppercase tracking-wider text-[#66485B]">
                {row.label}
              </div>
              <div className={`grid ${colGridClass} gap-2`}>
                {recommendation.evaluatedCandidates.map((ev) => {
                  const cell = row.getCell(ev);
                  const badgeColor =
                    cell.tone === 'danger'
                      ? 'bg-[#FDECEF] text-[#9E1B3B] border-[#E7B9C4]'
                      : cell.tone === 'warn'
                      ? 'bg-[#FEF3D6] text-[#6E4905] border-[#DFC078]'
                      : cell.tone === 'good'
                      ? 'bg-[#ECF6E6] text-[#1F5428] border-[#BCD6AF]'
                      : 'bg-[#F5ECE9] text-[#66485B] border-[#DFD0CA]';
                  return (
                    <div
                      key={`${row.key}-${ev.candidate.id}`}
                      className="min-w-0 p-2 rounded-sm bg-[#FAF6F0] border border-[#EAE0DD] flex flex-col justify-between gap-1.5"
                    >
                      <div className="text-xs text-[#2E1426] leading-snug [overflow-wrap:anywhere]">
                        {cell.text}
                      </div>
                      {cell.badge && (
                        <span
                          className={`inline-block self-start px-1.5 py-0.5 rounded-sm border text-[10px] font-bold [overflow-wrap:anywhere] ${badgeColor}`}
                        >
                          {cell.badge}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </section>
      )}

      {/* STEP 1 Optional Quick Inputs + Primary Receipt CTA */}
      {step === 1 && (
        <div className="space-y-3">
          {/* Optional Quick Context Card */}
          <div className={CARD_CLASS}>
            {/* Gut Pick */}
            <div className="space-y-1.5">
              <div className="text-xs font-bold text-[#2E1426]">
                {lang === 'en'
                  ? 'Quick gut pick (optional)'
                  : '직감 픽이 있다면 골라보세요 (선택)'}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {effectiveCandidates.map((p) => {
                  const active = gutPickId === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setGutPickId(active ? null : p.id)}
                      className={chipClass(active, 'text-left break-words')}
                    >
                      [{p.id}] {displayBrand(p)}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Biggest Concern Today */}
            <div className="space-y-1.5">
              <div className="text-xs font-bold text-[#2E1426]">
                {lang === 'en' ? 'Biggest worry today (optional)' : '오늘 걱정되는 점 (선택)'}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {Q2_OPTIONS[lang].map((opt) => {
                  const active = q2.includes(opt);
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => toggleQ2(opt)}
                      className={chipClass(active)}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Store Tester Swatch */}
            <div className="space-y-1.5">
              <div className="text-xs font-bold text-[#2E1426]">
                {lang === 'en' ? 'Store tester feel (optional)' : '매장 테스터 느낌 (선택)'}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {testerOptions.map((tag) => {
                  const active = testerTags.includes(tag);
                  return (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => toggleTester(tag)}
                      className={chipClass(active)}
                    >
                      {tag}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Optional AI Pouch Cross-Check */}
            <div className="pt-3 border-t border-dashed border-[#C9B4BC] space-y-2">
              <button
                type="button"
                disabled={pouchCheckLoading}
                onClick={() => void runPouchCheck()}
                className={`w-full ${SECONDARY_BTN_CLASS}`}
              >
                {pouchCheckLoading ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>
                      {lang === 'en'
                        ? 'Checking against your pouch...'
                        : '파우치 기록 대조 중...'}
                    </span>
                  </>
                ) : (
                  <span>
                    {lang === 'en'
                      ? 'Run AI Pouch Cross-Check'
                      : '내 파우치 기록 AI 대조해보기'}
                  </span>
                )}
              </button>

              {pouchCheckError && (
                <div className="p-2.5 rounded-md bg-[#FDECEF] border border-[#E7B9C4] text-xs text-[#9E1B3B] flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2 min-w-0">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span className="break-words">{pouchCheckError}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => void runPouchCheck()}
                    className="min-h-[44px] px-2.5 rounded-md border border-[#E7B9C4] bg-[#FFFDF9] text-xs font-bold text-[#9E1B3B] whitespace-nowrap"
                  >
                    {lang === 'en' ? 'Retry' : '다시 시도'}
                  </button>
                </div>
              )}

              {pouchCheck && (
                <div className={`${INSET_BOX_CLASS} space-y-1.5 text-xs text-[#2E1426]`}>
                  <p className="font-semibold leading-relaxed">
                    {pouchCheck.unnieComment}
                  </p>
                  {pouchCheck.productChecks.map((pc) => (
                    <div key={pc.id} className="text-[11px] text-[#66485B]">
                      <span
                        className={`font-bold ${
                          pc.hazard ? 'text-[#9E1B3B]' : 'text-[#1F5428]'
                        }`}
                      >
                        [{pc.id}]{' '}
                        {pc.hazard
                          ? lang === 'en'
                            ? 'Caution: '
                            : '주의: '
                          : lang === 'en'
                          ? 'Clear: '
                          : '무난: '}
                      </span>
                      {pc.note}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => openReceiptVerdict('final_verdict')}
            className={PRIMARY_CTA_CLASS}
          >
            <Receipt className="w-4 h-4 shrink-0" />
            <span>
              {lang === 'en' ? 'See SisPick Receipt' : 'SisPick 추천 영수증 보기'}
            </span>
          </button>
        </div>
      )}

      {/* STEP 2+: THE SISPICK RECEIPT */}
      {step >= 2 && (
        <section
          aria-label={lang === 'en' ? 'SisPick Receipt' : 'SisPick 추천 영수증'}
          className="receipt-surface rounded-lg p-4 space-y-3.5 text-[#2E1426]"
        >
          {/* Receipt Header */}
          <div className="flex items-start justify-between gap-2 pb-3 border-b border-dashed border-[#C9B4BC] flex-wrap">
            <div>
              <div className="font-mono-num text-[11px] font-bold uppercase tracking-widest text-[#66485B]">
                SISPICK RECEIPT · {localizeTerm(category, lang)}
              </div>
              <div className="text-[11px] font-mono-num text-[#66485B] mt-0.5">
                {displayBudgetLabel(effPrefs, lang)} · {seconds}s
              </div>
            </div>
            <span
              className={`px-2 py-1 rounded-sm border text-[11px] font-mono-num font-extrabold uppercase shrink-0 ${
                hasConfirmedPick
                  ? 'bg-[#D4F25E] border-[#2E1426] text-[#2E1426]'
                  : recommendation.verdictStatus === 'needs_verification'
                  ? 'bg-[#FEF3D6] border-[#DFC078] text-[#6E4905]'
                  : 'bg-[#FDECEF] border-[#E7B9C4] text-[#9E1B3B]'
              }`}
            >
              {hasConfirmedPick
                ? lang === 'en'
                  ? 'SISPICK'
                  : 'SISPICK 추천'
                : recommendation.verdictStatus === 'needs_verification'
                ? lang === 'en'
                  ? 'NO CONFIRMED PICK · UNVERIFIED'
                  : '확정 추천 없음 · 확인 필요'
                : lang === 'en'
                ? 'NO CONFIRMED PICK'
                : '확정 추천 없음'}
            </span>
          </div>

          {/* Clear Winner OR Honest "No confirmed pick" Verdict */}
          {hasConfirmedPick && verifiedWinner ? (
            <div className="flex items-start gap-3">
              <ProductThumbnail candidate={verifiedWinner} isSelectedOrWinner />
              <div className="min-w-0 flex-1">
                <div className="text-xs font-mono-num font-bold text-[#66485B]">
                  [{verifiedWinner.id}] {displayBrand(verifiedWinner)}
                </div>
                <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                  <h3 className="text-base font-extrabold text-[#2E1426] leading-snug break-words">
                    {displayName(verifiedWinner)}
                  </h3>
                  {verifiedWinner.entrySource === 'photo_scan' && (
                    <ScannedSourceBadge lang={lang} compact />
                  )}
                </div>
                {displayVariant(verifiedWinner) && (
                  <div className="text-xs font-bold text-[#1F4E79] mt-0.5">
                    {displayVariant(verifiedWinner)}
                  </div>
                )}
                <div className="text-xs font-mono-num font-bold text-[#2E1426] mt-1">
                  {typeof verifiedWinner.price === 'number'
                    ? lang === 'en'
                      ? `₩${verifiedWinner.price.toLocaleString()}`
                      : `${verifiedWinner.price.toLocaleString()}원`
                    : lang === 'en'
                    ? 'Price not listed'
                    : '가격 미기재'}
                  {displaySpec(verifiedWinner) ? ` · ${displaySpec(verifiedWinner)}` : ''}
                </div>
              </div>
            </div>
          ) : (
            <div className="p-3 rounded-md bg-[#FAF6F0] border border-[#DFD0CA] space-y-1">
              <h3 className="text-sm font-extrabold text-[#2E1426]">
                {recommendation.verdictStatus === 'clear_winner'
                  ? lang === 'en'
                    ? 'No confirmed pick'
                    : '확정 추천 없음'
                  : recommendation.headline}
              </h3>
              <p className="text-xs text-[#66485B] leading-relaxed">
                {lang === 'en'
                  ? 'No product was forced as a safe pick because constraints or missing label data block a verified winner.'
                  : '필수 기준을 넘겼거나 라벨 정보가 빠진 상태라 억지로 추천하지 않고 보류했어요.'}
              </p>
            </div>
          )}

          {/* Why it fits you (up to 2 crisp items) */}
          {recommendation.whyItFits.length > 0 && (
            <div className="pt-3 receipt-divider space-y-1.5">
              <div className="text-[11px] font-mono-num font-bold uppercase tracking-wider text-[#66485B]">
                {hasConfirmedPick
                  ? lang === 'en'
                    ? 'Why it fits you'
                    : '내 기준에 맞는 이유'
                  : lang === 'en'
                  ? 'Constraint & label check'
                  : '조건 및 라벨 확인 결과'}
              </div>
              <ul className="space-y-1">
                {recommendation.whyItFits.slice(0, 2).map((reason, idx) => (
                  <li
                    key={idx}
                    className="text-xs text-[#2E1426] leading-relaxed flex items-start gap-2"
                  >
                    <span className="font-mono-num font-bold text-[#1F4E79] shrink-0">
                      {idx + 1}.
                    </span>
                    <span className="break-words">{reason}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* What you're giving up (1 visible trade-off) */}
          <div className="pt-3 receipt-divider space-y-1">
            <div className="text-[11px] font-mono-num font-bold uppercase tracking-wider text-[#66485B]">
              {lang === 'en' ? "What you're giving up" : '감수해야 할 트레이드오프'}
            </div>
            <p className="text-xs text-[#2E1426] leading-relaxed break-words">
              {recommendation.tradeOff}
            </p>
          </div>

          {/* What to check (when constraints fail or details are missing) */}
          {recommendation.whatToCheck.length > 0 && (
            <div className="pt-3 receipt-divider space-y-1">
              <div className="text-[11px] font-mono-num font-bold uppercase tracking-wider text-[#6E4905]">
                {lang === 'en' ? 'What to check in store' : '매장에서 직접 확인할 점'}
              </div>
              <ul className="space-y-1">
                {recommendation.whatToCheck.map((item, idx) => (
                  <li
                    key={idx}
                    className="text-xs text-[#2E1426] leading-relaxed break-words"
                  >
                    • {item}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Eonni 1-short-line note (strictly tone only, with loading & Retry AI note) */}
          <div className="pt-3 receipt-divider space-y-2">
            <div className="flex items-start gap-2">
              <span className="px-1.5 py-0.5 rounded-sm bg-[#2E1426] text-[10px] font-extrabold text-[#FFFDF9] shrink-0 mt-0.5">
                {lang === 'en' ? unnie.nameEn : unnie.name}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-xs text-[#66485B] leading-snug break-words">
                  {eonniVoiceLine}
                </p>
                {aiEnrichLoading && (
                  <div className="mt-1 inline-flex items-center gap-1 text-[11px] text-[#66485B]">
                    <Loader2 className="w-3 h-3 animate-spin" />
                    <span>
                      {lang === 'en'
                        ? 'Refreshing personalized tone...'
                        : '언니 코멘트 다듬는 중...'}
                    </span>
                  </div>
                )}
                {!aiEnrichLoading && aiEnrichError && (
                  <div className="mt-1.5 flex items-center justify-between gap-2 flex-wrap">
                    <span className="text-[11px] text-[#66485B]">{aiEnrichError}</span>
                    <button
                      type="button"
                      onClick={() => void runAiEnrichment(lastReceiptMode)}
                      className={SECONDARY_BTN_CLASS}
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>
                        {lang === 'en' ? 'Retry AI note' : '언니 코멘트 다시 불러오기'}
                      </span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Receipt Action Buttons (Step 2) */}
          {step === 2 && (
            <div className="pt-3 receipt-divider space-y-2">
              <div className="text-xs font-bold text-[#66485B]">
                {lang === 'en' ? 'Final Decision' : '최종 선택'}
              </div>
              {hasConfirmedPick && verifiedWinner ? (
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => handleSaveOutcome('buy_this')}
                    className={PRIMARY_COMPACT_BTN_CLASS}
                  >
                    {lang === 'en'
                      ? 'Buy This (Save to Pouch)'
                      : '이걸로 살게 (파우치 저장)'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSaveOutcome('buy_both')}
                    className={SECONDARY_BTN_CLASS}
                  >
                    {lang === 'en' ? 'Buy Both' : '둘 다 살래'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSaveOutcome('buy_neither')}
                    className={SECONDARY_BTN_CLASS}
                  >
                    {lang === 'en' ? 'Skip Today' : '오늘은 안 살래'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSaveOutcome('buy_later')}
                    className={SECONDARY_BTN_CLASS}
                  >
                    {lang === 'en' ? 'Buy Later' : '다음에 살래'}
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setTodayOpen(true);
                      setStep(1);
                    }}
                    className={PRIMARY_COMPACT_BTN_CLASS}
                  >
                    {lang === 'en' ? "Adjust Today's Limits" : '오늘 기준 조정하기'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSaveOutcome('buy_neither')}
                    className={SECONDARY_BTN_CLASS}
                  >
                    {lang === 'en' ? 'Hold Off Today' : '오늘은 보류할래'}
                  </button>
                </div>
              )}
            </div>
          )}
        </section>
      )}

      {/* STEP 3: Post-Receipt Wrap-Up, Pouch Review & Follow-up Chat */}
      {step >= 3 && (
        <div className={CARD_CLASS}>
          {savedToPouch && verifiedWinner && savedPouchItem ? (
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs text-[#1F5428] font-bold">
                  {reviewSaved
                    ? lang === 'en'
                      ? `${displayName(verifiedWinner)} review saved to Pouch.`
                      : `${displayName(verifiedWinner)} 후기가 파우치에 저장되었어요.`
                    : lang === 'en'
                    ? `${displayName(verifiedWinner)} saved to your Pouch.`
                    : `${displayName(verifiedWinner)} 제품이 파우치에 등록되었어요.`}
                </p>
                <button
                  type="button"
                  onClick={() => setReviewOpen((o) => !o)}
                  className={SECONDARY_BTN_CLASS}
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>
                    {reviewOpen
                      ? lang === 'en'
                        ? 'Close'
                        : '닫기'
                      : reviewSaved
                      ? lang === 'en'
                        ? 'Edit Review'
                        : '후기 수정'
                      : lang === 'en'
                      ? 'Write Review'
                      : '후기 남기기'}
                  </span>
                </button>
              </div>

              {reviewOpen && (
                <div className={`${INSET_BOX_CLASS} space-y-3`}>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setRevReaction('love');
                        setRevRepurchase('yes');
                      }}
                      className={chipClass(revReaction === 'love')}
                    >
                      {lang === 'en' ? 'Holy Grail' : '인생 찰떡템'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setRevReaction('bad');
                        setRevRepurchase('no');
                      }}
                      className={`min-h-[44px] px-3 py-1.5 rounded-md text-xs font-bold border ${
                        revReaction === 'bad'
                          ? 'bg-[#9E1B3B] text-[#FFFDF9] border-[#9E1B3B]'
                          : 'bg-[#FFFDF9] text-[#66485B] border-[#DFD0CA]'
                      }`}
                    >
                      {lang === 'en' ? 'Not For Me' : '피부 비추템'}
                    </button>
                  </div>

                  <div>
                    <div className="text-xs font-bold text-[#2E1426] mb-1">
                      {lang === 'en' ? 'Star Rating (1–5)' : '별점 (1~5점)'}
                    </div>
                    <div className="flex items-center gap-1.5">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          onClick={() => setRevRating(star)}
                          className={chipClass(
                            revRating >= star,
                            'flex-1 flex items-center justify-center gap-1'
                          )}
                        >
                          <Star
                            className={`w-3.5 h-3.5 ${
                              revRating >= star ? 'fill-[#1F4E79] text-[#1F4E79]' : ''
                            }`}
                          />
                          <span>{star}</span>
                        </button>
                      ))}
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
                          onClick={() => setRevRepurchase(opt.value)}
                          className={chipClass(revRepurchase === opt.value, 'whitespace-nowrap')}
                        >
                          {lang === 'en' ? opt.en : opt.ko}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="text-xs font-bold text-[#2E1426] mb-1">
                      {lang === 'en' ? 'Quick Review Tags' : '빠른 태그'}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {POUCH_QUICK_TAGS.map((tag) => {
                        const active = revQuickTags.includes(tag.id);
                        return (
                          <button
                            key={tag.id}
                            type="button"
                            onClick={() => toggleReviewQuickTag(tag.id)}
                            className={chipClass(active)}
                          >
                            {lang === 'en' ? tag.en : tag.ko}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <textarea
                    rows={2}
                    value={revReason}
                    onChange={(e) => setRevReason(e.target.value)}
                    placeholder={
                      lang === 'en'
                        ? 'Write personal review notes (optional)...'
                        : '사용 후기를 남겨주세요 (선택)...'
                    }
                    className={INPUT_CLASS}
                  />

                  <button
                    type="button"
                    onClick={handleSaveDecisionReview}
                    className={PRIMARY_CTA_CLASS}
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>
                      {lang === 'en' ? 'Save Review to Pouch' : '파우치에 후기 저장'}
                    </span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            <p className="text-xs text-[#66485B]">
              {outcome === 'buy_later'
                ? lang === 'en'
                  ? 'Marked to revisit later once you double-check in store.'
                  : '매장에서 한 번 더 확인하고 다음에 결정하기로 했어요.'
                : lang === 'en'
                ? 'Skipped today—no impulse buy logged.'
                : '오늘은 보류! 불필요한 소비를 잘 걸렀어요.'}
            </p>
          )}

          <div className="pt-3 border-t border-dashed border-[#C9B4BC] space-y-2">
            <div className="text-xs font-bold text-[#2E1426]">
              {lang === 'en'
                ? 'How confident do you feel about this decision?'
                : '이번 결정에 얼마나 확신이 드나요?'}
            </div>
            <div className="flex gap-1.5">
              {[1, 2, 3, 4, 5].map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setRating(s)}
                  className={chipClass(rating >= s, 'flex-1')}
                >
                  {lang === 'en' ? `${s}★` : `${s}점`}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-2">
            <button
              type="button"
              onClick={() => {
                const targetName = verifiedWinner
                  ? displayName(verifiedWinner)
                  : localizeTerm(category, lang);
                onAskInChat(
                  lang === 'en'
                    ? `Based on this comparison for ${targetName}, what should I check or pair it with in my routine?`
                    : `방금 비교한 '${targetName}' 기준으로 매장 확인 포인트나 루틴 조합을 더 알려줘!`,
                  effectiveCandidates
                );
              }}
              className={PRIMARY_CTA_CLASS}
            >
              <MessageSquare className="w-4 h-4" />
              <span>
                {lang === 'en'
                  ? `Ask ${unnie.nameEn} Follow-up`
                  : `${unnie.name}에게 이어서 질문하기`}
              </span>
            </button>
            <button
              type="button"
              onClick={onBackHome}
              className="min-h-[44px] py-2.5 px-4 rounded-md bg-[#2E1426] hover:bg-[#431F38] text-[#FFFDF9] font-bold text-xs flex items-center justify-center gap-1.5 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{lang === 'en' ? 'Back to Home' : '홈으로 돌아가기'}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
