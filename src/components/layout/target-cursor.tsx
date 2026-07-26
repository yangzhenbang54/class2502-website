"use client";

import { useEffect, useState } from "react";

/**
 * Desktop custom cursor — copper ring following pointer.
 * Only active on >=1024px with pointer:fine and hover:hover.
 * Respects prefers-reduced-motion.
 */
export function TargetCursor() {
  const [pos, setPos] = useState({ x: -100, y: -100 });
  const [visible, setVisible] = useState(false);
  const [hovering, setHovering] = useState(false);
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px) and (pointer: fine) and (hover: hover)");
    const rm = window.matchMedia("(prefers-reduced-motion: reduce)");
    const check = () => setEnabled(mq.matches && !rm.matches);
    check();
    mq.addEventListener("change", check);
    rm.addEventListener("change", check);
    return () => { mq.removeEventListener("change", check); rm.removeEventListener("change", check); };
  }, []);

  useEffect(() => {
    if (!enabled) return;
    const onMove = (e: MouseEvent) => { setPos({ x: e.clientX, y: e.clientY }); setVisible(true); };
    const onLeave = () => setVisible(false);
    const onOver = (e: Event) => {
      const t = e.target as HTMLElement;
      if (!t) return;
      const tag = t.tagName?.toLowerCase();
      const role = t.getAttribute("role");
      const isInteractive =
        tag === "button" || tag === "a" || tag === "summary" ||
        (tag === "input" && (t as HTMLInputElement).type !== "text") ||
        role === "button" || role === "link" ||
        t.closest("button, a, [role=button], [role=link], .cursor-target") !== null;
      setHovering(isInteractive);

      const editable = tag === "input" || tag === "textarea" || tag === "select" || t.getAttribute("contenteditable") === "true";
      if (editable) setHovering(false);
    };
    document.addEventListener("mousemove", onMove);
    document.addEventListener("mouseleave", onLeave);
    document.addEventListener("mouseover", onOver);
    return () => {
      document.removeEventListener("mousemove", onMove);
      document.removeEventListener("mouseleave", onLeave);
      document.removeEventListener("mouseover", onOver);
    };
  }, [enabled]);

  if (!enabled) return null;

  const size = hovering ? 40 : 20;
  const offset = size / 2;
  const opacity = visible ? 1 : 0;

  return (
    <>
      <style>{`
        @media (min-width: 1024px) and (pointer: fine) {
          body { cursor: none; }
          input, textarea, select, [contenteditable] { cursor: auto; }
        }
      `}</style>
      <div
        aria-hidden="true"
        className="pointer-events-none fixed z-[9999] rounded-full transition-[width,height] duration-200"
        style={{
          left: pos.x - offset,
          top: pos.y - offset,
          width: size,
          height: size,
          opacity,
          border: hovering ? "1.5px solid rgba(213,137,74,0.6)" : "1px solid rgba(213,137,74,0.35)",
          boxShadow: hovering ? "0 0 12px rgba(213,137,74,0.18)" : "none",
          background: hovering ? "rgba(213,137,74,0.06)" : "rgba(213,137,74,0.02)",
        }}
      />
    </>
  );
}
