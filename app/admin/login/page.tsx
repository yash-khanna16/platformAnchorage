import SignIn from "./SignIn";

export default function Page({ searchParams }: { searchParams: { out?: string } }) {
  return <SignIn signedOut={searchParams.out !== undefined} />;
}
