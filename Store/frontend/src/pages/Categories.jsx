import { useState } from "react";
import { values, api } from "../api";
import { Table } from "../Ui";
import { ask } from "../Confirm";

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
      "Category saved",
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
          Name
          <input name="name" required maxLength="100" defaultValue={c.name} />
        </label>
        <label>
          Description
          <input
            name="description"
            maxLength="2000"
            defaultValue={c.description}
          />
        </label>
        <button className="gold">{c.id ? "Save" : "Create category"}</button>
        {c.id && (
          <button type="button" onClick={() => set({})}>
            Cancel
          </button>
        )}
      </form>
      <Table headers={["Category", "Description", "Products", "Actions"]}>
        {categories.map((x) => {
          const n = products.filter((p) => p.category_id === x.id).length;
          return (
            <tr key={x.id}>
              <td>{x.name}</td>
              <td>{x.description}</td>
              <td>{n}</td>
              <td>
                <button onClick={() => set(x)}>Edit</button>{" "}
                <button
                  disabled={!!n || c.id === x.id}
                  onClick={async () =>
                    (await ask("¿Delete " + x.name + "?")) &&
                    run(
                      () => api("categories/" + x.id, undefined, "DELETE"),
                      "Category deleted",
                    )
                  }
                >
                  Delete
                </button>
              </td>
            </tr>
          );
        })}
      </Table>
    </>
  );
}