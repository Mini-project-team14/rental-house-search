import Icon from './Icon.jsx';

export default function ErrorMessage({ error, onRetry }) {
  if (!error) {
    return null;
  }

  const isTimeout = error.kind === 'timeout' || error.status === 504;
  const heading = isTimeout
    ? 'Search Request Timed Out (504)'
    : error.kind === 'database'
      ? 'Database Unavailable (503)'
      : error.kind === 'unavailable'
        ? 'Search Service Unavailable (503)'
        : 'Request Could Not Be Completed';

  const message =
    error.kind === 'database'
      ? error.message || 'Database service is currently unavailable. Please check PostgreSQL / Neon connectivity.'
      : error.kind === 'unavailable'
        ? `${error.message || 'Search coordinator unavailable.'} Make sure E2 Backend (http://localhost:5000) and E3 Coordinator (e3_coordinator.exe --serve --workers 2) are running.`
        : typeof error === 'string'
          ? error
          : error.message || 'Unable to complete your request right now.';

  return (
    <div className={`rf-alert ${isTimeout ? 'rf-alert-timeout' : 'rf-alert-error'}`} role="alert">
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.65rem' }}>
        <Icon name={isTimeout ? 'hourglass_disabled' : 'error_outline'} size={22} />
        <div>
          <h3>{heading}</h3>
          <p>{message}</p>
        </div>
      </div>
      {onRetry ? (
        <button type="button" className="rf-btn rf-btn-outline" onClick={onRetry}>
          <Icon name="refresh" size={16} />
          <span>Retry</span>
        </button>
      ) : null}
    </div>
  );
}
