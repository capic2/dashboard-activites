import {
  composeRenderProps,
  Tab as AriaTab,
  TabList as AriaTabList,
  TabPanel as AriaTabPanel,
  Tabs as AriaTabs,
} from 'react-aria-components';
import type {
  TabListProps,
  TabPanelProps,
  TabProps,
  TabsProps,
} from 'react-aria-components';
import { twMerge } from 'tailwind-merge';

export const TAB_LIST_BASE_CLASS =
  'flex max-w-full gap-1 overflow-x-auto rounded-xl border border-[var(--ds-border,#d1d5db)] bg-[var(--ds-surface-muted,#f3f4f6)] p-1 sm:overflow-visible';

export const TAB_BASE_CLASS =
  'inline-flex min-h-10 min-w-max flex-1 cursor-pointer items-center justify-center whitespace-nowrap rounded-lg px-4 py-2 text-center text-sm font-semibold text-[var(--ds-text-muted,#4b5563)] outline-none transition-[color,background-color,box-shadow] duration-200 hover:bg-[var(--ds-surface-hover,#f9fafb)] hover:text-[var(--ds-text,#111827)] focus-visible:z-10 focus-visible:ring-2 focus-visible:ring-[var(--ds-focus,#0ea5e9)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--ds-surface-muted,#f3f4f6)] data-[disabled]:cursor-not-allowed data-[disabled]:opacity-50 data-[selected]:bg-[var(--ds-surface,#fff)] data-[selected]:text-[var(--ds-accent,#0284c7)] data-[selected]:shadow-sm data-[selected]:ring-1 data-[selected]:ring-[var(--ds-border,#d1d5db)] motion-reduce:transition-none';

export function Tabs({ className, ...props }: TabsProps) {
  return (
    <AriaTabs
      {...props}
      className={composeRenderProps(className, (className) =>
        twMerge('space-y-4', className)
      )}
    />
  );
}

export function TabList<T extends object>({
  className,
  ...props
}: TabListProps<T>) {
  return (
    <AriaTabList
      {...props}
      className={composeRenderProps(className, (className) =>
        twMerge(TAB_LIST_BASE_CLASS, className)
      )}
    />
  );
}

export function Tab({ className, ...props }: TabProps) {
  return (
    <AriaTab
      {...props}
      className={composeRenderProps(className, (className) =>
        twMerge(TAB_BASE_CLASS, className)
      )}
    />
  );
}

export function TabPanel({ className, ...props }: TabPanelProps) {
  return (
    <AriaTabPanel
      {...props}
      className={composeRenderProps(className, (className) =>
        twMerge(
          'data-[inert]:hidden outline-none focus-visible:ring-2 focus-visible:ring-[var(--ds-focus,#0ea5e9)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--ds-surface,#fff)]',
          className
        )
      )}
    />
  );
}
