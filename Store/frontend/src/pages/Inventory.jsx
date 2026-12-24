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
      "Inventory updated",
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
          <h2>{adding ? "New variant" : label(item)}</h2>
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
                <option value="1">Stock in</option>
                <option value="-1">Stock out</option>
              </select>
              <label>
                Units
                <input
                  name="qty"
                  type="number"
                  min="1"
                  max="1000000"
                  required
                />
              </label>
              <label>
                Reason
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
              Cancel
            </button>
            <button className="gold">Save</button>
          </footer>
        </form>
      ) : (
        <div className="toolbar">
          <SearchBox q={q} set={search} />
          <button
            className="gold"
            onClick={() => (products.length ? add(true) : go(1))}
          >
            {products.length ? "+ New variant" : "Create product"}
          </button>
        </div>
      )}
      <Table
        headers={["Product", "Size", "Color", "Stock", "Actions"]}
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
                  Adjust
                </button>
              </td>
            </tr>
          ))}
      </Table>
      <h2>Movements</h2>
      <Table headers={["Date", "Variant", "Reason", "Change", "Balance"]}>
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
