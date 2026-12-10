import type {ComponentProps} from "react";
import {Slot} from "radix-ui";
import {cva, type VariantProps} from "class-variance-authority";
import {cn} from "../../lib/utils";

const buttonVariants = cva(
  "ui-button inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-3.5 font-semibold no-underline transition-colors disabled:pointer-events-none",
  {variants: {variant: {
    default: "bg-primary text-primary-foreground hover:bg-primary-hover",
    outline: "border border-input bg-card text-foreground hover:bg-muted",
    secondary: "bg-table-heading text-accent-foreground hover:bg-accent",
    destructive: "bg-destructive text-white hover:bg-destructive-hover",
    danger: "bg-danger-surface text-destructive hover:bg-danger-hover",
  }}, defaultVariants: {variant: "default"}},
);

export function Button({className, variant, asChild, ...props}: ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {asChild?: boolean}) {
  const Component = asChild ? Slot.Root : "button";
  return <Component className={cn(buttonVariants({variant}), className)} {...props}/>;
}
