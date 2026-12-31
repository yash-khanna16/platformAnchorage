# Guest website with online booking, and the page about the software

A small app of its own: Preact, drawn on the server, one Node process, no database. Everything it knows comes from the booking server (`/api/site`), so another guesthouse can run it with its own facts and photos.

- `src/pages` the pages, `src/parts` what they share, `src/styles` the look
- `src/texts.ts` every word on it
- `src/server.tsx` draws the pages and passes the visitors' questions on to the booking server
- `house` photos and marks of this guesthouse, `software` the pictures of the software page

The facts about the house (name, address, rooms, rules, limits) are in the booking server's database, setting `house`. Rooms on sale, prices, other prices and closed days are set by staff on the page "Website" of the staff app, setting `website`.

## Run it

    npm ci
    node build.mjs
    PORT=3002 API_URL=http://localhost:8000 node dist/server.js

After a photo was added or changed: `npm run photos`. Types: `npm run types`. The whole website in one file with made-up bookings: `npm run preview`.

## Release

    bash scripts/deploy.sh              # starts it beside everything else, nobody sees it yet
    bash scripts/front-door.sh open     # visitors come to it, /admin stays the staff app
    bash scripts/front-door.sh close    # and back
    bash scripts/deploy.sh undo         # one version back

## Something new

| What | Where |
| --- | --- |
| Another word or line | `src/texts.ts` |
| Another part of the software page | a line in `BEFORE` or `AFTER` in `src/pages/software.tsx`, its words in `src/texts.ts`, its picture in `software` |
| Another room type, rule, house fact, or number of rooms per booking | the setting `house`, no code |
| Another page | a file in `src/pages`, a line in `src/app.tsx` and in `src/head.ts` |
| Another question to the booking server | a line in `src/api.ts` and in `QUESTIONS` in `src/server.tsx`, which passes on nothing else |
| Paying online | the button and the words on the guest's booking page (`src/pages/booking.tsx`), and the gateway's address in the security header in `src/server.tsx`. Money itself belongs to the booking server |
