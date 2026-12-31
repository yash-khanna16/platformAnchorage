"use client";
import SnowText from "@/app/snow/SnowText";
import { Add, DeleteOutline, Edit } from "@mui/icons-material";
import { Alert, Button, IconButton, Snackbar, Table } from "@mui/joy";
import React, { useCallback, useEffect, useState } from "react";
import { Caretaker, fetchStaff, Person, removeCaretaker, removeStaff, renewMealLink, sendNewLink } from "@/app/actions/staff";
import Access from "./Access";
import answerOf from "./answerOf";
import Confirm from "./Confirm";
import LinkDialog, { ReadyLink } from "./LinkDialog";
import MealLinkDialog, { MealLink } from "./MealLinkDialog";
import { Anyone, isCaretaker, isWaiting, keyOf, labelOf, lastSeen } from "./person";
import StaffForm from "./StaffForm";

type Popup =
  | { kind: "add" }
  | { kind: "edit" | "renew" | "remove"; person: Anyone }
  | ({ kind: "link" } & ReadyLink)
  | ({ kind: "meal link" } & MealLink)
  | null;

const GONE = "This person was removed meanwhile.";

export default function ManageStaff() {
  const [people, setPeople] = useState<Anyone[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [popup, setPopup] = useState<Popup>(null);
  const [message, setMessage] = useState("");
  const close = () => setPopup(null);
  const asMain = !!people?.some((one) => !isCaretaker(one) && one.you && one.access.includes("main"));

  const load = useCallback(async () => {
    setFailed(false);
    const answer = await answerOf(fetchStaff());
    if (answer.ok) setPeople([...answer.people, ...answer.caretakers]);
    else setFailed(true);
  }, []);
  useEffect(() => {
    load();
  }, [load]);

  const done = (text: string) => {
    close();
    setMessage(text);
    load();
  };
  const showLink = (ready: ReadyLink) => {
    setPopup({ kind: "link", ...ready });
    load();
  };
  const showMealLink = (ready: MealLink) => {
    setPopup({ kind: "meal link", ...ready });
    load();
  };
  // For somebody who waits for a first password, and for somebody who needs a new one.
  const sendAgain = async (person: Person) => {
    const answer = await answerOf(sendNewLink(person.email));
    if (!answer.ok) return answer.reason === "gone" ? GONE : "Not sent. Check the internet and try again.";
    showLink({ ...answer, person, isNew: !person.last_seen });
  };
  const makeAgain = async ({ id, name }: Caretaker) => {
    const answer = await answerOf(renewMealLink(id));
    if (!answer.ok) return answer.reason === "gone" ? GONE : "No new link. Check the internet and try again.";
    showMealLink({ name, link: answer.link });
  };
  const renew = (person: Anyone) => (isCaretaker(person) ? makeAgain(person) : sendAgain(person));

  return (
    <div className="m-10 max-xl:mx-5 max-md:mx-4 max-md:my-5">
      <div className="flex items-center justify-between gap-3 min-h-[44px]">
        <h1 className="font-semibold text-slate-800 text-3xl max-md:text-[28px]"><SnowText>Manage Staff</SnowText></h1>
        <Button variant="outlined" color="neutral" startDecorator={<Add />} className="max-md:min-h-[44px]" onClick={() => setPopup({ kind: "add" })}>
          Add Staff
        </Button>
      </div>
      {failed && (
        <Alert color="danger" role="alert" className="mt-7 max-md:mt-4" endDecorator={<Button size="sm" color="danger" onClick={load}>Try again</Button>}>
          The staff could not be loaded.
        </Alert>
      )}
      {!people && !failed && <Loading />}
      {people && (
        <>
          <Table borderAxis="both" size="lg" className="mt-7 border max-md:!hidden" sx={{ "& th, & td": { px: "20px" }, "& thead th": { py: "20px" } }}>
            <thead>
              <tr>
                <th className="w-[28%]">Name</th>
                <th>Access</th>
                <th className="w-[19%]">Last seen</th>
                <th className="w-[124px]" aria-label="Change" />
              </tr>
            </thead>
            <tbody>
              {people.map((person) => (
                <tr key={keyOf(person)}>
                  <td>
                    <Who person={person} />
                  </td>
                  <td>
                    <Access person={person} />
                  </td>
                  <td>
                    <Seen person={person} />
                  </td>
                  <td>
                    <Tools person={person} asMain={asMain} open={setPopup} />
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
          <ul className="md:hidden mt-4 space-y-3">
            {people.map((person) => (
              <li key={keyOf(person)} className="bg-white border rounded-2xl p-4 pt-3">
                <div className="flex items-start gap-2">
                  <div className="flex-1 min-w-0 pt-1">
                    <Who person={person} />
                  </div>
                  <div className="-mr-2">
                    <Tools person={person} asMain={asMain} open={setPopup} />
                  </div>
                </div>
                <div className="mt-2">
                  <Access person={person} />
                </div>
                <div className="mt-2.5 text-sm">
                  <Seen person={person} withLabel />
                </div>
              </li>
            ))}
          </ul>
        </>
      )}

      {popup?.kind === "add" && <StaffForm onClose={close} onInvited={showLink} onMealLink={showMealLink} />}
      {popup?.kind === "edit" && (
        <StaffForm
          person={popup.person}
          asMain={asMain}
          onClose={close}
          onSaved={(name) => done(`${name} saved`)}
          onOutdated={load}
          onRenew={() => (isWaiting(popup.person) ? renew(popup.person) : setPopup({ kind: "renew", person: popup.person }))}
        />
      )}
      {popup?.kind === "renew" && (
        <Confirm yes={isCaretaker(popup.person) ? "Make link" : "Send link"} onYes={() => renew(popup.person)} onClose={close}>
          <p>
            {isCaretaker(popup.person) ? "Make a new link for " : "Send "}
            <b>{labelOf(popup.person)}</b>
            {isCaretaker(popup.person) ? "?" : " a link for a new password?"}
          </p>
          <p className="mt-2 text-sm text-gray-600">
            {isCaretaker(popup.person)
              ? `The old link stops working, and ${popup.person.name}'s phone is signed out.`
              : popup.person.access.includes("full")
              ? "The old password works until they choose the new one."
              : `The old password stops working, and ${labelOf(popup.person)} is signed out everywhere.`}
          </p>
        </Confirm>
      )}
      {popup?.kind === "remove" && (
        <Confirm
          yes="Remove"
          danger
          onYes={async () => {
            const { person } = popup;
            const answer = await answerOf(isCaretaker(person) ? removeCaretaker(person.id) : removeStaff(person.email));
            if (!answer.ok) return "Not removed. Check the internet and try again.";
            done(`${labelOf(person)} removed`);
          }}
          onClose={close}
        >
          <p>
            Are you sure you want to remove <b>{labelOf(popup.person)}</b>?
          </p>
          <p className="mt-2 text-sm text-gray-600">
            {isCaretaker(popup.person) ? "The link stops working at once." : `${labelOf(popup.person)} is signed out everywhere at once.`}
          </p>
        </Confirm>
      )}
      {popup?.kind === "link" && <LinkDialog {...popup} onClose={close} />}
      {popup?.kind === "meal link" && <MealLinkDialog {...popup} onClose={close} />}
      <Snackbar open={message !== ""} autoHideDuration={4000} color="success" onClose={() => setMessage("")}>
        {message}
      </Snackbar>
    </div>
  );
}

function Who({ person }: { person: Anyone }) {
  return (
    <div className="break-words">
      <div className="font-semibold max-md:text-base">
        {labelOf(person)}
        {!isCaretaker(person) && person.you && <span className="font-normal text-gray-600"> (you)</span>}
      </div>
      {person.name && <div className="text-sm text-slate-500">{isCaretaker(person) ? "Caretaker" : person.email}</div>}
    </div>
  );
}

function Seen({ person, withLabel = false }: { person: Anyone; withLabel?: boolean }) {
  const { text, waiting } = lastSeen(person);
  if (waiting) return <span className="text-waiting">{text}</span>;
  return withLabel ? (
    <>
      <span className="text-slate-500">Last seen</span> {text.replace(/^(Now|Today|Yesterday)/, (word) => word.toLowerCase())}
    </>
  ) : (
    <>{text}</>
  );
}

function Tools({ person, asMain, open }: { person: Anyone; asMain: boolean; open: (popup: Popup) => void }) {
  const login = isCaretaker(person) ? null : person;
  const mayManage = !login || (!login.you && (asMain || !login.access.includes("full"))); // an owner is only changed by the main one
  return (
    <div className="flex gap-1">
      {(mayManage || login?.you) && (
        <IconButton aria-label={`Edit ${labelOf(person)}`} title="Edit" className="max-md:min-h-[44px] max-md:min-w-[44px]" onClick={() => open({ kind: "edit", person })}>
          <Edit />
        </IconButton>
      )}
      {mayManage && (
        <IconButton color="danger" aria-label={`Remove ${labelOf(person)}`} title="Remove" className="max-md:min-h-[44px] max-md:min-w-[44px]" onClick={() => open({ kind: "remove", person })}>
          <DeleteOutline />
        </IconButton>
      )}
    </div>
  );
}

const Loading = () => (
  <div role="status" aria-label="Loading" className="mt-7 max-md:mt-4 border">
    {[90, 130, 110, 120, 80].map((width) => (
      <div key={width} className="flex items-center gap-10 px-5 py-4 border-b last:border-b-0 animate-pulse">
        <div className="space-y-2 w-1/4">
          <div className="h-4 rounded-lg bg-gray-200" style={{ width }} />
          <div className="h-3 rounded-lg bg-gray-200" style={{ width: width + 40 }} />
        </div>
        <div className="h-6 w-40 rounded-xl bg-gray-200" />
      </div>
    ))}
  </div>
);
