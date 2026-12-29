"use client";
import { Email } from "@mui/icons-material";
import { Alert, Button, FormControl, FormHelperText, FormLabel, Input } from "@mui/joy";
import React, { useState } from "react";
import { signIn } from "@/app/actions/staff";
import PasswordInput from "@/app/components/staff/PasswordInput";
import type { Brand } from "@/app/lib/brand";
import SignInCard, { CardLink, typed } from "@/app/components/staff/SignInCard";

const NOTES = {
  out: { color: "neutral", text: "You have been signed out. Please sign in again." },
  wait: { color: "warning", text: "Too many wrong tries. Wait 15 minutes, or choose a new password with “Forgot password?”." },
  offline: { color: "danger", text: "No connection. Check the internet and try again." },
} as const;

type Trouble = keyof typeof NOTES | "wrong" | "";

export default function SignIn({ signedOut, brand }: { signedOut: boolean; brand: Brand | null }) {
  const [email, setEmail] = useState(typed.email);
  const [password, setPassword] = useState("");
  const [trouble, setTrouble] = useState<Trouble>(signedOut ? "out" : "");
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (!email.trim() || !password) return setTrouble("wrong");
    setBusy(true);
    const answer = await signIn(email, password).catch(() => ({ ok: false as const, reason: "offline" as const }));
    if (!answer) return window.location.reload(); // the app went back to the version before, which has its own login page
    // A full page load: nothing of the person before stays in the browser's memory.
    if (answer.ok) return window.location.assign("/admin");
    setTrouble(answer.reason);
    setBusy(false);
  };

  const note = trouble && trouble !== "wrong" ? NOTES[trouble] : null;
  const wrong = trouble === "wrong";
  return (
    <SignInCard title="Login" onSubmit={submit} brand={brand}>
      {note && (
        <Alert color={note.color} role="alert">
          {note.text}
        </Alert>
      )}
      <div className="space-y-4">
        <FormControl error={wrong}>
          <FormLabel>Email Address</FormLabel>
          <Input
            size="lg"
            startDecorator={<Email />}
            placeholder="Enter Email Address"
            autoComplete="username"
            value={email}
            onChange={(event) => {
              setEmail((typed.email = event.target.value));
              setTrouble("");
            }}
            slotProps={{ input: { inputMode: "email", autoCapitalize: "none", spellCheck: false } }}
          />
        </FormControl>
        <div>
          <FormControl error={wrong}>
            <FormLabel>Password</FormLabel>
            <PasswordInput
              placeholder="Enter Password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => {
                setPassword(event.target.value);
                setTrouble("");
              }}
            />
            {wrong && <FormHelperText role="alert">Wrong email or password.</FormHelperText>}
          </FormControl>
          <div className="flex justify-end -mr-3 -mb-3">
            <CardLink href="/admin/forgot">Forgot password?</CardLink>
          </div>
        </div>
      </div>
      <Button type="submit" size="lg" loading={busy}>
        Sign In
      </Button>
    </SignInCard>
  );
}
