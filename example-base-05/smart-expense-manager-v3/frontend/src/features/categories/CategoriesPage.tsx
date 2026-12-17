import { useEffect, useState, type FormEvent } from "react";
import { api } from "../../services/api";

type CategoryType = "INCOME" | "EXPENSE";
type Category = { id: string; name: string; type: CategoryType; color: string | null; icon: string | null };
type FormState = { name: string; type: CategoryType; color: string; icon: string };
const initial: FormState = { name: "", type: "EXPENSE", color: "#6374c9", icon: "" };

export default function CategoriesPage() {
  const [items, setItems] = useState<Category[]>([]);
  const [form, setForm] = useState<FormState>(initial);
  const [editing, setEditing] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  async function load() {
    setLoading(true);
    try { const response = await api.get<Category[]>("/v1/categories"); setItems(response.data); setError(""); }
    catch { setError("Unable to load categories."); } finally { setLoading(false); }
  }
  useEffect(() => { void load(); }, []);
  function edit(item: Category) { setEditing(item.id); setForm({ name: item.name, type: item.type, color: item.color ?? "", icon: item.icon ?? "" }); }
  function reset() { setEditing(null); setForm(initial); }
  async function submit(event: FormEvent) {
    event.preventDefault(); setSaving(true); setError("");
    try {
      const payload = { ...form, name: form.name.trim(), color: form.color.trim() || null, icon: form.icon.trim() || null };
      if (editing) await api.put(`/v1/categories/${editing}`, payload); else await api.post("/v1/categories", payload);
      reset(); await load();
    } catch (e: unknown) {
      const message = (e as { response?: { data?: { message?: string } } })?.response?.data?.message;
      setError(message ?? "Unable to save category.");
    } finally { setSaving(false); }
  }
  async function archive(item: Category) {
    if (!window.confirm(`Archive category "${item.name}"? Existing transactions will retain it.`)) return;
    try { await api.delete(`/v1/categories/${item.id}`); await load(); } catch { setError("Unable to archive category."); }
  }
  return <section>
    <div className="page-heading"><div><p className="eyebrow">ORGANIZE</p><h1>Categories</h1><p className="muted">Classify income and expenses for meaningful reports.</p></div></div>
    <div className="two-column-layout">
      <article className="panel form-panel"><h2>{editing ? "Edit category" : "Add category"}</h2>
        <form className="form-stack" onSubmit={submit}>
          <label>Category name<input required maxLength={80} value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="e.g. Groceries" /></label>
          <label>Type<select value={form.type} onChange={e => setForm({ ...form, type: e.target.value as CategoryType })}><option value="EXPENSE">Expense</option><option value="INCOME">Income</option></select></label>
          <div className="form-row"><label>Icon (optional)<input maxLength={32} value={form.icon} onChange={e => setForm({ ...form, icon: e.target.value })} placeholder="🍽️" /></label><label>Color<input type="color" value={form.color || "#6374c9"} onChange={e => setForm({ ...form, color: e.target.value })} /></label></div>
          {error && <p className="form-error" role="alert">{error}</p>}
          <div className="form-actions">{editing && <button className="secondary-button" type="button" onClick={reset}>Cancel</button>}<button className="primary-button" disabled={saving}>{saving ? "Saving…" : editing ? "Update category" : "Add category"}</button></div>
        </form>
      </article>
      <div className="category-groups">
        {(["EXPENSE", "INCOME"] as CategoryType[]).map(type => <article className="panel" key={type}><div className="panel-heading"><h2>{type === "EXPENSE" ? "Expense categories" : "Income categories"}</h2><span className="muted small">{items.filter(x => x.type === type).length}</span></div>
          {loading ? <p className="muted">Loading…</p> : items.filter(x => x.type === type).length === 0 ? <p className="muted">No categories yet.</p> : items.filter(x => x.type === type).map(item => <div className="category-row" key={item.id}><span className="category-dot" style={{ background: item.color ?? "#6374c9" }}>{item.icon || "•"}</span><strong>{item.name}</strong><span className="category-row-actions"><button className="text-button" onClick={() => edit(item)}>Edit</button><button className="text-button danger-text" onClick={() => void archive(item)}>Archive</button></span></div>)}
        </article>)}
      </div>
    </div>
  </section>;
}
