# ShopEase — Full-Stack E-Commerce Website

ShopEase is a full-stack e-commerce web application built with **HTML5, CSS3, Vanilla JavaScript (Fetch API)** on the frontend and **Node.js, Express.js, and MongoDB (Mongoose)** on the backend following an MVC architecture.

## Project Structure

```text
CodeAlpha/
├── frontend/
│   ├── index.html             # Homepage with hero, categories & product highlights
│   ├── products.html          # Full product catalog with search, filter & sort
│   ├── product-details.html   # Product detail view with quantity & stock info
│   ├── cart.html              # Persistent localStorage shopping cart
│   ├── login.html             # Customer login page
│   ├── register.html          # Customer registration page
│   ├── checkout.html          # Protected checkout page (Cash on Delivery)
│   ├── my-orders.html         # Authenticated customer order history
│   ├── order-success.html     # Order confirmation receipt page
│   ├── css/styles.css
│   ├── js/
│   └── assets/products/
├── backend/
│   ├── config/db.js           # Mongoose connection helper
│   ├── controllers/           # authController, productController, orderController
│   ├── models/                # User, Product, Order schemas
│   ├── routes/                # authRoutes, productRoutes, orderRoutes
│   ├── middleware/            # JWT protect, admin guard, error handler
│   ├── seed/seedProducts.js   # Seeds 12 sample products + demo & admin users
│   ├── tests/api.test.js      # Automated integration tests
│   ├── app.js
│   ├── server.js
│   ├── .env.example
│   └── package.json
└── README.md
```

## Dependencies

Backend (`backend/package.json`):
- `express` — Web framework and static asset server
- `mongoose` — MongoDB ODM
- `bcryptjs` — Password hashing
- `jsonwebtoken` — JWT authentication
- `dotenv` — Environment variable management
- `cors` — Cross-origin resource sharing

## MongoDB & Environment Configuration

1. Make sure MongoDB is running locally (default: `mongodb://127.0.0.1:27017`) or provide a MongoDB Atlas connection string.
2. Copy `backend/.env.example` to `backend/.env` and update the values if needed:

```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/shopease
JWT_SECRET=replace_with_a_strong_random_secret_key
JWT_EXPIRES_IN=7d
CLIENT_ORIGIN=*
```

## Setup & Running Commands

From `backend/`:

```bash
# 1. Install dependencies
npm install

# 2. Seed 12 sample products (Electronics, Clothing, Accessories, Home & Living)
#    plus demo@shopease.com / password123 and admin@shopease.com / admin1234
npm run seed

# 3. Start the Express server
npm start
```

Open `http://localhost:5001` in your browser.

## Running Automated Tests

```bash
cd backend
npm test
```

## REST API Endpoints

### Authentication
- `POST /api/auth/register` — Register a new user
- `POST /api/auth/login` — Authenticate and receive JWT
- `GET /api/auth/me` — Get current authenticated user (Protected)

### Products
- `GET /api/products` — List products (supports `?search=`, `?category=`, `?sort=`)
- `GET /api/products/:id` — Get product details and related products
- `POST /api/products` — Create product (Protected / Admin)
- `PUT /api/products/:id` — Update product (Protected / Admin)
- `DELETE /api/products/:id` — Delete product (Protected / Admin)

### Orders
- `POST /api/orders` — Place a COD order, validate/decrement stock, generate unique `orderId` (Protected)
- `GET /api/orders/my-orders` — List orders for the logged-in user (Protected)
- `GET /api/orders/:id` — Fetch single order by `_id` or `orderId` (Protected)
