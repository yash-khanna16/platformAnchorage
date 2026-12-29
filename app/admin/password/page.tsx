import { readLink } from "@/app/actions/staff";
import ChoosePassword from "./ChoosePassword";

// The page behind the links that go out by email and WhatsApp. Opening it doesn't use the link up.
export default async function Page({ searchParams }: { searchParams: { link?: string | string[] } }) {
  const link = String(searchParams.link ?? "");
  return <ChoosePassword link={link} who={await readLink(link)} />;
}
