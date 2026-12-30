export function ask(message, ok = "Yes, confirm") {
  return new Promise((done) => {
    const box = document.createElement("dialog");
    box.className = "confirm";
    const add = (tag, text, parent = box) => {
      const el = parent.appendChild(document.createElement(tag));
      el.textContent = text;
      return el;
    };
    add("h2", "Are you sure?");
    add("p", message);
    const row = add("div", "");
    add("button", "Keep it", row).onclick = () => box.close("no");
    const yes = add("button", ok, row);
    yes.className = "danger";
    yes.onclick = () => box.close("yes");
    box.onclose = () => {
      done(box.returnValue === "yes");
      box.remove();
    };
    document.body.appendChild(box).showModal();
  });
}