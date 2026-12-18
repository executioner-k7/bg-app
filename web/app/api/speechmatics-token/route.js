export async function POST() {
  const apiKey = process.env.SPEECHMATICS_API_KEY;
  if (!apiKey) {
    return Response.json({ error: "SPEECHMATICS_API_KEY is not set" }, { status: 500 });
  }
  const res = await fetch("https://mp.speechmatics.com/v1/api_keys?type=rt", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({ ttl: 60 }),
  });
  if (!res.ok) {
    return Response.json({ error: await res.text() }, { status: res.status });
  }
  const data = await res.json();
  return Response.json({ key: data.key_value });
}
