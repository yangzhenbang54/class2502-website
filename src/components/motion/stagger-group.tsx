"use client";

import { type ReactNode, Children, isValidElement, cloneElement } from "react";
import { useReducedMotion } from "motion/react";
import { motionStagger } from "@/lib/motion";

interface StaggerGroupProps {
  children: ReactNode;
  className?: string;
  /** 每项延迟递增 (s)，默认 0.04s */
  stagger?: number;
}

/**
 * StaggerGroup — 逐条入场容器
 *
 * ExamCrafts 无 stagger 模式，DaisyUI 卡片全部同时呈现。
 * 班级平台添加轻度 stagger 以营造信息逐条传递的节奏感。
 *
 * 直接子元素如果支持 `_staggerDelay` prop（如 <Reveal>），
 * 会自动注入递增延迟。
 */
export function StaggerGroup({ children, className, stagger = motionStagger.list }: StaggerGroupProps) {
  const reduce = useReducedMotion();

  if (reduce) return <div className={className}>{children}</div>;

  const kids = Children.toArray(children);

  return (
    <div className={className}>
      {kids.map((child, i) => {
        if (!isValidElement(child)) return child;

        const childProps = child.props as { _staggerDelay?: number } & Record<string, unknown>;
        if ("_staggerDelay" in childProps) return child;

        return cloneElement(child as React.ReactElement<Record<string, unknown>>, { _staggerDelay: i * stagger });
      })}
    </div>
  );
}
