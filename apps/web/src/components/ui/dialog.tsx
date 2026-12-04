import type {LucideIcon} from "lucide-react";
import type {ReactNode} from "react";
import {AlertDialog, Dialog} from "radix-ui";
import {IconLabel} from "./icon-label";

const overlay = "fixed inset-0 z-40 bg-slate-950/55";
const content = "operation-dialog fixed left-1/2 top-1/2 z-50 flex max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] -translate-x-1/2 -translate-y-1/2 flex-col rounded-xl border border-border bg-card p-6 shadow-lg";

export function OperationDialog({destructive, title, icon, description, saving, close, children, width = "form"}: {
  destructive: boolean; title: string; icon?: LucideIcon; description: string; saving: boolean; close: () => void; children: ReactNode; width?: "compact" | "form" | "detail" | "wide";
}) {
  const size = {compact: "max-w-[440px]", form: "max-w-[560px]", detail: "max-w-[600px]", wide: "max-w-[680px]"}[width];
  const heading = icon ? <IconLabel icon={icon} heading>{title}</IconLabel> : title;
  const events = {
    onEscapeKeyDown: (event: KeyboardEvent) => { if (saving) event.preventDefault(); },
    onCloseAutoFocus: (event: Event) => event.preventDefault(),
  };
  if (destructive) return <AlertDialog.Root open onOpenChange={open => { if (!open) close(); }}>
    <AlertDialog.Portal><AlertDialog.Overlay className={overlay}/>
      <AlertDialog.Content className={content + " max-w-[440px]"} {...events}>
        <AlertDialog.Title className="m-0 text-lg font-semibold">{heading}</AlertDialog.Title>
        <AlertDialog.Description className="mt-2 text-muted-foreground">{description}</AlertDialog.Description>
        {children}
      </AlertDialog.Content>
    </AlertDialog.Portal>
  </AlertDialog.Root>;
  return <Dialog.Root open onOpenChange={open => { if (!open) close(); }}>
    <Dialog.Portal><Dialog.Overlay className={overlay}/>
      <Dialog.Content className={content + " " + size} {...events} onInteractOutside={event => event.preventDefault()}>
        <Dialog.Title className="m-0 text-lg font-semibold">{heading}</Dialog.Title>
        <Dialog.Description className={description ? "mt-2 text-muted-foreground" : "sr-only"}>
          {description || title}
        </Dialog.Description>
        {children}
      </Dialog.Content>
    </Dialog.Portal>
  </Dialog.Root>;
}
