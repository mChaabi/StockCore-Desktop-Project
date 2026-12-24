import { useState } from "react";
import { api, values, date, label } from "../api";
import { Table, SearchBox, matches, VariantFields } from "../Ui";
export default function Inventory({ variants, movements, products, run, go }) {
  const [q, search] = useState(""),
    [item, select] = useState(null),
    [adding, add] = useState(false);
  const byId = new Map(variants.map((v) => [v.id, v]));
  function save(e) {
    const f = values(e);
    run(
      () =>
        adding
          ? api("products/" + f.product + "/variants", f)
          : api("movements", {
              variantId: item.id,
              delta: Number(f.qty) * Number(f.sign),
              reason: f.reason,
            }),
      "Inventario actualizado",
      () => {
        select(null);
        add(false);
      },
    );
  }
  return (
    <>
      {item || adding ? (
        <form onSubmit={save}>
          <h2>{adding ? "Nueva variante" : label(item)}</h2>
          {adding ? (
            <>
              <select name="product">
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.sku} · {p.name}
                  </option>
                ))}
              </select>
              <VariantFields />
            </>
          ) : (
            <div className="row">
              <select name="sign">
                <option value="1">Entrada</option>
                <option value="-1">Salida</option>
              </select>
              <label>
                Unidades
                <input
                  name="qty"
                  type="number"
                  min="1"
                  max="1000000"
                  required
                />
              </label>
              <label>
                Motivo
                <input name="reason" required maxLength="200" />
              </label>
            </div>
          )}
          <footer>
            <button
              type="button"
              onClick={() => {
                add(false);
                select(null);
              }}
            >
              Cancelar
            </button>
            <button className="gold">Guardar</button>
          </footer>
        </form>
      ) : (
        <div className="toolbar">
          <SearchBox q={q} set={search} />
          <button
            className="gold"
            onClick={() => (products.length ? add(true) : go(1))}
          >
            {products.length ? "+ Nueva variante" : "Crear producto"}
          </button>
        </div>
      )}
      <Table
        headers={["Producto", "Talla", "Color", "Existencias", "Acciones"]}
      >
        {variants
          .filter((v) => matches(v, q))
          .map((v) => (
            <tr key={v.id}>
              <td>
                {v.name}
                <small>{v.sku}</small>
              </td>
              <td>{v.size_label}</td>
              <td>
                <i style={{ background: v.hex }} />
                {v.color}
              </td>
              <td className={v.stock <= 5 ? "warn" : "ok"}>{v.stock}</td>
              <td>
                <button
                  onClick={() => {
                    add(false);
                    select(v);
                    window.scrollTo(0, 0);
                  }}
                >
                  Ajustar
                </button>
              </td>
            </tr>
          ))}
      </Table>
      <h2>Movimientos</h2>
      <Table headers={["Fecha", "Variante", "Motivo", "Cambio", "Saldo"]}>
        {movements
          .filter(
            (m) => byId.has(m.variant_id) && matches(byId.get(m.variant_id), q),
          )
          .map((m) => (
            <tr key={m.id}>
              <td>{date(m.created)}</td>
              <td>{label(byId.get(m.variant_id))}</td>
              <td>
                {m.reason} {m.sale_id && "#" + m.sale_id}
              </td>
              <td className={m.delta > 0 ? "ok" : "warn"}>
                {m.delta > 0 ? "+" : ""}
                {m.delta}
              </td>
              <td>{m.balance}</td>
            </tr>
          ))}
      </Table>
    </>
  );
}
