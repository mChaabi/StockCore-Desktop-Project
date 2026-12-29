import { useState, useEffect } from "react";
import { money, date } from "./api";

const texts = {
  en: {
    invoice: "Invoice",
    date: "Date",
    seller: "Seller",
    client: "Client",
    total: "Total",
    paid: "Paid",
    rest: "Rest",
    thanks: "Thank you for your visit!",
    CASH: "Cash",
    CARD: "Card",
    DEPOSIT: "3arbon",
    CREDIT: "Credit",
    PENDING: "Pending",
    CANCELLED: "Cancelled",
    REFUNDED: "Refunded",
  },
  ar: {
    invoice: "فاتورة",
    date: "التاريخ",
    seller: "البائع",
    client: "الزبون",
    total: "المجموع",
    paid: "المدفوع",
    rest: "الباقي",
    thanks: "شكرا على زيارتكم!",
    CASH: "نقدا",
    CARD: "بطاقة",
    DEPOSIT: "عربون",
    CREDIT: "كريدي",
    PENDING: "في الانتظار",
    CANCELLED: "ملغى",
    REFUNDED: "مُرجع",
  },
};

const notes = {
  en: {
    hello: "Hello",
    CASH: "✅ Payment complete.",
    CARD: "✅ Payment complete.",
    DEPOSIT: "Your item is reserved. Please pay the rest when you collect it.",
    CREDIT: "Please pay the remaining amount at our store.",
  },
  ar: {
    hello: "السلام عليكم",
    CASH: "✅ تم الأداء بالكامل.",
    CARD: "✅ تم الأداء بالكامل.",
    DEPOSIT: "تم حجز طلبك. المرجو أداء الباقي عند استلامه.",
    CREDIT: "المرجو أداء المبلغ المتبقي في المحل.",
  },
};

function message(sale, store) {
  const lang = localStorage.getItem("lang") === "ar" ? "ar" : "en";
  const t = texts[lang],
    n = notes[lang];
  const word =
    lang === "ar"
      ? { pay: "الأداء", items: "المنتجات" }
      : { pay: "Payment", items: "Items" };
  const later = sale.payment === "DEPOSIT" || sale.payment === "CREDIT";
  const line = "━━━━━━━━━━━━━━";

  const items = sale.lines.map((l, i) => {
    const [sku, ...rest] = l.label.split(" · ");
    const [name = sku, ...options] = rest.join(" · ").split(" / ");
    const detail = options
      .filter((o) => !["One size", "Mixed"].includes(o))
      .join(" · ");
    return (
      `*${i + 1}. ${name}*` +
      (detail ? `\n      _${detail}_` : "") +
      `\n      ${l.qty} × ${money(l.price)} = *${money(l.price * l.qty)}*`
    );
  });

  return [
    `🧾 *GAVILIA ${store.toUpperCase()}*`,
    `_${t.invoice} #${sale.id}_`,
    line,
    ...(sale.client_name ? [`👤 ${t.client}: *${sale.client_name}*`] : []),
    `📅 ${t.date}: ${date(sale.created)}`,
    `💳 ${word.pay}: ${t[sale.payment]}`,
    line,
    `🛍️ *${word.items}*`,
    ...items,
    line,
    `💰 *${t.total}: ${money(sale.total)}*`,
    ...(later
      ? [
          `✅ ${t.paid}: ${money(sale.paid)}`,
          `⏳ *${t.rest}: ${money(sale.total - sale.paid)}*`,
        ]
      : []),
    line,
    n[sale.payment] || "",
    `_${t.thanks}_ 🙏`,
  ].join("\n");
}

function draw(sale, store) {
  const ar = localStorage.getItem("lang") === "ar";
  const t = texts[ar ? "ar" : "en"];
  const W = 800;
  const H = 470 + sale.lines.length * 80;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const c = canvas.getContext("2d");
  c.direction = ar ? "rtl" : "ltr";

  const write = (
    text,
    x,
    y,
    size = 24,
    color = "#222",
    align = "start",
    max = 720,
  ) => {
    c.font = `${size > 26 ? "bold " : ""}${size}px "Segoe UI", sans-serif`;
    c.fillStyle = color;
    c.textAlign = align;
    c.fillText(text, ar ? W - x : x, y, max);
  };

  const line = (y) => {
    c.fillStyle = "#ddd";
    c.fillRect(40, y, W - 80, 2);
  };

  c.fillStyle = "#fff";
  c.fillRect(0, 0, W, H);
  c.fillStyle = "#17181b";
  c.fillRect(0, 0, W, 120);
  write("GAVILIA " + store.toUpperCase(), 40, 75, 38, "#edc478");
  write(`${t.invoice} #${sale.id}`, W - 40, 75, 28, "#fff", "end");
  write(`${t.date}: ${date(sale.created)}`, 40, 170);
  write(`${t.seller}: ${sale.sold_by || "—"}`, 40, 208);
  if (sale.client_name) write(`${t.client}: ${sale.client_name}`, 40, 246);
  write(t[sale.payment], W - 40, 170, 30, "#8a6420", "end");
  line(275);

  let y = 315;
  for (const l of sale.lines) {
    write(l.label, 40, y, 22);
    write(`${l.qty} × ${money(l.price)}`, 40, y + 34, 22, "#666");
    write(money(l.price * l.qty), W - 40, y + 34, 24, "#222", "end");
    line(y + 52);
    y += 80;
  }

  write(`${t.total}: ${money(sale.total)}`, W - 40, y + 20, 34, "#111", "end");
  if (sale.payment === "DEPOSIT" || sale.payment === "CREDIT") {
    write(`${t.paid}: ${money(sale.paid)}`, W - 40, y + 60, 24, "#222", "end");
    write(
      `${t.rest}: ${money(sale.total - sale.paid)}`,
      W - 40,
      y + 98,
      28,
      "#b3261e",
      "end",
    );
  }
  write(t.thanks, 40, H - 30, 22, "#666");
  return new Promise((done) => canvas.toBlob(done, "image/png"));
}

const opened = new Set();

export default function SendWhatsApp({ sale, store }) {
  const [phone, setPhone] = useState(sale.client_phone || "");
  const [note, setNote] = useState("");

  async function send() {
    let number = phone.replace(/\D/g, "").replace(/^00/, "");
    if (number.startsWith("0")) number = "212" + number.slice(1);
    if (number.length < 10) return setNote("Enter a valid phone number.");

    try {
      const image = await draw(sale, store);
      await navigator.clipboard.write([
        new ClipboardItem({ "image/png": image }),
      ]);
      setNote(
        "Press Enter to send. For the picture, then press Ctrl+V and Enter.",
      );
    } catch {
      setNote("Press Enter in WhatsApp to send.");
    }

    window.open(
      "https://web.whatsapp.com/send?phone=" +
        number +
        "&text=" +
        encodeURIComponent(message(sale, store)),
      "_blank",
    );
  }

  useEffect(() => {
    const key = store + sale.id;
    const isNew = Date.now() - new Date(sale.created) < 60000;
    if (
      isNew &&
      ["DEPOSIT", "CREDIT"].includes(sale.payment) &&
      sale.client_phone &&
      !opened.has(key)
    ) {
      opened.add(key);
      send();
    }
  }, []);

  return (
    <footer>
      <input
        type="tel"
        placeholder="WhatsApp number"
        value={phone}
        onChange={(e) => setPhone(e.target.value)}
      />
      <button className="gold" onClick={send}>
        Send on WhatsApp
      </button>
      <small>{note}</small>
    </footer>
  );
}
