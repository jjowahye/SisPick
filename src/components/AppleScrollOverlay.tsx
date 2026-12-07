import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';

interface AppleScrollOverlayProps {
  scrollRef: RefObject<HTMLElement | null>;
  topInsetClass?: string;
  bottomInsetClass?: string;
  resetKey?: string | number;
}

const FADE_DELAY_MS = 3000;
const MIN_THUMB_HEIGHT_PX = 28;
const MOUNT_GRACE_MS = 120;

export function AppleScrollOverlay({
  scrollRef,
  topInsetClass = 'top-1.5',
  bottomInsetClass = 'bottom-1.5',
  resetKey,
}: AppleScrollOverlayProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<number | null>(null);
  const ignoreUntilRef = useRef<number>(Date.now() + MOUNT_GRACE_MS);

  const [thumbState, setThumbState] = useState<{
    scrollable: boolean;
    height: number;
    offset: number;
  }>({
    scrollable: false,
    height: 0,
    offset: 0,
  });
  const [visible, setVisible] = useState(false);

  const clearFadeTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const measure = useCallback(() => {
    const el = scrollRef.current;
    const track = trackRef.current;
    if (!el || !track) return false;

    const { scrollHeight, clientHeight, scrollTop } = el;
    const scrollable = scrollHeight > clientHeight + 1;
    if (!scrollable) {
      setThumbState((prev) =>
        prev.scrollable ? { scrollable: false, height: 0, offset: 0 } : prev
      );
      setVisible(false);
      clearFadeTimer();
      return false;
    }

    const trackHeight = track.clientHeight || clientHeight;
    const rawHeight = Math.round((clientHeight / scrollHeight) * trackHeight);
    const height = Math.min(trackHeight, Math.max(MIN_THUMB_HEIGHT_PX, rawHeight));
    const maxScroll = Math.max(1, scrollHeight - clientHeight);
    const progress = Math.min(1, Math.max(0, scrollTop / maxScroll));
    const offset = Math.round(progress * Math.max(0, trackHeight - height));

    setThumbState({ scrollable: true, height, offset });
    return true;
  }, [clearFadeTimer, scrollRef]);

  useEffect(() => {
    ignoreUntilRef.current = Date.now() + MOUNT_GRACE_MS;
    clearFadeTimer();
    setVisible(false);

    const rafId = window.requestAnimationFrame(() => {
      measure();
    });

    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [resetKey, clearFadeTimer, measure]);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;

    const handleScroll = () => {
      const scrollable = measure();
      if (!scrollable) return;
      if (Date.now() < ignoreUntilRef.current) return;

      setVisible(true);
      clearFadeTimer();
      timerRef.current = window.setTimeout(() => {
        setVisible(false);
        timerRef.current = null;
      }, FADE_DELAY_MS);
    };

    el.addEventListener('scroll', handleScroll, { passive: true });

    const resizeObserver = new ResizeObserver(() => {
      measure();
    });
    resizeObserver.observe(el);
    if (trackRef.current) {
      resizeObserver.observe(trackRef.current);
    }

    const mutationObserver = new MutationObserver(() => {
      measure();
    });
    mutationObserver.observe(el, { childList: true, subtree: true });

    return () => {
      el.removeEventListener('scroll', handleScroll);
      resizeObserver.disconnect();
      mutationObserver.disconnect();
      clearFadeTimer();
    };
  }, [scrollRef, measure, clearFadeTimer]);

  return (
    <div
      ref={trackRef}
      aria-hidden="true"
      className={`pointer-events-none select-none absolute right-[3px] ${topInsetClass} ${bottomInsetClass} w-1.5 z-20`}
    >
      {thumbState.scrollable && (
        <div
          style={{
            height: `${thumbState.height}px`,
            transform: `translate3d(0, ${thumbState.offset}px, 0)`,
          }}
          className={`w-[3.5px] mx-auto rounded-full bg-[#8E8A86]/55 motion-safe:transition-opacity motion-safe:ease-out motion-reduce:transition-none ${
            visible
              ? 'opacity-100 motion-safe:duration-75'
              : 'opacity-0 motion-safe:duration-300'
          }`}
        />
      )}
    </div>
  );
}
