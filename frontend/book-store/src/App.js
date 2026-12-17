import { useLayoutEffect } from "react";
import { Route, Routes, useLocation } from "react-router-dom";
import "./App.css";
import Header from "./components/Header";
import Home from "./pages/Home";
import AdminLayout from "./components/admin/AdminLayout";
import AddBook from "./components/admin/AddBook";
import Allbooks from "./components/admin/AllBook";
import UpdateBook from "./components/admin/UpdateBook";
import BookDetails from "./pages/BookDetails";
import CartPage from "./pages/CartPage";
import { CheckoutPage, OrderConfirmation } from "./pages/CheckoutPage";
import CategoryPage from "./pages/CategoryPage";
import { AuthProvider } from "./auth/AuthContext";
import { CartProvider } from "./auth/CartContext";
import Signup from './pages/Signup';
import Login from "./pages/Login";

function App() {
  const location = useLocation();
  useLayoutEffect(() => {
    if (/^\/(cart|checkout|orders)(\/|$)/.test(location.pathname)) {
      window.scrollTo(0, 0);
    }
  }, [location.pathname]);
  const hideHeader = /^\/admin(\/|$)/.test(location.pathname);

  return (
    <AuthProvider>
      <CartProvider>
        {!hideHeader && <Header />}
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />
          <Route path="/bookDetails/:id" element={<BookDetails />} />
          <Route path="/category/:id" element={<CategoryPage />} />
          <Route path="/cart" element={<CartPage />} />
          <Route path="/checkout" element={<CheckoutPage />} />
          <Route path="/orders/:id" element={<OrderConfirmation />} />

          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<Allbooks />} />
            <Route path="books" element={<Allbooks />} />
            <Route path="add-book" element={<AddBook />} />
            <Route path="update-book/:id" element={<UpdateBook />} />
          </Route>
        </Routes>
      </CartProvider>
    </AuthProvider>
  );
}

export default App;
