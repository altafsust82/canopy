# Canopy Calendar

Online booking in one small folder. It runs on its own, or inside another product. It needs Node 24 or newer and nothing else.

## On its own

    node server.mjs

- http://localhost:4330/desk : set your name and password, then your hours. The first set-up only works on the computer it runs on.
- http://localhost:4330 : the page people book on.

Settings: `PORT`, `HOST`, `CALENDAR_URL` (the public address, with https) and `CALENDAR_DATA` (where the data file lives, `storage/` by default). One server is one person's calendar.

## Inside another product

```js
import { calendar } from './canopy-calendar/src/calendar.mjs';

const cal = calendar({
  db,                       // a node:sqlite database. All tables start with cal_
  find: (name, owner) => …  // { owner, slug, name, about, photo, colour, back } or null
});

// give it every request under /cal/ and /api/cal/
const out = await cal.handle({ method, path, query, body, owner, ip, base });

cal.page(person);   // the booking page, to serve at any address you like
cal.about(owner);   // { on, types, next, news } for menus and badges
cal.remove(owner);  // delete everything about somebody
```

`owner` is your own id for the signed-in person, or undefined. **Your product must check the sign-in and that requests come from your own site** (the `Origin` header) before calling `handle`; `server.mjs` shows how.

The owner's screens: load `/cal/web/calendar.css` and `/cal/web/desk.js`, then `CanopyDesk(element, { types, changed })`. Colours are the `--cc-` values in `calendar.css`.

Canopy uses it exactly this way, in `canopy-v2-app/server/server.mjs`. Without this folder Canopy still runs, only without booking.

## What is where

- `src/slots.mjs` : works out the free times. No storage, no clock of its own, easy to test.
- `src/time.mjs` : time zones and clock changes. `src/rules.mjs` : hours, visits and limits. `src/ics.mjs` : calendar files. `src/away.mjs` and `src/get.mjs` : reading other calendars. `src/room.mjs` : the video room.
- `src/calendar.mjs` : bookings and addresses. `web/` : what people see. `test/run.mjs` : `node test/run.mjs` and `node test/links.mjs`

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

- Emails: confirmations, reminders and "somebody booked" need an email sender.
- Group classes (more than one person per time), payments, several staff.
