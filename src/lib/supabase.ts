import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let client: SupabaseClient | null = null;

/** Browser Supabase client (Realtime Broadcast + Presence only; no tables used). */
export function getSupabase(): SupabaseClient {
  if (!client) {
    client = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
      { realtime: { params: { eventsPerSecond: 20 } } },
    );
  }
  return client;
}

const KEEPALIVE_SCHEMA = "kahit_saan";

export async function pingSupabase(): Promise<{
  ok: boolean;
  status: number;
  pingedAt?: string;
  error?: string;
}> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return { ok: false, status: 0, error: "Missing Supabase env vars" };

  const headers: Record<string, string> = {
    apikey: key,
    "Content-Type": "application/json",
    "Content-Profile": KEEPALIVE_SCHEMA,
  };
  if (!key.startsWith("sb_")) {
    headers.Authorization = `Bearer ${key}`;
  }

  const res = await fetch(`${url}/rest/v1/rpc/keepalive_ping`, {
    method: "POST",
    headers,
    body: "{}",
    cache: "no-store",
  });

  if (!res.ok) {
    const error = await res.text().catch(() => "");
    return { ok: false, status: res.status, error: error.slice(0, 200) };
  }

  const pingedAt = (await res.json().catch(() => undefined)) as string | undefined;
  return { ok: true, status: res.status, pingedAt };
}
