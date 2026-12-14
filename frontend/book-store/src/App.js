import { Route, Routes, useLocation } from "react-router-dom";
import "./App.css";
import Header from "./components/Header";
import Home from "./pages/Home";
import AdminLayout from "./components/admin/AdminLayout";
import AddBook from "./components/admin/AddBook";
import Allbooks from "./components/admin/AllBook";
import { AuthProvider } from "./auth/AuthContext";
import Signup from './pages/Signup';
import Login from "./pages/Login";

function App() {
  const location = useLocation();
  const hideHeader = /^\/admin(\/|$)/.test(location.pathname);

  return (
    <AuthProvider>
      {!hideHeader && <Header />}
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />

        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<Allbooks />} />
          <Route path="books" element={<Allbooks />} />
          <Route path="add-book" element={<AddBook />} />
        </Route>
      </Routes>
    </AuthProvider>
  );
}

export default App;