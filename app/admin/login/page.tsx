import StaffWeather from "@/app/weather/StaffWeather";
import { readBrand } from "@/app/lib/brand";
import SignIn from "./SignIn";
// For login pages that were open when the staff logins went live: they still use loginAdmin and
// setAuthAdmin. Next.js only keeps a login that way if the step belongs to the page it is used on.
import "@/app/actions/api";
import "@/app/actions/cookie";

export default async function Page({ searchParams }: { searchParams: { out?: string } }) {
  return (
    <>
      <SignIn signedOut={searchParams.out !== undefined} brand={await readBrand()} />
      <StaffWeather />
    </>
  );
}
