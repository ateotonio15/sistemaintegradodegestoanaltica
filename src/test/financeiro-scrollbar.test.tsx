import { act, fireEvent, render, screen } from "@testing-library/react";
import { createRef } from "react";
import { afterEach, expect, it, vi } from "vitest";
import { FinanceiroScrollbar } from "@/components/financeiro/FinanceiroScrollbar";

afterEach(() => vi.unstubAllGlobals());

it("moves the actual scroll container and reads back table scrolling", () => {
  vi.stubGlobal("ResizeObserver", class { observe() {} disconnect() {} });
  let queued: FrameRequestCallback | null = null;
  const flush = () => act(() => { const callback = queued; queued = null; callback?.(0); });
  vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => { queued = callback; return 1; });
  vi.stubGlobal("cancelAnimationFrame", () => {});
  const ref = createRef<HTMLDivElement>();
  const { unmount } = render(<><div ref={ref}><div data-rolagem-horizontal><table /></div></div><FinanceiroScrollbar alvo={ref} /></>);
  const target = ref.current?.querySelector<HTMLElement>("[data-rolagem-horizontal]");
  if (!target) throw new Error("Missing scroll container");
  Object.defineProperties(target, { clientWidth: { value: 500, configurable: true }, scrollWidth: { value: 2000, configurable: true } });
  target.getBoundingClientRect = () => ({ left: 100, right: 600, top: 100, bottom: 5000, width: 500, height: 4900, x: 100, y: 100, toJSON() {} });
  fireEvent(window, new Event("resize"));
  flush();
  const bar = screen.getByRole("scrollbar");
  fireEvent.keyDown(bar, { key: "End" });
  expect(target.scrollLeft).toBe(1500);
  act(() => { target.scrollLeft = 750; target.dispatchEvent(new Event("scroll")); });
  flush();
  expect(bar.getAttribute("aria-valuenow")).toBe("750");
  fireEvent.keyDown(bar, { key: "Home" });
  expect(target.scrollLeft).toBe(0);
  Object.defineProperty(target, "scrollWidth", { value: 500 });
  fireEvent(window, new Event("resize"));
  flush();
  expect(screen.queryByRole("scrollbar")).toBeNull();
  unmount();
  expect(target.style.clipPath).toBe("");
});

it("coalesces horizontal events without remeasuring the long table", () => {
  vi.stubGlobal("ResizeObserver", class { observe() {} disconnect() {} });
  let queued: FrameRequestCallback | null = null;
  const raf = vi.fn((callback: FrameRequestCallback) => { queued = callback; return 1; });
  vi.stubGlobal("requestAnimationFrame", raf);
  vi.stubGlobal("cancelAnimationFrame", () => {});
  const ref = createRef<HTMLDivElement>();
  const { unmount } = render(<><div ref={ref}><div data-rolagem-horizontal><table /></div></div><FinanceiroScrollbar alvo={ref} /></>);
  const target = ref.current?.querySelector<HTMLElement>("[data-rolagem-horizontal]");
  if (!target) throw new Error("Missing scroll container");
  Object.defineProperties(target, { clientWidth: { value: 500 }, scrollWidth: { value: 2000 } });
  const measure = vi.fn(() => ({ left: 100, right: 600, top: 100, bottom: 5000, width: 500, height: 4900, x: 100, y: 100, toJSON() {} }));
  target.getBoundingClientRect = measure;
  const flush = () => act(() => { const callback = queued; queued = null; callback?.(0); });
  fireEvent(window, new Event("resize"));
  flush();
  measure.mockClear(); raf.mockClear();
  for (let index = 1; index <= 100; index++) {
    target.scrollLeft = index * 10;
    target.dispatchEvent(new Event("scroll", { bubbles: false }));
  }
  expect(raf).toHaveBeenCalledTimes(1);
  flush();
  expect(measure).not.toHaveBeenCalled();
  expect(screen.getByRole("scrollbar").getAttribute("aria-valuenow")).toBe("1000");
  const bar = screen.getByRole("scrollbar");
  fireEvent.wheel(bar, { deltaX: 100 });
  fireEvent.wheel(bar, { deltaX: 200 });
  flush();
  expect(target.scrollLeft).toBe(1300);
  unmount();
});