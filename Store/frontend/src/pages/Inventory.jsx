import { useState } from "react";
import { api, values, date, label } from "../api";
import { Table, SearchBox, matches, VariantFields } from "../Ui";

export default function Inventory({ variants, movements, products, run, go }) {
  const [q, search] = useState("");
  const [tab, setTab] = useState("stock"); // "stock" | "movements"
  const [variantFilter, setVariantFilter] = useState(null);
  const [item, select] = useState(null);
  const [adding, add] = useState(false);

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

  const filteredMovements = movements.filter((m) => {
    if (!byId.has(m.variant_id)) return false;
    if (variantFilter && m.variant_id !== variantFilter.id) return false;
    return matches(byId.get(m.variant_id), q);
  });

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
          <div className="row">
            <button
              type="button"
              className={tab === "stock" ? "gold" : ""}
              onClick={() => setTab("stock")}
            >
              Stock ({variants.length})
            </button>
            <button
              type="button"
              className={tab === "movements" ? "gold" : ""}
              onClick={() => setTab("movements")}
            >
              Movements ({movements.length})
            </button>
          </div>
          <SearchBox q={q} set={search} />
          <button
            className="gold"
            onClick={() => (products.length ? add(true) : go(1))}
          >
            {products.length ? "+ New variant" : "Create product"}
          </button>
        </div>
      )}

      {tab === "stock" ? (
        <Table headers={["Product", "Size", "Color", "Stock", "Actions"]}>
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
                <td className="row">
                  <button
                    type="button"
                    onClick={() => {
                      add(false);
                      select(v);
                      window.scrollTo(0, 0);
                    }}
                  >
                    Adjust
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setVariantFilter(v);
                      setTab("movements");
                    }}
                  >
                    History
                  </button>
                </td>
              </tr>
            ))}
        </Table>
      ) : (
        <>
          {variantFilter && (
            <div className="notice">
              Filtered by: <strong>{label(variantFilter)}</strong>
              <button type="button" onClick={() => setVariantFilter(null)}>
                All movements
              </button>
            </div>
          )}
          <Table headers={["Date", "Variant", "Reason", "Change", "Balance"]}>
            {filteredMovements.map((m) => (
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
      )}
    </>
  );
}