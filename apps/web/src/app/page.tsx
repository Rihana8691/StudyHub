
"use client";

import { useEffect, useState } from "react";

type BackendHealth = {
  application: string;
  backend: string;
  timestamp: string;
};

export default function Home() {
  const [health, setHealth] = useState<BackendHealth | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const checkBackend = async () => {
      try {
        const response = await fetch(
          `${process.env.NEXT_PUBLIC_API_URL}/health`
        );

        if (!response.ok) {
          throw new Error("Backend request failed");
        }

        const data: BackendHealth = await response.json();
        setHealth(data);
      } catch {
        setError("Could not connect to StudyHub backend.");
      } finally {
        setLoading(false);
      }
    };

    checkBackend();
  }, []);

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 p-8">
      <h1 className="text-4xl font-bold">StudyHub</h1>

      <h2 className="text-xl">Backend Connection</h2>

      {loading && <p>Checking backend...</p>}

      {error && <p className="text-red-500">{error}</p>}

      {health && (
        <div className="rounded-lg border p-6 text-center">
          <p>Application: {health.application}</p>
          <p>Backend: {health.backend}</p>
          <p>
            Checked at: {new Date(health.timestamp).toLocaleString()}
          </p>
        </div>
      )}
    </main>
  );
}
