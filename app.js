/* Rk kalan corner - simple POS + menu CRUD + reports (localStorage) */

(() => {
  "use strict";

  const MENU_KEY = "rk_menu_v1";
  const CART_KEY = "rk_cart_v1";
  const ORDERS_KEY = "rk_orders_v1";
  const TAX_RATE = 0; // keep 0 unless you want tax later

  /** @type {HTMLElement} */
  const $ = (sel) => document.querySelector(sel);
  /** @type {(sel: string) => HTMLElement[]} */
  const $$ = (sel) => Array.from(document.querySelectorAll(sel));

  const money = (n) => `₹${Math.round(n)}`;
  const clampInt = (n, min, max) => Math.max(min, Math.min(max, n | 0));

  const nowIso = () => new Date().toISOString();
  const dateKey = (dt) => new Date(dt).toISOString().slice(0, 10); // YYYY-MM-DD
  const monthKey = (dt) => new Date(dt).toISOString().slice(0, 7); // YYYY-MM

  const uid = () => `${Date.now()}-${Math.random().toString(16).slice(2)}`;

  function safeParse(json, fallback) {
    try {
      const v = JSON.parse(json);
      return v ?? fallback;
    } catch {
      return fallback;
    }
  }

  function load(key, fallback) {
    return safeParse(localStorage.getItem(key) ?? "", fallback);
  }
  function save(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
  }

  function getDefaultMenu() {
    // Open-source images (Unsplash). These URLs can be replaced anytime in Manage Menu.
    const mushroomRice =
      "https://images.unsplash.com/photo-1540189549336-e6e99c3679fe?auto=format&fit=crop&w=800&q=60";
    const mushroomBiryani =
      "https://images.unsplash.com/photo-1631515242808-497c3fbd3972?auto=format&fit=crop&w=800&q=60";
    const mushroomChukka =
      "https://images.unsplash.com/photo-1604908554168-5c9f24b2e9c6?auto=format&fit=crop&w=800&q=60";
    const mushroom65 =
      "https://images.unsplash.com/photo-1608039829572-78524f79c4c7?auto=format&fit=crop&w=800&q=60";

    const paneerRice =
      "https://images.unsplash.com/photo-1604908177071-476b85d34ed2?auto=format&fit=crop&w=800&q=60";
    const paneerChukka =
      "https://images.unsplash.com/photo-1628294895950-9805252327bc?auto=format&fit=crop&w=800&q=60";
    const paneer65 =
      "https://images.unsplash.com/photo-1619526881542-c81baff85f44?auto=format&fit=crop&w=800&q=60";

    return [
      {
        id: uid(),
        name: "masuroom rice",
        price: 100,
        category: "Mushroom",
        imageUrl: mushroomRice,
        active: true,
      },
      {
        id: uid(),
        name: "masuroom briayni",
        price: 80,
        category: "Mushroom",
        imageUrl: mushroomBiryani,
        active: true,
      },
      {
        id: uid(),
        name: "mashroom chukka",
        price: 90,
        category: "Mushroom",
        imageUrl: mushroomChukka,
        active: true,
      },
      {
        id: uid(),
        name: "mashuroom 65",
        price: 50,
        category: "Mushroom",
        imageUrl: mushroom65,
        active: true,
      },
      { id: uid(), name: "paneer rice", price: 100, category: "Paneer", imageUrl: paneerRice, active: true },
      {
        id: uid(),
        name: "paneer chukka",
        price: 90,
        category: "Paneer",
        imageUrl: paneerChukka,
        active: true,
      },
      { id: uid(), name: "paneer 65", price: 50, category: "Paneer", imageUrl: paneer65, active: true },
    ];
  }

  function ensureSeedData() {
    const menu = load(MENU_KEY, null);
    if (!Array.isArray(menu) || menu.length === 0) {
      save(MENU_KEY, getDefaultMenu());
    }
    const cart = load(CART_KEY, null);
    if (!Array.isArray(cart)) {
      save(CART_KEY, []);
    }
    const orders = load(ORDERS_KEY, null);
    if (!Array.isArray(orders)) {
      save(ORDERS_KEY, []);
    }
  }

  function loadMenu() {
    return load(MENU_KEY, []);
  }
  function saveMenu(menu) {
    save(MENU_KEY, menu);
  }
  function loadCart() {
    return load(CART_KEY, []);
  }
  function saveCart(cart) {
    save(CART_KEY, cart);
  }
  function loadOrders() {
    return load(ORDERS_KEY, []);
  }
  function saveOrders(orders) {
    save(ORDERS_KEY, orders);
  }

  function setActiveView(viewName) {
    $$(".tab").forEach((t) => t.classList.toggle("is-active", t.dataset.tab === viewName));
    $$(".view").forEach((v) => v.classList.toggle("is-active", v.dataset.view === viewName));
    if (viewName === "reports") {
      renderReport();
    }
  }

  function groupByCategory(items) {
    /** @type {Record<string, any[]>} */
    const g = {};
    for (const it of items) {
      const k = it.category || "Other";
      (g[k] ||= []).push(it);
    }
    return g;
  }

  function renderMenu() {
    const menuEl = $("#menu-list");
    const q = ($("#menu-search").value || "").trim().toLowerCase();
    const menu = loadMenu().filter((m) => m.active);
    const filtered = q ? menu.filter((m) => `${m.name} ${m.category}`.toLowerCase().includes(q)) : menu;

    const groups = groupByCategory(filtered);
    const cats = Object.keys(groups).sort((a, b) => a.localeCompare(b));

    if (filtered.length === 0) {
      menuEl.innerHTML = `<div class="empty">No matching items.</div>`;
      return;
    }

    const html = cats
      .map((cat) => {
        const items = groups[cat].slice().sort((a, b) => a.name.localeCompare(b.name));
        const cards = items
          .map((it) => {
            const img = it.imageUrl
              ? `<img class="card__img" src="${escapeHtmlAttr(it.imageUrl)}" alt="${escapeHtmlAttr(it.name)}" loading="lazy" />`
              : "";
            return `
              <article class="card" data-item-id="${it.id}">
                ${img}
                <div class="card__body">
                  <div>
                    <p class="card__title">${escapeHtml(it.name)}</p>
                    <div class="card__meta">${escapeHtml(cat)} • <span class="price">${money(
              it.price
            )}</span></div>
                  </div>
                  <button class="btn btn--accent" type="button" data-action="add" data-item-id="${it.id}">
                    Add
                  </button>
                </div>
              </article>
            `;
          })
          .join("");
        return cards;
      })
      .join("");

    menuEl.innerHTML = html;
  }

  function escapeHtml(s) {
    return String(s)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
  }
  function escapeHtmlAttr(s) {
    return escapeHtml(s);
  }

  function cartTotals(cart) {
    const subtotal = cart.reduce((sum, l) => sum + l.price * l.quantity, 0);
    const tax = Math.round(subtotal * TAX_RATE);
    const grand = subtotal + tax;
    return { subtotal, tax, grand };
  }

  function renderCart() {
    const linesEl = $("#cart-lines");
    const cart = loadCart();
    const menu = loadMenu();

    // clean-up: remove lines whose menu item was deleted
    const ids = new Set(menu.map((m) => m.id));
    const cleaned = cart.filter((l) => ids.has(l.menuItemId) && l.quantity > 0);
    if (cleaned.length !== cart.length) saveCart(cleaned);

    const used = loadCart();
    $("#cart-count").textContent = `${used.reduce((s, l) => s + l.quantity, 0)} items`;

    if (used.length === 0) {
      linesEl.innerHTML = `<div class="empty">Cart is empty. Click any item to add.</div>`;
    } else {
      linesEl.innerHTML = used
        .map((l) => {
          const lineTotal = l.price * l.quantity;
          return `
            <div class="cart-line">
              <div>
                <div class="cart-line__name">${escapeHtml(l.name)}</div>
                <div class="cart-line__sub">${money(l.price)} × ${l.quantity} = ${money(lineTotal)}</div>
              </div>
              <div class="qty">
                <button class="btn qty__btn" type="button" data-action="dec" data-item-id="${l.menuItemId}">-</button>
                <div class="qty__val">${l.quantity}</div>
                <button class="btn qty__btn" type="button" data-action="inc" data-item-id="${l.menuItemId}">+</button>
              </div>
            </div>
          `;
        })
        .join("");
    }

    const { subtotal, tax, grand } = cartTotals(used);
    $("#subtotal").textContent = money(subtotal);
    $("#tax").textContent = money(tax);
    $("#grand-total").textContent = money(grand);
    $("#pay-amount").textContent = `Pay ${money(grand)}`;
  }

  function addToCart(itemId) {
    const menu = loadMenu();
    const item = menu.find((m) => m.id === itemId && m.active);
    if (!item) return;

    const cart = loadCart();
    const line = cart.find((l) => l.menuItemId === itemId);
    if (line) {
      line.quantity = clampInt(line.quantity + 1, 1, 999);
    } else {
      cart.push({ menuItemId: item.id, name: item.name, price: item.price, quantity: 1 });
    }
    saveCart(cart);
    renderCart();
  }

  function changeQty(itemId, delta) {
    const cart = loadCart();
    const line = cart.find((l) => l.menuItemId === itemId);
    if (!line) return;
    line.quantity = clampInt(line.quantity + delta, 0, 999);
    const filtered = cart.filter((l) => l.quantity > 0);
    saveCart(filtered);
    renderCart();
  }

  function clearCart() {
    saveCart([]);
    renderCart();
  }

  function buildPrintBill() {
    const cart = loadCart();
    const { subtotal, tax, grand } = cartTotals(cart);
    const billId = `BILL-${new Date().toISOString().replaceAll(/[-:TZ.]/g, "").slice(0, 14)}`;
    const dt = new Date();

    $("#print-date").textContent = dt.toLocaleString();
    $("#print-bill-id").textContent = billId;
    $("#print-lines").innerHTML =
      cart.length === 0
        ? `<div class="print-line"><span>No items</span><span>${money(0)}</span></div>`
        : cart
            .map(
              (l) => `
                <div class="print-line">
                  <div>
                    <div>${escapeHtml(l.name)}</div>
                    <div class="print-line__sub">${money(l.price)} × ${l.quantity}</div>
                  </div>
                  <div><strong>${money(l.price * l.quantity)}</strong></div>
                </div>
              `
            )
            .join("");

    $("#print-subtotal").textContent = money(subtotal);
    $("#print-tax").textContent = money(tax);
    $("#print-grand").textContent = money(grand);

    return { billId, dateTime: nowIso(), items: cart, subtotal, tax, totalAmount: grand };
  }

  function recordOrder(order) {
    const orders = loadOrders();
    orders.push({
      id: order.billId,
      dateTime: order.dateTime,
      items: order.items,
      totalAmount: order.totalAmount,
    });
    saveOrders(orders);
  }

  function printBillAndRecord() {
    const cart = loadCart();
    if (cart.length === 0) {
      alert("Cart is empty.");
      return;
    }
    const bill = buildPrintBill();
    recordOrder(bill);
    window.print();
    clearCart();
  }

  // ADMIN CRUD
  function renderAdminMenu() {
    const tbody = $("#admin-menu-table");
    const menu = loadMenu().slice().sort((a, b) => a.name.localeCompare(b.name));
    tbody.innerHTML =
      menu.length === 0
        ? `<tr><td colspan="5">No menu items.</td></tr>`
        : menu
            .map((m) => {
              return `
              <tr>
                <td>${escapeHtml(m.name)}</td>
                <td>${escapeHtml(m.category || "Other")}</td>
                <td>${money(m.price)}</td>
                <td>${m.active ? "Yes" : "No"}</td>
                <td>
                  <div class="row-actions">
                    <button class="btn btn--accent" type="button" data-action="edit" data-item-id="${m.id}">Edit</button>
                    <button class="btn btn--danger" type="button" data-action="delete" data-item-id="${m.id}">Delete</button>
                  </div>
                </td>
              </tr>
            `;
            })
            .join("");
  }

  function setMenuFormMode(mode, item) {
    if (mode === "add") {
      $("#menu-form-id").value = "";
      $("#menu-name").value = "";
      $("#menu-price").value = "";
      $("#menu-category").value = "Mushroom";
      $("#menu-image").value = "";
      $("#menu-active").checked = true;
      $("#menu-submit").textContent = "Add Item";
      return;
    }
    $("#menu-form-id").value = item.id;
    $("#menu-name").value = item.name;
    $("#menu-price").value = String(item.price);
    $("#menu-category").value = item.category || "Other";
    $("#menu-image").value = item.imageUrl || "";
    $("#menu-active").checked = !!item.active;
    $("#menu-submit").textContent = "Update Item";
  }

  function handleMenuFormSubmit(e) {
    e.preventDefault();
    const id = ($("#menu-form-id").value || "").trim();
    const name = ($("#menu-name").value || "").trim();
    const price = Number($("#menu-price").value);
    const category = $("#menu-category").value;
    const imageUrl = ($("#menu-image").value || "").trim();
    const active = $("#menu-active").checked;

    if (!name) return alert("Name is required.");
    if (!Number.isFinite(price) || price <= 0) return alert("Price must be a positive number.");

    const menu = loadMenu();
    if (id) {
      const existing = menu.find((m) => m.id === id);
      if (!existing) return alert("Item not found.");
      existing.name = name;
      existing.price = Math.round(price);
      existing.category = category;
      existing.imageUrl = imageUrl;
      existing.active = active;
    } else {
      menu.push({
        id: uid(),
        name,
        price: Math.round(price),
        category,
        imageUrl,
        active,
      });
    }
    saveMenu(menu);
    setMenuFormMode("add");
    renderAdminMenu();
    renderMenu();
    renderCart(); // in case prices changed
  }

  function handleAdminAction(action, itemId) {
    const menu = loadMenu();
    const item = menu.find((m) => m.id === itemId);
    if (!item) return;

    if (action === "edit") {
      setMenuFormMode("edit", item);
      setActiveView("manage");
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    if (action === "delete") {
      if (!confirm(`Delete "${item.name}"?`)) return;
      const next = menu.filter((m) => m.id !== itemId);
      saveMenu(next);
      renderAdminMenu();
      renderMenu();
      renderCart();
      return;
    }
  }

  // REPORTS
  function getSelectedReportMonth() {
    const el = $("#report-month");
    if (!el.value) {
      // default to current month
      el.value = new Date().toISOString().slice(0, 7);
    }
    return el.value; // YYYY-MM
  }

  function renderReport() {
    const orders = loadOrders();
    const mKey = getSelectedReportMonth();

    const filtered = orders.filter((o) => monthKey(o.dateTime) === mKey);
    const empty = $("#report-empty");
    const content = $("#report-content");

    if (filtered.length === 0) {
      empty.style.display = "block";
      content.style.display = "none";
      return;
    }
    empty.style.display = "none";
    content.style.display = "block";

    /** @type {Record<string, number>} */
    const byDay = {};
    /** @type {Record<string, {qty:number, amount:number}>} */
    const byItem = {};

    for (const o of filtered) {
      const dk = dateKey(o.dateTime);
      byDay[dk] = (byDay[dk] || 0) + (o.totalAmount || 0);
      for (const it of o.items || []) {
        const k = it.name || "Unknown";
        byItem[k] ||= { qty: 0, amount: 0 };
        byItem[k].qty += it.quantity || 0;
        byItem[k].amount += (it.price || 0) * (it.quantity || 0);
      }
    }

    const dayRows = Object.entries(byDay)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([d, amt]) => `<tr><td>${d}</td><td>${money(amt)}</td></tr>`)
      .join("");

    const itemRows = Object.entries(byItem)
      .sort((a, b) => b[1].amount - a[1].amount)
      .map(
        ([name, v]) =>
          `<tr><td>${escapeHtml(name)}</td><td>${v.qty}</td><td>${money(v.amount)}</td></tr>`
      )
      .join("");

    $("#report-by-day").innerHTML = dayRows || `<tr><td colspan="2">No data</td></tr>`;
    $("#report-by-item").innerHTML = itemRows || `<tr><td colspan="3">No data</td></tr>`;
  }

  function resetMenuToDefault() {
    if (!confirm("Reset menu to default items? This will overwrite your saved menu.")) return;
    saveMenu(getDefaultMenu());
    renderMenu();
    renderAdminMenu();
  }

  function clearSalesData() {
    if (!confirm("Clear all recorded sales/orders?")) return;
    saveOrders([]);
    renderReport();
  }

  // EVENTS
  function wireEvents() {
    $$(".tab").forEach((tab) => {
      tab.addEventListener("click", () => setActiveView(tab.dataset.tab));
    });

    $("#menu-search").addEventListener("input", renderMenu);

    $("#menu-list").addEventListener("click", (e) => {
      const btn = /** @type {HTMLElement|null} */ (e.target.closest("[data-action='add']"));
      if (!btn) return;
      const itemId = btn.getAttribute("data-item-id");
      if (!itemId) return;
      addToCart(itemId);
    });

    $("#cart-lines").addEventListener("click", (e) => {
      const btn = /** @type {HTMLElement|null} */ (e.target.closest("[data-action]"));
      if (!btn) return;
      const action = btn.getAttribute("data-action");
      const itemId = btn.getAttribute("data-item-id");
      if (!action || !itemId) return;
      if (action === "inc") changeQty(itemId, +1);
      if (action === "dec") changeQty(itemId, -1);
    });

    $("#btn-clear").addEventListener("click", clearCart);
    $("#btn-print").addEventListener("click", printBillAndRecord);
    $("#btn-pay").addEventListener("click", () => {
      const cart = loadCart();
      if (cart.length === 0) return alert("Add items to cart first.");
      $("#btn-pay").textContent = "Scan QR to Pay";
      setTimeout(() => ($("#btn-pay").textContent = "Pay Now"), 1200);
    });

    $("#menu-form").addEventListener("submit", handleMenuFormSubmit);
    $("#menu-cancel").addEventListener("click", () => setMenuFormMode("add"));

    $("#admin-menu-table").addEventListener("click", (e) => {
      const btn = /** @type {HTMLElement|null} */ (e.target.closest("[data-action]"));
      if (!btn) return;
      const action = btn.getAttribute("data-action");
      const itemId = btn.getAttribute("data-item-id");
      if (!action || !itemId) return;
      handleAdminAction(action, itemId);
    });

    $("#btn-reset-menu").addEventListener("click", resetMenuToDefault);

    $("#btn-refresh-report").addEventListener("click", renderReport);
    $("#report-month").addEventListener("change", renderReport);
    $("#btn-clear-sales").addEventListener("click", clearSalesData);
  }

  function init() {
    ensureSeedData();
    wireEvents();
    setMenuFormMode("add");
    renderMenu();
    renderCart();
    renderAdminMenu();
    renderReport();
  }

  window.addEventListener("DOMContentLoaded", init);
})();

