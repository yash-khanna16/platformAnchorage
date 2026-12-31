// What stands around every page: the top, the foot and the menu on the phone.
import { closeLayer } from "../router.ts";
import { roomsLink } from "../search.ts";
import { useSite } from "../site.ts";
import { texts } from "../texts.ts";
import { Call, Flag, Parts } from "./bits.tsx";
import { Icon } from "./icon.tsx";
import { Layer, open } from "./layer.tsx";

const { menu } = texts;

// Links to the rooms keep the chosen dates, and "Your booking" opens the one this tab has just made.
function useLinks() {
  const { draft, booking, place, start } = useSite();
  const { site } = start.house;
  const link = (href: string, text: string) => (
    <a href={href} aria-current={href.split(/[?#]/)[0] === place.path ? "page" : undefined}>
      {text}
    </a>
  );
  return {
    rooms: link(roomsLink(draft), menu.rooms),
    companies: link("/companies", menu.companies),
    cars: start.cars?.length ? <a href="/#cars">{menu.cars}</a> : null,
    booking: link(booking && place.path !== "/booking" ? `/booking#${booking.code}.${booking.key}` : "/booking", menu.booking),
    contact: link("/contact", menu.contact),
    houseRules: link("/house-rules", menu.houseRules),
    cancellation: link("/cancellation", menu.cancellation),
    terms: link("/terms", menu.terms),
    privacy: link("/privacy", menu.privacy),
    software: site.software && link("/software", menu.software),
    staff: <a href="/admin/login">{menu.staff}</a>,
  };
}

const Brand = () => {
  const { name, since } = useSite().start.house;
  return (
    <a class="brand" href="/">
      <Flag />
      <span class="word">
        {name}
        {since && <small>{menu.since(since)}</small>}
      </span>
    </a>
  );
};

export function Top({ over }: { over?: boolean }) {
  const links = useLinks();
  return (
    <header class={over ? "top over" : "top"}>
      <Brand />
      <nav class="links" aria-label={menu.pages}>
        {links.rooms}
        {links.cars}
        {links.companies}
        {links.software}
        {links.booking}
        <Call class="" />
      </nav>
      <button class="icon burger" type="button" aria-label={menu.open} onClick={() => open("menu")}>
        <Icon name="menu" size={26} />
      </button>
    </header>
  );
}

export function Menu() {
  const { rooms, cars, companies, software, booking, contact, houseRules } = useLinks();
  const { where } = useSite().start.house.site;
  return (
    <Layer label={menu.open} kind="menu">
      <div class="top over">
        <Brand />
        <button class="icon burger" type="button" aria-label={menu.close} data-first onClick={closeLayer}>
          <Icon name="close" size={26} />
        </button>
      </div>
      <nav aria-label={menu.pages}>
        <ul>
          {[rooms, cars, companies, software, booking, contact, houseRules].map((link) => link && <li key={link.props.href}>{link}</li>)}
        </ul>
      </nav>
      <div class="end">
        <Call class="" icon={20} />
        {where && (
          <a href={where.map}>
            <Icon name="pin" size={20} />
            {menu.directions}
          </a>
        )}
      </div>
    </Layer>
  );
}

// `short`: not on the phone, where the button to book already stands at the end of the page.
export function Foot({ short }: { short?: boolean }) {
  const { name, since, address } = useSite().start.house;
  const links = useLinks();
  const all = [links.rooms, links.booking, links.companies, links.contact, links.houseRules, links.cancellation, links.terms, links.privacy, links.software, links.staff];
  return (
    <footer class={short ? "foot only-wide" : "foot"}>
      <div class="wrap">
        <div>
          <span class="word">
            {name}
            {since && <small>{menu.since(since)}</small>}
          </span>
          <p>
            <Parts text={address} />
          </p>
        </div>
        <ul>{all.map((link) => link && <li key={link.props.href}>{link}</li>)}</ul>
      </div>
    </footer>
  );
}
