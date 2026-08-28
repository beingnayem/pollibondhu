import { AlertTriangle, HelpCircle } from 'lucide-react';
import { Modal } from './Modal';

interface ConfirmationDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  isDanger?: boolean;
}

export function ConfirmationDialog({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  isDanger = false,
}: ConfirmationDialogProps) {
  return (
    <Modal isOpen={isOpen} onClose={onClose} title={title} size="sm">
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', gap: '1rem' }}>
        {/* Warning Icon Badge */}
        <div
          style={{
            padding: '1rem',
            backgroundColor: isDanger ? 'var(--danger-light)' : 'var(--primary-light)',
            color: isDanger ? 'var(--danger)' : 'var(--primary)',
            borderRadius: 'var(--radius-full)',
            display: 'inline-flex',
            boxShadow: 'var(--shadow-sm)'
          }}
        >
          {isDanger ? <AlertTriangle size={32} /> : <HelpCircle size={32} />}
        </div>

        {/* Message body */}
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.9375rem', margin: 0, lineHeight: 1.5 }}>
          {message}
        </p>

        {/* Action Controls */}
        <div style={{ display: 'flex', gap: '0.75rem', width: '100%', marginTop: '1rem' }}>
          <button
            onClick={onClose}
            className="btn btn-secondary"
            style={{ flex: 1, paddingBlock: '0.75rem' }}
          >
            {cancelLabel}
          </button>
          <button
            onClick={() => {
              onConfirm();
              onClose();
            }}
            className={isDanger ? 'btn btn-danger' : 'btn btn-primary'}
            style={{ flex: 1, paddingBlock: '0.75rem' }}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </Modal>
  );
}
