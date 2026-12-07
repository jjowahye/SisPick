import {
  BUDGET_RANGE_OPTIONS,
  DECISION_PRIORITY_OPTIONS,
  SKIN_GOAL_OPTIONS,
  localizeTerm,
  type BudgetRange,
  type BudgetStrictness,
  type DecisionPriority,
  type IngredientAvoidMode,
  type Lang,
  type ProductCandidate,
  type ReviewImportance,
  type ShoppingPreferences,
  type SkinGoal,
  type TodayPreferences,
  type UnnieKey,
  type UnniePersona,
  type UserAvatarProfile,
} from '../data/sispickData';

export type CandidateConstraintStatus = 'eligible' | 'disqualified' | 'unverified';

export interface EvaluatedCandidate {
  candidate: ProductCandidate;
  status: CandidateConstraintStatus;
  score: number;
  budgetStatus: 'within_cap' | 'over_cap' | 'not_capped' | 'missing_price';
  ingredientStatus: 'clear' | 'prefer_avoid_hit' | 'must_avoid_hit' | 'missing_list';
  reviewStatus: 'available' | 'missing';
  matchedAvoidIngredients: string[];
  matchedPreferredIngredients: string[];
  matchedGoals: SkinGoal[];
  similarSkinHighlight?: string;
  pouchSignal: 'positive' | 'negative' | 'neutral';
  disqualificationReasons: string[];
  unverifiedReasons: string[];
  rowSummary: {
    priceLine: string;
    priceBadge?: string;
    reviewsLine: string;
    reviewsBadge?: string;
    ingredientsLine: string;
    ingredientsBadge?: string;
    skinFitLine: string;
    skinFitBadge?: string;
  };
}

export interface EffectivePreferences {
  priorities: DecisionPriority[];
  budgetRange?: BudgetRange;
  budgetCap: number | null;
  budgetMin: number | null;
  budgetStrictness: BudgetStrictness;
  reviewImportance: ReviewImportance;
  ingredientAvoidMode: IngredientAvoidMode;
  preferredIngredients: string[];
  avoidedIngredients: string[];
  skinGoals: SkinGoal[];
  hasTodayOverrides: boolean;
}

export interface DecisionRecommendationResult {
  verdictStatus: 'clear_winner' | 'needs_verification' | 'no_match';
  winnerId: string | null;
  winnerCandidate: ProductCandidate | null;
  runnerUpCandidate: ProductCandidate | null;
  headline: string;
  whyItFits: string[];
  tradeOff: string;
  whatToCheck: string[];
  eonniOneLiner: string;
  effectivePreferences: EffectivePreferences;
  evaluatedCandidates: EvaluatedCandidate[];
}

const TERM_SYNONYMS: string[][] = [
  ['향료', '인공 향료', '인공향료', 'fragrance', 'parfum', 'perfume', 'scent'],
  ['에센셜 오일', '에센셜오일', 'essential oil', 'essential oils', '시트러스 에센셜 오일'],
  ['시트러스', 'citrus', '레몬', '오렌지', 'citrus essential oil'],
  ['비타민c', '고함량 비타민c', '고농도 아스코빅애씨드', '아스코빅애씨드', 'ascorbic acid', 'vitamin c'],
  ['에탄올', '알코올', '변성알코올', 'alcohol', 'ethanol', 'drying alcohol', 'denatured alcohol'],
  ['글로우오일', '글로우 오일', 'glow oil'],
  ['디메치콘', '실리콘', 'dimethicone', 'silicone'],
  ['판테놀', 'panthenol', '비타민b5', 'b5'],
  ['히알루론산', '저분자 히알루론산', '저분자히알루론산', '블루히알루론산', '5d 복합 히알루론산', 'hyaluronic acid'],
  ['병풀', '병풀추출물', '시카', '마데카소사이드', 'centella', 'centella asiatica', 'cica'],
  ['어성초', '어성초추출물', 'heartleaf', 'houttuynia'],
  ['나이아신아마이드', 'niacinamide'],
  ['세라마이드', '세라마이드np', 'ceramide', 'ceramide np'],
  ['스쿠알란', 'squalane'],
  ['징크옥사이드', '무기자차', 'zinc oxide', 'mineral'],
  ['자작나무수액', '자작나무', 'birch juice', 'birch sap'],
  ['화이트트러플', 'white truffle'],
  ['피크노제놀', 'pycnogenol'],
  ['글리세린', 'glycerin'],
  ['실리카파우더', '실리카', 'silica', 'silica powder'],
  ['시어버터', 'shea butter'],
  ['호호바오일', 'jojoba oil'],
  ['비타민e', 'tocopherol', 'vitamin e'],
];

function normalizeToken(raw: string): string {
  return raw.toLowerCase().replace(/[\s·\-_/()]+/g, '').trim();
}

function getSynonymGroup(raw: string): string[] {
  const norm = normalizeToken(raw);
  if (!norm) return [];
  for (const group of TERM_SYNONYMS) {
    if (group.some((item) => normalizeToken(item) === norm)) {
      return group.map(normalizeToken);
    }
  }
  return [norm];
}

function termsMatch(a: string, b: string): boolean {
  const normA = normalizeToken(a);
  const normB = normalizeToken(b);
  if (!normA || !normB) return false;
  if (normA === normB || normA.includes(normB) || normB.includes(normA)) {
    return true;
  }
  const groupA = getSynonymGroup(a);
  const groupB = getSynonymGroup(b);
  return groupA.some((ga) =>
    groupB.some((gb) => ga === gb || ga.includes(gb) || gb.includes(ga))
  );
}

export function budgetRangeToCap(range?: BudgetRange | null): {
  cap: number | null;
  min: number | null;
} {
  switch (range) {
    case 'under_15000':
      return { cap: 15000, min: null };
    case '15000_30000':
      return { cap: 30000, min: null };
    case '30000_50000':
      return { cap: 50000, min: null };
    case 'over_50000':
      return { cap: null, min: 50000 };
    case 'no_fixed':
    default:
      return { cap: null, min: null };
  }
}

export function resolveEffectivePreferences(
  saved?: ShoppingPreferences,
  today?: TodayPreferences,
  userProfile?: UserAvatarProfile
): EffectivePreferences {
  const savedPriorities = saved?.priorities || [];
  let priorities: DecisionPriority[] = [...savedPriorities];
  if (today?.priority) {
    priorities = [today.priority, ...savedPriorities.filter((p) => p !== today.priority)];
  }

  let budgetRange = saved?.budgetRange;
  let budgetCap: number | null = null;
  let budgetMin: number | null = null;

  if (today?.budgetCap !== undefined && today.budgetCap !== null) {
    budgetCap = today.budgetCap > 0 ? today.budgetCap : null;
    budgetRange = undefined;
  } else if (today?.budgetRange) {
    budgetRange = today.budgetRange;
    const mapped = budgetRangeToCap(today.budgetRange);
    budgetCap = mapped.cap;
    budgetMin = mapped.min;
  } else if (saved?.customBudgetCap !== undefined && saved.customBudgetCap > 0) {
    budgetCap = saved.customBudgetCap;
  } else if (saved?.budgetRange) {
    const mapped = budgetRangeToCap(saved.budgetRange);
    budgetCap = mapped.cap;
    budgetMin = mapped.min;
  }

  const budgetStrictness: BudgetStrictness =
    today?.budgetStrictness || saved?.budgetStrictness || 'flexible';

  const reviewImportance: ReviewImportance = saved?.reviewImportance || 'helpful';

  const extraAvoid = today?.extraAvoidIngredient?.trim();
  const hasTodayAvoid = Boolean(extraAvoid);

  const ingredientAvoidMode: IngredientAvoidMode =
    today?.ingredientAvoidMode ||
    saved?.ingredientAvoidMode ||
    (hasTodayAvoid ? 'prefer_to_avoid' : 'none_not_sure');

  const preferredIngredients = Array.from(
    new Set([
      ...(saved?.preferredIngredients || []),
      ...(userProfile?.recommendedIngredients || []),
      ...(userProfile?.recommendedIngredientsEn || []),
    ])
  ).filter(Boolean);

  const avoidedIngredients: string[] = [];
  if (ingredientAvoidMode !== 'none_not_sure') {
    avoidedIngredients.push(...(saved?.avoidedIngredients || []));
    // Include diagnosed avoid ingredients when user opted into prefer_to_avoid or must_avoid
    avoidedIngredients.push(
      ...(userProfile?.avoidIngredients || []),
      ...(userProfile?.avoidIngredientsEn || [])
    );
  }
  if (extraAvoid) {
    avoidedIngredients.push(extraAvoid);
  }

  const dedupedAvoid: string[] = [];
  for (const item of avoidedIngredients) {
    const trimmed = item.trim();
    if (!trimmed) continue;
    if (!dedupedAvoid.some((existing) => termsMatch(existing, trimmed))) {
      dedupedAvoid.push(trimmed);
    }
  }

  const hasTodayOverrides = Boolean(
    today &&
      (today.priority ||
        (today.budgetCap !== undefined && today.budgetCap !== null) ||
        today.budgetRange ||
        today.budgetStrictness ||
        today.ingredientAvoidMode ||
        extraAvoid)
  );

  return {
    priorities,
    budgetRange,
    budgetCap,
    budgetMin,
    budgetStrictness,
    reviewImportance,
    ingredientAvoidMode,
    preferredIngredients,
    avoidedIngredients: dedupedAvoid,
    skinGoals: saved?.skinGoals || [],
    hasTodayOverrides,
  };
}

function parseUnitPriceNumber(unitStr?: string): number | null {
  if (!unitStr) return null;
  const match = unitStr.replace(/,/g, '').match(/(\d{2,6})/);
  return match ? Number(match[1]) : null;
}

function getGoalKeywords(goal: SkinGoal): string[] {
  switch (goal) {
    case 'hydration':
      return ['수분', '촉촉', '보습', '히알루론', '물광', '속광', 'hydrat', 'dewy', 'moisture', 'hyaluronic'];
    case 'oil_control':
      return ['피지', '유분', '매트', '보송', '지성', '블러', 'oil', 'sebum', 'matte', 'blur', 'silica', 'zinc'];
    case 'gentle_routine':
      return ['저자극', '순한', '안전', '약산성', '민감', 'gentle', 'low-irritation', 'safe', 'sensitive', 'panthenol'];
    case 'soothing_redness':
      return ['진정', '붉은', '병풀', '어성초', '트러블', '시카', 'sooth', 'calm', 'redness', 'centella', 'cica', 'heartleaf'];
    case 'brightening_tone':
      return ['톤업', '잡티', '미백', '화사', '광채', '나이아신', 'tone', 'bright', 'niacinamide', 'radiance', 'rosy'];
    case 'pore_barrier':
      return ['모공', '장벽', '세라마이드', '밀착', '판테놀', 'pore', 'barrier', 'ceramide', 'panthenol'];
  }
}

function getUserSkinGoalSet(
  prefs: EffectivePreferences,
  userProfile: UserAvatarProfile
): SkinGoal[] {
  const set = new Set<SkinGoal>(prefs.skinGoals);
  const skinText = `${userProfile.skinProfile || ''} ${userProfile.skinProfileEn || ''}`.toLowerCase();
  if (/수부지|건조|건성|속당김|dehydrated|dry/.test(skinText)) {
    set.add('hydration');
  }
  if (/지성|수부지|유분|번들|oily|t-zone/.test(skinText)) {
    set.add('oil_control');
  }
  if (/민감|예민|sensitive/.test(skinText)) {
    set.add('gentle_routine');
  }
  if (/뾰루지|트러블|붉은|breakout|acne|redness/.test(skinText)) {
    set.add('soothing_redness');
  }
  return Array.from(set);
}

function formatKrw(amount: number, lang: Lang): string {
  return lang === 'en' ? `₩${amount.toLocaleString()}` : `${amount.toLocaleString()}원`;
}

function displayCandidateName(c: ProductCandidate, lang: Lang): string {
  return lang === 'en' && c.nameEn ? c.nameEn : c.name;
}

function displayGoalLabel(goal: SkinGoal, lang: Lang): string {
  const opt = SKIN_GOAL_OPTIONS.find((g) => g.value === goal);
  return opt ? (lang === 'en' ? opt.en : opt.ko) : goal;
}

function displayPriorityLabel(p: DecisionPriority, lang: Lang): string {
  const opt = DECISION_PRIORITY_OPTIONS.find((d) => d.value === p);
  return opt ? (lang === 'en' ? opt.en : opt.ko) : p;
}

export function displayBudgetLabel(prefs: EffectivePreferences, lang: Lang): string {
  if (prefs.budgetCap != null) {
    const strictLabel =
      prefs.budgetStrictness === 'hard_limit'
        ? lang === 'en'
          ? 'Hard cap'
          : '절대 상한'
        : lang === 'en'
        ? 'Flexible'
        : '유연';
    return `${lang === 'en' ? 'Up to ' : ''}${formatKrw(prefs.budgetCap, lang)}${
      lang === 'en' ? '' : ' 이하'
    } (${strictLabel})`;
  }
  if (prefs.budgetRange) {
    const found = BUDGET_RANGE_OPTIONS.find((b) => b.value === prefs.budgetRange);
    if (found) return lang === 'en' ? found.en : found.ko;
  }
  return lang === 'en' ? 'No fixed budget' : '정해진 예산 없음';
}

function buildEonniCommentary(params: {
  verdictStatus: DecisionRecommendationResult['verdictStatus'];
  winner: ProductCandidate | null;
  unnie: UnniePersona;
  unnieKey: UnnieKey | null;
  mbti: string | null;
  lang: Lang;
  whatToCheck: string[];
}): string {
  const { verdictStatus, winner, unnie, unnieKey, mbti, lang, whatToCheck } = params;
  const mbtiTag = mbti ? `${mbti} ` : '';
  if (verdictStatus !== 'clear_winner' || !winner) {
    if (!unnieKey) {
      return lang === 'en'
        ? whatToCheck[0] || 'Check the box label or shelf tag before buying.'
        : whatToCheck[0] || '구매 전 매대 가격표와 전성분 라벨을 먼저 확인해 주세요.';
    }
    switch (unnieKey) {
      case 'mina':
        return lang === 'en'
          ? `${mbtiTag}note: No safe guess—verify the full ingredient label first.`
          : '성분은 추측하면 안 돼. 매대 박스 뒷면 전성분부터 꼭 확인하고 결정하자.';
      case 'yuna':
        return lang === 'en'
          ? `${mbtiTag}note: Let’s double-check the label or price tag so you love it stress-free!`
          : '마음에 쏙 들어도 조건이나 성분 확인이 먼저야. 라벨 한번 체크하고 고르자!';
      case 'sora':
        return lang === 'en'
          ? `${mbtiTag}note: Stick to your budget limit—check if a promo price or smaller size fits.`
          : '예산 선 넘거나 확인 안 된 건 보류! 세일가나 다른 용량부터 먼저 봐.';
      case 'hana':
      default:
        return lang === 'en'
          ? `${mbtiTag}note: Hold off for 10 seconds and check the missing label detail first.`
          : '지금 바로 담기보다 빠진 정보 한 가지만 확인하고 결정하는 게 제일 안전해.';
    }
  }

  const wName = displayCandidateName(winner, lang);
  if (!unnieKey) {
    return lang === 'en'
      ? `Clear match on ${wName} based on your criteria.`
      : `설정한 기준과 피부 기록 기준으로 ${wName} 쪽이 가장 잘 맞아요.`;
  }

  switch (unnieKey) {
    case 'mina':
      return lang === 'en'
        ? `${mbtiTag}voice: ${wName} clears your ingredient checks cleanly.`
        : `성분 리스크부터 걸러봤을 때 ${wName} 쪽이 훨씬 마음 놓고 쓰기 좋아.`;
    case 'yuna':
      return lang === 'en'
        ? `${mbtiTag}voice: Swatch ${wName} once on the back of your hand—you’ll love the finish!`
        : `손등에 한번 톡 올려보면 ${wName} 특유의 마무리감이 훨씬 맘에 들 거야!`;
    case 'sora':
      return lang === 'en'
        ? `${mbtiTag}voice: ${wName} gives you the smartest value inside your budget.`
        : `가격이랑 용량 따져봐도 ${wName} 쪽이 오늘 가장 알뜰한 선택이야.`;
    case 'hana':
    default:
      return lang === 'en'
        ? `${mbtiTag}voice: Skip the second-guessing—${wName} is the cleanest pick.`
        : `이것저것 더 고민할 필요 없이 ${wName} 하나만 담으면 딱 깔끔해.`;
  }
}

export function evaluateDecisionRecommendation(params: {
  candidates: ProductCandidate[];
  userProfile: UserAvatarProfile;
  todayPreferences?: TodayPreferences;
  testerTags?: string[];
  q2Concerns?: string[];
  unnie: UnniePersona;
  unnieKey: UnnieKey | null;
  mbti: string | null;
  lang: Lang;
}): DecisionRecommendationResult {
  const {
    candidates,
    userProfile,
    todayPreferences,
    testerTags = [],
    q2Concerns = [],
    unnie,
    unnieKey,
    mbti,
    lang,
  } = params;

  const prefs = resolveEffectivePreferences(
    userProfile.shoppingPreferences,
    todayPreferences,
    userProfile
  );
  const userGoals = getUserSkinGoalSet(prefs, userProfile);

  const validPrices = candidates
    .map((c) => c.price)
    .filter((p): p is number => typeof p === 'number' && Number.isFinite(p) && p > 0);
  const minPrice = validPrices.length ? Math.min(...validPrices) : null;
  const maxPrice = validPrices.length ? Math.max(...validPrices) : null;

  const badPouchText = userProfile.pouchItems
    .filter((i) => i.reaction === 'bad')
    .map((i) => [i.name, i.reason, ...(i.keySignals || []), ...(i.keySignalsEn || [])].join(' '))
    .join(' ');
  const lovePouchText = userProfile.pouchItems
    .filter((i) => i.reaction === 'love')
    .map((i) => [i.name, i.reason, ...(i.keySignals || []), ...(i.keySignalsEn || [])].join(' '))
    .join(' ');

  const evaluatedCandidates: EvaluatedCandidate[] = candidates.map((c) => {
    const disqualificationReasons: string[] = [];
    const unverifiedReasons: string[] = [];

    const hasPrice = typeof c.price === 'number' && Number.isFinite(c.price) && c.price > 0;
    let budgetStatus: EvaluatedCandidate['budgetStatus'] = 'not_capped';

    if (!hasPrice) {
      budgetStatus = 'missing_price';
      if (prefs.budgetCap != null && prefs.budgetStrictness === 'hard_limit') {
        unverifiedReasons.push(
          lang === 'en'
            ? `Price is missing; cannot verify against your ${formatKrw(prefs.budgetCap, lang)} hard limit.`
            : `가격 정보가 없어 ${formatKrw(prefs.budgetCap, lang)} 이하 조건을 확인할 수 없습니다.`
        );
      }
    } else if (prefs.budgetCap != null) {
      if (c.price! > prefs.budgetCap) {
        budgetStatus = 'over_cap';
        if (prefs.budgetStrictness === 'hard_limit') {
          disqualificationReasons.push(
            lang === 'en'
              ? `Exceeds hard budget cap (${formatKrw(c.price!, lang)} > ${formatKrw(prefs.budgetCap, lang)}).`
              : `설정된 절대 예산 초과 (${formatKrw(c.price!, lang)} > ${formatKrw(prefs.budgetCap, lang)}).`
          );
        }
      } else {
        budgetStatus = 'within_cap';
      }
    }

    const rawIngredients = Array.from(
      new Set([...(c.keyIngredients || []), ...(c.keyIngredientsEn || [])])
    ).filter(Boolean);
    const displayIngredients =
      lang === 'en' && c.keyIngredientsEn?.length
        ? c.keyIngredientsEn
        : c.keyIngredients?.length
        ? c.keyIngredients
        : c.keyIngredientsEn || [];

    const hasIngredientList = rawIngredients.length > 0;
    const matchedAvoidIngredients: string[] = [];
    const matchedPreferredIngredients: string[] = [];

    if (hasIngredientList) {
      for (const avoidTerm of prefs.avoidedIngredients) {
        if (
          rawIngredients.some((ing) => termsMatch(ing, avoidTerm)) ||
          termsMatch(c.hazardNote || '', avoidTerm) ||
          termsMatch(c.hazardNoteEn || '', avoidTerm)
        ) {
          matchedAvoidIngredients.push(avoidTerm);
        }
      }
      for (const prefTerm of prefs.preferredIngredients) {
        if (rawIngredients.some((ing) => termsMatch(ing, prefTerm))) {
          matchedPreferredIngredients.push(localizeTerm(prefTerm, lang));
        }
      }
    }

    let ingredientStatus: EvaluatedCandidate['ingredientStatus'] = 'clear';
    if (!hasIngredientList) {
      ingredientStatus = 'missing_list';
      if (prefs.ingredientAvoidMode === 'must_avoid' && prefs.avoidedIngredients.length > 0) {
        unverifiedReasons.push(
          lang === 'en'
            ? `Ingredient list is missing; cannot verify it is free of: ${prefs.avoidedIngredients
                .slice(0, 3)
                .map((x) => localizeTerm(x, lang))
                .join(', ')}.`
            : `전성분 정보가 없어 제외 성분(${prefs.avoidedIngredients
                .slice(0, 3)
                .map((x) => localizeTerm(x, lang))
                .join(', ')}) 포함 여부를 확인할 수 없습니다.`
        );
      }
    } else if (matchedAvoidIngredients.length > 0) {
      if (prefs.ingredientAvoidMode === 'must_avoid') {
        ingredientStatus = 'must_avoid_hit';
        disqualificationReasons.push(
          lang === 'en'
            ? `Contains must-avoid ingredient: ${matchedAvoidIngredients
                .map((x) => localizeTerm(x, lang))
                .join(', ')}.`
            : `반드시 제외할 성분 포함: ${matchedAvoidIngredients
                .map((x) => localizeTerm(x, lang))
                .join(', ')}.`
        );
      } else {
        ingredientStatus = 'prefer_avoid_hit';
      }
    }

    // Also check bad pouch overlap softly unless already caught by must_avoid
    const pouchNegative =
      c.hazard ||
      rawIngredients.some((ing) => termsMatch(badPouchText, ing));
    const pouchPositive =
      !pouchNegative && rawIngredients.some((ing) => termsMatch(lovePouchText, ing));
    const pouchSignal: EvaluatedCandidate['pouchSignal'] = pouchNegative
      ? 'negative'
      : pouchPositive
      ? 'positive'
      : 'neutral';

    // Match skin goals against candidate description + ingredients
    const candidateBlob = [
      c.contrast,
      c.contrastEn,
      c.hazardNote,
      c.hazardNoteEn,
      ...rawIngredients,
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();

    const matchedGoals = userGoals.filter((goal) =>
      getGoalKeywords(goal).some((kw) => candidateBlob.includes(kw.toLowerCase()))
    );

    // Reviews evaluation (ONLY if factual review data is present)
    const rev = c.reviews;
    const hasReviews = Boolean(
      rev &&
        (rev.rating != null ||
          rev.reviewCount != null ||
          rev.similarSkinPositiveRate != null ||
          rev.similarSkinNote ||
          rev.similarSkinNoteEn)
    );
    const reviewStatus: EvaluatedCandidate['reviewStatus'] = hasReviews ? 'available' : 'missing';
    let similarSkinHighlight: string | undefined;
    if (rev) {
      const note =
        lang === 'en' && rev.similarSkinNoteEn
          ? rev.similarSkinNoteEn
          : rev.similarSkinNote;
      const concernsOverlap =
        rev.matchingConcerns?.some((g) => userGoals.includes(g)) ?? false;
      if (rev.similarSkinPositiveRate != null) {
        similarSkinHighlight =
          lang === 'en'
            ? `${rev.similarSkinPositiveRate}% positive from similar skin${note ? ` (${note})` : ''}`
            : `비슷한 피부 긍정 ${rev.similarSkinPositiveRate}%${note ? ` (${note})` : ''}`;
      } else if (note) {
        similarSkinHighlight = note;
      } else if (concernsOverlap) {
        similarSkinHighlight =
          lang === 'en' ? 'Matches your skin concern reviews' : '유사 피부 고민 후기 일치';
      }
    }

    // Calculate flexible preference score (NEVER uses MBTI or Eonni)
    let score = 50;

    const priceWeight = prefs.priorities.includes('price') ? 2.2 : 1.0;
    const reviewWeightBase =
      prefs.reviewImportance === 'very_important'
        ? 2.0
        : prefs.reviewImportance === 'helpful'
        ? 1.15
        : 0.4;
    const reviewWeight = prefs.priorities.includes('reviews')
      ? reviewWeightBase * 1.6
      : reviewWeightBase;
    const ingredientWeight = prefs.priorities.includes('ingredients') ? 2.1 : 1.1;
    const fitWeight = prefs.priorities.includes('skin_routine_fit') ? 2.2 : 1.2;

    // 1. Price & flexible budget scoring
    if (hasPrice) {
      if (minPrice != null && maxPrice != null && maxPrice > minPrice) {
        const normalizedCheap = (maxPrice - c.price!) / (maxPrice - minPrice);
        score += normalizedCheap * 14 * priceWeight;
      }
      const unitNum = parseUnitPriceNumber(c.pricePerUnit);
      if (unitNum != null) {
        score += Math.max(0, 4000 - unitNum) / 400 * priceWeight;
      }
      if (prefs.budgetCap != null && budgetStatus === 'over_cap') {
        // Flexible budget penalty
        const overRatio = (c.price! - prefs.budgetCap) / Math.max(prefs.budgetCap, 1);
        score -= (14 + overRatio * 20) * priceWeight;
      } else if (prefs.budgetCap != null && budgetStatus === 'within_cap') {
        score += 6 * priceWeight;
      }
      if (prefs.budgetMin != null && c.price! < prefs.budgetMin) {
        score -= 4;
      }
    }

    // 2. Review scoring (similar-skin reviews weighted 2x over general rating)
    if (hasReviews && rev) {
      if (rev.rating != null) {
        score += ((rev.rating - 3.5) * 6) * reviewWeight;
      }
      if (rev.similarSkinPositiveRate != null) {
        const simBonus = ((rev.similarSkinPositiveRate - 60) / 10) * 5;
        const concernMultiplier = rev.matchingConcerns?.some((g) => userGoals.includes(g))
          ? 2.0
          : 1.5;
        score += simBonus * concernMultiplier * reviewWeight;
      } else if (rev.matchingConcerns?.some((g) => userGoals.includes(g))) {
        score += 10 * reviewWeight;
      }
    }

    // 3. Ingredient scoring
    if (hasIngredientList) {
      score += matchedPreferredIngredients.length * 7 * ingredientWeight;
      if (ingredientStatus === 'prefer_avoid_hit') {
        score -= matchedAvoidIngredients.length * 14 * ingredientWeight;
      }
    } else {
      score -= 4 * ingredientWeight;
    }

    // 4. Skin & routine fit + pouch memory + tester tags + today's Q2 concerns
    score += matchedGoals.length * 8 * fitWeight;
    if (pouchSignal === 'positive') score += 8 * fitWeight;
    if (pouchSignal === 'negative') score -= 10 * fitWeight;

    for (const tag of testerTags) {
      const lowerTag = tag.toLowerCase();
      if (/끈적|sticky|밝음|bright|어두움|dark|백탁|white cast|진함|bold|연함|sheer/.test(lowerTag)) {
        if (candidateBlob.includes(lowerTag)) score -= 4;
      }
      if (/촉촉|hydrat|가벼움|light|매트|matte|광채|glow|밀착|톤 맞음|good shade/.test(lowerTag)) {
        if (candidateBlob.includes(lowerTag) || (/촉촉|hydrat/.test(lowerTag) && /수분|촉촉|hydrat|dewy/.test(candidateBlob))) {
          score += 5;
        }
      }
    }

    if (q2Concerns.some((q) => /트러블|뒤집힘|breakout|irritat/i.test(q))) {
      if (pouchSignal === 'negative' || ingredientStatus === 'prefer_avoid_hit') score -= 8;
      if (!c.hazard && matchedGoals.includes('gentle_routine')) score += 6;
    }
    if (q2Concerns.some((q) => /가격|가성비|price|value/i.test(q)) && hasPrice && minPrice === c.price) {
      score += 6;
    }

    const status: CandidateConstraintStatus =
      disqualificationReasons.length > 0
        ? 'disqualified'
        : unverifiedReasons.length > 0
        ? 'unverified'
        : 'eligible';

    // Build aligned comparison row strings
    const priceLine = hasPrice
      ? `${formatKrw(c.price!, lang)}${c.pricePerUnit ? ` · ${lang === 'en' && c.pricePerUnitEn ? c.pricePerUnitEn : c.pricePerUnit}` : ''}`
      : lang === 'en'
      ? 'Price not listed'
      : '가격 정보 없음';
    const priceBadge =
      budgetStatus === 'over_cap'
        ? prefs.budgetStrictness === 'hard_limit'
          ? lang === 'en'
            ? 'Over hard cap'
            : '예산 초과(제외)'
          : lang === 'en'
          ? 'Above target'
          : '예산 상회'
        : budgetStatus === 'within_cap'
        ? lang === 'en'
          ? 'Within budget'
          : '예산 충족'
        : budgetStatus === 'missing_price' &&
          prefs.budgetCap != null &&
          prefs.budgetStrictness === 'hard_limit'
        ? lang === 'en'
          ? 'Unverified cap'
          : '가격 미확인'
        : undefined;

    let reviewsLine = lang === 'en' ? 'No verified review data' : '검증된 리뷰 데이터 없음';
    let reviewsBadge: string | undefined;
    if (hasReviews && rev) {
      const baseParts: string[] = [];
      if (rev.rating != null) {
        baseParts.push(
          `${rev.rating.toFixed(1)}★${
            rev.reviewCount != null ? ` (${rev.reviewCount.toLocaleString()})` : ''
          }`
        );
      }
      if (similarSkinHighlight) {
        baseParts.push(similarSkinHighlight);
      }
      reviewsLine = baseParts.join(' · ');
      if (rev.similarSkinPositiveRate != null || rev.matchingConcerns?.some((g) => userGoals.includes(g))) {
        reviewsBadge =
          lang === 'en' ? 'Similar-skin weighted' : '유사 피부 후기 가중';
      }
    }

    const ingredientsLine = hasIngredientList
      ? displayIngredients.join(', ')
      : lang === 'en'
      ? 'Ingredient list missing'
      : '전성분 정보 없음';
    const ingredientsBadge =
      ingredientStatus === 'must_avoid_hit'
        ? lang === 'en'
          ? 'Must-avoid hit'
          : '제외 성분 포함'
        : ingredientStatus === 'missing_list' &&
          prefs.ingredientAvoidMode === 'must_avoid' &&
          prefs.avoidedIngredients.length > 0
        ? lang === 'en'
          ? 'Unverified'
          : '미확인 (주의)'
        : ingredientStatus === 'prefer_avoid_hit'
        ? lang === 'en'
          ? 'Prefer-avoid note'
          : '회피 성분 주의'
        : matchedPreferredIngredients.length > 0
        ? lang === 'en'
          ? 'Preferred match'
          : '선호 성분 포함'
        : hasIngredientList
        ? lang === 'en'
          ? 'Checked'
          : '성분 확인'
        : lang === 'en'
        ? 'Unlisted'
        : '정보 없음';

    let skinFitLine: string;
    let skinFitBadge: string | undefined;
    if (ingredientStatus === 'missing_list' && prefs.ingredientAvoidMode === 'must_avoid' && prefs.avoidedIngredients.length > 0) {
      skinFitLine =
        lang === 'en'
          ? 'Cannot confirm skin fit without full ingredients.'
          : '성분 목록이 없어 피부 적합 여부를 확정할 수 없습니다.';
      skinFitBadge = lang === 'en' ? 'Unverified' : '미확인';
    } else if (matchedGoals.length > 0) {
      skinFitLine = `${matchedGoals.map((g) => displayGoalLabel(g, lang)).join(' · ')} — ${
        lang === 'en' && c.contrastEn ? c.contrastEn : c.contrast
      }`;
      skinFitBadge = lang === 'en' ? 'Goal match' : '피부 목표 일치';
    } else {
      skinFitLine = lang === 'en' && c.contrastEn ? c.contrastEn : c.contrast;
      if (pouchSignal === 'negative') {
        skinFitBadge = lang === 'en' ? 'Pouch caution' : '파우치 주의';
      } else if (pouchSignal === 'positive') {
        skinFitBadge = lang === 'en' ? 'Routine match' : '파우치 궁합';
      }
    }

    return {
      candidate: c,
      status,
      score,
      budgetStatus,
      ingredientStatus,
      reviewStatus,
      matchedAvoidIngredients,
      matchedPreferredIngredients,
      matchedGoals,
      similarSkinHighlight,
      pouchSignal,
      disqualificationReasons,
      unverifiedReasons,
      rowSummary: {
        priceLine,
        priceBadge,
        reviewsLine,
        reviewsBadge,
        ingredientsLine,
        ingredientsBadge,
        skinFitLine,
        skinFitBadge,
      },
    };
  });

  const eligibleList = evaluatedCandidates
    .filter((e) => e.status === 'eligible')
    .sort((a, b) => b.score - a.score);
  const unverifiedList = evaluatedCandidates.filter((e) => e.status === 'unverified');
  const disqualifiedList = evaluatedCandidates.filter((e) => e.status === 'disqualified');

  // Case A: At least one eligible verified winner
  if (eligibleList.length > 0) {
    const winnerEval = eligibleList[0];
    const winner = winnerEval.candidate;
    const otherEvaluated = evaluatedCandidates
      .filter((e) => e.candidate.id !== winner.id)
      .sort((a, b) => b.score - a.score);
    const runnerUpEval = otherEvaluated[0] || null;
    const runnerUp = runnerUpEval?.candidate || null;

    const whyItFits: string[] = [];

    // Reason 1: Hard constraint / priority alignment
    if (prefs.priorities.includes('price') && winner.price != null) {
      if (runnerUp && runnerUp.price != null && winner.price < runnerUp.price) {
        whyItFits.push(
          lang === 'en'
            ? `Lower price at ${formatKrw(winner.price, lang)} (saves ${formatKrw(
                runnerUp.price - winner.price,
                lang
              )} vs ${displayCandidateName(runnerUp, lang)}).`
            : `${formatKrw(winner.price, lang)}로 ${displayCandidateName(runnerUp, lang)}보다 ${formatKrw(
                runnerUp.price - winner.price,
                lang
              )} 더 합리적이에요.`
        );
      } else if (prefs.budgetCap != null && winnerEval.budgetStatus === 'within_cap') {
        whyItFits.push(
          lang === 'en'
            ? `Stays inside your ${formatKrw(prefs.budgetCap, lang)} cap at ${formatKrw(winner.price, lang)}.`
            : `설정한 ${formatKrw(prefs.budgetCap, lang)} 예산 안쪽(${formatKrw(winner.price, lang)})에 맞아요.`
        );
      }
    }

    if (
      whyItFits.length < 2 &&
      winnerEval.matchedPreferredIngredients.length > 0
    ) {
      whyItFits.push(
        lang === 'en'
          ? `Includes preferred ingredients (${winnerEval.matchedPreferredIngredients
              .slice(0, 2)
              .join(', ')}) with no avoided irritants.`
          : `선호 성분(${winnerEval.matchedPreferredIngredients
              .slice(0, 2)
              .join(', ')})이 들어있고 피해야 할 성분은 비켜갔어요.`
      );
    }

    if (whyItFits.length < 2 && winnerEval.matchedGoals.length > 0) {
      whyItFits.push(
        lang === 'en'
          ? `Fits your ${winnerEval.matchedGoals
              .slice(0, 2)
              .map((g) => displayGoalLabel(g, lang))
              .join(' & ')} goal: ${
              winner.contrastEn || winner.contrast
            }.`
          : `${winnerEval.matchedGoals
              .slice(0, 2)
              .map((g) => displayGoalLabel(g, lang))
              .join('·')} 목표에 맞는 포뮬러(${winner.contrast})예요.`
      );
    }

    if (whyItFits.length < 2 && winnerEval.similarSkinHighlight) {
      whyItFits.push(
        lang === 'en'
          ? `Similar-skin reviews back this up (${winnerEval.similarSkinHighlight}).`
          : `비슷한 피부 고민 리뷰(${winnerEval.similarSkinHighlight})가 뒷받침해 줘요.`
      );
    }

    if (whyItFits.length < 2 && disqualifiedList.length > 0) {
      const dq = disqualifiedList[0];
      whyItFits.push(
        lang === 'en'
          ? `${displayCandidateName(dq.candidate, lang)} was ruled out (${dq.disqualificationReasons[0]}).`
          : `${displayCandidateName(dq.candidate, lang)}은(는) 기준 미충족(${dq.disqualificationReasons[0]})으로 제외되었어요.`
      );
    }

    if (whyItFits.length === 0) {
      whyItFits.push(
        lang === 'en'
          ? `${winner.contrastEn || winner.contrast} matches your routine best among these options.`
          : `${winner.contrast} 특성이 비교 후보 중 가장 무난하게 잘 맞아요.`
      );
    }

    // Build 1 visible trade-off ("What you're giving up")
    let tradeOff: string;
    if (winnerEval.budgetStatus === 'over_cap' && prefs.budgetCap != null) {
      tradeOff =
        lang === 'en'
          ? `At ${formatKrw(winner.price!, lang)}, it goes ${formatKrw(
              winner.price! - prefs.budgetCap,
              lang
            )} above your flexible target.`
          : `유연 예산 기준보다 ${formatKrw(winner.price! - prefs.budgetCap, lang)} 더 높아요 (${formatKrw(winner.price!, lang)}).`;
    } else if (winnerEval.ingredientStatus === 'prefer_avoid_hit') {
      tradeOff =
        lang === 'en'
          ? `Contains ${winnerEval.matchedAvoidIngredients
              .map((x) => localizeTerm(x, lang))
              .join(', ')} (marked prefer to avoid)—patch-test first.`
          : `가급적 피하고 싶은 성분(${winnerEval.matchedAvoidIngredients
              .map((x) => localizeTerm(x, lang))
              .join(', ')})이 포함돼 테스트가 필요해요.`;
    } else if (
      runnerUp &&
      runnerUp.price != null &&
      winner.price != null &&
      winner.price > runnerUp.price &&
      runnerUpEval?.status === 'eligible'
    ) {
      tradeOff =
        lang === 'en'
          ? `Costs ${formatKrw(winner.price - runnerUp.price, lang)} more than ${displayCandidateName(
              runnerUp,
              lang
            )}.`
          : `${displayCandidateName(runnerUp, lang)}보다 ${formatKrw(
              winner.price - runnerUp.price,
              lang
            )} 더 비싸요.`;
    } else if (runnerUp && runnerUpEval?.status === 'eligible') {
      const runnerContrast =
        lang === 'en' && runnerUp.contrastEn ? runnerUp.contrastEn : runnerUp.contrast;
      tradeOff =
        lang === 'en'
          ? `You skip ${displayCandidateName(runnerUp, lang)}’s strength (${runnerContrast}).`
          : `${displayCandidateName(runnerUp, lang)}의 장점(${runnerContrast})은 양보해야 해요.`;
    } else if (winnerEval.reviewStatus === 'missing') {
      tradeOff =
        lang === 'en'
          ? `Verified review counts aren't listed here—check recent Olive Young reviews if you want extra reassurance.`
          : `이 비교표에는 검증된 리뷰 수치가 없어 매장·앱의 최근 피부타입 후기를 함께 보면 더 안전해요.`;
    } else {
      tradeOff =
        lang === 'en' && winner.hazardNoteEn
          ? winner.hazardNoteEn
          : winner.hazardNote;
    }

    const whatToCheck: string[] = [];
    if (winnerEval.reviewStatus === 'missing') {
      whatToCheck.push(
        lang === 'en'
          ? 'Check verified reviews from your skin type in store/app if needed.'
          : '필요 시 올리브영 앱에서 내 피부타입 후기를 추가로 확인하세요.'
      );
    }
    if (winnerEval.ingredientStatus === 'missing_list') {
      whatToCheck.push(
        lang === 'en'
          ? 'Full ingredient list was not provided—confirm the Korean label on the box.'
          : '전성분 전체가 표시되지 않아 박스 뒷면 성분표를 한 번 더 확인하세요.'
      );
    }

    const headline =
      lang === 'en'
        ? `Pick ${displayCandidateName(winner, lang)}`
        : `${displayCandidateName(winner, lang)} 추천`;

    return {
      verdictStatus: 'clear_winner',
      winnerId: winner.id,
      winnerCandidate: winner,
      runnerUpCandidate: runnerUp,
      headline,
      whyItFits: whyItFits.slice(0, 2),
      tradeOff,
      whatToCheck,
      eonniOneLiner: buildEonniCommentary({
        verdictStatus: 'clear_winner',
        winner,
        unnie,
        unnieKey,
        mbti,
        lang,
        whatToCheck,
      }),
      effectivePreferences: prefs,
      evaluatedCandidates,
    };
  }

  // Case B: No clear winner because remaining candidates are unverified OR all disqualified
  const hasUnverified = unverifiedList.length > 0;
  const verdictStatus = hasUnverified ? 'needs_verification' : 'no_match';

  const whyItFits: string[] = [];
  for (const dq of disqualifiedList.slice(0, 2)) {
    whyItFits.push(
      lang === 'en'
        ? `${displayCandidateName(dq.candidate, lang)}: ${dq.disqualificationReasons[0]}`
        : `${displayCandidateName(dq.candidate, lang)}: ${dq.disqualificationReasons[0]}`
    );
  }
  for (const uv of unverifiedList.slice(0, Math.max(0, 2 - whyItFits.length))) {
    whyItFits.push(
      lang === 'en'
        ? `${displayCandidateName(uv.candidate, lang)}: Marked unverified (${uv.unverifiedReasons[0]})`
        : `${displayCandidateName(uv.candidate, lang)}: 미확인 (${uv.unverifiedReasons[0]})`
    );
  }

  const whatToCheck: string[] = [];
  if (evaluatedCandidates.some((e) => e.ingredientStatus === 'missing_list') && prefs.ingredientAvoidMode === 'must_avoid') {
    whatToCheck.push(
      lang === 'en'
        ? `Check the physical Korean ingredient list (전성분) on the box for: ${prefs.avoidedIngredients
            .map((x) => localizeTerm(x, lang))
            .join(', ')}.`
        : `제품 박스 뒷면 전성분표에서 반드시 제외할 성분(${prefs.avoidedIngredients
            .map((x) => localizeTerm(x, lang))
            .join(', ')}) 유무를 직접 확인하세요.`
    );
  }
  if (evaluatedCandidates.some((e) => e.budgetStatus === 'missing_price') && prefs.budgetCap != null) {
    whatToCheck.push(
      lang === 'en'
        ? `Check the shelf price tag to confirm it is ${formatKrw(prefs.budgetCap, lang)} or under.`
        : `매대 가격표에서 ${formatKrw(prefs.budgetCap, lang)} 이하인지 확인하세요.`
    );
  }
  if (evaluatedCandidates.every((e) => e.status === 'disqualified') && prefs.budgetCap != null) {
    whatToCheck.push(
      lang === 'en'
        ? `Check if an Olive Young promo/refill drops one under ${formatKrw(prefs.budgetCap, lang)}, or switch Today’s budget to Flexible.`
        : `세일/단품 가격이 ${formatKrw(prefs.budgetCap, lang)} 이하인지 보거나 '오늘의 기준'에서 예산을 유연하게 조정해 보세요.`
    );
  }
  if (
    evaluatedCandidates.every((e) => e.ingredientStatus === 'must_avoid_hit')
  ) {
    whatToCheck.push(
      lang === 'en'
        ? 'Look for an essential-oil-free / fragrance-free sensitive-skin alternative on the shelf.'
        : '매대에서 무향·에센셜 오일 프리 민감성 전용 라인으로 다른 후보를 찾아보세요.'
    );
  }

  const headline = hasUnverified
    ? lang === 'en'
      ? 'No confirmed pick — Missing Details to Verify'
      : '확정 추천 없음 — 확인이 필요한 정보가 있어요'
    : lang === 'en'
    ? 'No confirmed pick — Constraints Not Met'
    : '확정 추천 없음 — 필수 조건에 맞는 제품이 없어요';

  const tradeOff = hasUnverified
    ? lang === 'en'
      ? 'Buying without checking missing label/price details risks breaking your hard constraints.'
      : '누락된 성분·가격 정보를 확인하지 않고 구매하면 필수 조건과 어긋날 수 있어요.'
    : lang === 'en'
    ? `Strict limits (${displayBudgetLabel(prefs, lang)}${
        prefs.ingredientAvoidMode === 'must_avoid' && prefs.avoidedIngredients.length
          ? ` · Must avoid ${prefs.avoidedIngredients.slice(0, 2).map((x) => localizeTerm(x, lang)).join(', ')}`
          : ''
      }) eliminated every option in this set.`
    : `필수 제약(${displayBudgetLabel(prefs, lang)}${
        prefs.ingredientAvoidMode === 'must_avoid' && prefs.avoidedIngredients.length
          ? ` · 절대 제외 ${prefs.avoidedIngredients.slice(0, 2).map((x) => localizeTerm(x, lang)).join(', ')}`
          : ''
      })을 모두 만족하는 후보가 없습니다.`;

  return {
    verdictStatus,
    winnerId: null,
    winnerCandidate: null,
    runnerUpCandidate: null,
    headline,
    whyItFits,
    tradeOff,
    whatToCheck,
    eonniOneLiner: buildEonniCommentary({
      verdictStatus,
      winner: null,
      unnie,
      unnieKey,
      mbti,
      lang,
      whatToCheck,
    }),
    effectivePreferences: prefs,
    evaluatedCandidates,
  };
}

export function formatPriorityChipLabel(p: DecisionPriority, lang: Lang): string {
  return displayPriorityLabel(p, lang);
}
