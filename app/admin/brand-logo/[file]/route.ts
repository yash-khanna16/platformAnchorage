// A company's logo for the login page, so it needs no login. A changed logo has a new address.
import loadConfig from "@/config/config";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, { params }: { params: { file: string } }) {
  if (!/^[0-9a-f]{32}$/.test(params.file)) return new Response(null, { status: 404 });
  try {
    const { BACKEND_URL } = await loadConfig();
    const response = await fetch(`${BACKEND_URL}/api/brand/logo/${params.file}`, { cache: "no-store", signal: AbortSignal.timeout(10_000) });
    if (!response.ok) return new Response(null, { status: response.status });
    return new Response(await response.arrayBuffer(), {
      headers: {
        "Content-Type": response.headers.get("content-type") ?? "image/png",
        "Cache-Control": "public, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return new Response(null, { status: 502 });
  }
}
