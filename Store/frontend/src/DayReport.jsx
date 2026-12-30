import { useState, useEffect } from "react";
import { api, money, methods } from "./api";
import { Table } from "./Ui";

export default function DayReport({ day, back }) {
  const [report, setReport] = useState(), [error, setError] = useState("");
  useEffect(() => {
    api("reports/day?date=" + day).then(setReport).catch((e) => setError(e.message));
  }, [day]);
  if (!report) return <p>{error || "Loading…"}</p>;

  const sold = report.lines.filter((l) => ["CASH", "CARD", "DEPOSIT", "CREDIT"].includes(l.payment));
  const pieces = sold.reduce((n, l) => n + l.qty, 0);
  const total = sold.reduce((n, l) => n + Math.round(l.price * 100) * l.qty, 0) / 100;
  const time = (d) => new Date(d).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });

  return (
    <section className="ticket">
      <h2>Daily sales report · {day}</h2>
      <p>Pieces: {pieces} · Sales value: {money(total)} · Money received: {money(report.received)}</p>
      <Table
        all
        headers={["No.", "Time", "Seller", "Client", "Product", "Size", "Color", "Qty", "Price", "Total", "Status"]}
      >
        {report.lines.map((l, i) => (
          <tr key={i}>
            <td>#{l.id}</td>
            <td>{time(l.created)}</td>
            <td>{l.sold_by || "—"}</td>
            <td>{l.client_name || "—"}</td>
            <td>{l.sku} {l.name}</td>
            <td>{l.size_label}</td>
            <td>{l.color}</td>
            <td>{l.qty}</td>
            <td>{money(l.price)}</td>
            <td>{money(l.price * l.qty)}</td>
            <td>{methods[l.payment]}</td>
          </tr>
        ))}
      </Table>
      <footer>
        <button onClick={back}>Back</button>
        <button className="gold" onClick={() => window.print()}>Save as PDF</button>
      </footer>
    </section>
  );
}