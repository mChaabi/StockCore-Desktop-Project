import { useState, useEffect } from "react";
import { api, values } from "../api";
import { Table } from "../Ui";

export default function Users({ run }) {
  const [users, setUsers] = useState([]);
  const load = () => api("users").then(setUsers).catch(() => setUsers([]));
  useEffect(() => {
    load();
  }, []);

  function save(e) {
    const body = values(e),
      form = e.currentTarget;
    run(() => api("users", body), "Member saved", () => {
      form.reset();
      load();
    });
  }

  return (
    <>
      <form onSubmit={save} className="row">
        <label>Username<input name="username" required maxLength="50" /></label>
        <label>Password<input name="password" type="password" required minLength="8" maxLength="72" /></label>
        <label>Role
          <select name="role" defaultValue="EMPLOYEE">
            <option>OWNER</option><option>MANAGER</option><option>EMPLOYEE</option>
          </select>
        </label>
        <button className="gold">Save member</button>
      </form>
      <Table headers={["Name", "Role"]}>
        {users.map((u) => (
          <tr key={u.username}>
            <td>{u.username}</td>
            <td>{u.role}</td>
          </tr>
        ))}
      </Table>
    </>
  );
}