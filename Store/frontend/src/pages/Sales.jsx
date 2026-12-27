import { useState, useEffect } from "react";
import { api, date, money, methods } from "../api";
import { Table } from "../Ui";
import DayReport from "../DayReport";
import SendWhatsApp from "../SendWhatsApp";

const isPaid = (s) => ["CASH", "CARD"].includes(s.payment);

export default function Sales({
  sales,
  run,
  role,
  invoiceId,
  setInvoiceId,
  store,
}) {
  const [amount, setAmount] = useState("");
  const [report, setReport] = useState("");
  const [detail, setDetail] = useState(),
    [error, setError] = useState(""),
    [person, setPerson] = useState(""),
    [day, setDay] = useState("");
  const boss = role !== "EMPLOYEE";
  const people = [...new Set(sales.map((s) => s.sold_by).filter(Boolean))];
  const list = sales.filter(
    (s) =>
      (!person || s.sold_by === person) &&
      (!day || new Date(s.created).toLocaleDateString("en-CA") === day),
  );
  const summary = {};
  for (const s of list.filter(isPaid)) {
    const row = (summary[s.sold_by || "Unknown"] ??= { count: 0, cents: 0 });
    row.count++;
    row.cents += Math.round(s.total * 100);
  }

  async function show(s) {
    try {
      setError("");
      setDetail({ ...s, lines: await api("sales/" + s.id) });
    } catch (e) {
      setError(e.message);
    }
  }

  function act(s, path, body, question, success) {
    if (confirm(question + " #" + s.id + " (" + money(s.total) + ")?"))
      run(() => api("sales/" + s.id + "/" + path, body), success);
  }

  useEffect(() => {
    if (invoiceId == null) return;
    const sale = sales.find((s) => s.id === invoiceId);
    if (sale) {
      show(sale);
      setInvoiceId?.(null);
    }
  }, [sales, invoiceId, setInvoiceId]);
  if (report) return <DayReport day={report} back={() => setReport("")} />;

  if (detail)
    return (
      <section className="ticket">
        <h2>Veloura · #{detail.id}</h2>
        <p>Status: {methods[detail.payment]}</p>
        <p>
          Sold by {detail.sold_by || "—"} on {date(detail.created)}
        </p>
        {detail.paid_by && ["CASH", "CARD"].includes(detail.payment) && (
          <p>
            Paid to {detail.paid_by} on {date(detail.paid_at)}
          </p>
        )}
        {detail.closed_by && (
          <p>
            {methods[detail.payment]} by {detail.closed_by} on{" "}
            {date(detail.closed_at)}
          </p>
        )}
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
        {detail.client_name && (
          <p>
            Client: {detail.client_name} {detail.client_phone}
          </p>
        )}
        {["DEPOSIT", "CREDIT"].includes(detail.payment) && (
          <>
            <p>
              Paid: {money(detail.paid)} · Rest:{" "}
              {money(detail.total - detail.paid)}
            </p>
            <footer>
              <input
                type="number"
                placeholder="Amount"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
              {["CASH", "CARD"].map((m) => (
                <button
                  key={m}
                  onClick={() =>
                    run(
                      () =>
                        api("sales/" + detail.id + "/collect", {
                          amount,
                          method: m,
                        }),
                      "Payment received",
                      () => {
                        setAmount("");
                        setDetail();
                      },
                    )
                  }
                >
                  Collect {methods[m]}
                </button>
              ))}
            </footer>
          </>
        )}
        <SendWhatsApp sale={detail} store={store} />
        <footer>
          <button onClick={() => setDetail()}>Back</button>
          <button className="gold" onClick={() => window.print()}>
            Print
          </button>
        </footer>
      </section>
    );

  return (
    <>
      {error && <p className="warn">{error}</p>}
      <div className="toolbar">
        <select value={person} onChange={(e) => setPerson(e.target.value)}>
          <option value="">All people</option>
          {people.map((p) => (
            <option key={p}>{p}</option>
          ))}
        </select>
        <input
          type="date"
          value={day}
          onChange={(e) => setDay(e.target.value)}
        />
        <button
          onClick={() =>
            setReport(day || new Date().toLocaleDateString("en-CA"))
          }
        >
          Daily report
        </button>
      </div>
      {boss && (
        <Table headers={["Person", "Paid sales", "Total"]}>
          {Object.entries(summary).map(([name, r]) => (
            <tr key={name}>
              <td>{name}</td>
              <td>{r.count}</td>
              <td>{money(r.cents / 100)}</td>
            </tr>
          ))}
        </Table>
      )}
      <Table headers={["No.", "Date", "Sold by", "Status", "Total", "Actions"]}>
        {list.map((s) => (
          <tr key={s.id}>
            <td>#{s.id}</td>
            <td>{date(s.created)}</td>
            <td>{s.sold_by || "—"}</td>
            <td>{methods[s.payment]}</td>
            <td>{money(s.total)}</td>
            <td>
              <button onClick={() => show(s)}>Details</button>
              {s.payment === "PENDING" &&
                ["CASH", "CARD"].map((m) => (
                  <button
                    key={m}
                    onClick={() =>
                      act(
                        s,
                        "pay",
                        { method: m },
                        "Collect " + methods[m] + " for",
                        "Sale recorded",
                      )
                    }
                  >
                    {methods[m]}
                  </button>
                ))}
              {boss && s.payment === "PENDING" && (
                <button
                  onClick={() =>
                    act(s, "cancel", {}, "Cancel order", "Order cancelled")
                  }
                >
                  Cancel
                </button>
              )}
              {boss &&
                (isPaid(s) || ["DEPOSIT", "CREDIT"].includes(s.payment)) && (
                  <button
                    onClick={() =>
                      act(s, "return", {}, "Return sale", "Sale returned")
                    }
                  >
                    Return
                  </button>
                )}
            </td>
          </tr>
        ))}
      </Table>
    </>
  );
}