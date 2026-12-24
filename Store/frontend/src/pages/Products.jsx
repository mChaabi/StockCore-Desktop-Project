import { useState } from "react";
import { api, values, money } from "../api";
import { Product, SearchBox, matches, Table, VariantFields } from "../Ui";
export default function Products({ categories, products, run, go }) {
  const [p, set] = useState(null),
    [rows, change] = useState([0]),
    [q, search] = useState(""),
    [cat, filter] = useState("");
  function save(e) {
    const f = values(e),
      data = new FormData(e.currentTarget);
    const variants = rows.map((_, i) =>
      Object.fromEntries(
        ["size", "color", "colorHex", "stock"].map((k) => [
          k,
          data.getAll(k)[i],
        ]),
      ),
    );
    const body = {
      name: f.name,
      sku: f.sku,
      categoryId: f.categoryId,
      price: f.price,
      description: f.description,
      imageUrl: f.imageUrl,
      active: !!f.active,
      variants: p.id ? [] : variants,
    };
    run(
      () =>
        api("products" + (p.id ? "/" + p.id : ""), body, p.id ? "PUT" : "POST"),
      "Product saved",
      () => set(null),
    );
  }
  if (p)
    return (
      <form onSubmit={save}>
        <h2>{p.id ? "Edit product" : "New product"}</h2>
        <div className="grid">
          <label>
            Name
            <input name="name" required maxLength="120" defaultValue={p.name} />
          </label>
          <label>
            SKU
            <input name="sku" required maxLength="60" defaultValue={p.sku} />
          </label>
          <label>
            Price (USD)
            <input
              name="price"
              required
              type="number"
              step="0.01"
              min="0"
              defaultValue={p.price}
            />
          </label>
          <label>
            Category
            <select
              name="categoryId"
              required
              defaultValue={p.category_id || ""}
            >
              <option value="">Select…</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Image (URL or /uploads/…)
            <input
              name="imageUrl"
              defaultValue={p.image_url}
              maxLength="2048"
            />
          </label>
          <label>
            Description
            <input
              name="description"
              defaultValue={p.description}
              maxLength="2000"
            />
          </label>
        </div>
        <p>
          <input
            type="checkbox"
            name="active"
            defaultChecked={p.active ?? true}
          />{" "}
          Available at checkout
        </p>
        {p.id ? (
          <p>Manage variants and stock in Inventory.</p>
        ) : (
          <>
            {rows.map((k) => (
              <VariantFields
                key={k}
                remove={
                  rows.length > 1
                    ? () => change(rows.filter((i) => i !== k))
                    : null
                }
              />
            ))}
            <button
              type="button"
              onClick={() => change([...rows, Math.max(...rows) + 1])}
            >
              + Add variant
            </button>
          </>
        )}
        <footer>
          <button type="button" onClick={() => set(null)}>
            Cancel
          </button>
          <button className="gold">Save product</button>
        </footer>
      </form>
    );
  return (
    <>
      <div className="toolbar">
        <SearchBox q={q} set={search} />
        <select value={cat} onChange={(e) => filter(e.target.value)}>
          <option value="">All categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <button
          className="gold"
          onClick={() => {
            if (!categories.length) return go(2);
            change([0]);
            set({});
          }}
        >
          {categories.length ? "+ New product" : "Create first category"}
        </button>
      </div>
      <Table
        headers={[
          "Product",
          "Category",
          "Price",
          "Stock",
          "Status",
          "Actions",
        ]}
      >
        {products
          .filter((x) => matches(x, q) && (!cat || +cat === x.category_id))
          .map((x) => (
            <tr key={x.id}>
              <td>
                <Product p={x} />
              </td>
              <td>{x.category_name}</td>
              <td>{money(x.price)}</td>
              <td className={x.stock_qty <= 5 ? "warn" : "ok"}>
                {x.stock_qty}
              </td>
              <td>{x.active ? "Active" : "Archived"}</td>
              <td>
                <button onClick={() => set(x)}>Edit</button>
              </td>
            </tr>
          ))}
      </Table>
    </>
  );
}
