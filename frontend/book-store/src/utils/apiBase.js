// Where the API lives.
// Local development: http://localhost:5000
// Deployed: same origin, because vercel.json routes /users, /books, /category,
// /admin, /carts, /orders and /images to the API function on the same domain,
// which also keeps the auth cookie first-party.
const API_BASE = (process.env.REACT_APP_API_URL || "http://localhost:5000").replace(
  /\/+$/,
  "",
);

export default API_BASE;
