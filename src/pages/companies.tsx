import { useState } from "preact/hooks";
import { api, newId, NewRequest, Trouble } from "../api.ts";
import { checkName, checkSomething, clean, fullPhone } from "../check.ts";
import { forget } from "../memory.ts";
import { Empty, Send } from "../parts/bits.tsx";
import { Failed, Field, Input, useForm } from "../parts/form.tsx";
import { Photo } from "../parts/photo.tsx";
import { firstName } from "../say.ts";
import { useSite } from "../site.ts";
import { texts } from "../texts.ts";

const { companies: say } = texts;

// Sends a request once, however often it is tried.
export function useRequest() {
  const [id, setId] = useState(newId);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<{ minutes?: number; trouble?: Trouble }>({});
  const send = async (request: Omit<NewRequest, "id">): Promise<boolean> => {
    if (busy) return false;
    setBusy(true);
    setProblem({});
    try {
      const answer = await api.request({ ...request, id });
      setBusy(false);
      if (answer.ok) setId(newId());
      else setProblem({ minutes: answer.minutes ?? 60 });
      return answer.ok;
    } catch (error) {
      setBusy(false);
      setProblem({ trouble: error as Trouble });
      return false;
    }
  };
  return { busy, problem, send };
}

export function Companies() {
  const { companies: photo } = useSite().start.house.site;
  const { busy, problem, send } = useRequest();
  const [thanks, setThanks] = useState("");
  const form = useForm(
    "company",
    { who: "", firm: "", mobile: "", need: "" },
    { who: checkName, firm: checkSomething(texts.wrong.yourCompany), mobile: (value) => fullPhone("+91", value).wrong }
  );
  const submit = async (event: Event) => {
    event.preventDefault();
    const typed = form.passes();
    if (!typed) return;
    const name = clean(typed.who);
    if (!(await send({ topic: "company", name, company: clean(typed.firm), phone: fullPhone("+91", typed.mobile).phone, message: typed.need.trim() }))) return;
    forget("company");
    scrollTo(0, 0);
    setThanks(firstName(name));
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
          <form class="form" noValidate onSubmit={submit}>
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
    </main>
  );
}
