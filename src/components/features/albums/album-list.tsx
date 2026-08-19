"use client";

import { AlbumCard } from "./album-card";
import { EmptyState } from "@/components/common/empty-state";
import { Camera } from "lucide-react";
import { useReducedMotion } from "motion/react";
import type { AlbumListItem } from "@/lib/queries/albums";

interface AlbumListProps {
  albums: AlbumListItem[];
}

export function AlbumList({ albums }: AlbumListProps) {
  const reduce = useReducedMotion();

  if (albums.length === 0) {
    return <EmptyState icon={Camera} title="暂无相册" description="当前条件下没有找到相册" />;
  }

  return (
    <div
      className="columns-1 gap-4 sm:columns-2 lg:columns-3 xl:columns-4"
    >
      {albums.map((a, i) => (
        <div
          key={a.id}
          className="mb-4 break-inside-avoid"
          style={reduce ? undefined : {
            animation: `album-card-enter 0.4s cubic-bezier(0.22, 1, 0.36, 1) ${Math.min(i * 0.04, 0.28)}s both`,
          }}
        >
          <AlbumCard album={a} />
        </div>
      ))}
      <style>{`
        @keyframes album-card-enter {
          from { opacity: 0; transform: translateY(8px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @media (prefers-reduced-motion: reduce) {
          .break-inside-avoid { animation: none !important; }
        }
      `}</style>
    </div>
  );
}
