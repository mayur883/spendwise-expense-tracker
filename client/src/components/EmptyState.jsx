export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="empty-state">
      {Icon ? (
        <div className="empty-icon">
          <Icon size={22} />
        </div>
      ) : null}
      <h3 style={{ fontSize: 15, color: 'var(--text)' }}>{title}</h3>
      {description ? <p style={{ maxWidth: 360, fontSize: 13 }}>{description}</p> : null}
      {action ? <div style={{ marginTop: 6 }}>{action}</div> : null}
    </div>
  );
}
