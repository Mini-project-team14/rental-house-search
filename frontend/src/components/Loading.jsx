export default function Loading({ message = 'Loading available properties...' }) {
  return (
    <div className="rf-status-card" role="status" aria-live="polite">
      <div className="rf-spinner" aria-hidden="true" />
      <p style={{ margin: 0, color: 'var(--rf-on-variant)', fontWeight: 500 }}>{message}</p>
    </div>
  );
}
