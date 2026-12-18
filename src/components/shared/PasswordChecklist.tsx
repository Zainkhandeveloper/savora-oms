import { Check, X } from 'lucide-react';
import { cn } from '@/lib/utils';

/**
 * HCI: Error prevention + recognition over recall.
 * The password rules are visible BEFORE the user submits, and each rule ticks
 * as soon as it is met (immediate feedback). Each rule uses an icon AND words,
 * so it does not depend on colour.
 */
export const passwordRules = [
  { id: 'len', label: 'At least 8 characters', test: (p: string) => p.length >= 8 },
  { id: 'upper', label: 'One capital letter (A–Z)', test: (p: string) => /[A-Z]/.test(p) },
  { id: 'num', label: 'One number (0–9)', test: (p: string) => /[0-9]/.test(p) },
];

export function PasswordChecklist({ id, password }: { id: string; password: string }) {
  return (
    <ul id={id} className="space-y-1 text-sm" aria-label="Password requirements">
      {passwordRules.map((rule) => {
        const ok = rule.test(password);
        return (
          <li key={rule.id} className={cn('flex items-center gap-2', ok ? 'text-emerald-700 dark:text-emerald-300' : 'text-muted-foreground')}>
            {ok ? <Check className="h-4 w-4" aria-hidden="true" /> : <X className="h-4 w-4" aria-hidden="true" />}
            <span>
              {rule.label}
              <span className="sr-only">{ok ? ' (done)' : ' (not yet)'}</span>
            </span>
          </li>
        );
      })}
    </ul>
  );
}
