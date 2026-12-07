export type Lang = 'ko' | 'en';
export type UnnieKey = 'mina' | 'yuna' | 'sora' | 'hana';

export interface UnniePersona {
  id: UnnieKey;
  name: string;
  nameEn: string;
  role: string;
  roleEn: string;
  themeColor: string;
  accentColor: string;
  lightBg: string;
  lightBorder: string;
  mbtiGroup: string;
  focus: string;
  focusEn: string;
  sampleLine: string;
  dialogue: string;
  dialogueEn: string;
  wrapUp: string;
  wrapUpEn: string;
}

export interface MbtiInfo {
  unnie: UnnieKey;
  title: string;
  titleEn: string;
  matchReason: string;
  matchReasonEn: string;
}

export interface ProductReviewInfo {
  rating?: number;
  reviewCount?: number;
  similarSkinPositiveRate?: number;
  similarSkinNote?: string;
  similarSkinNoteEn?: string;
  matchingConcerns?: SkinGoal[];
}

export type ProductEntrySource = 'preset' | 'manual' | 'photo_scan';

export interface ProductCandidate {
  id: string;
  name: string;
  nameEn?: string;
  brand: string;
  brandEn?: string;
  variant?: string;
  variantEn?: string;
  entrySource?: ProductEntrySource;
  catalogSource?:
    | 'preset'
    | 'olive_young_reference'
    | 'imported_catalog'
    | 'vision_detected';
  catalogId?: string;
  price?: number | null;
  spec?: string;
  specEn?: string;
  pricePerUnit?: string;
  pricePerUnitEn?: string;
  contrast: string;
  contrastEn?: string;
  keyIngredients?: string[];
  keyIngredientsEn?: string[];
  reviews?: ProductReviewInfo;
  imageUrl?: string;
  hazard: boolean;
  hazardNote: string;
  hazardNoteEn?: string;
  altTip: string;
  altTipEn?: string;
}

export interface PouchItem {
  id: number;
  name: string;
  nameEn?: string;
  variant?: string;
  variantEn?: string;
  entrySource?: ProductEntrySource;
  status: string;
  statusEn?: string;
  reaction: 'love' | 'bad';
  reason: string;
  reasonEn?: string;
  store: string;
  storeEn?: string;
  rating?: number;
  repurchase?: 'yes' | 'maybe' | 'no';
  quickTags?: string[];
  keySignals?: string[];
  keySignalsEn?: string[];
  aiMemoryNote?: string;
  aiMemoryNoteEn?: string;
}

export type DecisionPriority =
  | 'price'
  | 'reviews'
  | 'ingredients'
  | 'skin_routine_fit';

export type BudgetRange =
  | 'under_15000'
  | '15000_30000'
  | '30000_50000'
  | 'over_50000'
  | 'no_fixed';

export type BudgetStrictness = 'hard_limit' | 'flexible';

export type ReviewImportance = 'not_much' | 'helpful' | 'very_important';

export type IngredientAvoidMode =
  | 'prefer_to_avoid'
  | 'must_avoid'
  | 'none_not_sure';

export type SkinGoal =
  | 'hydration'
  | 'oil_control'
  | 'gentle_routine'
  | 'soothing_redness'
  | 'brightening_tone'
  | 'pore_barrier';

export interface ShoppingPreferences {
  priorities?: DecisionPriority[];
  budgetRange?: BudgetRange;
  budgetStrictness?: BudgetStrictness;
  customBudgetCap?: number;
  reviewImportance?: ReviewImportance;
  ingredientAvoidMode?: IngredientAvoidMode;
  preferredIngredients?: string[];
  avoidedIngredients?: string[];
  skinGoals?: SkinGoal[];
}

export interface TodayPreferences {
  priority?: DecisionPriority | null;
  budgetCap?: number | null;
  budgetRange?: BudgetRange | null;
  budgetStrictness?: BudgetStrictness | null;
  ingredientAvoidMode?: IngredientAvoidMode | null;
  extraAvoidIngredient?: string | null;
}

export interface UserAvatarProfile {
  nickname: string;
  nicknameEn?: string;
  level: number;
  skinProfile: string;
  skinProfileEn?: string;
  skinAnalysis?: string;
  recommendedIngredients: string[];
  recommendedIngredientsEn?: string[];
  avoidIngredients: string[];
  avoidIngredientsEn?: string[];
  personalColor: string;
  makeupMood: string;
  badges: string[];
  badgesEn?: string[];
  pouchItems: PouchItem[];
  shoppingPreferences?: ShoppingPreferences;
}

export const DECISION_PRIORITY_OPTIONS: Array<{
  value: DecisionPriority;
  ko: string;
  en: string;
}> = [
  { value: 'price', ko: '가격 · 가성비', en: 'Price' },
  { value: 'reviews', ko: '후기 · 평점', en: 'Reviews' },
  { value: 'ingredients', ko: '성분', en: 'Ingredients' },
  {
    value: 'skin_routine_fit',
    ko: '내 피부·루틴 궁합',
    en: 'Fit for my skin & routine',
  },
];

export const BUDGET_RANGE_OPTIONS: Array<{
  value: BudgetRange;
  ko: string;
  en: string;
}> = [
  { value: 'under_15000', ko: '15,000원 이하', en: 'Under ₩15,000' },
  { value: '15000_30000', ko: '15,000~30,000원', en: '₩15,000–₩30,000' },
  { value: '30000_50000', ko: '30,000~50,000원', en: '₩30,000–₩50,000' },
  { value: 'over_50000', ko: '50,000원 이상', en: '₩50,000+' },
  { value: 'no_fixed', ko: '정해진 예산 없음', en: 'No fixed budget' },
];

export const BUDGET_STRICTNESS_OPTIONS: Array<{
  value: BudgetStrictness;
  ko: string;
  en: string;
}> = [
  { value: 'hard_limit', ko: '절대 초과 불가 (엄격)', en: 'Hard limit' },
  { value: 'flexible', ko: '유연하게 조정 가능', en: 'Flexible' },
];

export const REVIEW_IMPORTANCE_OPTIONS: Array<{
  value: ReviewImportance;
  ko: string;
  en: string;
}> = [
  { value: 'not_much', ko: '크게 안 중요함', en: 'Not much' },
  { value: 'helpful', ko: '참고하는 편', en: 'Helpful' },
  { value: 'very_important', ko: '매우 중요함', en: 'Very important' },
];

export const INGREDIENT_AVOID_MODE_OPTIONS: Array<{
  value: IngredientAvoidMode;
  ko: string;
  en: string;
}> = [
  { value: 'prefer_to_avoid', ko: '가능하면 피하고 싶음', en: 'Prefer to avoid' },
  { value: 'must_avoid', ko: '반드시 제외해야 함', en: 'Must avoid' },
  { value: 'none_not_sure', ko: '없음 / 잘 모름', en: 'None / Not sure' },
];

export const SKIN_GOAL_OPTIONS: Array<{
  value: SkinGoal;
  ko: string;
  en: string;
}> = [
  { value: 'hydration', ko: '수분 · 속보습', en: 'Hydration' },
  { value: 'oil_control', ko: '유분 · 피지 조절', en: 'Oil control' },
  { value: 'gentle_routine', ko: '저자극 · 순한 루틴', en: 'Gentle routine' },
  { value: 'soothing_redness', ko: '진정 · 붉은기 케어', en: 'Soothing & redness' },
  { value: 'brightening_tone', ko: '톤업 · 잡티 케어', en: 'Brightening & tone' },
  { value: 'pore_barrier', ko: '모공 · 장벽 강화', en: 'Pores & barrier' },
];

export const DEFAULT_NEUTRAL_UNNIE: UnniePersona = {
  id: 'hana',
  name: 'SisPick AI',
  nameEn: 'SisPick AI',
  role: '뷰티 쇼핑 도우미',
  roleEn: 'Beauty Shopping Guide',
  themeColor: '#2E1426',
  accentColor: '#1F4E79',
  lightBg: '#FAF6F0',
  lightBorder: '#DFD0CA',
  mbtiGroup: '',
  focus: '프로필 설정 없이도 지금 손에 든 화장품을 바로 비교해 드려요.',
  focusEn: 'Compare products right away—no profile setup required.',
  sampleLine: '지금 고민 중인 제품 2~3개를 골라주면 성분과 가성비를 바로 비교해 줄게.',
  dialogue:
    '반가워! 프로필을 따로 설정하지 않아도 지금 손에 든 화장품 바로 비교해 줄게.',
  dialogueEn:
    "Hi! You can compare products right away—no profile setup needed. Send a product name or photo anytime!",
  wrapUp: '비교 결과를 바탕으로 마음에 드는 제품을 파우치에 저장해 보세요.',
  wrapUpEn: 'Save your pick to your Pouch whenever you are ready.',
};

export const POUCH_QUICK_TAGS = [
  { id: 'longevity', ko: '지속력 좋음', en: 'Long-lasting' },
  { id: 'value', ko: '가성비 최고', en: 'Great Value' },
  { id: 'hydrating', ko: '촉촉·수분감', en: 'Deeply Hydrating' },
  { id: 'soothing', ko: '순하고 진정됨', en: 'Gentle & Soothing' },
  { id: 'adherence', ko: '밀착·피부결 좋음', en: 'Smooth Adherence' },
  { id: 'irritating', ko: '자극·트러블 남', en: 'Irritating / Breakouts' },
  { id: 'drying', ko: '건조·각질 부각', en: 'Drying / Flaky' },
  { id: 'oily', ko: '유분·번들거림', en: 'Greasy / Shiny' },
] as const;

export const REPURCHASE_OPTIONS = [
  { value: 'yes' as const, ko: '재구매 의향 있음', en: 'Will Repurchase' },
  { value: 'maybe' as const, ko: '고민 중', en: 'Maybe' },
  { value: 'no' as const, ko: '재구매 안 함', en: "Won't Repurchase" },
] as const;

export const PERSONAL_COLOR_OPTIONS = [
  { value: '봄 웜 (라이트/브라이트)', ko: '봄 웜 (라이트/브라이트)', en: 'Spring Warm (Light/Bright)' },
  { value: '여름 쿨 (라이트/뮤트)', ko: '여름 쿨 (라이트/뮤트)', en: 'Summer Cool (Light/Mute)' },
  { value: '가을 웜 (뮤트/딥)', ko: '가을 웜 (뮤트/딥)', en: 'Autumn Warm (Mute/Deep)' },
  { value: '겨울 쿨 (브라이트/딥)', ko: '겨울 쿨 (브라이트/딥)', en: 'Winter Cool (Bright/Deep)' },
  { value: '잘 모르겠음', ko: '잘 모르겠음', en: 'Not Sure Yet' },
] as const;

export const MAKEUP_MOOD_OPTIONS = [
  { value: '소프트 글로우', ko: '소프트 글로우', en: 'Soft Glow' },
  { value: '쿨 시크 매트', ko: '쿨 시크 매트', en: 'Cool Chic Matte' },
  { value: '꾸안꾸 내추럴', ko: '꾸안꾸 내추럴', en: 'Effortless Natural' },
  { value: '화려한 글램', ko: '화려한 글램', en: 'Bold Glam' },
] as const;

const COMMON_TERM_EN_MAP: Record<string, string> = {
  '뷰티 탐험가': 'Beauty Explorer',
  '수부지, 민감성, 가끔 뾰루지': 'Dehydrated-Oily, Sensitive, Occasional Breakouts',
  '판테놀': 'Panthenol',
  '저분자 히알루론산': 'Low-Molecular Hyaluronic Acid',
  '저분자히알루론산': 'Low-Molecular Hyaluronic Acid',
  '5D 복합 히알루론산': '5D Hyaluronic Acid',
  '블루히알루론산': 'Blue Hyaluronic Acid',
  '병풀추출물': 'Centella Asiatica Extract',
  '병풀': 'Centella',
  '어성초추출물': 'Heartleaf Extract',
  '자작나무수액': 'Birch Juice Sap',
  '나이아신아마이드': 'Niacinamide',
  '글리세린': 'Glycerin',
  '화이트트러플': 'White Truffle',
  '징크옥사이드': 'Zinc Oxide',
  '피크노제놀': 'Pycnogenol',
  '실리카파우더': 'Silica Powder',
  '스쿠알란': 'Squalane',
  '로터스추출물': 'Lotus Extract',
  '글로우오일': 'Glow Oil',
  '세라마이드': 'Ceramide',
  '세라마이드NP': 'Ceramide NP',
  '과일추출물': 'Fruit Extracts',
  '고광택폴리머': 'High-Gloss Polymer',
  '시어버터': 'Shea Butter',
  '소프트겔': 'Soft Gel Complex',
  '디메치콘': 'Dimethicone',
  '호호바오일': 'Jojoba Oil',
  '비타민E': 'Vitamin E',
  '고함량 비타민C': 'High-Potency Vitamin C',
  '시트러스 에센셜 오일': 'Citrus Essential Oil',
  '향료': 'Fragrance',
  '약산성': 'Low-pH',
  '인공 향료': 'Artificial Fragrance',
  '고농도 아스코빅애씨드': 'High-Potency Ascorbic Acid',
  '에센셜 오일': 'Essential Oils',
  '에센셜오일': 'Essential Oils',
  '공병 장인': 'Empty Bottle Pro',
  '성분 탐정': 'Ingredient Detective',
  '올리브영': 'Olive Young',
  '온라인몰': 'Online Store',
  '다이소': 'Daiso',
  '백화점': 'Dept. Store',
  '선크림': 'Sunscreen',
  '쿠션': 'Cushion',
  '틴트': 'Lip Tint',
  '다 씀 (재구매 의사)': 'Finished (Would Repurchase)',
  '사용 중': 'In Use',
  '방치 중': 'Set Aside',
  '사용 중 (만족)': 'In use (Loved)',
  '사용 중단': 'Stopped using',
  '방금 구매함': 'Just purchased',
  '촉촉함': 'Deep hydration without stickiness',
  '트러블 진정': 'Calmed redness & breakouts',
  '자극 및 붉은 기': 'Stung skin & caused redness',
  '토리든 저분자 히알루론산 세럼': 'Torriden Dive-In Low Molecular Hyaluronic Acid Serum',
  '토리든 다이브인 세럼': 'Torriden DIVE-IN Serum',
  '아누아 어성초 77 진정 토너': 'Anua Heartleaf 77% Soothing Toner',
  '시트러스 비타민 잡티 세럼': 'Citrus Vitamin Dark Spot Serum',
  '에스트라 아토베리어 365 크림': 'AESTURA Atobarrier 365 Cream',
  '웰라쥬 리얼 히알루로닉 블루 100 앰플': 'WELLAGE Real Hyaluronic Blue 100 Ampoule',
  '라운드랩 1025 독도 토너': 'Round Lab 1025 Dokdo Toner',
  '마녀공장 퓨어 클렌징 오일': 'ma:nyo Pure Cleansing Oil',
  '라운드랩 자작나무 수분 톤업 선크림': 'Round Lab Birch Juice Tone-Up Sunscreen',
  '달바 워터풀 핑크 톤업 선크림': "d'Alba Waterfull Tone-Up Sun Cream (Pink)",
  '닥터지 브라이트닝 업 선 플러스': 'Dr.G Brightening Up Sun+',
  '힌스 세컨 스킨 메쉬 매트 쿠션': 'hince Second Skin Mesh Matte Cushion',
  '라네즈 네오 쿠션 매트': 'LANEIGE Neo Cushion Matte',
  '웨이크메이크 워터 글로우 코팅 쿠션': 'WAKEMAKE Water Glow Coating Cushion',
  '롬앤 쥬시 래스팅 틴트 (베어그레이프)': 'rom&nd Juicy Lasting Tint (#25 Bare Grape)',
  '힌스 무드인핸서 블루어 틴트': 'hince Mood Enhancer Blur Tint',
  '컬러그램 누디 블러 틴트': 'colorgram Nude Blur Tint',
};

const COMMON_TERM_KO_MAP: Record<string, string> = Object.fromEntries(
  Object.entries(COMMON_TERM_EN_MAP).map(([ko, en]) => [en.toLowerCase(), ko])
);

export function localizeTerm(value: string, lang: Lang): string {
  if (!value) return value;
  if (lang === 'ko') {
    const colorMatch = PERSONAL_COLOR_OPTIONS.find((o) => o.en === value);
    if (colorMatch) return colorMatch.ko;
    const moodMatch = MAKEUP_MOOD_OPTIONS.find((o) => o.en === value);
    if (moodMatch) return moodMatch.ko;
    return COMMON_TERM_KO_MAP[value.toLowerCase()] || value;
  }
  const colorMatch = PERSONAL_COLOR_OPTIONS.find((o) => o.value === value);
  if (colorMatch) return colorMatch.en;
  const moodMatch = MAKEUP_MOOD_OPTIONS.find((o) => o.value === value);
  if (moodMatch) return moodMatch.en;
  return COMMON_TERM_EN_MAP[value] || value;
}

export function localizePouchItem(item: PouchItem, lang: Lang) {
  const defaultMatch = INITIAL_AVATAR_PROFILE.pouchItems.find(
    (d) => d.id === item.id || d.name === item.name || d.nameEn === item.name
  );
  const allPresets = Object.values(PRESET_PRODUCTS).flat();
  const presetMatch = allPresets.find(
    (p) =>
      p.name === item.name ||
      (p.nameEn && (p.nameEn === item.name || p.nameEn === item.nameEn))
  );

  const koName =
    (item.name && COMMON_TERM_KO_MAP[item.name.toLowerCase()]) ||
    defaultMatch?.name ||
    presetMatch?.name ||
    item.name;
  const enName =
    item.nameEn ||
    defaultMatch?.nameEn ||
    presetMatch?.nameEn ||
    COMMON_TERM_EN_MAP[item.name] ||
    item.name;

  const name = lang === 'en' ? enName : koName;
  const status =
    lang === 'en'
      ? item.statusEn || defaultMatch?.statusEn || localizeTerm(item.status, 'en')
      : COMMON_TERM_KO_MAP[item.status.toLowerCase()] ||
        defaultMatch?.status ||
        item.status;
  const reason =
    lang === 'en'
      ? item.reasonEn || defaultMatch?.reasonEn || localizeTerm(item.reason, 'en')
      : COMMON_TERM_KO_MAP[item.reason.toLowerCase()] ||
        defaultMatch?.reason ||
        item.reason;
  const store =
    lang === 'en'
      ? item.storeEn || defaultMatch?.storeEn || localizeTerm(item.store, 'en')
      : localizeTerm(item.store, 'ko');

  const keySignals =
    lang === 'en'
      ? item.keySignalsEn?.length
        ? item.keySignalsEn
        : defaultMatch?.keySignalsEn ||
          presetMatch?.keyIngredientsEn ||
          (item.keySignals || []).map((s) => localizeTerm(s, 'en'))
      : item.keySignals?.length
      ? item.keySignals
      : defaultMatch?.keySignals ||
        presetMatch?.keyIngredients ||
        (item.keySignalsEn || []).map((s) => localizeTerm(s, 'ko'));

  const aiMemoryNote =
    lang === 'en'
      ? item.aiMemoryNoteEn ||
        defaultMatch?.aiMemoryNoteEn ||
        presetMatch?.hazardNoteEn ||
        localizeTerm(item.aiMemoryNote || '', 'en')
      : item.aiMemoryNote ||
        defaultMatch?.aiMemoryNote ||
        presetMatch?.hazardNote ||
        localizeTerm(item.aiMemoryNoteEn || '', 'ko');

  const quickTags = (item.quickTags || []).map((tagId) => {
    const found = POUCH_QUICK_TAGS.find((t) => t.id === tagId);
    return found ? (lang === 'en' ? found.en : found.ko) : tagId;
  });

  const repurchaseFound = item.repurchase
    ? REPURCHASE_OPTIONS.find((r) => r.value === item.repurchase)
    : undefined;
  const repurchaseLabel = repurchaseFound
    ? lang === 'en'
      ? repurchaseFound.en
      : repurchaseFound.ko
    : undefined;

  return {
    name,
    status,
    reason,
    store,
    keySignals,
    aiMemoryNote,
    quickTags,
    repurchaseLabel,
  };
}

export const UNNIES: Record<UnnieKey, UnniePersona> = {
  mina: {
    id: 'mina',
    name: '미나 언니',
    nameEn: 'Mina Sister',
    role: '성분 팩트체커',
    roleEn: 'Ingredient Fact-Checker',
    themeColor: '#1D5E48',
    accentColor: '#0F766E',
    lightBg: '#F0FDF4',
    lightBorder: '#BBF7D0',
    mbtiGroup: '꼼꼼 분석가형 (INTJ, ISTJ, INTP, INFJ)',
    focus: '화해 주의성분, 핵심 원료 함량 등 데이터 중심 직설화법. 피부 리스크 제로 추구.',
    focusEn: 'Data-driven ingredient & hazard screening for zero skin irritation risk.',
    sampleLine:
      '이 셋 중 네 피부에 가장 안전한 건 A야. B는 네가 비추 표시했던 토너랑 비슷한 향료 성분이 들어가 있어.',
    dialogue:
      '성분표부터 뜯어봤어. 네 피부가 예민한 편이라 주의 성분 하나만 섞여도 뒤집어질 수 있거든. 리스크 없는 쪽으로 좁혀줄게.',
    dialogueEn:
      "I checked the ingredient labels first. Since your skin can react easily, I'll narrow this down to zero-risk formulas.",
    wrapUp:
      '피부에 안 맞는 성분은 걸러뒀으니 안심하고 써도 돼. 며칠 써보고 반응 어땠는지 알려줘.',
    wrapUpEn:
      "I filtered out risky ingredients for you, so you're safe to try this. Let me know how your skin feels in a few days!",
  },
  yuna: {
    id: 'yuna',
    name: '유나 언니',
    nameEn: 'Yuna Sister',
    role: '청담동 뷰티 에디터',
    roleEn: 'Cheongdam Beauty Editor',
    themeColor: '#C25975',
    accentColor: '#E11D48',
    lightBg: '#FFF1F2',
    lightBorder: '#FECDD3',
    mbtiGroup: '감성 트렌드세터형 (ENFP, ESFP, INFP, ENFJ)',
    focus: '텍스처의 감각적 묘사, 예쁜 패키지, SNS 화제성 중심 제안. 다정하고 텐션 높은 응원.',
    focusEn: 'Sensory texture, glow finish, aesthetic packaging, and trending K-beauty picks.',
    sampleLine:
      'A는 바르는 순간 물광 필터 낀 느낌이야. 네가 좋아하는 글로우 무드에 딱이야.',
    dialogue:
      '손등에 테스터 먼저 올려봤어? 발랐을 때 감촉이랑 결광 표현이 제일 중요하잖아. 요즘 반응 제일 좋은 템으로 보자.',
    dialogueEn:
      "Have you swatched it yet? Texture and that glass-skin glow matter most—let's check today's hottest pick!",
    wrapUp:
      '피부 결 표현 정말 예쁘게 나올 거야. 파우치에 넣어둘 테니 예쁘게 바르고 후기 남겨줘.',
    wrapUpEn:
      'Your skin finish is going to look gorgeous. I saved it to your pouch—tell me how you like the glow!',
  },
  sora: {
    id: 'sora',
    name: '소라 언니',
    nameEn: 'Sora Sister',
    role: '데일리 딜 헌터',
    roleEn: 'Daily Deal Hunter',
    themeColor: '#B45309',
    accentColor: '#D97706',
    lightBg: '#FFFBEB',
    lightBorder: '#FDE68A',
    mbtiGroup: '짠테크 가성비헌터형 (ESTJ, ISTP, ENTJ, ESTP)',
    focus: 'ml당 단가 계산, 1+1 증정 실질 가치 환산, 불필요한 과소비 차단. 시원시원한 팩트 체크.',
    focusEn: 'Price-per-ml math, 1+1 bundle real value, and smart budget dupes.',
    sampleLine:
      'ml당 가격으로 따지면 B가 40% 더 저렴해. 그리고 지금 쓰는 거 아직 남아있으면 오늘은 사지 마.',
    dialogue:
      '기획세트라고 다 이득은 아니야. 용량당 단가랑 1+1 실질 가치부터 계산해줄 테니까 손해 보지 말고 골라.',
    dialogueEn:
      "Not every bundle set is a real bargain. Let's calculate the price per ml first so you don't overpay.",
    wrapUp:
      '용량 대비 가장 알뜰하게 잘 샀어. 파우치에 등록해둘 테니 다 쓸 때까지 낭비 없이 잘 쓰자.',
    wrapUpEn:
      "Smartest price-per-ml pick! I logged it to your pouch so you can finish it with zero waste.",
  },
  hana: {
    id: 'hana',
    name: '하나 언니',
    nameEn: 'Hana Sister',
    role: '결정장애 해결사',
    roleEn: 'No-Stress Decider',
    themeColor: '#5B548A',
    accentColor: '#7C3AED',
    lightBg: '#F5F3FF',
    lightBorder: '#DDD6FE',
    mbtiGroup: '귀차니즘 미니멀형 (ISFJ, ISFP, ENTP, ESFJ)',
    focus: '비교하느라 피곤한 유저를 위해 딱 하나만 골라주는 결정 대행. 편안하고 솔직한 반말 톤.',
    focusEn: 'Skips exhausting comparisons and picks the single safest crowd-favorite for you.',
    sampleLine: '고민 끝. A로 가. 리뷰도 제일 좋고 네 피부 기록에도 가장 안전해.',
    dialogue:
      '복잡하게 이것저것 따질 필요 없어. 네 피부 조건이랑 리뷰 종합했을 때 제일 안전한 거 하나만 딱 골라줄게.',
    dialogueEn:
      "No need to overthink it. Based on your skin profile and top reviews, I'll pick the single safest winner.",
    wrapUp:
      '고민하느라 힘 뺄 필요 없어. 이게 제일 무난하게 성공할 거니까 편하게 써.',
    wrapUpEn:
      'Zero decision fatigue needed—this is the safest crowd-pleaser. Enjoy it!',
  },
};

export const MBTI_MAP: Record<string, MbtiInfo> = {
  INTJ: {
    unnie: 'mina',
    title: '전략적 성분 분석가',
    titleEn: 'Strategic Ingredient Analyst',
    matchReason: '철저한 성분표와 원료 데이터 중심의 리스크 제로 쇼핑을 선호해요.',
    matchReasonEn: 'Prefers rigorous ingredient label checks and zero-risk formulas.',
  },
  ISTJ: {
    unnie: 'mina',
    title: '원칙주의 팩트체커',
    titleEn: 'Principled Fact-Checker',
    matchReason: '과장 광고보다 검증된 성분과 사실 중심의 안전한 화장품을 원해요.',
    matchReasonEn: 'Values proven ingredients and factual safety over hype.',
  },
  INTP: {
    unnie: 'mina',
    title: '논리적 성분 탐구러',
    titleEn: 'Logical Formula Explorer',
    matchReason: '원료 배합의 원리와 과학적 근거를 꼼꼼하게 따져요.',
    matchReasonEn: 'Examines formulation science and active ingredient synergy.',
  },
  INFJ: {
    unnie: 'mina',
    title: '신중한 본질 뷰티러',
    titleEn: 'Mindful Minimalist',
    matchReason: '유행보다 내 피부에 맞는 진정한 본질 성분을 추구해요.',
    matchReasonEn: 'Prioritizes gentle core ingredients tailored to skin sensitivity.',
  },
  ENFP: {
    unnie: 'yuna',
    title: '스파크 유행 선도형',
    titleEn: 'Spark Trendsetter',
    matchReason: '새로운 SNS 대란템과 한정 기획세트, 즉각적인 기분 전환을 사랑해요.',
    matchReasonEn: 'Loves viral K-beauty hits, limited editions, and uplifting textures.',
  },
  ESFP: {
    unnie: 'yuna',
    title: '자유로운 뷰티 셀럽',
    titleEn: 'Vibrant Beauty Celeb',
    matchReason: '생기 있는 발색과 예쁜 패키지, 바르는 순간의 결광을 즐겨요.',
    matchReasonEn: 'Enjoys lively colors, pretty packaging, and instant glow finishes.',
  },
  INFP: {
    unnie: 'yuna',
    title: '감성 힐링 뷰티러',
    titleEn: 'Aesthetic Mood Seeker',
    matchReason: '피부에 닿는 감각적인 텍스처와 은은한 무드를 중요하게 생각해요.',
    matchReasonEn: 'Appreciates sensory textures and soft aesthetic moods.',
  },
  ENFJ: {
    unnie: 'yuna',
    title: '선한 영향력 코덕',
    titleEn: 'Radiant Beauty Curator',
    matchReason: '주변에 자신 있게 추천할 수 있는 감각적인 인기템을 찾아요.',
    matchReasonEn: 'Looks for beloved trending items with reliable visual payoff.',
  },
  ESTJ: {
    unnie: 'sora',
    title: '단가 계산 효율왕',
    titleEn: 'Unit-Price Strategist',
    matchReason: 'ml당 단가와 1+1 기획세트의 실질 가치를 냉정하게 따져요.',
    matchReasonEn: 'Strictly evaluates cost per ml and real 1+1 bundle value.',
  },
  ISTP: {
    unnie: 'sora',
    title: '실용주의 가성비러',
    titleEn: 'Pragmatic Dupe Hunter',
    matchReason: '군더더기 없는 가격 대비 성능과 다이소 대체템을 선호해요.',
    matchReasonEn: 'Prefers high-utility formulas and smart budget alternatives.',
  },
  ENTJ: {
    unnie: 'sora',
    title: '합리적 소비 전략가',
    titleEn: 'Smart Value Optimizer',
    matchReason: '충동구매를 차단하고 가장 효율적인 구매처를 찾아내요.',
    matchReasonEn: 'Eliminates impulse buys and finds the highest-value option.',
  },
  ESTP: {
    unnie: 'sora',
    title: '발빠른 득템 헌터',
    titleEn: 'Quick Deal Hunter',
    matchReason: '할인 특가와 실속 세트를 놓치지 않는 스마트 쇼퍼예요.',
    matchReasonEn: 'Never misses Olive Young promos and refill value packs.',
  },
  ISFJ: {
    unnie: 'hana',
    title: '실패 없는 정착러',
    titleEn: 'Reliable Classic Picker',
    matchReason: '복잡한 비교 대신 리뷰 1위의 가장 안전한 찐템을 원해요.',
    matchReasonEn: 'Wants top-reviewed, fail-safe classics without overthinking.',
  },
  ISFP: {
    unnie: 'hana',
    title: '편안함 추구 미니멀',
    titleEn: 'Easygoing Minimalist',
    matchReason: '비교하느라 에너지 쓰기 싫고 실패 없는 1개만 딱 골라주길 바라요.',
    matchReasonEn: 'Avoids comparison fatigue and prefers one reliable pick.',
  },
  ENTP: {
    unnie: 'hana',
    title: '군더더기 없는 해결사',
    titleEn: 'Fast Decider',
    matchReason: '핵심 이유 하나만 듣고 빠르게 결정하는 걸 좋아해요.',
    matchReasonEn: 'Wants one crisp reason and a fast final decision.',
  },
  ESFJ: {
    unnie: 'hana',
    title: '다정한 파우치 케어러',
    titleEn: 'Thoughtful Everyday Care',
    matchReason: '고민 없이 믿고 쓸 수 있는 안전한 데일리템을 선호해요.',
    matchReasonEn: 'Prefers trustworthy daily staples everyone loves.',
  },
};

export const BALANCE_QUESTIONS = [
  {
    dim: '유분 / 건조',
    dimEn: 'Oil / Dryness',
    q1: { text: '세안 직후 바로 당김', textEn: 'Tight immediately after cleansing', tag: '건조' },
    q2: { text: '오후가 되면 번들거림', textEn: 'Shiny/oily by afternoon', tag: '지성' },
  },
  {
    dim: '수부지 (속건조)',
    dimEn: 'Inner Dehydration',
    q1: { text: '겉은 번들거리는데 속은 당김', textEn: 'Oily surface, tight underneath', tag: '수부지' },
    q2: { text: '겉과 속 피부가 한결같음', textEn: 'Balanced inside and out', tag: '균형' },
  },
  {
    dim: '민감도',
    dimEn: 'Sensitivity',
    q1: { text: '새 화장품 바를 때 일단 긴장됨', textEn: 'Nervous trying new products', tag: '민감성' },
    q2: { text: '아무거나 발라도 트러블 없음', textEn: 'Rarely breaks out from new items', tag: '건강피부' },
  },
  {
    dim: '트러블',
    dimEn: 'Breakouts',
    q1: { text: '뾰루지나 붉은 기가 자주 생김', textEn: 'Frequent blemishes or redness', tag: '트러블자주' },
    q2: { text: '트러블은 거의 안 생김', textEn: 'Almost never gets blemishes', tag: '깨끗한피부' },
  },
  {
    dim: '색소 / 잡티',
    dimEn: 'Pigmentation',
    q1: { text: '기미나 잡티 흔적이 신경 쓰임', textEn: 'Dark spots or post-acne marks', tag: '잡티고민' },
    q2: { text: '잡티는 별로 안 생김', textEn: 'Even tone with few dark spots', tag: '맑은톤' },
  },
  {
    dim: '탄력 / 주름',
    dimEn: 'Firmness',
    q1: { text: '요즘 볼이나 턱 탄력이 아쉬움', textEn: 'Concerned about firmness/fine lines', tag: '탄력고민' },
    q2: { text: '아직 피부가 탄탄함', textEn: 'Skin still feels firm and bouncy', tag: '탄력우수' },
  },
];

export const PRESET_PRODUCTS: Record<string, ProductCandidate[]> = {
  선크림: [
    {
      id: 'A',
      name: '라운드랩 자작나무 수분 톤업 선크림',
      nameEn: 'Round Lab Birch Juice Tone-Up Sunscreen',
      brand: '라운드랩',
      brandEn: 'Round Lab',
      price: 24300,
      spec: '50ml (1+1 기획세트)',
      specEn: '50ml (1+1 Duo Set)',
      pricePerUnit: '10ml당 2,430원',
      pricePerUnitEn: '₩2,430 / 10ml',
      contrast: '촉촉한 수분 톤업, 자연스러운 백탁 제로',
      contrastEn: 'Hydrating tone-up, natural finish with zero white cast',
      keyIngredients: ['자작나무수액', '나이아신아마이드', '글리세린'],
      keyIngredientsEn: ['Birch Juice Sap', 'Niacinamide', 'Glycerin'],
      hazard: false,
      hazardNote: '주의 성분 없음. 수부지·건성 피부에 안전합니다.',
      hazardNoteEn: 'No flagged irritants. Safe for dehydrated-oily & dry skin.',
      altTip: '온라인 공식몰 쿠폰 적용 시 22,000원 선까지 내려갑니다.',
      altTipEn: 'Often drops to ₩22,000 online with brand coupons.',
    },
    {
      id: 'B',
      name: '달바 워터풀 핑크 톤업 선크림',
      nameEn: "d'Alba Waterfull Tone-Up Sun Cream (Pink)",
      brand: '달바',
      brandEn: "d'Alba",
      price: 34900,
      spec: '50ml (1+1 기획세트)',
      specEn: '50ml (1+1 Duo Set)',
      pricePerUnit: '10ml당 3,490원',
      pricePerUnitEn: '₩3,490 / 10ml',
      contrast: '화사한 핑크 톤업, 촉촉한 물광 광채',
      contrastEn: 'Bright rosy tone-up with dewy glass-skin radiance',
      keyIngredients: ['화이트트러플', '에센셜오일', '나이아신아마이드'],
      keyIngredientsEn: ['White Truffle', 'Essential Oils', 'Niacinamide'],
      hazard: true,
      hazardNote: '파우치 비추 제품과 유사한 천연 에센셜 오일이 미량 함유되어 있습니다.',
      hazardNoteEn: 'Contains trace essential oils similar to your flagged pouch item.',
      altTip: '면세점 또는 온라인 핫딜 시 2만원 후반대에 구매 가능합니다.',
      altTipEn: 'Available around ₩28,000 during online flash sales.',
    },
    {
      id: 'C',
      name: '닥터지 브라이트닝 업 선 플러스',
      nameEn: 'Dr.G Brightening Up Sun+',
      brand: '닥터지',
      brandEn: 'Dr.G',
      price: 22900,
      spec: '50ml (1+1 기획세트)',
      specEn: '50ml (1+1 Duo Set)',
      pricePerUnit: '10ml당 2,290원',
      pricePerUnitEn: '₩2,290 / 10ml',
      contrast: '보송한 매트 마무리, 피지 조절 피니시',
      contrastEn: 'Soft matte finish with sebum control',
      keyIngredients: ['징크옥사이드', '피크노제놀', '병풀추출물'],
      keyIngredientsEn: ['Zinc Oxide', 'Pycnogenol', 'Centella Asiatica Extract'],
      hazard: false,
      hazardNote: '무기자차 기반으로 모공 막힘 없이 유분을 잡아줍니다.',
      hazardNoteEn: 'Mineral filter base controls oil without clogging pores.',
      altTip: '다이소 3,000원 무기자차 선크림과 성분 배합이 일부 유사합니다.',
      altTipEn: 'Similar mineral filter profile to ₩3,000 Daiso budget sunscreens.',
    },
  ],
  쿠션: [
    {
      id: 'A',
      name: '힌스 세컨 스킨 메쉬 매트 쿠션',
      nameEn: 'hince Second Skin Mesh Matte Cushion',
      brand: '힌스',
      brandEn: 'hince',
      price: 34000,
      spec: '12g (단품)',
      specEn: '12g (Single)',
      pricePerUnit: '1g당 2,833원',
      pricePerUnitEn: '₩2,833 / 1g',
      contrast: '실크처럼 가벼운 매트, 얇은 밀착감',
      contrastEn: 'Silky thin mesh matte adherence',
      keyIngredients: ['나이아신아마이드', '실리카파우더', '스쿠알란'],
      keyIngredientsEn: ['Niacinamide', 'Silica Powder', 'Squalane'],
      hazard: false,
      hazardNote: '답답함 없이 피부 결을 정돈해주는 저자극 포뮬러입니다.',
      hazardNoteEn: 'Breathable, low-irritation texture.',
      altTip: '올리브영 단독 할인 기간 외에는 백화점 몰 카드 청구할인이 유리합니다.',
      altTipEn: 'Watch for Olive Young promo week or card discounts.',
    },
    {
      id: 'B',
      name: '라네즈 네오 쿠션 매트',
      nameEn: 'LANEIGE Neo Cushion Matte',
      brand: '라네즈',
      brandEn: 'LANEIGE',
      price: 30000,
      spec: '15g (본품+리필 기획)',
      specEn: '15g (Main + Refill)',
      pricePerUnit: '1g당 1,000원',
      pricePerUnitEn: '₩1,000 / 1g',
      contrast: '초밀착 모공 블러링, 강력한 롱래스팅',
      contrastEn: 'High-blur pore coverage, sweat-proof wear',
      keyIngredients: ['판테놀', '로터스추출물', '블루히알루론산'],
      keyIngredientsEn: ['Panthenol', 'Lotus Extract', 'Blue Hyaluronic Acid'],
      hazard: false,
      hazardNote: '모공 블러링 파우더가 땀과 유분을 효과적으로 흡수합니다.',
      hazardNoteEn: 'Blurring powder absorbs sweat and excess sebum.',
      altTip: '리필 포함 구성이라 힌스 대비 실질 단가가 60% 이상 저렴합니다.',
      altTipEn: 'Includes refill, making unit price over 60% cheaper than hince.',
    },
    {
      id: 'C',
      name: '웨이크메이크 워터 글로우 코팅 쿠션',
      nameEn: 'WAKEMAKE Water Glow Coating Cushion',
      brand: '웨이크메이크',
      brandEn: 'WAKEMAKE',
      price: 28000,
      spec: '15g (본품+리필 기획)',
      specEn: '15g (Main + Refill)',
      pricePerUnit: '1g당 933원',
      pricePerUnitEn: '₩933 / 1g',
      contrast: '맑은 수분 코팅 광채, 속광 연출',
      contrastEn: 'Clear dewy water-glow finish',
      keyIngredients: ['저분자히알루론산', '글로우오일', '세라마이드'],
      keyIngredientsEn: ['Low-Molecular Hyaluronic Acid', 'Glow Oil', 'Ceramide'],
      hazard: true,
      hazardNote: '광채 오일 성분이 있어 T존 유분이 많은 날에는 지속력이 떨어질 수 있습니다.',
      hazardNoteEn: 'Glow oils may break down faster on oily T-zones.',
      altTip: '다이소 5,000원 글로우 쿠션 대비 수분 지속력이 뛰어납니다.',
      altTipEn: 'Stronger hydration longevity than budget glow cushions.',
    },
  ],
  틴트: [
    {
      id: 'A',
      name: '롬앤 쥬시 래스팅 틴트 (베어그레이프)',
      nameEn: 'rom&nd Juicy Lasting Tint (#25 Bare Grape)',
      brand: '롬앤',
      brandEn: 'rom&nd',
      price: 13000,
      spec: '5.5g',
      specEn: '5.5g',
      pricePerUnit: '1g당 2,364원',
      pricePerUnitEn: '₩2,364 / 1g',
      contrast: '탕후루 광택, 시간이 지날수록 선명한 착색',
      contrastEn: 'Syrupy tanghulu shine with vivid stain',
      keyIngredients: ['스쿠알란', '과일추출물', '고광택폴리머'],
      keyIngredientsEn: ['Squalane', 'Fruit Extracts', 'High-Gloss Polymer'],
      hazard: false,
      hazardNote: '입술 각질 부각 없이 매끄럽게 발립니다.',
      hazardNoteEn: 'Glides smoothly without clinging to dry flakes.',
      altTip: '온라인 오픈마켓에서 8,900원대에 상시 할인 판매 중입니다.',
      altTipEn: 'Often around ₩8,900 online.',
    },
    {
      id: 'B',
      name: '힌스 무드인핸서 블루어 틴트',
      nameEn: 'hince Mood Enhancer Blur Tint',
      brand: '힌스',
      brandEn: 'hince',
      price: 17000,
      spec: '3.8g',
      specEn: '3.8g',
      pricePerUnit: '1g당 4,474원',
      pricePerUnitEn: '₩4,474 / 1g',
      contrast: '건조하지 않은 벨벳 소프트 블러 피니시',
      contrastEn: 'Non-drying soft velvet blur finish',
      keyIngredients: ['시어버터', '세라마이드NP', '소프트겔'],
      keyIngredientsEn: ['Shea Butter', 'Ceramide NP', 'Soft Gel Complex'],
      hazard: false,
      hazardNote: '보송한 마무리감이지만 보습 성분이 들어 있어 당김이 적습니다.',
      hazardNoteEn: 'Velvet matte yet moisturized with shea & ceramide.',
      altTip: '롬앤보다 단가는 높지만 감성적인 패키지와 독보적 질감이 강점입니다.',
      altTipEn: 'Higher unit price, prized for chic packaging & unique blur texture.',
    },
    {
      id: 'C',
      name: '컬러그램 누디 블러 틴트',
      nameEn: 'colorgram Nude Blur Tint',
      brand: '컬러그램',
      brandEn: 'colorgram',
      price: 10000,
      spec: '5g',
      specEn: '5g',
      pricePerUnit: '1g당 2,000원',
      pricePerUnitEn: '₩2,000 / 1g',
      contrast: '부담 없는 가격대의 가성비 블러 틴트',
      contrastEn: 'Budget-friendly soft matte blur tint',
      keyIngredients: ['디메치콘', '호호바오일', '비타민E'],
      keyIngredientsEn: ['Dimethicone', 'Jojoba Oil', 'Vitamin E'],
      hazard: true,
      hazardNote: '각질 관리가 안 된 상태에서는 입술 주름 끼임이 발생할 수 있습니다.',
      hazardNoteEn: 'May settle into lip lines if lips are chapped.',
      altTip: '올리브영 세일가 기준 7,900원으로 힌스 1개 가격에 2개 구매 가능합니다.',
      altTipEn: 'Drops to ₩7,900 on sale—two for the price of one luxury tint.',
    },
  ],
};

export const INITIAL_AVATAR_PROFILE: UserAvatarProfile = {
  nickname: '뷰티 탐험가',
  nicknameEn: 'Beauty Explorer',
  level: 3,
  skinProfile: '수부지, 민감성, 가끔 뾰루지',
  skinProfileEn: 'Dehydrated-Oily, Sensitive, Occasional Breakouts',
  skinAnalysis:
    '겉은 유분이 올라오지만 속건조가 동반되는 수부지 타입이며, 자극적인 에센셜 오일이나 고함량 비타민C에 붉은 기가 올라오기 쉬워요.',
  recommendedIngredients: ['판테놀', '저분자 히알루론산', '병풀추출물'],
  recommendedIngredientsEn: ['Panthenol', 'Low-Molecular Hyaluronic Acid', 'Centella Asiatica'],
  avoidIngredients: ['인공 향료', '고농도 아스코빅애씨드', '에센셜 오일'],
  avoidIngredientsEn: ['Artificial Fragrance', 'High-Potency Ascorbic Acid', 'Essential Oils'],
  personalColor: '여름 쿨 (라이트/뮤트)',
  makeupMood: '소프트 글로우',
  badges: ['공병 장인', '성분 탐정'],
  badgesEn: ['Empty Bottle Pro', 'Ingredient Detective'],
  pouchItems: [
    {
      id: 1,
      name: '토리든 저분자 히알루론산 세럼',
      nameEn: 'Torriden Dive-In Low Molecular Hyaluronic Acid Serum',
      status: '다 씀 (재구매 의사)',
      statusEn: 'Finished (Would Repurchase)',
      reaction: 'love',
      reason: '촉촉함',
      reasonEn: 'Deep hydration without stickiness',
      store: '올리브영',
      storeEn: 'Olive Young',
      keySignals: ['5D 복합 히알루론산', '판테놀', '약산성'],
      keySignalsEn: ['5D Hyaluronic Acid', 'Panthenol', 'Low-pH'],
      aiMemoryNote: '수분 진정 베이스와 판테놀 조합을 우선 추천할게요.',
      aiMemoryNoteEn: 'Will prioritize soothing hydration + panthenol formulas.',
    },
    {
      id: 2,
      name: '아누아 어성초 77 진정 토너',
      nameEn: 'Anua Heartleaf 77% Soothing Toner',
      status: '사용 중',
      statusEn: 'In Use',
      reaction: 'love',
      reason: '트러블 진정',
      reasonEn: 'Calmed redness & breakouts',
      store: '올리브영',
      storeEn: 'Olive Young',
      keySignals: ['어성초추출물', '판테놀', '병풀'],
      keySignalsEn: ['Heartleaf Extract', 'Panthenol', 'Centella'],
      aiMemoryNote: '트러블 진정 시 어성초/병풀 계열과 궁합이 좋아요.',
      aiMemoryNoteEn: 'Matches well with heartleaf & centella calming lines.',
    },
    {
      id: 3,
      name: '시트러스 비타민 잡티 세럼',
      nameEn: 'Citrus Vitamin Dark Spot Serum',
      status: '방치 중',
      statusEn: 'Set Aside',
      reaction: 'bad',
      reason: '자극 및 붉은 기',
      reasonEn: 'Stung skin & caused redness',
      store: '올리브영',
      storeEn: 'Olive Young',
      keySignals: ['고함량 비타민C', '시트러스 에센셜 오일', '향료'],
      keySignalsEn: ['High-Potency Vitamin C', 'Citrus Essential Oil', 'Fragrance'],
      aiMemoryNote: '시트러스 에센셜 오일 및 고자극 산성 성분은 자동 경고할게요.',
      aiMemoryNoteEn: 'Will flag citrus essential oils and harsh acids.',
    },
  ],
};
