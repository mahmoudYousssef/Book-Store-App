# Book Store App

A full stack book store built with the MERN stack: a Node/Express REST API on MongoDB, and a React storefront with a customer-facing shop and an admin dashboard.

The store ships with a seeded catalogue of 65 real books in 8 categories, so a fresh clone has something to show instead of an empty page.

## Tech stack

**Backend**
- Node.js and Express 5
- MongoDB with Mongoose
- JWT (jsonwebtoken) for tokens, bcryptjs for password hashing
- Multer for cover image uploads
- dotenv for configuration

**Frontend**
- React 19 with Create React App
- react-router-dom for the pages
- Tailwind CSS
- lucide-react for icons, react-multi-carousel for the hero slider

## Project structure

```
Book-Store-App/
├── server.js              # Express app, middleware and route mounting
├── config/
│   └── db.js              # Mongoose connection
├── models/
│   ├── BookSchema.js
│   ├── CartSchema.js
│   ├── CategorySchema.js
│   ├── OrderSchema.js
│   └── UserSchema.js
├── routes/
│   ├── admin.js           # admin dashboard endpoints (cookie auth)
│   ├── books.js
│   ├── carts.js
│   ├── category.js
│   ├── orders.js
│   └── users.js
├── scripts/
│   ├── seed.js            # seeds categories, books and an admin user
│   └── seed-data.js       # the catalogue itself
└── frontend/
    └── book-store/        # React app (Create React App)
        └── src/
            ├── auth/      # AuthContext, CartContext
            ├── components/
            ├── pages/
            └── utils/
```

## Running it

Use Node.js 22 LTS and MongoDB. **Both a local standalone MongoDB and a replica set such as Atlas work.** For a quick local demo, use the localhost `MONGO_URI` in `.env.example`; no replica-set setup is required.

### 1. Backend

```bash
npm ci
cp .env.example .env      # then fill in MONGO_URI and SECRET_KEY
npm run seed              # loads the 8 categories, 65 books and an admin user
npm run dev               # nodemon server.js, API on http://localhost:5000
```

`npm run seed` is safe to run more than once: categories are matched by name and books by title, so it updates existing rows instead of duplicating them.

The seed also creates an admin account for the dashboard:

```
email:    admin@bookstore.dev
password: Admin@12345
```

Change those with `ADMIN_EMAIL` and `ADMIN_PASSWORD` in `.env` before seeding.

`.env` keys:

```
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/bookstore
SECRET_KEY=change-me-to-a-long-random-string
```

`PORT` defaults to 5000 because 3000 is the React dev server.

### 2. Frontend

```bash
cd frontend/book-store
npm ci
npm start
```

The app opens on http://localhost:3000.

## What is in the app

- **Home**: hero slider, service highlights, a category browser and the featured books.
- **Category page** (`/category/:id`): every book in one category.
- **Book page** (`/bookDetails/:id`): cover, description, price, stock and add to cart.
- **Cart** (`/cart`): quantities, per-line totals and the cart total.
- **Demo checkout** (`/checkout`): review the cart and save an order. The confirmation (`/orders/:id`) shows the order reference and stays available after refresh to the account that placed it. No payment, cards, shipping or fulfillment.
- **Login / Signup** (`/login`, `/signup`).
- **Admin dashboard** (`/admin`): all books, add a book with a cover upload, edit and delete.

Visitors can browse everything. Adding to the cart needs an account, so a signed-out visitor is sent to the login page.

## API endpoints

### Users

| Method | Endpoint | Description |
| --- | --- | --- |
| POST | `/users/register` | Create a user. Body: `name`, `email`, `password`. Returns the user and a JWT valid for one week. |
| POST | `/users/signin` | Sign in. Body: `email`, `password`. Sets the auth cookie and returns the user, the token and the redirect path. |
| GET | `/users/verify` | Returns the signed-in user, or `user: null` when nobody is signed in. |
| POST | `/users/logout` | Clears the auth cookie. |
| GET | `/users/:id` | Get one user by id (Bearer token, only your own). |

### Books

| Method | Endpoint | Description |
| --- | --- | --- |
| GET | `/books/getBooks` | List every book with its category. `?category=<id>` filters by category. |
| GET | `/books/:id` | Get one book with its category. |
| POST | `/books/createBook` | Create a book (admin, cookie auth). `multipart/form-data`, optional `coverImage` file. |
| PUT | `/books/updateBook/:id` | Update a book (admin, cookie auth). |
| DELETE | `/books/deleteBook/:id` | Delete a book (admin, cookie auth). |

### Categories

| Method | Endpoint | Description |
| --- | --- | --- |
| GET | `/category/getCategories` | List every category. |
| POST | `/category/createCategory` | Create a category. Body: `name`. |

### Cart

Every cart endpoint needs the auth cookie.

| Method | Endpoint | Description |
| --- | --- | --- |
| GET | `/carts` | The signed-in user's cart, created on first read. |
| POST | `/carts/add` | Body: `bookId`. Adds one copy, or increments the quantity. |
| PUT | `/carts/update` | Body: `bookId`, `quantity`. |
| DELETE | `/carts/remove/:bookId` | Removes the line and returns the stock. |

### Orders

Both endpoints require the auth cookie. A customer can only read their own order.

| Method | Endpoint | Description |
| --- | --- | --- |
| POST | `/orders` | Body: `cartId`, `cartVersion` (the cart's `__v`). The first request for that cart version saves an order and clears the cart, returning `201`. Repeating that exact request returns the same order with `200`. |
| GET | `/orders/:id` | Get the signed-in customer's order receipt. |

### Admin

Cookie auth plus the `admin` role. These are the endpoints the dashboard uses.

| Method | Endpoint | Description |
| --- | --- | --- |
| GET | `/admin/getBooks` | All books with their category. |
| POST | `/admin/createBook` | Create a book from the dashboard, with an optional cover upload. |
| GET | `/admin/:id` | One book. |
| PUT | `/admin/updateBook/:id` | Update a book. |
| DELETE | `/admin/deleteBook/:id` | Delete a book. |

### Images

Uploaded covers are served from `/images/<file>`, for example `http://localhost:5000/images/1699999999-coverImage.jpg`.

## Data models

**Book**: `title`, `author`, `description`, `price`, `stock`, `isFeatured`, `isOnSale`, `discountPercent`, `category` (reference to a Category), `coverImage` (an uploaded file name, or a full URL as the seeded books use).

**Category**: `name`.

**User**: `name`, `email` (unique), `password` (stored hashed), `role` (`user` or `admin`).

**Cart**: one per user, with `items` (`book`, `quantity`, `price`), `totalItems` and `totalAmount`.

**Order**: stores the account, cart revision, title and price snapshots, quantities and the total in USD cents. Changes to the catalogue do not rewrite a saved order.

## Checkout design

Cart additions reserve stock, so checkout does not take stock a second time. On a replica set, MongoDB transactions keep stock changes and cart updates together, and make saving an order and clearing the cart an all-or-nothing operation. On standalone MongoDB, one version-checked cart write saves the order snapshot and clears the cart together. The app then copies the snapshot to the Orders collection; reloading the receipt or retrying checkout recovers an interrupted copy. Cart stock edits on standalone undo the stock adjustment when the cart write rejects, but cannot recover a process crash between those two writes. Use a replica set outside a local demo.

## Tests

From the repository root, with a local MongoDB running:

```bash
TEST_MONGO_URI=mongodb://127.0.0.1:27017 npm test
```

Use a local or dedicated test instance, not the store database. The API suite creates and deletes its own uniquely named database. It uses Jest and Supertest to check account cookies, stock and totals, duplicate checkout requests, stale cart revisions and checkout recovery. To test the transaction path, set `TEST_MONGO_URI` to a test replica-set connection string instead.

From `frontend/book-store`:

```bash
npm test -- --watchAll=false --runInBand
npm run build
```

The React tests check quantity changes and rendered totals, login and logout, and checkout navigation.

## The catalogue

`scripts/seed-data.js` holds 65 real titles across Fiction, Mystery & Thriller, Science Fiction, Fantasy, Biography & Memoir, History, Business & Economics and Self-Help. Cover images come from [Open Library](https://openlibrary.org/dev/docs/api/covers), referenced by ISBN or cover id, so no image files are stored in the repository. Books added through the dashboard upload a file to `public/images/` instead.

## Author

Mahmoud Youssef, full stack developer (MERN).

- GitHub: [github.com/mahmoudYousssef](https://github.com/mahmoudYousssef)
- LinkedIn: [linkedin.com/in/ma7moudyoussef](https://linkedin.com/in/ma7moudyoussef)
