export default function Loading({ message = 'Searching properties...' }) {
  return (
    <div className="status-box loading-box" role="status" aria-live="polite">
      <div className="spinner" aria-hidden="true" />
      <p>{message}</p>
    </div>
  );
}
