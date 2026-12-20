"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleLogin(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setLoading(true);

    const supabase = createClient();

    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    setLoading(false);

    if (error) {
      setError(error.message);
      return;
    }

    router.replace("/");
    router.refresh();
  }

  return (
    <main style={{
      minHeight: "100vh",
      display: "grid",
      placeItems: "center",
      background: "#111315",
      color: "#fff",
      fontFamily: "Arial, sans-serif",
      padding: 20
    }}>
      <form onSubmit={handleLogin} style={{
        width: "100%",
        maxWidth: 400,
        padding: 32,
        background: "#1b1e21",
        border: "1px solid #303438",
        borderRadius: 14
      }}>
        <h1 style={{ marginBottom: 8 }}>Recondition On</h1>
        <p style={{ color: "#9ca3af", marginBottom: 28 }}>
          Sign in to your dealership workspace.
        </p>

        <label style={{ display: "block", marginBottom: 8 }}>
          Email address
        </label>
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          style={{
            width: "100%",
            padding: 13,
            marginBottom: 20,
            background: "#111315",
            color: "white",
            border: "1px solid #41464b",
            borderRadius: 8
          }}
        />

        <label style={{ display: "block", marginBottom: 8 }}>
          Password
        </label>
        <input
          type="password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Your password"
          style={{
            width: "100%",
            padding: 13,
            marginBottom: 20,
            background: "#111315",
            color: "white",
            border: "1px solid #41464b",
            borderRadius: 8
          }}
        />

        {error && (
          <p style={{ color: "#ff7777", marginBottom: 16 }}>
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          style={{
            width: "100%",
            padding: 14,
            background: "#f28b35",
            color: "#111315",
            border: "none",
            borderRadius: 8,
            fontWeight: 700,
            cursor: "pointer"
          }}
        >
          {loading ? "Signing in..." : "Sign in"}
        </button>
      </form>
    </main>
  );
}
