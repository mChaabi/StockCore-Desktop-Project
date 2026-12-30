import { Package, Search, X } from "lucide-react";
import { Children } from "react";
import { usePages } from "./Pager";

export function Product({ p }) {
  return (
    <div className="row">
      <div className="thumb">
        {p.image_url ? <img src={p.image_url} alt="" /> : <Package size={19} />}
      </div>
      <div>
        <b>{p.name}</b>
        <small>{p.sku}</small>
      </div>
    </div>
  );
}

export function SearchBox({ q, set }) {
  return (
    <label className="search row">
      <Search size={17} />
      <input
        placeholder="Search by name or SKU"
        value={q}
        onChange={(e) => set(e.target.value)}
      />
    </label>
  );
}

export function matches(p, q) {
  return (p.name + " " + p.sku).toLowerCase().includes(q.toLowerCase().trim());
}

export function Table({ headers, children }) {
  const [rows, bar] = usePages(Children.toArray(children));

  return (
    <section className="table">
      <table>
        <thead>
          <tr>
            {headers.map((h) => (
              <th key={h}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.length ? (
            rows
          ) : (
            <tr>
              <td colSpan={headers.length} className="empty">
                No records
              </td>
            </tr>
          )}
        </tbody>
      </table>
      {bar}
    </section>
  );
}

export function VariantFields({
  remove,
  size = "One size",
  stock = "0",
  noSize,
}) {
  return (
    <div className="row variant">
      {noSize ? (
        <input type="hidden" name="size" value="One size" />
      ) : (
        <label>
          Size
          <input required name="size" defaultValue={size} maxLength="50" />
        </label>
      )}
      <label>
        Color
        <input required name="color" defaultValue="Black" maxLength="50" />
      </label>
      <label>
        Shade
        <input type="color" name="colorHex" defaultValue="#232323" />
      </label>
      <label>
        Initial
        <input
          required
          type="number"
          min="0"
          max="1000000"
          defaultValue="0"
          name="stock"
        />
      </label>
      {remove && (
        <button type="button" onClick={remove}>
          <X size={16} />
        </button>
      )}
    </div>
  );
}