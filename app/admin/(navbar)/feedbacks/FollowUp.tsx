import React, { useState } from "react";
import { FeedbackType } from "./sortFeedbacks";

// Under a new low rating: the guest's number, and a button for whoever has spoken to them.
function FollowUp({ feedback, onMark }: { feedback: FeedbackType; onMark: (done: boolean) => Promise<void> }) {
  const [busy, setBusy] = useState(false);
  if (!feedback.follow_up) return null;

  const mark = async (done: boolean) => {
    setBusy(true);
    await onMark(done);
    setBusy(false);
  };

  if (feedback.follow_up === "done") {
    return (
      <div className="mt-2 flex items-center gap-3 text-sm text-gray-500">
        ✓ Done
        <button type="button" disabled={busy} className="py-1 underline" onClick={() => mark(false)}>
          Undo
        </button>
      </div>
    );
  }

  // Some guests have two numbers in the field. The link calls the first.
  const number = feedback.phone?.match(/\+?\d[\d\s-]{6,}\d/)?.[0];
  return (
    <div className="mt-2 flex flex-wrap items-center gap-3 text-sm font-medium">
      {number && (
        <a className="py-1 text-blue-600" href={`tel:${number.replace(/[\s-]/g, "")}`}>
          {number}
        </a>
      )}
      <button
        type="button"
        disabled={busy}
        className="rounded-full border border-gray-300 bg-white px-3 py-1 text-gray-700"
        onClick={() => mark(true)}
      >
        Mark as done
      </button>
    </div>
  );
}

export default FollowUp;
