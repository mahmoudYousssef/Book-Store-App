import React, { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import { useCart } from "../auth/CartContext";
import API_BASE from "../utils/apiBase";

const money = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
const linkStyle = "font-semibold text-[#B6474C] underline underline-offset-4";
const boxStyle = "mt-4 rounded-lg border bg-white p-5 shadow-sm";
const api = `${API_BASE}`;

function CheckoutLayout({ title, children }) {
  return (
    <main className="mx-auto mt-44 min-h-screen max-w-3xl px-5 pb-16 sm:px-8">
      <h1 className="text-2xl font-bold">{title}</h1>
      {children}
    </main>
  );
}

function OrderLines({ items, total }) {
  return (
    <>
      <ul className="divide-y">
        {items.map((item) => (
          <li key={item.id} className="flex items-start justify-between gap-4 py-3">
            <div>
              <p className="font-semibold">{item.title}</p>
              <p className="text-sm text-gray-600">{item.quantity} × {money.format(item.unitPrice)}</p>
            </div>
            <p className="shrink-0 font-semibold">{money.format(item.quantity * item.unitPrice)}</p>
          </li>
        ))}
      </ul>
      <p className="mt-3 flex justify-between border-t pt-4 text-lg font-bold">
        <span>Total</span><span>{money.format(total)}</span>
      </p>
    </>
  );
}

export function CheckoutPage() {
  const { user, loading } = useAuth();
  const { cart, cartLoading, placeOrder } = useCart();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event) {
    event.preventDefault();
    if (busy || !cart?.items?.length) return;
    setBusy(true);
    setError("");
    try {
      const order = await placeOrder(cart._id, cart.__v);
      navigate(`/orders/${order._id}`, { replace: true });
    } catch (err) {
      setError(err.message || "Could not place your order. Please try again.");
      setBusy(false);
    }
  }

  const items = cart?.items?.map((item) => ({
    id: item._id, title: item.book?.title || "Unavailable book", quantity: item.quantity, unitPrice: item.price,
  }));
  const unavailable = cart?.items?.some((item) => !item.book?.title);
  return (
    <CheckoutLayout title="Checkout">
      {loading || (user && cartLoading) ? (
        <p className="mt-4" role="status">Loading checkout…</p>
      ) : !user ? (
        <p className="mt-4"><Link className={linkStyle} to="/login" state={{ returnTo: "/checkout" }}>Log in</Link> to place an order.</p>
      ) : !cart ? (
        <p className="mt-4" role="alert">Could not load your cart. Reload to try again.</p>
      ) : !items?.length ? (
        <p className="mt-4">Your cart is empty. <Link className={linkStyle} to="/">Continue shopping</Link></p>
      ) : (
        <form className={boxStyle} onSubmit={submit}>
          <h2 className="text-lg font-semibold">Review your order</h2>
          <OrderLines items={items} total={cart.totalAmount} />
          <p className="mt-5 rounded-md bg-gray-100 p-3 text-sm text-gray-700">
            Demo checkout. No payment is collected and nothing will be shipped.
          </p>
          {unavailable && <p role="alert" className="mt-3 text-red-700">Remove unavailable books from your cart before ordering.</p>}
          {error && <p role="alert" className="mt-3 text-red-700">{error}</p>}
          <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
            <Link className={linkStyle} to="/cart">Back to cart</Link>
            <button type="submit" className="w-auto px-5 font-semibold disabled:opacity-60" disabled={busy || unavailable}>
              {busy ? "Placing order…" : "Place demo order"}
            </button>
          </div>
        </form>
      )}
    </CheckoutLayout>
  );
}

export function OrderConfirmation() {
  const { user, loading } = useAuth();
  const { id } = useParams();
  const { pathname } = useLocation();
  const [result, setResult] = useState(null);

  useEffect(() => {
    if (loading || !user) return;
    const request = new AbortController();
    fetch(`${api}/orders/${id}`, { credentials: "include", signal: request.signal })
      .then(async (res) => {
        if (res.status === 404) throw new Error("Order not found.");
        if (!res.ok) throw new Error("Could not load this order. Refresh to try again.");
        return (await res.json()).order;
      })
      .then((order) => { if (!request.signal.aborted) setResult({ id, user, order }); })
      .catch((err) => { if (!request.signal.aborted) setResult({ id, user, error: err.message }); });
    return () => request.abort();
  }, [id, user, loading]);

  const current = result?.id === id && result?.user === user ? result : null;
  const order = current?.order;
  return (
    <CheckoutLayout title={order ? "Order confirmed" : "Order confirmation"}>
      {loading || (user && !current) ? (
        <p className="mt-4" role="status">Loading your order…</p>
      ) : !user ? (
        <p className="mt-4"><Link className={linkStyle} to="/login" state={{ returnTo: pathname }}>Log in</Link> to view your order.</p>
      ) : current.error ? (
        <p className="mt-4" role="alert">{current.error}</p>
      ) : (
        <section className={boxStyle}>
          <p className="font-semibold">Your demo order was recorded.</p>
          <p className="mb-3 mt-1 break-all text-sm text-gray-600">Order reference: {order._id}</p>
          <OrderLines total={order.totalCents / 100} items={order.items.map((item) => ({
            id: item.book, title: item.title, quantity: item.quantity, unitPrice: item.unitPriceCents / 100,
          }))} />
          <p className="my-5 text-sm text-gray-700">No payment was collected and nothing will be shipped.</p>
          <Link className={linkStyle} to="/">Continue shopping</Link>
        </section>
      )}
    </CheckoutLayout>
  );
}
