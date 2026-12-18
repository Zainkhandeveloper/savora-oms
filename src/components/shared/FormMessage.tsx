import { AlertCircle, CheckCircle2, Info } from 'lucide-react';
import { cn } from '@/lib/utils';

/**
 * HCI: field-level error shown with an ICON + TEXT (never colour alone),
 * linked to its input through `id` so screen readers read it with the field.
 * Usage: <Input aria-invalid={!!err} aria-describedby={err ? 'email-error' : undefined} />
 *        <FieldError id="email-error" message={err?.message} />
 */
export function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} className="flex items-start gap-1.5 text-sm font-medium text-destructive">
      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      <span>{message}</span>
    </p>
  );
}

/** Helper text under a field (e.g. format hints). */
export function FieldHint({ id, children }: { id: string; children: React.ReactNode }) {
  return (
    <p id={id} className="text-sm text-muted-foreground">
      {children}
    </p>
  );
}

/**
 * HCI: form-level message box that STAYS on screen (unlike a toast) until the
 * user acts again. Icon + heading + text, announced to screen readers.
 */
export function FormAlert({
  variant = 'error',
  title,
  children,
  className,
}: {
  variant?: 'error' | 'success' | 'info';
  title?: string;
  children?: React.ReactNode;
  className?: string;
}) {
  const Icon = variant === 'error' ? AlertCircle : variant === 'success' ? CheckCircle2 : Info;
  return (
    <div
      role={variant === 'error' ? 'alert' : 'status'}
      className={cn(
        'flex gap-3 rounded-lg border p-3 text-sm',
        variant === 'error' && 'border-destructive/40 bg-destructive/5 text-destructive',
        variant === 'success' && 'border-emerald-600/40 bg-emerald-50 text-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-200',
        variant === 'info' && 'border-border bg-muted/50 text-foreground',
        className,
      )}
    >
      <Icon className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
      <div className="space-y-0.5">
        {title && <p className="font-semibold">{title}</p>}
        {children && <div>{children}</div>}
      </div>
    </div>
  );
}
