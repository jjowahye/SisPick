import { useState } from 'react';
import {
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Loader2,
  RotateCcw,
} from 'lucide-react';
import {
  BALANCE_QUESTIONS,
  localizePouchItem,
  localizeTerm,
  MAKEUP_MOOD_OPTIONS,
  PERSONAL_COLOR_OPTIONS,
  type Lang,
  type UnnieKey,
  type UnniePersona,
  type UserAvatarProfile,
} from '../data/sispickData';
import {
  diagnoseAvatar,
  type AvatarDiagnosisResponse,
} from '../services/aiClient';
import {
  CARD_CLASS,
  INSET_BOX_CLASS,
  PRIMARY_CTA_CLASS,
  SECONDARY_BTN_CLASS,
  ScreenHeader,
  chipClass,
} from './uiPrimitives';

interface OnboardingDiagnosisProps {
  lang: Lang;
  userProfile: UserAvatarProfile;
  mbti: string | null;
  unnie: UnniePersona;
  unnieKey: UnnieKey | null;
  onApplyDiagnosis: (updated: Partial<UserAvatarProfile>) => void;
}

function buildFallbackDiagnosis(params: {
  answers: Array<{ dim: string; chosen: string; tag: string }>;
  personalColor: string;
  makeupMood: string;
  lang: Lang;
}): AvatarDiagnosisResponse {
  const { answers, personalColor, makeupMood, lang } = params;
  const tags = answers.map((a) => a.tag);
  const isDry = tags.includes('건조') || tags.includes('수부지');
  const isOily = tags.includes('지성') || tags.includes('수부지');
  const isSensitive = tags.includes('민감성') || tags.includes('트러블자주');
  const wantsBright = tags.includes('잡티고민');

  const recKo: string[] = [];
  const recEn: string[] = [];
  if (isDry) {
    recKo.push('저분자 히알루론산');
    recEn.push('Low-Molecular Hyaluronic Acid');
  }
  if (isSensitive) {
    recKo.push('판테놀', '병풀추출물');
    recEn.push('Panthenol', 'Centella Asiatica');
  }
  if (isOily) {
    recKo.push('나이아신아마이드');
    recEn.push('Niacinamide');
  }
  if (recKo.length === 0) {
    recKo.push('세라마이드', '판테놀', '스쿠알란');
    recEn.push('Ceramide', 'Panthenol', 'Squalane');
  }

  const avoidKo = isSensitive
    ? ['인공 향료', '에센셜 오일', '고함량 에탄올']
    : ['과도한 인공 향료', '강한 각질 제거 산성 성분'];
  const avoidEn = isSensitive
    ? ['Artificial Fragrance', 'Essential Oils', 'Drying Alcohol']
    : ['Heavy Fragrance', 'Harsh Exfoliating Acids'];

  const skinTypesKo: string[] = [];
  const skinTypesEn: string[] = [];
  if (tags.includes('수부지')) {
    skinTypesKo.push('수부지');
    skinTypesEn.push('Dehydrated-Oily');
  } else if (tags.includes('건조')) {
    skinTypesKo.push('건성');
    skinTypesEn.push('Dry');
  } else if (tags.includes('지성')) {
    skinTypesKo.push('지성');
    skinTypesEn.push('Oily');
  } else {
    skinTypesKo.push('균형 피부');
    skinTypesEn.push('Balanced');
  }
  if (tags.includes('민감성')) {
    skinTypesKo.push('민감성');
    skinTypesEn.push('Sensitive');
  }
  if (tags.includes('트러블자주')) {
    skinTypesKo.push('트러블 주의');
    skinTypesEn.push('Blemish-Prone');
  }
  if (wantsBright) {
    skinTypesKo.push('잡티 케어');
    skinTypesEn.push('Tone Care');
  }

  return lang === 'en'
    ? {
        skinSummary: skinTypesEn.join(', '),
        skinAnalysis: `Based on your quiz answers (${skinTypesEn.join(
          ', '
        )}), ${localizeTerm(personalColor, 'en')}, and ${localizeTerm(
          makeupMood,
          'en'
        )} mood, SisPick will prioritize calming, non-irritating formulas.`,
        recommendedIngredients: recEn.slice(0, 3),
        avoidIngredients: avoidEn.slice(0, 3),
        unnieAdvice:
          'Your quiz answers are saved as ingredient guardrails for future Olive Young shelf picks.',
        earnedBadge: 'Skin Quiz Complete',
      }
    : {
        skinSummary: skinTypesKo.join(', '),
        skinAnalysis: `퀴즈 응답(${skinTypesKo.join(', ')})과 ${personalColor}, ${makeupMood} 무드를 기준으로 자극은 줄이고 보습·밸런스를 채우는 성분 전략으로 정리했어요.`,
        recommendedIngredients: recKo.slice(0, 3),
        avoidIngredients: avoidKo.slice(0, 3),
        unnieAdvice:
          '오늘 고른 피부 조건을 기준으로 매대 비교에서 주의 성분을 먼저 걸러드릴게요.',
        earnedBadge: '피부 퀴즈 완료',
      };
}

export function OnboardingDiagnosis({
  lang,
  userProfile,
  mbti,
  unnie,
  unnieKey,
  onApplyDiagnosis,
}: OnboardingDiagnosisProps) {
  const [step, setStep] = useState<1 | 2 | 3 | 4 | 5>(1);
  const [tempLevel, setTempLevel] = useState(userProfile.level);
  const [balanceIdx, setBalanceIdx] = useState(0);
  const [balanceAnswersMap, setBalanceAnswersMap] = useState<
    Record<number, { dim: string; chosen: string; tag: string }>
  >({});
  const [tempColor, setTempColor] = useState(userProfile.personalColor);
  const [tempMood, setTempMood] = useState(userProfile.makeupMood);
  const [aiResult, setAiResult] = useState<AvatarDiagnosisResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const orderedBalanceAnswers = BALANCE_QUESTIONS.map(
    (_, idx) => balanceAnswersMap[idx]
  ).filter(Boolean);

  const currentQuestion = BALANCE_QUESTIONS[balanceIdx];
  const currentSelectedAnswer = balanceAnswersMap[balanceIdx];

  const handleSelectBalanceOption = (chosen: string, tag: string) => {
    const dim = currentQuestion.dim;
    setBalanceAnswersMap((prev) => ({
      ...prev,
      [balanceIdx]: { dim, chosen, tag },
    }));
  };

  const handleStep2Next = () => {
    if (!currentSelectedAnswer) return;
    if (balanceIdx + 1 < BALANCE_QUESTIONS.length) {
      setBalanceIdx((i) => i + 1);
    } else {
      setStep(3);
    }
  };

  const handleStep2Back = () => {
    if (balanceIdx > 0) {
      setBalanceIdx((i) => i - 1);
    } else {
      setStep(1);
    }
  };

  const runAiDiagnosis = async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await diagnoseAvatar({
        unnieKey: unnieKey || 'mina',
        mbti: mbti || '',
        level: tempLevel,
        balanceAnswers: orderedBalanceAnswers,
        personalColor: tempColor,
        makeupMood: tempMood,
        pouchItems: userProfile.pouchItems,
        lang,
      });
      setAiResult(result);
      setStep(5);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : lang === 'en'
          ? 'Could not reach AI diagnosis right now.'
          : 'AI 피부 진단 연결이 원활하지 않습니다.'
      );
    } finally {
      setLoading(false);
    }
  };

  const applySummaryWithoutAi = () => {
    setError(null);
    setAiResult(
      buildFallbackDiagnosis({
        answers: orderedBalanceAnswers,
        personalColor: tempColor,
        makeupMood: tempMood,
        lang,
      })
    );
    setStep(5);
  };

  const handleApply = () => {
    if (!aiResult) return;
    const nextBadges = userProfile.badges.includes(aiResult.earnedBadge)
      ? userProfile.badges
      : [...userProfile.badges, aiResult.earnedBadge];
    const nextBadgesEn = (userProfile.badgesEn || []).includes(aiResult.earnedBadge)
      ? userProfile.badgesEn
      : [...(userProfile.badgesEn || []), aiResult.earnedBadge];

    onApplyDiagnosis(
      lang === 'en'
        ? {
            level: tempLevel,
            skinProfileEn: aiResult.skinSummary,
            skinAnalysis: aiResult.skinAnalysis,
            recommendedIngredientsEn: aiResult.recommendedIngredients,
            avoidIngredientsEn: aiResult.avoidIngredients,
            personalColor: tempColor,
            makeupMood: tempMood,
            badgesEn: nextBadgesEn,
          }
        : {
            level: tempLevel,
            skinProfile: aiResult.skinSummary,
            skinAnalysis: aiResult.skinAnalysis,
            recommendedIngredients: aiResult.recommendedIngredients,
            avoidIngredients: aiResult.avoidIngredients,
            personalColor: tempColor,
            makeupMood: tempMood,
            badges: nextBadges,
          }
    );
  };

  const progressPct =
    step === 1
      ? 20
      : step === 2
      ? 20 + Math.round(((balanceIdx + 1) / BALANCE_QUESTIONS.length) * 40)
      : step === 3
      ? 75
      : step === 4
      ? 90
      : 100;

  return (
    <div className="space-y-4">
      <ScreenHeader
        title={lang === 'en' ? 'Skin & Beauty Quiz' : '피부 진단 퀴즈'}
        subtitle={
          lang === 'en'
            ? 'Short 4-step quiz to update your skin summary and ingredient guardrails.'
            : '4단계 퀴즈로 내 피부 타입 요약과 추천·주의 성분을 업데이트합니다.'
        }
        lang={lang}
      />

      <div className={CARD_CLASS}>
        {/* Consistent Progress Indicator across all Quiz Steps */}
        <div className="space-y-2 pb-3 border-b border-dashed border-[#C9B4BC]">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="font-bold text-[#2E1426]">
              {step === 5
                ? lang === 'en'
                  ? 'Quiz Complete'
                  : '진단 결과 확인'
                : lang === 'en'
                ? `Step ${step} of 4`
                : `${step} / 4단계`}
            </span>
            <span className="font-mono-num font-bold text-[#66485B]">
              {step === 2
                ? lang === 'en'
                  ? `Question ${balanceIdx + 1} / ${BALANCE_QUESTIONS.length}`
                  : `문항 ${balanceIdx + 1} / ${BALANCE_QUESTIONS.length}`
                : `${progressPct}%`}
            </span>
          </div>
          <div className="w-full h-1.5 bg-[#F5ECE9] rounded-full overflow-hidden border border-[#DFD0CA]">
            <div
              className="h-full bg-[#1F4E79] transition-all duration-200"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        {/* Step 1: Experience Level */}
        {step === 1 && (
          <div className="space-y-4">
            <div className="space-y-1">
              <h3 className="text-sm font-extrabold text-[#2E1426]">
                {lang === 'en'
                  ? '1. How experienced are you with skincare & makeup?'
                  : '1. 스킨케어·메이크업 경험 수준은 어느 정도인가요?'}
              </h3>
              <p className="text-xs text-[#66485B] leading-relaxed">
                {lang === 'en'
                  ? 'Adjusts explanation detail across your recommendations.'
                  : '추천 요약과 성분 설명의 난이도에 반영됩니다.'}
              </p>
            </div>

            <div className={`${INSET_BOX_CLASS} space-y-2.5`}>
              <input
                type="range"
                min={1}
                max={5}
                value={tempLevel}
                onChange={(e) => setTempLevel(Number(e.target.value))}
                aria-label={
                  lang === 'en' ? 'Skincare experience level' : '뷰티 경험 레벨'
                }
                className="w-full min-h-[44px] accent-[#1F4E79] cursor-pointer"
              />
              <div className="flex justify-between text-xs text-[#66485B]">
                <span>{lang === 'en' ? 'Beginner (Lv.1)' : '입문자 (Lv.1)'}</span>
                <span className="font-extrabold text-[#2E1426] font-mono-num">
                  Lv.{tempLevel}
                </span>
                <span>{lang === 'en' ? 'Pro (Lv.5)' : '전문가 (Lv.5)'}</span>
              </div>
            </div>

            <div className="pt-3 border-t border-dashed border-[#C9B4BC]">
              <button
                type="button"
                onClick={() => {
                  setBalanceIdx(0);
                  setStep(2);
                }}
                className={PRIMARY_CTA_CLASS}
              >
                <span>
                  {lang === 'en' ? 'Next: Skin Balance' : '다음: 피부 밸런스'}
                </span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* Step 2: 6-Question Skin Balance Game */}
        {step === 2 && (
          <div className="space-y-4">
            <div className="space-y-1">
              <h3 className="text-sm font-extrabold text-[#2E1426]">
                {lang === 'en' ? '2. Skin Balance Check' : '2. 피부 밸런스 체크'}
              </h3>
              <p className="text-xs text-[#66485B] leading-relaxed">
                <span className="font-bold text-[#2E1426]">
                  {lang === 'en' ? currentQuestion.dimEn : currentQuestion.dim}
                </span>
                {' · '}
                {lang === 'en'
                  ? 'Pick the option closer to your skin.'
                  : '내 피부에 더 가까운 쪽을 선택해 주세요.'}
              </p>
            </div>

            <div className="space-y-2.5">
              {[currentQuestion.q1, currentQuestion.q2].map((opt) => {
                const selected = currentSelectedAnswer?.tag === opt.tag;
                const label = lang === 'en' ? opt.textEn : opt.text;
                return (
                  <button
                    key={opt.tag}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => handleSelectBalanceOption(opt.text, opt.tag)}
                    className={`w-full min-h-[52px] px-3.5 py-3 rounded-md border text-left text-sm font-bold flex items-center justify-between gap-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F4E79] ${
                      selected
                        ? 'bg-[#EEF3F8] hover:bg-[#E2EBF4] active:bg-[#D5E2F0] text-[#2E1426] border-[#1F4E79] ring-1 ring-[#1F4E79]'
                        : 'bg-[#FAF6F0] hover:bg-[#F5ECE9] active:bg-[#EBE0DC] text-[#2E1426] border-[#DFD0CA] hover:border-[#2E1426]'
                    }`}
                  >
                    <span className="break-words">{label}</span>
                    <span
                      className={`w-5 h-5 rounded-sm border flex items-center justify-center shrink-0 ${
                        selected
                          ? 'bg-[#1F4E79] border-[#1F4E79] text-[#FFFDF9]'
                          : 'bg-[#FFFDF9] border-[#DFD0CA] text-transparent'
                      }`}
                    >
                      <Check className="w-3.5 h-3.5" />
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="pt-3 border-t border-dashed border-[#C9B4BC] flex items-center gap-2">
              <button
                type="button"
                onClick={handleStep2Back}
                className={`${SECONDARY_BTN_CLASS} shrink-0`}
              >
                <ChevronLeft className="w-4 h-4" />
                <span>{lang === 'en' ? 'Back' : '이전'}</span>
              </button>
              <button
                type="button"
                disabled={!currentSelectedAnswer}
                onClick={handleStep2Next}
                className={`${PRIMARY_CTA_CLASS} flex-1`}
              >
                <span>
                  {balanceIdx + 1 < BALANCE_QUESTIONS.length
                    ? lang === 'en'
                      ? 'Next Question'
                      : '다음 문항'
                    : lang === 'en'
                    ? 'Next: Tone & Mood'
                    : '다음: 컬러·무드'}
                </span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* Step 3: Personal Color & Makeup Mood */}
        {step === 3 && (
          <div className="space-y-4">
            <h3 className="text-sm font-extrabold text-[#2E1426]">
              {lang === 'en'
                ? '3. Personal Color & Makeup Mood'
                : '3. 퍼스널 컬러 및 메이크업 무드'}
            </h3>

            <div className="space-y-2">
              <div className="text-xs font-bold text-[#2E1426]">
                {lang === 'en' ? 'Personal Color Tone' : '퍼스널 컬러 톤'}
              </div>
              <div className="flex flex-wrap gap-2">
                {PERSONAL_COLOR_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    aria-pressed={tempColor === opt.value}
                    onClick={() => setTempColor(opt.value)}
                    className={chipClass(tempColor === opt.value)}
                  >
                    {lang === 'en' ? opt.en : opt.ko}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-bold text-[#2E1426]">
                {lang === 'en' ? 'Desired Makeup Mood' : '선호하는 메이크업 무드'}
              </div>
              <div className="grid grid-cols-2 gap-2">
                {MAKEUP_MOOD_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    aria-pressed={tempMood === opt.value}
                    onClick={() => setTempMood(opt.value)}
                    className={`${chipClass(tempMood === opt.value)} text-left`}
                  >
                    {lang === 'en' ? opt.en : opt.ko}
                  </button>
                ))}
              </div>
            </div>

            <div className="pt-3 border-t border-dashed border-[#C9B4BC] flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setBalanceIdx(BALANCE_QUESTIONS.length - 1);
                  setStep(2);
                }}
                className={`${SECONDARY_BTN_CLASS} shrink-0`}
              >
                <ChevronLeft className="w-4 h-4" />
                <span>{lang === 'en' ? 'Back' : '이전'}</span>
              </button>
              <button
                type="button"
                onClick={() => setStep(4)}
                className={`${PRIMARY_CTA_CLASS} flex-1`}
              >
                <span>
                  {lang === 'en' ? 'Next: Review Pouch' : '다음: 파우치 연동 확인'}
                </span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* Step 4: Pouch Sync & Diagnosis Generation */}
        {step === 4 && (
          <div className="space-y-4">
            <div className="space-y-1">
              <h3 className="text-sm font-extrabold text-[#2E1426]">
                {lang === 'en'
                  ? '4. Pouch Sync & Skin Strategy'
                  : '4. 파우치 기록 대조 및 진단 생성'}
              </h3>
              <p className="text-xs text-[#66485B] leading-relaxed">
                {lang === 'en'
                  ? 'Your quiz choices are combined with saved Pouch items.'
                  : '퀴즈 응답과 저장된 파우치 기록을 함께 분석합니다.'}
              </p>
            </div>

            <div className="space-y-2">
              {userProfile.pouchItems.map((item) => {
                const loc = localizePouchItem(item, lang);
                return (
                  <div
                    key={item.id}
                    className="p-3 rounded-md border border-[#DFD0CA] bg-[#FAF6F0] flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-bold text-[#2E1426] break-words">
                        {loc.name}
                      </div>
                      <div className="text-[#66485B] mt-0.5 break-words">
                        {loc.status} · {loc.reason}
                      </div>
                    </div>
                    <span
                      className={`font-bold shrink-0 ${
                        item.reaction === 'love'
                          ? 'text-[#1E5C3A]'
                          : 'text-[#9E1B3B]'
                      }`}
                    >
                      {item.reaction === 'love'
                        ? lang === 'en'
                          ? 'Love'
                          : '인생템'
                        : lang === 'en'
                        ? 'Avoid'
                        : '비추템'}
                    </span>
                  </div>
                );
              })}
            </div>

            {error && (
              <div className="p-3 rounded-md bg-[#FDECEF] border border-[#E7B9C4] text-xs text-[#9E1B3B] space-y-2">
                <p className="font-medium">{error}</p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => void runAiDiagnosis()}
                    className={SECONDARY_BTN_CLASS}
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>{lang === 'en' ? 'Retry AI' : 'AI 다시 시도'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={applySummaryWithoutAi}
                    className={SECONDARY_BTN_CLASS}
                  >
                    <span>
                      {lang === 'en'
                        ? 'Continue with Quiz Answers'
                        : '퀴즈 응답만으로 결과 보기'}
                    </span>
                  </button>
                </div>
              </div>
            )}

            <div className="pt-3 border-t border-dashed border-[#C9B4BC] flex items-center gap-2">
              <button
                type="button"
                onClick={() => setStep(3)}
                className={`${SECONDARY_BTN_CLASS} shrink-0`}
              >
                <ChevronLeft className="w-4 h-4" />
                <span>{lang === 'en' ? 'Back' : '이전'}</span>
              </button>
              <button
                type="button"
                disabled={loading}
                onClick={() => void runAiDiagnosis()}
                className={`${PRIMARY_CTA_CLASS} flex-1`}
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>
                      {lang === 'en' ? 'Generating...' : '진단 생성 중...'}
                    </span>
                  </>
                ) : (
                  <span>
                    {lang === 'en'
                      ? 'See Diagnosis Result'
                      : '피부 진단 결과 보기'}
                  </span>
                )}
              </button>
            </div>
          </div>
        )}

        {/* Step 5: Diagnosis Result Summary */}
        {step === 5 && aiResult && (
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-[#1E5C3A]">
              <CheckCircle2 className="w-5 h-5 shrink-0" />
              <h3 className="text-base font-extrabold text-[#2E1426]">
                {lang === 'en'
                  ? 'Your Skin Diagnosis Summary'
                  : '내 피부 진단 결과 요약'}
              </h3>
            </div>

            <div className={`${INSET_BOX_CLASS} text-xs leading-relaxed text-[#2E1426]`}>
              <span className="font-bold">
                {lang === 'en' ? unnie.nameEn : unnie.name}:{' '}
              </span>
              “{aiResult.unnieAdvice}”
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="p-3.5 rounded-md bg-[#FAF6F0] border border-[#DFD0CA] space-y-1">
                <div className="text-[#66485B] font-bold">
                  {lang === 'en' ? 'Previous Summary' : '기존 프로필'}
                </div>
                <div className="font-bold text-[#2E1426]">
                  Lv.{userProfile.level}
                </div>
                <div className="text-[#2E1426] break-words">
                  {lang === 'en' && userProfile.skinProfileEn
                    ? userProfile.skinProfileEn
                    : localizeTerm(userProfile.skinProfile, lang)}
                </div>
                <div className="text-[#66485B]">
                  {localizeTerm(userProfile.personalColor, lang)}
                </div>
              </div>

              <div className="p-3.5 rounded-md bg-[#EEF3F8] border border-[#1F4E79] space-y-1">
                <div className="font-extrabold text-[#2E1426]">
                  {lang === 'en' ? 'New Result · ' : '새 진단 · '}
                  {aiResult.earnedBadge}
                </div>
                <div className="font-bold text-[#2E1426]">Lv.{tempLevel}</div>
                <div className="text-[#2E1426] font-bold break-words">
                  {aiResult.skinSummary}
                </div>
                <div className="text-[#66485B]">
                  {localizeTerm(tempColor, lang)}
                </div>
              </div>
            </div>

            <p className="text-xs text-[#2E1426] leading-relaxed">
              {aiResult.skinAnalysis}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-md bg-[#ECF5EE] border border-[#B8D7C2]">
                <div className="font-bold text-[#1E5C3A] mb-1">
                  {lang === 'en' ? 'Recommended Ingredients' : '추천 핵심 성분'}
                </div>
                <div className="text-[#1E5C3A] break-words">
                  {aiResult.recommendedIngredients.join(' · ')}
                </div>
              </div>
              <div className="p-3 rounded-md bg-[#FDECEF] border border-[#E7B9C4]">
                <div className="font-bold text-[#9E1B3B] mb-1">
                  {lang === 'en' ? 'Ingredients to Avoid' : '주의·제외 성분'}
                </div>
                <div className="text-[#9E1B3B] break-words">
                  {aiResult.avoidIngredients.join(' · ')}
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-dashed border-[#C9B4BC] flex items-center gap-2">
              <button
                type="button"
                onClick={() => setStep(4)}
                className={`${SECONDARY_BTN_CLASS} shrink-0`}
              >
                <ChevronLeft className="w-4 h-4" />
                <span>{lang === 'en' ? 'Back' : '이전'}</span>
              </button>
              <button
                type="button"
                onClick={handleApply}
                className={`${PRIMARY_CTA_CLASS} flex-1`}
              >
                <span>
                  {lang === 'en'
                    ? 'Save Diagnosis to Profile'
                    : '진단 결과 프로필에 저장하기'}
                </span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
