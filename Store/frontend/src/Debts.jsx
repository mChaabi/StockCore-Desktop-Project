import { useState } from "react";
import { money, methods, date } from "../api";
import { Table } from "../Ui";

export default function Debts({ sales, openInvoice }) {
  const [q, setQ] = useState("");
  const list = sales.filter(
    (s) => ["DEPOSIT", "CREDIT"].includes(s.payment) &&
      ((s.client_name || "") + " " + (s.client_phone || "")).toLowerCase().includes(q.toLowerCase()),
  );
  const owed = list.reduce((t, s) => t + Math.round((s.total - s.paid) * 100), 0) / 100;

  return (
    <>
      <div className="toolbar">
        <input placeholder="Search name or phone" value={q} onChange={(e) => setQ(e.target.value)} />
        <b>Total owed: {money(owed)}</b>
      </div>
      <Table headers={["Client", "Phone", "Type", "Date", "Total", "Paid", "Rest", "Actions"]}>
        {list.map((s) => (
          <tr key={s.id}>
            <td>{s.client_name}</td>
            <td>{s.client_phone || "—"}</td>
            <td>{methods[s.payment]}</td>
            <td>{date(s.created)}</td>
            <td>{money(s.total)}</td>
            <td>{money(s.paid)}</td>
            <td className="warn">{money(s.total - s.paid)}</td>
            <td><button onClick={() => openInvoice(s.id)}>Collect</button></td>
          </tr>
        ))}
      </Table>
    </>
  );
}