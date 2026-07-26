"use client";

import dynamic from "next/dynamic";

const TargetCursor = dynamic(
  () => import("./target-cursor").then((m) => ({ default: m.TargetCursor })),
  { ssr: false }
);

export function TargetCursorWrapper() {
  return <TargetCursor />;
}
