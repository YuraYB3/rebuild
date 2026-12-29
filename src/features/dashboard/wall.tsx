"use client";
import { useMemo } from "react";
import { DOMAIN_META, DOMAINS } from "@/lib/domains";
import type { Session } from "@/lib/db/types";
import { formatDay } from "@/lib/dates";
import { DomainTag } from "@/components/domain";
import { tr } from "@/lib/i18n";

const PER_ROW = 8;
const MAX_ROWS = 9;
const W = 36;
const H = 13;
const GAP = 3;
const MINUTES = 10;

/**
 * Learning time as masonry: one brick for every ten minutes, laid in the order it was learned.
 * It only grows. Days without learning leave no gap, on purpose.
 */
export function Wall({ sessions }: { sessions: Session[] }) {
  const bricks = useMemo(
    () => [...sessions].sort((a, b) => a.startedAt.localeCompare(b.startedAt)).flatMap((s) => Array.from({ length: Math.max(1, Math.round(s.minutes / MINUTES)) }, () => s)),
    [sessions],
  );
  const ROWS = Math.min(MAX_ROWS, Math.ceil(bricks.length / PER_ROW) + 3);
  // Whole courses scroll out at the bottom once the wall is taller than the picture.
  const hiddenRows = Math.max(0, Math.ceil(bricks.length / PER_ROW) - ROWS);
  const visible = bricks.slice(hiddenRows * PER_ROW);
  const width = PER_ROW * (W + GAP) + W / 2;
  const height = ROWS * (H + GAP);
  const place = (i: number) => {
    const row = Math.floor(i / PER_ROW);
    return { x: (i % PER_ROW) * (W + GAP) + ((row + hiddenRows) % 2 ? W / 2 : 0), y: height - (row + 1) * (H + GAP) + GAP };
  };

  return (
    <figure>
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full" role="img" aria-label={tr("A wall of {0} bricks. Each brick is {1} minutes of learning.", bricks.length, MINUTES)}>
        {Array.from({ length: PER_ROW * ROWS }, (_, i) => {
          const s = visible[i];
          const { x, y } = place(i);
          if (!s) return i < visible.length + PER_ROW * 2 ? <rect key={i} x={x + 0.5} y={y + 0.5} width={W - 1} height={H - 1} rx={2} fill="none" stroke="var(--input)" strokeDasharray={i === visible.length ? undefined : "3 3"} /> : null;
          return (
            <rect key={i} x={x} y={y} width={W} height={H} rx={2} fill={DOMAIN_META[s.domain].color}>
              <title>{`${s.title} · ${formatDay(s.day)}`}</title>
            </rect>
          );
        })}
      </svg>
      <figcaption className="mt-3 flex flex-wrap gap-x-4 gap-y-1">
        {DOMAINS.map((d) => <DomainTag key={d} domain={d} className="text-xs" />)}
      </figcaption>
    </figure>
  );
}
