const allowedOrigins = (Deno.env.get("AFROGUIDE_ALLOWED_ORIGINS") ?? "")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

function headersFor(origin: string) {
  return {
    "Access-Control-Allow-Origin": allowedOrigins.includes(origin) ? origin : "",
    "Access-Control-Allow-Headers": "authorization, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Vary": "Origin",
  };
}

Deno.serve(async (request) => {
  const origin = request.headers.get("origin") ?? "";
  const corsHeaders = headersFor(origin);
  if (!allowedOrigins.includes(origin)) {
    return new Response("Origin not allowed", { status: 403, headers: corsHeaders });
  }
  if (request.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }
  if (request.method !== "POST") {
    return new Response("Method not allowed", { status: 405, headers: corsHeaders });
  }

  const authorization = request.headers.get("authorization");
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!authorization || !supabaseUrl || !anonKey || !serviceRoleKey) {
    return new Response("Server configuration or user session is missing", {
      status: 401,
      headers: corsHeaders,
    });
  }

  const userResponse = await fetch(`${supabaseUrl}/auth/v1/user`, {
    headers: { apikey: anonKey, authorization },
  });
  if (!userResponse.ok) {
    return new Response("Invalid user session", { status: 401, headers: corsHeaders });
  }
  const user = await userResponse.json();
  if (typeof user.id !== "string") {
    return new Response("Invalid user identity", { status: 401, headers: corsHeaders });
  }

  const deletionResponse = await fetch(
    `${supabaseUrl}/auth/v1/admin/users/${encodeURIComponent(user.id)}`,
    {
      method: "DELETE",
      headers: {
        apikey: serviceRoleKey,
        authorization: `Bearer ${serviceRoleKey}`,
      },
    },
  );
  if (!deletionResponse.ok) {
    console.error("Supabase account deletion failed", deletionResponse.status);
    return new Response("Account deletion failed", { status: 502, headers: corsHeaders });
  }
  return new Response(null, { status: 204, headers: corsHeaders });
});
