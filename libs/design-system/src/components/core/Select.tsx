import {
  Select as AriaSelect,
  SelectValue,
  Label,
  Button,
  Popover,
  ListBox,
  ListBoxItem,
} from 'react-aria-components';
import type { Key } from 'react-aria-components';

export interface SelectOption {
  id: string;
  label: string;
}

interface SelectProps {
  label: string;
  options: SelectOption[];
  value: Key | null;
  onChange: (value: Key | null) => void;
  placeholder?: string;
}

export function Select({
  label,
  options,
  value,
  onChange,
  placeholder,
}: SelectProps) {
  return (
    <AriaSelect
      onChange={onChange}
      value={value}
      className="flex flex-col gap-1.5"
    >
      <Label className="block text-sm font-medium text-[var(--ds-text-muted,#4b5563)]">
        {label}
      </Label>
      <Button className="flex items-center justify-between px-3 py-2 border border-[var(--ds-border,#d1d5db)] rounded-lg bg-[var(--ds-surface,#fff)] text-sm text-[var(--ds-text,#111827)] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ds-focus,#0ea5e9)] focus-visible:border-transparent transition-shadow hover:border-[var(--ds-border-strong,#9ca3af)]">
        <SelectValue className="truncate placeholder-shown:text-gray-400 dark:placeholder-shown:text-gray-500" />
        <svg
          className="w-4 h-4 ml-2 text-[var(--ds-text-subtle,#6b7280)] shrink-0"
          fill="none"
          viewBox="0 0 24 24"
          strokeWidth={2}
          stroke="currentColor"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="m19.5 8.25-7.5 7.5-7.5-7.5"
          />
        </svg>
      </Button>
      <Popover className="w-(--trigger-width) bg-[var(--ds-surface,#fff)] text-[var(--ds-text,#111827)] rounded-lg shadow-xl border border-[var(--ds-border,#d1d5db)] mt-1 overflow-hidden">
        <ListBox className="max-h-60 overflow-y-auto p-1 outline-none">
          {placeholder && (
            <ListBoxItem
              id=""
              textValue={placeholder}
              className="px-3 py-2 text-sm text-[var(--ds-text-subtle,#6b7280)] italic rounded cursor-pointer outline-none hover:bg-[var(--ds-surface-hover,#f9fafb)] selected:bg-[var(--ds-accent-soft,#e0f2fe)] selected:text-[var(--ds-accent,#0284c7)] focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--ds-focus,#0ea5e9)]"
            >
              {placeholder}
            </ListBoxItem>
          )}
          {options.map((option) => (
            <ListBoxItem
              key={option.id}
              id={option.id}
              textValue={option.label}
              className="px-3 py-2 text-sm text-[var(--ds-text,#111827)] rounded cursor-pointer outline-none hover:bg-[var(--ds-surface-hover,#f9fafb)] selected:bg-[var(--ds-accent-soft,#e0f2fe)] selected:text-[var(--ds-accent,#0284c7)] focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--ds-focus,#0ea5e9)]"
            >
              {option.label}
            </ListBoxItem>
          ))}
        </ListBox>
      </Popover>
    </AriaSelect>
  );
}
