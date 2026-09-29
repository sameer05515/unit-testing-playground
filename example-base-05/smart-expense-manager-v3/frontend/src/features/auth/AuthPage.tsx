import { useState, type FormEvent } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { useAuth } from "../../auth/AuthContext";

type Props = { mode: "login" | "register" };

export default function AuthPage({ mode }: Props) {
  const isRegister = mode === "register";
  const { user, login, register } = useAuth();
  const navigate = useNavigate();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (user) return <Navigate to="/" replace />;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      if (isRegister) await register({ fullName, email, password });
      else await login({ email, password });
      navigate("/", { replace: true });
    } catch (e: unknown) {
      const message = (e as { response?: { data?: { message?: string } } })?.response?.data?.message;
      setError(message ?? "Unable to complete the request. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="auth-layout">
      <section className="auth-card">
        <Link to="/" className="brand auth-brand">Smart Expense Manager</Link>
        <p className="eyebrow">{isRegister ? "GET STARTED" : "WELCOME BACK"}</p>
        <h1>{isRegister ? "Create your account" : "Sign in to your account"}</h1>
        <p className="muted">{isRegister ? "Your personal finance workspace starts here." : "Manage your money with clarity."}</p>

        <form onSubmit={handleSubmit} className="form-stack">
          {isRegister && (
            <label>
              Full name
              <input value={fullName} onChange={(e) => setFullName(e.target.value)} required maxLength={120} autoComplete="name" />
            </label>
          )}
          <label>
            Email address
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required maxLength={254} autoComplete="email" />
          </label>
          <label>
            Password
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={isRegister ? 10 : 1} maxLength={72} autoComplete={isRegister ? "new-password" : "current-password"} />
            {isRegister && <span className="field-hint">Use at least 10 characters.</span>}
          </label>
          {error && <p className="form-error" role="alert">{error}</p>}
          <button className="primary-button" type="submit" disabled={submitting}>
            {submitting ? "Please wait…" : isRegister ? "Create account" : "Sign in"}
          </button>
        </form>

        <p className="auth-switch">
          {isRegister ? "Already have an account?" : "New to Smart Expense Manager?"}{" "}
          <Link to={isRegister ? "/login" : "/register"}>{isRegister ? "Sign in" : "Create account"}</Link>
        </p>
      </section>
    </main>
  );
}
