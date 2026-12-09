import type { TajweedRule, TajweedSpan } from "../core/types";

export const TAJWEED_LEGEND: ReadonlyArray<{
  rule: TajweedRule;
  label: string;
  colorVar: string;
}> = [
  { rule: "ghunnah", label: "Ghunnah", colorVar: "var(--tajweed-ghunnah)" },
  { rule: "ikhfa", label: "Idgham / Ikhfa", colorVar: "var(--tajweed-ikhfa)" },
  { rule: "iqlab", label: "Iqlab", colorVar: "var(--tajweed-iqlab)" },
  { rule: "qalqalah", label: "Qalqalah", colorVar: "var(--tajweed-qalqalah)" },
  { rule: "mad", label: "Mad Wajib / Jaiz", colorVar: "var(--tajweed-mad)" },
  { rule: "silent", label: "Idgham Bilaghunnah / Senyap", colorVar: "var(--tajweed-silent)" },
];

const RULE_COLOR_MAP: Record<TajweedRule, string> = {
  ghunnah: "var(--tajweed-ghunnah)",
  ikhfa: "var(--tajweed-ikhfa)",
  iqlab: "var(--tajweed-iqlab)",
  qalqalah: "var(--tajweed-qalqalah)",
  mad: "var(--tajweed-mad)",
  silent: "var(--tajweed-silent)",
};

export interface TajweedTextProps {
  text: string;
  spans: TajweedSpan[];
  enabled?: boolean;
}

/**
 * Renders Arabic script with non-overlapping color-coded Tajweed spans.
 */
export function TajweedText({ text, spans, enabled = true }: TajweedTextProps) {
  if (!enabled || spans.length === 0) {
    return <>{text}</>;
  }

  const ordered = [...spans]
    .filter((s) => s.start >= 0 && s.end > s.start && s.end <= text.length)
    .sort((a, b) => a.start - b.start);

  const segments: Array<{ key: string; content: string; rule?: TajweedRule }> = [];
  let cursor = 0;

  for (const span of ordered) {
    if (span.start < cursor) {
      continue;
    }
    if (span.start > cursor) {
      segments.push({
        key: `plain-${cursor}`,
        content: text.slice(cursor, span.start),
      });
    }
    segments.push({
      key: `taj-${span.start}-${span.rule}`,
      content: text.slice(span.start, span.end),
      rule: span.rule,
    });
    cursor = span.end;
  }

  if (cursor < text.length) {
    segments.push({
      key: `tail-${cursor}`,
      content: text.slice(cursor),
    });
  }

  return (
    <>
      {segments.map((seg) =>
        seg.rule ? (
          <span key={seg.key} style={{ color: RULE_COLOR_MAP[seg.rule] }}>
            {seg.content}
          </span>
        ) : (
          <span key={seg.key}>{seg.content}</span>
        )
      )}
    </>
  );
}
