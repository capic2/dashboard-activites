import type { HTMLAttributes, ReactNode } from 'react';
import { tv, type VariantProps } from 'tailwind-variants';
import { twMerge } from 'tailwind-merge';

const cardStyles = tv({
  base: 'relative overflow-hidden rounded-lg border bg-surface text-fg shadow-surface transition-all duration-200',
  variants: {
    tone: {
      neutral: 'border-border',
      selected: 'border-accent bg-accent-soft ring-2 ring-focus/40',
    },
    interactive: {
      true: 'cursor-pointer hover:border-accent hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-surface',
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
