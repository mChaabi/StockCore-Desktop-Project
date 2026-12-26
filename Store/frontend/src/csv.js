export function download(name, rows) {
  const text = rows
    .map((r) => r.map((c) => String(c ?? "").replace(/[;\r\n"]+/g, " ")).join(";"))
    .join("\r\n");
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob(["\uFEFF" + text], { type: "text/csv" }));
  link.download = name;
  link.click();
  URL.revokeObjectURL(link.href);
}