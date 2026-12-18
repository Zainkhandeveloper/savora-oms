'use client';

import { Input } from '@/components/ui/input';
import { formatPkPhoneInput } from '@/lib/phone';
import { cn } from '@/lib/utils';

export function PhoneField({
  id,
  value,
  onChange,
  disabled,
  className,
  required,
  error,
}: {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  className?: string;
  required?: boolean;
  /** HCI: when set, the field is marked invalid and linked to its error text (`${id}-error`) */
  error?: boolean;
}) {
  const hintId = id ? `${id}-hint` : undefined;
  const describedBy = [hintId, error && id ? `${id}-error` : null].filter(Boolean).join(' ') || undefined;
  return (
    <div>
      <Input
        id={id}
        type="tel"
        inputMode="tel"
        autoComplete="tel"
        required={required}
        disabled={disabled}
        placeholder="+92 300 1234567"
        value={value}
        aria-invalid={error || undefined}
        aria-describedby={describedBy}
        onChange={(e) => onChange(formatPkPhoneInput(e.target.value))}
        className={cn(className)}
      />
      <p id={hintId} className="mt-1 text-sm text-muted-foreground">
        Pakistani mobile number, for example +92 300 1234567
      </p>
    </div>
  );
}
