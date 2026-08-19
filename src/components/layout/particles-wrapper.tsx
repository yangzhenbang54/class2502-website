"use client";

import dynamic from "next/dynamic";
import type { ParticlesProps } from "./particles-background";

const ParticlesBackground = dynamic(
  () => import("./particles-background").then((m) => ({ default: m.ParticlesBackground })),
  { ssr: false }
);

export function ParticlesWrapper({ className, ...particleProps }: ParticlesProps) {
  return <ParticlesBackground className={className} {...particleProps} />;
}
