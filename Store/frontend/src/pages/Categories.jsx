import { useState } from "react";
import { values, api } from "../api";
import { Table } from "../Ui";
export default function Categories({ categories, products, run }) {
  const [c, set] = useState({});
  function save(e) {
    const body = values(e),
      form = e.currentTarget;
    run(
      () =>
        api(
          "categories" + (c.id ? "/" + c.id : ""),
          body,
          c.id ? "PUT" : "POST",
        ),
      "Categoría guardada",
      () => {
        form.reset();
        set({});
      },
    );
  }
  return (
    <>
      <form key={c.id || 0} onSubmit={save} className="row">
        <label>
          Nombre
          <input name="name" required maxLength="100" defaultValue={c.name} />
        </label>
        <label>
          Descripción
          <input
            name="description"
            maxLength="2000"
            defaultValue={c.description}
          />
        </label>
        <button className="gold">{c.id ? "Guardar" : "Crear categoría"}</button>
        {c.id && (
          <button type="button" onClick={() => set({})}>
            Cancelar
          </button>
        )}
      </form>
      <Table headers={["Categoría", "Descripción", "Productos", "Acciones"]}>
        {categories.map((x) => {
          const n = products.filter((p) => p.category_id === x.id).length;
          return (
            <tr key={x.id}>
              <td>{x.name}</td>
              <td>{x.description}</td>
              <td>{n}</td>
              <td>
                <button onClick={() => set(x)}>Editar</button>{" "}
                <button
                  disabled={!!n || c.id === x.id}
                  onClick={() =>
                    confirm("¿Eliminar " + x.name + "?") &&
                    run(
                      () => api("categories/" + x.id, undefined, "DELETE"),
                      "Categoría eliminada",
                    )
                  }
                >
                  Eliminar
                </button>
              </td>
            </tr>
          );
        })}
      </Table>
    </>
  );
}
