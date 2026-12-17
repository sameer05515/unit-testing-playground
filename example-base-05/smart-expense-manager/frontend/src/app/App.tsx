import { Link, Navigate, Route, Routes } from "react-router-dom";
import { BrowserRouter } from "react-router-dom";
import DashboardPage from "../features/dashboard/DashboardPage";

export default function App() {
  return (
    <BrowserRouter>
      <div className="app-shell">
        <header className="topbar">
          <Link className="brand" to="/">Smart Expense Manager</Link>
          <span className="topbar-label">Personal finance</span>
        </header>
        <main className="page-content">
          <Routes>
            <Route path="/" element={<DashboardPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  );
}
