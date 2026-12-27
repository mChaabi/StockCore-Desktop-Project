
import { useState } from "react";
import { api, values } from "../api";

export default function Account({ user, role, run }) {
  const [error, setError] = useState("");

  function save(e) {
    const { current, password, repeat } = values(e),
      form = e.currentTarget;
    if (password !== repeat) return setError("The new passwords don't match.");
    setError("");
    run(
      () => api("/api/auth/password", { current, password }),
      "Password changed",
      () => form.reset(),
    );
  }

  return (
    <form onSubmit={save} style={{ maxWidth: 420 }}>
      <h2>{user}</h2>
      <p>Role: {role}</p>
      <label>Current password<input name="current" type="password" required maxLength="72" /></label>
      <label>New password<input name="password" type="password" required minLength="8" maxLength="72" /></label>
      <label>Repeat new password<input name="repeat" type="password" required minLength="8" maxLength="72" /></label>
      {error && <p className="warn">{error}</p>}
      <footer><button className="gold">Change password</button></footer>
    </form>
  );
}