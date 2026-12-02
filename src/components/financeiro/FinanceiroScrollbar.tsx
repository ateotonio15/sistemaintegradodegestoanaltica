import { useEffect, useRef, type RefObject } from "react";
import { createPortal } from "react-dom";

const HEIGHT = 24;
const PAD = 8;

/** Geometry is measured only on resize/vertical scroll; horizontal motion stays outside React. */
export function FinanceiroScrollbar({ alvo }: { alvo: RefObject<HTMLDivElement> }) {
  const barRef = useRef<HTMLDivElement>(null);
  const thumbRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const target = alvo.current?.querySelector<HTMLElement>("[data-rolagem-horizontal]");
    const bar = barRef.current;
    const thumb = thumbRef.current;
    if (!target || !bar || !thumb) return;
    const originalClip = target.style.clipPath;
    let frame = 0;
    let geometryDirty = true;
    let pending: number | null = null;
    let grab: number | null = null;
    let left = 0;
    let max = 0;
    let thumbWidth = 0;
    let travel = 0;
    let lastValue = -1;

    const paint = () => {
      const value = target.scrollLeft;
      if (value === lastValue) return;
      lastValue = value;
      thumb.style.transform = `translate3d(${max > 0 ? value / max * travel : 0}px,0,0)`;
      bar.setAttribute("aria-valuenow", String(Math.round(value)));
    };
    const measure = () => {
      const rect = target.getBoundingClientRect();
      left = Math.max(0, rect.left);
      const width = Math.max(0, Math.min(window.innerWidth, rect.right) - left);
      const clientWidth = target.clientWidth;
      const scrollWidth = target.scrollWidth;
      max = Math.max(0, scrollWidth - clientWidth);
      const top = window.innerHeight - HEIGHT;
      const visible = max > 1 && width > 0 && rect.top < top && rect.bottom > 0;
      const trackWidth = Math.max(0, width - PAD * 2);
      thumbWidth = Math.min(trackWidth, Math.max(36, trackWidth * clientWidth / Math.max(1, scrollWidth)));
      travel = Math.max(0, trackWidth - thumbWidth);
      // Change clipping only when geometry actually changes, never during horizontal drag.
      const clip = visible && rect.bottom > top ? `inset(0 0 ${rect.bottom - top}px 0)` : originalClip;
      if (target.style.clipPath !== clip) target.style.clipPath = clip;
      bar.hidden = !visible;
      bar.style.left = `${left}px`;
      bar.style.top = `${top}px`;
      bar.style.width = `${width}px`;
      thumb.style.width = `${thumbWidth}px`;
      bar.setAttribute("aria-valuemax", String(Math.round(max)));
      lastValue = -1;
    };
    const flush = () => {
      frame = 0;
      if (geometryDirty) { geometryDirty = false; measure(); }
      if (pending !== null) {
        target.scrollLeft = pending;
        pending = null;
      }
      paint();
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(flush);
    };
    const geometry = () => { geometryDirty = true; schedule(); };
    const onScroll = (event: Event) => {
      // Captured horizontal events must not remeasure the entire long table.
      if (event.target === target) schedule();
      else geometry();
    };
    const move = (x: number) => {
      if (grab === null) return;
      pending = Math.min(1, Math.max(0, (x - left - PAD - grab) / Math.max(1, travel))) * max;
      schedule();
    };
    const down = (event: PointerEvent) => {
      event.preventDefault();
      bar.focus({ preventScroll: true });
      bar.setPointerCapture(event.pointerId);
      const thumbLeft = left + PAD + (max > 0 ? target.scrollLeft / max * travel : 0);
      grab = event.clientX >= thumbLeft && event.clientX <= thumbLeft + thumbWidth
        ? event.clientX - thumbLeft : thumbWidth / 2;
      move(event.clientX);
    };
    const pointerMove = (event: PointerEvent) => {
      if (bar.hasPointerCapture(event.pointerId)) move(event.clientX);
    };
    const release = () => {
      // Preserve the final pointer position, even when release precedes the next frame.
      if (pending !== null) { target.scrollLeft = pending; pending = null; paint(); }
      grab = null;
    };
    const wheel = (event: WheelEvent) => {
      const delta = event.deltaX || (event.shiftKey ? event.deltaY : 0);
      if (!delta) return;
      event.preventDefault();
      const pixels = delta * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? target.clientWidth : 1);
      pending = Math.min(max, Math.max(0, (pending ?? target.scrollLeft) + pixels));
      schedule();
    };
    const keyDown = (event: KeyboardEvent) => {
      const positions: Record<string, number> = {
        ArrowLeft: target.scrollLeft - 60, ArrowRight: target.scrollLeft + 60,
        Home: 0, End: max, PageUp: target.scrollLeft - target.clientWidth,
        PageDown: target.scrollLeft + target.clientWidth,
      };
      if (positions[event.key] === undefined) return;
      event.preventDefault();
      pending = null;
      target.scrollLeft = positions[event.key];
      paint();
    };

    flush();
    const observer = new ResizeObserver(geometry);
    observer.observe(target);
    if (target.firstElementChild) observer.observe(target.firstElementChild);
    window.addEventListener("scroll", onScroll, true);
    window.addEventListener("resize", geometry);
    bar.addEventListener("pointerdown", down);
    bar.addEventListener("pointermove", pointerMove);
    bar.addEventListener("pointerup", release);
    bar.addEventListener("pointercancel", release);
    bar.addEventListener("lostpointercapture", release);
    bar.addEventListener("wheel", wheel, { passive: false });
    bar.addEventListener("keydown", keyDown);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      target.style.clipPath = originalClip;
      window.removeEventListener("scroll", onScroll, true);
      window.removeEventListener("resize", geometry);
      bar.removeEventListener("pointerdown", down);
      bar.removeEventListener("pointermove", pointerMove);
      bar.removeEventListener("pointerup", release);
      bar.removeEventListener("pointercancel", release);
      bar.removeEventListener("lostpointercapture", release);
      bar.removeEventListener("wheel", wheel);
      bar.removeEventListener("keydown", keyDown);
    };
  }, [alvo]);

  return <>
    <div className="h-6" aria-hidden="true" />
    {createPortal(
      <div ref={barRef} hidden role="scrollbar" aria-label="Rolagem horizontal da tabela Financeiro"
        aria-orientation="horizontal" aria-valuemin={0} aria-valuemax={0} aria-valuenow={0} tabIndex={0}
        className="fixed z-30 h-6 px-2 border-t border-border/60 bg-card cursor-pointer touch-none select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
        <div className="relative mt-2 h-2 rounded-full bg-muted/80">
          <div ref={thumbRef} className="absolute inset-y-0 left-0 rounded-full bg-primary/70 hover:bg-primary will-change-transform" />
        </div>
      </div>, document.body)}
  </>;
}
