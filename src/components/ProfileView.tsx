import { useState } from 'react';
import { Check, Plus, Save, User, X } from 'lucide-react';
import {
  CARD_CLASS,
  INSET_BOX_CLASS,
  INPUT_CLASS,
  PRIMARY_CTA_CLASS,
  ScreenHeader,
  chipClass,
} from './uiPrimitives';
import {
  BUDGET_RANGE_OPTIONS,
  BUDGET_STRICTNESS_OPTIONS,
  DECISION_PRIORITY_OPTIONS,
  DEFAULT_NEUTRAL_UNNIE,
  INGREDIENT_AVOID_MODE_OPTIONS,
  localizeTerm,
  MAKEUP_MOOD_OPTIONS,
  MBTI_MAP,
  PERSONAL_COLOR_OPTIONS,
  REVIEW_IMPORTANCE_OPTIONS,
  SKIN_GOAL_OPTIONS,
  UNNIES,
  type BudgetRange,
  type BudgetStrictness,
  type DecisionPriority,
  type IngredientAvoidMode,
  type Lang,
  type ReviewImportance,
  type ShoppingPreferences,
  type SkinGoal,
  type UnnieKey,
  type UserAvatarProfile,
} from '../data/sispickData';

interface ProfileViewProps {
  lang: Lang;
  mbti: string | null;
  unnieKey: UnnieKey | null;
  userProfile: UserAvatarProfile;
  onSaveProfile: (params: {
    mbti: string | null;
    unnieKey: UnnieKey | null;
    profileUpdates: Partial<UserAvatarProfile>;
  }) => void;
}

const SISTER_CONTROL_COLORS: Record<
  UnnieKey,
  { tintBg: string; tintBorder: string; selectedBg: string }
> = {
  mina: { tintBg: '#F0FDF4', tintBorder: '#A7E3BE', selectedBg: '#144D3A' },
  yuna: { tintBg: '#FFF1F2', tintBorder: '#F5B8C4', selectedBg: '#9B3854' },
  sora: { tintBg: '#FFFBEB', tintBorder: '#F7D070', selectedBg: '#8C3D07' },
  hana: { tintBg: '#F5F3FF', tintBorder: '#C7BDF7', selectedBg: '#433D6E' },
};

function sanitizeShoppingPreferences(
  prefs: ShoppingPreferences
): ShoppingPreferences | undefined {
  const cleaned: ShoppingPreferences = {};

  if (prefs.priorities && prefs.priorities.length > 0) {
    cleaned.priorities = prefs.priorities;
  }
  if (prefs.budgetRange) {
    cleaned.budgetRange = prefs.budgetRange;
    if (prefs.budgetRange !== 'no_fixed' && prefs.budgetStrictness) {
      cleaned.budgetStrictness = prefs.budgetStrictness;
    }
  }
  if (
    prefs.budgetRange !== 'no_fixed' &&
    typeof prefs.customBudgetCap === 'number' &&
    prefs.customBudgetCap > 0
  ) {
    cleaned.customBudgetCap = prefs.customBudgetCap;
    if (prefs.budgetStrictness) {
      cleaned.budgetStrictness = prefs.budgetStrictness;
    }
  }
  if (prefs.reviewImportance) {
    cleaned.reviewImportance = prefs.reviewImportance;
  }
  if (prefs.ingredientAvoidMode) {
    cleaned.ingredientAvoidMode = prefs.ingredientAvoidMode;
  }
  if (prefs.preferredIngredients && prefs.preferredIngredients.length > 0) {
    cleaned.preferredIngredients = prefs.preferredIngredients;
  }
  if (
    prefs.ingredientAvoidMode !== 'none_not_sure' &&
    prefs.avoidedIngredients &&
    prefs.avoidedIngredients.length > 0
  ) {
    cleaned.avoidedIngredients = prefs.avoidedIngredients;
  }
  if (prefs.skinGoals && prefs.skinGoals.length > 0) {
    cleaned.skinGoals = prefs.skinGoals;
  }

  return Object.keys(cleaned).length > 0 ? cleaned : undefined;
}

export function ProfileView({
  lang,
  mbti,
  unnieKey,
  userProfile,
  onSaveProfile,
}: ProfileViewProps) {
  const [nickname, setNickname] = useState(userProfile.nickname);
  const [selectedMbti, setSelectedMbti] = useState<string | null>(mbti);
  const [selectedUnnie, setSelectedUnnie] = useState<UnnieKey | null>(unnieKey);
  const [skinProfile, setSkinProfile] = useState(userProfile.skinProfile);
  const [personalColor, setPersonalColor] = useState(userProfile.personalColor);
  const [makeupMood, setMakeupMood] = useState(userProfile.makeupMood);

  // Shopping preferences (unanswered fields remain undefined)
  const initialPrefs = userProfile.shoppingPreferences || {};
  const [priorities, setPriorities] = useState<DecisionPriority[]>(
    initialPrefs.priorities || []
  );
  const [budgetRange, setBudgetRange] = useState<BudgetRange | undefined>(
    initialPrefs.budgetRange
  );
  const [customBudgetCapInput, setCustomBudgetCapInput] = useState<string>(
    initialPrefs.customBudgetCap ? String(initialPrefs.customBudgetCap) : ''
  );
  const [budgetStrictness, setBudgetStrictness] = useState<
    BudgetStrictness | undefined
  >(initialPrefs.budgetStrictness);
  const [reviewImportance, setReviewImportance] = useState<
    ReviewImportance | undefined
  >(initialPrefs.reviewImportance);
  const [ingredientAvoidMode, setIngredientAvoidMode] = useState<
    IngredientAvoidMode | undefined
  >(initialPrefs.ingredientAvoidMode);
  const [preferredIngredients, setPreferredIngredients] = useState<string[]>(
    initialPrefs.preferredIngredients || []
  );
  const [avoidedIngredients, setAvoidedIngredients] = useState<string[]>(
    initialPrefs.avoidedIngredients || []
  );
  const [skinGoals, setSkinGoals] = useState<SkinGoal[]>(
    initialPrefs.skinGoals || []
  );

  const [prefInput, setPrefInput] = useState('');
  const [avoidInput, setAvoidInput] = useState('');
  const [savedNotice, setSavedNotice] = useState(false);

  const unnie = selectedUnnie ? UNNIES[selectedUnnie] : DEFAULT_NEUTRAL_UNNIE;

  const handleMbtiChange = (nextMbti: string) => {
    if (selectedMbti === nextMbti) {
      setSelectedMbti(null);
      return;
    }
    setSelectedMbti(nextMbti);
    const mapped = MBTI_MAP[nextMbti];
    if (mapped) {
      setSelectedUnnie(mapped.unnie);
    }
  };

  const togglePriority = (val: DecisionPriority) => {
    setPriorities((prev) =>
      prev.includes(val) ? prev.filter((item) => item !== val) : [...prev, val]
    );
  };

  const handleBudgetRangeClick = (val: BudgetRange) => {
    if (budgetRange === val) {
      setBudgetRange(undefined);
      setBudgetStrictness(undefined);
      setCustomBudgetCapInput('');
      return;
    }
    setBudgetRange(val);
    setCustomBudgetCapInput('');
    if (val === 'no_fixed') {
      setBudgetStrictness(undefined);
    }
  };

  const toggleSkinGoal = (goal: SkinGoal) => {
    setSkinGoals((prev) =>
      prev.includes(goal) ? prev.filter((g) => g !== goal) : [...prev, goal]
    );
  };

  const addPreferredIngredient = () => {
    const trimmed = prefInput.trim();
    if (!trimmed) return;
    if (!preferredIngredients.includes(trimmed)) {
      setPreferredIngredients((prev) => [...prev, trimmed]);
    }
    setPrefInput('');
  };

  const addAvoidedIngredient = () => {
    const trimmed = avoidInput.trim();
    if (!trimmed) return;
    if (!avoidedIngredients.includes(trimmed)) {
      setAvoidedIngredients((prev) => [...prev, trimmed]);
    }
    if (!ingredientAvoidMode || ingredientAvoidMode === 'none_not_sure') {
      setIngredientAvoidMode('prefer_to_avoid');
    }
    setAvoidInput('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedCap = Number(customBudgetCapInput.replace(/[^\d]/g, ''));
    const shoppingPreferences = sanitizeShoppingPreferences({
      priorities,
      budgetRange,
      customBudgetCap:
        Number.isFinite(parsedCap) && parsedCap > 0 ? parsedCap : undefined,
      budgetStrictness,
      reviewImportance,
      ingredientAvoidMode,
      preferredIngredients,
      avoidedIngredients,
      skinGoals,
    });

    onSaveProfile({
      mbti: selectedMbti,
      unnieKey: selectedUnnie,
      profileUpdates: {
        nickname: nickname.trim() || '뷰티 탐험가',
        skinProfile: skinProfile.trim() || userProfile.skinProfile,
        personalColor,
        makeupMood,
        shoppingPreferences,
      },
    });
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2500);
  };

  const displayNickname = localizeTerm(nickname || userProfile.nickname, lang);
  const displayBadges =
    lang === 'en' && userProfile.badgesEn
      ? userProfile.badgesEn
      : userProfile.badges.map((b) => localizeTerm(b, lang));

  const diagnosedSeek =
    lang === 'en' && userProfile.recommendedIngredientsEn?.length
      ? userProfile.recommendedIngredientsEn
      : userProfile.recommendedIngredients.map((i) => localizeTerm(i, lang));

  const diagnosedAvoid =
    lang === 'en' && userProfile.avoidIngredientsEn?.length
      ? userProfile.avoidIngredientsEn
      : userProfile.avoidIngredients.map((i) => localizeTerm(i, lang));

  const diagnosedSkinSummary =
    lang === 'en'
      ? userProfile.skinProfileEn || localizeTerm(skinProfile, 'en')
      : skinProfile;

  return (
    <div className="space-y-4">
      <ScreenHeader
        title={lang === 'en' ? 'My Beauty Profile' : '내 뷰티 프로필'}
        subtitle={
          lang === 'en'
            ? 'Optional MBTI, Beauty Sister (tone only), skin info, and shopping preferences.'
            : 'MBTI·전담 언니(말투 반영), 피부 정보, 쇼핑 기준을 한곳에서 저장합니다.'
        }
        lang={lang}
      />

      <form
        onSubmit={handleSubmit}
        className={CARD_CLASS}
      >
        {/* Summary Banner */}
        <div className="flex items-center gap-3 pb-4 border-b border-[#EAE0DD]">
          <div className="w-11 h-11 rounded-md bg-[#F5ECE9] border border-[#DFD0CA] text-[#2E1426] flex items-center justify-center text-base font-bold shrink-0">
            <User className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="text-sm font-bold text-[#2E1426] truncate">
              {displayNickname}
              {selectedMbti ? ` · ${selectedMbti}` : ''}
            </div>
            <div className="text-xs text-[#66485B] mt-0.5">
              {selectedUnnie ? (
                <>
                  {lang === 'en' ? 'Tone: ' : '말투: '}
                  <span className="font-bold text-[#2E1426]">
                    {lang === 'en' ? unnie.nameEn : unnie.name}
                  </span>
                </>
              ) : (
                <span>
                  {lang === 'en' ? 'Tone: Neutral (Optional)' : '말투: 기본 (선택 사항)'}
                </span>
              )}
              {' · '}Lv.{userProfile.level}
            </div>
          </div>
        </div>

        {/* Nickname */}
        <div>
          <label
            htmlFor="profile-nickname"
            className="block text-xs font-bold text-[#2E1426] mb-1.5"
          >
            {lang === 'en' ? 'Nickname' : '닉네임'}
          </label>
          <input
            id="profile-nickname"
            type="text"
            value={lang === 'en' ? localizeTerm(nickname, 'en') : nickname}
            onChange={(e) => setNickname(e.target.value)}
            className={INPUT_CLASS}
          />
        </div>

        {/* Optional MBTI Result (Profile Only) */}
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <label className="text-xs font-bold text-[#2E1426]">
              {lang === 'en' ? 'MBTI Type (Optional · Tone only)' : '내 MBTI 선택 (선택 · 말투 반영)'}
            </label>
            <button
              type="button"
              aria-pressed={selectedMbti === null}
              onClick={() => setSelectedMbti(null)}
              className={chipClass(selectedMbti === null)}
            >
              {lang === 'en' ? 'Not set' : '선택 안 함'}
            </button>
          </div>
          <div className="grid grid-cols-4 gap-1.5">
            {Object.keys(MBTI_MAP).map((code) => {
              const active = selectedMbti === code;
              const mappedSister = MBTI_MAP[code].unnie;
              const palette = SISTER_CONTROL_COLORS[mappedSister];
              return (
                <button
                  key={code}
                  type="button"
                  aria-pressed={active}
                  onClick={() => handleMbtiChange(code)}
                  style={{
                    backgroundColor: active ? palette.selectedBg : palette.tintBg,
                    borderColor: active ? '#2E1426' : palette.tintBorder,
                    color: active ? '#FFFDF9' : '#2E1426',
                  }}
                  className={`min-h-[44px] px-1.5 py-2 rounded-md border text-xs font-bold transition-all flex items-center justify-center gap-1 ${
                    active ? 'ring-2 ring-[#2E1426] ring-offset-1' : 'hover:border-[#2E1426]'
                  }`}
                >
                  {active && <Check className="w-3.5 h-3.5 shrink-0" />}
                  <span>{code}</span>
                </button>
              );
            })}
          </div>
          <p className="text-xs text-[#66485B]">
            {selectedMbti
              ? lang === 'en'
                ? MBTI_MAP[selectedMbti]?.matchReasonEn
                : MBTI_MAP[selectedMbti]?.matchReason
              : lang === 'en'
              ? 'Optional—used for wording tone only, never overrides your rules.'
              : '선택 사항이며 추천 순위가 아닌 언니의 설명 말투에만 반영됩니다.'}
          </p>
        </div>

        {/* Optional Dedicated Beauty Sister (Profile Only) */}
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <label className="text-xs font-bold text-[#2E1426]">
              {lang === 'en'
                ? 'Advisor Tone (Optional)'
                : '전담 뷰티 언니 (선택 · 말투)'}
            </label>
            <button
              type="button"
              aria-pressed={selectedUnnie === null}
              onClick={() => setSelectedUnnie(null)}
              className={chipClass(selectedUnnie === null)}
            >
              {lang === 'en' ? 'No preference' : '선택 안 함'}
            </button>
          </div>
          <div className="grid grid-cols-1 gap-2">
            {(Object.keys(UNNIES) as UnnieKey[]).map((key) => {
              const u = UNNIES[key];
              const active = selectedUnnie === key;
              const palette = SISTER_CONTROL_COLORS[key];
              return (
                <button
                  key={key}
                  type="button"
                  aria-pressed={active}
                  onClick={() =>
                    setSelectedUnnie((prev) => (prev === key ? null : key))
                  }
                  style={{
                    backgroundColor: active ? palette.selectedBg : palette.tintBg,
                    borderColor: active ? '#2E1426' : palette.tintBorder,
                  }}
                  className={`min-h-[44px] p-3 rounded-md border text-left transition-all ${
                    active ? 'ring-2 ring-[#2E1426] ring-offset-1' : 'hover:border-[#2E1426]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`text-sm font-extrabold ${
                        active ? 'text-[#FFFDF9]' : 'text-[#2E1426]'
                      }`}
                    >
                      {lang === 'en' ? u.nameEn : u.name}
                    </span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span
                        className={`text-xs font-bold px-2 py-0.5 rounded-sm ${
                          active
                            ? 'bg-[#FFFDF9] text-[#2E1426]'
                            : 'bg-[#FFFDF9]/80 text-[#2E1426] border border-[#2E1426]/15'
                        }`}
                      >
                        {lang === 'en' ? u.roleEn : u.role}
                      </span>
                      <span
                        className={`w-5 h-5 rounded-sm border flex items-center justify-center ${
                          active
                            ? 'bg-[#FFFDF9] border-[#FFFDF9] text-[#2E1426]'
                            : 'bg-[#FFFDF9] border-[#66485B]/40 text-transparent'
                        }`}
                      >
                        <Check className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  </div>
                  <p
                    className={`text-xs mt-1 leading-relaxed ${
                      active ? 'text-[#FFFDF9]/90' : 'text-[#66485B]'
                    }`}
                  >
                    {lang === 'en' ? u.focusEn : u.focus}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Shopping Preferences Section */}
        <div className="pt-4 border-t border-dashed border-[#C9B4BC] space-y-5">
          <div>
            <h3 className="text-sm font-extrabold text-[#2E1426]">
              {lang === 'en' ? 'Shopping preferences' : '쇼핑 취향 설정'}
            </h3>
            <p className="text-xs text-[#66485B] mt-0.5 leading-relaxed">
              {lang === 'en'
                ? 'Used directly to filter & rank comparisons. Leave anything blank if unsure.'
                : '비교 추천의 기준과 필수 제약으로 바로 반영됩니다. 모르는 항목은 비워둘 수 있어요.'}
            </p>
          </div>

          {/* 1. What matters most when you choose? (multi-select, no cap) */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-[#2E1426]">
                {lang === 'en'
                  ? 'What matters most when you choose?'
                  : '제품 고를 때 가장 중요한 기준은?'}
              </span>
              <span className="text-xs font-semibold text-[#66485B] font-mono-num shrink-0">
                {priorities.length > 0
                  ? lang === 'en'
                    ? `${priorities.length} selected`
                    : `${priorities.length}개 선택`
                  : lang === 'en'
                  ? 'Select any'
                  : '복수 선택 가능'}
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              {DECISION_PRIORITY_OPTIONS.map((opt) => {
                const active = priorities.includes(opt.value);
                return (
                  <button
                    key={opt.value}
                    type="button"
                    aria-pressed={active}
                    onClick={() => togglePriority(opt.value)}
                    className={chipClass(active, 'px-3.5 inline-flex items-center gap-1.5')}
                  >
                    {active && <Check className="w-3.5 h-3.5 text-[#1F4E79] shrink-0" />}
                    <span>{lang === 'en' ? opt.en : opt.ko}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Usual budget per product + Hard limit / Flexible */}
          <div className="space-y-2.5">
            <div className="text-xs font-bold text-[#2E1426]">
              {lang === 'en'
                ? "What's your usual budget per product?"
                : '제품 1개당 평소 예산은?'}
            </div>
            <div className="flex flex-wrap gap-2">
              {BUDGET_RANGE_OPTIONS.map((opt) => {
                const active = budgetRange === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => handleBudgetRangeClick(opt.value)}
                    className={chipClass(active, 'px-3.5')}
                  >
                    {lang === 'en' ? opt.en : opt.ko}
                  </button>
                );
              })}
            </div>

            {budgetRange !== 'no_fixed' && (
              <div className={`${INSET_BOX_CLASS} space-y-2.5`}>
                {(budgetRange || customBudgetCapInput) && (
                  <>
                    <div className="text-xs font-bold text-[#2E1426]">
                      {lang === 'en'
                        ? 'Budget strictness'
                        : '예산 기준 방식'}
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      {BUDGET_STRICTNESS_OPTIONS.map((opt) => {
                        const active = budgetStrictness === opt.value;
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() =>
                              setBudgetStrictness((prev) =>
                                prev === opt.value ? undefined : opt.value
                              )
                            }
                            className={chipClass(active)}
                          >
                            {lang === 'en' ? opt.en : opt.ko}
                          </button>
                        );
                      })}
                    </div>
                  </>
                )}

                <div>
                  <label
                    htmlFor="profile-custom-cap"
                    className="block text-[11px] font-bold text-[#66485B] mb-1"
                  >
                    {lang === 'en'
                      ? 'Or set an exact KRW cap (optional, e.g. 20000)'
                      : '또는 정확한 상한 금액 직접 입력 (선택, 예: 20000)'}
                  </label>
                  <input
                    id="profile-custom-cap"
                    type="number"
                    inputMode="numeric"
                    min={0}
                    step={1000}
                    value={customBudgetCapInput}
                    onChange={(e) => {
                      setCustomBudgetCapInput(e.target.value);
                    }}
                    placeholder={lang === 'en' ? 'e.g. 20000' : '예: 20000'}
                    className="w-full min-h-[44px] px-3 py-2 rounded-md border border-[#DFD0CA] bg-[#FFFDF9] font-mono-num text-sm text-[#2E1426] focus:outline-none focus:border-[#2E1426]"
                  />
                </div>
              </div>
            )}
          </div>

          {/* 3. How much do reviews matter? */}
          <div className="space-y-2">
            <div className="text-xs font-bold text-[#2E1426]">
              {lang === 'en'
                ? 'How much do reviews matter?'
                : '리뷰·후기가 얼마나 중요한가요?'}
            </div>
            <div className="grid grid-cols-3 gap-2">
              {REVIEW_IMPORTANCE_OPTIONS.map((opt) => {
                const active = reviewImportance === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() =>
                      setReviewImportance((prev) =>
                        prev === opt.value ? undefined : opt.value
                      )
                    }
                    className={chipClass(active, 'px-2.5')}
                  >
                    {lang === 'en' ? opt.en : opt.ko}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 4. Any ingredients you prefer or avoid? */}
          <div className="space-y-2.5">
            <div className="text-xs font-bold text-[#2E1426]">
              {lang === 'en'
                ? 'Any ingredients you prefer or avoid?'
                : '선호하거나 피하고 싶은 성분이 있나요?'}
            </div>

            {(diagnosedSeek.length > 0 || diagnosedAvoid.length > 0) && (
              <div className={`${INSET_BOX_CLASS} text-xs space-y-1`}>
                <div className="font-bold text-[#2E1426]">
                  {lang === 'en'
                    ? 'From your skin diagnosis:'
                    : '피부 진단에서 반영된 성분:'}
                </div>
                {diagnosedSeek.length > 0 && (
                  <div className="text-[#1E5C3A] font-medium">
                    {lang === 'en' ? 'Seek: ' : '추천: '}
                    {diagnosedSeek.join(', ')}
                  </div>
                )}
                {diagnosedAvoid.length > 0 && (
                  <div className="text-[#9E1B3B] font-medium">
                    {lang === 'en' ? 'Avoid: ' : '주의: '}
                    {diagnosedAvoid.join(', ')}
                  </div>
                )}
              </div>
            )}

            <div className="flex flex-wrap gap-2">
              {INGREDIENT_AVOID_MODE_OPTIONS.map((opt) => {
                const active = ingredientAvoidMode === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() =>
                      setIngredientAvoidMode((prev) =>
                        prev === opt.value ? undefined : opt.value
                      )
                    }
                    className={chipClass(active)}
                  >
                    {lang === 'en' ? opt.en : opt.ko}
                  </button>
                );
              })}
            </div>

            {/* Optional preferred ingredients input */}
            <div className="space-y-1.5">
              <label
                htmlFor="pref-ingredient-input"
                className="block text-xs font-medium text-[#66485B]"
              >
                {lang === 'en'
                  ? 'Preferred ingredients (optional)'
                  : '추가로 선호하는 성분 (선택 입력)'}
              </label>
              <div className="flex gap-2">
                <input
                  id="pref-ingredient-input"
                  type="text"
                  value={prefInput}
                  onChange={(e) => setPrefInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addPreferredIngredient();
                    }
                  }}
                  placeholder={
                    lang === 'en' ? 'e.g., Ceramide, Cica' : '예: 세라마이드, 시카'
                  }
                  className="flex-1 min-w-0 min-h-[44px] px-3 py-2 rounded-md border border-[#DFD0CA] bg-[#FAF6F0] focus:bg-[#FFFDF9] focus:outline-none focus:border-[#2E1426] text-sm text-[#2E1426]"
                />
                <button
                  type="button"
                  onClick={addPreferredIngredient}
                  className="min-h-[44px] min-w-[44px] px-3 rounded-md border border-[#DFD0CA] bg-[#FFFDF9] hover:border-[#2E1426] text-xs font-bold text-[#2E1426] flex items-center justify-center gap-1 shrink-0"
                >
                  <Plus className="w-4 h-4" />
                  <span>{lang === 'en' ? 'Add' : '추가'}</span>
                </button>
              </div>
              {preferredIngredients.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {preferredIngredients.map((ing) => (
                    <button
                      key={ing}
                      type="button"
                      onClick={() =>
                        setPreferredIngredients((prev) => prev.filter((x) => x !== ing))
                      }
                      className="min-h-[44px] px-3 py-1.5 rounded-md bg-[#EBF5EE] border border-[#B8D9C3] text-xs font-bold text-[#1E5C3A] inline-flex items-center gap-1.5"
                      aria-label={
                        lang === 'en' ? `Remove ${ing}` : `${ing} 삭제`
                      }
                    >
                      <span>{ing}</span>
                      <X className="w-3.5 h-3.5" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Optional avoided ingredients input */}
            {ingredientAvoidMode !== 'none_not_sure' && (
              <div className="space-y-1.5">
                <label
                  htmlFor="avoid-ingredient-input"
                  className="block text-xs font-medium text-[#66485B]"
                >
                  {lang === 'en'
                    ? 'Ingredients to avoid (optional)'
                    : '추가로 피하고 싶은 성분 (선택 입력)'}
                </label>
                <div className="flex gap-2">
                  <input
                    id="avoid-ingredient-input"
                    type="text"
                    value={avoidInput}
                    onChange={(e) => setAvoidInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addAvoidedIngredient();
                      }
                    }}
                    placeholder={
                      lang === 'en'
                        ? 'e.g., Fragrance, Drying alcohol'
                        : '예: 향료, 에탄올'
                    }
                    className="flex-1 min-w-0 min-h-[44px] px-3 py-2 rounded-md border border-[#DFD0CA] bg-[#FAF6F0] focus:bg-[#FFFDF9] focus:outline-none focus:border-[#2E1426] text-sm text-[#2E1426]"
                  />
                  <button
                    type="button"
                    onClick={addAvoidedIngredient}
                    className="min-h-[44px] min-w-[44px] px-3 rounded-md border border-[#DFD0CA] bg-[#FFFDF9] hover:border-[#2E1426] text-xs font-bold text-[#2E1426] flex items-center justify-center gap-1 shrink-0"
                  >
                    <Plus className="w-4 h-4" />
                    <span>{lang === 'en' ? 'Add' : '추가'}</span>
                  </button>
                </div>
                {avoidedIngredients.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {avoidedIngredients.map((ing) => (
                      <button
                        key={ing}
                        type="button"
                        onClick={() =>
                          setAvoidedIngredients((prev) =>
                            prev.filter((x) => x !== ing)
                          )
                        }
                        className="min-h-[44px] px-3 py-1.5 rounded-md bg-[#FDECEF] border border-[#E7B9C4] text-xs font-bold text-[#9E1B3B] inline-flex items-center gap-1.5"
                        aria-label={
                          lang === 'en' ? `Remove ${ing}` : `${ing} 삭제`
                        }
                      >
                        <span>{ing}</span>
                        <X className="w-3.5 h-3.5" />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* 5. Main skin goals (reusing existing skin diagnosis info) */}
          <div className="space-y-2.5">
            <div className="text-xs font-bold text-[#2E1426]">
              {lang === 'en'
                ? 'What are your main skin goals?'
                : '주요 피부 고민·목표는 무엇인가요?'}
            </div>

            <div className={`${INSET_BOX_CLASS} text-xs`}>
              <div className="font-bold text-[#2E1426]">
                {lang === 'en' ? 'Saved skin diagnosis:' : '연동된 피부 진단 정보:'}
              </div>
              <div className="text-[#66485B] mt-0.5 break-words">
                {diagnosedSkinSummary}
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {SKIN_GOAL_OPTIONS.map((opt) => {
                const active = skinGoals.includes(opt.value);
                return (
                  <button
                    key={opt.value}
                    type="button"
                    aria-pressed={active}
                    onClick={() => toggleSkinGoal(opt.value)}
                    className={chipClass(active, 'px-3.5 inline-flex items-center gap-1.5')}
                  >
                    {active && <Check className="w-3.5 h-3.5 text-[#1F4E79] shrink-0" />}
                    <span>{lang === 'en' ? opt.en : opt.ko}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Skin Type, Personal Color & Mood */}
        <div className="pt-4 border-t border-dashed border-[#C9B4BC] space-y-3">
          <div>
            <label
              htmlFor="profile-skin"
              className="block text-xs font-bold text-[#2E1426] mb-1.5"
            >
              {lang === 'en' ? 'Skin Type Summary' : '피부 타입 요약'}
            </label>
            <input
              id="profile-skin"
              type="text"
              value={lang === 'en' ? localizeTerm(skinProfile, 'en') : skinProfile}
              onChange={(e) => setSkinProfile(e.target.value)}
              className={INPUT_CLASS}
            />
          </div>

          <div>
            <label
              htmlFor="profile-color"
              className="block text-xs font-bold text-[#2E1426] mb-1.5"
            >
              {lang === 'en' ? 'Personal Color' : '퍼스널 컬러'}
            </label>
            <select
              id="profile-color"
              value={personalColor}
              onChange={(e) => setPersonalColor(e.target.value)}
              className={INPUT_CLASS}
            >
              {PERSONAL_COLOR_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {lang === 'en' ? opt.en : opt.ko}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="profile-mood"
              className="block text-xs font-bold text-[#2E1426] mb-1.5"
            >
              {lang === 'en' ? 'Makeup Mood' : '추구 메이크업 무드'}
            </label>
            <select
              id="profile-mood"
              value={makeupMood}
              onChange={(e) => setMakeupMood(e.target.value)}
              className={INPUT_CLASS}
            >
              {MAKEUP_MOOD_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {lang === 'en' ? opt.en : opt.ko}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Stored Pouch & Badges Summary */}
        <div className={`${INSET_BOX_CLASS} text-xs space-y-1.5`}>
          <div className="font-bold text-[#2E1426]">
            {lang === 'en' ? 'Saved Badges & Pouch' : '보유 배지 및 파우치 현황'}
          </div>
          <div className="text-[#66485B]">
            {lang === 'en' ? 'Badges: ' : '배지: '}
            {displayBadges.join(' · ')}
          </div>
          <div className="text-[#66485B]">
            {lang === 'en'
              ? `Registered Pouch Items: ${userProfile.pouchItems.length}`
              : `파우치 등록 제품: ${userProfile.pouchItems.length}개`}
          </div>
        </div>

        {savedNotice && (
          <div className="p-3 rounded-md bg-[#ECF5EE] border border-[#B8D7C2] text-xs font-bold text-[#1E5C3A] flex items-center gap-2">
            <Check className="w-4 h-4 shrink-0" />
            <span>
              {lang === 'en'
                ? 'Your profile settings have been saved!'
                : '프로필 정보가 안전하게 저장되었습니다!'}
            </span>
          </div>
        )}

        <button type="submit" className={PRIMARY_CTA_CLASS}>
          <Save className="w-4 h-4 shrink-0" />
          <span>{lang === 'en' ? 'Save Profile' : '프로필 정보 저장하기'}</span>
        </button>
      </form>
    </div>
  );
}
