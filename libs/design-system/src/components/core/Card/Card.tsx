import type { HTMLAttributes, ReactNode } from 'react';
import { tv, type VariantProps } from 'tailwind-variants';
import { twMerge } from 'tailwind-merge';

const cardStyles = tv({
  base: 'relative overflow-hidden rounded-lg border bg-[var(--ds-surface,#fff)] text-[var(--ds-text,#111827)] shadow-[var(--ds-shadow,0_1px_3px_rgb(15_23_42_/_12%))] transition-all duration-200',
  variants: {
    tone: {
      neutral: 'border-[var(--ds-border,#d1d5db)]',
      selected:
        'border-[var(--ds-accent,#0284c7)] bg-[var(--ds-accent-soft,#e0f2fe)] ring-2 ring-[var(--ds-focus,#0ea5e9)]/40',
    },
    interactive: {
      true: 'cursor-pointer hover:border-[var(--ds-accent,#0284c7)] hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ds-focus,#0ea5e9)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--ds-surface,#fff)]',
      false: '',
    },
    padding: {
      none: '',
      sm: 'p-3',
      md: 'p-4',
    },
    borderWidth: {
      default: 'border',
      strong: 'border-2',
    },
  },
  defaultVariants: {
    tone: 'neutral',
    interactive: false,
    padding: 'md',
    borderWidth: 'default',
  },
});

type CardVariants = VariantProps<typeof cardStyles>;

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
  selected?: boolean;
  interactive?: boolean;
  padding?: CardVariants['padding'];
  borderWidth?: CardVariants['borderWidth'];
}

export function Card({
  children,
  className,
  selected = false,
  interactive = false,
  padding,
  borderWidth,
  ...props
}: CardProps) {
  return (
    <div
      {...props}
      className={twMerge(
        cardStyles({
          tone: selected ? 'selected' : 'neutral',
          interactive,
          padding,
          borderWidth,
        }),
        className
      )}
    >
      {children}
    </div>
  );
}
