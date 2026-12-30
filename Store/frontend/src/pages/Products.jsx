import { useState, useRef } from "react";
import { Download, Upload, FileDown } from "lucide-react";
import { api, values, money } from "../api";
import { Product, SearchBox, matches, Table, VariantFields } from "../Ui";
import { download } from "../csv";
import { exportRevisionPdf } from "../pdfExport";
import { ask } from "../Confirm";

export default function Products({ categories, products, run, go, store }) {
  const [msg, setMsg] = useState("");
  const [noSize, setNoSize] = useState(false);
  const [p, set] = useState(null),
    [rows, change] = useState([0]),
    [q, search] = useState(""),
    [cat, filter] = useState("");
  const [note, setNote] = useState("");
  const fileInputRef = useRef(null);

  function exportPdf() {
    const visible = products.filter(
      (x) => matches(x, q) && (!cat || +cat === x.category_id),
    );
    const categoryName = categories.find(
      (c) => String(c.id) === String(cat),
    )?.name;
    exportRevisionPdf({ items: visible, store, categoryName });
  }

  async function copyToOtherStore() {
    if (!cat) return setNote("Choose the bags category first.");
    const other = store === "tetouan" ? "martil" : "tetouan";
    const categoryName = categories.find((c) => c.id === +cat).name;
    const mine = products.filter((p) => p.category_id === +cat);
    if (!(await ask("Copy " + mine.length + " products to " + other + "?")))
      return;
    const use = (name) => api("/api/auth/store?name=" + name, {});

    run(async () => {
      try {
        await use(other);
        const find = async () =>
          (await api("categories")).find(
            (c) => c.name.toLowerCase() === categoryName.toLowerCase(),
          );
        if (!(await find()))
          await api("categories", { name: categoryName, description: "" });
        const target = await find();
        const theirs = new Map(
          (await api("products")).map((p) => [p.sku.toUpperCase(), p]),
        );
        for (const p of mine) {
          const old = theirs.get(p.sku.toUpperCase());
          await api(
            "products" + (old ? "/" + old.id : ""),
            {
              name: p.name,
              sku: p.sku,
              price: p.price > 0 || !old ? p.price : old.price,
              description: p.description || "",
              imageUrl: p.image_url || old?.image_url || "",
              categoryId: old ? old.category_id : target.id,
              active: old ? old.active : p.active,
              variants: old
                ? []
                : (variants || [])
                    .filter((v) => v.product_id === p.id)
                    .map((v) => ({
                      size: v.size_label,
                      color: v.color,
                      colorHex: v.hex,
                      stock: 0,
                    })),
            },
            old ? "PUT" : "POST",
          );
        }
      } finally {
        await use(store);
      }
    }, "Products copied. Stock was not changed.");
  }

  function exportCsv() {
    const visible = products.filter(
      (x) => matches(x, q) && (!cat || +cat === x.category_id),
    );
    download("products.csv", [
      [
        "reference",
        "name",
        "category",
        "price",
        "stock",
        "description",
        "imageUrl",
        "active",
      ],
      ...visible.map((x) => [
        x.sku,
        x.name,
        x.category_name || "",
        x.price ?? 0,
        x.stock_qty ?? 0,
        x.description || "",
        x.image_url || "",
        x.active ? "true" : "false",
      ]),
    ]);
  }

  async function importCsv(e) {
    const input = e.target;
    const file = input.files?.[0];
    input.value = "";
    if (!file) return;

    const text = (await file.text()).replace(/^\uFEFF/, "");
    const lines = text.split(/\r?\n/).filter((l) => l.trim());
    if (lines.length < 2) return setNote("CSV file is empty.");

    const sep = lines[0].includes(";") ? ";" : ",";
    const head = lines[0].split(sep).map((c) => c.trim().toLowerCase());
    const data = lines.slice(1).map((l) => l.split(sep).map((c) => c.trim()));

    const idx = (...keys) => {
      for (const k of keys) {
        const i = head.indexOf(k.toLowerCase());
        if (i !== -1) return i;
      }
      return -1;
    };

    const iRef = idx("reference", "sku", "code");
    const iName = idx("name", "title");
    const iPrice = idx("price", "prix");
    const iDesc = idx("description", "desc");
    const iImg = idx("imageurl", "image_url", "image");
    const iCat = idx("category", "categorie");
    const iStock = idx("stock", "qty", "total pieces");
    const iActive = idx("active");

    if (iRef === -1) {
      return setNote("CSV must include a 'reference' or 'sku' column.");
    }

    const catByName = new Map(
      categories.map((c) => [c.name.trim().toLowerCase(), c.id]),
    );
    const bySku = new Map(
      products.map((x) => [
        String(x.sku || "")
          .trim()
          .toUpperCase(),
        x,
      ]),
    );

    const rowsToProcess = data.filter((r) => r[iRef]);
    if (!rowsToProcess.length) return setNote("No valid rows found.");

    const updates = rowsToProcess.filter((r) =>
      bySku.has(r[iRef].toUpperCase()),
    ).length;
    const creates = rowsToProcess.length - updates;

    if (
      !(await ask(
        `Import CSV: ${updates} product(s) to update, ${creates} new product(s) to create. Continue?`,
      ))
    ) {
      return;
    }

    run(
      async () => {
        for (const r of rowsToProcess) {
          const sku = r[iRef];
          const existing = bySku.get(sku.toUpperCase());

          const catFromRow =
            iCat !== -1 ? catByName.get((r[iCat] || "").toLowerCase()) : null;
          const categoryId =
            catFromRow || existing?.category_id || cat || categories[0]?.id;

          if (!categoryId) {
            throw new Error(
              `Select a category first or add a 'category' column for ${sku}.`,
            );
          }

          const price =
            iPrice !== -1 && r[iPrice] !== ""
              ? Number(String(r[iPrice]).replace(",", "."))
              : (existing?.price ?? 0);

          const description =
            iDesc !== -1 && r[iDesc] !== ""
              ? r[iDesc]
              : (existing?.description ?? "");

          const imageUrl =
            iImg !== -1 && r[iImg] !== ""
              ? r[iImg]
              : (existing?.image_url ?? "");

          const name =
            iName !== -1 && r[iName] !== ""
              ? r[iName]
              : (existing?.name ?? sku);

          const active =
            iActive !== -1 && r[iActive] !== ""
              ? !["false", "0", "no"].includes(r[iActive].toLowerCase())
              : (existing?.active ?? true);

          if (existing) {
            await api(
              "products/" + existing.id,
              {
                name,
                sku: existing.sku,
                categoryId,
                price,
                description,
                imageUrl,
                active,
                variants: [],
              },
              "PUT",
            );
          } else {
            await api("products", {
              name,
              sku,
              categoryId,
              price,
              description,
              imageUrl,
              active,
              variants: [
                {
                  size: "One size",
                  color: "Mixed",
                  colorHex: "#232323",
                  stock: iStock !== -1 ? Number(r[iStock]) || 0 : 0,
                },
              ],
            });
          }
        }
      },
      "CSV sync finished",
      () => setNote(`Updated ${updates}, created ${creates}.`),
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
            Price (MAD)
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

        <div className="csv-actions">
          <button type="button" className="csv-btn" onClick={exportPdf}>
            <FileDown size={15} />
            Export PDF
          </button>

          <button onClick={copyToOtherStore}>Copy to other store</button>

          <button
            type="button"
            className="csv-btn csv-btn--import"
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload size={15} />
            Import & Update CSV
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,text/csv"
            onChange={importCsv}
            hidden
          />
        </div>

        <button
          type="button"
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

      {note && <div className="csv-note">{note}</div>}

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
                <button type="button" onClick={() => set(x)}>
                  Edit
                </button>
              </td>
            </tr>
          ))}
      </Table>
    </>
  );
}