3# Admin Panel with Backend Implementation Plan

## Overview
Create a separate admin dashboard with login credentials, Node/Express API with JSON storage, and full CRUD for categories and products. Remove menu editing from storefront and connect it to the backend API.

## Implementation Steps

### 1. Remove Menu Editing from Storefront
- **File: `index.html`**
  - Remove the `<section class="menu-manager">` block (lines 16-22)
  - Keep only category navigation for filtering
  
- **File: `scripts.js`**
  - Remove `renderMenuManager()`, `handleMenuToggle()`, and `visibleCategories` logic
  - Remove menu checkbox event listeners
  - Simplify category filtering to use all available categories from API

- **File: `styles.css`**
  - Remove `.menu-manager` and `.menu-manager__grid` styles

### 2. Backend Setup (Node/Express + JSON Storage)
- **Create `package.json`**
  - Add dependencies: `express`, `cors`, `body-parser`, `bcryptjs`, `jsonwebtoken`
  - Add scripts: `start`, `dev` (with nodemon if preferred)

- **Create `server.js`**
  - Express server on port 3000 (or env PORT)
  - CORS enabled for frontend
  - JSON body parser middleware
  - Routes:
    - `GET /api/catalog` - Fetch all products and categories
    - `POST /api/auth/login` - Admin login (username/password)
    - `GET /api/categories` - Get all categories
    - `POST /api/categories` - Create category (protected)
    - `PUT /api/categories/:id` - Update category (protected)
    - `DELETE /api/categories/:id` - Delete category (protected)
    - `GET /api/products` - Get all products
    - `POST /api/products` - Create product (protected)
    - `PUT /api/products/:id` - Update product (protected)
    - `DELETE /api/products/:id` - Delete product (protected)
  - JWT authentication middleware for protected routes
  - JSON file storage: `data/catalog.json` and `data/users.json`

- **Create `data/catalog.json`**
  - Initial structure: `{ "categories": [...], "products": [...] }`
  - Seed with existing catalog data

- **Create `data/users.json`**
  - Admin users array with hashed passwords
  - Default admin: username/password (to be set)

- **Create `.gitignore`**
  - Ignore `node_modules/`, `data/*.json` (or keep structure, ignore sensitive)

### 3. Admin Login Page
- **Create `admin/login.html`**
  - Login form: username, password fields
  - Submit button
  - Error message display area
  - Link to main storefront
  - Styled to match site theme

- **Create `admin/login.js`**
  - Handle form submission
  - POST to `/api/auth/login`
  - Store JWT token in localStorage
  - Redirect to `admin/dashboard.html` on success

- **Create `admin/login.css`** (or add to shared styles)
  - Login form styling
  - Responsive layout

### 4. Admin Dashboard
- **Create `admin/dashboard.html`**
  - Header with logout button
  - Tabs/sections: Categories, Products
  - Categories section:
    - Add category form (name, label)
    - Category list table with Edit/Delete actions
  - Products section:
    - Add product form (name, description, price, category dropdown, image URL)
    - Product list table with Edit/Delete actions
  - Image preview for products
  - Success/error message toasts

- **Create `admin/dashboard.js`**
  - Check for JWT token on load, redirect to login if missing
  - Fetch categories and products on load
  - CRUD operations for categories:
    - Create, Read, Update, Delete with API calls
  - CRUD operations for products:
    - Create, Read, Update, Delete with API calls
  - Form validation
  - Dynamic table rendering
  - Logout functionality (clear token, redirect to login)

- **Create `admin/dashboard.css`**
  - Dashboard layout (grid/flexbox)
  - Form styling
  - Table styling
  - Button styles
  - Responsive design

### 5. Connect Storefront to Backend
- **Update `scripts.js`**
  - Remove hardcoded `categories` and `catalog` arrays
  - Add `API_BASE_URL` constant (e.g., `http://localhost:3000/api`)
  - Create `fetchCatalog()` function to GET `/api/catalog`
  - Update `init()` to call `fetchCatalog()` instead of using hardcoded data
  - Handle loading states and errors
  - Keep all existing cart, billing, WhatsApp functionality intact

### 6. File Structure
```
CatalogueWebsite/
├── index.html (storefront - menu editing removed)
├── styles.css
├── scripts.js (updated to fetch from API)
├── README.md
├── package.json
├── server.js
├── .gitignore
├── data/
│   ├── catalog.json
│   └── users.json
└── admin/
    ├── login.html
    ├── login.js
    ├── login.css
    ├── dashboard.html
    ├── dashboard.js
    └── dashboard.css
```

### 7. Security Considerations
- Hash passwords with bcryptjs
- Use JWT tokens for session management
- Validate all inputs on backend
- Sanitize image URLs
- Add rate limiting (optional, for production)

### 8. Testing Checklist
- Admin login with correct/incorrect credentials
- Create, edit, delete categories
- Create, edit, delete products
- Storefront loads catalog from API
- Cart and billing still work
- WhatsApp integration still works
- Sales reports still work

## Notes
- Backend runs on port 3000 by default
- Storefront should handle API errors gracefully
- Admin credentials will be set during implementation
- Image uploads: Start with URL input, can extend to file upload later

