"use client";
import { Email } from "@mui/icons-material";
import { Alert, Button, FormControl, FormHelperText, FormLabel, Input } from "@mui/joy";
import React, { useState } from "react";
import { sendForgottenLink } from "@/app/actions/staff";
import SignInCard, { CardLink, typed } from "@/app/components/staff/SignInCard";

const Back = () => (
  <div className="flex justify-center !-mb-3 !mt-4">
    <CardLink href="/admin/login">Back to login</CardLink>
  </div>
);

export default function Forgot() {
  const [email, setEmail] = useState(typed.email);
  const [wrong, setWrong] = useState("");
  const [offline, setOffline] = useState(false);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  const submit = async () => {
    setOffline(false);
    if (!email.trim()) return setWrong("Enter an email address.");
    setBusy(true);
    const answer = await sendForgottenLink(email).catch(() => ({ ok: false as const, reason: "offline" as const, message: "" }));
    if (!answer) return window.location.assign("/admin/login"); // the app went back to the version before, without this page
    setBusy(false);
    if (answer.ok) setSent(true);
    else if (answer.reason === "wrong") setWrong(answer.message ?? "");
    else setOffline(true);
  };

  if (sent) {
    return (
      <SignInCard title="Check your email">
        <p className="text-center break-words">
          If <b className="font-semibold">{email.trim()}</b> has a login, the link is on its way. It works for 1 hour.
        </p>
        <p className="text-center text-gray-600">Nothing there? Look in spam, or ask your manager for a link.</p>
        <Back />
      </SignInCard>
    );
  }
  return (
    <SignInCard title="Forgot password?" onSubmit={submit}>
      <p className="text-center">We email you a link to choose a new one.</p>
      {offline && (
        <Alert color="danger" role="alert">
          No connection. Check the internet and try again.
        </Alert>
      )}
      <FormControl error={!!wrong}>
        <FormLabel>Email Address</FormLabel>
        <Input
          size="lg"
          startDecorator={<Email />}
          placeholder="Enter Email Address"
          autoComplete="username"
          value={email}
          onChange={(event) => {
            setEmail((typed.email = event.target.value));
            setWrong("");
          }}
          slotProps={{ input: { inputMode: "email", autoCapitalize: "none", spellCheck: false } }}
        />
        {wrong && <FormHelperText role="alert">{wrong}</FormHelperText>}
      </FormControl>
      <Button type="submit" size="lg" loading={busy}>
        Send link
      </Button>
      <Back />
    </SignInCard>
  );
}
