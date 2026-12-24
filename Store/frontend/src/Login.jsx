import { useState, useEffect } from "react";
import { api, values } from "./api";
import App from "./App.jsx";

export default function Login() {
  const [me, setMe] = useState(),
    [error, setError] = useState("");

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
    return <App user={me.user} logout={() => call("/api/auth/logout", {})} />;

  return (
    <form
      style={{ maxWidth: 360, margin: "80px auto" }}
      onSubmit={(e) =>
        call(me.setup ? "/api/auth/setup" : "/api/auth/login", values(e))
      }
    >
      <h2>{me.setup ? "Create admin account" : "Log in"}</h2>
      <label>
        Username
        <input name="username" required maxLength="50" />
      </label>
      <label>
        Password (8 characters minimum)
        <input name="password" type="password" required minLength="8" maxLength="72" />
      </label>
      {error && <p className="warn">{error}</p>}
      <button className="gold">{me.setup ? "Create account" : "Log in"}</button>
    </form>
  );
}