import StaffSnow from "@/app/snow/StaffSnow";
import SignIn from "./SignIn";
// For login pages that were open when the staff logins went live: they still use loginAdmin and
// setAuthAdmin. Next.js only keeps a login that way if the step belongs to the page it is used on.
import "@/app/actions/api";
import "@/app/actions/cookie";

export default function Page({ searchParams }: { searchParams: { out?: string } }) {
  return (
    <>
      <SignIn signedOut={searchParams.out !== undefined} />
      <StaffSnow className="inset-0" />
    </>
  );
}
