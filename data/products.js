// SisPick v4.1 — Real Olive Young Product Database
// 9 real products across 3 categories: sunscreen, cushion, lip tint
// Prices checked against Olive Young app (reference date: 2026-11-20)
// Evidence Keeper (Member D) curated this dataset

const PRODUCTS = [
  // ── SUNSCREEN ──────────────────────────────────────────
  {
    id: "sun-01",
    brand: "라운드랩",
    brandEn: "Round Lab",
    name: "자작나무 수분 톤업 선크림 SPF50+ PA++++",
    nameShort: "자작나무 톤업 선크림",
    category: "sunscreen",
    categoryKr: "선크림",
    price: 24300,
    size: "50ml",
    sizeNum: 50,
    unit: "ml",
    unitPrice: 486,
    promo: "1+1 기획세트",
    rating: 4.9,
    reviewCount: 112000,
    topPros: "수분크림처럼 촉촉, 백탁 거의 없음, 화장 전 밀착 우수",
    topCons: "야외 격한 레저 시 워터프루프 약함",
    keyIngredients: ["자작나무 수액", "히알루론산", "세라마이드 NP"],
    cautionIngredients: [],
    finish: "촉촉한 수분 톤업",
    bestFor: "수부지/건성, 데일리 톤업",
    contrastPoint: "Hydrating tone-up, little white cast",
    categoryTags: { whitecast: false, stinging: false, pilling: false }
  },
  {
    id: "sun-02",
    brand: "달바",
    brandEn: "d'Alba",
    name: "워터풀 핑크 톤업 선크림 SPF50+ PA++++",
    nameShort: "핑크 톤업 선크림",
    category: "sunscreen",
    categoryKr: "선크림",
    price: 34900,
    size: "50ml",
    sizeNum: 50,
    unit: "ml",
    unitPrice: 698,
    promo: "1+1 기획세트",
    rating: 4.7,
    reviewCount: 28500,
    topPros: "핑크빛 보정으로 화사한 피부톤, 촉촉한 글로우 피니시",
    topCons: "지성 피부에 무너짐 가능, 가격 높음",
    keyIngredients: ["백트러플 추출물", "나이아신아마이드", "히알루론산"],
    cautionIngredients: ["향료"],
    finish: "핑크 톤업, 글로우",
    bestFor: "건성/중성, 화사한 피부톤 원하는 분",
    contrastPoint: "Pink tone-up, dewy",
    categoryTags: { whitecast: false, stinging: false, pilling: false }
  },
  {
    id: "sun-03",
    brand: "닥터지",
    brandEn: "Dr.G",
    name: "브라이트닝 업 선 플러스 SPF50+ PA++++",
    nameShort: "브라이트닝 업 선",
    category: "sunscreen",
    categoryKr: "선크림",
    price: 22900,
    size: "50ml",
    sizeNum: 50,
    unit: "ml",
    unitPrice: 458,
    promo: "1+1 기획세트",
    rating: 4.8,
    reviewCount: 65000,
    topPros: "뽀송한 매트 마무리, 지성에 최적, 저자극",
    topCons: "건성 피부에 각질 부각 가능, 톤업 효과 약함",
    keyIngredients: ["나이아신아마이드", "판테놀", "그린티 추출물"],
    cautionIngredients: [],
    finish: "뽀송 매트",
    bestFor: "지성/민감성, 매트 선호",
    contrastPoint: "Matte finish, oily and sensitive skin",
    categoryTags: { whitecast: false, stinging: false, pilling: false }
  },

  // ── CUSHION ────────────────────────────────────────────
  {
    id: "cush-01",
    brand: "힌스",
    brandEn: "hince",
    name: "세컨드 스킨 메쉬 매트 쿠션",
    nameShort: "메쉬 매트 쿠션",
    category: "cushion",
    categoryKr: "쿠션",
    price: 34000,
    size: "12g",
    sizeNum: 12,
    unit: "g",
    unitPrice: 2833,
    promo: "",
    rating: 4.6,
    reviewCount: 18200,
    topPros: "얇은 밀착력, 피부 같은 세미매트 마무리, 무너짐 적음",
    topCons: "커버력 중하, 모공 커버 약함",
    keyIngredients: ["실리카", "히알루론산"],
    cautionIngredients: [],
    finish: "세미매트, 피부결 표현",
    bestFor: "자연스러운 피부 표현 선호, 복합성",
    contrastPoint: "Matte, skin-like finish",
    categoryTags: { coverage: "중하", oxidation: false, shadeMatch: "표준 색상" }
  },
  {
    id: "cush-02",
    brand: "라네즈",
    brandEn: "Laneige",
    name: "네오 쿠션 매트 SPF42 PA++",
    nameShort: "네오 쿠션 매트",
    category: "cushion",
    categoryKr: "쿠션",
    price: 30000,
    size: "15g",
    sizeNum: 15,
    unit: "g",
    unitPrice: 2000,
    promo: "리필 포함 기획",
    rating: 4.7,
    reviewCount: 42000,
    topPros: "모공 블러링 탁월, 지속력 강함, 세미매트",
    topCons: "건성 피부에 갈라짐 가능, 약간 두꺼움",
    keyIngredients: ["카올린", "실리카", "판테놀"],
    cautionIngredients: ["향료"],
    finish: "매트, 모공 블러링",
    bestFor: "지복합, 모공 커버 중시",
    contrastPoint: "Matte, pore blurring",
    categoryTags: { coverage: "중상", oxidation: false, shadeMatch: "21/23호 대중적" }
  },
  {
    id: "cush-03",
    brand: "웨이크메이크",
    brandEn: "Wakemake",
    name: "워터 글로우 코팅 쿠션",
    nameShort: "워터 글로우 쿠션",
    category: "cushion",
    categoryKr: "쿠션",
    price: 25000,
    size: "15g",
    sizeNum: 15,
    unit: "g",
    unitPrice: 1667,
    promo: "올리브영 단독",
    rating: 4.5,
    reviewCount: 15800,
    topPros: "물광 글로우 마무리, 촉촉한 제형, 톤업",
    topCons: "지성에 무너짐, 커버력 낮음",
    keyIngredients: ["히알루론산", "글리세린"],
    cautionIngredients: [],
    finish: "글로우, 물광",
    bestFor: "건성/중성, 글로우 선호",
    contrastPoint: "Glow (contrast with matte)",
    categoryTags: { coverage: "중하", oxidation: false, shadeMatch: "밝은 톤 중심" }
  },

  // ── LIP TINT ───────────────────────────────────────────
  {
    id: "tint-01",
    brand: "롬앤",
    brandEn: "rom&nd",
    name: "쥬시 래스팅 틴트",
    nameShort: "쥬시 래스팅 틴트",
    category: "tint",
    categoryKr: "틴트",
    price: 13000,
    size: "5.5g",
    sizeNum: 5.5,
    unit: "g",
    unitPrice: 2364,
    promo: "",
    rating: 4.8,
    reviewCount: 89000,
    topPros: "쥬시한 글로시 피니시, 발색 강함, 착색력 우수",
    topCons: "끈적임 있음, 마스크 묻어남",
    keyIngredients: ["과일 추출 오일"],
    cautionIngredients: [],
    finish: "글로시, 쥬시",
    bestFor: "촉촉한 입술 선호, 선명한 발색 원하는 분",
    contrastPoint: "Glossy, strong staining",
    categoryTags: { payoff: "강한 발색", staining: "강함", personalColor: "웜/쿨 다양" }
  },
  {
    id: "tint-02",
    brand: "힌스",
    brandEn: "hince",
    name: "무드 인핸서 블러 틴트",
    nameShort: "블러 틴트",
    category: "tint",
    categoryKr: "틴트",
    price: 17000,
    size: "3.8g",
    sizeNum: 3.8,
    unit: "g",
    unitPrice: 4474,
    promo: "",
    rating: 4.6,
    reviewCount: 24500,
    topPros: "부드러운 블러 마무리, 건조하지 않은 매트, 고급스러운 색감",
    topCons: "용량 대비 고가, 발색 약한 편",
    keyIngredients: ["호호바 오일", "시어버터"],
    cautionIngredients: [],
    finish: "블러, 소프트 매트",
    bestFor: "자연스러운 입술 연출, 가을/뮤트 톤 선호",
    contrastPoint: "Blur finish that is not drying",
    categoryTags: { payoff: "은은한 발색", staining: "중간", personalColor: "쿨뮤트 추천" }
  },
  {
    id: "tint-03",
    brand: "컬러그램",
    brandEn: "Colorgram",
    name: "누디 블러 틴트",
    nameShort: "누디 블러 틴트",
    category: "tint",
    categoryKr: "틴트",
    price: 10000,
    size: "5g",
    sizeNum: 5,
    unit: "g",
    unitPrice: 2000,
    promo: "올리브영 1위",
    rating: 4.7,
    reviewCount: 56000,
    topPros: "가성비 블러 틴트, 가볍고 건조하지 않음, 발색 적당",
    topCons: "지속력 보통, 고급감 약함",
    keyIngredients: ["비타민 E"],
    cautionIngredients: [],
    finish: "블러, 세미매트",
    bestFor: "가성비 중시, 데일리 누드 립",
    contrastPoint: "Budget blur tint (price contrast)",
    categoryTags: { payoff: "적당한 발색", staining: "중간", personalColor: "웜톤 추천" }
  }
];

// Persona configurations
const PERSONAS = {
  mina: {
    id: "mina",
    name: "미나",
    title: "성분 팩트체커 언니",
    nameEn: "Mina",
    mbtiMatch: ["INTJ", "ISTJ", "INTP"],
    style: "Careful analyst",
    focus: "Skin risk, ingredients, data",
    accentColor: "#6366F1",
    accentLight: "#EEF2FF",
    firstCriterion: "skin-risk",
    skipSteps: [],
    sampleLine: "이 셋 중에서 네 피부에 제일 안전한 건 A야. B에는 네가 안 맞는다고 했던 토너랑 비슷한 향료가 들어있어.",
    closingLine: "오늘도 현명한 선택 했어. 성분 걱정 없이 편하게 써!"
  },
  yuna: {
    id: "yuna",
    name: "유나",
    title: "뷰티 에디터 언니",
    nameEn: "Yuna",
    mbtiMatch: ["ENFP", "ESFP", "INFP"],
    style: "Trend lover",
    focus: "Texture, mood, buzz",
    accentColor: "#EC4899",
    accentLight: "#FDF2F8",
    firstCriterion: "texture-mood",
    skipSteps: [],
    sampleLine: "A가 요즘 다들 올리는 그 글래스 스킨 마무리야. 네가 좋아하는 글로우 무드에 딱이야.",
    closingLine: "오늘 겟한 거 나중에 발색 사진 찍어 보여줘!"
  },
  sora: {
    id: "sora",
    name: "소라",
    title: "가성비 헌터 언니",
    nameEn: "Sora",
    mbtiMatch: ["ESTJ", "ISTP", "ENTJ"],
    style: "Value hunter",
    focus: "Price per ml, deal value",
    accentColor: "#F59E0B",
    accentLight: "#FFFBEB",
    firstCriterion: "value",
    skipSteps: [],
    sampleLine: "B가 ml당 40% 싸고 같은 효과야. 그리고 지금 쓰던 거 안 떨어졌으면 오늘은 패스해.",
    closingLine: "오늘 절약한 돈으로 맛있는 거 사 먹어!"
  },
  hana: {
    id: "hana",
    name: "하나",
    title: "결정 장인 언니",
    nameEn: "Hana",
    mbtiMatch: ["ISFJ", "ISFP", "ENTP"],
    style: "Low-effort minimalist",
    focus: "Quick, sure pick",
    accentColor: "#10B981",
    accentLight: "#ECFDF5",
    firstCriterion: "no-fail",
    skipSteps: ["q3", "tester"],
    sampleLine: "고민 끝. 이거 사. 후기 최고에 네 피부 기록이랑 가장 잘 맞아.",
    closingLine: "고민 끝! 카운터 가자."
  }
};

// Skin balance game questions (Baumann-based, everyday language)
const SKIN_QUESTIONS = [
  {
    id: "oily-dry",
    label: "유수분",
    optionA: { text: "세안 직후 당기는 느낌", value: "dry" },
    optionB: { text: "하루 종일 번들거림", value: "oily" }
  },
  {
    id: "dehydrated",
    label: "속건조",
    optionA: { text: "겉은 번들, 속은 당김", value: "dehydrated-oily" },
    optionB: { text: "안팎 비슷한 느낌", value: "balanced" }
  },
  {
    id: "sensitive",
    label: "민감도",
    optionA: { text: "새 제품 쓸 때마다 긴장", value: "sensitive" },
    optionB: { text: "웬만한 건 다 괜찮음", value: "resilient" }
  },
  {
    id: "breakouts",
    label: "트러블",
    optionA: { text: "트러블은 단골손님", value: "breakout-prone" },
    optionB: { text: "트러블? 남 얘기", value: "clear" }
  },
  {
    id: "pigmentation",
    label: "색소",
    optionA: { text: "잡티/다크스팟 신경 쓰임", value: "pigmented" },
    optionB: { text: "잡티 거의 없음", value: "even" }
  },
  {
    id: "firmness",
    label: "탄력",
    optionA: { text: "요즘 탄력이 좀 빠진 느낌", value: "losing" },
    optionB: { text: "아직 탱탱함", value: "firm" }
  }
];

// Q1: Why buying today?
const Q1_OPTIONS = [
  { id: "restock", text: "다 써서 보충" },
  { id: "try-new", text: "새로운 거 도전" },
  { id: "treat", text: "나를 위한 선물" },
  { id: "skin-fix", text: "피부 고민 해결" },
  { id: "deal", text: "세일/1+1이라서" },
  { id: "social", text: "SNS/지인 추천" },
  { id: "special-day", text: "특별한 날 준비" },
  { id: "gift", text: "선물용" },
  { id: "impulse", text: "끌려서 집었어" }
];

// Q2: What's holding you back? (common)
const Q2_COMMON = [
  { id: "price", text: "가격/가성비" },
  { id: "skin-fit", text: "내 피부에 맞을지" },
  { id: "ingredients", text: "성분" },
  { id: "texture", text: "제형/마무리감" },
  { id: "longevity", text: "지속력" },
  { id: "amount", text: "용량 대비 가격" },
  { id: "reviews", text: "후기가 엇갈림" },
  { id: "brand", text: "낯선 브랜드" },
  { id: "similar", text: "비슷한 거 이미 있음" },
  { id: "all-same", text: "다 비슷해 보임" },
  { id: "regret", text: "후회할까 봐" },
  { id: "want-all", text: "솔직히 다 갖고 싶음" },
  { id: "not-sure", text: "잘 모르겠음" }
];

// Q2: Category-specific options
const Q2_CATEGORY = {
  sunscreen: [
    { id: "white-cast", text: "백탁" },
    { id: "eye-sting", text: "눈 시림" },
    { id: "pilling", text: "화장 밀림" }
  ],
  cushion: [
    { id: "coverage", text: "커버력" },
    { id: "oxidation", text: "산화(다크닝)" },
    { id: "shade", text: "색상 맞을지" }
  ],
  tint: [
    { id: "color-payoff", text: "발색" },
    { id: "staining", text: "착색력" },
    { id: "personal-color", text: "퍼컬에 맞을지" }
  ]
};

// Q3: Hidden preference questions
const Q3_QUESTIONS = {
  price: {
    trigger: ["price", "amount", "deal"],
    question: "만약 다 같은 가격이라면, 어떤 걸 살 거야?",
    reveals: "가격이 유일한 장벽인지"
  },
  "all-same": {
    trigger: ["all-same"],
    question: "만약 둘 다 품절이라면, 어떤 게 더 아쉬울까?",
    reveals: "상실감으로 진짜 선호 파악"
  },
  regret: {
    trigger: ["regret"],
    question: "나중에 후회한다면, 그 이유가 뭘까?",
    reveals: "가장 큰 불안 = 진짜 우선순위"
  }
};

// Tester check tags per category
const TESTER_TAGS = {
  sunscreen: ["촉촉함", "가벼움", "끈적임", "백탁"],
  cushion: ["색상 맞음", "너무 밝음", "너무 어두움", "촉촉함", "매트함"],
  tint: ["발색 좋음", "예상보다 진함", "예상보다 연함", "내 톤에 딱"]
};

// Personal color options
const PERSONAL_COLORS = [
  { id: "spring-warm", label: "봄 웜톤", sub: "밝은/생기" },
  { id: "summer-cool", label: "여름 쿨톤", sub: "밝은/차분" },
  { id: "autumn-warm", label: "가을 웜톤", sub: "차분/깊은" },
  { id: "winter-cool", label: "겨울 쿨톤", sub: "선명/깊은" },
  { id: "unsure", label: "잘 모르겠어", sub: "" }
];

// Makeup mood options (for style tournament)
const MAKEUP_MOODS = [
  { id: "soft-glow", label: "소프트 글로우", desc: "자연스러운 윤기" },
  { id: "cool-chic", label: "쿨 시크", desc: "도시적이고 세련된" },
  { id: "effortless", label: "꾸안꾸 내추럴", desc: "안 꾸민 듯 예쁜" },
  { id: "glam", label: "글램", desc: "화려하고 임팩트 있는" }
];
