export type FeedbackType = {
  type: string;
  name: string | null;
  room: string | null;
  rating: number | null;
  comment: string | null;
  date: string;
  last_modified: string | null;
  order_id?: number;
  phone?: string | null;
  rated?: string; // which rating it is, such as "order:44"
  follow_up?: "open" | "done" | null; // only low ratings that came in since staff can follow them up
};

export type SortKey = "name" | "type" | "order_id" | "room" | "rating" | "last_modified";
export type Sort = { by: SortKey; down: boolean };

export const newestFirst: Sort = { by: "last_modified", down: true };

const text = new Intl.Collator("en", { numeric: true, sensitivity: "base" });

function value(feedback: FeedbackType, by: SortKey): string | number | null {
  const found = feedback[by];
  if (found === null || found === undefined || found === "") return null;
  if (by === "last_modified") return new Date(found).getTime();
  if (by === "rating" || by === "order_id") return Number(found);
  return String(found);
}

// Rows without a value always come last. Rows with the same value: newest first.
export function sortFeedbacks(feedbacks: FeedbackType[], sort: Sort): FeedbackType[] {
  const compare = (a: FeedbackType, b: FeedbackType, { by, down }: Sort) => {
    const x = value(a, by);
    const y = value(b, by);
    if (x === null || y === null) return Number(x === null) - Number(y === null);
    const order = typeof x === "number" ? x - Number(y) : text.compare(x, String(y));
    return down ? -order : order;
  };
  return [...feedbacks].sort((a, b) => compare(a, b, sort) || compare(a, b, newestFirst));
}
