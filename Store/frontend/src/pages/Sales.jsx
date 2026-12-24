import { useState } from "react";
import { api, date, money, methods } from "../api";
import { Table } from "../Ui";
export default function Sales({ sales, run }) {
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
          ? "¿Registrar cobro de " + money(s.total) + " en " + methods[m]
          : "¿Cancelar pedido") +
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
      m ? "Venta registrada" : "Pedido cancelado",
      () => set(null),
    );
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
          <button onClick={() => set(null)}>Volver</button>
          <button className="gold" onClick={() => window.print()}>
            Imprimir
          </button>
        </footer>
      </section>
    );
  return (
    <>
      {error && <p>{error}</p>}
      <div className="toolbar">
        <select value={filter} onChange={(e) => choose(e.target.value)}>
          <option value="">Todos los estados</option>
          {Object.entries(methods).map(([key, m]) => (
            <option key={key} value={key}>
              {m}
            </option>
          ))}
        </select>
      </div>
      <Table
        headers={["N.º", "Fecha de creación", "Pago", "Total", "Acciones"]}
      >
        {sales
          .filter((s) => !filter || s.payment === filter)
          .map((s) => (
            <tr key={s.id}>
              <td>#{s.id}</td>
              <td>{date(s.created)}</td>
              <td>{methods[s.payment]}</td>
              <td>{money(s.total)}</td>
              <td>
                <button onClick={() => show(s)}>Detalle</button>{" "}
                {s.payment === "PENDING" && (
                  <>
                    {["CASH", "CARD"].map((m) => (
                      <button key={m} onClick={() => finish(s, m)}>
                        {methods[m]}
                      </button>
                    ))}
                    <button onClick={() => finish(s)}>Cancelar</button>
                  </>
                )}
              </td>
            </tr>
          ))}
      </Table>
    </>
  );
}
