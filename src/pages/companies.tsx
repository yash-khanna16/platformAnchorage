import { useRef, useState } from "preact/hooks";
import { api, newId, NewRequest, Trouble } from "../api.ts";
import { checkName, checkSomething, clean, fullPhone } from "../check.ts";
import { forget } from "../memory.ts";
import { Empty, Send } from "../parts/bits.tsx";
import { Failed, Field, Input, useForm, useOnce } from "../parts/form.tsx";
import { Logos } from "../parts/logos.tsx";
import { Photo } from "../parts/photo.tsx";
import { greeted } from "../say.ts";
import { useSite } from "../site.ts";
import { texts } from "../texts.ts";
import { track, whyNot } from "../track.ts";

const { companies: say } = texts;

// Sends a request once, however often it is tried. `lead`: what it is called in the count of visits.
export function useRequest(lead: "Company rate" | "Software demo") {
  const [id, setId] = useState(newId);
  const [busy, once] = useOnce();
  const [problem, setProblem] = useState<{ minutes?: number; trouble?: Trouble }>({});
  const typed = useRef(false);
  const typing = () => {
    if (!typed.current) track("form_start", { lead_type: lead });
    typed.current = true;
  };
  const refused = (reason: string) => track("lead_refused", { lead_type: lead, reason });
  const send = (request: Omit<NewRequest, "id">, sent: () => void) =>
    once(async () => {
      setProblem({});
      try {
        const answer = await api.request({ ...request, id });
        if (!answer.ok) {
          refused("Too many tries");
          return setProblem({ minutes: answer.minutes ?? 60 });
        }
        track("generate_lead", { lead_type: lead });
        setId(newId());
        sent();
      } catch (error) {
        refused(whyNot(error));
        setProblem({ trouble: error as Trouble });
      }
    });
  return { busy, problem, typing, send };
}

export function Companies() {
  const { companies: photo } = useSite().start.house.site;
  const { busy, problem, typing, send } = useRequest("Company rate");
  const [thanks, setThanks] = useState("");
  const form = useForm(
    "company",
    { who: "", firm: "", mobile: "", need: "" },
    { who: checkName, firm: checkSomething(texts.wrong.yourCompany), mobile: (value) => fullPhone("+91", value).wrong }
  );
  const submit = (event: Event) => {
    event.preventDefault();
    const typed = form.passes();
    if (!typed) return;
    const name = clean(typed.who);
    send({ topic: "company", name, company: clean(typed.firm), phone: fullPhone("+91", typed.mobile).phone, message: typed.need.trim() }, () => {
      forget("company");
      scrollTo(0, 0);
      setThanks(greeted(name));
    });
  };
  if (thanks) {
    return (
      <main class="wrap page">
        <Empty title={say.thanks(thanks)} text={say.next}>
          <a class="btn line" href="/">
            {say.home}
          </a>
        </Empty>
      </main>
    );
  }
  return (
    <main class="wrap page">
      <div class="cols">
        <div class="narrow">
          <h1 tabIndex={-1}>{say.title}</h1>
          <form class="form" action="/companies" noValidate onInput={typing} onSubmit={submit}>
            <Field id="who" label={say.name} wrong={form.wrong("who")}>
              <Input form={form} id="who" autocomplete="name" maxLength={80} />
            </Field>
            <Field id="firm" label={say.company} wrong={form.wrong("firm")}>
              <Input form={form} id="firm" autocomplete="organization" maxLength={120} />
            </Field>
            <Field id="mobile" label={say.phone} wrong={form.wrong("mobile")}>
              <Input form={form} id="mobile" type="tel" inputMode="tel" autocomplete="tel" maxLength={24} numbers />
            </Field>
            <Field id="need" label={say.need} optional>
              <textarea class="input" id="need" name="need" maxLength={1000} value={form.values.need} onInput={(event) => form.set({ need: event.currentTarget.value })} />
            </Field>
            <Failed trouble={problem.trouble} minutes={problem.minutes} />
            <Send busy={busy} busyText={say.busy}>
              {problem.trouble ? texts.trouble.again : say.button}
            </Send>
          </form>
        </div>
        {photo && (
          <div class="only-wide">
            <Photo name={photo.photo} alt={photo.alt} sizes="460px" class="tall" />
          </div>
        )}
      </div>
      <Logos />
    </main>
  );
}
