import { useState, useEffect } from "react";
import { api, values } from "./api";
import App from "./App.jsx";
import { LanguageSelect } from "./i18n.jsx";

export default function Login() {
  const [start, setStart] = useState();
  const [me, setMe] = useState(),
    [error, setError] = useState("");

  function tilt(e) {
    const box = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - box.left) / box.width - 0.5;
    const y = (e.clientY - box.top) / box.height - 0.5;
    e.currentTarget.style.setProperty("--rx", -y * 10 + "deg");
    e.currentTarget.style.setProperty("--ry", x * 10 + "deg");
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
    try {
      setError("");
      if (path) await api(path, body);
      setMe(await api("/api/auth/me"));
    } catch (e) {
      setError(e.message);
    }
  }
  useEffect(() => {
    call();
  }, []);

  if (!me) return <p>{error || "Connecting…"}</p>;
  if (me.user)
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
  return (
    <div className="auth">
      <span className="orb" />
      <span className="orb two" />
      <form
        onMouseMove={tilt}
        onMouseLeave={reset}
        onSubmit={(e) =>
          call(me.setup ? "/api/auth/setup" : "/api/auth/login", values(e))
        }
      >
        <LanguageSelect />
        <h2>{me.setup ? "Create admin account" : "Log in"}</h2>
        <label>
          Username
          <input name="username" required maxLength="50" />
        </label>
        <label>
          Password (8 characters minimum)
          <input
            name="password"
            type="password"
            required
            minLength="8"
            maxLength="72"
          />
        </label>
        {error && <p className="warn">{error}</p>}
        <button className="gold">
          {me.setup ? "Create account" : "Log in"}
        </button>
      </form>
    </div>
  );
}
