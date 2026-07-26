"use client";

import dynamic from "next/dynamic";

const ParticlesBackground = dynamic(
  () => import("./particles-background").then((m) => ({ default: m.ParticlesBackground })),
  { ssr: false }
);

export function ParticlesWrapper() {
  return <ParticlesBackground />;
}
