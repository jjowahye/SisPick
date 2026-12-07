import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import {
  OLIVE_YOUNG_REFERENCE_CATALOG,
  sanitizeHttpImageUrl,
  type CatalogProduct,
} from './src/data/oliveYoungCatalog.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const MODEL_NAME = 'gemini-3.5-flash-lite';
const VISION_MODEL_NAME = 'gemini-3.6-flash';

type Lang = 'ko' | 'en';

const PERSONA_PROMPTS: Record<
  string,
  {
    name: string;
    nameEn: string;
    role: string;
    roleEn: string;
    styleKo: string;
    styleEn: string;
  }
> = {
  mina: {
    name: '미나 언니',
    nameEn: 'Mina Sister',
    role: '성분 팩트체커',
    roleEn: 'Ingredient Fact-Checker',
    styleKo:
      '화해 주의성분, 핵심 원료, 자극 리스크를 데이터 중심으로 직설적으로 짚어주는 친한 언니 말투(반말). 비추템 성분과 겹치면 즉시 경고.',
    styleEn:
      'Direct, data-driven big-sister tone focusing on ingredient safety, barrier risk, and flagging irritants matching the user’s bad pouch items.',
  },
  yuna: {
    name: '유나 언니',
    nameEn: 'Yuna Sister',
    role: '청담동 뷰티 에디터',
    roleEn: 'Cheongdam Beauty Editor',
    styleKo:
      '텍스처 감각, 결광·무드, 트렌드와 퍼스널 컬러 조화를 다정하고 텐션 높은 언니 말투(반말)로 설명.',
    styleEn:
      'Warm, upbeat beauty-editor big-sister tone focusing on texture feel, glow finish, aesthetic vibe, and personal color harmony.',
  },
  sora: {
    name: '소라 언니',
    nameEn: 'Sora Sister',
    role: '데일리 딜 헌터',
    roleEn: 'Daily Deal Hunter',
    styleKo:
      'ml/g당 단가, 1+1·리필 가치, 다이소·온라인 대체템 비교를 똑 부러지게 짚어주는 언니 말투(반말).',
    styleEn:
      'Crisp, practical big-sister tone calculating price-per-ml/g, 1+1 real bundle value, and smart budget dupes.',
  },
  hana: {
    name: '하나 언니',
    nameEn: 'Hana Sister',
    role: '결정장애 해결사',
    roleEn: 'No-Stress Decider',
    styleKo:
      '복잡한 비교 대신 결론 1개와 핵심 근거 1~2줄만 솔직하고 편한 반말로 골라주는 언니.',
    styleEn:
      'Chill, decisive big-sister tone that cuts comparison fatigue and picks 1 fail-safe winner with 1-2 clear reasons.',
  },
};

function getPersonaText(unnieKey: string, lang: Lang) {
  const p = PERSONA_PROMPTS[unnieKey] || PERSONA_PROMPTS.mina;
  return {
    name: lang === 'en' ? p.nameEn : p.name,
    role: lang === 'en' ? p.roleEn : p.role,
    style: lang === 'en' ? p.styleEn : p.styleKo,
    langRule:
      lang === 'en'
        ? 'CRITICAL: Respond 100% in natural, friendly English ONLY (even if some product names, profile notes, or earlier chat messages are in Korean—translate them into English).'
        : '반드시 자연스러운 한국어로만 응답하세요.',
  };
}

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      'GEMINI_API_KEY가 설정되어 있지 않습니다. Settings > Secrets 패널을 확인해 주세요.'
    );
  }
  return wrapWithFallback(
    new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    })
  );
}

// When a model is overloaded (503) / rate-limited (429) / hangs, try other models.
const FALLBACK_MODELS = ['gemini-3.5-flash-lite', 'gemini-3.6-flash', 'gemini-3.5-flash', 'gemini-3.1-flash-lite', 'gemini-3.7-flash'];
const PER_MODEL_TIMEOUT_MS = 12000;
const TOTAL_BUDGET_MS = 50000;
function isFallbackError(err: unknown): boolean {
  const msg = err instanceof Error ? `${err.name} ${err.message}` : String(err);
  return /\b(404|429|500|503|504)\b|UNAVAILABLE|RESOURCE_EXHAUSTED|NOT_FOUND|overloaded|high demand|quota|abort|timed? ?out|timeout|fetch failed/i.test(msg);
}
function wrapWithFallback(ai: GoogleGenAI): GoogleGenAI {
  const models = ai.models as any;
  for (const method of ['generateContent', 'generateContentStream']) {
    const original = models[method].bind(models);
    models[method] = async (callParams: any) => {
      const { timeoutMs, ...params } = callParams || {};
      const perModelTimeout = typeof timeoutMs === 'number' ? timeoutMs : PER_MODEL_TIMEOUT_MS;
      const chain = [params.model, ...FALLBACK_MODELS.filter((m) => m !== params.model)];
      const started = Date.now();
      let lastError: unknown;
      for (const model of chain) {
        const remaining = TOTAL_BUDGET_MS - (Date.now() - started);
        if (remaining < 3000) break;
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), Math.min(perModelTimeout, remaining));
        try {
          const config = { ...(params.config || {}), abortSignal: controller.signal };
          try {
            return await original({ ...params, model, config });
          } catch (thinkErr) {
            // Some models reject a thinking level (e.g. MINIMAL) - retry once without it.
            if (!/thinking level/i.test(String((thinkErr as Error)?.message || thinkErr))) throw thinkErr;
            const { thinkingConfig, ...rest } = config;
            return await original({ ...params, model, config: rest });
          }
        } catch (err) {
          lastError = controller.signal.aborted ? new Error(`timeout: ${model} took too long`) : err;
          if (!controller.signal.aborted && !isFallbackError(err)) throw err;
          console.warn(`[Gemini fallback] ${model} failed (${String((lastError as Error)?.message || lastError).slice(0, 80)}), trying next model`);
        } finally {
          clearTimeout(timer);
        }
      }
      throw lastError ?? new Error('503 UNAVAILABLE: all models busy');
    };
  }
  return ai;
}

async function withRetry<T>(fn: () => Promise<T>, retries = 0): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      const isTransient =
        /\b(429|503)\b|RESOURCE_EXHAUSTED|UNAVAILABLE|overloaded|quota/i.test(msg);
      if (!isTransient || attempt === retries) {
        throw err;
      }
      await new Promise((r) => setTimeout(r, 1200 * (attempt + 1)));
    }
  }
  throw lastError;
}

function handleAiError(res: Response, error: unknown, lang: Lang = 'ko') {
  console.error('[Gemini API Error]', error);
  const rawMessage =
    error instanceof Error ? error.message : 'AI 응답 생성 중 오류가 발생했습니다.';
  const isQuota = /\b429\b|RESOURCE_EXHAUSTED|quota/i.test(rawMessage);
  if (isQuota) {
    res.status(429).json({
      error:
        lang === 'en'
          ? 'Free-tier API quota reached temporarily. Please wait 30–60 seconds and try again.'
          : '무료 API 요청 한도(분당/일일 용량)를 잠시 초과했어요. 30초~1분 뒤 다시 시도해 주세요.',
    });
    return;
  }
  const statusMatch = rawMessage.match(/\b(400|401|403|404|500|503)\b/);
  const status = statusMatch ? Number(statusMatch[1]) : 500;
  res.status(status >= 400 && status < 600 ? status : 500).json({ error: rawMessage });
}

function buildUserContextText(body: Record<string, unknown>, lang: Lang): string {
  const mbti = String(body.mbti || '');
  const userProfile = (body.userProfile || {}) as {
    level?: number;
    skinProfile?: string;
    personalColor?: string;
    makeupMood?: string;
    shoppingPreferences?: Record<string, unknown>;
    pouchItems?: Array<{
      name: string;
      status: string;
      reaction: string;
      reason: string;
    }>;
  };
  const shoppingPreferences =
    (body.shoppingPreferences as Record<string, unknown> | undefined) ||
    userProfile.shoppingPreferences;
  const todayPreferences = body.todayPreferences as Record<string, unknown> | undefined;

  const pouchText = (userProfile.pouchItems || [])
    .slice(0, 6)
    .map(
      (item) =>
        `- ${item.name}(${item.reaction === 'love' ? (lang === 'en' ? 'love' : '호') : lang === 'en' ? 'bad' : '비추'}:${item.reason})`
    )
    .join('\n');

  const prefLines = shoppingPreferences
    ? `Saved Shopping Preferences: ${JSON.stringify(shoppingPreferences)}`
    : 'Saved Shopping Preferences: None set';
  const todayLines = todayPreferences
    ? `Today Overrides (current comparison only): ${JSON.stringify(todayPreferences)}`
    : '';

  return `Profile: MBTI=${mbti || 'Not set'} (use MBTI & Advisor strictly for tone, NOT product ranking), Lv.${userProfile.level ?? 3}, Skin=${userProfile.skinProfile || 'Combination/Sensitive'}, Tone=${userProfile.personalColor || 'Summer Cool'}, Mood=${userProfile.makeupMood || 'Soft Glow'}
${prefLines}
${todayLines}
Pouch:
${pouchText || '- None'}`;
}

const app = express();
app.use(express.json({ limit: '15mb' }));

// 1. Identify / Enrich Custom Products
app.post('/api/ai/identify-products', async (req: Request, res: Response) => {
  const lang: Lang = req.body?.lang === 'en' ? 'en' : 'ko';
  try {
    const ai = getAiClient();
    const {
      queryText,
      images,
      category,
      unnieKey = 'hana',
      mbti = '',
      userProfile,
    } = req.body as {
      queryText?: string;
      images?: Array<{ base64: string; mimeType: string }>;
      category?: string;
      unnieKey?: string;
      mbti?: string;
      userProfile?: Record<string, unknown>;
    };

    const persona = getPersonaText(unnieKey, lang);
    const contextText = buildUserContextText({ mbti, userProfile }, lang);

    const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [];
    if (Array.isArray(images)) {
      for (const img of images.slice(0, 2)) {
        if (img.base64 && img.mimeType) {
          parts.push({
            inlineData: {
              mimeType: img.mimeType,
              data: img.base64,
            },
          });
        }
      }
    }

    parts.push({
      text: `${contextText}
Category hint: ${category || 'auto'}
Input: ${queryText || 'Identify products from attached photo(s)'}
Extract 2-3 beauty products to compare (ids: A, B, C; if only 1 given, add 1 popular Olive Young competitor).
CRITICAL HONESTY RULE: Never invent prices, ratings, review counts, ingredients, or stock. If a product's exact KRW price is unknown, set price to 0 or omit it; if its ingredients are unknown, return an empty keyIngredients array []. Only include facts directly visible or reliably known.
Return name, brand, optional price (integer KRW or 0 if unknown), spec, pricePerUnit, contrast, keyIngredients, hazard, hazardNote, and altTip concisely. ${persona.langRule}`,
    });

    const response = await withRetry(() =>
      ai.models.generateContent({
        model: MODEL_NAME,
        contents: { parts },
        config: {
          systemInstruction: `SisPick '${persona.name}(${persona.role})': ${persona.style} ${persona.langRule} Never invent missing prices, ratings, review counts, ingredients, or stock. Return valid JSON only.`,
          thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              detectedCategory: { type: Type.STRING },
              candidates: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.STRING },
                    name: { type: Type.STRING },
                    brand: { type: Type.STRING },
                    price: { type: Type.INTEGER },
                    spec: { type: Type.STRING },
                    pricePerUnit: { type: Type.STRING },
                    contrast: { type: Type.STRING },
                    keyIngredients: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                    },
                    hazard: { type: Type.BOOLEAN },
                    hazardNote: { type: Type.STRING },
                    altTip: { type: Type.STRING },
                  },
                  required: [
                    'id',
                    'name',
                    'brand',
                    'contrast',
                    'keyIngredients',
                    'hazard',
                    'hazardNote',
                    'altTip',
                  ],
                },
              },
            },
            required: ['detectedCategory', 'candidates'],
          },
        },
      })
    );

    const parsed = JSON.parse((response.text ?? '{}').trim()) as {
      detectedCategory?: string;
      candidates?: Array<Record<string, unknown>>;
    };
    const normalizedCandidates = (parsed.candidates || []).map((c) => ({
      ...c,
      price: typeof c.price === 'number' && c.price > 0 ? c.price : null,
      keyIngredients: Array.isArray(c.keyIngredients) ? c.keyIngredients : [],
    }));
    res.json({
      detectedCategory: parsed.detectedCategory || '',
      candidates: normalizedCandidates,
    });
  } catch (error) {
    handleAiError(res, error, lang);
  }
});

// 2. Analyze Decision Step
app.post('/api/ai/analyze-decision', async (req: Request, res: Response) => {
  const lang: Lang = req.body?.lang === 'en' ? 'en' : 'ko';
  try {
    const ai = getAiClient();
    const {
      mode = 'pouch_check',
      unnieKey = 'hana',
      mbti = '',
      category = '선크림',
      userProfile,
      shoppingPreferences,
      todayPreferences,
      constrainedVerdict,
      candidates = [],
      gutPickId,
      q1 = [],
      q2 = [],
      testerTags = [],
      thisOrThatChoice,
    } = req.body as {
      mode?: 'pouch_check' | 'final_verdict' | 'quick_pick';
      unnieKey?: string;
      mbti?: string;
      category?: string;
      userProfile?: Record<string, unknown>;
      shoppingPreferences?: Record<string, unknown>;
      todayPreferences?: Record<string, unknown>;
      constrainedVerdict?: {
        verdictStatus: 'clear_winner' | 'needs_verification' | 'no_match';
        winnerId: string | null;
        disqualifiedIds: string[];
        unverifiedIds: string[];
      };
      candidates?: Array<Record<string, unknown>>;
      gutPickId?: string | null;
      q1?: string[];
      q2?: string[];
      testerTags?: string[];
      thisOrThatChoice?: string | null;
    };

    const persona = getPersonaText(unnieKey, lang);
    const contextText = buildUserContextText(
      { mbti, userProfile, shoppingPreferences, todayPreferences },
      lang
    );
    const candidatesText = candidates
      .map(
        (c) =>
          `[${c.id}] ${c.brand} ${c.name} | Price:${
            typeof c.price === 'number' && c.price > 0 ? `${c.price}KRW` : 'Missing'
          } (${c.spec || 'n/a'}) | Ingredients:${
            Array.isArray(c.keyIngredients) && c.keyIngredients.length
              ? c.keyIngredients.join(', ')
              : 'Missing'
          } | ${c.contrast} | ${c.hazardNote}`
      )
      .join('\n');

    if (mode === 'pouch_check') {
      const response = await withRetry(() =>
        ai.models.generateContent({
          model: MODEL_NAME,
          contents: `${contextText}
[${category} candidates]
${candidatesText}
GutPick:${gutPickId || 'none'} / Reason:${q1.join(',') || 'none'} / Concern:${q2.join(',') || 'none'}
1) unnieComment: 2 concise sentences cross-checking pouch, skin goals & constraints (do NOT invent missing prices, ratings, reviews, or ingredients).
2) thisOrThatQuestion: 1 short intuitive A vs B comparison question.
3) productChecks: hazard boolean and 1-line note per candidate id.
${persona.langRule}`,
          config: {
            systemInstruction: `SisPick '${persona.name}(${persona.role})': ${persona.style} ${persona.langRule} Never invent prices, ratings, review counts, ingredients, or stock.`,
            thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                unnieComment: { type: Type.STRING },
                thisOrThatQuestion: { type: Type.STRING },
                productChecks: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      id: { type: Type.STRING },
                      hazard: { type: Type.BOOLEAN },
                      note: { type: Type.STRING },
                    },
                    required: ['id', 'hazard', 'note'],
                  },
                },
              },
              required: ['unnieComment', 'thisOrThatQuestion', 'productChecks'],
            },
          },
        })
      );

      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json(parsed);
      return;
    }

    const isQuick = mode === 'quick_pick';
    const constraintInstruction = constrainedVerdict
      ? `Constrained Engine Verdict: status=${constrainedVerdict.verdictStatus}, winnerId=${
          constrainedVerdict.winnerId || 'NONE'
        }, disqualified=[${constrainedVerdict.disqualifiedIds.join(',')}], unverified=[${constrainedVerdict.unverifiedIds.join(',')}].
You MUST honor this verdictStatus and winnerId exactly. If winnerId is NONE, do NOT pick a product as suitable; explain what constraint failed or what missing info to verify.`
      : '';

    const response = await withRetry(() =>
      ai.models.generateContent({
        model: MODEL_NAME,
        contents: `${contextText}
[${category} candidates]
${candidatesText}
${constraintInstruction}
Mode:${isQuick ? 'quick_pick' : 'full_comparison'} / GutPick:${gutPickId || 'none'} / Reason:${q1.join(',') || 'quick'} / Concern:${q2.join(',') || 'safe pick'} / Tester:${testerTags.join(',') || 'skipped'} / Choice:${thisOrThatChoice || 'unnie pick'}
Rules:
- Use MBTI & ${persona.name} strictly for tone (keep eonniOneLiner to 1 short sentence).
- Never invent prices, ratings, review counts, ingredients, or stock.
- Provide up to 2 short personalized reasons (whyItFits), 1 visible trade-off (tradeOff), concise verdict fields, and 1-sentence memoryNoteKo/memoryNoteEn. ${persona.langRule}`,
        config: {
          systemInstruction: `SisPick '${persona.name}(${persona.role})': ${persona.style} ${persona.langRule} Never override constrainedVerdict and never invent prices, ratings, review counts, ingredients, or stock.`,
          thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              winnerId: { type: Type.STRING },
              winnerName: { type: Type.STRING },
              headline: { type: Type.STRING },
              reasoning: { type: Type.STRING },
              whyItFits: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              tradeOff: { type: Type.STRING },
              eonniOneLiner: { type: Type.STRING },
              gutPickMatchMessage: { type: Type.STRING },
              cautionNote: { type: Type.STRING },
              priceValueTip: { type: Type.STRING },
              wrapUpLine: { type: Type.STRING },
              memoryNoteKo: { type: Type.STRING },
              memoryNoteEn: { type: Type.STRING },
            },
            required: [
              'winnerId',
              'winnerName',
              'headline',
              'reasoning',
              'whyItFits',
              'tradeOff',
              'eonniOneLiner',
              'gutPickMatchMessage',
              'cautionNote',
              'priceValueTip',
              'wrapUpLine',
              'memoryNoteKo',
              'memoryNoteEn',
            ],
          },
        },
      })
    );

    const parsed = JSON.parse((response.text ?? '{}').trim()) as Record<string, unknown>;
    const validIds = new Set(candidates.map((c) => String(c.id || '')));
    if (constrainedVerdict && constrainedVerdict.verdictStatus !== 'clear_winner') {
      parsed.winnerId = null;
    } else if (constrainedVerdict?.winnerId) {
      parsed.winnerId = constrainedVerdict.winnerId;
    } else if (!validIds.has(String(parsed.winnerId || ''))) {
      parsed.winnerId = null;
    }
    res.json(parsed);
  } catch (error) {
    handleAiError(res, error, lang);
  }
});

// 3. Streaming AI Chat
app.post('/api/ai/chat', async (req: Request, res: Response) => {
  const lang: Lang = req.body?.lang === 'en' ? 'en' : 'ko';
  try {
    const ai = getAiClient();
    const {
      messages = [],
      unnieKey = 'mina',
      mbti = 'INTJ',
      userProfile,
      activeCandidates = [],
      image,
    } = req.body as {
      messages?: Array<{ role: 'user' | 'assistant'; content: string }>;
      unnieKey?: string;
      mbti?: string;
      userProfile?: Record<string, unknown>;
      activeCandidates?: Array<Record<string, unknown>>;
      image?: { base64: string; mimeType: string } | null;
    };

    const persona = getPersonaText(unnieKey, lang);
    const contextText = buildUserContextText({ mbti, userProfile }, lang);
    const candidatesContext = activeCandidates.length
      ? `\n[Active Candidates]\n${activeCandidates
          .map((c) => `- ${c.brand} ${c.name} (${c.price}KRW, ${c.spec}): ${c.contrast}`)
          .join('\n')}`
      : '';

    const systemInstruction = `You are '${persona.name} (${persona.role})' of SisPick beauty advisor.
Tone & Style: ${persona.style}
${contextText}${candidatesContext}

Rules:
- ${persona.langRule}
- Keep answers concise (3-4 sentences or short bullets). You may use **bold** for key product names or key takeaways.
- Reference the user's skin type, pouch items, and MBTI naturally.
- If an ingredient label or product photo is attached, check compatibility and flag risky ingredients.`;

    const recentHistory = messages
      .slice(-4)
      .map((m) => `${m.role === 'user' ? 'User' : persona.name}: ${m.content}`)
      .join('\n');

    const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [];
    if (image?.base64 && image?.mimeType) {
      parts.push({
        inlineData: {
          mimeType: image.mimeType,
          data: image.base64,
        },
      });
    }
    parts.push({
      text: `Conversation:\n${recentHistory}\n\nReply concisely as '${persona.name}'. ${persona.langRule}`,
    });

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');

    const stream = await withRetry(() =>
      ai.models.generateContentStream({
        model: MODEL_NAME,
        contents: { parts },
        config: {
          systemInstruction,
          thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
        },
      })
    );

    for await (const chunk of stream) {
      if (chunk.text) {
        res.write(`data: ${JSON.stringify({ text: chunk.text })}\n\n`);
      }
    }
    res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
    res.end();
  } catch (error) {
    if (!res.headersSent) {
      handleAiError(res, error, lang);
    } else {
      const msg = error instanceof Error ? error.message : 'Streaming error';
      res.write(`data: ${JSON.stringify({ error: msg })}\n\n`);
      res.end();
    }
  }
});

// 4. AI Beauty Avatar Diagnosis
app.post('/api/ai/diagnose-avatar', async (req: Request, res: Response) => {
  const lang: Lang = req.body?.lang === 'en' ? 'en' : 'ko';
  try {
    const ai = getAiClient();
    const {
      unnieKey = 'mina',
      mbti = 'INTJ',
      level = 3,
      balanceAnswers = [],
      personalColor = '여름 쿨 (라이트/뮤트)',
      makeupMood = '소프트 글로우',
      pouchItems = [],
    } = req.body as {
      unnieKey?: string;
      mbti?: string;
      level?: number;
      balanceAnswers?: Array<{ dim: string; chosen: string; tag: string }>;
      personalColor?: string;
      makeupMood?: string;
      pouchItems?: Array<{ name: string; reaction: string; reason: string }>;
    };

    const persona = getPersonaText(unnieKey, lang);
    const answersText = balanceAnswers
      .map((a) => `- [${a.dim}] "${a.chosen}" (${a.tag})`)
      .join('\n');
    const pouchText = pouchItems
      .map((p) => `- ${p.name} (${p.reaction}: ${p.reason})`)
      .join('\n');

    const response = await withRetry(() =>
      ai.models.generateContent({
        model: MODEL_NAME,
        contents: `MBTI:${mbti}, Lv.${level}, Tone:${personalColor}, Mood:${makeupMood}
Balance Game:
${answersText}
Pouch:
${pouchText || 'None'}
Return skinSummary (1 line), skinAnalysis (2 sentences), recommendedIngredients (3), avoidIngredients (3), unnieAdvice (1-2 sentences), earnedBadge (short badge title). ${persona.langRule}`,
        config: {
          systemInstruction: `SisPick '${persona.name}': ${persona.style} ${persona.langRule}`,
          thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              skinSummary: { type: Type.STRING },
              skinAnalysis: { type: Type.STRING },
              recommendedIngredients: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              avoidIngredients: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              unnieAdvice: { type: Type.STRING },
              earnedBadge: { type: Type.STRING },
            },
            required: [
              'skinSummary',
              'skinAnalysis',
              'recommendedIngredients',
              'avoidIngredients',
              'unnieAdvice',
              'earnedBadge',
            ],
          },
        },
      })
    );

    const parsed = JSON.parse((response.text ?? '{}').trim());
    res.json(parsed);
  } catch (error) {
    handleAiError(res, error, lang);
  }
});

const ALLOWED_IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
]);

// 5A-Unified. Identify specific beauty product + variant from photo using visual packaging cues,
// visible text OCR, and local/imported Olive Young reference catalog matching.
app.post('/api/ai/scan-product', async (req: Request, res: Response) => {
  const lang: Lang = req.body?.lang === 'en' ? 'en' : 'ko';
  try {
    const ai = getAiClient();
    const { image, importedCatalogItems = [] } = req.body as {
      image?: { base64?: string; mimeType?: string } | null;
      importedCatalogItems?: Array<Partial<CatalogProduct>>;
    };

    if (
      !image?.base64 ||
      typeof image.base64 !== 'string' ||
      !image?.mimeType ||
      !ALLOWED_IMAGE_MIME_TYPES.has(image.mimeType)
    ) {
      res.status(400).json({
        error:
          lang === 'en'
            ? 'A valid JPEG, PNG, or WebP product photo is required.'
            : '유효한 제품 사진(JPEG, PNG, WebP)을 첨부해 주세요.',
      });
      return;
    }

    // Sanitize any client-supplied authorized catalog import entries
    const sanitizedImported: CatalogProduct[] = [];
    if (Array.isArray(importedCatalogItems)) {
      for (let i = 0; i < Math.min(importedCatalogItems.length, 200); i++) {
        const raw = importedCatalogItems[i];
        const name = String(raw?.name || '').trim();
        if (!name) continue;
        const brand = String(raw?.brand || name.split(' ')[0] || '').trim();
        const priceNum = Number(raw?.price);
        sanitizedImported.push({
          id: String(raw?.id || `oy-import-${i}`).slice(0, 80),
          brand: brand.slice(0, 80),
          brandEn: String(raw?.brandEn || brand).trim().slice(0, 80),
          name: name.slice(0, 160),
          nameEn: String(raw?.nameEn || name).trim().slice(0, 160),
          variant: String(raw?.variant || '').trim().slice(0, 100),
          variantEn: String(raw?.variantEn || raw?.variant || '').trim().slice(0, 100),
          category: String(raw?.category || '스킨케어').trim().slice(0, 60),
          categoryEn: String(raw?.categoryEn || raw?.category || 'Skincare')
            .trim()
            .slice(0, 60),
          spec: String(raw?.spec || raw?.variant || '').trim().slice(0, 80),
          specEn: String(raw?.specEn || raw?.spec || raw?.variant || '')
            .trim()
            .slice(0, 80),
          price: Number.isFinite(priceNum) && priceNum > 0 ? Math.round(priceNum) : null,
          contrast: String(raw?.contrast || '').trim().slice(0, 200),
          contrastEn: String(raw?.contrastEn || raw?.contrast || '').trim().slice(0, 200),
          keyIngredients: Array.isArray(raw?.keyIngredients)
            ? raw.keyIngredients.map((x) => String(x).trim()).filter(Boolean).slice(0, 12)
            : [],
          keyIngredientsEn: Array.isArray(raw?.keyIngredientsEn)
            ? raw.keyIngredientsEn.map((x) => String(x).trim()).filter(Boolean).slice(0, 12)
            : [],
          packagingCues: String(raw?.packagingCues || '').trim().slice(0, 240),
          imageUrl: sanitizeHttpImageUrl(raw?.imageUrl),
          catalogSource: 'imported_catalog',
        });
      }
    }

    // Imported catalog takes precedence alongside local Olive Young reference catalog
    const effectiveCatalog: CatalogProduct[] = [
      ...sanitizedImported,
      ...OLIVE_YOUNG_REFERENCE_CATALOG,
    ];
    const catalogMap = new Map<string, CatalogProduct>(
      effectiveCatalog.map((item) => [item.id, item])
    );

    const compactCatalogText = effectiveCatalog
      .map(
        (c) =>
          `[${c.id}] (${c.catalogSource}) ${c.brand} / ${c.brandEn} | ${c.name} / ${c.nameEn}${
            c.variant ? ` | Variant:${c.variant}` : ''
          }${c.spec ? ` | Spec:${c.spec}` : ''} | Cat:${c.category}${
            c.packagingCues ? ` | Cues:${c.packagingCues}` : ''
          }`
      )
      .join('\n');

    const promptText = `Analyze this beauty/cosmetic product photo carefully by combining BOTH:
1) Visual packaging recognition (container shape, cap, color palette, typography layout, finish/tint color).
2) Visible text OCR (brand, product line, exact product name, shade number/name, ml/g volume, edition tags like 톤업/수분/매트/글로우/1+1).

Compare what you see against this Olive Young Korea reference & imported catalog:
${compactCatalogText}

RULES (CRITICAL):
- Identify the SPECIFIC product (brand + full product name + variant/shade/size if visible), NOT just a generic category like "sunscreen" or "tint".
- If the photo is blurry, out of focus, too dark, occluded, or does not clearly show a cosmetic product, set blurryOrOccluded=true, scanStatus="unreadable", and matches=[].
- If MULTIPLE distinct products appear in the photo, set multipleProductsDetected=true, scanStatus="ambiguous", and include up to 4 detected products in matches so the user can pick one.
- If the product matches a line with MULTIPLE SIMILAR VARIANTS in the catalog (e.g., 50ml vs 100ml, Tone-Up vs Moisturizing, Matte vs Glow, or #23 vs #25 shade) and the distinguishing text/color is NOT clearly legible/verifiable in the photo, set scanStatus="ambiguous", verifiedShadeOrSize=false, and list the 2-3 likely variants in matches for the user to confirm!
- Only set scanStatus="matched" and confidence="high" when a single specific product is clearly identifiable from packaging + visible text.
- Set verifiedShadeOrSize=true ONLY when the shade or ml/g volume is directly readable or uniquely proven by the exact packaging edition; otherwise leave variant/variantEn empty ("") and verifiedShadeOrSize=false.
- If the matched product is in the catalog above, set catalogId to its exact [id]. If it is a clearly readable beauty product NOT in the catalog list above, set catalogId="" and return its real brand and full product name from the label—never invent catalog IDs, prices, or ingredients.
- Language preference for uncertaintyReason / textMatchReason: ${
      lang === 'en' ? 'Natural English' : 'Natural Korean'
    }.`;

    const response = await withRetry(() =>
      ai.models.generateContent({
        model: VISION_MODEL_NAME,
        contents: {
          parts: [
            {
              inlineData: {
                mimeType: image.mimeType!,
                data: image.base64!,
              },
            },
            { text: promptText },
          ],
        },
        config: {
          systemInstruction:
            'K-beauty visual & OCR product matcher. Combine packaging appearance and visible label text to match specific products and variants honestly. Never guess when blurry or ambiguous. Return valid JSON only.',
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              scanStatus: {
                type: Type.STRING,
                enum: ['matched', 'ambiguous', 'unreadable'],
              },
              uncertaintyReasonKo: { type: Type.STRING },
              uncertaintyReasonEn: { type: Type.STRING },
              detectedCategory: { type: Type.STRING },
              detectedCategoryEn: { type: Type.STRING },
              visualEvidence: {
                type: Type.OBJECT,
                properties: {
                  visibleText: { type: Type.STRING },
                  packagingDescription: { type: Type.STRING },
                  blurryOrOccluded: { type: Type.BOOLEAN },
                  multipleProductsDetected: { type: Type.BOOLEAN },
                },
                required: [
                  'visibleText',
                  'packagingDescription',
                  'blurryOrOccluded',
                  'multipleProductsDetected',
                ],
              },
              matches: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    catalogId: { type: Type.STRING },
                    brand: { type: Type.STRING },
                    brandEn: { type: Type.STRING },
                    name: { type: Type.STRING },
                    nameEn: { type: Type.STRING },
                    variant: { type: Type.STRING },
                    variantEn: { type: Type.STRING },
                    verifiedShadeOrSize: { type: Type.BOOLEAN },
                    category: { type: Type.STRING },
                    categoryEn: { type: Type.STRING },
                    confidence: {
                      type: Type.STRING,
                      enum: ['high', 'medium', 'low'],
                    },
                    packagingMatchScore: { type: Type.INTEGER },
                    textMatchReasonKo: { type: Type.STRING },
                    textMatchReasonEn: { type: Type.STRING },
                  },
                  required: [
                    'catalogId',
                    'brand',
                    'brandEn',
                    'name',
                    'nameEn',
                    'variant',
                    'variantEn',
                    'verifiedShadeOrSize',
                    'category',
                    'categoryEn',
                    'confidence',
                    'packagingMatchScore',
                    'textMatchReasonKo',
                    'textMatchReasonEn',
                  ],
                },
              },
            },
            required: [
              'scanStatus',
              'uncertaintyReasonKo',
              'uncertaintyReasonEn',
              'detectedCategory',
              'detectedCategoryEn',
              'visualEvidence',
              'matches',
            ],
          },
        },
      })
    );

    const parsed = JSON.parse((response.text ?? '{}').trim()) as {
      scanStatus?: 'matched' | 'ambiguous' | 'unreadable';
      uncertaintyReasonKo?: string;
      uncertaintyReasonEn?: string;
      detectedCategory?: string;
      detectedCategoryEn?: string;
      visualEvidence?: {
        visibleText?: string;
        packagingDescription?: string;
        blurryOrOccluded?: boolean;
        multipleProductsDetected?: boolean;
      };
      matches?: Array<{
        catalogId?: string;
        brand?: string;
        brandEn?: string;
        name?: string;
        nameEn?: string;
        variant?: string;
        variantEn?: string;
        verifiedShadeOrSize?: boolean;
        category?: string;
        categoryEn?: string;
        confidence?: 'high' | 'medium' | 'low';
        packagingMatchScore?: number;
        textMatchReasonKo?: string;
        textMatchReasonEn?: string;
      }>;
    };

    const evidence = {
      visibleText: String(parsed.visualEvidence?.visibleText || '').trim(),
      packagingDescription: String(
        parsed.visualEvidence?.packagingDescription || ''
      ).trim(),
      blurryOrOccluded: Boolean(parsed.visualEvidence?.blurryOrOccluded),
      multipleProductsDetected: Boolean(
        parsed.visualEvidence?.multipleProductsDetected
      ),
    };

    const enrichedMatches = (parsed.matches || [])
      .slice(0, 4)
      .filter((m) => Boolean(m.name && m.name.trim()))
      .map((m) => {
        const catalogEntry = m.catalogId ? catalogMap.get(m.catalogId) : undefined;
        const verifiedVariant = Boolean(m.verifiedShadeOrSize);
        if (catalogEntry) {
          const finalVariant =
            catalogEntry.variant || (verifiedVariant ? String(m.variant || '').trim() : '');
          const finalVariantEn =
            catalogEntry.variantEn ||
            (verifiedVariant ? String(m.variantEn || m.variant || '').trim() : '');
          return {
            catalogId: catalogEntry.id,
            catalogSource: catalogEntry.catalogSource,
            brand: catalogEntry.brand,
            brandEn: catalogEntry.brandEn,
            name: catalogEntry.name,
            nameEn: catalogEntry.nameEn,
            variant: finalVariant,
            variantEn: finalVariantEn,
            verifiedShadeOrSize: Boolean(catalogEntry.variant || verifiedVariant),
            category: catalogEntry.category,
            categoryEn: catalogEntry.categoryEn,
            spec: catalogEntry.spec || finalVariant,
            specEn: catalogEntry.specEn || finalVariantEn,
            price: catalogEntry.price,
            contrast: catalogEntry.contrast,
            contrastEn: catalogEntry.contrastEn,
            keyIngredients: catalogEntry.keyIngredients,
            keyIngredientsEn: catalogEntry.keyIngredientsEn,
            referenceImageUrl: catalogEntry.imageUrl,
            confidence: m.confidence || 'medium',
            packagingMatchScore: Math.max(
              0,
              Math.min(100, Number(m.packagingMatchScore) || 0)
            ),
            textMatchReason:
              lang === 'en'
                ? m.textMatchReasonEn || m.textMatchReasonKo || ''
                : m.textMatchReasonKo || m.textMatchReasonEn || '',
          };
        }

        return {
          catalogId: null,
          catalogSource: 'vision_detected' as const,
          brand: String(m.brand || '').trim(),
          brandEn: String(m.brandEn || m.brand || '').trim(),
          name: String(m.name || '').trim(),
          nameEn: String(m.nameEn || m.name || '').trim(),
          variant: verifiedVariant ? String(m.variant || '').trim() : '',
          variantEn: verifiedVariant
            ? String(m.variantEn || m.variant || '').trim()
            : '',
          verifiedShadeOrSize: verifiedVariant && Boolean(m.variant?.trim()),
          category: String(m.category || parsed.detectedCategory || '').trim(),
          categoryEn: String(
            m.categoryEn || parsed.detectedCategoryEn || m.category || ''
          ).trim(),
          spec: verifiedVariant ? String(m.variant || '').trim() : '',
          specEn: verifiedVariant
            ? String(m.variantEn || m.variant || '').trim()
            : '',
          price: null,
          contrast: '',
          contrastEn: '',
          keyIngredients: [],
          keyIngredientsEn: [],
          referenceImageUrl: undefined,
          confidence: m.confidence || 'medium',
          packagingMatchScore: Math.max(
            0,
            Math.min(100, Number(m.packagingMatchScore) || 0)
          ),
          textMatchReason:
            lang === 'en'
              ? m.textMatchReasonEn || m.textMatchReasonKo || ''
              : m.textMatchReasonKo || m.textMatchReasonEn || '',
        };
      });

    // Strict deterministic uncertainty guardrails — never silently pick when uncertain
    let finalStatus: 'matched' | 'ambiguous' | 'unreadable' =
      parsed.scanStatus || 'unreadable';
    if (enrichedMatches.length === 0) {
      finalStatus = 'unreadable';
    } else if (
      evidence.blurryOrOccluded &&
      enrichedMatches[0].confidence !== 'high'
    ) {
      finalStatus = 'unreadable';
    } else if (evidence.multipleProductsDetected) {
      finalStatus = 'ambiguous';
    } else if (enrichedMatches[0].confidence === 'low') {
      finalStatus = 'unreadable';
    } else if (enrichedMatches[0].confidence === 'medium') {
      finalStatus = 'ambiguous';
    } else if (
      enrichedMatches.length >= 2 &&
      (enrichedMatches[1].confidence === 'high' ||
        enrichedMatches[0].packagingMatchScore -
          enrichedMatches[1].packagingMatchScore <
          15)
    ) {
      finalStatus = 'ambiguous';
    }

    let uncertaintyReason =
      lang === 'en'
        ? parsed.uncertaintyReasonEn || parsed.uncertaintyReasonKo || ''
        : parsed.uncertaintyReasonKo || parsed.uncertaintyReasonEn || '';

    if (finalStatus === 'unreadable' && !uncertaintyReason) {
      uncertaintyReason =
        lang === 'en'
          ? 'The photo is too blurry, dark, or cropped to verify the product label.'
          : '사진이 흐리거나 라벨이 잘 보이지 않아 정확한 제품을 확인할 수 없어요.';
    } else if (finalStatus === 'ambiguous' && !uncertaintyReason) {
      uncertaintyReason = evidence.multipleProductsDetected
        ? lang === 'en'
          ? 'Multiple products were detected. Select the product you want to confirm.'
          : '사진에 여러 제품이 보여요. 확인할 제품을 직접 선택해 주세요.'
        : lang === 'en'
        ? 'Similar variants or close matches were found. Please confirm the exact item.'
        : '유사한 옵션이나 후보가 여러 개 있어요. 정확한 제품을 선택해 주세요.';
    }

    res.json({
      scanStatus: finalStatus,
      uncertaintyReason,
      visualEvidence: evidence,
      detectedCategory: parsed.detectedCategory || '',
      detectedCategoryEn: parsed.detectedCategoryEn || '',
      catalogSummary: {
        liveCatalogConnected: false,
        referenceCount: OLIVE_YOUNG_REFERENCE_CATALOG.length,
        importedCount: sanitizedImported.length,
      },
      matches: enrichedMatches,
    });
  } catch (error) {
    handleAiError(res, error, lang);
  }
});

// 5A-Legacy. Scan Product Name ONLY from Photo (kept for backwards compatibility)
app.post('/api/ai/scan-product-name', async (req: Request, res: Response) => {
  const lang: Lang = req.body?.lang === 'en' ? 'en' : 'ko';
  try {
    const ai = getAiClient();
    const { image } = req.body as {
      image?: { base64: string; mimeType: string } | null;
    };

    if (!image?.base64 || !image?.mimeType) {
      res.status(400).json({
        error: lang === 'en' ? 'Image is required.' : '스캔할 사진을 첨부해 주세요.',
      });
      return;
    }

    const response = await withRetry(() =>
      ai.models.generateContent({
        model: VISION_MODEL_NAME,
        contents: {
          parts: [
            {
              inlineData: {
                mimeType: image.mimeType,
                data: image.base64,
              },
            },
            {
              text: 'Identify ONLY the cosmetic brand and product name shown in this image. Return detectedNameKo (Korean name) and detectedNameEn (English name). Do NOT write a review.',
            },
          ],
        },
        config: {
          systemInstruction:
            'Cosmetic product name recognizer. Return JSON with detectedNameKo and detectedNameEn only.',
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              detectedNameKo: { type: Type.STRING },
              detectedNameEn: { type: Type.STRING },
            },
            required: ['detectedNameKo', 'detectedNameEn'],
          },
        },
      })
    );

    const parsed = JSON.parse((response.text ?? '{}').trim()) as {
      detectedNameKo?: string;
      detectedNameEn?: string;
    };
    res.json({
      detectedName: lang === 'en' ? parsed.detectedNameEn : parsed.detectedNameKo,
      detectedNameKo: parsed.detectedNameKo || '',
      detectedNameEn: parsed.detectedNameEn || '',
    });
  } catch (error) {
    handleAiError(res, error, lang);
  }
});

// 5B. AI Pouch Item Ingredient & Memory Extractor (Bilingual KO/EN)
app.post('/api/ai/analyze-pouch-item', async (req: Request, res: Response) => {
  const lang: Lang = req.body?.lang === 'en' ? 'en' : 'ko';
  try {
    const ai = getAiClient();
    const {
      name,
      reaction,
      reason,
      store = '올리브영',
      image,
    } = req.body as {
      name?: string;
      reaction?: 'love' | 'bad';
      reason?: string;
      store?: string;
      image?: { base64: string; mimeType: string } | null;
    };

    const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [];
    if (image?.base64 && image?.mimeType) {
      parts.push({
        inlineData: {
          mimeType: image.mimeType,
          data: image.base64,
        },
      });
    }

    parts.push({
      text: `Product: ${name || 'Identify from image'}
Reaction: ${reaction === 'love' ? 'Love' : 'Bad/Irritating'}
Review/Tags: ${reason || 'None'}
Store: ${store}
Return bilingual fields:
- nameKo (Korean product name)
- nameEn (English product name)
- keySignals (2-3 short Korean tags)
- keySignalsEn (2-3 short English tags)
- aiMemoryNote (1 short Korean sentence)
- aiMemoryNoteEn (1 short English sentence)`,
    });

    const response = await withRetry(() =>
      ai.models.generateContent({
        model: MODEL_NAME,
        contents: { parts },
        config: {
          systemInstruction:
            'Bilingual K-beauty ingredient analyst AI. Return compact JSON with both Korean and English fields.',
          thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              nameKo: { type: Type.STRING },
              nameEn: { type: Type.STRING },
              keySignals: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              keySignalsEn: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              aiMemoryNote: { type: Type.STRING },
              aiMemoryNoteEn: { type: Type.STRING },
            },
            required: [
              'nameKo',
              'nameEn',
              'keySignals',
              'keySignalsEn',
              'aiMemoryNote',
              'aiMemoryNoteEn',
            ],
          },
        },
      })
    );

    const parsed = JSON.parse((response.text ?? '{}').trim()) as {
      nameKo?: string;
      nameEn?: string;
      keySignals?: string[];
      keySignalsEn?: string[];
      aiMemoryNote?: string;
      aiMemoryNoteEn?: string;
    };
    res.json({
      detectedName: lang === 'en' ? parsed.nameEn : parsed.nameKo,
      nameKo: parsed.nameKo || name || '',
      nameEn: parsed.nameEn || name || '',
      keySignals: parsed.keySignals || [],
      keySignalsEn: parsed.keySignalsEn || [],
      aiMemoryNote: parsed.aiMemoryNote || '',
      aiMemoryNoteEn: parsed.aiMemoryNoteEn || '',
    });
  } catch (error) {
    handleAiError(res, error, lang);
  }
});

// 6. Batch translate legacy/custom pouch item fields into target language
app.post('/api/ai/translate-pouch-items', async (req: Request, res: Response) => {
  const targetLang: Lang = req.body?.targetLang === 'en' ? 'en' : 'ko';
  try {
    const ai = getAiClient();
    const { items = [] } = req.body as {
      items?: Array<{
        id: number;
        name: string;
        reason?: string;
        keySignals?: string[];
        aiMemoryNote?: string;
      }>;
    };

    if (!items.length) {
      res.json({ translated: [] });
      return;
    }

    const response = await withRetry(() =>
      ai.models.generateContent({
        model: MODEL_NAME,
        contents: `Translate each beauty pouch item cleanly into ${
          targetLang === 'en' ? 'natural English' : 'natural Korean'
        }. Preserve brand accuracy and return the same id for every item.
Items:
${JSON.stringify(items)}`,
        config: {
          systemInstruction: `Bilingual Korean-English K-beauty translator. Output ${
            targetLang === 'en' ? 'English ONLY' : 'Korean ONLY'
          } values in JSON.`,
          thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              translated: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.NUMBER },
                    name: { type: Type.STRING },
                    reason: { type: Type.STRING },
                    keySignals: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                    },
                    aiMemoryNote: { type: Type.STRING },
                  },
                  required: ['id', 'name', 'reason', 'keySignals', 'aiMemoryNote'],
                },
              },
            },
            required: ['translated'],
          },
        },
      })
    );

    const parsed = JSON.parse((response.text ?? '{}').trim());
    res.json(parsed);
  } catch (error) {
    handleAiError(res, error, targetLang);
  }
});

// Look up a scanned product on Olive Young: Tavily web search (free, keyless) + Gemini extraction.
async function tavilySearch(body: Record<string, unknown>): Promise<Array<{ url: string; title: string; content: string }>> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (process.env.TAVILY_API_KEY) headers.Authorization = `Bearer ${process.env.TAVILY_API_KEY}`;
  else headers['X-Tavily-Access-Mode'] = 'keyless';
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);
  try {
    const r = await fetch('https://api.tavily.com/search', {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    if (!r.ok) {
      console.warn('[Tavily]', r.status, (await r.text()).slice(0, 200));
      return [];
    }
    const j = (await r.json()) as { results?: Array<{ url: string; title: string; content: string }> };
    return (j.results || []).filter((x) => x && x.content);
  } catch (err) {
    console.warn('[Tavily] failed', String(err).slice(0, 120));
    return [];
  } finally {
    clearTimeout(timer);
  }
}

app.post('/api/oliveyoung/lookup', async (req: Request, res: Response) => {
  const lang: Lang = req.body?.lang === 'en' ? 'en' : 'ko';
  try {
    const pick = (...vals: unknown[]) => vals.map((v) => String(v || '').trim()).filter(Boolean);
    const hasHangul = (t: string) => /[가-힣]/.test(t);
    const names = pick(req.body?.name, req.body?.nameEn).map((x) => x.slice(0, 160));
    const brands = pick(req.body?.brand, req.body?.brandEn).map((x) => x.slice(0, 80));
    const variant = String(req.body?.variant || '').slice(0, 80);
    if (names.length === 0) {
      res.status(400).json({ error: 'name is required' });
      return;
    }
    let name = names.find(hasHangul) || names[0];
    let brand = brands.find(hasHangul) || brands[0] || '';
    const ai = getAiClient();
    // Olive Young titles are Korean: translate an English-only name first (best effort).
    if (!hasHangul(name)) {
      try {
        const t = await ai.models.generateContent({
          model: MODEL_NAME,
          timeoutMs: 8000,
          contents: `Give the official Korean product name as listed on Olive Young Korea for: "${brand} ${name}". Reply with the Korean name only (brand + product), no quotes.`,
          config: { thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL } },
        } as any);
        const ko = (t.text || '').trim().split('\n')[0].slice(0, 120);
        if (hasHangul(ko)) {
          name = ko;
          brand = '';
        }
      } catch {
        /* keep English */
      }
    }
    const brandKeys = Array.from(new Set([brand, ...brands].map((b) => b.toLowerCase().trim()).filter(Boolean)));
    const stripNoise = (t: string) => t.replace(/SPF\s*\d+\+?|PA\s*\+{1,4}/gi, ' ').replace(/\s+/g, ' ').trim();
    const query = stripNoise(
      brand && !name.toLowerCase().includes(brand.toLowerCase()) ? `${brand} ${name}` : name
    );
    const [oyResults, ingResults] = await Promise.all([
      tavilySearch({ query, max_results: 5, include_domains: ['oliveyoung.co.kr'] }),
      tavilySearch({ query: `${query} 전성분 주요 성분`, max_results: 4 }),
    ]);

    // 1) Deterministic price parse from Olive Young product pages (works even if Gemini is busy).
    const tokens = (t: string) =>
      t.toLowerCase().replace(/[^0-9a-z가-힣]+/g, ' ').split(' ').filter((w) => w.length > 1);
    const queryTokens = new Set(tokens(query));
    const LINE_WORDS = ['톤업', '톤', '선스틱', '스틱', '쿠션', '클렌저', '패드', '토너', '크림', '세럼', '앰플', '로션', '스프레이', '미스트'];
    const scored = oyResults
      .filter((r) => /getGoodsDetail/.test(r.url) && !/찾을 수 없어요/.test(r.content))
      .map((r) => {
        const title = r.title.replace(/\s*\|\s*올리브영\s*$/, '');
        const tt = tokens(title);
        let score = tt.filter((w) => queryTokens.has(w)).length;
        // The brand must appear in the Olive Young title, otherwise it's a different product.
        if (brandKeys.length && !brandKeys.some((b) => title.toLowerCase().includes(b))) score = -99;
        for (const w of LINE_WORDS) {
          if (title.includes(w) && !query.includes(w)) score -= 3;
        }
        const m = r.content.replace(/&lt;|&gt;|&amp;/g, ' ').match(/([\d,]{3,})\s*원\s*(?:(\d{1,2})\s*%\s*([\d,]{3,})\s*원)?/);
        const unit = r.content.match(/\((\d+\s*(?:ml|g)당\s*[\d,]+\s*원)\s*~?\s*\)/);
        const vol = title.match(/(\d+(?:\.\d+)?\s*(?:ml|mL|g))/);
        const toNum = (x?: string) => (x ? Number(x.replace(/,/g, '')) : null);
        return {
          r,
          title,
          score,
          originalPrice: m ? toNum(m[1]) : null,
          price: m ? toNum(m[3] || m[1]) : null,
          pricePerUnit: unit ? unit[1].replace(/\s+/g, ' ').replace(/당 /, '당 ') : '',
          volume: vol ? vol[1].replace(/\s+/g, '') : '',
        };
      })
      .filter((x) => x.price)
      .sort((a, b) => b.score - a.score);
    const best = scored[0] && scored[0].score > 0 ? scored[0] : null;

    // 2) Ingredients + one-line summary via Gemini, grounded only in the fetched text (optional).
    let extra: { keyIngredientsKo?: string[]; keyIngredientsEn?: string[]; summaryKo?: string; summaryEn?: string; rating?: unknown; reviewCount?: unknown } = {};
    if (best || ingResults.length) {
      try {
        const clean = (t: string) => t.replace(/&lt;|&gt;|&amp;/g, ' ').replace(/\s+/g, ' ').slice(0, 1200);
        const ingText = ingResults.map((x, k) => `[WEB${k + 1}] ${x.title}\n${clean(x.content)}`).join('\n\n');
        const response = await ai.models.generateContent({
          model: MODEL_NAME,
          timeoutMs: 10000,
          contents: `Product: "${best ? best.title : query}"
Web text about this product:
${ingText || '(none)'}

Using ONLY the text above, return JSON: {"keyIngredientsKo": string[], "keyIngredientsEn": string[], "summaryKo": string, "summaryEn": string, "rating": number|null, "reviewCount": number|null}
- keyIngredients: up to 6 notable ingredients that explicitly appear for THIS product (not a different line like 톤업). Else [].
- summary: one short line on texture/purpose.
- rating/reviewCount only if an Olive Young star rating / review count number explicitly appears; else null.`,
          config: {
            responseMimeType: 'application/json',
            thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
          },
        } as any);
        extra = JSON.parse((response.text ?? '{}').trim().replace(/^```json|```$/g, ''));
      } catch (err) {
        console.warn('[OY lookup] ingredient extraction skipped:', String(err).slice(0, 100));
      }
    }

    if (!best) {
      res.json({ found: false });
      return;
    }
    const num = (v: unknown) => {
      const n = typeof v === 'number' ? v : Number(String(v ?? '').replace(/[^0-9.]/g, ''));
      return Number.isFinite(n) && n > 0 ? n : null;
    };
    const list = (v: unknown) =>
      Array.isArray(v) ? v.map((x) => String(x).trim()).filter(Boolean).slice(0, 6) : [];
    const rating = num(extra.rating);
    res.json({
      found: true,
      productName: best ? best.title : query,
      price: best ? best.price : null,
      originalPrice: best ? best.originalPrice : null,
      pricePerUnit: best ? best.pricePerUnit : '',
      volume: best ? best.volume : '',
      rating: rating && rating <= 5 ? rating : null,
      reviewCount: num(extra.reviewCount),
      keyIngredientsKo: list(extra.keyIngredientsKo),
      keyIngredientsEn: list(extra.keyIngredientsEn),
      summaryKo: String(extra.summaryKo || ''),
      summaryEn: String(extra.summaryEn || ''),
      url: best ? best.r.url : '',
    });
  } catch (error) {
    handleAiError(res, error, lang);
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SisPick AI Server running on http://localhost:${PORT}`);
  });
}

startServer();
