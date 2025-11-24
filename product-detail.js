const API_BASE_URL = "http://localhost:3000/api";
const whatsappNumber = "919344323638";

// Get product ID from URL
const urlParams = new URLSearchParams(window.location.search);
const productId = urlParams.get("id");

let product = null;
let currentImageIndex = 0;
let productImages = [];

// Elements
const loadingEl = document.getElementById("loading");
const errorEl = document.getElementById("error");
const contentEl = document.getElementById("product-content");
const productNameEl = document.getElementById("product-name");
const productCategoryEl = document.getElementById("product-category");
const productDescriptionEl = document.getElementById("product-description");
const productPriceEl = document.getElementById("product-price");
const mainImageEl = document.getElementById("main-image");
const thumbnailGalleryEl = document.getElementById("thumbnail-gallery");
const addToCartBtn = document.getElementById("add-to-cart-btn");
const buyNowBtn = document.getElementById("buy-now-btn");
const zoomModal = document.getElementById("zoom-modal");
const zoomImageEl = document.getElementById("zoom-image");
const zoomCloseBtn = document.getElementById("zoom-close");
const zoomPrevBtn = document.getElementById("zoom-prev");
const zoomNextBtn = document.getElementById("zoom-next");
const zoomBtn = document.getElementById("zoom-btn");

const formatCurrency = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
  }).format(value);

function getImageUrl(imagePath) {
  if (!imagePath) return "";
  if (imagePath.startsWith("http")) return imagePath;
  return `${API_BASE_URL.replace("/api", "")}${imagePath}`;
}

async function fetchProduct() {
  if (!productId) {
    showError("Product ID not found in URL");
    return;
  }

  try {
    const response = await fetch(`${API_BASE_URL}/products/${productId}`);
    
    if (!response.ok) {
      throw new Error("Product not found");
    }

    product = await response.json();
    
    // Get images array (use images if available, otherwise fallback to single image)
    productImages = product.images && Array.isArray(product.images) && product.images.length > 0
      ? product.images
      : product.image
      ? [product.image]
      : [];

    if (productImages.length === 0) {
      showError("Product images not available");
      return;
    }

    renderProduct();
  } catch (error) {
    showError(`Failed to load product: ${error.message}`);
  }
}

function renderProduct() {
  // Hide loading, show content
  loadingEl.style.display = "none";
  contentEl.style.display = "block";

  // Set product info
  productNameEl.textContent = product.name;
  productDescriptionEl.textContent = product.description;
  productPriceEl.textContent = formatCurrency(product.price);

  // Get category label
  fetch(`${API_BASE_URL}/categories`)
    .then((res) => res.json())
    .then((categories) => {
      const category = categories.find((c) => c.id === product.category);
      productCategoryEl.textContent = category ? category.label : product.category;
    })
    .catch(() => {
      productCategoryEl.textContent = product.category;
    });

  // Render images
  renderImages();

  // Set up event listeners
  setupEventListeners();
}

function renderImages() {
  // Set main image
  currentImageIndex = 0;
  updateMainImage();

  // Render thumbnails
  thumbnailGalleryEl.innerHTML = "";
  productImages.forEach((imagePath, index) => {
    const thumb = document.createElement("div");
    thumb.className = `thumbnail ${index === 0 ? "active" : ""}`;
    thumb.innerHTML = `<img src="${getImageUrl(imagePath)}" alt="Thumbnail ${index + 1}" />`;
    thumb.addEventListener("click", () => selectImage(index));
    thumbnailGalleryEl.appendChild(thumb);
  });
}

function updateMainImage() {
  if (productImages.length === 0) return;
  const imageUrl = getImageUrl(productImages[currentImageIndex]);
  mainImageEl.src = imageUrl;
  mainImageEl.alt = product.name;
}

function selectImage(index) {
  currentImageIndex = index;
  updateMainImage();
  
  // Update active thumbnail
  document.querySelectorAll(".thumbnail").forEach((thumb, i) => {
    thumb.classList.toggle("active", i === index);
  });
}

function setupEventListeners() {
  // Add to cart
  addToCartBtn.addEventListener("click", () => {
    // Store product in sessionStorage and redirect to main page
    sessionStorage.setItem("addToCart", productId);
    window.location.href = "index.html";
  });

  // Buy now
  buyNowBtn.addEventListener("click", () => {
    const snapshot = {
      items: [
        {
          id: product.id,
          name: product.name,
          price: product.price,
          quantity: 1,
        },
      ],
      subtotal: product.price,
      total: product.price,
    };
    openWhatsapp(snapshot);
  });

  // Zoom button
  zoomBtn.addEventListener("click", openZoom);
  mainImageEl.addEventListener("click", openZoom);

  // Zoom modal
  zoomCloseBtn.addEventListener("click", closeZoom);
  zoomModal.addEventListener("click", (e) => {
    if (e.target === zoomModal) closeZoom();
  });

  // Zoom navigation
  zoomPrevBtn.addEventListener("click", () => {
    currentImageIndex = (currentImageIndex - 1 + productImages.length) % productImages.length;
    updateZoomImage();
  });

  zoomNextBtn.addEventListener("click", () => {
    currentImageIndex = (currentImageIndex + 1) % productImages.length;
    updateZoomImage();
  });

  // Keyboard navigation
  document.addEventListener("keydown", (e) => {
    if (zoomModal.style.display === "none") return;
    if (e.key === "Escape") closeZoom();
    if (e.key === "ArrowLeft") zoomPrevBtn.click();
    if (e.key === "ArrowRight") zoomNextBtn.click();
  });
}

function openZoom() {
  updateZoomImage();
  zoomModal.style.display = "flex";
  document.body.style.overflow = "hidden";
}

function closeZoom() {
  zoomModal.style.display = "none";
  document.body.style.overflow = "";
}

function updateZoomImage() {
  const imageUrl = getImageUrl(productImages[currentImageIndex]);
  zoomImageEl.src = imageUrl;
  zoomImageEl.alt = product.name;
  
  // Update active thumbnail in zoom
  document.querySelectorAll(".thumbnail").forEach((thumb, i) => {
    thumb.classList.toggle("active", i === currentImageIndex);
  });
}

function openWhatsapp(snapshot) {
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
  const message = encodeURIComponent(lines.join("\n"));
  const url = `https://wa.me/${whatsappNumber}?text=${message}`;
  window.open(url, "_blank");
}

function showError(message) {
  loadingEl.style.display = "none";
  errorEl.textContent = message;
  errorEl.style.display = "block";
}

// Initialize
if (productId) {
  fetchProduct();
} else {
  showError("Product ID not found in URL");
}

