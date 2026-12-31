'use client';

import { useState, type FormEvent } from 'react';
import { Button } from './Button';
import { Modal } from './Dialog';
import { TextField } from './TextField';

export interface NoteRequest {
  title: string;
  description: string;
  label: string;
  confirmLabel: string;
  required: boolean;
  onConfirm: (note: string) => void;
}

/** Asks for the reason behind a decision (revision, reversal, declined redemption). */
export function NoteDialog({
  request,
  onClose,
}: {
  request: NoteRequest | null;
  onClose: () => void;
}) {
  return (
    <Modal
      open={request !== null}
      onClose={onClose}
      title={request?.title ?? ''}
      description={request?.description}
    >
      {request ? <NoteForm request={request} onClose={onClose} /> : null}
    </Modal>
  );
}

function NoteForm({ request, onClose }: { request: NoteRequest; onClose: () => void }) {
  const [note, setNote] = useState('');
  const [error, setError] = useState<string>();

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (request.required && !note.trim()) {
      setError('Escreva o motivo.');
      return;
    }
    onClose();
    request.onConfirm(note.trim());
  };

  return (
    <form noValidate onSubmit={submit} className="space-y-5">
      <TextField
        label={request.label}
        value={note}
        maxLength={200}
        error={error}
        onChange={(event) => setNote(event.target.value)}
      />
      <div className="flex flex-wrap justify-end gap-3">
        <Button onClick={onClose}>Cancelar</Button>
        <Button type="submit" variant="primary" icon="check">
          {request.confirmLabel}
        </Button>
      </div>
    </form>
  );
}
