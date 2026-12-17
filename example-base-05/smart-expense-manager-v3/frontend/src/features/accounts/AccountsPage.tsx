import { useEffect, useState, type FormEvent } from "react";
import { api } from "../../services/api";

type AccountType = "CASH" | "BANK" | "WALLET" | "CREDIT_CARD" | "INVESTMENT";
type Account = {
  id: string;
  name: string;
  accountType: AccountType;
  currency: string;
  openingBalance: number;
  currentBalance: number;
  notes: string | null;
};
type AccountForm = {
  name: string;
  accountType: AccountType;
  currency: string;
  openingBalance: string;
  notes: string;
};

const emptyForm: AccountForm = {
  name: "",
  accountType: "BANK",
  currency: "INR",
  openingBalance: "0",
  notes: "",
};

const accountLabels: Record<AccountType, string> = {
  CASH: "Cash",
  BANK: "Bank account",
  WALLET: "Digital wallet",
  CREDIT_CARD: "Credit card",
  INVESTMENT: "Investment",
};

export default function AccountsPage() {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [form, setForm] = useState<AccountForm>(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function loadAccounts() {
    setLoading(true);
    try {
      const response = await api.get<Account[]>("/v1/accounts");
      setAccounts(response.data);
      setError("");
    } catch {
      setError("Unable to load accounts. Please refresh the page.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void loadAccounts(); }, []);

  function startCreate() {
    setEditingId(null);
    setForm(emptyForm);
    setError("");
    setShowForm(true);
  }

  function startEdit(account: Account) {
    setEditingId(account.id);
    setForm({
      name: account.name,
      accountType: account.accountType,
      currency: account.currency,
      openingBalance: String(account.openingBalance),
      notes: account.notes ?? "",
    });
    setError("");
    setShowForm(true);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    const payload = {
      ...form,
      name: form.name.trim(),
      currency: form.currency.trim().toUpperCase(),
      openingBalance: Number(form.openingBalance),
      notes: form.notes.trim() || null,
    };
    try {
      if (editingId) await api.put(`/v1/accounts/${editingId}`, payload);
      else await api.post("/v1/accounts", payload);
      setShowForm(false);
      setForm(emptyForm);
      setEditingId(null);
      await loadAccounts();
    } catch (e: unknown) {
      const message = (e as { response?: { data?: { message?: string } } })?.response?.data?.message;
      setError(message ?? "Unable to save account. Check the entered values.");
    } finally {
      setSaving(false);
    }
  }

  async function archiveAccount(account: Account) {
    if (!window.confirm(`Archive "${account.name}"? It will no longer appear in your active accounts.`)) return;
    try {
      await api.delete(`/v1/accounts/${account.id}`);
      await loadAccounts();
    } catch {
      setError("Unable to archive this account.");
    }
  }

  const totalCurrentBalance = accounts
    .filter((account) => account.currency === "INR")
    .reduce((total, account) => total + Number(account.currentBalance), 0);

  return (
    <section>
      <div className="page-heading">
        <div>
          <p className="eyebrow">YOUR MONEY</p>
          <h1>Accounts</h1>
          <p className="muted">Manage the places where you keep your money.</p>
        </div>
        <button className="primary-button" onClick={startCreate}>＋ Add account</button>
      </div>

      <div className="account-overview">
        <div>
          <p className="card-label">Active accounts</p>
          <p className="card-amount">{accounts.length}</p>
        </div>
        <div>
          <p className="card-label">Combined INR current balances</p>
          <p className="card-amount">{totalCurrentBalance.toLocaleString("en-IN", { style: "currency", currency: "INR" })}</p>
        </div>
      </div>

      {showForm && (
        <div className="modal-backdrop" role="presentation">
          <section className="modal-card" role="dialog" aria-modal="true" aria-labelledby="account-form-title">
            <div className="modal-heading">
              <h2 id="account-form-title">{editingId ? "Edit account" : "Add account"}</h2>
              <button className="icon-button" type="button" onClick={() => setShowForm(false)} aria-label="Close">×</button>
            </div>
            <form onSubmit={handleSubmit} className="form-stack">
              <label>
                Account name
                <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required maxLength={100} placeholder="e.g. SBI Savings" />
              </label>
              <div className="form-row">
                <label>
                  Account type
                  <select value={form.accountType} onChange={(e) => setForm({ ...form, accountType: e.target.value as AccountType })}>
                    {Object.entries(accountLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                  </select>
                </label>
                <label>
                  Currency
                  <select value={form.currency} onChange={(e) => setForm({ ...form, currency: e.target.value })}>
                    <option value="INR">INR – Indian Rupee</option>
                    <option value="USD">USD – US Dollar</option>
                    <option value="EUR">EUR – Euro</option>
                    <option value="GBP">GBP – Pound Sterling</option>
                  </select>
                </label>
              </div>
              <label>
                Opening balance
                <input type="number" step="0.01" value={form.openingBalance} onChange={(e) => setForm({ ...form, openingBalance: e.target.value })} required />
              </label>
              <label>
                Notes (optional)
                <textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} maxLength={500} rows={3} />
              </label>
              {error && <p className="form-error" role="alert">{error}</p>}
              <div className="form-actions">
                <button className="secondary-button" type="button" onClick={() => setShowForm(false)}>Cancel</button>
                <button className="primary-button" type="submit" disabled={saving}>{saving ? "Saving…" : "Save account"}</button>
              </div>
            </form>
          </section>
        </div>
      )}

      {error && !showForm && <p className="form-error" role="alert">{error}</p>}
      {loading ? <p className="muted">Loading accounts…</p> : accounts.length === 0 ? (
        <article className="empty-state">
          <div className="empty-icon">₹</div>
          <h2>No accounts yet</h2>
          <p className="muted">Add your bank account, cash wallet, or another account to get started.</p>
          <button className="primary-button empty-action" onClick={startCreate}>Add your first account</button>
        </article>
      ) : (
        <div className="account-list">
          {accounts.map((account) => (
            <article className="account-row" key={account.id}>
              <div className="account-icon">{account.accountType === "CASH" ? "₹" : account.accountType === "BANK" ? "▤" : account.accountType === "CREDIT_CARD" ? "▰" : "◈"}</div>
              <div className="account-main">
                <strong>{account.name}</strong>
                <span className="muted small">{accountLabels[account.accountType]} · {account.currency}</span>
              </div>
              <strong className="account-balance">
                {Number(account.currentBalance).toLocaleString("en-IN", { style: "currency", currency: account.currency })}
              </strong>
              <div className="account-actions">
                <button className="text-button" onClick={() => startEdit(account)}>Edit</button>
                <button className="text-button danger-text" onClick={() => void archiveAccount(account)}>Archive</button>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
