"use client";
import { Lock, Visibility, VisibilityOff } from "@mui/icons-material";
import { IconButton, Input, InputProps } from "@mui/joy";
import React, { useState } from "react";

export default function PasswordInput(props: InputProps) {
  const [shown, setShown] = useState(false);
  const label = shown ? "Hide password" : "Show password";
  return (
    <Input
      size="lg"
      startDecorator={<Lock />}
      endDecorator={
        <IconButton size="lg" aria-label={label} title={label} onClick={() => setShown(!shown)} sx={{ mr: "-10px" }}>
          {shown ? <VisibilityOff /> : <Visibility />}
        </IconButton>
      }
      {...props}
      type={shown ? "text" : "password"}
    />
  );
}
