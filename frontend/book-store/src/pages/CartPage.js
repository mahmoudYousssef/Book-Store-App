import React, { useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import { useCart } from "../auth/CartContext";
import imageUrl from "../utils/imageUrl";

function CartPage() {
  const { user, loading } = useAuth();
  const { cart, cartLoading, updateCart, removeFromCart } = useCart();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function changeCart(action) {
    setPending(true);
    setError("");
    try {
      const result = await action();
      if (!result?.ok) throw new Error(result?.error || "Could not update your cart.");
    } catch (err) {
      setError(err.message || "Could not update your cart.");
    } finally {
      setPending(false);
    }
  }

  if (loading || (user && cartLoading)) {
    return <p className="mt-48 text-center" role="status">Loading your cart…</p>;
  }
  if (user && !cart) {
    return <p className="mt-48 text-center" role="alert">Could not load your cart. Reload to try again.</p>;
  }
  if (!cart?.items?.length) {
    return (
      <div className="mt-48 flex min-h-screen flex-col items-center justify-center">
        <p className="text-lg text-gray-500">🛒 Your Cart Is Empty</p>
        <Link to="/" className="mt-4 font-semibold text-[#F86D72]">Continue shopping</Link>
      </div>
    );
  }

  return (
    <main className="mt-44 min-h-screen p-4 sm:p-10">
      <h3 className="my-5">My Cart</h3>
      <div className="space-y-4">
        {cart.items.map((item) => {
          const { book, price, quantity } = item;
          const cover = imageUrl(book?.coverImage);
          return (
            <div key={item._id} className="flex flex-wrap items-center gap-4 rounded-lg border p-4 shadow-sm sm:flex-nowrap">
              {cover && <img src={cover} alt={book.title} className="h-28 w-20 shrink-0 rounded object-cover sm:h-32 sm:w-24" />}
              <div className="min-w-0 flex-1">
                <h2 className="font-semibold">{book?.title || "Unavailable book"}</h2>
                <p className="text-gray-500">{book?.author}</p>
                <p className="font-bold text-[#F86D72]">{price.toFixed(2)} $</p>
                <div className="mt-2 flex items-center gap-2">
                  <button className="w-10 disabled:opacity-50 sm:w-[100px]" aria-label="Decrease quantity" disabled={pending || !book?.title || quantity <= 1} onClick={() => changeCart(() => updateCart(book._id, quantity - 1))}>-</button>
                  <span>{quantity}</span>
                  <button className="w-10 disabled:opacity-50 sm:w-[100px]" aria-label="Increase quantity" disabled={pending || !book?.title} onClick={() => changeCart(() => updateCart(book._id, quantity + 1))}>+</button>
                </div>
              </div>
              <div className="ml-auto text-right text-[#F86D72]">
                <p>Total: {(price * quantity).toFixed(2)}</p>
                <button className="disabled:opacity-50" disabled={pending} onClick={() => changeCart(() => removeFromCart(book._id))}>Delete</button>
              </div>
            </div>
          );
        })}
      </div>
      {error && <p className="mt-4 text-right text-red-700" role="alert">{error}</p>}
      <div className="mt-8 flex flex-wrap justify-end gap-6 text-xl font-bold">
        <span>{cart.totalItems} item(s)</span>
        <span className="text-[#F86D72]">Total: {cart.totalAmount.toFixed(2)} $</span>
      </div>
      <div className="mt-6 flex justify-end">
        {!pending && (
          <Link to="/checkout" className="rounded-2xl bg-[#F86D72] px-5 py-3 font-semibold text-white hover:bg-[#dd6165]">
            Proceed to checkout
          </Link>
        )}
      </div>
    </main>
  );
}

export default CartPage;
