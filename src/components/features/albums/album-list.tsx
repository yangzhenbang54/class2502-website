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
      className="columns-2 gap-4 md:columns-3 lg:columns-4"
      style={reduce ? undefined : { columnFill: "balance" }}
    >
      {albums.map((a, i) => (
        <div
          key={a.id}
          className="mb-4 break-inside-avoid"
          style={reduce ? undefined : {
            animation: `fadeIn 0.35s ${i * 0.025}s both`,
          }}
        >
          <AlbumCard album={a} />
        </div>
      ))}
      <style>{`
        @keyframes fadeIn {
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
