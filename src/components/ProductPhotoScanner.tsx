import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  Check,
  Database,
  Loader2,
  RotateCcw,
  Upload,
} from 'lucide-react';
import type { Lang } from '../data/sispickData';
import {
  OLIVE_YOUNG_REFERENCE_CATALOG,
  clearImportedCatalog,
  loadImportedCatalog,
  parseImportedCatalogText,
  saveImportedCatalog,
  type CatalogProduct,
} from '../data/oliveYoungCatalog';
import {
  fileToImageAttachment,
  scanProductFromPhoto,
  type ImageAttachment,
  type ScanProductMatch,
  type ScanProductResponse,
} from '../services/aiClient';
import { PRIMARY_COMPACT_BTN_CLASS, SECONDARY_BTN_CLASS } from './uiPrimitives';

export interface ConfirmedScanResult {
  match: ScanProductMatch;
  capturedImage: ImageAttachment;
  detectedCategory: string;
  detectedCategoryEn: string;
}

export function ScannedSourceBadge({
  lang,
  compact = false,
}: {
  lang: Lang;
  compact?: boolean;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-sm border border-[#1F4E79]/40 bg-[#EEF3F8] font-bold text-[#1F4E79] whitespace-nowrap ${
        compact ? 'px-1.5 py-0.5 text-[10px]' : 'px-2 py-0.5 text-[11px]'
      }`}
    >
      <Camera className={compact ? 'w-2.5 h-2.5 shrink-0' : 'w-3 h-3 shrink-0'} />
      <span>{lang === 'en' ? 'Scanned from photo' : '사진 스캔'}</span>
    </span>
  );
}

interface ProductPhotoScannerProps {
  lang: Lang;
  mode: 'pick' | 'pouch';
  image: ImageAttachment | null;
  scanning: boolean;
  scanResult: ScanProductResponse | null;
  scanError: string | null;
  onRetakePhoto: () => void;
  onEnterManually: () => void;
  onConfirmMatch: (confirmed: ConfirmedScanResult) => void;
  onCatalogUpdated?: (importedCount: number) => void;
}

export function useProductPhotoScan(lang: Lang) {
  const [image, setImage] = useState<ImageAttachment | null>(null);
  const [scanning, setScanning] = useState(false);
  const [scanResult, setScanResult] = useState<ScanProductResponse | null>(null);
  const [scanError, setScanError] = useState<string | null>(null);

  const runScanFile = async (file: File) => {
    setScanError(null);
    setScanResult(null);
    try {
      const att = await fileToImageAttachment(file);
      setImage(att);
      setScanning(true);
      const importedCatalogItems = loadImportedCatalog();
      const result = await scanProductFromPhoto({
        image: { base64: att.base64, mimeType: att.mimeType },
        importedCatalogItems,
        lang,
      });
      setScanResult(result);
    } catch (err) {
      setScanError(
        err instanceof Error
          ? err.message
          : lang === 'en'
          ? 'Could not analyze the product photo.'
          : '제품 사진을 분석하지 못했습니다.'
      );
    } finally {
      setScanning(false);
    }
  };

  const resetScan = () => {
    setImage(null);
    setScanResult(null);
    setScanError(null);
    setScanning(false);
  };

  return {
    image,
    scanning,
    scanResult,
    scanError,
    runScanFile,
    resetScan,
  };
}

export function ProductPhotoScanner({
  lang,
  mode,
  image,
  scanning,
  scanResult,
  scanError,
  onRetakePhoto,
  onEnterManually,
  onConfirmMatch,
  onCatalogUpdated,
}: ProductPhotoScannerProps) {
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [showAlternatives, setShowAlternatives] = useState(false);
  const [catalogPanelOpen, setCatalogPanelOpen] = useState(false);
  const [catalogDraft, setCatalogDraft] = useState('');
  const [catalogMsg, setCatalogMsg] = useState<string | null>(null);
  const [catalogErr, setCatalogErr] = useState<string | null>(null);
  const [importedCount, setImportedCount] = useState<number>(
    () => loadImportedCatalog().length
  );
  const catalogFileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setSelectedIdx(null);
    setShowAlternatives(false);
  }, [scanning, scanResult]);

  if (!image && !scanning && !scanResult && !scanError) {
    return null;
  }

  const matches = scanResult?.matches || [];
  const isMatched = scanResult?.scanStatus === 'matched' && matches.length > 0;
  const isAmbiguous = scanResult?.scanStatus === 'ambiguous' && matches.length > 0;
  const isUnreadable =
    !scanning &&
    !scanError &&
    Boolean(scanResult) &&
    (scanResult?.scanStatus === 'unreadable' || matches.length === 0);

  // Never auto-select when uncertain/ambiguous; only default to index 0 on clear single high-confidence match
  const activeIdx =
    selectedIdx !== null && selectedIdx >= 0 && selectedIdx < matches.length
      ? selectedIdx
      : isMatched
      ? 0
      : null;

  const activeMatch = activeIdx !== null ? matches[activeIdx] : null;

  const formatSourceLabel = (source: ScanProductMatch['catalogSource']) => {
    if (source === 'imported_catalog') {
      return lang === 'en' ? 'Imported Catalog' : '가져온 카탈로그';
    }
    if (source === 'olive_young_reference') {
      return lang === 'en' ? 'Olive Young Ref' : '올리브영 참조 DB';
    }
    return lang === 'en' ? 'Photo Label Match' : '사진 라벨 인식';
  };

  const handleImportCatalogText = (raw: string) => {
    setCatalogErr(null);
    setCatalogMsg(null);
    const parsed = parseImportedCatalogText(raw, lang);
    if (parsed.error) {
      setCatalogErr(parsed.error);
      return;
    }
    saveImportedCatalog(parsed.items);
    setImportedCount(parsed.items.length);
    setCatalogDraft('');
    setCatalogMsg(
      lang === 'en'
        ? `Imported ${parsed.items.length} authorized catalog items. Retake or re-scan to match against them.`
        : `승인된 카탈로그 ${parsed.items.length}개 제품을 불러왔어요. 다시 스캔하면 반영돼요.`
    );
    onCatalogUpdated?.(parsed.items.length);
  };

  const handleCatalogFilePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      handleImportCatalogText(text);
    } catch {
      setCatalogErr(
        lang === 'en'
          ? 'Could not read catalog file.'
          : '카탈로그 파일을 읽을 수 없습니다.'
      );
    }
  };

  const handleClearImported = () => {
    clearImportedCatalog();
    setImportedCount(0);
    setCatalogErr(null);
    setCatalogMsg(
      lang === 'en'
        ? 'Cleared imported catalog. Using built-in Olive Young reference list.'
        : '가져온 카탈로그를 초기화했어요. 기본 참조 목록을 사용합니다.'
    );
    onCatalogUpdated?.(0);
  };

  return (
    <div className="p-3 rounded-lg bg-[#FFFDF9] border border-[#1F4E79] space-y-3">
      {/* Top Row: Captured Thumbnail + Status Header */}
      <div className="flex items-start gap-3">
        {image?.previewUrl && (
          <div className="shrink-0 space-y-1">
            <img
              src={image.previewUrl}
              alt={
                lang === 'en' ? 'Captured product photo' : '촬영한 제품 사진 미리보기'
              }
              referrerPolicy="no-referrer"
              className="w-20 h-20 rounded-md object-cover border border-[#DFD0CA] bg-[#FAF6F0]"
            />
            <div className="text-[10px] font-semibold text-[#66485B] text-center">
              {lang === 'en' ? 'Your photo' : '스캔 사진'}
            </div>
          </div>
        )}

        <div className="min-w-0 flex-1 space-y-1.5">
          {scanning ? (
            <div className="space-y-1.5 py-1">
              <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#1F4E79]">
                <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                <span>
                  {lang === 'en'
                    ? 'Matching packaging & label text...'
                    : '패키징과 라벨 텍스트를 대조하고 있어요...'}
                </span>
              </div>
              <p className="text-[11px] text-[#66485B] leading-relaxed">
                {lang === 'en'
                  ? 'Checking brand, product line, shade/size, and catalog entries.'
                  : '브랜드, 제품명, 호수·용량 및 카탈로그 일치 여부를 확인 중입니다.'}
              </p>
            </div>
          ) : scanError ? (
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-1 text-xs font-extrabold text-[#9E1B3B]">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                <span>{lang === 'en' ? 'Scan failed' : '사진 스캔 실패'}</span>
              </div>
              <p className="text-xs text-[#9E1B3B] leading-relaxed break-words">
                {scanError}
              </p>
            </div>
          ) : isUnreadable ? (
            <div className="space-y-1.5">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-sm bg-[#FDECEF] border border-[#E7B9C4] text-[11px] font-bold text-[#9E1B3B]">
                <AlertTriangle className="w-3 h-3 shrink-0" />
                <span>
                  {lang === 'en' ? 'Could not read product' : '제품을 명확히 읽을 수 없음'}
                </span>
              </span>
              <p className="text-xs text-[#2E1426] leading-relaxed break-words">
                {scanResult?.uncertaintyReason}
              </p>
            </div>
          ) : (
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-1.5">
                {mode === 'pick' ? (
                  <ScannedSourceBadge lang={lang} />
                ) : (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-sm border border-[#1F4E79]/40 bg-[#EEF3F8] text-[11px] font-bold text-[#1F4E79]">
                    <Camera className="w-3 h-3 shrink-0" />
                    <span>{lang === 'en' ? 'Scan match' : '사진 스캔 결과'}</span>
                  </span>
                )}
                {isAmbiguous && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-sm bg-[#FEF3D6] border border-[#DFC078] text-[11px] font-bold text-[#6E4905]">
                    {lang === 'en' ? 'Confirm match' : '후보 확인 필요'}
                  </span>
                )}
              </div>

              {activeMatch ? (
                <div className="space-y-1">
                  <div className="text-[11px] font-bold text-[#66485B]">
                    {lang === 'en' ? activeMatch.brandEn : activeMatch.brand}
                    <span className="mx-1.5 text-[#C9B4BC]">·</span>
                    <span>{formatSourceLabel(activeMatch.catalogSource)}</span>
                  </div>
                  <div className="text-sm font-extrabold text-[#2E1426] leading-snug break-words">
                    {lang === 'en' ? activeMatch.nameEn : activeMatch.name}
                  </div>
                  {activeMatch.verifiedShadeOrSize &&
                  (activeMatch.variant || activeMatch.variantEn) ? (
                    <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-sm bg-[#F5ECE9] border border-[#DFD0CA] text-[11px] font-bold text-[#2E1426]">
                      <span>
                        {lang === 'en' ? 'Verified option:' : '확인된 옵션:'}{' '}
                        {lang === 'en'
                          ? activeMatch.variantEn || activeMatch.variant
                          : activeMatch.variant}
                      </span>
                    </div>
                  ) : (
                    <div className="text-[11px] text-[#66485B]">
                      {lang === 'en'
                        ? 'Shade / size not clearly visible on label'
                        : '용량·호수 표기는 라벨에서 미확인'}
                    </div>
                  )}
                  {activeMatch.textMatchReason && (
                    <p className="text-[11px] text-[#66485B] leading-snug break-words">
                      {activeMatch.textMatchReason}
                    </p>
                  )}
                </div>
              ) : (
                <p className="text-xs font-semibold text-[#6E4905] leading-relaxed">
                  {scanResult?.uncertaintyReason}
                </p>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Candidate Selection List (Shown automatically when ambiguous, or toggled via "Change match") */}
      {!scanning &&
        !scanError &&
        matches.length > 0 &&
        (isAmbiguous || showAlternatives) && (
          <div className="space-y-1.5 pt-2 border-t border-dashed border-[#C9B4BC]">
            <div className="text-[11px] font-bold text-[#2E1426]">
              {isAmbiguous
                ? lang === 'en'
                  ? 'Select the exact product or variant to confirm:'
                  : '아래 후보 중 일치하는 제품/옵션을 선택해 주세요:'
                : lang === 'en'
                ? 'Other possible matches:'
                : '다른 일치 후보 선택:'}
            </div>
            <div className="space-y-1.5">
              {matches.map((m, idx) => {
                const picked = activeIdx === idx;
                const displayBrand = lang === 'en' ? m.brandEn : m.brand;
                const displayName = lang === 'en' ? m.nameEn : m.name;
                const displayVariant = lang === 'en' ? m.variantEn || m.variant : m.variant;
                return (
                  <button
                    key={`${m.catalogId || m.name}-${idx}`}
                    type="button"
                    onClick={() => setSelectedIdx(idx)}
                    className={`w-full min-h-[48px] p-2.5 rounded-md border text-left flex items-start justify-between gap-2 transition-colors ${
                      picked
                        ? 'bg-[#EEF3F8] border-[#1F4E79] ring-1 ring-[#1F4E79]'
                        : 'bg-[#FAF6F0] border-[#DFD0CA] hover:border-[#2E1426]'
                    }`}
                  >
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-[#66485B] font-bold">
                        <span>{displayBrand}</span>
                        <span>·</span>
                        <span>{formatSourceLabel(m.catalogSource)}</span>
                        {m.packagingMatchScore > 0 && (
                          <>
                            <span>·</span>
                            <span className="font-mono-num">
                              {m.packagingMatchScore}%
                            </span>
                          </>
                        )}
                      </div>
                      <div className="text-xs font-extrabold text-[#2E1426] break-words">
                        {displayName}
                        {m.verifiedShadeOrSize && displayVariant
                          ? ` (${displayVariant})`
                          : ''}
                      </div>
                      {m.textMatchReason && (
                        <div className="text-[11px] text-[#66485B] leading-snug break-words">
                          {m.textMatchReason}
                        </div>
                      )}
                    </div>
                    <span
                      className={`w-5 h-5 rounded-sm border flex items-center justify-center shrink-0 mt-0.5 ${
                        picked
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
          </div>
        )}

      {/* Action Buttons */}
      {!scanning && (
        <div className="space-y-2 pt-1">
          {activeMatch && image && !isUnreadable && !scanError && (
            <button
              type="button"
              onClick={() =>
                onConfirmMatch({
                  match: activeMatch,
                  capturedImage: image,
                  detectedCategory:
                    scanResult?.detectedCategory || activeMatch.category || '',
                  detectedCategoryEn:
                    scanResult?.detectedCategoryEn || activeMatch.categoryEn || '',
                })
              }
              className={`${PRIMARY_COMPACT_BTN_CLASS} w-full`}
            >
              <Check className="w-4 h-4 shrink-0" />
              <span>
                {mode === 'pick'
                  ? lang === 'en'
                    ? 'Confirm & Add to Comparison'
                    : '확인 후 비교에 추가하기'
                  : lang === 'en'
                  ? 'Confirm & Prefill Product'
                  : '확인 후 제품명 채우기'}
              </span>
            </button>
          )}

          <div className="flex flex-wrap gap-2">
            {isMatched && matches.length > 1 && (
              <button
                type="button"
                onClick={() => setShowAlternatives((v) => !v)}
                className={`${SECONDARY_BTN_CLASS} flex-1`}
              >
                <span>
                  {showAlternatives
                    ? lang === 'en'
                      ? 'Hide alternatives'
                      : '후보 접기'
                    : lang === 'en'
                    ? 'Change match'
                    : '다른 후보 선택'}
                </span>
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setSelectedIdx(null);
                setShowAlternatives(false);
                onRetakePhoto();
              }}
              className={`${SECONDARY_BTN_CLASS} flex-1`}
            >
              <RotateCcw className="w-3.5 h-3.5 shrink-0" />
              <span>{lang === 'en' ? 'Retake photo' : '사진 다시 찍기'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setSelectedIdx(null);
                setShowAlternatives(false);
                onEnterManually();
              }}
              className={`${SECONDARY_BTN_CLASS} flex-1`}
            >
              <span>{lang === 'en' ? 'Enter manually' : '직접 입력'}</span>
            </button>
          </div>
        </div>
      )}

      {/* Catalog import is a power-user tool: hidden on the Pick screen to keep it clean */}
      <div className={`pt-2 border-t border-dashed border-[#DFD0CA] ${mode === 'pick' ? 'hidden' : ''}`}>
        <div className="flex items-center justify-between gap-2 text-[11px] text-[#66485B]">
          <span className="truncate">
            {lang === 'en'
              ? `Ref catalog (${OLIVE_YOUNG_REFERENCE_CATALOG.length})${
                  importedCount > 0 ? ` + Imported (${importedCount})` : ''
                } · No live Olive Young API`
              : `참조 카탈로그 ${OLIVE_YOUNG_REFERENCE_CATALOG.length}종${
                  importedCount > 0 ? ` + 가져온 ${importedCount}종` : ''
                } · 실시간 연동 아님`}
          </span>
          <button
            type="button"
            onClick={() => setCatalogPanelOpen((o) => !o)}
            className="font-bold text-[#1F4E79] hover:underline whitespace-nowrap inline-flex items-center gap-1"
          >
            <Database className="w-3 h-3 shrink-0" />
            <span>
              {catalogPanelOpen
                ? lang === 'en'
                  ? 'Close'
                  : '닫기'
                : lang === 'en'
                ? 'Import catalog'
                : '카탈로그 가져오기'}
            </span>
          </button>
        </div>

        {catalogPanelOpen && (
          <div className="mt-2 p-2.5 rounded-md bg-[#FAF6F0] border border-[#DFD0CA] space-y-2 text-[11px]">
            <p className="text-[#66485B] leading-relaxed">
              {lang === 'en'
                ? 'Live Olive Young Korea catalog sync is unavailable without an authorized API. You can import an authorized JSON or CSV product list below for matching.'
                : '공식 API 연동 없이는 올리브영 실시간 카탈로그 조회가 지원되지 않아요. 승인된 제품 목록(JSON/CSV)이 있다면 아래에서 가져와 매칭에 사용할 수 있습니다.'}
            </p>
            <input
              ref={catalogFileRef}
              type="file"
              accept=".json,.csv,.txt,application/json,text/csv"
              onChange={handleCatalogFilePick}
              className="hidden"
            />
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => catalogFileRef.current?.click()}
                className="min-h-[36px] px-2.5 py-1 rounded-md border border-[#DFD0CA] bg-[#FFFDF9] font-bold text-[#2E1426] hover:border-[#2E1426] inline-flex items-center gap-1"
              >
                <Upload className="w-3 h-3" />
                <span>{lang === 'en' ? 'Upload JSON/CSV' : 'JSON/CSV 파일 업로드'}</span>
              </button>
              {importedCount > 0 && (
                <button
                  type="button"
                  onClick={handleClearImported}
                  className="min-h-[36px] px-2.5 py-1 rounded-md border border-[#E7B9C4] bg-[#FDECEF] font-bold text-[#9E1B3B]"
                >
                  {lang === 'en' ? 'Clear imported' : '가져온 목록 비우기'}
                </button>
              )}
            </div>
            <textarea
              rows={2}
              value={catalogDraft}
              onChange={(e) => setCatalogDraft(e.target.value)}
              placeholder={
                lang === 'en'
                  ? 'Or paste JSON array / CSV (brand,name,variant,category,spec,price)'
                  : '또는 JSON 배열 / CSV 붙여넣기 (brand,name,variant,category,spec,price)'
              }
              className="w-full px-2.5 py-1.5 rounded-md border border-[#DFD0CA] bg-[#FFFDF9] text-xs text-[#2E1426] focus:outline-none focus:border-[#2E1426]"
            />
            {catalogDraft.trim() && (
              <button
                type="button"
                onClick={() => handleImportCatalogText(catalogDraft)}
                className="min-h-[36px] px-3 py-1 rounded-md bg-[#2E1426] text-[#FFFDF9] font-bold"
              >
                {lang === 'en' ? 'Apply catalog text' : '카탈로그 적용하기'}
              </button>
            )}
            {catalogErr && <p className="text-[#9E1B3B] font-medium">{catalogErr}</p>}
            {catalogMsg && <p className="text-[#1F4E79] font-medium">{catalogMsg}</p>}
          </div>
        )}
      </div>
    </div>
  );
}
