'use client';

import { useState } from 'react';
import type { HelpRequestTag } from '@parenting-tools/domain';
import { HELP_TAG_LABELS } from './task-presentation';
import { Button } from './ui/Button';
import { ChoiceGroup } from './ui/ChoiceControls';
import { Modal } from './ui/Dialog';
import { TextField } from './ui/TextField';

const HELP_OPTIONS = (Object.keys(HELP_TAG_LABELS) as HelpRequestTag[]).map((value) => ({
  value,
  label: HELP_TAG_LABELS[value],
}));

export function HelpRequestModal({
  taskTitle,
  onClose,
  onSubmit,
}: {
  taskTitle: string;
  onClose: () => void;
  onSubmit: (tag: HelpRequestTag, message: string) => void;
}) {
  const [tag, setTag] = useState<HelpRequestTag>('DID_NOT_UNDERSTAND');
  const [message, setMessage] = useState('');

  return (
    <Modal
      open
      onClose={onClose}
      title="Preciso de ajuda"
      description={`${taskTitle}. Ninguém perde pontos por pedir ajuda.`}
    >
      <form
        className="space-y-5"
        onSubmit={(event) => {
          event.preventDefault();
          onSubmit(tag, message.trim());
        }}
      >
        <ChoiceGroup
          legend="O que aconteceu?"
          legendStyle="label"
          value={tag}
          options={HELP_OPTIONS}
          onChange={setTag}
        />
        <TextField
          label="Recado (opcional)"
          value={message}
          maxLength={140}
          onChange={(event) => setMessage(event.target.value)}
        />
        <Button type="submit" variant="help" size="child" icon="help" className="w-full">
          Enviar pedido
        </Button>
      </form>
    </Modal>
  );
}
