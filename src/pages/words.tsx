// The short pages with rules, the contact page, and the page for addresses that lead nowhere.
import type { ComponentChildren } from "preact";
import { useEffect, useState } from "preact/hooks";
import { Call, Empty, Parts } from "../parts/bits.tsx";
import { Icon } from "../parts/icon.tsx";
import { phoneLink, phoneText } from "../say.ts";
import { useSite } from "../site.ts";
import { texts } from "../texts.ts";
import { count, isCounted } from "../track.ts";

function Page({ title, children }: { title: string; children: ComponentChildren }) {
  const { before } = useSite().place;
  // Whoever is booking and only wanted to read the rules gets back to their details.
  const booking = before?.startsWith("/book?");
  return (
    <main class={booking ? "wrap page tight" : "wrap page"}>
      {booking && (
        <a class="link back" href={before as string} data-back>
          <Icon name="left" size={22} />
          {texts.book.title}
        </a>
      )}
      <div class="read">
        <h1 tabIndex={-1}>{title}</h1>
        {children}
      </div>
    </main>
  );
}

const List = ({ items }: { items: ComponentChildren[] }) => (
  <ul class="rules">
    {items.map((item, nr) => (
      <li key={nr}>{item}</li>
    ))}
  </ul>
);

export function HouseRules() {
  const { site, checkIn, checkOut } = useSite().start.house;
  return (
    <Page title={texts.houseRules.title}>
      <List items={site.rules.map((rule) => rule.replace("{checkIn}", checkIn).replace("{checkOut}", checkOut))} />
    </Page>
  );
}

export const Cancellation = () => (
  <Page title={texts.cancellation.title}>
    <List items={texts.cancellation.parts} />
  </Page>
);

export function Privacy() {
  const { code, offers, google } = useSite().start;
  const { privacy } = texts;
  return (
    <Page title={privacy.title}>
      <List
        items={[
          ...(offers ? privacy.useAndOffers : privacy.use),
          privacy.law,
          google ? <Counting key="count" /> : privacy.noCookies,
          privacy.found,
          privacy.typed,
          ...(code ? [privacy.code] : []),
          privacy.yours,
        ]}
      />
    </Page>
  );
}

// The words about the counting of visits, and the button that ends it for this browser.
function Counting() {
  const { privacy } = texts;
  const [on, setOn] = useState(true);
  useEffect(() => setOn(isCounted()), []);
  const change = () => {
    count(!on);
    setOn(!on);
  };
  return (
    <>
      {privacy.counted}
      <span class="switch" role="status">
        {!on && privacy.notCounted}
      </span>
      <button class="btn line" type="button" onClick={change}>
        {on ? privacy.dontCount : privacy.countAgain}
      </button>
    </>
  );
}

export function Terms() {
  const { house, limits } = useSite().start;
  const { terms } = texts;
  return (
    <Page title={terms.title}>
      <List items={[...(house.company ? [terms.owner(house.company.name, house.address)] : []), ...terms.parts.map((part) => part.replace("{openBookings}", String(limits.openBookings)))]} />
      <p>
        {terms.house[0]}
        <a href="/house-rules">{terms.houseRules}</a>
        {terms.house[1]}
        <a href="/cancellation">{terms.cancellation}</a>
        {terms.house[2]}
      </p>
    </Page>
  );
}

export function Contact() {
  const { name, fullName = name, address, phone, email, company, site } = useSite().start.house;
  const { contact } = texts;
  return (
    <Page title={contact.title}>
      <dl class="facts-list">
        <div>
          <dt>{contact.address}</dt>
          <dd>
            {fullName}
            <br />
            <Parts text={address} />
          </dd>
        </div>
        <div>
          <dt>{contact.phone}</dt>
          <dd class="num">
            <a href={phoneLink(phone)}>{phoneText(phone)}</a>
          </dd>
        </div>
        {email && (
          <div>
            <dt>{contact.email}</dt>
            <dd>
              <a href={`mailto:${email}`}>{email}</a>
            </dd>
          </div>
        )}
        {company && (
          <div>
            <dt>{contact.company}</dt>
            <dd>
              {company.name}
              {company.gstin && (
                <>
                  <br />
                  {contact.gst(company.gstin)}
                </>
              )}
            </dd>
          </div>
        )}
      </dl>
      <div class="chips">
        <Call class="btn">{texts.trouble.call}</Call>
        {site.where && (
          <a class="btn line" href={site.where.map}>
            <Icon name="pin" size={18} />
            {texts.menu.directions}
          </a>
        )}
      </div>
    </Page>
  );
}

export const Missing = () => (
  <main class="wrap page">
    <Empty title={texts.missing.title} text={texts.missing.text}>
      <a class="btn" href="/">
        {texts.missing.home}
      </a>
      <a class="btn line" href="/booking">
        {texts.menu.booking}
      </a>
    </Empty>
  </main>
);
