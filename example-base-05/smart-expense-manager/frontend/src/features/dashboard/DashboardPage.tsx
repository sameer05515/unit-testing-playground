const summary = [
  { label: "Total balance", amount: "₹0.00", detail: "Across all accounts" },
  { label: "Income this month", amount: "₹0.00", detail: "No income recorded" },
  { label: "Expenses this month", amount: "₹0.00", detail: "No expenses recorded" },
];

export default function DashboardPage() {
  return (
    <section>
      <div className="page-heading">
        <div>
          <p className="eyebrow">OVERVIEW</p>
          <h1>Your financial dashboard</h1>
          <p className="muted">A clear picture of your money, all in one place.</p>
        </div>
        <span className="period-pill">This month</span>
      </div>

      <div className="summary-grid">
        {summary.map((item) => (
          <article className="summary-card" key={item.label}>
            <p className="card-label">{item.label}</p>
            <p className="card-amount">{item.amount}</p>
            <p className="muted small">{item.detail}</p>
          </article>
        ))}
      </div>

      <article className="empty-state">
        <div className="empty-icon" aria-hidden="true">₹</div>
        <h2>Your transactions will appear here</h2>
        <p className="muted">
          The project foundation is ready. Transaction entry and account
          management will be added in the next development phases.
        </p>
      </article>
    </section>
  );
}
