import * as React from 'react';
import { Button as AstryxButton } from '@astryxdesign/core/Button';
import { cn } from '@/lib/utils';

// RxVoice button, rendered with the Astryx design system Button.
// The props stay the same as before so every screen keeps working.

type Variant = 'primary' | 'outline' | 'ghost' | 'subtle' | 'danger';
type Size = 'sm' | 'md' | 'lg' | 'icon';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant | null;
  size?: Size | null;
  asChild?: boolean;
}

const VARIANT_MAP = {
  primary: 'primary',
  outline: 'secondary',
  subtle: 'secondary',
  ghost: 'ghost',
  danger: 'destructive',
} as const;

const EXTRA: Record<Variant, string> = {
  primary: 'shadow-card',
  outline: 'border border-line',
  subtle: '',
  ghost: '',
  danger: '',
};

/** Collects the visible text of the children to use as the accessible label. */
function textOf(node: React.ReactNode): string {
  if (node === null || node === undefined || typeof node === 'boolean') return '';
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(textOf).join(' ');
  if (React.isValidElement(node)) return textOf((node.props as { children?: React.ReactNode }).children);
  return '';
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild: _asChild, disabled, children, onClick, type, ...rest }, ref) => {
    const v: Variant = variant ?? 'outline';
    const s: Size = size ?? 'md';
    const label = (rest['aria-label'] as string | undefined) || textOf(children).replace(/\s+/g, ' ').trim() || 'Button';
    const iconOnly = s === 'icon';
    // Astryx styles outrank Tailwind utilities, so layout classes from callers
    // (hidden, w-full, shine) go on a wrapper and the button fills it.
    return (
      <span className={cn('inline-flex rounded-lg', className)}>
        <AstryxButton
          ref={ref}
          type={type ?? 'button'}
          label={label}
          variant={VARIANT_MAP[v]}
          size={iconOnly ? 'md' : s}
          isDisabled={disabled}
          isIconOnly={iconOnly}
          icon={iconOnly ? children : undefined}
          onClick={onClick}
          width="100%"
          className={cn('select-none whitespace-nowrap font-medium', EXTRA[v])}
          {...(rest as object)}
        >
          {iconOnly ? undefined : (
            <span className="inline-flex items-center justify-center gap-2 [&_svg]:size-4 [&_svg]:shrink-0">{children}</span>
          )}
        </AstryxButton>
      </span>
    );
  },
);
Button.displayName = 'Button';
