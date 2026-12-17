import { useEffect, useRef } from 'react';
import { Trash2 } from 'lucide-react';
import Icon from './Icon';

/** A modal dialog asking the user to confirm deleting a study. */
export default function ConfirmDelete({ record, onCancel, onConfirm }) {
  const ref = useRef();
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  return (
    <dialog ref={ref} className="dialog" onCancel={onCancel} aria-labelledby="del-title">
      <h2 id="del-title" className="heading-3">Delete this {record.status === 'draft' ? 'draft' : 'study'}?</h2>
      <p>“{record.title || 'Untitled draft'}” and its files will be removed. This cannot be undone.</p>
      <div className="fd-row dialog-actions">
        <button type="button" className="fd-btn fd-btn-quiet" onClick={onCancel}>Cancel</button>
        <button type="button" className="fd-btn fd-btn-secondary" onClick={onConfirm}>
          <Icon as={Trash2} /> Delete
        </button>
      </div>
    </dialog>
  );
}
