import { Call, Flag, Parts } from "../parts/bits.tsx";
import { Icon } from "../parts/icon.tsx";
import { Logos } from "../parts/logos.tsx";
import { Photo } from "../parts/photo.tsx";
import { SearchBox } from "../parts/searchbox.tsx";
import { roomsLink } from "../search.ts";
import { rupees } from "../say.ts";
import { useSite } from "../site.ts";
import { texts } from "../texts.ts";
import { factsOf } from "./rooms.tsx";

const { home } = texts;

export function Home() {
  const { start, draft } = useSite();
  const { cars = [] } = start;
  const { site, address } = start.house;
  const { cover, has, meals, where } = site;
  return (
    <main>
      <section class="hero">
        <Photo name={cover.photo} alt={cover.alt} sizes="(min-width: 760px) max(54vw, 800px), max(100vw, 470px)" first />
        <div>
          <h1 tabIndex={-1}>{site.headline}</h1>
          <p>
            <Parts text={site.line} />
          </p>
        </div>
      </section>
      <div class="under">
        {start.open ? (
          <SearchBox button={texts.search.go} />
        ) : (
          <div class="search">
            <div class="closed">
              <h2>{texts.rooms.off}</h2>
              <p class="soft">{texts.rooms.offText}</p>
              <Call class="btn" />
            </div>
          </div>
        )}
      </div>

      <Logos />

      <section class="wrap block">
        {start.types.length > 0 && (
          <>
            <div class="headline">
              <h2>{home.rooms}</h2>
              <span class="soft small">{home.taxes}</span>
            </div>
            <div class="cards">
              {start.types.map((type) => {
                const { room, breakfast } = type.night;
                return (
                  <a class="card" key={type.id} href={`${roomsLink(draft)}#${type.id}`}>
                    <span class="pic">
                      <Photo name={type.photos[0]} alt={texts.rooms.room(type.name)} sizes="(min-width: 1168px) 344px, (min-width: 760px) 30vw, 100vw" />
                    </span>
                    <span class="row">
                      <h3>{type.name}</h3>
                      <span class="price num">
                        <span class="soft">{home.from}</span> {rupees(Math.min(...room, ...breakfast))} <span class="soft">{home.night}</span>
                      </span>
                    </span>
                    <span class="soft what">
                      <Parts text={factsOf(type)} />
                    </span>
                  </a>
                );
              })}
            </div>
          </>
        )}
        <ul class="has">
          {has.map(([icon, text]) => (
            <li key={text}>
              <Icon name={icon} />
              {text}
            </li>
          ))}
        </ul>
      </section>

      {meals && (
        <section class="wrap block">
          <div class="pair">
            <Photo name={meals.photo} alt={meals.alt} sizes="(min-width: 760px) 592px, 100vw" />
            <div>
              <h2>{meals.title}</h2>
              <Times rows={meals.times} />
            </div>
          </div>
        </section>
      )}

      {where && (
        <section class="wrap block">
          <div class="pair flip">
            <Photo name={where.photo} alt={where.alt} sizes="(min-width: 760px) 592px, 100vw" />
            <div>
              <h2>{home.where}</h2>
              <p class="address">
                <Parts text={address} />
              </p>
              <Times rows={where.near} />
              <a class="link" href={where.map}>
                <Icon name="pin" size={20} />
                {texts.menu.directions}
              </a>
            </div>
          </div>
        </section>
      )}

      {cars.length > 0 && (
        <section class="wrap block" id="cars">
          <div class="headline">
            <h2>{home.cars}</h2>
            <span class="soft small">{home.taxes}</span>
          </div>
          <ul class="rides">
            {cars.map(({ icon, name, note, price }) => (
              <li key={name}>
                <Icon name={icon} />
                <span>
                  {name}
                  {note && <small>{note}</small>}
                </span>
                <b class="num">{rupees(price)}</b>
              </li>
            ))}
          </ul>
          <p class="book-car">
            {home.carsCall} <Call />
          </p>
        </section>
      )}

      <Sign />

      <section class="band">
        <div class="wrap">
          <div>
            <h2>{home.crew}</h2>
            <p>{home.crewText}</p>
          </div>
          <a class="btn" href="/companies">
            {home.crewButton}
          </a>
        </div>
      </section>

      {site.software && (
        <section class="owners">
          <div class="wrap">
            <div>
              <h2>{home.owners}</h2>
              <p>{home.ownersText}</p>
              <a class="btn" href="/software">
                {home.ownersButton}
              </a>
            </div>
            <div class="screens">
              <Photo name="sw-rooms" alt={texts.software.pictures.rooms} sizes="(min-width: 760px) 720px, 520px" />
              <Photo name="sw-phone-rooms" alt={texts.software.pictures.roomsPhone} sizes="190px" class="small-one" />
            </div>
          </div>
        </section>
      )}
    </main>
  );
}

// Whose house it is, and what stands behind it.
function Sign() {
  const { name, fullName = name, since, site } = useSite().start.house;
  const facts = [...(since ? [[home.since, String(since)]] : []), ...(site.numbers ?? [])];
  if (facts.length === 0) return null;
  return (
    <section class="sign">
      <Flag />
      <h2>{fullName}</h2>
      <dl>
        {facts.map(([what, number]) => (
          <div key={what}>
            <dt>{what}</dt>
            <dd>{number}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

const Times = ({ rows }: { rows: [string, string][] }) => (
  <dl class="times">
    {rows.map(([what, when]) => (
      <div key={what}>
        <dt>{what}</dt>
        <dd>{when}</dd>
      </div>
    ))}
  </dl>
);
