import Icon from './Icon.jsx';

export default function PendingIntegrationBanner({
  feature,
  description = 'This screen reproduces the approved Stitch UI layout; the corresponding backend route is pending integration in E2.'
}) {
  return (
    <div className="rf-alert rf-alert-pending" role="status" style={{ marginBottom: '1.25rem' }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.65rem' }}>
        <Icon name="info" size={20} />
        <div>
          <h3>Pending Backend Integration: {feature}</h3>
          <p>{description}</p>
        </div>
      </div>
    </div>
  );
}
