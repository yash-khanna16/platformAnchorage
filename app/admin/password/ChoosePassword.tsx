"use client";
import { Alert, Button, FormControl, FormHelperText, FormLabel } from "@mui/joy";
import NextLink from "next/link";
import React, { useState } from "react";
import { choosePassword, LinkOwner } from "@/app/actions/staff";
import PasswordInput from "@/app/components/staff/PasswordInput";
import SignInCard from "@/app/components/staff/SignInCard";

const NO_CONNECTION = "No connection. Check the internet and try again.";

export default function ChoosePassword({ link, who }: { link: string; who: LinkOwner }) {
  const [password, setPassword] = useState("");
  const [wrong, setWrong] = useState("");
  const [trouble, setTrouble] = useState<"dead" | "offline" | "">(who.ok ? "" : who.reason === "dead" ? "dead" : "offline");
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (password.length < 10) return setWrong("Use at least 10 characters.");
    setTrouble("");
    setBusy(true);
    const answer = await choosePassword(link, password).catch(() => ({ ok: false as const, reason: "offline" as const, message: "" }));
    // Full page loads, as after signing in. No answer: the app went back to the version before, without this page.
    if (!answer || answer.ok) return window.location.assign("/admin");
    setBusy(false);
    if (answer.reason === "wrong") setWrong(answer.message ?? "");
    else setTrouble(answer.reason);
  };

  if (trouble === "dead") {
    return (
      <SignInCard title="This link no longer works">
        <p className="text-center">It was used already, or it is too old.</p>
        <Button component={NextLink} href="/admin/forgot" size="lg">
          Email me a new link
        </Button>
        <p className="text-center text-gray-600">Or ask your manager for one.</p>
      </SignInCard>
    );
  }
  if (!who.ok) {
    return (
      <SignInCard title="Choose a password">
        <Alert color="danger" role="alert">
          {NO_CONNECTION}
        </Alert>
        <Button size="lg" onClick={() => window.location.reload()}>
          Try again
        </Button>
      </SignInCard>
    );
  }
  return (
    <SignInCard title="Choose a password" onSubmit={submit}>
      <p className="text-center break-words">
        {who.name ? `Hello ${who.name}, you` : "You"} sign in with <b className="font-semibold">{who.email}</b>.
      </p>
      {trouble === "offline" && (
        <Alert color="danger" role="alert">
          {NO_CONNECTION}
        </Alert>
      )}
      {/* For the browser's own list of passwords. */}
      <input type="text" autoComplete="username" value={who.email} readOnly hidden />
      <FormControl error={!!wrong}>
        <FormLabel>New password</FormLabel>
        <PasswordInput
          placeholder="Enter Password"
          autoComplete="new-password"
          value={password}
          onChange={(event) => {
            setPassword(event.target.value);
            setWrong("");
          }}
        />
        <FormHelperText role={wrong ? "alert" : undefined}>{wrong || "At least 10 characters."}</FormHelperText>
      </FormControl>
      <Button type="submit" size="lg" loading={busy}>
        Save and sign in
      </Button>
    </SignInCard>
  );
}
