import {
  INITIAL_AVATAR_PROFILE,
  PRESET_PRODUCTS,
  type Lang,
  type ProductCandidate,
} from './sispickData.ts';

export type CatalogItemSource = 'olive_young_reference' | 'imported_catalog';

export interface CatalogProduct {
  id: string;
  brand: string;
  brandEn: string;
  name: string;
  nameEn: string;
  variant: string;
  variantEn: string;
  category: string;
  categoryEn: string;
  spec: string;
  specEn: string;
  price: number | null;
  contrast: string;
  contrastEn: string;
  keyIngredients: string[];
  keyIngredientsEn: string[];
  packagingCues: string;
  imageUrl?: string;
  catalogSource: CatalogItemSource;
}

const IMPORTED_CATALOG_STORAGE_KEY = 'sispick_imported_catalog_v1';

export function sanitizeHttpImageUrl(raw?: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return undefined;
  } catch {
    return undefined;
  }
}

const CATEGORY_EN_MAP: Record<string, string> = {
  선크림: 'Sunscreen',
  쿠션: 'Cushion',
  틴트: 'Lip Tint',
  세럼: 'Serum',
  토너: 'Toner',
  크림: 'Cream',
  로션: 'Lotion',
  패드: 'Toner Pad',
  클렌저: 'Cleanser',
};

function cleanPresetVariant(spec?: string): string {
  if (!spec) return '';
  return spec
    .replace(/\s*\((1\+1\s*기획세트|1\+1\s*Duo\s*Set|단품|Single|본품\+리필\s*기획|Main\s*\+\s*Refill)\)/gi, '')
    .trim();
}

function buildFromPresets(): CatalogProduct[] {
  const items: CatalogProduct[] = [];
  for (const [cat, products] of Object.entries(PRESET_PRODUCTS)) {
    for (const p of products) {
      const cleanVarKo = cleanPresetVariant(p.spec);
      const cleanVarEn = cleanPresetVariant(p.specEn || p.spec);
      items.push({
        id: `oy-preset-${cat}-${p.id}`,
        brand: p.brand,
        brandEn: p.brandEn || p.brand,
        name: p.name,
        nameEn: p.nameEn || p.name,
        variant: cleanVarKo,
        variantEn: cleanVarEn,
        category: cat,
        categoryEn: CATEGORY_EN_MAP[cat] || cat,
        spec: p.spec || '',
        specEn: p.specEn || p.spec || '',
        price: typeof p.price === 'number' && p.price > 0 ? p.price : null,
        contrast: p.contrast,
        contrastEn: p.contrastEn || p.contrast,
        keyIngredients: p.keyIngredients || [],
        keyIngredientsEn: p.keyIngredientsEn || p.keyIngredients || [],
        packagingCues: '',
        imageUrl: sanitizeHttpImageUrl(p.imageUrl),
        catalogSource: 'olive_young_reference',
      });
    }
  }
  return items;
}

// Reference Olive Young Korea beauty catalog entries (including distinct product lines,
// sizes, and shades for visual + text disambiguation). Prices/ingredients are left null/empty
// unless present in verified presets so unverified figures are never fabricated.
const ADDITIONAL_REFERENCE_CATALOG: CatalogProduct[] = [
  {
    id: 'oy-ref-roundlab-birch-moist-sun',
    brand: '라운드랩',
    brandEn: 'Round Lab',
    name: '라운드랩 자작나무 수분 선크림',
    nameEn: 'Round Lab Birch Juice Moisturizing Sunscreen',
    variant: '50ml',
    variantEn: '50ml',
    category: '선크림',
    categoryEn: 'Sunscreen',
    spec: '50ml',
    specEn: '50ml',
    price: null,
    contrast: '에센스처럼 촉촉한 투명 무백탁 수분 선크림',
    contrastEn: 'Essence-like hydrating clear chemical sunscreen',
    keyIngredients: [],
    keyIngredientsEn: [],
    packagingCues: 'White cylindrical tube with sky-blue mountain/birch illustration and dark navy/blue text "자작나무 수분 선크림" (no pink/tone-up label)',
    catalogSource: 'olive_young_reference',
  },
  {
    id: 'oy-ref-dalba-essence-sun',
    brand: '달바',
    brandEn: "d'Alba",
    name: '달바 워터풀 에센스 선크림',
    nameEn: "d'Alba Waterfull Essence Sun Cream",
    variant: '50ml',
    variantEn: '50ml',
    category: '선크림',
    categoryEn: 'Sunscreen',
    spec: '50ml',
    specEn: '50ml',
    price: null,
    contrast: '백탁 없는 투명 수분 에센스 선크림',
    contrastEn: 'Clear dewy essence sunscreen without pink tint',
    keyIngredients: [],
    keyIngredientsEn: [],
    packagingCues: 'Light sky-blue & white tube with gold cap/accents (contrast with pink tube of Tone-Up)',
    catalogSource: 'olive_young_reference',
  },
  {
    id: 'oy-ref-drg-green-mild-sun',
    brand: '닥터지',
    brandEn: 'Dr.G',
    name: '닥터지 그린 마일드 업 선 플러스',
    nameEn: 'Dr.G Green Mild Up Sun+',
    variant: '50ml',
    variantEn: '50ml',
    category: '선크림',
    categoryEn: 'Sunscreen',
    spec: '50ml',
    specEn: '50ml',
    price: null,
    contrast: '민감성 피부용 순한 무기자차 선크림',
    contrastEn: 'Gentle zinc-oxide mineral sunscreen for sensitive skin',
    keyIngredients: [],
    keyIngredientsEn: [],
    packagingCues: 'White tube with green accent strip/label (vs orange/peach strip on Brightening Up Sun+)',
    catalogSource: 'olive_young_reference',
  },
  {
    id: 'oy-ref-boj-relief-sun',
    brand: '조선미녀',
    brandEn: 'Beauty of Joseon',
    name: '조선미녀 맑은쌀선크림',
    nameEn: 'Beauty of Joseon Relief Sun: Rice + Probiotics',
    variant: '50ml',
    variantEn: '50ml',
    category: '선크림',
    categoryEn: 'Sunscreen',
    spec: '50ml',
    specEn: '50ml',
    price: null,
    contrast: '부드러운 크림 제형 유기자차 선크림',
    contrastEn: 'Creamy lightweight rice + probiotics chemical sunscreen',
    keyIngredients: [],
    keyIngredientsEn: [],
    packagingCues: 'Matte beige/ivory squeeze tube with minimalist black serif/Hangul typography',
    catalogSource: 'olive_young_reference',
  },
  {
    id: 'oy-ref-skin1004-hyalu-sun',
    brand: '스킨1004',
    brandEn: 'SKIN1004',
    name: '스킨1004 마다가스카르 센텔라 히알루-시카 워터핏 선 세럼',
    nameEn: 'SKIN1004 Madagascar Centella Hyalu-Cica Water-Fit Sun Serum',
    variant: '50ml',
    variantEn: '50ml',
    category: '선크림',
    categoryEn: 'Sunscreen',
    spec: '50ml',
    specEn: '50ml',
    price: null,
    contrast: '워터리 선 세럼 제형, 가벼운 밀착',
    contrastEn: 'Watery serum-like lightweight sunscreen',
    keyIngredients: [],
    keyIngredientsEn: [],
    packagingCues: 'Slender white/sky-blue pump bottle with blue cap',
    catalogSource: 'olive_young_reference',
  },
  {
    id: 'oy-ref-torriden-serum-50',
    brand: '토리든',
    brandEn: 'Torriden',
    name: '토리든 다이브인 저분자 히알루론산 세럼',
    nameEn: 'Torriden DIVE-IN Low Molecular Hyaluronic Acid Serum',
    variant: '50ml',
    variantEn: '50ml',
    category: '세럼',
    categoryEn: 'Serum',
    spec: '50ml',
    specEn: '50ml',
    price: null,
    contrast: '산뜻하게 스며드는 수분 세럼 (표준 50ml)',
    contrastEn: 'Fast-absorbing hyaluronic hydration serum (50ml)',
    keyIngredients: ['5D 복합 히알루론산', '판테놀'],
    keyIngredientsEn: ['5D Hyaluronic Acid', 'Panthenol'],
    packagingCues: 'Translucent pastel sky-blue dropper bottle with white label and dropper cap (standard 50ml)',
    catalogSource: 'olive_young_reference',
  },
  {
    id: 'oy-ref-torriden-serum-100',
    brand: '토리든',
    brandEn: 'Torriden',
    name: '토리든 다이브인 저분자 히알루론산 세럼',
    nameEn: 'Torriden DIVE-IN Low Molecular Hyaluronic Acid Serum',
    variant: '100ml 대용량',
    variantEn: '100ml Jumbo',
    category: '세럼',
    categoryEn: 'Serum',
    spec: '100ml',
    specEn: '100ml',
    price: null,
    contrast: '대용량 100ml 수분 세럼',
    contrastEn: 'Jumbo 100ml hydrating hyaluronic serum',
    keyIngredients: ['5D 복합 히알루론산', '판테놀'],
    keyIngredientsEn: ['5D Hyaluronic Acid', 'Panthenol'],
    packagingCues: 'Tall translucent pastel sky-blue dropper/pump bottle with 100ml / 대용량 marking',
    catalogSource: 'olive_young_reference',
  },
  {
    id: 'oy-ref-torriden-cream',
    brand: '토리든',
    brandEn: 'Torriden',
    name: '토리든 다이브인 저분자 히알루론산 수딩 크림',
    nameEn: 'Torriden DIVE-IN Low Molecular Hyaluronic Acid Soothing Cream',
    variant: '100ml',
    variantEn: '100ml',
    category: '크림',
    categoryEn: 'Cream',
    spec: '100ml',
    specEn: '100ml',
    price: null,
    contrast: '젤 크림 타입 수분 진정 크림',
    contrastEn: 'Lightweight gel-cream soothing moisturizer',
    keyIngredients: [],
    keyIngredientsEn: [],
    packagingCues: 'Pastel sky-blue jar or squeeze tube labeled "수딩 크림" / "Soothing Cream"',
    catalogSource: 'olive_young_reference',
  },
  {
    id: 'oy-ref-anua-toner-250',
    brand: '아누아',
    brandEn: 'Anua',
    name: '아누아 어성초 77 수딩 토너',
    nameEn: 'Anua Heartleaf 77% Soothing Toner',
    variant: '250ml',
    variantEn: '250ml',
    category: '토너',
    categoryEn: 'Toner',
    spec: '250ml',
    specEn: '250ml',
    price: null,
    contrast: '진정 데일리 워터 토너 (250ml)',
    contrastEn: 'Calming daily watery toner (250ml)',
    keyIngredients: ['어성초추출물', '판테놀'],
    keyIngredientsEn: ['Heartleaf Extract', 'Panthenol'],
    packagingCues: 'Clear frosted cylindrical bottle with white screw cap and bold "77%" text (250ml)',
    catalogSource: 'olive_young_reference',
  },
  {
    id: 'oy-ref-anua-toner-500',
    brand: '아누아',
    brandEn: 'Anua',
    name: '아누아 어성초 77 수딩 토너',
    nameEn: 'Anua Heartleaf 77% Soothing Toner',
    variant: '500ml 대용량',
    variantEn: '500ml Jumbo',
    category: '토너',
    categoryEn: 'Toner',
    spec: '500ml',
    specEn: '500ml',
    price: null,
    contrast: '진정 데일리 워터 토너 대용량 (500ml)',
    contrastEn: 'Calming daily watery toner jumbo (500ml)',
    keyIngredients: ['어성초추출물', '판테놀'],
    keyIngredientsEn: ['Heartleaf Extract', 'Panthenol'],
    packagingCues: 'Large clear cylindrical bottle with white cap and bold "77%" text (500ml)',
    catalogSource: 'olive_young_reference',
  },
  {
    id: 'oy-ref-aestura-cream-80',
    brand: '에스트라',
    brandEn: 'AESTURA',
    name: '에스트라 아토베리어 365 크림',
    nameEn: 'AESTURA Atobarrier 365 Cream',
    variant: '80ml',
    variantEn: '80ml',
    category: '크림',
    categoryEn: 'Cream',
    spec: '80ml',
    specEn: '80ml',
    price: null,
    contrast: '세라마이드 캡슐 고보습 장벽 크림',
    contrastEn: 'Ceramide-capsule skin barrier repair cream',
    keyIngredients: [],
    keyIngredientsEn: [],
    packagingCues: 'White matte squeeze tube with blue/teal "365" band and "CREAM / 크림" label',
    catalogSource: 'olive_young_reference',
  },
  {
    id: 'oy-ref-aestura-lotion-150',
    brand: '에스트라',
    brandEn: 'AESTURA',
    name: '에스트라 아토베리어 365 로션',
    nameEn: 'AESTURA Atobarrier 365 Lotion',
    variant: '150ml',
    variantEn: '150ml',
    category: '로션',
    categoryEn: 'Lotion',
    spec: '150ml',
    specEn: '150ml',
    price: null,
    contrast: '가벼운 밀착감의 장벽 보습 로션',
    contrastEn: 'Lightweight ceramide barrier lotion',
    keyIngredients: [],
    keyIngredientsEn: [],
    packagingCues: 'Tall white bottle with pump/cap and blue "365" band labeled "LOTION / 로션"',
    catalogSource: 'olive_young_reference',
  },
  {
    id: 'oy-ref-romand-jlt-23',
    brand: '롬앤',
    brandEn: 'rom&nd',
    name: '롬앤 쥬시 래스팅 틴트',
    nameEn: 'rom&nd Juicy Lasting Tint',
    variant: '#23 누카다미아 · 5.5g',
    variantEn: '#23 Nucadamia · 5.5g',
    category: '틴트',
    categoryEn: 'Lip Tint',
    spec: '5.5g',
    specEn: '5.5g',
    price: null,
    contrast: '차분한 레드 브라운 누드 광택 틴트',
    contrastEn: 'Warm muted red-brown nude glossy tint',
    keyIngredients: [],
    keyIngredientsEn: [],
    packagingCues: 'Cylindrical muted red-brown tube matching shade #23 Nucadamia with vertical "Juicy Lasting Tint" text',
    catalogSource: 'olive_young_reference',
  },
  {
    id: 'oy-ref-romand-jlt-06',
    brand: '롬앤',
    brandEn: 'rom&nd',
    name: '롬앤 쥬시 래스팅 틴트',
    nameEn: 'rom&nd Juicy Lasting Tint',
    variant: '#06 피그피그 · 5.5g',
    variantEn: '#06 Figfig · 5.5g',
    category: '틴트',
    categoryEn: 'Lip Tint',
    spec: '5.5g',
    specEn: '5.5g',
    price: null,
    contrast: '쿨톤 무화과 로즈 MLBB 광택 틴트',
    contrastEn: 'Cool-toned fig MLBB glossy tint',
    keyIngredients: [],
    keyIngredientsEn: [],
    packagingCues: 'Cylindrical deep fig-rose tube matching shade #06 Figfig with vertical "Juicy Lasting Tint" text',
    catalogSource: 'olive_young_reference',
  },
  {
    id: 'oy-ref-laneige-neo-matte-21n',
    brand: '라네즈',
    brandEn: 'LANEIGE',
    name: '라네즈 네오 쿠션 매트',
    nameEn: 'LANEIGE Neo Cushion Matte',
    variant: '21N 베이지',
    variantEn: '21N Beige',
    category: '쿠션',
    categoryEn: 'Cushion',
    spec: '15g',
    specEn: '15g',
    price: null,
    contrast: '21호 뉴트럴 베이지 세미매트 쿠션',
    contrastEn: 'Shade 21N neutral beige matte cushion',
    keyIngredients: [],
    keyIngredientsEn: [],
    packagingCues: 'Rounded square pastel mint-green compact case (Matte edition)',
    catalogSource: 'olive_young_reference',
  },
  {
    id: 'oy-ref-laneige-neo-glow-21n',
    brand: '라네즈',
    brandEn: 'LANEIGE',
    name: '라네즈 네오 쿠션 글로우',
    nameEn: 'LANEIGE Neo Cushion Glow',
    variant: '21N 베이지',
    variantEn: '21N Beige',
    category: '쿠션',
    categoryEn: 'Cushion',
    spec: '15g',
    specEn: '15g',
    price: null,
    contrast: '21호 뉴트럴 베이지 물광 글로우 쿠션',
    contrastEn: 'Shade 21N neutral beige dewy glow cushion',
    keyIngredients: [],
    keyIngredientsEn: [],
    packagingCues: 'Rounded square pastel baby-pink compact case (Glow edition, vs mint for Matte)',
    catalogSource: 'olive_young_reference',
  },
  {
    id: 'oy-ref-hince-cushion-21',
    brand: '힌스',
    brandEn: 'hince',
    name: '힌스 세컨 스킨 메쉬 매트 쿠션',
    nameEn: 'hince Second Skin Mesh Matte Cushion',
    variant: '21 아이보리',
    variantEn: '21 Ivory',
    category: '쿠션',
    categoryEn: 'Cushion',
    spec: '12g',
    specEn: '12g',
    price: null,
    contrast: '21호 화사한 뉴트럴 아이보리 메쉬 매트 쿠션',
    contrastEn: 'Shade 21 Ivory silky mesh matte cushion',
    keyIngredients: [],
    keyIngredientsEn: [],
    packagingCues: 'Minimalist matte warm-grey/ivory pebble-shaped compact with embossed hince logo',
    catalogSource: 'olive_young_reference',
  },
  {
    id: 'oy-ref-wellage-ampoule',
    brand: '웰라쥬',
    brandEn: 'WELLAGE',
    name: '웰라쥬 리얼 히알루로닉 블루 100 앰플',
    nameEn: 'WELLAGE Real Hyaluronic Blue 100 Ampoule',
    variant: '100ml',
    variantEn: '100ml',
    category: '세럼',
    categoryEn: 'Serum',
    spec: '100ml',
    specEn: '100ml',
    price: null,
    contrast: '순수 히알루론산 고보습 워터리 앰플',
    contrastEn: 'Pure hyaluronic acid hydrating watery ampoule',
    keyIngredients: [],
    keyIngredientsEn: [],
    packagingCues: 'Cobalt-blue dropper bottle with silver/white band and "REAL HYALURONIC BLUE 100"',
    catalogSource: 'olive_young_reference',
  },
  {
    id: 'oy-ref-mediheal-madecassoside-pad',
    brand: '메디힐',
    brandEn: 'MEDIHEAL',
    name: '메디힐 마데카소사이드 흔적 패드',
    nameEn: 'MEDIHEAL Madecassoside Blemish Pad',
    variant: '100매',
    variantEn: '100 Pads',
    category: '패드',
    categoryEn: 'Toner Pad',
    spec: '100매',
    specEn: '100 Pads',
    price: null,
    contrast: '진정·잡티 흔적 케어 사각 거즈 패드',
    contrastEn: 'Soothing blemish-care square gauze toner pads',
    keyIngredients: [],
    keyIngredientsEn: [],
    packagingCues: 'Square pastel mint-teal tub with flip lid and "MADECASSOSIDE" label',
    catalogSource: 'olive_young_reference',
  },
  {
    id: 'oy-ref-manyo-cleansing-oil',
    brand: '마녀공장',
    brandEn: 'ma:nyo',
    name: '마녀공장 퓨어 클렌징 오일',
    nameEn: 'ma:nyo Pure Cleansing Oil',
    variant: '200ml',
    variantEn: '200ml',
    category: '클렌저',
    categoryEn: 'Cleanser',
    spec: '200ml',
    specEn: '200ml',
    price: null,
    contrast: '블랙헤드·메이크업 딥 클렌징 오일',
    contrastEn: 'Deep-cleansing botanical facial oil',
    keyIngredients: [],
    keyIngredientsEn: [],
    packagingCues: 'Amber-yellow translucent pump bottle with minimalist black text "Pure Cleansing Oil"',
    catalogSource: 'olive_young_reference',
  },
];

// Include any distinct items from INITIAL_AVATAR_PROFILE not already covered
function buildFromPouchSeed(existing: CatalogProduct[]): CatalogProduct[] {
  const existingNames = new Set(existing.map((i) => i.name));
  const extra: CatalogProduct[] = [];
  for (const p of INITIAL_AVATAR_PROFILE.pouchItems) {
    if (existingNames.has(p.name)) continue;
    extra.push({
      id: `oy-seed-pouch-${p.id}`,
      brand: p.name.split(' ')[0] || 'K-Beauty',
      brandEn: (p.nameEn || p.name).split(' ')[0] || 'K-Beauty',
      name: p.name,
      nameEn: p.nameEn || p.name,
      variant: '',
      variantEn: '',
      category: '스킨케어',
      categoryEn: 'Skincare',
      spec: '',
      specEn: '',
      price: null,
      contrast: p.reason,
      contrastEn: p.reasonEn || p.reason,
      keyIngredients: p.keySignals || [],
      keyIngredientsEn: p.keySignalsEn || p.keySignals || [],
      packagingCues: '',
      catalogSource: 'olive_young_reference',
    });
  }
  return extra;
}

const PRESET_CATALOG_ITEMS = buildFromPresets();
export const OLIVE_YOUNG_REFERENCE_CATALOG: CatalogProduct[] = [
  ...PRESET_CATALOG_ITEMS,
  ...ADDITIONAL_REFERENCE_CATALOG,
  ...buildFromPouchSeed([...PRESET_CATALOG_ITEMS, ...ADDITIONAL_REFERENCE_CATALOG]),
];

export function loadImportedCatalog(): CatalogProduct[] {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return [];
    const raw = window.localStorage.getItem(IMPORTED_CATALOG_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is CatalogProduct =>
        Boolean(item && typeof item.name === 'string' && item.name.trim())
    );
  } catch {
    return [];
  }
}

export function saveImportedCatalog(items: CatalogProduct[]): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(IMPORTED_CATALOG_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage quota errors
  }
}

export function clearImportedCatalog(): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.removeItem(IMPORTED_CATALOG_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function parseImportedCatalogText(
  rawText: string,
  lang: Lang
): { items: CatalogProduct[]; error?: string } {
  const trimmed = rawText.trim();
  if (!trimmed) {
    return {
      items: [],
      error:
        lang === 'en'
          ? 'Please paste JSON or CSV catalog data, or choose a file.'
          : 'JSON 또는 CSV 카탈로그 데이터를 입력하거나 파일을 선택해 주세요.',
    };
  }

  // Try JSON first
  if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
    try {
      const parsed = JSON.parse(trimmed);
      const list = Array.isArray(parsed)
        ? parsed
        : Array.isArray(parsed?.products)
        ? parsed.products
        : Array.isArray(parsed?.items)
        ? parsed.items
        : null;
      if (!list) {
        return {
          items: [],
          error:
            lang === 'en'
              ? 'JSON must be an array of products or an object with a "products" array.'
              : 'JSON은 제품 배열이거나 "products" 배열을 포함한 객체여야 합니다.',
        };
      }
      const normalized: CatalogProduct[] = [];
      for (let i = 0; i < list.length; i++) {
        const r = list[i] as Record<string, unknown>;
        const name = String(r?.name || r?.productName || '').trim();
        if (!name) continue;
        const brand = String(r?.brand || name.split(' ')[0] || '').trim();
        const variant = String(r?.variant || r?.option || r?.shade || r?.size || '').trim();
        const spec = String(r?.spec || variant || '').trim();
        const priceNum = Number(r?.price);
        const ingredients = Array.isArray(r?.keyIngredients)
          ? r.keyIngredients.map((x) => String(x).trim()).filter(Boolean)
          : typeof r?.ingredients === 'string'
          ? r.ingredients
              .split(/[,|]/)
              .map((s) => s.trim())
              .filter(Boolean)
          : [];
        normalized.push({
          id: `oy-import-${Date.now()}-${i}`,
          brand,
          brandEn: String(r?.brandEn || brand).trim(),
          name,
          nameEn: String(r?.nameEn || name).trim(),
          variant,
          variantEn: String(r?.variantEn || variant).trim(),
          category: String(r?.category || '스킨케어').trim(),
          categoryEn: String(r?.categoryEn || r?.category || 'Skincare').trim(),
          spec,
          specEn: String(r?.specEn || spec).trim(),
          price: Number.isFinite(priceNum) && priceNum > 0 ? Math.round(priceNum) : null,
          contrast: String(r?.contrast || r?.summary || '').trim(),
          contrastEn: String(r?.contrastEn || r?.contrast || '').trim(),
          keyIngredients: ingredients,
          keyIngredientsEn: ingredients,
          packagingCues: String(r?.packagingCues || '').trim(),
          imageUrl: sanitizeHttpImageUrl(r?.imageUrl),
          catalogSource: 'imported_catalog',
        });
      }
      if (normalized.length === 0) {
        return {
          items: [],
          error:
            lang === 'en'
              ? 'No valid products with a "name" field were found in the JSON.'
              : 'JSON에서 유효한 제품명("name") 항목을 찾지 못했습니다.',
        };
      }
      return { items: normalized.slice(0, 250) };
    } catch {
      return {
        items: [],
        error:
          lang === 'en'
            ? 'Invalid JSON format. Check brackets and quotes.'
            : '유효한 JSON 형식이 아닙니다. 괄호와 따옴표를 확인해 주세요.',
      };
    }
  }

  // Fallback: CSV (header row: brand,name,variant,category,spec,price,ingredients,imageUrl)
  const lines = trimmed
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length === 0) {
    return {
      items: [],
      error:
        lang === 'en'
          ? 'Catalog file is empty.'
          : '카탈로그 내용이 비어 있습니다.',
    };
  }

  const splitCsvLine = (line: string) => {
    const cells: string[] = [];
    let current = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        inQuotes = !inQuotes;
      } else if (ch === ',' && !inQuotes) {
        cells.push(current.trim());
        current = '';
      } else {
        current += ch;
      }
    }
    cells.push(current.trim());
    return cells;
  };

  const firstCells = splitCsvLine(lines[0]).map((c) => c.toLowerCase());
  const hasHeader =
    firstCells.includes('name') ||
    firstCells.includes('brand') ||
    firstCells.includes('제품명');
  const dataLines = hasHeader ? lines.slice(1) : lines;

  const colIdx = (keys: string[], fallback: number) => {
    if (!hasHeader) return fallback;
    const found = firstCells.findIndex((c) => keys.includes(c));
    return found >= 0 ? found : fallback;
  };

  const idxBrand = colIdx(['brand', '브랜드'], 0);
  const idxName = colIdx(['name', 'productname', '제품명'], 1);
  const idxVariant = colIdx(['variant', 'option', 'shade', 'size', '옵션'], 2);
  const idxCategory = colIdx(['category', '카테고리'], 3);
  const idxSpec = colIdx(['spec', '용량'], 4);
  const idxPrice = colIdx(['price', '가격'], 5);
  const idxIng = colIdx(['ingredients', 'keyingredients', '성분'], 6);
  const idxImg = colIdx(['imageurl', 'image', '이미지'], 7);

  const items: CatalogProduct[] = [];
  for (let i = 0; i < dataLines.length; i++) {
    const cols = splitCsvLine(dataLines[i]);
    const name = (cols[idxName] || '').trim();
    if (!name) continue;
    const brand = (cols[idxBrand] || name.split(' ')[0] || '').trim();
    const variant = (cols[idxVariant] || '').trim();
    const category = (cols[idxCategory] || '스킨케어').trim();
    const spec = (cols[idxSpec] || variant || '').trim();
    const priceNum = Number((cols[idxPrice] || '').replace(/[^0-9]/g, ''));
    const ingredients = (cols[idxIng] || '')
      .split(/[|;]/)
      .map((s) => s.trim())
      .filter(Boolean);
    items.push({
      id: `oy-import-csv-${Date.now()}-${i}`,
      brand,
      brandEn: brand,
      name,
      nameEn: name,
      variant,
      variantEn: variant,
      category,
      categoryEn: CATEGORY_EN_MAP[category] || category,
      spec,
      specEn: spec,
      price: Number.isFinite(priceNum) && priceNum > 0 ? priceNum : null,
      contrast: variant ? `${brand} · ${variant}` : brand,
      contrastEn: variant ? `${brand} · ${variant}` : brand,
      keyIngredients: ingredients,
      keyIngredientsEn: ingredients,
      packagingCues: '',
      imageUrl: sanitizeHttpImageUrl(cols[idxImg]),
      catalogSource: 'imported_catalog',
    });
  }

  if (items.length === 0) {
    return {
      items: [],
      error:
        lang === 'en'
          ? 'Could not parse any valid rows from CSV.'
          : 'CSV에서 유효한 제품 행을 읽지 못했습니다.',
    };
  }
  return { items: items.slice(0, 250) };
}

export function catalogMatchToProductCandidate(
  params: {
    id: string;
    brand: string;
    brandEn?: string;
    name: string;
    nameEn?: string;
    variant?: string;
    variantEn?: string;
    category?: string;
    spec?: string;
    specEn?: string;
    price?: number | null;
    contrast?: string;
    contrastEn?: string;
    keyIngredients?: string[];
    keyIngredientsEn?: string[];
    catalogSource?: ProductCandidate['catalogSource'];
    catalogId?: string | null;
    capturedThumbnailUrl?: string;
    referenceImageUrl?: string;
  },
  lang: Lang
): ProductCandidate {
  const displaySpec = params.spec || params.variant || '';
  const displaySpecEn = params.specEn || params.variantEn || displaySpec;
  return {
    id: params.id,
    name: params.name,
    nameEn: params.nameEn || params.name,
    brand: params.brand,
    brandEn: params.brandEn || params.brand,
    variant: params.variant || undefined,
    variantEn: params.variantEn || params.variant || undefined,
    entrySource: 'photo_scan',
    catalogSource: params.catalogSource || 'vision_detected',
    catalogId: params.catalogId || undefined,
    price: typeof params.price === 'number' && params.price > 0 ? params.price : null,
    spec: displaySpec,
    specEn: displaySpecEn,
    contrast:
      params.contrast ||
      (lang === 'en'
        ? 'Identified from uploaded product photo'
        : '촬영한 제품 사진에서 스캔됨'),
    contrastEn: params.contrastEn || params.contrast || 'Identified from uploaded product photo',
    keyIngredients: params.keyIngredients || [],
    keyIngredientsEn: params.keyIngredientsEn || params.keyIngredients || [],
    imageUrl: params.capturedThumbnailUrl || params.referenceImageUrl,
    hazard: false,
    hazardNote:
      params.keyIngredients && params.keyIngredients.length > 0
        ? lang === 'en'
          ? 'Matched catalog ingredient list.'
          : '카탈로그 기준 성분 정보입니다.'
        : lang === 'en'
        ? 'Ingredient list not verified from photo.'
        : '사진만으로는 전성분 확인이 제한적입니다.',
    hazardNoteEn:
      params.keyIngredients && params.keyIngredients.length > 0
        ? 'Matched catalog ingredient list.'
        : 'Ingredient list not verified from photo.',
    altTip: '',
    altTipEn: '',
  };
}
