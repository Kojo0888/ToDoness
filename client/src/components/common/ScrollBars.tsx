import { useEffect, useRef, useState, type RefObject } from 'react';

/** The smallest thumb that can still be grabbed. */
const MIN_THUMB = 32;

interface Axis {
  /** Position and length of the thumb, in pixels of the track. */
  at: number;
  size: number;
}

/**
 * Horizontal and vertical scroll bars that are always shown (docs/planner-improvements
 * FR-263), for a scrolling element whose own bars are hidden: phones and some systems only
 * show native bars while scrolling. Pointer only; the element itself still scrolls by
 * keyboard, wheel and touch.
 */
export function ScrollBars({ target }: { target: RefObject<HTMLElement | null> }) {
  useFitHeight(target);
  return (
    <>
      <Bar target={target} axis="y" />
      <Bar target={target} axis="x" />
    </>
  );
}

/** Never lower than this, also when the screen has less room left. */
const MIN_HEIGHT = 160;

/**
 * Limits the element to the room left on the screen under what is above it, so that the bar
 * below it is in view without scrolling the page: under the toolbar, above the phone's module
 * bar, and on a tall screen above the Undo button.
 */
function useFitHeight(target: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const el = target.current;
    const frame = el?.parentElement;
    if (!el || !frame) return;
    const fit = () => {
      const top = el.getBoundingClientRect().top + window.scrollY;
      const tabbar = document.querySelector<HTMLElement>('.tabbar')?.offsetHeight ?? 0;
      // The horizontal bar (at most 22 px) with its gap, and the Undo button.
      const below = 28 + tabbar + (window.innerHeight > 600 ? 56 : 0);
      el.style.setProperty(
        'max-height',
        `${Math.max(MIN_HEIGHT, window.innerHeight - top - below)}px`,
      );
    };
    // The page changes height when the toolbar wraps or a message appears.
    const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(fit) : null;
    observer?.observe(frame.parentElement ?? frame);
    window.addEventListener('resize', fit);
    fit();
    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', fit);
    };
  }, [target]);
}

function Bar({ target, axis }: { target: RefObject<HTMLElement | null>; axis: 'x' | 'y' }) {
  const track = useRef<HTMLDivElement>(null);
  const [thumb, setThumb] = useState<Axis>({ at: 0, size: 0 });
  const grab = useRef<{ pointer: number; scroll: number } | null>(null);
  const x = axis === 'x';

  /** What the element scrolls and shows, and how long the track is. */
  function measure() {
    const el = target.current;
    const bar = track.current;
    if (!el || !bar) return null;
    const total = x ? el.scrollWidth : el.scrollHeight;
    const view = x ? el.clientWidth : el.clientHeight;
    const length = x ? bar.clientWidth : bar.clientHeight;
    const size = total > view ? Math.max(MIN_THUMB, (length * view) / total) : length;
    return { el, total, view, length, size };
  }

  function update() {
    const m = measure();
    if (!m) return;
    const range = m.total - m.view;
    const scrolled = x ? m.el.scrollLeft : m.el.scrollTop;
    const at = range > 0 ? (scrolled / range) * (m.length - m.size) : 0;
    setThumb((old) => (old.at === at && old.size === m.size ? old : { at, size: m.size }));
  }

  useEffect(() => {
    const el = target.current;
    if (!el) return;
    el.addEventListener('scroll', update, { passive: true });
    const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(update) : null;
    // The element (the screen changed) and its content (rows added, another scale). It
    // reports once right away, which places the thumb the first time.
    observer?.observe(el);
    if (el.firstElementChild) observer?.observe(el.firstElementChild);
    return () => {
      el.removeEventListener('scroll', update);
      observer?.disconnect();
    };
    // `update` only reads refs; subscribing once is enough.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function scrollTo(position: number) {
    target.current?.scrollTo(x ? { left: position } : { top: position });
  }

  return (
    <div
      ref={track}
      className={`scrollbar scrollbar-${axis}`}
      data-testid={`scrollbar-${axis}`}
      aria-hidden="true"
      onPointerDown={(e) => {
        const m = measure();
        if (!m || e.button !== 0) return;
        const box = e.currentTarget.getBoundingClientRect();
        const pointer = x ? e.clientX : e.clientY;
        const offset = pointer - (x ? box.left : box.top);
        let scroll = x ? m.el.scrollLeft : m.el.scrollTop;
        // Beside the thumb: jump so that it is centred under the pointer.
        if (offset < thumb.at || offset > thumb.at + thumb.size) {
          const free = m.length - m.size;
          if (free > 0) scroll = ((offset - m.size / 2) / free) * (m.total - m.view);
          scrollTo(scroll);
          scroll = x ? m.el.scrollLeft : m.el.scrollTop;
        }
        grab.current = { pointer, scroll };
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        const m = measure();
        if (!grab.current || !m || m.length <= m.size) return;
        const moved = (x ? e.clientX : e.clientY) - grab.current.pointer;
        scrollTo(grab.current.scroll + (moved / (m.length - m.size)) * (m.total - m.view));
      }}
      onLostPointerCapture={() => (grab.current = null)}
    >
      <div
        className="scrollbar-thumb"
        style={x ? { left: thumb.at, width: thumb.size } : { top: thumb.at, height: thumb.size }}
      />
    </div>
  );
}
