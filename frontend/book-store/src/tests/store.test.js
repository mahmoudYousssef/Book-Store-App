import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { AuthProvider, useAuth } from "../auth/AuthContext";
import { CartProvider, useCart } from "../auth/CartContext";
import CartPage from "../pages/CartPage";
import { CheckoutPage } from "../pages/CheckoutPage";
import Login from "../pages/Login";

const reader = { id: "u", name: "Test Reader", role: "user" };
const cartId = "1234567890abcdef12345678";
const orderId = "2345678901abcdef23456789";
const response = (body, ok = true) => ({ ok, json: async () => body });
const cart = (quantity) => ({
  _id: cartId, __v: quantity, totalItems: quantity, totalAmount: quantity * 12.5,
  items: quantity ? [{ _id: "line", price: 12.5, quantity, book: { _id: "book", title: "Test Book" } }] : [],
});

const originalFetch = global.fetch;
beforeEach(() => { global.fetch = jest.fn(); });
afterEach(() => { global.fetch = originalFetch; });

function AuthStatus() {
  const { user, loading, logout } = useAuth();
  return <>
    <p>{loading ? "Checking session" : user?.name || "Signed out"}</p>
    {user && <button onClick={logout}>Sign out</button>}
  </>;
}

function AddFixtureBook() {
  const { addToCart } = useCart();
  return <button onClick={() => addToCart("book")}>Add fixture book</button>;
}

test("adding a book and raising its quantity updates items and the displayed cart total", async () => {
  fetch.mockResolvedValueOnce(response({ user: reader }))
    .mockResolvedValueOnce(response({ cart: cart(0) }))
    .mockResolvedValueOnce(response({ cart: cart(1) }))
    .mockResolvedValueOnce(response({ cart: cart(2) }));

  render(<MemoryRouter><AuthProvider><CartProvider>
    <AuthStatus /><AddFixtureBook /><CartPage />
  </CartProvider></AuthProvider></MemoryRouter>);
  await screen.findByText(reader.name);
  fireEvent.click(screen.getByRole("button", { name: "Add fixture book" }));
  expect(await screen.findByRole("heading", { name: "Test Book" })).toBeInTheDocument();
  expect(screen.getByText("1 item(s)")).toBeInTheDocument();
  expect(screen.getByText("Total: 12.50 $")).toBeInTheDocument();
  expect(fetch).toHaveBeenCalledWith(expect.stringMatching(/\/carts\/add$/), expect.objectContaining({
    method: "POST", credentials: "include", body: JSON.stringify({ bookId: "book" }),
  }));
  fireEvent.click(screen.getByRole("button", { name: "Increase quantity" }));
  expect(await screen.findByText("2 item(s)")).toBeInTheDocument();
  expect(screen.getByText("Total: 25.00 $")).toBeInTheDocument();
  expect(fetch).toHaveBeenCalledWith(expect.stringMatching(/\/carts\/update$/), expect.objectContaining({
    method: "PUT", body: JSON.stringify({ bookId: "book", quantity: 2 }),
  }));
});

test("shows a bad password error, then signs in and signs out", async () => {
  fetch.mockResolvedValueOnce(response({ user: null }))
    .mockResolvedValueOnce(response({ message: "Invalid email or password" }, false))
    .mockResolvedValueOnce(response({ user: reader, redirect: "/" }))
    .mockResolvedValueOnce(response({}));
  render(<MemoryRouter initialEntries={["/login"]}><AuthProvider><AuthStatus /><Routes>
    <Route path="/login" element={<Login />} />
    <Route path="/" element={<h1>Storefront</h1>} />
  </Routes></AuthProvider></MemoryRouter>);
  await screen.findByText("Signed out");
  fireEvent.change(screen.getByPlaceholderText(/email/i), { target: { value: "reader@example.test" } });
  fireEvent.change(screen.getByPlaceholderText(/password/i), { target: { value: "incorrect" } });
  fireEvent.click(screen.getByRole("button", { name: "Login" }));
  expect(await screen.findByText("Invalid email or password")).toBeInTheDocument();
  expect(screen.getByText("Signed out")).toBeInTheDocument();
  fireEvent.change(screen.getByPlaceholderText(/password/i), { target: { value: "fixture-password" } });
  fireEvent.click(screen.getByRole("button", { name: "Login" }));
  expect(await screen.findByRole("heading", { name: "Storefront" })).toBeInTheDocument();
  expect(screen.getByText(reader.name)).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Sign out" }));
  expect(await screen.findByText("Signed out")).toBeInTheDocument();
  expect(fetch).toHaveBeenCalledWith(expect.stringMatching(/\/users\/logout$/), expect.objectContaining({ method: "POST", credentials: "include" }));
});

test("reviews the cart, submits its exact revision and moves to the receipt", async () => {
  fetch.mockResolvedValueOnce(response({ user: reader }))
    .mockResolvedValueOnce(response({ cart: cart(2) }))
    .mockResolvedValueOnce(response({ order: { _id: orderId } }));
  render(<MemoryRouter initialEntries={["/checkout"]}><AuthProvider><CartProvider><Routes>
    <Route path="/checkout" element={<CheckoutPage />} />
    <Route path={`/orders/${orderId}`} element={<h1>Receipt route</h1>} />
  </Routes></CartProvider></AuthProvider></MemoryRouter>);
  const submit = await screen.findByRole("button", { name: "Place demo order" });
  expect(screen.getAllByText("$25.00")).toHaveLength(2);
  expect(screen.getByText(/no payment is collected/i)).toBeInTheDocument();
  fireEvent.click(submit);
  expect(await screen.findByRole("heading", { name: "Receipt route" })).toBeInTheDocument();
  expect(fetch).toHaveBeenCalledWith(expect.stringMatching(/\/orders$/), expect.objectContaining({
    method: "POST", credentials: "include", body: JSON.stringify({ cartId, cartVersion: 2 }),
  }));
});
