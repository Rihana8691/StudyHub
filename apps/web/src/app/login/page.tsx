
"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  
const handleLogin = async () => {
  setLoading(true);
  setMessage("");

  try {
    const { data, error } =
      await supabase.auth.signInWithPassword({
        email,
        password,
      });

    if (error) {
      setMessage(error.message);
      return;
    }
    console.log("Access token:", data.session?.access_token);

    const response = await fetch(
      `${process.env.NEXT_PUBLIC_API_URL}/protected`,
      {
        headers: {
          Authorization: `Bearer ${data.session.access_token}`,
        },
      }
    );

    const result = await response.json();

    if (response.ok) {
      setMessage(
        `Backend authenticated you! User ID: ${result.userId}`
      );
    } else {
      setMessage(`Backend error: ${result.message}`);
    }
  } catch (error) {
    setMessage("Something went wrong. Please try again.");
  } finally {
    setLoading(false);
  }
};


  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 p-8">
      <h1 className="text-3xl font-bold">StudyHub Login</h1>

      <input
        className="w-full max-w-sm rounded border p-3"
        type="email"
        placeholder="Email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
      />

      <input
        className="w-full max-w-sm rounded border p-3"
        type="password"
        placeholder="Password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
      />

      <button
        className="rounded bg-black px-6 py-3 text-white"
        onClick={handleLogin}
        disabled={loading}
      >
        {loading ? "Logging in..." : "Login"}
      </button>

      {message && <p>{message}</p>}
    </main>
  );
}
