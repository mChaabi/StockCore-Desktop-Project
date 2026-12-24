import { useState } from "react";
import { api, date, money, methods } from "../api";
import { Table } from "../Ui";

export default function Sales({ sales, run, role }) {
  const [detail, set] = useState(),
    [error, fail] = useState(""),
    [filter, choose] = useState("");

  async function show(s) {
    try {
      fail("");
      set({ ...s, lines: await api("sales/" + s.id) });
    } catch (e) {
      fail(e.message);
    }
  }

  function finish(s, m) {
    if (
      !confirm(
        (m
          ? "Record payment of " + money(s.total) + " by " + methods[m]
          : "Cancel order") +
          " #" +
          s.id +
          "?",
      )
    )
      return;
    run(
      () =>
        m
          ? api("sales/" + s.id + "/pay", { method: m })
          : api("sales/" + s.id + "/cancel", {}),
      m ? "Sale recorded" : "Order cancelled",
      () => set(null),
    );
  }

  function refund(s) {
    if (!confirm("Return sale #" + s.id + " (" + money(s.total) + ")?")) return;
    run(() => api("sales/" + s.id + "/return", {}), "Sale returned");
  }

  if (detail)
    return (
      <section className="ticket">
        <h2>Veloura · #{detail.id}</h2>
        <p>
          {date(detail.created)} · {methods[detail.payment]}
        </p>
        {detail.lines.map((l) => (
          <article key={l.variant_id}>
            {l.label}
            <div className="toolbar">
              {l.qty} × {money(l.price)}
              <b>{money(l.price * l.qty)}</b>
            </div>
          </article>
        ))}
        <h2>Total {money(detail.total)}</h2>
        <footer>
          <button onClick={() => set(null)}>Back</button>
          <button className="gold" onClick={() => window.print()}>
            Print
          </button>
        </footer>
      </section>
    );

  return (
    <>
      {error && <p>{error}</p>}
      <div className="toolbar">
        <select value={filter} onChange={(e) => choose(e.target.value)}>
          <option value="">All statuses</option>
          {Object.entries(methods).map(([key, m]) => (
            <option key={key} value={key}>
              {m}
            </option>
          ))}
        </select>
      </div>
      <Table headers={["No.", "Creation date", "Payment", "Total", "Actions"]}>
        {sales
          .filter((s) => !filter || s.payment === filter)
          .map((s) => (
            <tr key={s.id}>
              <td>#{s.id}</td>
              <td>{date(s.created)}</td>
              <td>{methods[s.payment]}</td>
              <td>{money(s.total)}</td>
              <td>
                {role === "ADMIN" && ["CASH", "CARD"].includes(s.payment) && (
                  <button onClick={() => refund(s)}>Return</button>
                )}
                <button onClick={() => show(s)}>Details</button>{" "}
                {s.payment === "PENDING" && (
                  <>
                    {["CASH", "CARD"].map((m) => (
                      <button key={m} onClick={() => finish(s, m)}>
                        {methods[m]}
                      </button>
                    ))}
                    {role === "ADMIN" && (
                      <button onClick={() => finish(s)}>Cancel</button>
                    )}
                  </>
                )}
              </td>
            </tr>
          ))}
      </Table>
    </>
  );
}