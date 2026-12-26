import { useState } from "react";
import { api, values, money } from "../api";
import { Product, SearchBox, matches, Table, VariantFields } from "../Ui";
import { download } from "../csv";
export default function Products({ categories, products, run, go }) {
  const [msg, setMsg] = useState("");
  const [noSize, setNoSize] = useState(false);
  const [p, set] = useState(null),
    [rows, change] = useState([0]),
    [q, search] = useState(""),
    [cat, filter] = useState("");

  const [note, setNote] = useState("");

  function exportCsv() {
    download("stock.csv", [
      [
        "reference",
        "name",
        "category",
        "size",
        "color",
        "price",
        "stock",
        "out",
        "remaining",
      ],
      ...variants.map((v) => [
        v.sku,
        v.name,
        v.category_name,
        v.size_label,
        v.color,
        v.price,
        v.stock,
        "",
        "",
      ]),
    ]);
  }

  async function importCsv(e) {
    const input = e.target;
    const file = input.files[0];
    input.value = "";
    if (!file) return;
    if (!cat) return setNote("Choose a category in the list first.");
    const lines = (await file.text())
      .replace(/^\uFEFF/, "")
      .split(/\r?\n/)
      .filter(Boolean);
    const sep = lines[0].includes(";") ? ";" : ",";
    const [head, ...data] = lines.map((l) => l.split(sep).map((c) => c.trim()));
    const at = (row, key) => row[head.indexOf(key)];
    const known = new Set(products.map((x) => x.sku.toUpperCase()));
    const todo = data.filter(
      (r) => at(r, "reference") && !known.has(at(r, "reference").toUpperCase()),
    );
    if (!confirm("Import " + todo.length + " new products?")) return;
    run(
      async () => {
        for (const r of todo)
          await api("products", {
            name: at(r, "name"),
            sku: at(r, "reference"),
            categoryId: cat,
            price: at(r, "price") || 0,
            description: "",
            imageUrl: "",
            active: true,
            variants: [
              {
                size: "One size",
                color: "Mixed",
                colorHex: "#232323",
                stock: Number(at(r, "stock")) || 0,
              },
            ],
          });
      },
      "Import finished",
      () => setNote(todo.length + " products imported."),
    );
  }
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
  async function upload(e) {
    const input = e.target;
    if (!input.files[0]) return;
    const data = new FormData();
    data.append("file", input.files[0]);
    setMsg("Uploading…");
    const r = await fetch("/api/admin/upload", { method: "POST", body: data });
    const result = await r.json().catch(() => null);
    if (!r.ok) return setMsg(result?.message || "Upload failed (max 5 MB).");
    input.form.elements.imageUrl.value = result.url;
    setMsg("Image ready. Click Save product.");
  }
  function fillSizes(e) {
    const count = {};
    for (const s of e.target.form.elements.sizes.value
      .split(/[^0-9A-Za-z.]+/)
      .filter(Boolean))
      count[s] = (count[s] || 0) + 1;
    const list = Object.entries(count);
    if (list.length)
      change(
        list.map(([size, stock], i) => ({ id: Date.now() + i, size, stock })),
      );
  }
  if (p)
    return (
      <form onSubmit={save}>
        <button onClick={exportCsv}>Export CSV</button>
        <label>
          Import CSV
          <input type="file" accept=".csv" onChange={importCsv} />
        </label>
        <small>{note}</small>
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
            Upload photo
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={upload}
            />
            <small>{msg}</small>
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
            <div className="row">
              <p>
                <input
                  type="checkbox"
                  checked={noSize}
                  onChange={(e) => setNoSize(e.target.checked)}
                />{" "}
                This product has no size (bag, accessory)
              </p>
              <label>
                Quick sizes
                <input
                  name="sizes"
                  placeholder="36,37,37,38"
                  onKeyDown={(e) => e.key === "Enter" && e.preventDefault()}
                />
              </label>
              <button type="button" onClick={fillSizes}>
                Generate
              </button>
            </div>
            {rows.map((row) => (
              <VariantFields
                noSize={noSize}
                key={row.id}
                size={row.size}
                stock={row.stock}
                remove={
                  rows.length > 1
                    ? () => change(rows.filter((r) => r.id !== row.id))
                    : null
                }
              />
            ))}
            <button
              type="button"
              onClick={() => change([...rows, { id: Date.now() }])}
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
            change([{ id: 0 }]);
            set({});
          }}
        >
          {categories.length ? "+ New product" : "Create first category"}
        </button>
      </div>
      <Table
        headers={["Product", "Category", "Price", "Stock", "Status", "Actions"]}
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
