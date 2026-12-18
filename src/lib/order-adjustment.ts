import type { OrderItemAdjustment } from '@/types';

const MARKER = /^\[\[(returned|comped|none):(\d+)(?::([^\]]*))?\]\]\s?/;

export function readAdjustmentMarker(notes: string | null | undefined): {
  notes?: string;
  adjustment?: OrderItemAdjustment;
  originalSubtotal?: number;
  adjustmentNote?: string;
} {
  if (!notes) return {};
  const match = notes.match(MARKER);
  if (!match) return { notes };
  const rest = notes.slice(match[0].length).trim();
  return {
    notes: rest || undefined,
    adjustment: match[1] as OrderItemAdjustment,
    originalSubtotal: Number(match[2]),
    adjustmentNote: match[3] || undefined,
  };
}

export function writeAdjustmentMarker(
  adjustment: OrderItemAdjustment,
  originalSubtotal: number,
  adjustmentNote: string | undefined,
  userNotes: string | undefined,
): string | null {
  const clean = userNotes?.replace(MARKER, '').trim();
  if (adjustment === 'none') return clean || null;
  const safeNote = (adjustmentNote ?? '').replace(/[\[\]]/g, '').trim().slice(0, 200);
  const prefix = `[[${adjustment}:${originalSubtotal}${safeNote ? `:${safeNote}` : ''}]]`;
  return clean ? `${prefix} ${clean}` : prefix;
}
