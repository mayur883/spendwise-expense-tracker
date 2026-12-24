export function StatCard({ label, value, icon: Icon, tone = 'primary', footnote, badge }) {
  const toneStyles = {
    primary: { bg: 'var(--primary-soft)', color: 'var(--primary)' },
    income: { bg: 'var(--income-soft)', color: 'var(--income)' },
    expense: { bg: 'var(--expense-soft)', color: 'var(--expense)' },
    info: { bg: 'var(--info-soft)', color: 'var(--info)' },
    warning: { bg: 'var(--warning-soft)', color: 'var(--warning)' },
  }[tone] || { bg: 'var(--primary-soft)', color: 'var(--primary)' };

  return (
    <div className="card stat-card">
      <div className="stat-top">
        <span className="stat-label">{label}</span>
        {Icon ? (
          <div className="stat-icon" style={{ background: toneStyles.bg, color: toneStyles.color }}>
            <Icon size={18} />
          </div>
        ) : null}
      </div>
      <div className="stat-value tabular">{value}</div>
      {(badge || footnote) ? (
        <div className="stat-foot">
          {badge}
          {footnote ? <span>{footnote}</span> : null}
        </div>
      ) : null}
    </div>
  );
}
