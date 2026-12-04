import type {ComponentProps} from "react";
import {Slot} from "radix-ui";
import {cva, type VariantProps} from "class-variance-authority";
import {cn} from "../../lib/utils";

const buttonVariants = cva(
  "inline-flex min-h-[38px] items-center justify-center gap-2 rounded-md px-3 font-medium no-underline transition-colors focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50",
  {variants: {variant: {
    default: "bg-primary text-primary-foreground hover:bg-blue-800",
    outline: "border border-input bg-card text-foreground hover:bg-muted",
    secondary: "bg-muted text-foreground hover:bg-slate-200",
    destructive: "bg-destructive text-white hover:bg-red-800",
  }}, defaultVariants: {variant: "default"}},
);

export function Button({className, variant, asChild, ...props}: ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {asChild?: boolean}) {
  const Component = asChild ? Slot.Root : "button";
  return <Component className={cn(buttonVariants({variant}), className)} {...props}/>;
}
