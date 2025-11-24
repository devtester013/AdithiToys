# Handcrafted Catalogue

Static single-page catalogue built with HTML, CSS, and vanilla JavaScript for showcasing customized products, toys, and curated return gifts. Includes a separate admin panel for managing products and categories.

## Features

- **Storefront:**
  - Category filters for browsing products
  - Product grid with images and descriptions
  - Shopping cart with instant add-to-cart
  - Cart summary with taxes, WhatsApp buy now, bill printing, and clear cart
  - Monthly sales report auto-generated from completed orders with print/export helper

- **Admin Panel:**
  - Secure login with JWT authentication
  - Full CRUD operations for categories
  - Full CRUD operations for products (name, description, price, image URL, category)
  - Image preview for products
  - Responsive dashboard interface

## Getting Started

### Prerequisites

- Node.js (v14 or higher)
- npm (comes with Node.js)

### Installation

1. Install dependencies:
```bash
npm install
```

2. Start the backend server:
```bash
npm start
```

The server will run on `http://localhost:3000`

3. Open the storefront:
   - Open `index.html` in your browser, or
   - The server also serves static files, so you can access it at `http://localhost:3000`

4. Access the admin panel:
   - Navigate to `admin/login.html` or `http://localhost:3000/admin/login.html`
   - Default credentials:
     - Username: `admin`
     - Password: `admin123`

### File Structure

```
CatalogueWebsite/
├── index.html              # Storefront homepage
├── styles.css              # Storefront styles
├── scripts.js              # Storefront JavaScript (fetches from API)
├── server.js               # Express backend server
├── package.json            # Node.js dependencies
├── .gitignore              # Git ignore file
├── data/
│   ├── catalog.json        # Products and categories data
│   └── users.json          # Admin users (auto-generated)
└── admin/
    ├── login.html          # Admin login page
    ├── login.js            # Login functionality
    ├── login.css           # Login styles
    ├── dashboard.html      # Admin dashboard
    ├── dashboard.js        # Dashboard CRUD operations
    └── dashboard.css       # Dashboard styles
```

## Usage

### Storefront

1. Browse products by category using the navigation buttons
2. Click "Add to cart" on any product to add it to your cart
3. View cart summary in the right panel
4. Use "Buy now on WhatsApp" to open WhatsApp with order summary
5. Use "Print bill" to generate an invoice-ready printout
6. Sales entries appear in the Monthly Sales Report panel

### Admin Panel

1. Log in with admin credentials
2. Switch between Categories and Products tabs
3. **Categories:**
   - Add new categories with ID and label
   - Edit existing categories
   - Delete categories (only if no products use them)
4. **Products:**
   - Add new products with all details
   - Edit existing products
   - Delete products
   - Preview product images

## API Endpoints

- `GET /api/catalog` - Get all categories and products (public)
- `GET /api/categories` - Get all categories (public)
- `GET /api/products` - Get all products (public)
- `POST /api/auth/login` - Admin login
- `POST /api/categories` - Create category (protected)
- `PUT /api/categories/:id` - Update category (protected)
- `DELETE /api/categories/:id` - Delete category (protected)
- `POST /api/products` - Create product (protected)
- `PUT /api/products/:id` - Update product (protected)
- `DELETE /api/products/:id` - Delete product (protected)

## Security Notes

- Default admin password should be changed in production
- JWT secret should be changed via `JWT_SECRET` environment variable
- Passwords are hashed using bcryptjs
- All admin routes require valid JWT token

## Notes

- All data is stored in JSON files in the `data/` directory
- The server automatically creates a default admin user on first run
- Image uploads: Currently supports image URLs only (can be extended to file uploads)
- The storefront requires the backend server to be running to display products
