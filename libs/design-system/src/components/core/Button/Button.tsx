import {
  Button as AriaButton,
  type ButtonProps as AriaButtonProps,
} from 'react-aria-components';
import { tv } from 'tailwind-variants';
import { twMerge } from 'tailwind-merge';

const buttonStyles = tv({
  base: 'inline-flex cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-lg font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-surface disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50',
  variants: {
    tone: {
      primary:
        'bg-accent text-accent-contrast hover:bg-accent-hover [&[data-pressed]]:bg-accent-hover shadow-sm',
      secondary: 'bg-surface-muted text-fg hover:bg-surface-hover',
      success:
        'bg-green-600 text-white hover:bg-green-700 [&[data-pressed]]:bg-green-800 shadow-sm',
      warning:
        'bg-orange-600 text-white hover:bg-orange-700 [&[data-pressed]]:bg-orange-800 shadow-sm',
      danger:
        'bg-red-600 text-white hover:bg-red-700 [&[data-pressed]]:bg-red-800 shadow-sm',
      accent:
        'bg-purple-600 text-white hover:bg-purple-700 [&[data-pressed]]:bg-purple-800 shadow-sm',
      cyan: 'bg-cyan-500 text-white hover:bg-cyan-600 [&[data-pressed]]:bg-cyan-700 shadow-sm',
      ghost: 'bg-transparent text-fg-muted hover:bg-surface-muted',
      outline: 'border border-border bg-surface text-fg hover:bg-surface-hover',
    },
    size: {
      sm: 'min-h-10 px-3 py-2 text-xs sm:min-h-0 sm:py-1.5',
      md: 'min-h-11 px-4 py-2.5 text-sm sm:min-h-0 sm:py-2',
      lg: 'min-h-12 px-5 py-3 text-base sm:min-h-0 sm:py-3',
      icon: 'min-h-10 min-w-10 px-0 py-0 text-sm sm:min-h-0',
    },
    fullWidth: {
      true: 'w-full',
      false: '',
    },
  },
  defaultVariants: {
    tone: 'primary',
    size: 'md',
    fullWidth: false,
  },
});

export interface ButtonProps extends AriaButtonProps {
  variant?:
    | 'primary'
    | 'secondary'
    | 'success'
    | 'warning'
    | 'danger'
    | 'accent'
    | 'cyan'
    | 'ghost'
    | 'outline';
  size?: 'sm' | 'md' | 'lg' | 'icon';
  fullWidth?: boolean;
  initialFocus?: boolean;
  className?: string;
  isDisabled?: boolean;
  title?: string;
}

export function Button({
  className,
  variant,
  size,
  fullWidth,
  initialFocus,
  isDisabled,
  ...props
}: ButtonProps) {
  const type = props.type ?? 'button';

  return (
    <AriaButton
      {...props}
      {...(initialFocus ? { autoFocus: true } : {})}
      type={type}
      isDisabled={isDisabled}
      className={twMerge(
        buttonStyles({ tone: variant, size, fullWidth }),
        className
      )}
    />
  );
}
