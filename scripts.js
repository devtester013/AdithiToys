const API_BASE_URL = "http://localhost:3000/api";

let categories = [];
let catalog = [];

const navEl = document.getElementById("category-nav");
const productGrid = document.getElementById("product-grid");
const productTemplate = document.getElementById("product-card-template");
const cartItemsEl = document.getElementById("cart-items");
const subtotalEl = document.getElementById("subtotal");
const totalEl = document.getElementById("total");
const clearCartBtn = document.getElementById("clear-cart");
const buyNowBtn = document.getElementById("buy-now");
const printBillBtn = document.getElementById("print-bill");
const exportReportBtn = document.getElementById("export-report");
const reportTableEl = document.getElementById("report-table");

const invoiceElements = {
  date: document.getElementById("invoice-date"),
  tableBody: document.querySelector("#invoice-table tbody"),
  subtotal: document.getElementById("invoice-subtotal"),
  total: document.getElementById("invoice-total"),
};

const cart = new Map();
const salesLog = [];
let activeCategory = "all";
const whatsappNumber = "919344323638";

const formatCurrency = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
  }).format(value);

const formatMonth = (date) =>
  new Intl.DateTimeFormat("en-IN", { month: "long", year: "numeric" }).format(
    date
  );

function renderNav() {
  navEl.innerHTML = "";

  const allButton = createCategoryButton("all", "All");
  navEl.appendChild(allButton);

  categories.forEach((cat) => {
    navEl.appendChild(createCategoryButton(cat.id, cat.label));
  });
}

function createCategoryButton(id, label) {
  const button = document.createElement("button");
  button.textContent = label;
  button.className = "category-nav__item";
  button.dataset.category = id;
  if (id === activeCategory) {
    button.classList.add("active");
  }
  return button;
}

function renderProducts() {
  productGrid.innerHTML = "";
  const filtered = catalog.filter(
    (item) => activeCategory === "all" || item.category === activeCategory
  );

  if (filtered.length === 0) {
    productGrid.innerHTML =
      "<p>No products to show for this category.</p>";
    return;
  }

  filtered.forEach((product) => {
    const clone = productTemplate.content.cloneNode(true);
    const card = clone.querySelector(".product-card");
    const imageUrl = product.images && product.images.length > 0 
      ? product.images[0] 
      : product.image || "";
    const fullImageUrl = imageUrl.startsWith("http") 
      ? imageUrl 
      : imageUrl.startsWith("/") 
      ? `http://localhost:3000${imageUrl}`
      : imageUrl;
    clone.querySelector(".product-card__image").src = fullImageUrl;
    clone.querySelector(".product-card__image").alt = product.name;
    clone.querySelector(".product-card__title").textContent = product.name;
    clone.querySelector(".product-card__desc").textContent =
      product.description;
    clone.querySelector(".product-card__price").textContent = formatCurrency(
      product.price
    );
    
    // Make card clickable to go to detail page
    card.style.cursor = "pointer";
    card.addEventListener("click", () => {
      window.location.href = `product-detail.html?id=${product.id}`;
    });
    
    const button = clone.querySelector("button");
    button.dataset.productId = product.id;
    button.addEventListener("click", (e) => {
      e.stopPropagation(); // Prevent card click
      addToCart(product.id);
    });
    productGrid.appendChild(clone);
  });
}

function addToCart(productId) {
  const product = catalog.find((item) => item.id === productId);
  if (!product) return;
  const existing = cart.get(productId) || { ...product, quantity: 0 };
  existing.quantity += 1;
  cart.set(productId, existing);
  updateCartUI();
}

function updateCartUI() {
  cartItemsEl.innerHTML = "";
  cart.forEach((item) => {
    const row = document.createElement("div");
    row.className = "cart-item";
    row.innerHTML = `
      <div class="cart-item__info">
        <span class="cart-item__name">${item.name}</span>
        <small>${formatCurrency(item.price)}</small>
      </div>
      <div class="cart-item__controls" data-id="${item.id}">
        <button data-action="decrement">-</button>
        <span>${item.quantity}</span>
        <button data-action="increment">+</button>
        <button data-action="remove">×</button>
      </div>
    `;
    cartItemsEl.appendChild(row);
  });

  const totals = calculateTotals();
  subtotalEl.textContent = formatCurrency(totals.subtotal);
  totalEl.textContent = formatCurrency(totals.total);
}

function calculateTotals() {
  const subtotal = Array.from(cart.values()).reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );
  return { subtotal, total: subtotal };
}

function handleCartControls(event) {
  const target = event.target;
  if (!(target instanceof HTMLElement)) return;
  const action = target.dataset.action;
  if (!action) return;
  const id = target.parentElement?.dataset.id;
  if (!id) return;

  const item = cart.get(id);
  if (!item) return;

  if (action === "increment") {
    item.quantity += 1;
  } else if (action === "decrement") {
    item.quantity = Math.max(1, item.quantity - 1);
  } else if (action === "remove") {
    cart.delete(id);
  }
  updateCartUI();
}

function clearCart() {
  cart.clear();
  updateCartUI();
}

function ensureCartNotEmpty() {
  if (cart.size === 0) {
    alert("Add at least one item to the cart to proceed.");
    return false;
  }
  return true;
}

function createSnapshot() {
  const totals = calculateTotals();
  return {
    createdAt: new Date(),
    items: Array.from(cart.values()).map((item) => ({
      id: item.id,
      name: item.name,
      price: item.price,
      quantity: item.quantity,
    })),
    subtotal: totals.subtotal,
    total: totals.total,
  };
}

function populateInvoice(snapshot) {
  invoiceElements.date.textContent = `Date: ${snapshot.createdAt.toLocaleString(
    "en-IN"
  )}`;
  invoiceElements.tableBody.innerHTML = "";
  snapshot.items.forEach((item) => {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${item.name}</td>
      <td>${item.quantity}</td>
      <td>${formatCurrency(item.price)}</td>
      <td>${formatCurrency(item.price * item.quantity)}</td>
    `;
    invoiceElements.tableBody.appendChild(tr);
  });

  invoiceElements.subtotal.textContent = formatCurrency(snapshot.subtotal);
  invoiceElements.total.textContent = formatCurrency(snapshot.total);
}

function logSale(snapshot) {
  salesLog.push(snapshot);
  updateReportTable();
}

function updateReportTable() {
  if (salesLog.length === 0) {
    reportTableEl.innerHTML = "<p>No sales recorded yet.</p>";
    return;
  }

  const grouped = salesLog.reduce((acc, sale) => {
    const key = formatMonth(sale.createdAt);
    if (!acc[key]) {
      acc[key] = { revenue: 0, orders: 0 };
    }
    acc[key].orders += 1;
    acc[key].revenue += sale.total;
    return acc;
  }, {});

  const table = document.createElement("table");
  table.innerHTML = `
    <thead>
      <tr>
        <th>Month</th>
        <th>Orders</th>
        <th>Revenue</th>
      </tr>
    </thead>
    <tbody>
      ${Object.entries(grouped)
        .map(
          ([month, values]) => `
        <tr>
          <td>${month}</td>
          <td>${values.orders}</td>
          <td>${formatCurrency(values.revenue)}</td>
        </tr>
      `
        )
        .join("")}
    </tbody>
  `;

  reportTableEl.innerHTML = "";
  reportTableEl.appendChild(table);
}

function buildWhatsappMessage(snapshot) {
  const lines = [
    "Hello! I'd like to order the following items:",
    ...snapshot.items.map(
      (item) =>
        `• ${item.name} x${item.quantity} = ${formatCurrency(
          item.price * item.quantity
        )}`
    ),
    `Total: ${formatCurrency(snapshot.total)}`,
  ];
  return encodeURIComponent(lines.join("\n"));
}

function openWhatsapp(snapshot) {
  const url = `https://wa.me/${whatsappNumber}?text=${buildWhatsappMessage(
    snapshot
  )}`;
  window.open(url, "_blank");
}

function exportReport() {
  if (salesLog.length === 0) {
    alert("No sales data to export yet.");
    return;
  }
  const win = window.open("", "_blank");
  if (!win) return;
  win.document.write("<title>Monthly Sales Report</title>");
  win.document.write(reportTableEl.innerHTML);
  win.document.close();
  win.focus();
}

function handleNavClick(event) {
  const button = event.target.closest(".category-nav__item");
  if (!button) return;
  activeCategory = button.dataset.category || "all";
  renderNav();
  renderProducts();
}

function bindEvents() {
  navEl.addEventListener("click", handleNavClick);
  cartItemsEl.addEventListener("click", handleCartControls);
  clearCartBtn.addEventListener("click", clearCart);
  buyNowBtn.addEventListener("click", () => {
    if (!ensureCartNotEmpty()) return;
    const snapshot = createSnapshot();
    openWhatsapp(snapshot);
    logSale(snapshot);
    clearCart();
  });
  printBillBtn.addEventListener("click", () => {
    if (!ensureCartNotEmpty()) return;
    const snapshot = createSnapshot();
    populateInvoice(snapshot);
    logSale(snapshot);
    window.print();
    clearCart();
  });
  exportReportBtn.addEventListener("click", exportReport);
}

async function fetchCatalog() {
  try {
    productGrid.innerHTML = "<p>Loading products...</p>";
    const response = await fetch(`${API_BASE_URL}/catalog`);
    
    if (!response.ok) {
      throw new Error("Failed to fetch catalog");
    }
    
    const data = await response.json();
    categories = data.categories || [];
    catalog = data.products || [];
    
    renderNav();
    renderProducts();
  } catch (error) {
    console.error("Error fetching catalog:", error);
    productGrid.innerHTML = `<p style="color: #c0392b;">Error loading products. Please make sure the server is running on port 3000.</p>`;
  }
}

function init() {
  fetchCatalog();
  bindEvents();
  updateReportTable();
  
  // Check if we need to add item to cart from detail page
  const addToCartId = sessionStorage.getItem("addToCart");
  if (addToCartId) {
    sessionStorage.removeItem("addToCart");
    // Wait for catalog to load, then add to cart
    setTimeout(() => {
      addToCart(addToCartId);
    }, 500);
  }
}

document.addEventListener("DOMContentLoaded", init);

