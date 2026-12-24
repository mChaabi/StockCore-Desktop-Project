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
      "Producto guardado",
      () => set(null),
    );
  }
  if (p)
    return (
      <form onSubmit={save}>
        <h2>{p.id ? "Editar producto" : "Nuevo producto"}</h2>
        <div className="grid">
          <label>
            Nombre
            <input name="name" required maxLength="120" defaultValue={p.name} />
          </label>
          <label>
            SKU
            <input name="sku" required maxLength="60" defaultValue={p.sku} />
          </label>
          <label>
            Precio (USD)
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
            Categoría
            <select
              name="categoryId"
              required
              defaultValue={p.category_id || ""}
            >
              <option value="">Selecciona…</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Imagen (URL o /uploads/…)
            <input
              name="imageUrl"
              defaultValue={p.image_url}
              maxLength="2048"
            />
          </label>
          <label>
            Descripción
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
          Disponible en caja
        </p>
        {p.id ? (
          <p>Gestiona las variantes y existencias en Inventario.</p>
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
              + Añadir variante
            </button>
          </>
        )}
        <footer>
          <button type="button" onClick={() => set(null)}>
            Cancelar
          </button>
          <button className="gold">Guardar producto</button>
        </footer>
      </form>
    );
  return (
    <>
      <div className="toolbar">
        <SearchBox q={q} set={search} />
        <select value={cat} onChange={(e) => filter(e.target.value)}>
          <option value="">Todas las categorías</option>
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
          {categories.length ? "+ Nuevo producto" : "Crear primera categoría"}
        </button>
      </div>
      <Table
        headers={[
          "Producto",
          "Categoría",
          "Precio",
          "Stock",
          "Estado",
          "Acciones",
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
              <td>{x.active ? "Activo" : "Archivado"}</td>
              <td>
                <button onClick={() => set(x)}>Editar</button>
              </td>
            </tr>
          ))}
      </Table>
    </>
  );
}
