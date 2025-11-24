const express = require("express");
const cors = require("cors");
const bodyParser = require("body-parser");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const fs = require("fs").promises;
const path = require("path");
const multer = require("multer");

const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || "your-secret-key-change-in-production";

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(express.static("."));
app.use("/uploads", express.static("uploads"));

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: async (req, file, cb) => {
    const uploadDir = path.join(__dirname, "uploads", "images");
    try {
      await fs.mkdir(uploadDir, { recursive: true });
      cb(null, uploadDir);
    } catch (error) {
      cb(error, null);
    }
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    const ext = path.extname(file.originalname);
    cb(null, `product-${uniqueSuffix}${ext}`);
  },
});

const upload = multer({
  storage: storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif|webp/;
    const extname = allowedTypes.test(
      path.extname(file.originalname).toLowerCase()
    );
    const mimetype = allowedTypes.test(file.mimetype);
    if (mimetype && extname) {
      return cb(null, true);
    }
    cb(new Error("Only image files are allowed"));
  },
});

// File paths
const catalogPath = path.join(__dirname, "data", "catalog.json");
const usersPath = path.join(__dirname, "data", "users.json");

// Helper functions
async function readCatalog() {
  try {
    const data = await fs.readFile(catalogPath, "utf8");
    return JSON.parse(data);
  } catch (error) {
    return { categories: [], products: [] };
  }
}

async function writeCatalog(data) {
  await fs.writeFile(catalogPath, JSON.stringify(data, null, 2));
}

async function readUsers() {
  try {
    const data = await fs.readFile(usersPath, "utf8");
    return JSON.parse(data);
  } catch (error) {
    // Initialize with default admin if file doesn't exist
    const defaultPassword = await bcrypt.hash("admin123", 10);
    const defaultUsers = [{ username: "admin", password: defaultPassword }];
    await fs.writeFile(usersPath, JSON.stringify(defaultUsers, null, 2));
    return defaultUsers;
  }
}

async function writeUsers(users) {
  await fs.writeFile(usersPath, JSON.stringify(users, null, 2));
}

// Authentication middleware
function authenticateToken(req, res, next) {
  const authHeader = req.headers["authorization"];
  const token = authHeader && authHeader.split(" ")[1];

  if (!token) {
    return res.status(401).json({ error: "Access token required" });
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ error: "Invalid or expired token" });
    }
    req.user = user;
    next();
  });
}

// Routes

// Get catalog (public)
app.get("/api/catalog", async (req, res) => {
  try {
    const catalog = await readCatalog();
    res.json(catalog);
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch catalog" });
  }
});

// Get categories (public)
app.get("/api/categories", async (req, res) => {
  try {
    const catalog = await readCatalog();
    res.json(catalog.categories);
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch categories" });
  }
});

// Get products (public)
app.get("/api/products", async (req, res) => {
  try {
    const catalog = await readCatalog();
    res.json(catalog.products);
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch products" });
  }
});

// Get single product (public)
app.get("/api/products/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const catalog = await readCatalog();
    const product = catalog.products.find((p) => p.id === id);
    if (!product) {
      return res.status(404).json({ error: "Product not found" });
    }
    res.json(product);
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch product" });
  }
});

// Login
app.post("/api/auth/login", async (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({ error: "Username and password required" });
    }

    const users = await readUsers();
    const user = users.find((u) => u.username === username);

    if (!user) {
      return res.status(401).json({ error: "Invalid credentials" });
    }

    const validPassword = await bcrypt.compare(password, user.password);
    if (!validPassword) {
      return res.status(401).json({ error: "Invalid credentials" });
    }

    const token = jwt.sign({ username: user.username }, JWT_SECRET, {
      expiresIn: "24h",
    });

    res.json({ token, username: user.username });
  } catch (error) {
    res.status(500).json({ error: "Login failed" });
  }
});

// Create category (protected)
app.post("/api/categories", authenticateToken, async (req, res) => {
  try {
    const { id, label } = req.body;

    if (!id || !label) {
      return res.status(400).json({ error: "Category id and label required" });
    }

    const catalog = await readCatalog();
    if (catalog.categories.find((c) => c.id === id)) {
      return res.status(400).json({ error: "Category id already exists" });
    }

    catalog.categories.push({ id, label });
    await writeCatalog(catalog);

    res.json({ message: "Category created", category: { id, label } });
  } catch (error) {
    res.status(500).json({ error: "Failed to create category" });
  }
});

// Update category (protected)
app.put("/api/categories/:id", authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { label } = req.body;

    if (!label) {
      return res.status(400).json({ error: "Category label required" });
    }

    const catalog = await readCatalog();
    const categoryIndex = catalog.categories.findIndex((c) => c.id === id);

    if (categoryIndex === -1) {
      return res.status(404).json({ error: "Category not found" });
    }

    catalog.categories[categoryIndex].label = label;
    await writeCatalog(catalog);

    res.json({ message: "Category updated", category: { id, label } });
  } catch (error) {
    res.status(500).json({ error: "Failed to update category" });
  }
});

// Delete category (protected)
app.delete("/api/categories/:id", authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;

    const catalog = await readCatalog();
    const categoryIndex = catalog.categories.findIndex((c) => c.id === id);

    if (categoryIndex === -1) {
      return res.status(404).json({ error: "Category not found" });
    }

    // Check if any products use this category
    const productsUsingCategory = catalog.products.filter(
      (p) => p.category === id
    );
    if (productsUsingCategory.length > 0) {
      return res.status(400).json({
        error: "Cannot delete category with existing products",
        count: productsUsingCategory.length,
      });
    }

    catalog.categories.splice(categoryIndex, 1);
    await writeCatalog(catalog);

    res.json({ message: "Category deleted" });
  } catch (error) {
    res.status(500).json({ error: "Failed to delete category" });
  }
});

// Upload images (protected)
app.post(
  "/api/upload/images",
  authenticateToken,
  upload.array("images", 9),
  async (req, res) => {
    try {
      if (!req.files || req.files.length === 0) {
        return res.status(400).json({ error: "No files uploaded" });
      }

      const imageUrls = req.files.map(
        (file) => `/uploads/images/${file.filename}`
      );
      res.json({ images: imageUrls });
    } catch (error) {
      res.status(500).json({ error: "Failed to upload images" });
    }
  }
);

// Create product (protected)
app.post("/api/products", authenticateToken, async (req, res) => {
  try {
    const { id, name, category, description, price, image, images } = req.body;

    if (!id || !name || !category || !description || price === undefined) {
      return res
        .status(400)
        .json({ error: "Product id, name, category, description, and price are required" });
    }

    const catalog = await readCatalog();

    // Validate category exists
    if (!catalog.categories.find((c) => c.id === category)) {
      return res.status(400).json({ error: "Invalid category" });
    }

    // Check if product id already exists
    if (catalog.products.find((p) => p.id === id)) {
      return res.status(400).json({ error: "Product id already exists" });
    }

    // Use images array if provided, otherwise fall back to single image
    const productImages = images && images.length > 0 ? images : image ? [image] : [];

    const product = {
      id,
      name,
      category,
      description,
      price: Number(price),
      image: productImages[0] || "", // Keep for backward compatibility
      images: productImages, // New array field
    };
    catalog.products.push(product);
    await writeCatalog(catalog);

    res.json({ message: "Product created", product });
  } catch (error) {
    res.status(500).json({ error: "Failed to create product" });
  }
});

// Update product (protected)
app.put("/api/products/:id", authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { name, category, description, price, image, images } = req.body;

    const catalog = await readCatalog();
    const productIndex = catalog.products.findIndex((p) => p.id === id);

    if (productIndex === -1) {
      return res.status(404).json({ error: "Product not found" });
    }

    // Validate category if provided
    if (category && !catalog.categories.find((c) => c.id === category)) {
      return res.status(400).json({ error: "Invalid category" });
    }

    const product = catalog.products[productIndex];
    if (name) product.name = name;
    if (category) product.category = category;
    if (description) product.description = description;
    if (price !== undefined) product.price = Number(price);
    
    // Update images array if provided
    if (images && Array.isArray(images)) {
      product.images = images;
      product.image = images[0] || ""; // Update single image for backward compatibility
    } else if (image) {
      // Fallback to single image if images array not provided
      product.image = image;
      if (!product.images) product.images = [image];
      else if (!product.images.includes(image)) product.images[0] = image;
    }

    await writeCatalog(catalog);

    res.json({ message: "Product updated", product });
  } catch (error) {
    res.status(500).json({ error: "Failed to update product" });
  }
});

// Delete product (protected)
app.delete("/api/products/:id", authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;

    const catalog = await readCatalog();
    const productIndex = catalog.products.findIndex((p) => p.id === id);

    if (productIndex === -1) {
      return res.status(404).json({ error: "Product not found" });
    }

    // Delete associated image files
    const product = catalog.products[productIndex];
    if (product.images && Array.isArray(product.images)) {
      for (const imagePath of product.images) {
        if (imagePath.startsWith("/uploads/images/")) {
          const filePath = path.join(__dirname, imagePath);
          try {
            await fs.unlink(filePath);
          } catch (err) {
            console.error(`Failed to delete image ${filePath}:`, err);
          }
        }
      }
    }

    catalog.products.splice(productIndex, 1);
    await writeCatalog(catalog);

    res.json({ message: "Product deleted" });
  } catch (error) {
    res.status(500).json({ error: "Failed to delete product" });
  }
});

// Initialize default admin user on startup
async function initializeAdmin() {
  try {
    const users = await readUsers();
    if (users.length === 0 || !users.find((u) => u.username === "admin")) {
      const defaultPassword = await bcrypt.hash("admin123", 10);
      users.push({ username: "admin", password: defaultPassword });
      await writeUsers(users);
      console.log("Default admin user created: username='admin', password='admin123'");
    }
  } catch (error) {
    console.error("Error initializing admin:", error);
  }
}

// Start server
app.listen(PORT, async () => {
  await initializeAdmin();
  console.log(`Server running on http://localhost:${PORT}`);
  console.log(`Admin login: username='admin', password='admin123'`);
});

