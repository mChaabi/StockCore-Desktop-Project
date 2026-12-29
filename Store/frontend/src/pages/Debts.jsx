import { useState } from "react";
import { money, methods, date } from "../api";
import { Table } from "../Ui";

export default function Debts({ sales, openInvoice }) {
  const [q, setQ] = useState("");
  const digits = (v) =>
    (v || "").replace(/\D/g, "").replace(/^(00212|212|0)/, "");
  const text = q.trim().toLowerCase();
  const byPhone = /^[+\d\s-]+$/.test(text);
  const list = sales.filter(
    (s) =>
      ["DEPOSIT", "CREDIT"].includes(s.payment) &&
      (!text ||
        (byPhone
          ? digits(s.client_phone).includes(digits(text))
          : (s.client_name || "").toLowerCase().includes(text))),
  );
  const owed =
    list.reduce((t, s) => t + Math.round((s.total - s.paid) * 100), 0) / 100;

  return (
    <>
      <div className="toolbar">
        <input
          placeholder="Search name or phone"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <b>Total owed: {money(owed)}</b>
      </div>
      <Table
        headers={[
          "Client",
          "Phone",
          "Type",
          "Date",
          "Total",
          "Paid",
          "Rest",
          "Actions",
        ]}
      >
        {list.map((s) => (
          <tr key={s.id}>
            <td>{s.client_name}</td>
            <td>{s.client_phone || "—"}</td>
            <td>{methods[s.payment]}</td>
            <td>{date(s.created)}</td>
            <td>{money(s.total)}</td>
            <td>{money(s.paid)}</td>
            <td className="warn">{money(s.total - s.paid)}</td>
            <td>
              <button onClick={() => openInvoice(s.id)}>Collect</button>
            </td>
          </tr>
        ))}
      </Table>
    </>
  );
}
