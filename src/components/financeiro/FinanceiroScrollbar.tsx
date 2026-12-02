import { useEffect, useRef, useState, type RefObject } from "react";
import { createPortal } from "react-dom";

const HEIGHT = 24;

/** Uses the actual scroll container, not the wider table inside it. */
export function FinanceiroScrollbar({ alvo }: { alvo: RefObject<HTMLDivElement> }) {
  const trackRef = useRef<HTMLDivElement>(null);
  const grabRef = useRef<number | null>(null);
  const [layout, setLayout] = useState({ visible: false, left: 0, top: 0, width: 0, thumb: 0, x: 0, max: 0, value: 0 });

  useEffect(() => {
    const target = alvo.current?.querySelector<HTMLElement>("[data-rolagem-horizontal]");
    if (!target) return;
    const originalClip = target.style.clipPath;
    let frame = 0;
    const measure = () => {
      const rect = target.getBoundingClientRect();
      const left = Math.max(0, rect.left);
      const width = Math.max(0, Math.min(window.innerWidth, rect.right) - left);
      const max = Math.max(0, target.scrollWidth - target.clientWidth);
      const top = window.innerHeight - HEIGHT;
      const visible = max > 1 && width > 0 && rect.top < window.innerHeight - HEIGHT && rect.bottom > 0;
      const trackWidth = Math.max(0, width - 16);
      const thumb = Math.min(trackWidth, Math.max(36, trackWidth * target.clientWidth / Math.max(1, target.scrollWidth)));
      // Reserve the bar's strip: rows/actions never paint beneath the floating control.
      target.style.clipPath = visible && rect.bottom > top
        ? `inset(0 0 ${rect.bottom - top}px 0)` : originalClip;
      setLayout({ visible, left, top, width, thumb, max, value: target.scrollLeft,
        x: max > 0 ? target.scrollLeft / max * (trackWidth - thumb) : 0 });
    };
    const schedule = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measure);
    };
    measure();
    const observer = new ResizeObserver(schedule);
    observer.observe(target);
    if (target.firstElementChild) observer.observe(target.firstElementChild);
    target.addEventListener("scroll", schedule, { passive: true });
    // Capture also supports layouts with a vertically scrolling ancestor.
    window.addEventListener("scroll", schedule, true);
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      target.style.clipPath = originalClip;
      target.removeEventListener("scroll", schedule);
      window.removeEventListener("scroll", schedule, true);
      window.removeEventListener("resize", schedule);
    };
  }, [alvo]);

  const target = () => alvo.current?.querySelector<HTMLElement>("[data-rolagem-horizontal]");
  const move = (clientX: number, grab: number) => {
    const box = trackRef.current?.getBoundingClientRect();
    const scroll = target();
    if (!box || !scroll) return;
    const travel = Math.max(1, box.width - 16 - layout.thumb);
    scroll.scrollLeft = Math.min(1, Math.max(0, (clientX - box.left - 8 - grab) / travel)) * layout.max;
  };

  return <>
    <div className="h-6" aria-hidden="true" />
    {layout.visible && createPortal(
      <div
        ref={trackRef}
        role="scrollbar"
        aria-label="Rolagem horizontal da tabela Financeiro"
        aria-orientation="horizontal"
        aria-valuemin={0}
        aria-valuemax={Math.round(layout.max)}
        aria-valuenow={Math.round(layout.value)}
        tabIndex={0}
        className="fixed z-30 h-6 px-2 border-t border-border/60 bg-card cursor-pointer touch-none select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        style={{ left: layout.left, top: layout.top, width: layout.width }}
        onPointerDown={(event) => {
          event.preventDefault();
          event.currentTarget.focus({ preventScroll: true });
          event.currentTarget.setPointerCapture(event.pointerId);
          const thumbLeft = event.currentTarget.getBoundingClientRect().left + 8 + layout.x;
          grabRef.current = event.clientX >= thumbLeft && event.clientX <= thumbLeft + layout.thumb
            ? event.clientX - thumbLeft : layout.thumb / 2;
          move(event.clientX, grabRef.current);
        }}
        onPointerMove={(event) => {
          if (grabRef.current !== null && event.currentTarget.hasPointerCapture(event.pointerId)) move(event.clientX, grabRef.current);
        }}
        onPointerUp={() => { grabRef.current = null; }}
        onPointerCancel={() => { grabRef.current = null; }}
        onLostPointerCapture={() => { grabRef.current = null; }}
        onWheel={(event) => {
          const scroll = target();
          if (scroll) scroll.scrollLeft += event.deltaX || (event.shiftKey ? event.deltaY : 0);
        }}
        onKeyDown={(event) => {
          const scroll = target();
          if (!scroll) return;
          const positions: Record<string, number> = {
            ArrowLeft: scroll.scrollLeft - 60, ArrowRight: scroll.scrollLeft + 60,
            Home: 0, End: layout.max, PageUp: scroll.scrollLeft - scroll.clientWidth,
            PageDown: scroll.scrollLeft + scroll.clientWidth,
          };
          if (positions[event.key] !== undefined) {
            event.preventDefault();
            scroll.scrollLeft = positions[event.key];
          }
        }}
      >
        <div className="relative mt-2 h-2 rounded-full bg-muted/80">
          <div className="absolute inset-y-0 rounded-full bg-primary/70 hover:bg-primary" style={{ width: layout.thumb, left: layout.x }} />
        </div>
      </div>, document.body)}
  </>;
}