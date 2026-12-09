# Book Store App

A book store REST API built with Node.js, Express and MongoDB. The React frontend is still in progress.

The API handles books, categories and users: create a book with an optional cover image, list books with their category, update and delete them, and register or sign in users with hashed passwords and JWT tokens.

## Tech stack

**Backend**
- Node.js and Express 5
- MongoDB with Mongoose
- JWT (jsonwebtoken) for tokens, bcryptjs for password hashing
- Multer for cover image uploads
- dotenv for configuration

**Frontend**
- React 19, bootstrapped with Create React App
- react-router-dom installed for the pages that are coming next

## Project structure

```
Book-Store-App/
├── server.js              # Express app, middleware and route mounting
├── config/
│   └── db.js              # Mongoose connection
├── models/
│   ├── BookSchema.js
│   ├── CategorySchema.js
│   └── UserSchema.js
├── routes/
│   ├── books.js
│   ├── category.js
│   └── users.js
└── frontend/
    └── book-store/        # React app (Create React App)
```

## API endpoints

### Users

| Method | Endpoint | Description |
| --- | --- | --- |
| POST | `/users/register` | Create a user. Body: `name`, `email`, `password`. The password is hashed with bcrypt and the response includes a JWT valid for one week. |
| POST | `/users/signin` | Sign in with `email` and `password`. Returns the user and a JWT valid for one week. |
| GET | `/users/:id` | Get one user by id. |

### Books

| Method | Endpoint | Description |
| --- | --- | --- |
| POST | `/books/createBook` | Create a book. Send it as `multipart/form-data` with an optional `coverImage` file. Required fields: `title`, `author`, `description`, `price`, `stock`, `category` (a category id). Optional: `isOnSale`, `discountPercent`. The uploaded file is saved to `./public/images`, so create that folder in the project root before sending one. |
| GET | `/books/getBooks` | List every book, with the category name populated. |
| GET | `/books/:id` | Get one book with its category name. |
| PUT | `/books/updatedBook/:id` | Update a book with the fields sent in the body. |
| DELETE | `/books/deleteBook/:id` | Delete a book. |

### Categories

| Method | Endpoint | Description |
| --- | --- | --- |
| POST | `/category/createCategory` | Create a category. Body: `name`. |

## Data models

**Book**: `title`, `author`, `description`, `price`, `stock`, `isOnSale`, `discountPercent`, `category` (reference to a Category), `coverImage`.

**Category**: `name`.

**User**: `name`, `email` (unique), `password` (stored hashed).

## Getting started

### Backend

```bash
git clone https://github.com/mahmoudYousssef/Book-Store-App.git
cd Book-Store-App
npm install
```

Create a `.env` file in the project root:

```
PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET_Key=your_jwt_secret
```

`MONGO_URI` is a MongoDB connection string, either a local server or a MongoDB Atlas cluster. `JWT_SECRET_Key` is the secret used to sign the login tokens. Without `PORT` the server listens on `3000`, the same port the React dev server uses, so set `PORT=5000`.

Start the server:

```bash
npm run dev
```

The `dev` script runs `nodemon server.js`. nodemon is not listed in `package.json`, so install it first with `npm i -D nodemon` if you do not already have it globally. `node server.js` works too if you do not need the restart on change.

### Frontend

```bash
cd frontend/book-store
npm install
npm start
```

The app opens on http://localhost:3000.

## Status

- Backend: books, categories and users are implemented with the endpoints listed above.
- Frontend: a Create React App scaffold with a placeholder header component. The book pages, auth screens and cart are not built yet.
- No tests and no deployment yet.

## Author

Mahmoud Youssef, junior full stack developer (MERN).

- GitHub: [github.com/mahmoudYousssef](https://github.com/mahmoudYousssef)
- LinkedIn: [linkedin.com/in/ma7moudyoussef](https://linkedin.com/in/ma7moudyoussef)
