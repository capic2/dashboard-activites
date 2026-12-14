export const fieldContainerClassName = 'flex flex-col gap-1.5';

export const fieldLabelClassName = 'text-sm font-medium text-fg-muted';

export const fieldControlClassName =
  'min-h-11 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-fg shadow-sm outline-none transition-colors placeholder:text-fg-subtle hover:border-border-strong focus-visible:border-focus focus-visible:ring-2 focus-visible:ring-focus/30 disabled:cursor-not-allowed disabled:bg-surface-muted disabled:text-fg-subtle disabled:opacity-70 aria-[invalid=true]:border-red-500 aria-[invalid=true]:focus-visible:ring-red-500/30';

export const fieldDescriptionClassName = 'text-sm text-fg-subtle';

export const fieldErrorClassName = 'text-sm text-red-700 dark:text-red-300';

export const choiceControlClassName =
  'mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border border-border-strong bg-surface text-accent-contrast outline-none transition-colors group-data-[selected]:border-accent group-data-[selected]:bg-accent group-data-[indeterminate]:border-accent group-data-[indeterminate]:bg-accent group-data-[focus-visible]:ring-2 group-data-[focus-visible]:ring-focus/40 group-data-[disabled]:cursor-not-allowed group-data-[disabled]:opacity-50 group-data-[invalid]:border-red-500';

export const choiceLabelClassName =
  'text-sm font-medium text-fg group-data-[disabled]:text-fg-subtle';

export const choiceDescriptionClassName = 'mt-0.5 text-sm text-fg-subtle';
