import { createContext, useContext, useEffect, useState } from "react";
import { useAuth } from "./AuthContext";

const CartContext = createContext();

const API_URL = "http://localhost:5000";

export function CartProvider({ children }) {
  const { user, loading: authLoading } = useAuth();
  const [cart, setCart] = useState(null);

  // The cart belongs to a user, so only ask the API once we know who is signed in
  useEffect(() => {
    if (authLoading) return;

    if (!user) {
      setCart(null);
      return;
    }

    fetch(`${API_URL}/carts`, { credentials: "include" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => setCart(data?.cart || null))
      .catch(() => setCart(null));
  }, [user, authLoading]);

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
      alert(data.message || "Error updating cart");
      return { error: data.message };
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
      value={{ cart, addToCart, updateCart, removeFromCart }}
    >
      {children}
    </CartContext.Provider>
  );
}

export const useCart = () => useContext(CartContext);
