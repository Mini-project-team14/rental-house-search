import Icon from './Icon.jsx';

export default function Toast({ message, type = 'success', onDismiss }) {
  if (!message) {
    return null;
  }

  return (
    <div className={`rf-toast${type === 'error' ? ' error' : ''}`} role="status" aria-live="polite">
      <Icon
        name={type === 'error' ? 'error' : 'check_circle'}
        filled
        size={20}
      />
      <span>{message}</span>
      {onDismiss ? (
        <button type="button" className="rf-toast-close" onClick={onDismiss} aria-label="Dismiss notification">
          <Icon name="close" size={16} />
        </button>
      ) : null}
    </div>
  );
}
