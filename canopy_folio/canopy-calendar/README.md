# Canopy Calendar

Online booking in one small folder. It runs on its own, or inside another product. It needs Node 24 or newer and nothing else. It is written in TypeScript, which Node reads directly.

## On its own

    node server.mjs

- http://localhost:4330/desk : set your name and password, then your hours. The first set-up only works on the computer it runs on.
- http://localhost:4330 : the page people book on.

Settings: `PORT`, `HOST`, `CALENDAR_URL` (the public address, with https) and `CALENDAR_DATA` (where the data file lives, `storage/` by default). One server is one person's calendar.

## Inside another product

```js
import { calendar } from './canopy-calendar/src/calendar.ts';

const cal = calendar({
  db,                       // a node:sqlite database. All tables start with cal_
  find: (name, owner) => …  // { owner, slug, name, about, photo, colour, back } or null
});

// give it every request under /cal/ and /api/cal/
const out = await cal.handle({ method, path, query, body, owner, ip, base });

cal.page(person, query);  // the booking page, to serve at any address you like
cal.about(owner);   // { on, types, next, news } for menus and badges
cal.remove(owner);  // delete everything about somebody
cal.list(owner);    // every booking, for an export
cal.knows(owner, reply); // did this email or phone number book before?
```

`owner` is your own id for the signed-in person, or undefined. **Your product must check the sign-in and that requests come from your own site** (the `Origin` header) before calling `handle`; `server.ts` shows how.

Pass the address’s query on to `page`: `v` opens a hidden visit, `o` is a one-time link, `embed` is for showing the page inside another website. When a reply says `frame: true`, allow framing for that reply only.

The owner's screens: load `/cal/web/calendar.css` and `/cal/web/desk.js`, then `CanopyDesk(element, { types, link, changed })`. Colours are the `--cc-` values in `calendar.css`.

Canopy uses it exactly this way, in `canopy-v2-app/server/calendar.ts`. Without this folder Canopy still runs, only without booking.

## What it does

- **Visits**: length, price, description, own gap, video or place, hidden visits with their own link, extras, your own questions, who gives it.
- **Classes**: several people per time, with the places left shown.
- **Repeats**: every 1, 2 or 4 weeks, up to 12 times. The visitor checks the dates first.
- **Rules**: hours, days off, other hours on one date, notice, how far ahead, most per day or week, most per visitor, start step, a policy to accept, a thank-you text and link.
- **Team**: everyone has their own hours and days off. “Anyone” gives the booking to the free person with the least to do.
- **Full?** People join a waiting list, and see the first free time.
- **Passes** with a code, discount codes (percent or an amount, with limits), and links that work for one booking.
- **Rooms and equipment**: say what a visit uses and how many you have. Two visits never get the same room.
- **Meeting polls**: offer a few times to a group, see what suits, choose one.
- **Public holidays** of 12 countries, added as days off in one step. They are worked out here, not fetched.
- **Staff sign-in**: a private link for each person in the team. They see and change only their own day.
- **Signals**: other software hears about new, moved and cancelled bookings.
- **Desk**: week view, add, move, block time, came or missed, a reminder text to send from your own phone, clients with notes and history, numbers, a spreadsheet.

## Signals to other software

Under Settings the owner adds an https address. Canopy posts JSON there: `{ id, event, at, booking }`. Each request carries `x-canopy-time` and `x-canopy-signature`, which is `sha256=` and the HMAC-SHA256 of `time.body` with the secret shown on that screen. Check it before trusting a request. A failed one is tried again later. Private network addresses are refused. Nothing about a forgotten client is sent.

## Working on it

    npm install
    npm run check     types, tests and build together
    npm run build     after a change in browser/

The built files in `web/` are kept in the repository, so running it needs no install.

- `src/slots.ts` : works out the free times. No storage, no clock of its own, easy to test.
- `src/calendar.ts` : the one door in. `visitor.ts` and `owner.ts` answer the two sides, `crew.ts` the team, `polls.ts` the polls. `hooks.ts` : signals. `sheet.ts` : the spreadsheet. `core.ts` and `db.ts` : what is shared and stored.
- `src/time.ts` : time zones and clock changes. `rules.ts` : hours, visits and limits. `numbers.ts` : the numbers. `ics.ts` : calendar files. `away.ts` and `get.ts` : reading other calendars. `room.ts` : the video room.
- `browser/` : what people see. `test/` : the tests.

## Other calendars

The owner pastes the private address of a Google, Outlook or Apple calendar under Settings. Busy times there cannot be booked here. Only the times are kept, never what they are for. Calendars are read again regularly and just before a booking.

## Video room

Each video booking gets a private room, open from 15 minutes before. Picture and sound go straight between the two browsers. Cameras need https, except on the computer it runs on. People on different networks need a helper: set `CALENDAR_ICE` to `stun:host:port` or `turn:host:port|name|password`, separated by spaces (inside another product, pass `ice` to `calendar()`).

## Good to know

- Two people can never get the same time: the check and the booking happen in one step.
- A visitor changes or cancels from a private link. Only a fingerprint of that link is stored.
- The owner's address or meeting link shows only after somebody books.
- The private subscription address shows bookings in Google, Apple or Outlook. Those services must be able to reach it, so it needs the site to be online.

## Not there yet

- Automatic emails or texts: confirmations, reminders and "somebody booked" need a sender. Until then the desk writes the reminder and you send it from your own phone.
- Card payments, deposits and gift cards. Prices, passes and discounts are shown and counted, not charged.
- Other languages. Signals have been tested with a stand-in, not yet with Zapier or Make themselves.
