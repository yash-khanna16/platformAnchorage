// Small parts that many pages use.
import type { ComponentChildren } from "preact";
import flag from "../../house/flag.svg";
import { phoneLink, phoneText } from "../say.ts";
import { useSite } from "../site.ts";
import { texts } from "../texts.ts";
import { Icon } from "./icon.tsx";

export const Flag = () => <span class="flag" dangerouslySetInnerHTML={{ __html: flag }} />;

// Breaks a line only after a comma, so that "Church Road" stays together.
export const Parts = ({ text }: { text: string }) => (
  <>
    {text.split(", ").map((part, nr, all) => (
      <>
        <span class="part">
          {part}
          {nr < all.length - 1 && ","}
        </span>{" "}
      </>
    ))}
  </>
);

// The phone number of the house, or words in its place.
export function Call({ class: kind = "link", icon = 18, children }: { class?: string; icon?: number; children?: ComponentChildren }) {
  const { phone } = useSite().start.house;
  return (
    <a class={kind || undefined} href={phoneLink(phone)}>
      <Icon name="phone" size={icon} />
      {children ?? phoneText(phone)}
    </a>
  );
}

type NoteProps = { title: string; children?: ComponentChildren; calm?: boolean; icon?: string; acts?: ComponentChildren };

// Something the guest has to know before going on.
export const Note = ({ title, children, calm, icon = "warning", acts }: NoteProps) => (
  <div class={calm ? "note calm" : "note"} role="alert">
    <Icon name={icon} size={22} />
    <p>
      <b>{title}</b>
      {children && <br />}
      {children}
    </p>
    {acts && <div class="acts">{acts}</div>}
  </div>
);

// A button that sends something. Before the page is ready it does nothing: the browser alone would put
// what is typed into the address.
type SendProps = { busy: boolean; busyText: string; form?: string; children: ComponentChildren };
export const Send = ({ busy, busyText, form, children }: SendProps) => (
  <button class={busy ? "btn busy" : "btn"} type={useSite().ready ? "submit" : "button"} form={form} aria-disabled={busy}>
    {busy && <span class="spin" aria-hidden="true" />}
    {busy ? busyText : children}
  </button>
);

// Instead of a page that has nothing to show.
type EmptyProps = { title: string; text?: string; heading?: "h1" | "h2"; children?: ComponentChildren };
export const Empty = ({ title, text, heading: Heading = "h1", children }: EmptyProps) => (
  <div class="empty">
    <Heading tabIndex={-1}>{title}</Heading>
    {text && <p class="soft">{text}</p>}
    {children && <div class="chips">{children}</div>}
  </div>
);

export const Broken = ({ again, ...rest }: EmptyProps & { again: () => void }) => (
  <Empty {...rest}>
    <button class="btn" type="button" onClick={again}>
      {texts.trouble.again}
    </button>
    <Call class="btn line">{texts.trouble.call}</Call>
  </Empty>
);

// Grey shapes while something loads.
export const Waiting = ({ label, children }: { label: string; children: ComponentChildren }) => (
  <div role="status" aria-label={label}>
    {children}
  </div>
);
