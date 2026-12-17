const { randomUUID } = require("node:crypto");
const mongoose = require("mongoose");
const request = require("supertest");
const app = require("../server");
const Book = require("../models/BookSchema");
const Cart = require("../models/CartSchema");
const Order = require("../models/OrderSchema");
const User = require("../models/UserSchema");
const { supportsTransactions } = require("../services/mongo");

const dbName = `bookstore_test_${randomUUID().replace(/-/g, "")}`;
const password = "Local-only-test-password";

beforeAll(async () => {
  if (!process.env.TEST_MONGO_URI) throw new Error("Set TEST_MONGO_URI to an isolated MongoDB instance before running API tests.");
  process.env.SECRET_KEY = randomUUID();
  await mongoose.connect(process.env.TEST_MONGO_URI, { dbName, serverSelectionTimeoutMS: 3000 });
  await Promise.all([Book.init(), Cart.init(), Order.init(), User.init()]);
}, 15000);

afterAll(async () => {
  if (mongoose.connection.readyState === 1 && mongoose.connection.name === dbName) {
    await mongoose.connection.dropDatabase();
  }
  await mongoose.disconnect();
});

async function customer() {
  const agent = request.agent(app);
  const email = `${randomUUID()}@example.test`;
  const register = await agent.post("/users/register").send({ email, name: "Test Reader", password }).expect(201);
  return { agent, email, register };
}

async function book() {
  return Book.create({ title: "Test Book", author: "Test Author", description: "A fixture", price: 12.35, stock: 5 });
}

const revision = (cart) => ({ cartId: cart._id, cartVersion: cart.__v });

async function stockedCart() {
  const { agent } = await customer();
  const title = await book();
  await agent.get("/carts").expect(200);
  const response = await agent.post("/carts/add").send({ bookId: title.id }).expect(200);
  return { agent, title, cart: response.body.cart };
}

test("registers with an HTTP-only cookie, denies a bad password, signs in, verifies, and logs out", async () => {
  const { agent, email, register } = await customer();
  expect(register.headers["set-cookie"][0]).toMatch(/HttpOnly/i);
  expect(register.body.user).not.toHaveProperty("password");
  await agent.post("/users/logout").expect(200);
  await agent.post("/users/signin").send({ email, password: "wrong" }).expect(400);
  const unauthed = await agent.get("/users/verify").expect(200);
  expect(unauthed.body.user).toBeNull();
  await agent.post("/users/signin").send({ email, password }).expect(200);
  const verified = await agent.get("/users/verify").expect(200);
  expect(verified.body.user).toMatchObject({ email, role: "user" });
  await agent.post("/users/logout").expect(200);
  await agent.get("/carts").expect(401);
});

test("adds copies, calculates totals, rejects invalid quantities or unavailable stock, and restores stock on removal", async () => {
  const { agent, title, cart } = await stockedCart();
  expect(cart).toMatchObject({ totalItems: 1, totalAmount: 12.35 });
  const addedAgain = await agent.post("/carts/add").send({ bookId: title.id }).expect(200);
  expect(addedAgain.body.cart.items).toHaveLength(1);
  expect(addedAgain.body.cart).toMatchObject({ totalItems: 2, totalAmount: 24.70 });
  const changed = await agent.put("/carts/update").send({ bookId: title.id, quantity: 3 }).expect(200);
  expect(changed.body.cart).toMatchObject({ totalItems: 3, totalAmount: 37.05 });
  await agent.put("/carts/update").send({ bookId: title.id, quantity: 1.5 }).expect(400);
  await agent.put("/carts/update").send({ bookId: title.id, quantity: 6 }).expect(409);
  expect((await Book.findById(title.id)).stock).toBe(2);
  const removed = await agent.delete(`/carts/remove/${title.id}`).expect(200);
  expect(removed.body.cart).toMatchObject({ items: [], totalItems: 0, totalAmount: 0 });
  expect((await Book.findById(title.id)).stock).toBe(5);
});

test("creates exactly one order under concurrent submission, using server-side price, clears the cart, and avoids selling stock twice", async () => {
  const { agent, title, cart } = await stockedCart();
  const results = await Promise.all([
    agent.post("/orders").send({ ...revision(cart), totalCents: 1 }),
    agent.post("/orders").send(revision(cart)),
  ]);
  expect(results.map((result) => result.status).sort()).toEqual([200, 201]);
  const { order } = results[0].body;
  expect(results[1].body.order._id).toBe(order._id);
  expect(order).toMatchObject({ totalCents: 1235, currency: "USD", items: [{ title: title.title, quantity: 1, unitPriceCents: 1235 }] });
  expect(await Order.countDocuments({ cart: cart._id })).toBe(1);
  expect((await Book.findById(title.id)).stock).toBe(4);
  const nowEmpty = await agent.get("/carts").expect(200);
  expect(nowEmpty.body.cart).toMatchObject({ items: [], totalAmount: 0, totalItems: 0 });
  await agent.post("/orders").send(revision(nowEmpty.body.cart)).expect(409);
  const receipt = await agent.get(`/orders/${order._id}`).expect(200);
  expect(receipt.body.order).toEqual(order);
  await request(app).get(`/orders/${order._id}`).expect(401);
  const { agent: other } = await customer();
  await other.get(`/orders/${order._id}`).expect(404);
});

test("rejects stale review after the quantity changes without modifying the cart or making an order", async () => {
  const { agent, title, cart } = await stockedCart();
  const moved = await agent.put("/carts/update").send({ bookId: title.id, quantity: 2 }).expect(200);
  expect(moved.body.cart.__v).toBeGreaterThan(cart.__v);
  const rejected = await agent.post("/orders").send(revision(cart)).expect(409);
  expect(rejected.body.message).toMatch(/cart changed/i);
  expect(await Order.countDocuments({ cart: cart._id })).toBe(0);
  expect((await Cart.findById(cart._id)).totalItems).toBe(2);
});

test("keeps the order recoverable when the Orders write fails", async () => {
  const { agent, title, cart } = await stockedCart();
  const transactional = await supportsTransactions();
  const rejectWrite = jest.spyOn(Order, transactional ? "create" : "updateOne")
    .mockRejectedValueOnce(new Error("fixture write failure"));
  const silent = jest.spyOn(console, "error").mockImplementation(() => {});
  try {
    if (transactional) {
      await agent.post("/orders").send(revision(cart)).expect(500);
      expect((await Cart.findById(cart._id)).totalItems).toBe(1);
      expect(await Order.countDocuments({ cart: cart._id })).toBe(0);
      await agent.post("/orders").send(revision(cart)).expect(201);
    } else {
      const placed = await agent.post("/orders").send(revision(cart)).expect(201);
      expect((await Cart.findById(cart._id)).totalItems).toBe(0);
      expect(await Order.countDocuments({ cart: cart._id })).toBe(0);
      const receipt = await agent.get(`/orders/${placed.body.order._id}`).expect(200);
      expect(receipt.body.order).toEqual(placed.body.order);
    }
    expect(await Order.countDocuments({ cart: cart._id })).toBe(1);
    expect((await Book.findById(title.id)).stock).toBe(4);
  } finally {
    rejectWrite.mockRestore();
    silent.mockRestore();
  }
});
