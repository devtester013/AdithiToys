const API_BASE_URL = "http://localhost:3000/api";

let categories = [];
let products = [];
let editingCategoryId = null;
let editingProductId = null;
let uploadedImages = [];

// Check authentication
const token = localStorage.getItem("adminToken");
if (!token) {
  window.location.href = "login.html";
}

const username = localStorage.getItem("adminUsername");
document.getElementById("username-display").textContent = username || "Admin";

// Logout
document.getElementById("logout-btn").addEventListener("click", () => {
  localStorage.removeItem("adminToken");
  localStorage.removeItem("adminUsername");
  window.location.href = "login.html";
});

// Tab switching
document.querySelectorAll(".tab-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    const tab = btn.dataset.tab;
    document.querySelectorAll(".tab-btn").forEach((b) => b.classList.remove("active"));
    document.querySelectorAll(".tab-content").forEach((c) => c.classList.remove("active"));
    btn.classList.add("active");
    document.getElementById(`${tab}-tab`).classList.add("active");
  });
});

// Fetch data
async function fetchData() {
  try {
    const [categoriesRes, productsRes] = await Promise.all([
      fetch(`${API_BASE_URL}/categories`),
      fetch(`${API_BASE_URL}/products`),
    ]);

    categories = await categoriesRes.json();
    products = await productsRes.json();

    renderCategories();
    renderProducts();
    populateCategoryDropdown();
  } catch (error) {
    showToast("Failed to load data", "error");
  }
}

// Categories
function renderCategories() {
  const tbody = document.getElementById("categories-tbody");
  tbody.innerHTML = "";

  if (categories.length === 0) {
    tbody.innerHTML = '<tr><td colspan="3">No categories yet</td></tr>';
    return;
  }

  categories.forEach((cat) => {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${cat.id}</td>
      <td>${cat.label}</td>
      <td>
        <button class="btn-edit" data-id="${cat.id}">Edit</button>
        <button class="btn-delete" data-id="${cat.id}">Delete</button>
      </td>
    `;
    tbody.appendChild(tr);
  });

  // Edit buttons
  document.querySelectorAll("#categories-tbody .btn-edit").forEach((btn) => {
    btn.addEventListener("click", () => editCategory(btn.dataset.id));
  });

  // Delete buttons
  document.querySelectorAll("#categories-tbody .btn-delete").forEach((btn) => {
    btn.addEventListener("click", () => deleteCategory(btn.dataset.id));
  });
}

async function createCategory(e) {
  e.preventDefault();
  const form = e.target;
  const formData = new FormData(form);
  const data = {
    id: formData.get("id"),
    label: formData.get("label"),
  };

  try {
    const response = await fetch(`${API_BASE_URL}/categories`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(data),
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.error || "Failed to create category");
    }

    showToast("Category created successfully", "success");
    form.reset();
    editingCategoryId = null;
    await fetchData();
  } catch (error) {
    showToast(error.message, "error");
  }
}

function editCategory(id) {
  const category = categories.find((c) => c.id === id);
  if (!category) return;

  document.getElementById("category-id").value = category.id;
  document.getElementById("category-label").value = category.label;
  document.getElementById("category-id").disabled = true;
  editingCategoryId = id;

  document.getElementById("category-form").scrollIntoView({ behavior: "smooth" });
}

async function updateCategory(e) {
  e.preventDefault();
  const form = e.target;
  const formData = new FormData(form);
  const data = {
    label: formData.get("label"),
  };

  try {
    const response = await fetch(`${API_BASE_URL}/categories/${editingCategoryId}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(data),
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.error || "Failed to update category");
    }

    showToast("Category updated successfully", "success");
    form.reset();
    document.getElementById("category-id").disabled = false;
    editingCategoryId = null;
    await fetchData();
  } catch (error) {
    showToast(error.message, "error");
  }
}

async function deleteCategory(id) {
  if (!confirm("Are you sure you want to delete this category?")) return;

  try {
    const response = await fetch(`${API_BASE_URL}/categories/${id}`, {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.error || "Failed to delete category");
    }

    showToast("Category deleted successfully", "success");
    await fetchData();
  } catch (error) {
    showToast(error.message, "error");
  }
}

// Products
function renderProducts() {
  const tbody = document.getElementById("products-tbody");
  tbody.innerHTML = "";

  if (products.length === 0) {
    tbody.innerHTML = '<tr><td colspan="5">No products yet</td></tr>';
    return;
  }

  products.forEach((product) => {
    const category = categories.find((c) => c.id === product.category);
    const imageUrl = product.images && product.images.length > 0 
      ? product.images[0] 
      : product.image || "";
    const fullImageUrl = imageUrl.startsWith("http") 
      ? imageUrl 
      : `${API_BASE_URL.replace('/api', '')}${imageUrl}`;
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td><img src="${fullImageUrl}" alt="${product.name}" class="product-thumb" onerror="this.src='data:image/svg+xml,%3Csvg xmlns=\\'http://www.w3.org/2000/svg\\' width=\\'60\\' height=\\'60\\'%3E%3Crect fill=\\'%23e0d6c8\\' width=\\'60\\' height=\\'60\\'/%3E%3C/svg%3E'" /></td>
      <td>${product.name}</td>
      <td>${category ? category.label : product.category}</td>
      <td>₹${product.price.toFixed(2)}</td>
      <td>
        <button class="btn-edit" data-id="${product.id}">Edit</button>
        <button class="btn-delete" data-id="${product.id}">Delete</button>
      </td>
    `;
    tbody.appendChild(tr);
  });

  // Edit buttons
  document.querySelectorAll("#products-tbody .btn-edit").forEach((btn) => {
    btn.addEventListener("click", () => editProduct(btn.dataset.id));
  });

  // Delete buttons
  document.querySelectorAll("#products-tbody .btn-delete").forEach((btn) => {
    btn.addEventListener("click", () => deleteProduct(btn.dataset.id));
  });
}

function populateCategoryDropdown() {
  const select = document.getElementById("product-category");
  select.innerHTML = '<option value="">Select category</option>';
  categories.forEach((cat) => {
    const option = document.createElement("option");
    option.value = cat.id;
    option.textContent = cat.label;
    select.appendChild(option);
  });
}

async function createProduct(e) {
  e.preventDefault();
  const form = e.target;
  const formData = new FormData(form);
  
  // Combine uploaded images and URL input
  let images = [...uploadedImages];
  const urlInput = formData.get("image-url");
  if (urlInput && urlInput.trim()) {
    images.push(urlInput.trim());
  }

  if (images.length === 0) {
    showToast("Please upload at least one image", "error");
    return;
  }

  const data = {
    id: formData.get("id"),
    name: formData.get("name"),
    category: formData.get("category"),
    description: formData.get("description"),
    price: formData.get("price"),
    images: images,
    image: images[0], // For backward compatibility
  };

  try {
    const response = await fetch(`${API_BASE_URL}/products`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(data),
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.error || "Failed to create product");
    }

    showToast("Product created successfully", "success");
    form.reset();
    uploadedImages = [];
    renderUploadedImages();
    imageUrlInput.value = "";
    editingProductId = null;
    await fetchData();
  } catch (error) {
    showToast(error.message, "error");
  }
}

function editProduct(id) {
  const product = products.find((p) => p.id === id);
  if (!product) return;

  document.getElementById("product-id").value = product.id;
  document.getElementById("product-name").value = product.name;
  document.getElementById("product-category").value = product.category;
  document.getElementById("product-description").value = product.description;
  document.getElementById("product-price").value = product.price;
  document.getElementById("product-id").disabled = true;
  editingProductId = id;

  // Load images (use images array if available, otherwise fallback to single image)
  uploadedImages = product.images && Array.isArray(product.images) 
    ? [...product.images] 
    : product.image ? [product.image] : [];
  renderUploadedImages();
  
  document.getElementById("product-form").scrollIntoView({ behavior: "smooth" });
}

async function updateProduct(e) {
  e.preventDefault();
  const form = e.target;
  const formData = new FormData(form);
  
  // Combine uploaded images and URL input
  let images = [...uploadedImages];
  const urlInput = formData.get("image-url");
  if (urlInput && urlInput.trim()) {
    images.push(urlInput.trim());
  }

  if (images.length === 0) {
    showToast("Please upload at least one image", "error");
    return;
  }

  const data = {
    name: formData.get("name"),
    category: formData.get("category"),
    description: formData.get("description"),
    price: formData.get("price"),
    images: images,
    image: images[0], // For backward compatibility
  };

  try {
    const response = await fetch(`${API_BASE_URL}/products/${editingProductId}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(data),
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.error || "Failed to update product");
    }

    showToast("Product updated successfully", "success");
    form.reset();
    document.getElementById("product-id").disabled = false;
    uploadedImages = [];
    renderUploadedImages();
    imageUrlInput.value = "";
    editingProductId = null;
    await fetchData();
  } catch (error) {
    showToast(error.message, "error");
  }
}

async function deleteProduct(id) {
  if (!confirm("Are you sure you want to delete this product?")) return;

  try {
    const response = await fetch(`${API_BASE_URL}/products/${id}`, {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.error || "Failed to delete product");
    }

    showToast("Product deleted successfully", "success");
    await fetchData();
  } catch (error) {
    showToast(error.message, "error");
  }
}

// Image upload handling
const dropzone = document.getElementById("dropzone");
const imageInput = document.getElementById("image-input");
const uploadedImagesContainer = document.getElementById("uploaded-images");
const imageUrlInput = document.getElementById("product-image-url");

// Drag and drop handlers
dropzone.addEventListener("click", () => imageInput.click());

dropzone.addEventListener("dragover", (e) => {
  e.preventDefault();
  dropzone.classList.add("dragover");
});

dropzone.addEventListener("dragleave", () => {
  dropzone.classList.remove("dragover");
});

dropzone.addEventListener("drop", (e) => {
  e.preventDefault();
  dropzone.classList.remove("dragover");
  const files = Array.from(e.dataTransfer.files).filter((file) =>
    file.type.startsWith("image/")
  );
  handleFiles(files);
});

imageInput.addEventListener("change", (e) => {
  const files = Array.from(e.target.files);
  handleFiles(files);
});

async function handleFiles(files) {
  if (uploadedImages.length + files.length > 9) {
    showToast("Maximum 9 images allowed", "error");
    files = files.slice(0, 9 - uploadedImages.length);
  }

  for (const file of files) {
    if (file.size > 5 * 1024 * 1024) {
      showToast(`${file.name} is too large (max 5MB)`, "error");
      continue;
    }

    const formData = new FormData();
    formData.append("images", file);

    try {
      const response = await fetch(`${API_BASE_URL}/upload/images`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Upload failed");
      }

      if (result.images && result.images.length > 0) {
        uploadedImages.push(...result.images);
        renderUploadedImages();
      }
    } catch (error) {
      showToast(`Failed to upload ${file.name}: ${error.message}`, "error");
    }
  }
}

function renderUploadedImages() {
  uploadedImagesContainer.innerHTML = "";

  uploadedImages.forEach((imageUrl, index) => {
    const imgDiv = document.createElement("div");
    imgDiv.className = "uploaded-image-item";
    imgDiv.innerHTML = `
      <img src="${API_BASE_URL.replace('/api', '')}${imageUrl}" alt="Upload ${index + 1}" />
      <button type="button" class="remove-image" data-index="${index}">×</button>
    `;
    uploadedImagesContainer.appendChild(imgDiv);
  });

  // Remove image handlers
  document.querySelectorAll(".remove-image").forEach((btn) => {
    btn.addEventListener("click", () => {
      const index = parseInt(btn.dataset.index);
      uploadedImages.splice(index, 1);
      renderUploadedImages();
    });
  });
}

// Image URL input (optional fallback)
imageUrlInput.addEventListener("input", (e) => {
  const url = e.target.value.trim();
  if (url && !uploadedImages.includes(url)) {
    // Allow adding URL as image
  }
});

// Form handlers
document.getElementById("category-form").addEventListener("submit", (e) => {
  if (editingCategoryId) {
    updateCategory(e);
  } else {
    createCategory(e);
  }
});

document.getElementById("product-form").addEventListener("submit", (e) => {
  if (editingProductId) {
    updateProduct(e);
  } else {
    createProduct(e);
  }
});

// Toast notification
function showToast(message, type = "success") {
  const toast = document.getElementById("toast");
  toast.textContent = message;
  toast.className = `toast ${type}`;
  toast.style.display = "block";

  setTimeout(() => {
    toast.style.display = "none";
  }, 3000);
}

// Initialize
fetchData();

