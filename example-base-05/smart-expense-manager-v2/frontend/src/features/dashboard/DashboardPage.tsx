import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../../services/api";

type Account = {
  id: string;
  name: string;
  accountType: string;
  currency: string;
  openingBalance: number;
};

export default function DashboardPage() {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get<Account[]>("/v1/accounts")
      .then((response) => setAccounts(response.data))
      .catch(() => setAccounts([]))
      .finally(() => setLoading(false));
  }, []);

  const inrBalance = accounts
    .filter((account) => account.currency === "INR")
    .reduce((total, account) => total + Number(account.openingBalance), 0);

  return (
    <section>
      <div className="page-heading">
        <div>
          <p className="eyebrow">OVERVIEW</p>
          <h1>Your financial dashboard</h1>
          <p className="muted">A clear picture of your money, all in one place.</p>
        </div>
        <Link className="primary-button" to="/accounts">＋ Add account</Link>
      </div>

      <div className="summary-grid">
        <article className="summary-card">
          <p className="card-label">Active accounts</p>
          <p className="card-amount">{loading ? "—" : accounts.length}</p>
          <p className="muted small">Your cash, bank and wallet accounts</p>
        </article>
        <article className="summary-card">
          <p className="card-label">Combined INR opening balance</p>
          <p className="card-amount">{loading ? "—" : inrBalance.toLocaleString("en-IN", { style: "currency", currency: "INR" })}</p>
          <p className="muted small">INR accounts only; excludes other currencies</p>
        </article>
        <article className="summary-card">
          <p className="card-label">Transactions</p>
          <p className="card-amount">0</p>
          <p className="muted small">Transaction tracking is coming next</p>
        </article>
      </div>

      <article className="panel">
        <div className="panel-heading">
          <div>
            <h2>Your accounts</h2>
            <p className="muted small">A quick view of your active accounts.</p>
          </div>
          <Link className="text-button" to="/accounts">Manage accounts →</Link>
        </div>
        {loading ? <p className="muted">Loading…</p> : accounts.length === 0 ? (
          <div className="inline-empty">
            <p className="muted">You haven't added any accounts yet.</p>
            <Link to="/accounts" className="text-button">Create your first account</Link>
          </div>
        ) : accounts.slice(0, 4).map((account) => (
          <div className="dashboard-account" key={account.id}>
            <div>
              <strong>{account.name}</strong>
              <p className="muted small">{account.accountType.replace("_", " ")}</p>
            </div>
            <strong>{Number(account.openingBalance).toLocaleString("en-IN", { style: "currency", currency: account.currency })}</strong>
          </div>
        ))}
      </article>
    </section>
  );
}
