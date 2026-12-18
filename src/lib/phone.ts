/** Pakistani numbers: +92 followed by 9–11 digits, never starting with 0. */
export const PK_PHONE_ERROR =
  'Enter a valid Pakistani number (+92 3XX XXXXXXX)';

export function normalizePkPhone(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed || trimmed === '+92') return null;

  let digits = trimmed.replace(/[^\d+]/g, '');
  if (digits.startsWith('00')) digits = `+${digits.slice(2)}`;

  if (digits.startsWith('+92')) {
    digits = digits.slice(3);
  } else if (digits.startsWith('92')) {
    digits = digits.slice(2);
  } else if (digits.startsWith('0')) {
    digits = digits.slice(1);
  }

  if (!/^[1-9]\d{8,10}$/.test(digits)) return null;
  return `+92${digits}`;
}

/** Display form, e.g. +92 300 1234567 */
export function formatPkPhone(e164: string): string {
  const national = e164.replace(/^\+92/, '');
  if (national.startsWith('3') && national.length === 10) {
    return `+92 ${national.slice(0, 3)} ${national.slice(3)}`;
  }
  if (national.length <= 3) return `+92 ${national}`;
  return `+92 ${national.slice(0, 3)} ${national.slice(3)}`;
}

/** Live formatting while the user types. */
export function formatPkPhoneInput(raw: string): string {
  let digits = raw.replace(/\D/g, '');
  if (digits.startsWith('92')) digits = digits.slice(2);
  else if (digits.startsWith('0')) digits = digits.slice(1);
  digits = digits.slice(0, 11);
  if (!digits) return '+92 ';
  const head = digits.startsWith('3') ? 3 : Math.min(3, digits.length);
  if (digits.length <= head) return `+92 ${digits}`;
  return `+92 ${digits.slice(0, head)} ${digits.slice(head)}`;
}

export function parsePkPhone(
  value: string,
  required: boolean,
): { ok: true; value?: string } | { ok: false; message: string } {
  const trimmed = value.trim();
  if (!trimmed || trimmed === '+92') {
    if (required) return { ok: false, message: PK_PHONE_ERROR };
    return { ok: true, value: undefined };
  }
  const normalized = normalizePkPhone(trimmed);
  if (!normalized) return { ok: false, message: PK_PHONE_ERROR };
  return { ok: true, value: formatPkPhone(normalized) };
}
