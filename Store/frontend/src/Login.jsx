import { useState, useEffect } from "react";
import { Eye, EyeOff, Lock, User, ShieldCheck, Loader2 } from "lucide-react";
import { api, values } from "./api";
import App from "./App.jsx";
import { LanguageSelect } from "./i18n.jsx";
import gaviliaLogo from "./assets/GaviliaLogo.png";
import { ThemeSelect } from "./theme.jsx";

export default function Login() {
  const [start, setStart] = useState();
  const [me, setMe] = useState();
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  function tilt(e) {
    const box = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - box.left) / box.width - 0.5;
    const y = (e.clientY - box.top) / box.height - 0.5;
    e.currentTarget.style.setProperty("--rx", (-y * 5).toFixed(2) + "deg");
    e.currentTarget.style.setProperty("--ry", (x * 6).toFixed(2) + "deg");
  }

  function reset(e) {
    e.currentTarget.style.setProperty("--rx", "0deg");
    e.currentTarget.style.setProperty("--ry", "0deg");
  }

  function switchStore(name) {
    setStart(me.role === "EMPLOYEE" ? 4 : 3); // 3 = Inventory
    call("/api/auth/store?name=" + name, {});
  }

  async function call(path, body) {
    setError("");
    if (path) setSubmitting(true);
    try {
      if (path) await api(path, body);
      setMe(await api("/api/auth/me"));
    } catch (e) {
      setError(e.message);
    } finally {
      if (path) setSubmitting(false);
    }
  }

  useEffect(() => {
    call();
  }, []);

  if (!me) {
    return (
      <div className="auth auth-pro auth-loading">
        <div className="auth-card auth-loading-card">
          <img src={gaviliaLogo} alt="Gavilia" className="auth-logo" />
          <div className="auth-status">
            <Loader2 className="spin" size={18} />
            <span>{error || "Connecting to store…"}</span>
          </div>
          {error && (
            <button type="button" className="gold" onClick={() => call()}>
              Retry
            </button>
          )}
        </div>
      </div>
    );
  }

  if (me.user) {
    return (
      <App
        key={me.store}
        store={me.store}
        startPage={start}
        switchStore={switchStore}
        user={me.user}
        role={me.role}
        logout={() => call("/api/auth/logout", {})}
      />
    );
  }

  const isSetup = Boolean(me.setup);

  return (
    <div className="auth auth-pro">
      <div className="auth-grid" aria-hidden="true" />
      <span className="orb" aria-hidden="true" />
      <span className="orb two" aria-hidden="true" />

      <form
        className="auth-card"
        onMouseMove={tilt}
        onMouseLeave={reset}
        onSubmit={(e) => {
          e.preventDefault();
          if (submitting) return;
          call(isSetup ? "/api/auth/setup" : "/api/auth/login", values(e));
        }}
      >
        <div className="auth-top">
          <div className="auth-brand">
            <img src={gaviliaLogo} alt="Gavilia" className="auth-logo" />
            <div>
              <div className="auth-title-row">
                <span className="auth-brand-name">GAVILIA</span>
                <span className="auth-badge">INVENTORY</span>
              </div>
              <p className="auth-sub">Tetouan · Martil Retail Suite</p>
            </div>
          </div>
          <div className="auth-lang">
            <LanguageSelect />
            <ThemeSelect />
          </div>
        </div>

        <div className="auth-heading">
          <h2>{isSetup ? "Create admin account" : "Sign in"}</h2>
          <p>
            {isSetup
              ? "Set up the primary owner credentials for this workstation."
              : "Enter your staff credentials to access stock, POS, and reports."}
          </p>
        </div>

        <div className="auth-fields">
          <label className="auth-field">
            <span>Username</span>
            <div className="auth-input-wrap">
              <User size={16} />
              <input
                name="username"
                autoComplete="username"
                placeholder="e.g. MohamedChaabi"
                required
                maxLength="50"
                disabled={submitting}
              />
            </div>
          </label>

          <label className="auth-field">
            <span>Password</span>
            <div className="auth-input-wrap">
              <Lock size={16} />
              <input
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete={isSetup ? "new-password" : "current-password"}
                placeholder="Minimum 8 characters"
                required
                minLength="8"
                maxLength="72"
                disabled={submitting}
              />
              <button
                type="button"
                className="auth-eye"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                tabIndex={-1}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </label>
        </div>

        {error && (
          <div className="auth-error" role="alert">
            {error}
          </div>
        )}

        <button className="gold auth-submit" disabled={submitting}>
          {submitting ? (
            <>
              <Loader2 className="spin" size={17} />
              {isSetup ? "Creating account…" : "Signing in…"}
            </>
          ) : isSetup ? (
            "Create admin account"
          ) : (
            "Sign in"
          )}
        </button>

        <div className="auth-foot">
          <ShieldCheck size={14} />
          <span>Local encrypted session · Role-based branch access</span>
        </div>
      </form>
    </div>
  );
}