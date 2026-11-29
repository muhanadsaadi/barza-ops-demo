// In-memory stand-in for supabase-js, used only when the URL ends with #mock (UI testing, no real data).
export function createMock() {
  const T = "t1", id = () => Math.random().toString(36).slice(2, 10), today = new Date().toISOString().slice(0, 10);
  const day = n => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
  const db = {
    tenants: [{ id: T, name: "Demo Rentals", name_ar: "ديمو للتأجير", currency: "OMR", currency_decimals: 3, locale_default: "ar" }],
    settings: [{ tenant_id: T, key: "pos.price_per_100g", value: 0.7 }, { tenant_id: T, key: "booking.deposit_pct", value: 30 }, { tenant_id: T, key: "booking.default_transport_fee", value: 10 }],
    packages: [{ id: "p1", tenant_id: T, name_en: "Mini", name_ar: "ميني", base_price: 85, duration_hours: 2, included_flavors: 2, machines: 1, active: true, sort: 1 },
               { id: "p2", tenant_id: T, name_en: "Classic", name_ar: "كلاسيك", base_price: 140, duration_hours: 3, included_flavors: 3, machines: 1, active: true, sort: 2 }],
    items: [{ id: "f1", tenant_id: T, kind: "product", name_en: "Vanilla", name_ar: "فانيلا", active: true, sort: 1 }, { id: "f2", tenant_id: T, kind: "product", name_en: "Mango", name_ar: "مانجو", active: true, sort: 2 }],
    accounts: [{ id: "a1", tenant_id: T, name_en: "Cash box", name_ar: "الصندوق", type: "cash", opening_balance: 250, active: true, created_at: "1" }],
    partners: [{ id: "pa", tenant_id: T, name: "Partner A", share_pct: 50 }, { id: "pb", tenant_id: T, name: "Partner B", share_pct: 50 }],
    customers: [{ id: "c1", tenant_id: T, name: "Al Noor School", phone: "9xxx" }],
    memberships: [{ id: "m1", tenant_id: T, user_id: "u1", email: "demo-owner@example.test", display_name: "Mock Owner", role: new URLSearchParams(location.search).get("role") || "owner", active: true }],
    invites: [], payments: [{ id: "y1", tenant_id: T, booking_id: "b1", kind: "deposit", amount: 50, account_id: "a1", paid_at: today + "T10:00" }],
    bookings: [{ id: "b1", tenant_id: T, number: "BK-0001", customer_id: "c1", package_id: "p2", event_date: day(5), start_time: "16:00:00", location: "Al Khuwair", guests: 300, status: "confirmed", price: 140, discount: 0, transport_fee: 10 }],
    booking_flavors: [{ tenant_id: T, booking_id: "b1", item_id: "f1" }],
    events: [{ id: "e1", tenant_id: T, booking_id: "b1", name: "Al Noor School — BK-0001", event_date: day(5), location: "Al Khuwair", type: "private", status: "planned", staff_count: 2, machines: 1 },
             { id: "e2", tenant_id: T, name: "Winter Fair", event_date: day(-2), location: "Expo", type: "public_pos", status: "closed", staff_count: 2, machines: 2 }]
  };
  window.__mockdb = db;
  const view = name => name !== "bookings_v" ? db[name] : db.bookings.map(b => { const c = db.customers.find(x => x.id === b.customer_id) || {};
    return { ...b, total: b.price - b.discount + b.transport_fee, customer_name: c.name, customer_phone: c.phone,
      paid: db.payments.filter(p => p.booking_id === b.id).reduce((a, p) => a + (p.kind === "refund" ? -p.amount : p.amount), 0) }; });
  function from(name) {
    let op = "select", payload = null, filters = [], ord = null, single = false;
    const b = {
      select() { return b; }, eq(k, v) { filters.push(r => r[k] === v); return b; }, order(k, o = {}) { ord = [k, o.ascending !== false]; return b; },
      single() { single = true; return b; }, insert(p) { op = "insert"; payload = p; return b; }, update(p) { op = "update"; payload = p; return b; },
      upsert(p) { op = "upsert"; payload = p; return b; }, delete() { op = "delete"; return b; },
      then(res, rej) { try { res(run()); } catch (e) { rej(e); } }
    };
    function run() {
      const tbl = db[name]; let rows;
      if (op === "insert" || op === "upsert") {
        rows = [].concat(payload).map(r => ({ id: id(), created_at: String(Date.now()), ...(name === "payments" ? { paid_at: new Date().toISOString() } : {}), ...r }));
        if (name === "bookings") rows.forEach(r => r.number = "BK-" + String(tbl.length + 1).padStart(4, "0"));
        if (op === "upsert" && name === "settings") rows.forEach(r => { const i = tbl.findIndex(x => x.key === r.key); if (i >= 0) tbl.splice(i, 1); });
        tbl.push(...rows);
      } else {
        rows = view(name).filter(r => filters.every(f => f(r)));
        if (op === "update") rows = tbl.filter(r => filters.every(f => f(r))).map(r => Object.assign(r, payload));
        if (op === "delete") { const keep = tbl.filter(r => !filters.every(f => f(r))); tbl.length = 0; tbl.push(...keep); rows = []; }
        if (ord) rows = [...rows].sort((a, c) => (a[ord[0]] > c[ord[0]] ? 1 : -1) * (ord[1] ? 1 : -1));
      }
      return { data: single ? rows[0] ?? null : rows, error: null };
    }
    return b;
  }
  let session = null;
  return {
    from, rpc: async () => ({ data: 0, error: null }),
    auth: {
      getSession: async () => ({ data: { session } }),
      signInWithPassword: async ({ email }) => { session = { user: { id: "u1", email } }; return { data: { user: session.user }, error: null }; },
      signOut: async () => { session = null; return { error: null }; }
    }
  };
}
