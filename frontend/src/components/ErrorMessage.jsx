export default function ErrorMessage({ error, onRetry }) {
  if (!error) {
    return null;
  }

  const isTimeout = error.kind === 'timeout' || error.status === 504;
  const heading = isTimeout
    ? 'Search Request Timed Out'
    : error.kind === 'unavailable'
      ? 'Search Service Unavailable'
      : 'Something Went Wrong';

  const message =
    typeof error === 'string'
      ? error
      : error.message || 'Unable to complete your request right now.';

  return (
    <div className={`error-banner${isTimeout ? ' timeout' : ''}`} role="alert">
      <div>
        <h3>{heading}</h3>
        <p>{message}</p>
      </div>
      {onRetry ? (
        <button type="button" className="btn btn-secondary" onClick={onRetry}>
          Retry
        </button>
      ) : null}
    </div>
  );
}
