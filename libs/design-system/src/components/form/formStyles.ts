export const fieldContainerClassName = 'flex flex-col gap-1.5';

export const fieldLabelClassName =
  'text-sm font-medium text-[var(--ds-text-muted,#4b5563)]';

export const fieldControlClassName =
  'min-h-11 w-full rounded-lg border border-[var(--ds-border,#d1d5db)] bg-[var(--ds-surface,#fff)] px-3 py-2 text-sm text-[var(--ds-text,#111827)] shadow-sm outline-none transition-colors placeholder:text-[var(--ds-text-subtle,#6b7280)] hover:border-[var(--ds-border-strong,#9ca3af)] focus-visible:border-[var(--ds-focus,#0ea5e9)] focus-visible:ring-2 focus-visible:ring-[var(--ds-focus,#0ea5e9)]/30 disabled:cursor-not-allowed disabled:bg-[var(--ds-surface-muted,#f3f4f6)] disabled:text-[var(--ds-text-subtle,#6b7280)] disabled:opacity-70 aria-[invalid=true]:border-red-500 aria-[invalid=true]:focus-visible:ring-red-500/30';

export const fieldDescriptionClassName =
  'text-sm text-[var(--ds-text-subtle,#6b7280)]';

export const fieldErrorClassName = 'text-sm text-red-700 dark:text-red-300';

export const choiceControlClassName =
  'mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border border-[var(--ds-border-strong,#9ca3af)] bg-[var(--ds-surface,#fff)] text-[var(--ds-accent-contrast,#fff)] outline-none transition-colors group-data-[selected]:border-[var(--ds-accent,#0284c7)] group-data-[selected]:bg-[var(--ds-accent,#0284c7)] group-data-[indeterminate]:border-[var(--ds-accent,#0284c7)] group-data-[indeterminate]:bg-[var(--ds-accent,#0284c7)] group-data-[focus-visible]:ring-2 group-data-[focus-visible]:ring-[var(--ds-focus,#0ea5e9)]/40 group-data-[disabled]:cursor-not-allowed group-data-[disabled]:opacity-50 group-data-[invalid]:border-red-500';

export const choiceLabelClassName =
  'text-sm font-medium text-[var(--ds-text,#111827)] group-data-[disabled]:text-[var(--ds-text-subtle,#6b7280)]';

export const choiceDescriptionClassName =
  'mt-0.5 text-sm text-[var(--ds-text-subtle,#6b7280)]';
