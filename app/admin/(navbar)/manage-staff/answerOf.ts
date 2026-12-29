import type { Refused } from "@/app/actions/staff";

// The answer to a question to the server. When it says that somebody is signed out or has no access,
// the screen is on its way to another page. Then no answer comes, so that no wrong words flash up.
export default async function answerOf<Answer>(question: Promise<Answer>): Promise<Answer | Refused> {
  const answer = await question.catch((): Refused => ({ ok: false, reason: "offline" }));
  return answer ?? new Promise(() => {});
}
