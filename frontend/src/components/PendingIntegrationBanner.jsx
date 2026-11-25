import Icon from './Icon.jsx';

export default function PendingIntegrationBanner({
  feature,
  description = 'This feature will be available in the upcoming release.'
}) {
  return (
    <div className="rf-alert rf-alert-pending" role="status" style={{ marginBottom: '1.25rem' }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.65rem' }}>
        <Icon name="info" size={20} />
        <div>
          <h3>Feature Preview: {feature}</h3>
          <p>{description}</p>
        </div>
      </div>
    </div>
  );
}
