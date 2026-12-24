import { api, values } from "../api";

export default function Users({ run }) {
  function save(e) {
    const body = values(e),
      form = e.currentTarget;
    run(
      () => api("users", body),
      "Cashier created",
      () => form.reset(),
    );
  }
  return (
    <form onSubmit={save} className="row">
      <label>
        Username
        <input name="username" required maxLength="50" />
      </label>
      <label>
        Password
        <input
          name="password"
          type="password"
          required
          minLength="8"
          maxLength="72"
        />
      </label>
      <label>
        Role
        <select name="role" defaultValue="EMPLOYEE">
          <option>OWNER</option>
          <option>MANAGER</option>
          <option>EMPLOYEE</option>
        </select>
      </label>
      <button className="gold">Member saved</button>
    </form>
  );
}
