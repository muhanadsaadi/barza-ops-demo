// Barza Ops — live app (Week 2): login + roles, Bookings, Events, Settings.
const cfg = window.BARZA_CONFIG || {};
const $ = s => document.querySelector(s);
const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const store = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch {} } };

/* ---------- i18n ---------- */
const T = {
  en: { bookings: "Bookings", events: "Events", settings: "Settings", login: "Sign in", email: "Email", password: "Password", logout: "Sign out",
    noAccess: "This account has no access yet. Ask the owner to invite your email.", notConfigured: "Not connected to a database yet.", demoLink: "Open the demo",
    newBooking: "New booking", newEvent: "New event", customer: "Customer", phone: "Phone", pkg: "Package", date: "Date", time: "Time", location: "Location", guests: "Guests",
    status: "Status", price: "Price", discount: "Discount", transport: "Transport", total: "Total", paid: "Paid", due: "Due", notes: "Notes", flavors: "Flavors",
    save: "Save", cancel: "Cancel", close: "Close", add: "Add", del: "Delete", saved: "Saved", all: "All", search: "Search…", upcoming: "Upcoming", past: "Past",
    inquiry: "Inquiry", confirmed: "Confirmed", completed: "Completed", cancelled: "Cancelled", planned: "Planned", live: "Live", closed: "Closed",
    name: "Name", type: "Type", private: "Private", public_pos: "Public / POS", staff: "Staff", machines: "Machines", booking: "Booking",
    payments: "Payments", amount: "Amount", account: "Account", ref: "Reference", kind: "Kind", deposit: "Deposit", balance: "Balance", refund: "Refund", other: "Other", addPayment: "Add payment",
    business: "Business", nameAr: "Name (Arabic)", currency: "Currency", decimals: "Decimals", language: "Default language", pos: "POS & bookings",
    price100: "POS price per 100 g", depositPct: "Deposit %", defTransport: "Default transport fee", packages: "Packages", hours: "Hours", inclFlavors: "Flavors incl.",
    overtime: "Overtime / hr", active: "Active", partners: "Partners", share: "Share %", shareSum: "Shares must total 100%", accounts: "Payment accounts",
    members: "Users & roles", role: "Role", invites: "Pending invites", invite: "Invite", owner: "Owner", partner: "Partner", viewer: "Viewer",
    readOnly: "Read-only for your role", cash: "Cash", bank: "Bank", partner_personal: "Partner personal", card: "Card", wallet: "Wallet", newCustomer: "new customer",
    required: "Required field missing", nameEn: "Name (English)" },
  ar: { bookings: "الحجوزات", events: "الفعاليات", settings: "الإعدادات", login: "تسجيل الدخول", email: "البريد الإلكتروني", password: "كلمة المرور", logout: "خروج",
    noAccess: "هذا الحساب ليس لديه صلاحية بعد. اطلب من المالك دعوة بريدك.", notConfigured: "غير متصل بقاعدة البيانات بعد.", demoLink: "فتح النسخة التجريبية",
    newBooking: "حجز جديد", newEvent: "فعالية جديدة", customer: "العميل", phone: "الهاتف", pkg: "الباقة", date: "التاريخ", time: "الوقت", location: "الموقع", guests: "الضيوف",
    status: "الحالة", price: "السعر", discount: "خصم", transport: "التوصيل", total: "الإجمالي", paid: "المدفوع", due: "المتبقي", notes: "ملاحظات", flavors: "النكهات",
    save: "حفظ", cancel: "إلغاء", close: "إغلاق", add: "إضافة", del: "حذف", saved: "تم الحفظ", all: "الكل", search: "بحث…", upcoming: "القادمة", past: "السابقة",
    inquiry: "استفسار", confirmed: "مؤكد", completed: "مكتمل", cancelled: "ملغي", planned: "مخطط", live: "جارية", closed: "مغلقة",
    name: "الاسم", type: "النوع", private: "خاصة", public_pos: "عامة / بيع", staff: "الموظفون", machines: "الآلات", booking: "الحجز",
    payments: "الدفعات", amount: "المبلغ", account: "الحساب", ref: "المرجع", kind: "النوع", deposit: "عربون", balance: "دفعة متبقية", refund: "استرجاع", other: "أخرى", addPayment: "إضافة دفعة",
    business: "النشاط", nameAr: "الاسم (عربي)", currency: "العملة", decimals: "الخانات العشرية", language: "اللغة الافتراضية", pos: "نقطة البيع والحجوزات",
    price100: "سعر البيع لكل 100 غ", depositPct: "نسبة العربون %", defTransport: "رسوم التوصيل الافتراضية", packages: "الباقات", hours: "الساعات", inclFlavors: "نكهات مشمولة",
    overtime: "ساعة إضافية", active: "فعّال", partners: "الشركاء", share: "الحصة %", shareSum: "مجموع الحصص يجب أن يكون 100%", accounts: "حسابات الدفع",
    members: "المستخدمون والصلاحيات", role: "الصلاحية", invites: "دعوات معلّقة", invite: "دعوة", owner: "مالك", partner: "شريك", viewer: "مشاهد",
    readOnly: "للعرض فقط حسب صلاحيتك", cash: "نقدي", bank: "بنك", partner_personal: "حساب شريك شخصي", card: "بطاقة", wallet: "محفظة", newCustomer: "عميل جديد",
    required: "حقل مطلوب ناقص", nameEn: "الاسم (إنجليزي)" }
};
let L = store.get("barza.lang") || "ar";
const t = k => T[L][k] ?? k;
const nm = o => (L === "ar" ? o.name_ar || o.name_en : o.name_en || o.name_ar) || "";

/* ---------- state ---------- */
let sb, S = { user: null, role: null, tenant: null, settings: {}, packages: [], flavors: [], accounts: [], partners: [], customers: [], members: [], invites: [] };
let cur = "bookings";
const can = {
  bookings: () => ["owner", "partner"].includes(S.role),
  eventsFull: () => ["owner", "partner"].includes(S.role),
  eventsOps: () => ["owner", "partner", "staff"].includes(S.role),
  payments: () => ["owner", "partner"].includes(S.role),
  seePayments: () => S.role !== "staff",
  catalog: () => ["owner", "partner"].includes(S.role),
  owner: () => S.role === "owner"
};
const dec = () => S.tenant?.currency_decimals ?? 3;
const money = v => (+v || 0).toFixed(dec()) + " " + (S.tenant?.currency || "");
const q = async p => { const { data, error } = await p; if (error) throw error; return data; };
function toast(msg, err) { const el = $("#toast"); el.textContent = msg; el.className = "toast on" + (err ? " err" : ""); clearTimeout(toast.h); toast.h = setTimeout(() => el.className = "toast", err ? 6000 : 2200); }
const fail = e => { console.error(e); toast(e.message || String(e), true); };
function modal(html) { $("#modal").innerHTML = html; $("#ov").classList.add("on"); }
function closeM() { $("#ov").classList.remove("on"); }
$("#ov").addEventListener("click", e => { if (e.target.id === "ov") closeM(); });
const tag = s => `<span class="tag ${{ confirmed: "ok", live: "ok", completed: "p", inquiry: "w", planned: "w", cancelled: "b" }[s] || ""}">${t(s)}</span>`;
const opt = (v, label, sel) => `<option value="${esc(v)}" ${sel ? "selected" : ""}>${esc(label)}</option>`;
const dis = ok => ok ? "" : "disabled";
function setDir() { document.documentElement.lang = L; document.documentElement.dir = L === "ar" ? "rtl" : "ltr"; }

/* ---------- boot ---------- */
async function boot() {
  setDir();
  if (!cfg.supabaseUrl || !cfg.supabaseKey) return renderShell(`<div class="center"><div class="card login"><h2>Barza Ops</h2><p>${t("notConfigured")}</p><a class="btn p" href="../">${t("demoLink")}</a></div></div>`, true);
  if (location.hash === "#mock") sb = (await import("./mock.js")).createMock();
  else { const { createClient } = await import("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm"); sb = createClient(cfg.supabaseUrl, cfg.supabaseKey); }
  const { data } = await sb.auth.getSession();
  if (data.session) await afterLogin(data.session.user); else renderLogin();
}
function renderShell(html) { $("#root").innerHTML = html; }
function renderLogin(msg = "") {
  renderShell(`<div class="center"><form class="card login" id="lf"><div class="row"><h2 style="margin:0">Barza Ops</h2><span class="sp"></span><button type="button" class="btn sm" id="lg">${L === "ar" ? "English" : "العربية"}</button></div>
  <p class="mute">${t("login")}</p><label class="f">${t("email")}<input id="le" type="email" autocomplete="username" required></label>
  <label class="f">${t("password")}<input id="lp" type="password" autocomplete="current-password" required></label>
  <div id="lerr" style="color:var(--bad);font-size:13px;margin-bottom:8px">${esc(msg)}</div><button class="btn p" style="width:100%">${t("login")}</button>
  <p class="mute" style="text-align:center"><a href="../">${t("demoLink")}</a></p></form></div>`);
  $("#lg").onclick = () => { L = L === "ar" ? "en" : "ar"; store.set("barza.lang", L); setDir(); renderLogin(); };
  $("#lf").onsubmit = async e => { e.preventDefault(); $("#lerr").textContent = "…";
    const { data, error } = await sb.auth.signInWithPassword({ email: $("#le").value.trim(), password: $("#lp").value });
    if (error) return $("#lerr").textContent = error.message; await afterLogin(data.user); };
}
async function afterLogin(user) {
  try {
    S.user = user;
    await sb.rpc("accept_invites");
    const ms = await q(sb.from("memberships").select("tenant_id, role, display_name").eq("user_id", user.id).eq("active", true));
    if (!ms.length) { await sb.auth.signOut(); return renderLogin(t("noAccess")); }
    const pick = ms.find(m => m.tenant_id === store.get("barza.tenant")) || ms[0];
    S.role = pick.role; S.me = pick.display_name || user.email;
    await loadRef(pick.tenant_id);
    if (!store.get("barza.lang")) { L = S.tenant.locale_default || "ar"; setDir(); }
    cur = S.role === "staff" ? "events" : "bookings";
    render();
  } catch (e) { fail(e); renderLogin(e.message); }
}
async function loadRef(tid) {
  const T_ = tid;
  const [ten, st, pk, fl, ac, pa, cu, me] = await Promise.all([
    q(sb.from("tenants").select("*").eq("id", T_).single()),
    q(sb.from("settings").select("key, value").eq("tenant_id", T_)),
    q(sb.from("packages").select("*").eq("tenant_id", T_).order("sort")),
    q(sb.from("items").select("*").eq("tenant_id", T_).eq("kind", "product").order("sort")),
    q(sb.from("accounts").select("*").eq("tenant_id", T_).order("created_at")),
    q(sb.from("partners").select("*").eq("tenant_id", T_).order("name")),
    q(sb.from("customers").select("id, name, phone").eq("tenant_id", T_).order("name")),
    q(sb.from("memberships").select("id, user_id, email, display_name, role, active").eq("tenant_id", T_).order("role"))
  ]);
  Object.assign(S, { tenant: ten, settings: Object.fromEntries(st.map(r => [r.key, r.value])), packages: pk, flavors: fl, accounts: ac, partners: pa, customers: cu, members: me });
  S.invites = can.owner() ? await q(sb.from("invites").select("*").eq("tenant_id", T_)) : [];
  store.set("barza.tenant", T_);
}

/* ---------- layout ---------- */
const icons = { bookings: "🗓", events: "★", settings: "⚙" };
function render() {
  setDir();
  const screens = ["bookings", "events", "settings"];
  const links = screens.map(s => `<a class="${s === cur ? "on" : ""}" data-go="${s}"><b>${icons[s]}</b> ${t(s)}</a>`).join("");
  renderShell(`<div class="app"><aside><div class="brand">Barza Ops<small>${esc(nm({ name_en: S.tenant.name, name_ar: S.tenant.name_ar }))}</small></div><nav>${links}</nav>
   <div class="who">${esc(S.me)}<br><span class="tag p">${t(S.role)}</span></div></aside>
   <main><header class="top"><h1>${t(cur)}</h1><span class="tag p" title="${esc(S.user.email)}">${t(S.role)}</span>
   <button class="btn" id="lang">${L === "ar" ? "English" : "العربية"}</button><button class="btn" id="out">${t("logout")}</button></header><div id="view">…</div></main></div>
   <div class="mnav">${links}</div>`);
  document.querySelectorAll("[data-go]").forEach(a => a.onclick = () => { cur = a.dataset.go; render(); });
  $("#lang").onclick = () => { L = L === "ar" ? "en" : "ar"; store.set("barza.lang", L); render(); };
  $("#out").onclick = async () => { await sb.auth.signOut(); S.user = null; renderLogin(); };
  V[cur]().catch(fail);
}
const V = {};

/* ---------- Bookings ---------- */
let bFilter = { s: "", q: "" };
V.bookings = async () => {
  const rows = await q(sb.from("bookings_v").select("*").eq("tenant_id", S.tenant.id).order("event_date", { ascending: false }));
  const pkgName = id => { const p = S.packages.find(x => x.id === id); return p ? nm(p) : "—"; };
  const draw = () => {
    const f = rows.filter(b => (!bFilter.s || b.status === bFilter.s) && (!bFilter.q || `${b.number} ${b.customer_name} ${b.location}`.toLowerCase().includes(bFilter.q.toLowerCase())));
    $("#btb").innerHTML = f.map(b => `<tr style="cursor:pointer" data-id="${b.id}"><td>${esc(b.number)}</td><td>${esc(b.customer_name || "—")}</td><td>${esc(pkgName(b.package_id))}</td>
      <td>${esc(b.event_date)} ${esc((b.start_time || "").slice(0, 5))}</td><td>${esc(b.location || "")}</td><td>${tag(b.status)}</td><td class="num">${money(b.total)}</td>
      ${can.seePayments() ? `<td class="num">${b.total - b.paid > 0.0005 && b.status !== "cancelled" ? `<span style="color:var(--warn)">${money(b.total - b.paid)}</span>` : "—"}</td>` : ""}</tr>`).join("") || `<tr><td colspan="8" class="mute">—</td></tr>`;
    document.querySelectorAll("#btb tr[data-id]").forEach(tr => tr.onclick = () => bookingForm(rows.find(r => r.id === tr.dataset.id)));
  };
  $("#view").innerHTML = `<div class="row" style="margin-bottom:12px"><input id="bq" placeholder="${t("search")}" style="max-width:260px" value="${esc(bFilter.q)}">
   <select id="bs" style="max-width:180px">${opt("", t("all"))}${["inquiry", "confirmed", "completed", "cancelled"].map(s => opt(s, t(s), s === bFilter.s)).join("")}</select><span class="sp"></span>
   ${can.bookings() ? `<button class="btn p" id="bnew">+ ${t("newBooking")}</button>` : `<span class="mute">${t("readOnly")}</span>`}</div>
   <div class="card tbl"><table><thead><tr><th>#</th><th>${t("customer")}</th><th>${t("pkg")}</th><th>${t("date")}</th><th>${t("location")}</th><th>${t("status")}</th><th class="num">${t("total")}</th>${can.seePayments() ? `<th class="num">${t("due")}</th>` : ""}</tr></thead><tbody id="btb"></tbody></table></div>`;
  $("#bq").oninput = e => { bFilter.q = e.target.value; draw(); };
  $("#bs").onchange = e => { bFilter.s = e.target.value; draw(); };
  if ($("#bnew")) $("#bnew").onclick = () => bookingForm(null);
  draw();
};
async function bookingForm(b) {
  const ed = can.bookings(), isNew = !b;
  const defT = +S.settings["booking.default_transport_fee"] || 0;
  b = b || { status: "inquiry", event_date: new Date(Date.now() + 7 * 864e5).toISOString().slice(0, 10), start_time: "17:00", price: S.packages[0]?.base_price || 0, discount: 0, transport_fee: defT, package_id: S.packages[0]?.id, guests: 50 };
  const fl = isNew ? [] : (await q(sb.from("booking_flavors").select("item_id").eq("booking_id", b.id))).map(r => r.item_id);
  const pays = isNew || !can.seePayments() ? [] : await q(sb.from("payments").select("*").eq("booking_id", b.id).order("paid_at"));
  const d = dis(ed);
  modal(`<h2>${isNew ? t("newBooking") : esc(b.number)}</h2><div class="grid g2">
   <label class="f">${t("customer")}<input id="fc" list="custs" value="${esc(b.customer_name || "")}" ${d}><datalist id="custs">${S.customers.map(c => `<option value="${esc(c.name)}">`).join("")}</datalist></label>
   <label class="f">${t("phone")}<input id="fp" value="${esc(b.customer_phone || "")}" ${d}></label>
   <label class="f">${t("pkg")}<select id="fk" ${d}>${opt("", "—")}${S.packages.filter(p => p.active || p.id === b.package_id).map(p => opt(p.id, `${nm(p)} — ${(+p.base_price).toFixed(dec())}`, p.id === b.package_id)).join("")}</select></label>
   <label class="f">${t("status")}<select id="fs" ${d}>${["inquiry", "confirmed", "completed", "cancelled"].map(s => opt(s, t(s), s === b.status)).join("")}</select></label>
   <label class="f">${t("date")}<input type="date" id="fd" value="${esc(b.event_date)}" ${d}></label><label class="f">${t("time")}<input type="time" id="ft" value="${esc((b.start_time || "").slice(0, 5))}" ${d}></label>
   <label class="f">${t("location")}<input id="fl" value="${esc(b.location || "")}" ${d}></label><label class="f">${t("guests")}<input type="number" min="0" id="fg" value="${esc(b.guests ?? "")}" ${d}></label>
   <label class="f">${t("price")}<input type="number" step="0.001" min="0" id="fpr" value="${b.price}" ${d}></label><label class="f">${t("discount")}<input type="number" step="0.001" min="0" id="fdi" value="${b.discount}" ${d}></label>
   <label class="f">${t("transport")}<input type="number" step="0.001" min="0" id="ftr" value="${b.transport_fee}" ${d}></label>
   <label class="f">${t("total")}<input id="ftot" disabled></label></div>
   <label class="f">${t("flavors")}<div class="chips" id="ffl">${S.flavors.filter(f => f.active || fl.includes(f.id)).map(f => `<button type="button" class="chip ${fl.includes(f.id) ? "on" : ""}" data-id="${f.id}" ${d}>${esc(nm(f))}</button>`).join("")}</div></label>
   <label class="f">${t("notes")}<textarea id="fn" rows="2" ${d}>${esc(b.notes || "")}</textarea></label>
   ${!isNew && can.seePayments() ? `<div class="card" style="background:#f8fafc"><h3>${t("payments")}</h3><table><tbody>${pays.map(p => `<tr><td>${esc((p.paid_at || "").slice(0, 10))}</td><td>${t(p.kind)}</td><td>${esc(nm(S.accounts.find(a => a.id === p.account_id) || {}))}</td><td>${esc(p.reference || "")}</td><td class="num">${money(p.kind === "refund" ? -p.amount : p.amount)}</td></tr>`).join("") || `<tr><td class="mute">—</td></tr>`}</tbody></table>
     <div class="row" style="margin-top:8px"><b>${t("paid")}: ${money(b.paid)}</b><span class="sp"></span><b style="color:var(--warn)">${t("due")}: ${money(b.total - b.paid)}</b></div>
     ${can.payments() ? `<div class="grid g3" style="margin-top:10px;gap:6px"><select id="pk">${["deposit", "balance", "refund", "other"].map(k => opt(k, t(k))).join("")}</select>
       <input id="pa" type="number" step="0.001" min="0" placeholder="${t("amount")}"><select id="pac">${S.accounts.filter(a => a.active).map(a => opt(a.id, nm(a))).join("")}</select>
       <input id="pr" placeholder="${t("ref")}" style="grid-column:span 2"><button class="btn" id="padd">+ ${t("addPayment")}</button></div>` : ""}</div>` : ""}
   <div class="row" style="margin-top:14px"><span class="sp"></span><button class="btn" id="mc">${t("close")}</button>${ed ? `<button class="btn p" id="ms">${t("save")}</button>` : ""}</div>`);
  const calc = () => $("#ftot").value = money((+$("#fpr").value || 0) - (+$("#fdi").value || 0) + (+$("#ftr").value || 0));
  ["#fpr", "#fdi", "#ftr"].forEach(s => $(s).oninput = calc); calc();
  $("#fk").onchange = () => { const p = S.packages.find(x => x.id === $("#fk").value); if (p) { $("#fpr").value = p.base_price; calc(); } };
  document.querySelectorAll("#ffl .chip").forEach(c => c.onclick = () => c.classList.toggle("on"));
  $("#mc").onclick = closeM;
  if ($("#padd")) $("#padd").onclick = async () => {
    const amount = +$("#pa").value; if (!amount) return toast(t("required"), true);
    try { await q(sb.from("payments").insert({ tenant_id: S.tenant.id, booking_id: b.id, kind: $("#pk").value, amount, account_id: $("#pac").value, reference: $("#pr").value || null }));
      toast(t("saved")); const nb = (await q(sb.from("bookings_v").select("*").eq("id", b.id)))[0]; bookingForm(nb); V.bookings(); } catch (e) { fail(e); } };
  if ($("#ms")) $("#ms").onclick = async () => {
    const cname = $("#fc").value.trim(); if (!cname || !$("#fd").value) return toast(t("required"), true);
    $("#ms").disabled = true;
    try {
      let cust = S.customers.find(c => c.name.toLowerCase() === cname.toLowerCase());
      if (!cust) { cust = await q(sb.from("customers").insert({ tenant_id: S.tenant.id, name: cname, phone: $("#fp").value || null }).select("id, name, phone").single()); S.customers.push(cust); }
      else if ($("#fp").value && $("#fp").value !== cust.phone) { await q(sb.from("customers").update({ phone: $("#fp").value }).eq("id", cust.id)); cust.phone = $("#fp").value; }
      const row = { tenant_id: S.tenant.id, customer_id: cust.id, package_id: $("#fk").value || null, status: $("#fs").value, event_date: $("#fd").value, start_time: $("#ft").value || null,
        location: $("#fl").value || null, guests: $("#fg").value === "" ? null : +$("#fg").value, price: +$("#fpr").value || 0, discount: +$("#fdi").value || 0, transport_fee: +$("#ftr").value || 0, notes: $("#fn").value || null };
      const saved = isNew ? await q(sb.from("bookings").insert(row).select("id").single()) : await q(sb.from("bookings").update(row).eq("id", b.id).select("id").single());
      const chosen = [...document.querySelectorAll("#ffl .chip.on")].map(c => c.dataset.id);
      await q(sb.from("booking_flavors").delete().eq("booking_id", saved.id));
      if (chosen.length) await q(sb.from("booking_flavors").insert(chosen.map(item_id => ({ tenant_id: S.tenant.id, booking_id: saved.id, item_id }))));
      closeM(); toast(t("saved")); V.bookings();
    } catch (e) { fail(e); $("#ms").disabled = false; }
  };
}

/* ---------- Events ---------- */
let eTab = "upcoming";
V.events = async () => {
  const rows = await q(sb.from("events").select("*").eq("tenant_id", S.tenant.id).order("event_date", { ascending: eTab === "upcoming" }));
  const today = new Date().toISOString().slice(0, 10);
  const list = rows.filter(e => eTab === "upcoming" ? e.event_date >= today : e.event_date < today);
  $("#view").innerHTML = `<div class="row" style="margin-bottom:12px"><button class="btn ${eTab === "upcoming" ? "p" : ""}" data-tab="upcoming">${t("upcoming")}</button><button class="btn ${eTab === "past" ? "p" : ""}" data-tab="past">${t("past")}</button>
   <span class="sp"></span>${can.eventsFull() ? `<button class="btn p" id="enew">+ ${t("newEvent")}</button>` : can.eventsOps() ? "" : `<span class="mute">${t("readOnly")}</span>`}</div>
   <div class="grid g2">${list.map(e => `<div class="card" style="cursor:pointer;margin:0" data-id="${e.id}"><div class="row"><b>${esc(e.name)}</b><span class="sp"></span>${tag(e.status)}</div>
   <div class="mute" style="margin:6px 0">${esc(e.event_date)} ${esc((e.start_time || "").slice(0, 5))} · ${esc(e.location || "")} · ${t(e.type)}</div>
   <div class="mute">${t("staff")}: <b>${e.staff_count}</b> · ${t("machines")}: <b>${e.machines}</b></div></div>`).join("") || `<p class="mute">—</p>`}</div>`;
  document.querySelectorAll("[data-tab]").forEach(b => b.onclick = () => { eTab = b.dataset.tab; V.events().catch(fail); });
  document.querySelectorAll(".card[data-id]").forEach(c => c.onclick = () => eventForm(rows.find(r => r.id === c.dataset.id)));
  if ($("#enew")) $("#enew").onclick = () => eventForm(null);
};
function eventForm(e) {
  const isNew = !e, full = can.eventsFull(), ops = can.eventsOps();
  e = e || { name: "", event_date: new Date().toISOString().slice(0, 10), type: "public_pos", status: "planned", staff_count: 1, machines: 1 };
  const df = dis(full && !e.booking_id || isNew), dop = dis(ops);
  modal(`<h2>${isNew ? t("newEvent") : esc(e.name)}</h2>${e.booking_id ? `<p class="mute">${t("booking")} ✓ — ${t("date")}/${t("location")} ← ${t("booking")}</p>` : ""}<div class="grid g2">
   <label class="f" style="grid-column:1/-1">${t("name")}<input id="en" value="${esc(e.name)}" ${dis(full)}></label>
   <label class="f">${t("date")}<input type="date" id="ed" value="${esc(e.event_date)}" ${df}></label><label class="f">${t("time")}<input type="time" id="et" value="${esc((e.start_time || "").slice(0, 5))}" ${df}></label>
   <label class="f">${t("location")}<input id="el" value="${esc(e.location || "")}" ${df}></label>
   <label class="f">${t("type")}<select id="ety" ${df}>${["private", "public_pos"].map(s => opt(s, t(s), s === e.type)).join("")}</select></label>
   <label class="f">${t("status")}<select id="es" ${dop}>${["planned", "live", "closed", "cancelled"].map(s => opt(s, t(s), s === e.status)).join("")}</select></label>
   <label class="f">${t("staff")}<input type="number" min="0" id="esc" value="${e.staff_count}" ${dop}></label><label class="f">${t("machines")}<input type="number" min="0" id="em" value="${e.machines}" ${dop}></label></div>
   <label class="f">${t("notes")}<textarea id="eno" rows="2" ${dop}>${esc(e.notes || "")}</textarea></label>
   <div class="row"><span class="sp"></span><button class="btn" id="mc">${t("close")}</button>${ops ? `<button class="btn p" id="ms">${t("save")}</button>` : ""}</div>`);
  $("#mc").onclick = closeM;
  if ($("#ms")) $("#ms").onclick = async () => {
    const row = { status: $("#es").value, staff_count: +$("#esc").value || 0, machines: +$("#em").value || 0, notes: $("#eno").value || null };
    if (full) { row.name = $("#en").value.trim(); if (!row.name) return toast(t("required"), true);
      if (!e.booking_id) Object.assign(row, { event_date: $("#ed").value, start_time: $("#et").value || null, location: $("#el").value || null, type: $("#ety").value }); }
    try { if (isNew) await q(sb.from("events").insert({ ...row, tenant_id: S.tenant.id })); else await q(sb.from("events").update(row).eq("id", e.id));
      closeM(); toast(t("saved")); V.events(); } catch (err) { fail(err); } };
}

/* ---------- Settings ---------- */
V.settings = async () => {
  await loadRef(S.tenant.id);
  const o = can.owner(), c = can.catalog(), tn = S.tenant, st = S.settings;
  const roles = ["owner", "partner", "staff", "viewer"];
  $("#view").innerHTML = `${o ? "" : `<p class="mute">${t("readOnly")}</p>`}
  <div class="card"><h3>${t("business")}</h3><div class="grid g3">
   <label class="f">${t("nameEn")}<input id="sn" value="${esc(tn.name)}" ${dis(o)}></label><label class="f">${t("nameAr")}<input id="sna" value="${esc(tn.name_ar || "")}" ${dis(o)}></label>
   <label class="f">${t("language")}<select id="sl" ${dis(o)}>${opt("ar", "العربية", tn.locale_default === "ar")}${opt("en", "English", tn.locale_default === "en")}</select></label>
   <label class="f">${t("currency")}<input id="scur" value="${esc(tn.currency)}" maxlength="3" ${dis(o)}></label><label class="f">${t("decimals")}<input id="sdec" type="number" min="0" max="3" value="${tn.currency_decimals}" ${dis(o)}></label></div>
   <h3>${t("pos")}</h3><div class="grid g3"><label class="f">${t("price100")}<input id="sp100" type="number" step="0.001" value="${esc(st["pos.price_per_100g"] ?? "")}" ${dis(o)}></label>
   <label class="f">${t("depositPct")}<input id="sdep" type="number" value="${esc(st["booking.deposit_pct"] ?? "")}" ${dis(o)}></label>
   <label class="f">${t("defTransport")}<input id="str" type="number" step="0.001" value="${esc(st["booking.default_transport_fee"] ?? "")}" ${dis(o)}></label></div>
   ${o ? `<button class="btn p" id="ssave">${t("save")}</button>` : ""}</div>

  <div class="card tbl"><h3>${t("packages")}</h3><table><thead><tr><th>${t("nameEn")}</th><th>${t("nameAr")}</th><th>${t("price")}</th><th>${t("hours")}</th><th>${t("inclFlavors")}</th><th>${t("machines")}</th><th>${t("overtime")}</th><th>${t("active")}</th><th></th></tr></thead><tbody>
   ${[...S.packages, null].map(p => (p || c) ? `<tr data-pk="${p?.id || ""}"><td><input data-k="name_en" value="${esc(p?.name_en || "")}" ${dis(c)}></td><td><input data-k="name_ar" value="${esc(p?.name_ar || "")}" ${dis(c)}></td>
     <td><input data-k="base_price" type="number" step="0.001" value="${p?.base_price ?? ""}" ${dis(c)}></td><td><input data-k="duration_hours" type="number" step="0.5" value="${p?.duration_hours ?? ""}" ${dis(c)}></td>
     <td><input data-k="included_flavors" type="number" value="${p?.included_flavors ?? ""}" ${dis(c)}></td><td><input data-k="machines" type="number" value="${p?.machines ?? 1}" ${dis(c)}></td>
     <td><input data-k="overtime_price_per_hour" type="number" step="0.001" value="${p?.overtime_price_per_hour ?? ""}" ${dis(c)}></td><td><input data-k="active" type="checkbox" ${p?.active !== false ? "checked" : ""} ${dis(c)} style="width:auto"></td>
     <td>${c ? `<button class="btn sm ${p ? "" : "p"}" data-savepk>${p ? t("save") : "+ " + t("add")}</button>` : ""}</td></tr>` : "").join("")}</tbody></table></div>

  <div class="card tbl"><h3>${t("flavors")}</h3><table><thead><tr><th>${t("nameEn")}</th><th>${t("nameAr")}</th><th>${t("active")}</th><th></th></tr></thead><tbody>
   ${[...S.flavors, null].map(f => (f || c) ? `<tr data-fl="${f?.id || ""}"><td><input data-k="name_en" value="${esc(f?.name_en || "")}" ${dis(c)}></td><td><input data-k="name_ar" value="${esc(f?.name_ar || "")}" ${dis(c)}></td>
     <td><input data-k="active" type="checkbox" ${f?.active !== false ? "checked" : ""} ${dis(c)} style="width:auto"></td><td>${c ? `<button class="btn sm ${f ? "" : "p"}" data-savefl>${f ? t("save") : "+ " + t("add")}</button>` : ""}</td></tr>` : "").join("")}</tbody></table></div>

  <div class="grid g2"><div class="card tbl"><h3>${t("partners")}</h3><table><thead><tr><th>${t("name")}</th><th>${t("share")}</th></tr></thead><tbody>
   ${S.partners.map(p => `<tr data-pa="${p.id}"><td><input data-k="name" value="${esc(p.name)}" ${dis(o)}></td><td><input data-k="share_pct" type="number" step="0.001" value="${p.share_pct}" ${dis(o)}></td></tr>`).join("")}</tbody></table>
   ${o ? `<div class="row" style="margin-top:8px"><span class="mute" id="psum"></span><span class="sp"></span><button class="btn sm p" id="pasave">${t("save")}</button></div>` : ""}</div>
  <div class="card tbl"><h3>${t("accounts")}</h3><table><tbody>${S.accounts.map(a => `<tr><td>${esc(nm(a))}</td><td><span class="tag">${t(a.type)}</span></td>${can.seePayments() ? `<td class="num">${money(a.opening_balance)}</td>` : ""}</tr>`).join("")}</tbody></table>
   ${o ? `<div class="grid g3" style="gap:6px;margin-top:8px"><input id="acn" placeholder="${t("nameEn")}"><input id="acna" placeholder="${t("nameAr")}"><select id="act">${["cash", "bank", "card", "wallet", "partner_personal"].map(x => opt(x, t(x))).join("")}</select><button class="btn sm" id="acadd">+ ${t("add")}</button></div>` : ""}</div></div>

  <div class="card tbl"><h3>${t("members")}</h3><table><thead><tr><th>${t("email")}</th><th>${t("name")}</th><th>${t("role")}</th><th>${t("active")}</th></tr></thead><tbody>
   ${S.members.map(m => `<tr data-mem="${m.id}"><td>${esc(m.email || "")}</td><td>${esc(m.display_name || "")}</td><td><select data-k="role" ${dis(o && m.user_id !== S.user.id)}>${roles.map(r => opt(r, t(r), r === m.role)).join("")}</select></td>
    <td><input data-k="active" type="checkbox" ${m.active ? "checked" : ""} ${dis(o && m.user_id !== S.user.id)} style="width:auto"></td></tr>`).join("")}</tbody></table>
   ${o ? `<h3 style="margin-top:14px">${t("invites")}</h3><table><tbody>${S.invites.map(i => `<tr><td>${esc(i.email)}</td><td>${t(i.role)}</td><td><button class="btn sm" data-delinv="${esc(i.email)}">${t("del")}</button></td></tr>`).join("") || `<tr><td class="mute">—</td></tr>`}</tbody></table>
   <div class="grid g3" style="gap:6px;margin-top:8px"><input id="ine" type="email" placeholder="${t("email")}"><select id="inr">${roles.map(r => opt(r, t(r), r === "staff")).join("")}</select><button class="btn sm" id="inadd">+ ${t("invite")}</button></div>` : ""}</div>`;

  const rowVals = tr => Object.fromEntries([...tr.querySelectorAll("[data-k]")].map(i => [i.dataset.k, i.type === "checkbox" ? i.checked : i.type === "number" ? (i.value === "" ? null : +i.value) : (i.value.trim() || null)]));
  const done = () => { toast(t("saved")); V.settings().catch(fail); };
  if ($("#ssave")) $("#ssave").onclick = async () => { try {
    await q(sb.from("tenants").update({ name: $("#sn").value.trim() || tn.name, name_ar: $("#sna").value.trim() || null, locale_default: $("#sl").value, currency: $("#scur").value.trim().toUpperCase() || "OMR", currency_decimals: +$("#sdec").value }).eq("id", tn.id));
    const kv = [["pos.price_per_100g", $("#sp100").value], ["booking.deposit_pct", $("#sdep").value], ["booking.default_transport_fee", $("#str").value]].filter(([, v]) => v !== "");
    await q(sb.from("settings").upsert(kv.map(([key, v]) => ({ tenant_id: tn.id, key, value: +v })), { onConflict: "tenant_id,key" })); done(); } catch (e) { fail(e); } };
  document.querySelectorAll("[data-savepk]").forEach(b => b.onclick = async () => { const tr = b.closest("tr"), v = rowVals(tr); if (!v.name_en) return toast(t("required"), true);
    try { if (tr.dataset.pk) await q(sb.from("packages").update(v).eq("id", tr.dataset.pk)); else await q(sb.from("packages").insert({ ...v, base_price: v.base_price || 0, machines: v.machines || 1, tenant_id: tn.id, sort: S.packages.length + 1 })); done(); } catch (e) { fail(e); } });
  document.querySelectorAll("[data-savefl]").forEach(b => b.onclick = async () => { const tr = b.closest("tr"), v = rowVals(tr); if (!v.name_en) return toast(t("required"), true);
    try { if (tr.dataset.fl) await q(sb.from("items").update(v).eq("id", tr.dataset.fl)); else await q(sb.from("items").insert({ ...v, tenant_id: tn.id, kind: "product", unit: "g", sort: S.flavors.length + 1 })); done(); } catch (e) { fail(e); } });
  const sumP = () => { const s = [...document.querySelectorAll("[data-pa] [data-k=share_pct]")].reduce((a, i) => a + (+i.value || 0), 0); if ($("#psum")) $("#psum").textContent = `Σ ${s.toFixed(3)}%`; return s; };
  document.querySelectorAll("[data-pa] [data-k=share_pct]").forEach(i => i.oninput = sumP); sumP();
  if ($("#pasave")) $("#pasave").onclick = async () => { if (Math.abs(sumP() - 100) > 0.01) return toast(t("shareSum"), true);
    try { for (const tr of document.querySelectorAll("[data-pa]")) await q(sb.from("partners").update(rowVals(tr)).eq("id", tr.dataset.pa)); done(); } catch (e) { fail(e); } };
  if ($("#acadd")) $("#acadd").onclick = async () => { if (!$("#acn").value.trim()) return toast(t("required"), true);
    try { await q(sb.from("accounts").insert({ tenant_id: tn.id, name_en: $("#acn").value.trim(), name_ar: $("#acna").value.trim() || null, type: $("#act").value })); done(); } catch (e) { fail(e); } };
  document.querySelectorAll("[data-mem] [data-k]").forEach(i => i.onchange = async () => { const tr = i.closest("tr");
    try { await q(sb.from("memberships").update(rowVals(tr)).eq("id", tr.dataset.mem)); done(); } catch (e) { fail(e); } });
  if ($("#inadd")) $("#inadd").onclick = async () => { const email = $("#ine").value.trim().toLowerCase(); if (!email.includes("@")) return toast(t("required"), true);
    try { await q(sb.from("invites").upsert({ tenant_id: tn.id, email, role: $("#inr").value })); done(); } catch (e) { fail(e); } };
  document.querySelectorAll("[data-delinv]").forEach(b => b.onclick = async () => { try { await q(sb.from("invites").delete().eq("tenant_id", tn.id).eq("email", b.dataset.delinv)); done(); } catch (e) { fail(e); } });
};

boot().catch(e => { fail(e); renderShell(`<div class="center"><div class="card login">${esc(e.message)}</div></div>`); });
