import { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Globe,
  HelpCircle,
  Loader2,
  MessageSquare,
  Package,
  ShoppingBag,
  Sparkles,
  Trash2,
  User,
} from 'lucide-react';
import {
  DEFAULT_NEUTRAL_UNNIE,
  INITIAL_AVATAR_PROFILE,
  localizePouchItem,
  localizeTerm,
  PRESET_PRODUCTS,
  UNNIES,
  type Lang,
  type PouchItem,
  type ProductCandidate,
  type UnnieKey,
  type UserAvatarProfile,
} from './data/sispickData';
import { catalogMatchToProductCandidate } from './data/oliveYoungCatalog';
import { identifyProducts, translatePouchItems } from './services/aiClient';
import { AppleScrollOverlay } from './components/AppleScrollOverlay';
import { DecisionFlow } from './components/DecisionFlow';
import { OnboardingDiagnosis } from './components/OnboardingDiagnosis';
import { PouchView } from './components/PouchView';
import {
  ProductPhotoScanner,
  ScannedSourceBadge,
  useProductPhotoScan,
  type ConfirmedScanResult,
} from './components/ProductPhotoScanner';
import { ProfileView } from './components/ProfileView';
import { SituationGuideModal } from './components/SituationGuideModal';
import { UnnieChatView } from './components/UnnieChatView';
import { PRIMARY_CTA_CLASS } from './components/uiPrimitives';

type AppView = 'home' | 'decision' | 'chat' | 'pouch' | 'onboarding' | 'profile';

const STORAGE_KEY = 'sispick_saved_state_v2';

function hydrateProfile(saved?: UserAvatarProfile): UserAvatarProfile | undefined {
  if (!saved) return undefined;
  const allPresets = Object.values(PRESET_PRODUCTS).flat();
  const hydratedPouch = (saved.pouchItems || []).map((item) => {
    const def = INITIAL_AVATAR_PROFILE.pouchItems.find(
      (d) => d.id === item.id || d.name === item.name || d.nameEn === item.name
    );
    if (def) {
      return {
        ...def,
        ...item,
        nameEn: item.nameEn || def.nameEn,
        statusEn: item.statusEn || def.statusEn,
        reasonEn: item.reasonEn || def.reasonEn,
        storeEn: item.storeEn || def.storeEn,
        keySignalsEn: item.keySignalsEn || def.keySignalsEn,
        aiMemoryNoteEn: item.aiMemoryNoteEn || def.aiMemoryNoteEn,
      };
    }
    const preset = allPresets.find(
      (p) =>
        p.name === item.name ||
        (p.nameEn && (p.nameEn === item.name || p.nameEn === item.nameEn))
    );
    if (preset) {
      return {
        ...item,
        nameEn: item.nameEn || preset.nameEn,
        keySignalsEn:
          item.keySignalsEn ||
          preset.keyIngredientsEn ||
          item.keySignals?.map((s) => localizeTerm(s, 'en')),
        aiMemoryNoteEn: item.aiMemoryNoteEn || preset.hazardNoteEn,
      };
    }
    return item;
  });

  return {
    ...INITIAL_AVATAR_PROFILE,
    ...saved,
    nicknameEn: saved.nicknameEn || INITIAL_AVATAR_PROFILE.nicknameEn,
    skinProfileEn: saved.skinProfileEn || INITIAL_AVATAR_PROFILE.skinProfileEn,
    recommendedIngredientsEn:
      saved.recommendedIngredientsEn || INITIAL_AVATAR_PROFILE.recommendedIngredientsEn,
    avoidIngredientsEn:
      saved.avoidIngredientsEn || INITIAL_AVATAR_PROFILE.avoidIngredientsEn,
    badgesEn: saved.badgesEn || INITIAL_AVATAR_PROFILE.badgesEn,
    pouchItems: hydratedPouch,
    // Keep older saved profiles working and leave unanswered preferences unset
    shoppingPreferences: saved.shoppingPreferences,
  };
}

function loadSavedState(): {
  lang?: Lang;
  currentMbti?: string | null;
  activeUnnieKey?: UnnieKey | null;
  userProfile?: UserAvatarProfile;
} {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as {
      lang?: Lang;
      currentMbti?: string | null;
      activeUnnieKey?: UnnieKey | null;
      userProfile?: UserAvatarProfile;
    };
    return {
      lang: parsed.lang,
      currentMbti: parsed.currentMbti !== undefined ? parsed.currentMbti : null,
      activeUnnieKey:
        parsed.activeUnnieKey !== undefined ? parsed.activeUnnieKey : null,
      userProfile: hydrateProfile(parsed.userProfile),
    };
  } catch {
    return {};
  }
}

export default function App() {
  const initialSaved = useRef(loadSavedState()).current;

  const [lang, setLang] = useState<Lang>(initialSaved.lang || 'en');
  const [view, setView] = useState<AppView>('home');
  const [currentMbti, setCurrentMbti] = useState<string | null>(
    initialSaved.currentMbti !== undefined ? initialSaved.currentMbti : null
  );
  const [activeUnnieKey, setActiveUnnieKey] = useState<UnnieKey | null>(
    initialSaved.activeUnnieKey !== undefined ? initialSaved.activeUnnieKey : null
  );
  const [userProfile, setUserProfile] = useState<UserAvatarProfile>(
    initialSaved.userProfile || INITIAL_AVATAR_PROFILE
  );
  const [guideOpen, setGuideOpen] = useState(false);
  const [keyboardOpen, setKeyboardOpen] = useState(false);

  // Active decision state
  const [decisionKey, setDecisionKey] = useState(0);
  const [decisionCategory, setDecisionCategory] = useState<string>('선크림');
  const [decisionCandidates, setDecisionCandidates] = useState<ProductCandidate[]>(
    PRESET_PRODUCTS['선크림']
  );
  const [decisionPresets, setDecisionPresets] = useState<ProductCandidate[]>(
    PRESET_PRODUCTS['선크림']
  );
  const [autoQuickPick, setAutoQuickPick] = useState(false);

  // Custom AI product recognition & confirmed photo scan state on Home
  const [customQuery, setCustomQuery] = useState('');
  const [stagedScannedItems, setStagedScannedItems] = useState<ProductCandidate[]>([]);
  const [scannedCategoryHint, setScannedCategoryHint] = useState<string>('');
  const [identifying, setIdentifying] = useState(false);
  const [identifyError, setIdentifyError] = useState<string | null>(null);
  const homePhotoScan = useProductPhotoScan(lang);

  // Chat handoff prompt
  const [chatInitialPrompt, setChatInitialPrompt] = useState<string | null>(null);

  const shelfPhotoInputRef = useRef<HTMLInputElement>(null);
  // Demo: let the presenter pick a bundled sample photo instead of uploading one.
  // Sample photos are static files in /public/demo — fetched only when chosen, never saved.
  const [showScanChooser, setShowScanChooser] = useState(false);
  const DEMO_SCAN_PHOTOS = [
    { src: '/demo/demo-vt-pdrn-sunscreen.jpg', label: 'VT PDRN Air Cloud Sunscreen' },
    { src: '/demo/demo-roundlab-birch-sunscreen.jpg', label: 'Round Lab Birch Juice Sunscreen' },
  ];
  const scanDemoPhoto = async (src: string) => {
    setShowScanChooser(false);
    try {
      const blob = await (await fetch(src)).blob();
      const file = new File([blob], src.split('/').pop() || 'demo.jpg', { type: blob.type || 'image/jpeg' });
      setIdentifyError(null);
      await homePhotoScan.runScanFile(file);
    } catch {
      setIdentifyError(lang === 'en' ? 'Could not load the demo photo.' : '데모 사진을 불러오지 못했어요.');
    }
  };
  const customQueryInputRef = useRef<HTMLInputElement>(null);
  const mainScrollRef = useRef<HTMLElement>(null);
  const translatedPouchKeysRef = useRef<Set<string>>(new Set());

  const unnie = activeUnnieKey ? UNNIES[activeUnnieKey] : DEFAULT_NEUTRAL_UNNIE;
  const aiUnnieKey: UnnieKey = activeUnnieKey || 'hana';
  const aiMbti: string = currentMbti || '';

  // Keep bottom nav out of the way when mobile virtual keyboard shrinks viewport
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const checkViewport = () => {
      const ratio = vv.height / window.innerHeight;
      setKeyboardOpen(ratio < 0.78);
    };
    vv.addEventListener('resize', checkViewport);
    return () => vv.removeEventListener('resize', checkViewport);
  }, []);

  // Ensure focused inputs/textareas scroll cleanly into view above bottom nav
  useEffect(() => {
    const handleFocusIn = (e: FocusEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA') {
        const inputEl = target as HTMLInputElement;
        if (inputEl.type === 'range' || inputEl.type === 'file') return;
        setTimeout(() => {
          target.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        }, 180);
      }
    };
    document.addEventListener('focusin', handleFocusIn);
    return () => document.removeEventListener('focusin', handleFocusIn);
  }, []);

  // Reset main scroll position on tab switch and keep native keyboard scrolling responsive
  useEffect(() => {
    if (mainScrollRef.current) {
      mainScrollRef.current.scrollTop = 0;
    }
  }, [view, decisionKey]);

  useEffect(() => {
    const handleKeyScroll = (e: KeyboardEvent) => {
      if (view === 'chat' || guideOpen) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const active = document.activeElement as HTMLElement | null;
      if (active && active !== document.body && active !== mainScrollRef.current) {
        if (
          active.isContentEditable ||
          ['INPUT', 'TEXTAREA', 'SELECT'].includes(active.tagName)
        ) {
          return;
        }
        if (e.key === ' ' && ['BUTTON', 'A'].includes(active.tagName)) {
          return;
        }
      }
      const el = mainScrollRef.current;
      if (!el || el.scrollHeight <= el.clientHeight + 1) return;

      const step = 64;
      const page = Math.max(200, el.clientHeight - 160);
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        el.scrollBy({ top: step });
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        el.scrollBy({ top: -step });
      } else if (e.key === 'PageDown' || (e.key === ' ' && !e.shiftKey)) {
        e.preventDefault();
        el.scrollBy({ top: page });
      } else if (e.key === 'PageUp' || (e.key === ' ' && e.shiftKey)) {
        e.preventDefault();
        el.scrollBy({ top: -page });
      } else if (e.key === 'Home') {
        e.preventDefault();
        el.scrollTo({ top: 0 });
      } else if (e.key === 'End') {
        e.preventDefault();
        el.scrollTo({ top: el.scrollHeight });
      }
    };
    window.addEventListener('keydown', handleKeyScroll);
    return () => window.removeEventListener('keydown', handleKeyScroll);
  }, [view, guideOpen]);

  // Auto-translate any saved/custom pouch items when switching languages
  useEffect(() => {
    const hasHangul = (txt?: string) => Boolean(txt && /[\uAC00-\uD7A3]/.test(txt));
    const itemsToTranslate = userProfile.pouchItems.filter((item) => {
      const cacheKey = `${lang}:${item.id}`;
      if (translatedPouchKeysRef.current.has(cacheKey)) return false;

      const loc = localizePouchItem(item, lang);
      const signalsStr = (loc.keySignals || []).join(' ');

      if (lang === 'en') {
        return (
          hasHangul(loc.name) ||
          hasHangul(loc.reason) ||
          hasHangul(signalsStr) ||
          hasHangul(loc.aiMemoryNote)
        );
      }
      const needsKo =
        (!hasHangul(loc.reason) && Boolean(loc.reason)) ||
        (!hasHangul(signalsStr) && Boolean(signalsStr)) ||
        (!hasHangul(loc.aiMemoryNote) && Boolean(loc.aiMemoryNote));
      return needsKo;
    });

    if (itemsToTranslate.length === 0) return;
    itemsToTranslate.forEach((it) => translatedPouchKeysRef.current.add(`${lang}:${it.id}`));

    let cancelled = false;
    void translatePouchItems({
      targetLang: lang,
      items: itemsToTranslate.map((it) => {
        const loc = localizePouchItem(it, lang);
        return {
          id: it.id,
          name: loc.name,
          reason: loc.reason,
          keySignals: loc.keySignals,
          aiMemoryNote: loc.aiMemoryNote,
        };
      }),
    })
      .then((res) => {
        if (cancelled || !res.translated?.length) return;
        const map = new Map(res.translated.map((t) => [t.id, t]));
        setUserProfile((prev) => ({
          ...prev,
          pouchItems: prev.pouchItems.map((it) => {
            const tr = map.get(it.id);
            if (!tr) return it;
            if (lang === 'en') {
              return {
                ...it,
                nameEn: tr.name || it.nameEn,
                reasonEn: tr.reason || it.reasonEn,
                keySignalsEn: tr.keySignals?.length ? tr.keySignals : it.keySignalsEn,
                aiMemoryNoteEn: tr.aiMemoryNote || it.aiMemoryNoteEn,
              };
            }
            return {
              ...it,
              nameEn: it.nameEn || it.name,
              name: tr.name || it.name,
              reasonEn: it.reasonEn || it.reason,
              reason: tr.reason || it.reason,
              keySignalsEn: it.keySignalsEn || it.keySignals,
              keySignals: tr.keySignals?.length ? tr.keySignals : it.keySignals,
              aiMemoryNoteEn: it.aiMemoryNoteEn || it.aiMemoryNote,
              aiMemoryNote: tr.aiMemoryNote || it.aiMemoryNote,
            };
          }),
        }));
      })
      .catch(() => {
        // Ignore silent background translation failures
      });

    return () => {
      cancelled = true;
    };
  }, [lang, userProfile.pouchItems]);

  // Persist user profile, optional MBTI & Unnie, pouch, preferences, and language
  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ lang, currentMbti, activeUnnieKey, userProfile })
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [lang, currentMbti, activeUnnieKey, userProfile]);

  const startPresetDecision = (cat: string, quick = false) => {
    const presets = (PRESET_PRODUCTS[cat] || PRESET_PRODUCTS['선크림']).map((p) => ({
      ...p,
      entrySource: 'preset' as const,
      catalogSource: 'preset' as const,
    }));
    setDecisionCategory(cat);
    setDecisionCandidates([]);
    setDecisionPresets(presets);
    setAutoQuickPick(quick);
    setDecisionKey((k) => k + 1);
    setView('decision');
  };

  const handleShelfPhotos = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setIdentifyError(null);
    await homePhotoScan.runScanFile(file);
  };

  const handleConfirmHomeScan = (confirmed: ConfirmedScanResult) => {
    const { match, capturedImage, detectedCategory } = confirmed;
    const candidate = catalogMatchToProductCandidate(
      {
        id: `SCAN_${Date.now()}_${stagedScannedItems.length + 1}`,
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

    setStagedScannedItems((prev) => [...prev, candidate].slice(0, 3));
    if (match.category || detectedCategory) {
      setScannedCategoryHint(match.category || detectedCategory);
    }
    setIdentifyError(null);
    homePhotoScan.resetScan();
  };

  const handleCustomIdentifyStart = async (e: React.FormEvent) => {
    e.preventDefault();
    const hasTypedQuery = Boolean(customQuery.trim());
    if (!hasTypedQuery && stagedScannedItems.length === 0) {
      startPresetDecision(selectedHomeCat);
      return;
    }

    setIdentifying(true);
    setIdentifyError(null);
    try {
      let typedCandidates: ProductCandidate[] = [];
      let resolvedCategory = scannedCategoryHint || selectedHomeCat;

      if (hasTypedQuery) {
        const result = await identifyProducts({
          queryText: customQuery.trim(),
          unnieKey: aiUnnieKey,
          mbti: aiMbti,
          userProfile,
          lang,
        });

        if (!result.candidates || result.candidates.length === 0) {
          throw new Error(
            lang === 'en'
              ? 'Could not identify products. Try entering clearer product names.'
              : '제품 후보를 판별하지 못했습니다. 제품명을 조금 더 구체적으로 적어주세요.'
          );
        }

        typedCandidates = result.candidates.map((c) => ({
          ...c,
          entrySource: 'manual' as const,
        }));
        if (result.detectedCategory) {
          resolvedCategory = result.detectedCategory;
        }
      }

      const preselectedRaw = [...stagedScannedItems, ...typedCandidates];
      const matchingCatPresets =
        PRESET_PRODUCTS[resolvedCategory] || PRESET_PRODUCTS[selectedHomeCat] || [];

      const combinedRaw: ProductCandidate[] = [...preselectedRaw];
      if (combinedRaw.length < 2) {
        const existingNames = new Set(combinedRaw.map((p) => p.name));
        for (const preset of matchingCatPresets) {
          if (!existingNames.has(preset.name)) {
            combinedRaw.push({
              ...preset,
              entrySource: 'preset' as const,
              catalogSource: 'preset' as const,
            });
          }
        }
      }

      const assignedAll = combinedRaw.map((c, idx) => ({
        ...c,
        id: String.fromCharCode(65 + (idx % 26)) + (idx >= 26 ? `${idx}` : ''),
      }));
      const assignedPreselected = assignedAll.slice(0, preselectedRaw.length);

      setDecisionCategory(
        resolvedCategory || (lang === 'en' ? 'Custom Compare' : '맞춤 비교')
      );
      setDecisionCandidates(assignedPreselected);
      setDecisionPresets(assignedAll);
      setAutoQuickPick(false);
      setDecisionKey((k) => k + 1);
      setCustomQuery('');
      setStagedScannedItems([]);
      setScannedCategoryHint('');
      homePhotoScan.resetScan();
      setView('decision');
    } catch (err) {
      setIdentifyError(
        err instanceof Error
          ? err.message
          : lang === 'en'
          ? 'Error identifying products.'
          : 'AI 제품 판별 중 오류가 발생했습니다.'
      );
    } finally {
      setIdentifying(false);
    }
  };

  const handleAddPouchItem = (item: PouchItem) => {
    setUserProfile((prev) => ({
      ...prev,
      pouchItems: [item, ...prev.pouchItems],
    }));
  };

  const handleUpdatePouchItem = (updated: PouchItem) => {
    setUserProfile((prev) => ({
      ...prev,
      pouchItems: prev.pouchItems.map((p) => (p.id === updated.id ? updated : p)),
    }));
  };

  const handleRemovePouchItem = (id: number) => {
    setUserProfile((prev) => ({
      ...prev,
      pouchItems: prev.pouchItems.filter((p) => p.id !== id),
    }));
  };

  const handleApplyDiagnosis = (updated: Partial<UserAvatarProfile>) => {
    setUserProfile((prev) => ({ ...prev, ...updated }));
    setView('home');
  };

  const handleSaveProfile = (params: {
    mbti: string | null;
    unnieKey: UnnieKey | null;
    profileUpdates: Partial<UserAvatarProfile>;
  }) => {
    setCurrentMbti(params.mbti);
    setActiveUnnieKey(params.unnieKey);
    setUserProfile((prev) => ({ ...prev, ...params.profileUpdates }));
  };

  const catLabels: Record<string, string> = {
    선크림: lang === 'en' ? 'Sunscreen' : '선크림',
    쿠션: lang === 'en' ? 'Cushion' : '쿠션',
    틴트: lang === 'en' ? 'Lip Tint' : '틴트',
  };

  const [selectedHomeCat, setSelectedHomeCat] = useState<string>('선크림');
  const savedPrefs = userProfile.shoppingPreferences;
  const hasSavedPrefs = Boolean(
    savedPrefs &&
      (savedPrefs.priorities?.length ||
        savedPrefs.budgetRange ||
        savedPrefs.reviewImportance ||
        savedPrefs.ingredientAvoidMode ||
        savedPrefs.skinGoals?.length)
  );

  const handlePrimaryHelpMeChoose = async () => {
    if (customQuery.trim() || stagedScannedItems.length > 0) {
      await handleCustomIdentifyStart({
        preventDefault: () => {},
      } as React.FormEvent);
      return;
    }
    startPresetDecision(selectedHomeCat, false);
  };

  const isChatView = view === 'chat';

  return (
    <div className="h-[100dvh] w-full bg-[#F2EBE5] flex justify-center overflow-hidden">
      <div className="w-full max-w-[430px] h-[100dvh] bg-[#FAF6F0] text-[#2E1426] flex flex-col sm:border-x sm:border-[#DFD0CA] relative overflow-hidden">
        {/* Shared Fixed Top Header aligned to the same mobile shell */}
        <header className="fixed top-0 left-1/2 -translate-x-1/2 w-full max-w-[430px] sm:border-x sm:border-[#DFD0CA] z-30 bg-[#FFFDF9] border-b border-[#DFD0CA] pt-[env(safe-area-inset-top)]">
          <div className="px-4 h-[60px] flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setView('home')}
              aria-label={lang === 'en' ? 'SisPick Home' : 'SisPick 홈으로'}
              className="min-h-[44px] px-1 flex items-center font-display text-lg font-extrabold tracking-tight text-[#2E1426] whitespace-nowrap shrink-0 hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F4E79] rounded-md"
            >
              SisPick
            </button>

            <div className="grid grid-cols-2 gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setLang(lang === 'ko' ? 'en' : 'ko')}
                aria-label={
                  lang === 'ko'
                    ? 'Switch language to English'
                    : '한국어로 언어 전환'
                }
                className="min-h-[44px] min-w-[44px] h-11 px-3 py-2 rounded-md text-xs font-bold text-[#2E1426] bg-[#F5ECE9] hover:bg-[#EBE0DC] active:bg-[#E1D4CE] border border-[#DFD0CA] hover:border-[#2E1426] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F4E79] flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors"
              >
                <Globe className="w-3.5 h-3.5 shrink-0" />
                <span>{lang === 'ko' ? 'English' : '한국어'}</span>
              </button>

              <button
                type="button"
                onClick={() => setGuideOpen(true)}
                aria-label={
                  lang === 'en'
                    ? 'Open SisPick shopping guide'
                    : 'SisPick 사용 가이드 열기'
                }
                className="min-h-[44px] min-w-[44px] h-11 px-3 py-2 rounded-md text-xs font-bold text-[#2E1426] bg-[#F5ECE9] hover:bg-[#EBE0DC] active:bg-[#E1D4CE] border border-[#DFD0CA] hover:border-[#2E1426] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F4E79] flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors"
              >
                <HelpCircle className="w-3.5 h-3.5 shrink-0" />
                <span>{lang === 'en' ? 'Guide' : '가이드'}</span>
              </button>
            </div>
          </div>
        </header>

        {/* Main Mobile Content (same width & horizontal padding across all 5 tabs) */}
        <main
          ref={mainScrollRef}
          tabIndex={-1}
          className={
            isChatView
              ? `flex-1 min-h-0 flex flex-col w-full px-4 pt-[calc(61px+env(safe-area-inset-top)+14px)] overflow-hidden outline-none ${
                  keyboardOpen ? 'pb-3' : 'pb-[calc(64px+env(safe-area-inset-bottom)+14px)]'
                }`
              : `flex-1 min-h-0 w-full overflow-y-auto overflow-x-hidden overscroll-y-contain sispick-scroll-hidden outline-none px-4 pt-[calc(61px+env(safe-area-inset-top)+16px)] space-y-4 ${
                  keyboardOpen ? 'pb-6' : 'pb-[calc(64px+env(safe-area-inset-bottom)+24px)]'
                }`
          }
        >
          {view === 'home' && (
            <>
              {/* Primary Beauty Shelf Hero */}
              <section className="bg-[#FFFDF9] rounded-lg p-4 border border-[#DFD0CA] space-y-4">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 flex-wrap text-[11px] font-semibold text-[#66485B]">
                    <span className="font-mono-num uppercase tracking-wider">
                      {lang === 'en'
                        ? 'OLIVE YOUNG COUNTER · 90S PICK'
                        : '올리브영 매대 앞 · 90초 결정'}
                    </span>
                    <span className="font-mono-num">
                      {lang === 'en'
                        ? `${userProfile.pouchItems.length} pouch synced`
                        : `파우치 ${userProfile.pouchItems.length}개 연동`}
                    </span>
                  </div>

                  <h1 className="text-xl font-extrabold text-[#2E1426] tracking-tight leading-snug text-balance">
                    {lang === 'en'
                      ? 'Two items in hand? Get a clear shelf pick.'
                      : '매대 앞에서 고민될 때, 기준에 맞게 딱 골라드려요'}
                  </h1>

                  <p className="text-xs text-[#66485B] leading-relaxed">
                    {lang === 'en'
                      ? 'Compare price, reviews, ingredients, and skin fit side by side—honest about trade-offs and missing labels.'
                      : '가격·리뷰·성분·피부 궁합을 한눈에 비교하고, 놓치기 쉬운 트레이드오프와 미확인 정보까지 영수증으로 정리해요.'}
                  </p>
                </div>

                {/* Shelf Category Selector */}
                <div className="space-y-1.5">
                  <div className="text-[11px] font-bold uppercase tracking-wide text-[#66485B]">
                    {lang === 'en'
                      ? '1. Pick a shelf or enter items below'
                      : '1. 매대 카테고리 선택 또는 아래 직접 입력'}
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {['선크림', '쿠션', '틴트'].map((cat) => {
                      const active =
                        selectedHomeCat === cat &&
                        !customQuery.trim() &&
                        stagedScannedItems.length === 0;
                      return (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => setSelectedHomeCat(cat)}
                          className={`min-h-[56px] p-2.5 rounded-md border text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F4E79] ${
                            active
                              ? 'bg-[#EEF3F8] hover:bg-[#E2EBF4] active:bg-[#D5E2F0] text-[#2E1426] border-[#1F4E79] ring-1 ring-[#1F4E79]'
                              : 'bg-[#FAF6F0] hover:bg-[#F5ECE9] active:bg-[#EBE0DC] text-[#2E1426] border-[#DFD0CA] hover:border-[#2E1426]'
                          }`}
                        >
                          <div className="text-sm font-bold leading-tight">
                            {catLabels[cat]}
                          </div>
                          <div
                            className={`text-[11px] mt-0.5 font-semibold ${
                              active ? 'text-[#1F4E79]' : 'text-[#66485B]'
                            }`}
                          >
                            {lang === 'en' ? '3 picks' : '인기 3종'}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Primary Focal Action: Help me choose */}
                <button
                  type="button"
                  disabled={identifying}
                  onClick={() => void handlePrimaryHelpMeChoose()}
                  className={`${PRIMARY_CTA_CLASS} min-h-[52px] py-3.5 text-base`}
                >
                  {identifying ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                      <span>
                        {lang === 'en'
                          ? 'Checking products...'
                          : '제품 정보를 확인하고 있어요...'}
                      </span>
                    </>
                  ) : (
                    <>
                      <ShoppingBag className="w-4 h-4 shrink-0" />
                      <span>
                        {customQuery.trim() || stagedScannedItems.length > 0
                          ? lang === 'en'
                            ? 'Help me choose (Entered items)'
                            : '고르기 도와줘 (입력한 제품 비교)'
                          : lang === 'en'
                          ? 'Help me choose'
                          : '고르기 도와줘'}
                      </span>
                    </>
                  )}
                </button>

                {/* Custom Product Input / Product Photo Scan */}
                <form
                  onSubmit={handleCustomIdentifyStart}
                  className="pt-3 border-t border-dashed border-[#C9B4BC] space-y-2.5"
                >
                  <label
                    htmlFor="custom-product-query"
                    className="block text-xs font-bold text-[#2E1426]"
                  >
                    {lang === 'en'
                      ? 'Or compare specific products / scan product photo'
                      : '또는 비교할 제품명 직접 입력 · 제품 사진 스캔'}
                  </label>

                  <div className="flex flex-col gap-2">
                    <input
                      ref={customQueryInputRef}
                      id="custom-product-query"
                      type="text"
                      value={customQuery}
                      onChange={(e) => setCustomQuery(e.target.value)}
                      placeholder={
                        lang === 'en'
                          ? 'e.g., Torriden Serum vs Wellage Ampoule'
                          : '예: 토리든 다이브인 세럼 vs 웰라쥬 앰플'
                      }
                      className="w-full min-h-[44px] px-3 py-2 rounded-md border border-[#DFD0CA] bg-[#FAF6F0] focus:bg-[#FFFDF9] focus:outline-none focus:border-[#2E1426] text-sm text-[#2E1426] placeholder:text-[#8E7382]"
                    />
                    <input
                      ref={shelfPhotoInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleShelfPhotos}
                      className="hidden"
                    />
                    {showScanChooser && (
                      <div
                        className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 p-4"
                        onClick={() => setShowScanChooser(false)}
                      >
                        <div
                          role="dialog"
                          aria-modal="true"
                          className="w-full max-w-sm rounded-xl bg-[#FFFDF9] border border-[#DFD0CA] p-4 shadow-xl"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <div className="flex items-center justify-between mb-3">
                            <p className="text-sm font-bold text-[#2E1426]">
                              {lang === 'en' ? 'Choose a photo to scan' : '스캔할 사진 선택'}
                            </p>
                            <button
                              type="button"
                              onClick={() => setShowScanChooser(false)}
                              className="text-xs text-[#8E7382] px-2 py-1"
                            >
                              {lang === 'en' ? 'Close' : '닫기'}
                            </button>
                          </div>
                          <p className="text-[11px] text-[#8E7382] mb-2">
                            {lang === 'en' ? 'Demo sample photos' : '데모용 샘플 사진'}
                          </p>
                          <div className="grid grid-cols-2 gap-2 mb-3">
                            {DEMO_SCAN_PHOTOS.map((p) => (
                              <button
                                key={p.src}
                                type="button"
                                onClick={() => scanDemoPhoto(p.src)}
                                className="rounded-lg border border-[#DFD0CA] bg-[#FAF6F0] hover:border-[#2E1426] overflow-hidden text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F4E79]"
                              >
                                <img src={p.src} alt={p.label} className="w-full aspect-square object-cover" />
                                <span className="block px-2 py-1.5 text-[11px] font-semibold text-[#2E1426] leading-tight">
                                  {p.label}
                                </span>
                              </button>
                            ))}
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setShowScanChooser(false);
                              shelfPhotoInputRef.current?.click();
                            }}
                            className="w-full min-h-[44px] rounded-md bg-[#2E1426] text-[#FFFDF9] text-xs font-bold flex items-center justify-center gap-1.5"
                          >
                            <Camera className="w-4 h-4" />
                            {lang === 'en' ? 'Upload from device' : '내 기기에서 업로드'}
                          </button>
                        </div>
                      </div>
                    )}
                    <div className="flex gap-2">
                      <button
                        type="button"
                        disabled={homePhotoScan.scanning}
                        onClick={() => setShowScanChooser(true)}
                        className="flex-1 min-h-[44px] px-3 py-2 rounded-md border border-[#DFD0CA] bg-[#FAF6F0] hover:bg-[#F5ECE9] active:bg-[#EBE0DC] hover:border-[#2E1426] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F4E79] text-xs font-bold text-[#2E1426] flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50"
                      >
                        <Camera className="w-4 h-4 shrink-0" />
                        <span>
                          {homePhotoScan.scanning
                            ? lang === 'en'
                              ? 'Scanning photo...'
                              : '사진 분석 중...'
                            : lang === 'en'
                            ? `Scan product photo${
                                stagedScannedItems.length > 0
                                  ? ` (${stagedScannedItems.length} added)`
                                  : ''
                              }`
                            : `제품 사진 스캔${
                                stagedScannedItems.length > 0
                                  ? ` (${stagedScannedItems.length}개 추가됨)`
                                  : ''
                              }`}
                        </span>
                      </button>
                      {(customQuery.trim() || stagedScannedItems.length > 0) && (
                        <button
                          type="submit"
                          disabled={identifying}
                          className="min-h-[44px] px-4 py-2 rounded-md bg-[#2E1426] text-[#FFFDF9] text-xs font-bold whitespace-nowrap"
                        >
                          {lang === 'en' ? 'Compare' : '비교 시작'}
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Unified Scan Confirmation Panel (must confirm before adding to comparison) */}
                  <ProductPhotoScanner
                    lang={lang}
                    mode="pick"
                    image={homePhotoScan.image}
                    scanning={homePhotoScan.scanning}
                    scanResult={homePhotoScan.scanResult}
                    scanError={homePhotoScan.scanError}
                    onRetakePhoto={() => setShowScanChooser(true)}
                    onEnterManually={() => {
                      homePhotoScan.resetScan();
                      customQueryInputRef.current?.focus();
                    }}
                    onConfirmMatch={handleConfirmHomeScan}
                  />

                  {/* Confirmed Scanned Products Staged for Comparison */}
                  {stagedScannedItems.length > 0 && (
                    <div className="space-y-2">
                      <div className="text-[11px] font-bold text-[#66485B]">
                        {lang === 'en'
                          ? 'Confirmed scanned products for comparison:'
                          : '비교에 추가된 스캔 제품:'}
                      </div>
                      {stagedScannedItems.map((item) => (
                        <div
                          key={item.id}
                          className="p-2.5 rounded-md bg-[#FAF6F0] border border-[#1F4E79]/40 flex items-start gap-2.5"
                        >
                          {item.imageUrl && (
                            <img
                              src={item.imageUrl}
                              alt={lang === 'en' && item.nameEn ? item.nameEn : item.name}
                              referrerPolicy="no-referrer"
                              className="w-12 h-12 rounded-md object-cover border border-[#DFD0CA] shrink-0"
                            />
                          )}
                          <div className="min-w-0 flex-1 space-y-0.5">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <ScannedSourceBadge lang={lang} compact />
                              <span className="text-[11px] font-bold text-[#66485B]">
                                {lang === 'en' && item.brandEn ? item.brandEn : item.brand}
                              </span>
                            </div>
                            <div className="text-xs font-extrabold text-[#2E1426] break-words">
                              {lang === 'en' && item.nameEn ? item.nameEn : item.name}
                            </div>
                            {(item.variant || item.variantEn) && (
                              <div className="text-[11px] font-semibold text-[#66485B]">
                                {lang === 'en'
                                  ? item.variantEn || item.variant
                                  : item.variant}
                              </div>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              setStagedScannedItems((prev) =>
                                prev.filter((p) => p.id !== item.id)
                              )
                            }
                            aria-label={lang === 'en' ? 'Remove scanned item' : '스캔 제품 제거'}
                            className="min-w-[44px] min-h-[44px] flex items-center justify-center text-[#66485B] hover:text-[#9E1B3B] shrink-0"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  {identifyError && (
                    <div className="p-2.5 rounded-md bg-[#FDECEF] border border-[#E7B9C4] text-xs text-[#9E1B3B] font-medium">
                      {identifyError}
                    </div>
                  )}
                </form>

                {/* Read-only Profile Preference Status Strip */}
                <div className="pt-2.5 border-t border-[#EAE0DD] flex items-center justify-between gap-2 text-xs">
                  <span className="text-[#66485B] truncate">
                    {hasSavedPrefs
                      ? lang === 'en'
                        ? 'Your saved budget & ingredient rules apply automatically.'
                        : '저장한 예산·성분 기준이 비교에 자동 반영돼요.'
                      : lang === 'en'
                      ? 'Optional: set budget or avoid rules in Profile.'
                      : '선택: 프로필에서 예산·제외 성분을 저장할 수 있어요.'}
                  </span>
                  <button
                    type="button"
                    onClick={() => setView('profile')}
                    className="min-h-[44px] px-2 font-bold text-[#1F4E79] hover:text-[#183D5F] active:text-[#122E48] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F4E79] rounded-md underline underline-offset-2 whitespace-nowrap shrink-0 transition-colors"
                  >
                    {lang === 'en' ? 'Profile' : '프로필 설정'}
                  </button>
                </div>
              </section>
            </>
          )}

          {view === 'decision' && (
            <DecisionFlow
              key={decisionKey}
              lang={lang}
              category={decisionCategory}
              initialCandidates={decisionCandidates}
              allCategoryPresets={decisionPresets}
              unnie={unnie}
              unnieKey={activeUnnieKey}
              mbti={currentMbti}
              userProfile={userProfile}
              autoQuickPick={autoQuickPick}
              onConsumeAutoQuickPick={() => setAutoQuickPick(false)}
              onBackHome={() => setView('home')}
              onRegisterToPouch={handleAddPouchItem}
              onUpdatePouchItem={handleUpdatePouchItem}
              onAskInChat={(prompt, cands) => {
                setDecisionCandidates(cands);
                setChatInitialPrompt(prompt);
                setView('chat');
              }}
            />
          )}

          {view === 'chat' && (
            <UnnieChatView
              lang={lang}
              unnieKey={activeUnnieKey}
              mbti={currentMbti}
              userProfile={userProfile}
              activeCandidates={decisionCandidates}
              initialPrompt={chatInitialPrompt}
              onConsumeInitialPrompt={() => setChatInitialPrompt(null)}
            />
          )}

          {view === 'pouch' && (
            <PouchView
              lang={lang}
              pouchItems={userProfile.pouchItems}
              unnie={unnie}
              onAddItem={handleAddPouchItem}
              onUpdateItem={handleUpdatePouchItem}
              onRemoveItem={handleRemovePouchItem}
            />
          )}

          {view === 'onboarding' && (
            <OnboardingDiagnosis
              lang={lang}
              userProfile={userProfile}
              mbti={currentMbti}
              unnie={unnie}
              unnieKey={activeUnnieKey}
              onApplyDiagnosis={handleApplyDiagnosis}
            />
          )}

          {view === 'profile' && (
            <ProfileView
              lang={lang}
              mbti={currentMbti}
              unnieKey={activeUnnieKey}
              userProfile={userProfile}
              onSaveProfile={handleSaveProfile}
            />
          )}
        </main>

        {/* Subtle Apple-style auto-fading scroll indicator for non-Chat page views */}
        {!isChatView && (
          <AppleScrollOverlay
            scrollRef={mainScrollRef}
            topInsetClass="top-[calc(61px+env(safe-area-inset-top)+6px)]"
            bottomInsetClass={
              keyboardOpen
                ? 'bottom-2'
                : 'bottom-[calc(64px+env(safe-area-inset-bottom)+6px)]'
            }
            resetKey={`${view}-${decisionKey}`}
          />
        )}

        {/* Solid Ivory Mobile Bottom Tab Bar */}
        {!keyboardOpen && (
          <nav
            aria-label={lang === 'en' ? 'Main navigation' : '메인 내비게이션'}
            className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[430px] sm:border-x sm:border-[#DFD0CA] z-30 bg-[#FFFDF9] border-t border-[#DFD0CA] grid grid-cols-5 min-h-[64px] pb-[env(safe-area-inset-bottom)]"
          >
            {[
              {
                id: 'home',
                active: view === 'home' || view === 'decision',
                icon: ShoppingBag,
                label: lang === 'en' ? 'Pick' : '결정',
              },
              {
                id: 'chat',
                active: view === 'chat',
                icon: MessageSquare,
                label: lang === 'en' ? 'Chat' : '채팅',
              },
              {
                id: 'pouch',
                active: view === 'pouch',
                icon: Package,
                label: lang === 'en' ? 'Pouch' : '파우치',
              },
              {
                id: 'onboarding',
                active: view === 'onboarding',
                icon: Sparkles,
                label: lang === 'en' ? 'Quiz' : '진단',
              },
              {
                id: 'profile',
                active: view === 'profile',
                icon: User,
                label: lang === 'en' ? 'Profile' : '프로필',
              },
            ].map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setView(tab.id as AppView)}
                  className={`min-h-[44px] h-full flex flex-col items-center justify-center gap-1 text-[11px] border-t-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#1F4E79] ${
                    tab.active
                      ? 'border-[#1F4E79] text-[#2E1426] font-extrabold bg-[#EEF3F8]/70'
                      : 'border-transparent text-[#66485B] font-semibold hover:text-[#2E1426] hover:bg-[#F5ECE9]/60 active:bg-[#EBE0DC]/60'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>
        )}

        <SituationGuideModal
          open={guideOpen}
          lang={lang}
          unnie={unnie}
          onClose={() => setGuideOpen(false)}
          onSelectCompare={() => startPresetDecision(selectedHomeCat, false)}
          onSelectDiagnosis={() => setView('onboarding')}
          onSelectPouch={() => setView('pouch')}
          onSelectQuickPick={() => startPresetDecision(selectedHomeCat, true)}
        />
      </div>
    </div>
  );
}
