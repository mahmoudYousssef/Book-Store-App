import { createContext, useContext, useEffect, useState } from "react";
import { useAuth } from "./AuthContext";
import API_BASE from "../utils/apiBase";

const CartContext = createContext();

const API_URL = `${API_BASE}`;

export function CartProvider({ children }) {
  const { user, loading: authLoading } = useAuth();
  const [cart, setCart] = useState(null);
  const [cartLoading, setCartLoading] = useState(true);

  const fetchCart = (signal) => fetch(`${API_URL}/carts`, { credentials: "include", signal })
    .then(async (res) => {
      if (!res.ok) throw new Error("Could not load your cart.");
      return (await res.json()).cart;
    });

  // Each session gets its own cart. Ignore results from a previous login.
  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      setCart(null);
      setCartLoading(false);
      return;
    }

    const request = new AbortController();
    setCart(null);
    setCartLoading(true);
    fetchCart(request.signal)
      .then((data) => { if (!request.signal.aborted) setCart(data); })
      .catch(() => { if (!request.signal.aborted) setCart(null); })
      .finally(() => { if (!request.signal.aborted) setCartLoading(false); });
    return () => request.abort();
  }, [user, authLoading]);

  const placeOrder = async (cartId, cartVersion) => {
    const res = await fetch(`${API_URL}/orders`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ cartId, cartVersion }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      if (res.status === 409) {
        await fetchCart().then(setCart).catch(() => {});
      }
      throw new Error(data.message || "Could not place your order. Please try again.");
    }
    setCart((current) => current?._id === cartId && current.__v === cartVersion
      ? { ...current, __v: cartVersion + 1, items: [], totalItems: 0, totalAmount: 0 }
      : current);
    return data.order;
  };

  const addToCart = async (bookId) => {
    if (!user) return { requiresLogin: true };

    const res = await fetch(`${API_URL}/carts/add`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      credentials: "include",
      body: JSON.stringify({ bookId }),
    });

    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
      return { error: data?.message || "Could not add this book to the cart" };
    }

    setCart(data.cart);
    return { ok: true };
  };

  const updateCart = async (bookId, quantity) => {
    if (!user) return { requiresLogin: true };

    const res = await fetch(`${API_URL}/carts/update`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
      },
      credentials: "include",
      body: JSON.stringify({ bookId, quantity }),
    });

    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
      return { error: data.message || "Error updating cart" };
    }

    setCart(data.cart);
    return { ok: true };
  };

  const removeFromCart = async (bookId) => {
    if (!user) return { requiresLogin: true };

    const res = await fetch(`${API_URL}/carts/remove/${bookId}`, {
      method: "DELETE",
      credentials: "include",
    });

    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
      return { error: data?.message || "Error removing item" };
    }

    setCart(data.cart);
    return { ok: true };
  };

  return (
    <CartContext.Provider
      value={{ cart, cartLoading, addToCart, updateCart, removeFromCart, placeOrder }}
    >
      {children}
    </CartContext.Provider>
  );
}

export const useCart = () => useContext(CartContext);
