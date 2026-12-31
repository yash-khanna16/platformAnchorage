"use client";
import { Alert, Button } from "@mui/joy";
import React, { useCallback, useEffect, useRef, useState } from "react";
import type { Answer } from "@/app/lib/answers";

// Asks for what a page or a window shows, once it opens. What is on the screen stays when a later try
// fails. `ask` has to stay the same one, or it is asked again.
export function useAnswer<Data>(ask: () => Promise<Answer<Data>>) {
  const [data, setData] = useState<Data | null>(null);
  const [failed, setFailed] = useState(false);
  const [message, setMessage] = useState<string>(); // what the server says about it
  const asked = useRef(0);
  const load = useCallback(async () => {
    const own = ++asked.current;
    setFailed(false);
    const answer = await ask();
    if (own !== asked.current) return; // a later one knows better
    if (answer.ok) return setData(answer.data);
    setFailed(true);
    setMessage(answer.message);
  }, [ask]);
  useEffect(() => {
    load();
  }, [load]);
  return { data, setData, failed, message, load };
}

// Stands in for a list until it is there.
export function Waiting({ failed, text, again }: { failed: boolean; text: string; again: () => void }) {
  if (failed) {
    return (
      <Alert color="danger" role="alert" className="mt-5" endDecorator={<Button size="sm" color="danger" onClick={again}>Try again</Button>}>
        {text}
      </Alert>
    );
  }
  return (
    <div role="status" aria-label="Loading" className="mt-5 border rounded-lg">
      {[90, 130, 110, 120].map((width) => (
        <div key={width} className="flex items-center gap-10 px-5 py-4 border-b last:border-b-0 animate-pulse">
          <div className="h-4 w-14 rounded-lg bg-gray-200" />
          <div className="space-y-2">
            <div className="h-4 rounded-lg bg-gray-200" style={{ width }} />
            <div className="h-3 rounded-lg bg-gray-200" style={{ width: width + 20 }} />
          </div>
        </div>
      ))}
    </div>
  );
}
