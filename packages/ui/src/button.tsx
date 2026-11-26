import type { ComponentProps } from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from './utils.js';
// The shadcn/ui Button pattern with EduMitra's shared theme.
const buttonVariants = cva(
  'button inline-flex items-center justify-center focus-visible:outline-2 focus-visible:outline-offset-2 disabled:pointer-events-none',
  {
    variants: { variant: { default: '', outline: 'border border-current bg-transparent' } },
    defaultVariants: { variant: 'default' },
  },
);
export function Button({
  asChild = false,
  variant = 'default',
  className,
  ...props
}: ComponentProps<'button'> & VariantProps<typeof buttonVariants> & { asChild?: boolean }) {
  const Component = asChild ? Slot : 'button';
  return (
    <Component
      data-slot="button"
      data-variant={variant}
      className={cn(buttonVariants({ variant }), className)}
      {...props}
    />
  );
}
