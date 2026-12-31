// The website to try out, without a server. A strip at the top says so, and can make the next booking
// go wrong.
import { render } from "preact";
import { useEffect, useState } from "preact/hooks";
import { App } from "../src/app.tsx";
import { next, Problem, start } from "./api.ts";
import { where } from "./address.ts";

const PROBLEMS: [Problem, string][] = [
  ["", "it works"],
  ["taken", "the room was just taken"],
  ["price", "the price has changed"],
  ["limit", "two bookings are open already"],
  ["net", "there is no internet"],
  ["down", "our server doesn’t answer"],
  ["old", "the code is an old one"],
  ["wait", "there were too many tries"],
];

function Strip() {
  const [text, setText] = useState("");
  const [problem, setProblem] = useState<Problem>("");
  const [code, setCode] = useState("");
  next.problem = problem;
  next.happened = () => setProblem("");
  next.sent = setCode;
  useEffect(() => {
    const look = (event: MouseEvent) => {
      const link = (event.target as Element).closest?.("a")?.getAttribute("href") ?? "";
      const missing = link.startsWith("/admin") || link.startsWith("/stay.ics");
      if (missing) event.preventDefault();
      setText(missing ? "This opens only on the real website." : "");
    };
    document.addEventListener("click", look, true);
  }, []);
  return (
    <div class="strip" role="note">
      <span>{text || (code ? <>The code in the email: <b>{code}</b></> : "To try out. Nothing is booked or sent.")}</span>
      <label>
        When I book,{" "}
        <select id="problem" value={problem} onChange={(event) => setProblem(event.currentTarget.value as Problem)}>
          {PROBLEMS.map(([id, name]) => (
            <option key={id} value={id}>
              {name}
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}

render(<Strip />, document.getElementById("strip") as HTMLElement);
render(<App start={start} place={{ ...where(), layer: null, before: null }} />, document.getElementById("app") as HTMLElement);
