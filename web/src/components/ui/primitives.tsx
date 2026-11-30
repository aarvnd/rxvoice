import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { Card as AstryxCard } from '@astryxdesign/core/Card';
import { Badge as AstryxBadge } from '@astryxdesign/core/Badge';
import { Skeleton as AstryxSkeleton } from '@astryxdesign/core/Skeleton';
import { cn } from '@/lib/utils';

/* Card */
export const Card = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, style, ...props }, ref) => {
    // Astryx styles outrank Tailwind padding utilities, so a p-N class is applied as an inline padding instead.
    const pad = /(?:^|\s)p-(\d+)(?:\s|$)/.exec(className || '');
    return (
      <AstryxCard
        ref={ref}
        padding={0}
        className={cn('rounded-xl border border-line bg-surface shadow-card', className)}
        style={pad ? { padding: `${Number(pad[1]) * 0.25}rem`, ...style } : style}
        {...(props as object)}
      />
    );
  },
);
Card.displayName = 'Card';

export function CardHeader({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('flex items-center justify-between gap-3 border-b border-line px-5 py-4', className)} {...props} />;
}
export function CardTitle({ className, ...props }: React.HTMLAttributes<HTMLHeadingElement>) {
  return <h2 className={cn('text-[15px] font-semibold tracking-tight text-ink', className)} {...props} />;
}
export function CardContent({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('p-5', className)} {...props} />;
}

/* Input + Textarea */
export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, ...props }, ref) => (
    <input
      ref={ref}
      className={cn(
        'h-10 w-full rounded-lg border border-line bg-surface px-3 text-sm text-ink outline-none transition-colors placeholder:text-soft/60 focus:border-accent',
        className,
      )}
      {...props}
    />
  ),
);
Input.displayName = 'Input';

export const Textarea = React.forwardRef<HTMLTextAreaElement, React.TextareaHTMLAttributes<HTMLTextAreaElement>>(
  ({ className, ...props }, ref) => (
    <textarea
      ref={ref}
      className={cn(
        'w-full resize-none rounded-lg border border-line bg-surface px-3 py-2.5 text-sm leading-relaxed text-ink outline-none transition-colors placeholder:text-soft/60 focus:border-accent',
        className,
      )}
      {...props}
    />
  ),
);
Textarea.displayName = 'Textarea';

/* Badge */
const badgeVariants = cva(
  'inline-flex items-center gap-1 whitespace-nowrap rounded-md px-2 py-0.5 text-[11px] font-medium [&_svg]:size-3',
  {
    variants: {
      variant: {
        neutral: 'bg-muted text-soft',
        accent: 'bg-accent-soft text-accent',
        warn: 'bg-warn-soft text-warn',
        danger: 'bg-danger-soft text-danger',
        outline: 'border border-line text-soft',
      },
    },
    defaultVariants: { variant: 'neutral' },
  },
);
const BADGE_MAP = { neutral: 'neutral', accent: 'success', warn: 'warning', danger: 'error', outline: 'neutral' } as const;
export function Badge({
  className,
  variant,
  children,
  ...props
}: React.HTMLAttributes<HTMLSpanElement> & VariantProps<typeof badgeVariants>) {
  const v = variant ?? 'neutral';
  return (
    <AstryxBadge
      variant={BADGE_MAP[v]}
      label={<span className="inline-flex items-center gap-1 [&_svg]:size-3">{children}</span>}
      className={cn('whitespace-nowrap', v === 'outline' && 'border border-line bg-transparent', className)}
      {...(props as object)}
    />
  );
}

/* Skeleton */
export function Skeleton({ className }: { className?: string }) {
  return <AstryxSkeleton className={cn('h-4', className)} aria-hidden />;
}

/* Table */
export function Table({ className, ...props }: React.TableHTMLAttributes<HTMLTableElement>) {
  return (
    <div className="scroll-thin w-full overflow-x-auto">
      <table className={cn('w-full border-collapse text-sm', className)} {...props} />
    </div>
  );
}
export function Th({ className, ...props }: React.ThHTMLAttributes<HTMLTableCellElement>) {
  return <th className={cn('label whitespace-nowrap border-b border-line px-3 py-2.5 text-left', className)} {...props} />;
}
export function Td({ className, ...props }: React.TdHTMLAttributes<HTMLTableCellElement>) {
  return <td className={cn('border-b border-line/70 px-3 py-3 align-middle', className)} {...props} />;
}

/* Kbd */
export function Kbd({ children }: { children: React.ReactNode }) {
  return (
    <kbd className="rounded border border-line bg-muted px-1.5 py-0.5 font-mono text-[10px] font-medium text-soft">
      {children}
    </kbd>
  );
}

/* Empty state */
export function EmptyState({
  icon,
  title,
  body,
  action,
}: {
  icon: React.ReactNode;
  title: string;
  body: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
      <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl border border-line bg-muted text-soft [&_svg]:size-5">
        {icon}
      </div>
      <p className="text-sm font-semibold text-ink">{title}</p>
      <p className="mt-1 max-w-xs text-[13px] leading-relaxed text-soft">{body}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
