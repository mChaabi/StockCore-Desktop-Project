import { useState, useEffect } from "react";
import { api, values, money, date } from "../api";
import { Table } from "../Ui";
import { ask } from "../confirm";

export default function Expenses({ run, role }) {
  const [rows, setRows] = useState([]), [day, setDay] = useState("");
  const load = () => api("expenses").then(setRows).catch(() => setRows([]));
  useEffect(() => {
    load();
  }, []);

  const list = rows.filter((r) => !day || new Date(r.created).toLocaleDateString("en-CA") === day);
  const sum = (d) => list.filter((r) => r.direction === d && !r.cancelled_by)
    .reduce((t, r) => t + Math.round(r.amount * 100), 0) / 100;

  function save(e) {
    const body = values(e), form = e.currentTarget;
    run(() => api("expenses", body), "Saved", () => {
      form.reset();
      load();
    });
  }

  return (
    <>
      <form onSubmit={save} className="row">
        <label>Person<input name="person" required maxLength="100" /></label>
        <label>Type
          <select name="direction">
            <option value="OUT">Money out</option>
            <option value="IN">Money in</option>
          </select>
        </label>
        <label>Amount (DH)<input name="amount" type="number" min="0.01" step="0.01" required /></label>
        <label>Reason<input name="reason" required maxLength="200" /></label>
        <button className="gold">Save</button>
      </form>
      <div className="toolbar">
        <input type="date" value={day} onChange={(e) => setDay(e.target.value)} />
        <b>Out: {money(sum("OUT"))} · In: {money(sum("IN"))}</b>
      </div>
      <Table headers={["Person", "Amount", "Reason", "Date and time", "Recorded by", "Action"]}>
        {list.map((r) => (
          <tr key={r.id}>
            <td>{r.person}</td>
            <td className={r.direction === "OUT" ? "warn" : "ok"}>
              {r.direction === "OUT" ? "−" : "+"}{money(r.amount)}
            </td>
            <td>{r.reason}</td>
            <td>{date(r.created)}</td>
            <td>{r.recorded_by}</td>
            <td>
              {r.cancelled_by ? "Cancelled by " + r.cancelled_by : role !== "EMPLOYEE" && (
                <button onClick={async () => (await ask("Cancel this entry?")) &&
                  run(() => api("expenses/" + r.id + "/cancel", {}), "Entry cancelled", load)}>
                  Cancel
                </button>
              )}
            </td>
          </tr>
        ))}
      </Table>
    </>
  );
}