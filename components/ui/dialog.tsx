"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface Props { open: boolean; onClose: () => void; title: string; children: ReactNode; footer?: ReactNode; variant?: "modal" | "drawer"; header?: ReactNode }

/**
 * Built on the native <dialog>, which supplies the focus trap, Escape and inert background.
 * "drawer" slides from the right on wide screens and becomes a bottom sheet on phones.
 */
export function Dialog({ open, onClose, title, children, footer, header, variant = "modal" }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);
  return (
    <dialog ref={ref} aria-label={title} onClose={onClose} onClick={(event) => { if (event.target === event.currentTarget) onClose(); }} className={cn("sheet", variant === "modal" ? "sheet-modal" : "sheet-drawer")}>
      {open && <>
        <header className="flex items-center justify-between gap-4 border-b border-line py-3 pr-3 pl-5">
          {header ?? <h2 className="headline text-2xl">{title}</h2>}
          <Button variant="ghost" size="icon" onClick={onClose} aria-label="Close"><X /></Button>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-5">{children}</div>
        {footer && <footer className="flex flex-wrap justify-end gap-2 border-t border-line p-4 pb-[max(16px,env(safe-area-inset-bottom))]">{footer}</footer>}
      </>}
    </dialog>
  );
}

export function ConfirmDialog({ open, onClose, onConfirm, title, detail, confirmLabel, danger }: { open: boolean; onClose: () => void; onConfirm: () => void; title: string; detail: string; confirmLabel: string; danger?: boolean }) {
  return (
    <Dialog open={open} onClose={onClose} title={title} footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button variant={danger ? "danger" : "primary"} onClick={() => { onConfirm(); onClose(); }}>{confirmLabel}</Button></>}>
      <p className="text-soft">{detail}</p>
    </Dialog>
  );
}
