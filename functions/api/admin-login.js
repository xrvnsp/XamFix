export async function onRequestOptions() {
  return new Response(null, {
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    },
  });
}

export async function onRequestPost(context) {
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Content-Type': 'application/json',
    'Cache-Control': 'no-store',
  };

  try {
    const apiKey = context.env?.FIREBASE_API_KEY;
    if (!apiKey) {
      return new Response(
        JSON.stringify({
          error: 'FIREBASE_API_KEY is not configured in Cloudflare Pages secrets.',
        }),
        { status: 500, headers }
      );
    }

    const body = await context.request.json().catch(() => ({}));
    const email = typeof body?.email === 'string' ? body.email.trim() : '';
    const password = typeof body?.password === 'string' ? body.password : '';
    if (!email || !password) {
      return new Response(JSON.stringify({ error: 'Email and password are required.' }), {
        status: 400,
        headers,
      });
    }

    const res = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, returnSecureToken: true }),
      }
    );
    const data = await res.json();
    if (!res.ok) {
      return new Response(
        JSON.stringify({ error: data?.error?.message || 'Invalid credentials' }),
        { status: res.status, headers }
      );
    }

    return new Response(
      JSON.stringify({ ok: true, email: data.email, localId: data.localId }),
      { status: 200, headers }
    );
  } catch (err) {
    return new Response(JSON.stringify({ error: err?.message || 'Authentication error' }), {
      status: 500,
      headers,
    });
  }
}
