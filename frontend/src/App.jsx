import { useState } from "react";
import { Link, Navigate, Route, Routes, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  Check,
  CheckCircle2,
  CircleAlert,
  Eye,
  EyeOff,
  Layers3,
  LoaderCircle,
  LockKeyhole,
  Mail,
  Sparkles,
  UserRound,
} from "lucide-react";
import api, { getErrorMessage } from "./api.js";
import Dashboard from "./Dashboard.jsx";

function AuthLayout({ children, mode }) {
  return (
    <main className="auth-page">
      <div className="auth-orb auth-orb-one" />
      <div className="auth-orb auth-orb-two" />
      <header className="auth-header">
        <Link className="brand" to="/login">
          <span className="brand-mark"><Layers3 size={19} strokeWidth={2.5} /></span>
          momentum<span className="brand-period">.</span>
        </Link>
        <p>{mode === "login" ? "New around here?" : "Already have an account?"}{" "}
          <Link to={mode === "login" ? "/register" : "/login"}>
            {mode === "login" ? "Create an account" : "Sign in"}
          </Link>
        </p>
      </header>
      <section className="auth-content">{children}</section>
      <footer className="auth-footer">A little more focus. A lot more momentum.</footer>
    </main>
  );
}

function AuthField({ icon: Icon, label, type = "text", value, onChange, placeholder, autoComplete, right }) {
  return (
    <label className="field-label">
      <span>{label}</span>
      <span className="field-wrap">
        <Icon size={18} className="field-icon" />
        <input
          required
          type={type}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          autoComplete={autoComplete}
        />
        {right}
      </span>
    </label>
  );
}

function AuthPage({ mode }) {
  const navigate = useNavigate();
  const isRegister = mode === "register";
  const [values, setValues] = useState({ full_name: "", email: "", password: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const update = (key) => (event) => setValues((current) => ({ ...current, [key]: event.target.value }));

  async function submit(event) {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      if (isRegister) {
        await api.post("/auth/register", values);
      }
      const body = new URLSearchParams({ username: values.email, password: values.password });
      const { data } = await api.post("/auth/login", body, {
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
      });
      localStorage.setItem("taskflow_token", data.access_token);
      navigate("/dashboard", { replace: true });
    } catch (requestError) {
      setError(getErrorMessage(requestError, isRegister ? "We couldn't create your account." : "We couldn't sign you in."));
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout mode={mode}>
      <div className="auth-card">
        <div className="auth-eyebrow"><Sparkles size={14} /> YOUR WORK, IN FLOW</div>
        <h1>{isRegister ? "Make room for" : "Welcome back to"}<br /><span>{isRegister ? "great work." : "great work."}</span></h1>
        <p className="auth-subtitle">
          {isRegister ? "A clear plan starts here. Create your free account." : "Sign in and pick up right where you left off."}
        </p>
        <form className="auth-form" onSubmit={submit}>
          {isRegister && (
            <AuthField
              icon={UserRound}
              label="Full name"
              value={values.full_name}
              onChange={update("full_name")}
              placeholder="Your name"
              autoComplete="name"
            />
          )}
          <AuthField
            icon={Mail}
            label="Email address"
            type="email"
            value={values.email}
            onChange={update("email")}
            placeholder="you@example.com"
            autoComplete="email"
          />
          <AuthField
            icon={LockKeyhole}
            label="Password"
            type={showPassword ? "text" : "password"}
            value={values.password}
            onChange={update("password")}
            placeholder={isRegister ? "At least 8 characters" : "Enter your password"}
            autoComplete={isRegister ? "new-password" : "current-password"}
            right={
              <button
                className="password-toggle"
                type="button"
                aria-label={showPassword ? "Hide password" : "Show password"}
                onClick={() => setShowPassword((shown) => !shown)}
              >
                {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            }
          />
          {error && <div className="form-error"><CircleAlert size={16} />{error}</div>}
          <button className="button button-primary auth-submit" type="submit" disabled={loading}>
            {loading ? <LoaderCircle className="spin" size={18} /> : <>{isRegister ? "Create my account" : "Sign in"} <ArrowRight size={17} /></>}
          </button>
        </form>
        {isRegister && <p className="terms-note"><Check size={14} /> Your tasks are private and only visible to you.</p>}
      </div>
      <div className="auth-proof">
        <span><CheckCircle2 size={16} /> Plan with intention</span>
        <span><CheckCircle2 size={16} /> Finish what matters</span>
      </div>
    </AuthLayout>
  );
}

function RequireAuth({ children }) {
  return localStorage.getItem("taskflow_token") ? children : <Navigate to="/login" replace />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={localStorage.getItem("taskflow_token") ? <Navigate to="/dashboard" replace /> : <AuthPage mode="login" />} />
      <Route path="/register" element={localStorage.getItem("taskflow_token") ? <Navigate to="/dashboard" replace /> : <AuthPage mode="register" />} />
      <Route path="/dashboard" element={<RequireAuth><Dashboard /></RequireAuth>} />
      <Route path="*" element={<Navigate to={localStorage.getItem("taskflow_token") ? "/dashboard" : "/login"} replace />} />
    </Routes>
  );
}
