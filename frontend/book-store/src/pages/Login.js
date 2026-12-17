import React, { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";

function Login() {
  const [form, setForm] = useState({ email: "", password: "" });
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");
  const navigate = useNavigate();
  const { state } = useLocation();
  const { login } = useAuth();

  const onSubmit = async (e) => {
    e.preventDefault();
    setErr("");
    setLoading(true);
    try {
      const result = await login(form);

      if (!result.success) throw new Error(result.error || "Login failed");

      const data = result.data || {};
      const role = data?.role || "user";
      const redirect = data?.redirect || (role === "admin" ? "/admin" : "/");
      const returnTo = state?.returnTo;
      const validReturn = typeof returnTo === "string" && /^\/(checkout|orders\/[a-f0-9]{24})$/i.test(returnTo);
      navigate(role !== "admin" && validReturn ? returnTo : redirect, { replace: true });
    } catch (error) {
      setErr(error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto py-10 mt-40">
      <h1 className="text-2xl font-bold mb-6 ">Login</h1>

      <form action="" onSubmit={onSubmit}>
        <input
          type="email"
          className="w-full border p-2 rounded mb-5"
          placeholder="Email "
          name="email"
          value={form.email}
          onChange={(e) => setForm((s) => ({ ...s, email: e.target.value }))}
        />
        <input
          type="password"
          className="w-full border p-2 rounded mb-5"
          placeholder="Password "
          name="password"
          value={form.password}
          onChange={(e) => setForm((s) => ({ ...s, password: e.target.value }))}
        />
        {err && <p className="text-red-500 text-sm ">{err}</p>}
        <button
          className="bg-[#F86D72] text-white px-4 py-2 rounded w-full"
          disabled={loading}
        >
          {loading ? "..." : "Login"}
        </button>
      </form>
    </div>
  );
}

export default Login;
