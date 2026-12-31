import { Button } from './Button';
import { Modal } from './Dialog';

/** In-app confirmation (never `window.confirm`), so it follows the reading preferences. */
export function ConfirmDelete({
  open,
  title,
  description,
  onCancel,
  onConfirm,
}: {
  open: boolean;
  title: string;
  description: string;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <Modal open={open} onClose={onCancel} title={title} description={description}>
      <div className="flex flex-wrap justify-end gap-3">
        <Button onClick={onCancel}>Cancelar</Button>
        <Button variant="primary" icon="trash" onClick={onConfirm}>
          Excluir
        </Button>
      </div>
    </Modal>
  );
}
