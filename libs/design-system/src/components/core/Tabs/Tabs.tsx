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
  'flex max-w-full gap-1 overflow-x-auto rounded-xl border border-border bg-surface-muted p-1 sm:overflow-visible';

export const TAB_BASE_CLASS =
  'inline-flex min-h-10 min-w-max flex-1 cursor-pointer items-center justify-center whitespace-nowrap rounded-lg px-4 py-2 text-center text-sm font-semibold text-fg-muted outline-none transition-[color,background-color,box-shadow] duration-200 hover:bg-surface-hover hover:text-fg focus-visible:z-10 focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-surface-muted data-[disabled]:cursor-not-allowed data-[disabled]:opacity-50 data-[selected]:bg-surface data-[selected]:text-accent data-[selected]:shadow-sm data-[selected]:ring-1 data-[selected]:ring-border motion-reduce:transition-none';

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
          'data-[inert]:hidden outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-surface',
          className
        )
      )}
    />
  );
}
