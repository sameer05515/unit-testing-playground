import { BrowserRouter, Link, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider, useAuth } from "../auth/AuthContext";
import ProtectedRoute from "./ProtectedRoute";
import DashboardPage from "../features/dashboard/DashboardPage";
import AccountsPage from "../features/accounts/AccountsPage";
import TransactionsPage from "../features/transactions/TransactionsPage";
import CategoriesPage from "../features/categories/CategoriesPage";
import ReportsPage from "../features/reports/ReportsPage";
import AuthPage from "../features/auth/AuthPage";

function WorkspaceLayout() {
  const { user, logout } = useAuth();
  return (
    <div className="app-shell">
      <header className="topbar">
        <Link className="brand" to="/">Smart Expense Manager</Link>
        <nav className="main-nav">
          <Link to="/">Dashboard</Link>
          <Link to="/accounts">Accounts</Link>
          <Link to="/transactions">Transactions</Link>
          <Link to="/categories">Categories</Link>
          <Link to="/reports">Reports</Link>
        </nav>
        <div className="user-menu">
          <span className="user-name">{user?.fullName}</span>
          <button className="text-button" onClick={() => void logout()}>Sign out</button>
        </div>
      </header>
      <main className="page-content">
        <Routes>
          <Route index element={<DashboardPage />} />
          <Route path="accounts" element={<AccountsPage />} />
          <Route path="transactions" element={<TransactionsPage />} />
          <Route path="categories" element={<CategoriesPage />} />
          <Route path="reports" element={<ReportsPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  );
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<AuthPage mode="login" />} />
      <Route path="/register" element={<AuthPage mode="register" />} />
      <Route element={<ProtectedRoute />}>
        <Route path="/*" element={<WorkspaceLayout />} />
      </Route>
    </Routes>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </AuthProvider>
  );
}
