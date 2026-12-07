import type {
  Lang,
  PouchItem,
  ProductCandidate,
  ShoppingPreferences,
  TodayPreferences,
  UnnieKey,
  UserAvatarProfile,
} from '../data/sispickData';
import type { CatalogProduct } from '../data/oliveYoungCatalog';

export interface ImageAttachment {
  base64: string;
  mimeType: string;
  previewUrl?: string;
}

export async function fileToImageAttachment(file: File): Promise<ImageAttachment> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      const img = new Image();
      img.onload = () => {
        const maxDim = 1024;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          if (width >= height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          const commaIdx = dataUrl.indexOf(',');
          resolve({
            base64: commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : dataUrl,
            mimeType: file.type || 'image/jpeg',
            previewUrl: dataUrl,
          });
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const compressedUrl = canvas.toDataURL('image/jpeg', 0.82);
        const commaIdx = compressedUrl.indexOf(',');
        resolve({
          base64: compressedUrl.slice(commaIdx + 1),
          mimeType: 'image/jpeg',
          previewUrl: compressedUrl,
        });
      };
      img.onerror = () => reject(new Error('이미지를 디코딩할 수 없습니다.'));
      img.src = dataUrl;
    };
    reader.onerror = () => reject(new Error('이미지를 읽을 수 없습니다.'));
    reader.readAsDataURL(file);
  });
}

async function postJson<T>(url: string, body: unknown): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 60000);
  let res: Response;
  try {
    res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
  } catch (err) {
    clearTimeout(timer);
    if (controller.signal.aborted) {
      throw new Error('AI 응답이 너무 오래 걸려요. 잠시 후 다시 시도해 주세요. (AI is busy, please try again.)');
    }
    throw err;
  }
  clearTimeout(timer);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `요청 처리 중 오류가 발생했습니다. (${res.status})`);
  }
  return data as T;
}

export interface IdentifyProductsResponse {
  detectedCategory: string;
  candidates: ProductCandidate[];
}

export function identifyProducts(params: {
  queryText?: string;
  images?: Array<{ base64: string; mimeType: string }>;
  category?: string;
  unnieKey: UnnieKey;
  mbti: string;
  userProfile: UserAvatarProfile;
  lang: Lang;
}): Promise<IdentifyProductsResponse> {
  return postJson('/api/ai/identify-products', params);
}

export interface PouchCheckResponse {
  unnieComment: string;
  thisOrThatQuestion: string;
  productChecks: Array<{
    id: string;
    hazard: boolean;
    note: string;
  }>;
}

export interface FinalVerdictResponse {
  winnerId: string | null;
  winnerName: string;
  headline: string;
  reasoning: string;
  gutPickMatchMessage: string;
  cautionNote: string;
  priceValueTip: string;
  wrapUpLine: string;
  eonniOneLiner?: string;
  whyItFits?: string[];
  tradeOff?: string;
  memoryNoteKo?: string;
  memoryNoteEn?: string;
}

export function analyzeDecision(params: {
  mode: 'pouch_check' | 'final_verdict' | 'quick_pick';
  unnieKey: UnnieKey;
  mbti: string;
  category: string;
  userProfile: UserAvatarProfile;
  shoppingPreferences?: ShoppingPreferences;
  todayPreferences?: TodayPreferences;
  constrainedVerdict?: {
    verdictStatus: 'clear_winner' | 'needs_verification' | 'no_match';
    winnerId: string | null;
    disqualifiedIds: string[];
    unverifiedIds: string[];
  };
  candidates: ProductCandidate[];
  gutPickId?: string | null;
  q1?: string[];
  q2?: string[];
  testerTags?: string[];
  thisOrThatChoice?: string | null;
  lang: Lang;
}): Promise<PouchCheckResponse | FinalVerdictResponse> {
  return postJson('/api/ai/analyze-decision', params);
}

export interface AvatarDiagnosisResponse {
  skinSummary: string;
  skinAnalysis: string;
  recommendedIngredients: string[];
  avoidIngredients: string[];
  unnieAdvice: string;
  earnedBadge: string;
}

export function diagnoseAvatar(params: {
  unnieKey: UnnieKey;
  mbti: string;
  level: number;
  balanceAnswers: Array<{ dim: string; chosen: string; tag: string }>;
  personalColor: string;
  makeupMood: string;
  pouchItems: PouchItem[];
  lang: Lang;
}): Promise<AvatarDiagnosisResponse> {
  return postJson('/api/ai/diagnose-avatar', params);
}

export interface ScanProductMatch {
  catalogId: string | null;
  catalogSource:
    | 'olive_young_reference'
    | 'imported_catalog'
    | 'vision_detected';
  brand: string;
  brandEn: string;
  name: string;
  nameEn: string;
  variant: string;
  variantEn: string;
  verifiedShadeOrSize: boolean;
  category: string;
  categoryEn: string;
  spec: string;
  specEn: string;
  price: number | null;
  contrast: string;
  contrastEn: string;
  keyIngredients: string[];
  keyIngredientsEn: string[];
  referenceImageUrl?: string;
  confidence: 'high' | 'medium' | 'low';
  packagingMatchScore: number;
  textMatchReason: string;
}

export interface ScanProductResponse {
  scanStatus: 'matched' | 'ambiguous' | 'unreadable';
  uncertaintyReason: string;
  visualEvidence: {
    visibleText: string;
    packagingDescription: string;
    blurryOrOccluded: boolean;
    multipleProductsDetected: boolean;
  };
  detectedCategory: string;
  detectedCategoryEn: string;
  catalogSummary: {
    liveCatalogConnected: boolean;
    referenceCount: number;
    importedCount: number;
  };
  matches: ScanProductMatch[];
}

export function scanProductFromPhoto(params: {
  image: { base64: string; mimeType: string };
  importedCatalogItems?: CatalogProduct[];
  lang: Lang;
}): Promise<ScanProductResponse> {
  return postJson('/api/ai/scan-product', params);
}

export function scanProductName(params: {
  image: { base64: string; mimeType: string };
  lang: Lang;
}): Promise<{
  detectedName: string;
  detectedNameKo?: string;
  detectedNameEn?: string;
}> {
  return postJson('/api/ai/scan-product-name', params);
}

export interface PouchItemAnalysisResponse {
  detectedName: string;
  nameKo?: string;
  nameEn?: string;
  keySignals: string[];
  keySignalsEn?: string[];
  aiMemoryNote: string;
  aiMemoryNoteEn?: string;
}

export function analyzePouchItem(params: {
  name?: string;
  reaction: 'love' | 'bad';
  reason: string;
  store: string;
  image?: { base64: string; mimeType: string } | null;
  lang: Lang;
}): Promise<PouchItemAnalysisResponse> {
  return postJson('/api/ai/analyze-pouch-item', params);
}

export function translatePouchItems(params: {
  targetLang: Lang;
  items: Array<{
    id: number;
    name: string;
    reason?: string;
    keySignals?: string[];
    aiMemoryNote?: string;
  }>;
}): Promise<{
  translated: Array<{
    id: number;
    name: string;
    reason: string;
    keySignals: string[];
    aiMemoryNote: string;
  }>;
}> {
  return postJson('/api/ai/translate-pouch-items', params);
}

export async function streamUnnieChat(params: {
  messages: Array<{ role: 'user' | 'assistant'; content: string }>;
  unnieKey: UnnieKey;
  mbti: string;
  userProfile: UserAvatarProfile;
  activeCandidates?: ProductCandidate[];
  image?: { base64: string; mimeType: string } | null;
  lang: Lang;
  onChunk: (text: string) => void;
}): Promise<void> {
  const { onChunk, ...payload } = params;
  const res = await fetch('/api/ai/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const errData = await res.json().catch(() => ({}));
    throw new Error(errData.error || `채팅 연결에 실패했습니다. (${res.status})`);
  }

  const reader = res.body?.getReader();
  if (!reader) {
    throw new Error('스트림을 읽을 수 없습니다.');
  }

  const decoder = new TextDecoder();
  let buffer = '';

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    const lines = buffer.split('\n');
    buffer = lines.pop() ?? '';

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed.startsWith('data:')) continue;
      const jsonStr = trimmed.slice(5).trim();
      if (!jsonStr) continue;
      const parsed = JSON.parse(jsonStr) as {
        text?: string;
        done?: boolean;
        error?: string;
      };
      if (parsed.error) {
        throw new Error(parsed.error);
      }
      if (parsed.text) {
        onChunk(parsed.text);
      }
    }
  }
}

export interface OliveYoungLookupResponse {
  found: boolean;
  productName?: string;
  brand?: string;
  price?: number | null;
  originalPrice?: number | null;
  pricePerUnit?: string;
  volume?: string;
  rating?: number | null;
  reviewCount?: number | null;
  keyIngredientsKo?: string[];
  keyIngredientsEn?: string[];
  summaryKo?: string;
  summaryEn?: string;
  url?: string;
}

export function lookupOliveYoung(params: {
  brand: string;
  brandEn?: string;
  name: string;
  nameEn?: string;
  variant?: string;
  lang: Lang;
}): Promise<OliveYoungLookupResponse> {
  return postJson('/api/oliveyoung/lookup', params);
}
