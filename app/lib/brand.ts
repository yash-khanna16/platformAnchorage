import loadConfig from "@/config/config";

export type Company = { id: string; name: string; logo: { file: string; width: number; height: number } | null };
export type Brand = { name: string; since: number | null; companies: Company[] };

// The name of the house and the companies that stay here, for the login page. It is kept for a
// minute, and after that the page still opens with what is there while the new answer is fetched.
// Without an answer the login page is simply the login.
export async function readBrand(): Promise<Brand | null> {
  try {
    const { BACKEND_URL } = await loadConfig();
    const response = await fetch(`${BACKEND_URL}/api/brand`, { next: { revalidate: 60 }, signal: AbortSignal.timeout(1500) });
    const brand = response.ok ? await response.json() : null;
    return brand?.name ? brand : null;
  } catch {
    return null;
  }
}
