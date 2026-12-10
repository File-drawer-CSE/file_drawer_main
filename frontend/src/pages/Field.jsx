/**
 * Labelled form control with hint and error text wired up for screen readers.
 * `danger` is used only here, for form errors, always with a message.
 */
export default function Field({ id, label, hint, error, optional, children, className = '' }) {
  const describedBy = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(' ') || undefined;
  const child = typeof children === 'function' ? children({ id, 'aria-describedby': describedBy, 'aria-invalid': error ? 'true' : undefined }) : children;
  return (
    <div className={`field${error ? ' has-error' : ''} ${className}`}>
      <label htmlFor={id} className="label">
        {label}
        {optional && <span className="optional"> (optional)</span>}
      </label>
      {hint && <p id={`${id}-hint`} className="hint">{hint}</p>}
      {child}
      {error && <p id={`${id}-error`} className="error">{error}</p>}
    </div>
  );
}
