const words = `
dashboard|لوحة التحكم
products|المنتجات
product|المنتج
categories|الأصناف
category|الصنف
inventory|المخزون
checkout|الصندوق
sales|المبيعات
users|المستخدمون
client debts|ديون الزبناء
expenses|المصاريف
my account|حسابي
store|المحل
management|الإدارة
local store|محل محلي
gavilia|غافيليا
tetouan|تطوان
martil|مرتيل
gavilia tetouan|غافيليا تطوان
gavilia martil|غافيليا مرتيل
backup|نسخة احتياطية
refresh|تحديث
log out (|تسجيل الخروج (
log in|تسجيل الدخول
create admin account|إنشاء حساب المدير
create account|إنشاء الحساب
username|اسم المستخدم
password|كلمة المرور
password (8 characters minimum)|كلمة المرور (8 أحرف على الأقل)
current password|كلمة المرور الحالية
new password|كلمة المرور الجديدة
repeat new password|أعد كلمة المرور الجديدة
change password|تغيير كلمة المرور
role|الدور
role:|الدور:
owner|مالك
manager|مسير
employee|موظف
save member|حفظ العضو
name|الاسم
description|الوصف
price|الثمن
price (usd)|الثمن
sale price|ثمن البيع
stock|المخزون
status|الحالة
actions|الإجراءات
action|الإجراء
active|نشط
archived|مؤرشف
edit|تعديل
delete|حذف
save|حفظ
cancel|إلغاء
back|رجوع
print|طباعة
details|التفاصيل
return|إرجاع
collect|تحصيل
adjust|تعديل الكمية
generate|إنشاء
size|المقاس
color|اللون
shade|درجة اللون
initial|الكمية الأولى
quantity|الكمية
qty|الكمية
units|الوحدات
quick sizes|مقاسات سريعة
+ add variant|+ إضافة مقاس أو لون
+ new variant|+ متغير جديد
new variant|متغير جديد
+ new product|+ منتج جديد
new product|منتج جديد
edit product|تعديل المنتج
save product|حفظ المنتج
create category|إنشاء صنف
create product|إنشاء منتج
all categories|كل الأصناف
search by name or sku|البحث بالاسم أو المرجع
sku|المرجع
reference|المرجع
image (url or /uploads/…)|رابط الصورة
upload photo|رفع صورة
select…|اختر…
available at checkout|متاح للبيع
this product has no size (bag, accessory)|هذا المنتج بدون مقاس (حقيبة، إكسسوار)
export csv|تصدير CSV
import csv|استيراد CSV
movements|الحركات
date|التاريخ
reason|السبب
change|التغيير
balance|الرصيد
stock in|دخول
stock out|خروج
1. choose a product|1. اختر المنتج
2. choose size and color|2. اختر المقاس واللون
3. price and payment|3. الثمن والأداء
+ add another item|+ إضافة منتج آخر
payment|طريقة الأداء
cash|نقدا
card|بطاقة
3arbon|عربون
credit|كريدي
pending|في الانتظار
cancelled|ملغى
refunded|مُرجع
client name|اسم الزبون
client|الزبون
client:|الزبون:
phone|الهاتف
paid now|المدفوع الآن
rest:|الباقي:
· rest:|· الباقي:
rest|الباقي
paid|المدفوع
paid:|المدفوع:
total|المجموع
total owed:|مجموع الديون:
sell and show invoice|بيع وعرض الفاتورة
status:|الحالة:
sold by|باعه
paid to|استلم المبلغ
on|بتاريخ
amount|المبلغ
amount (dh)|المبلغ (درهم)
all people|كل الأشخاص
daily report|تقرير اليوم
daily sales report ·|تقرير مبيعات اليوم ·
pieces:|القطع:
· sales value:|· قيمة المبيعات:
· money received:|· المبلغ المستلم:
save as pdf|حفظ PDF
no.|رقم
time|الوقت
seller|البائع
person|الشخص
paid sales|المبيعات المؤداة
type|النوع
money out|خروج مال
money in|دخول مال
recorded by|سجله
date and time|التاريخ والوقت
out:|خرج:
· in:|· دخل:
cancelled by|ألغاه
revenue|المداخيل
low stock|مخزون منخفض
active products with 5 units or fewer|منتجات بخمس وحدات أو أقل
latest orders|آخر الطلبات
by creation date|حسب تاريخ الإنشاء
view sales|عرض المبيعات
last 7 days|آخر 7 أيام
last 30 days|آخر 30 يوما
to collect:|للتحصيل:
sales per day|المبيعات حسب اليوم
top 5 products (pairs)|أفضل 5 منتجات
weakest products (pairs)|المنتجات الأقل مبيعا
by seller|حسب البائع
by payment type|حسب طريقة الأداء
no records|لا توجد سجلات
connecting…|جار الاتصال…
saved|تم الحفظ
sale saved|تم حفظ البيع
member saved|تم حفظ العضو
password changed|تم تغيير كلمة المرور
payment received|تم استلام المبلغ
wrong username or password.|اسم المستخدم أو كلمة المرور غير صحيحة.
current password is wrong.|كلمة المرور الحالية غير صحيحة.
please log in.|المرجو تسجيل الدخول.
not allowed.|غير مسموح.
enter the client's name.|أدخل اسم الزبون.
`;

const map = new Map(words.trim().split("\n").map((l) => l.split("|")));
const prefixes = [
  [/^Cancel this entry/, "إلغاء هذا التسجيل"],
  [/^Cancel order/, "إلغاء الطلب"],
  [/^Return sale/, "إرجاع البيع"],
  [/^Collect Cash for/, "تحصيل نقدا للطلب"],
  [/^Collect Card for/, "تحصيل بالبطاقة للطلب"],
  [/^Delete /, "حذف "],
  [/^Import (\d+) new products/, "استيراد $1 منتجا"],
];

function translate(text) {
  const clean = text.trim();
  const found = map.get(clean.toLowerCase());
  if (found) return text.replace(clean, found);
  return prefixes.reduce((t, [from, to]) => t.replace(from, to), text);
}

function walk(node) {
  if (node.nodeType === Node.TEXT_NODE) {
    const next = translate(node.nodeValue);
    if (next !== node.nodeValue) node.nodeValue = next;
    return;
  }
  if (node.nodeType !== Node.ELEMENT_NODE) return;
  if (node.tagName === "OPTION" && !node.hasAttribute("value"))
    node.setAttribute("value", node.textContent);
  for (const name of ["placeholder", "title"]) {
    const old = node.getAttribute(name);
    if (old && translate(old) !== old) node.setAttribute(name, translate(old));
  }
  node.childNodes.forEach(walk);
}

const lang = localStorage.getItem("lang") || "en";

export function startLanguage() {
  document.documentElement.lang = lang;
  if (lang !== "ar") return;
  document.documentElement.dir = "rtl";
  const ask = window.confirm.bind(window);
  window.confirm = (message) => ask(translate(message));
  new MutationObserver((changes) => {
    for (const c of changes) {
      if (c.type === "childList") c.addedNodes.forEach(walk);
      else walk(c.target);
    }
  }).observe(document.body, {
    subtree: true, childList: true, characterData: true,
    attributes: true, attributeFilter: ["placeholder", "title"],
  });
}

export function LanguageSelect() {
  return (
    <select aria-label="Language" value={lang} onChange={(e) => {
      localStorage.setItem("lang", e.target.value);
      location.reload();
    }}>
      <option value="en">English</option>
      <option value="ar">العربية</option>
    </select>
  );
}