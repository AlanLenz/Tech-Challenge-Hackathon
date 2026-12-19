'use client';

import { useId, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Button } from './Button';
import { useFocusTrap } from './useFocusTrap';

export interface DialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
}

const LAYOUTS = {
  modal: {
    overlay: 'items-center justify-center p-4',
    panel: 'max-h-full w-full max-w-lg rounded-lg',
  },
  drawer: {
    overlay: 'justify-end',
    panel: 'h-full w-full max-w-md',
  },
} as const;

function Dialog({
  open,
  onClose,
  title,
  description,
  children,
  layout,
}: DialogProps & { layout: keyof typeof LAYOUTS }) {
  const overlayRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const descriptionId = useId();
  useFocusTrap(overlayRef, dialogRef, open, onClose);

  if (!open) return null;

  return createPortal(
    <div
      ref={overlayRef}
      className={`fixed inset-0 z-50 flex bg-black/50 ${LAYOUTS[layout].overlay}`}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descriptionId : undefined}
        tabIndex={-1}
        className={`space-y-5 overflow-y-auto border-[length:var(--border-width)] border-border bg-bg p-6 text-ink shadow-card ${LAYOUTS[layout].panel}`}
      >
        <div className="flex items-start justify-between gap-4">
          <h2 id={titleId} className="font-display text-2xl font-bold leading-8">
            {title}
          </h2>
          <Button icon="close" onClick={onClose}>
            Fechar
          </Button>
        </div>
        {description ? (
          <p id={descriptionId} className="text-ink-muted">
            {description}
          </p>
        ) : null}
        {children}
      </div>
    </div>,
    document.body,
  );
}

export function Modal(props: DialogProps) {
  return <Dialog {...props} layout="modal" />;
}

export function Drawer(props: DialogProps) {
  return <Dialog {...props} layout="drawer" />;
}
