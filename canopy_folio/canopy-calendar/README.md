# Canopy Calendar

Online booking in one small folder. It runs on its own, or inside another product. It needs Node 24 or newer and nothing else. It is written in TypeScript, which Node reads directly.

## On its own

    node server.mjs

- http://localhost:4330/desk : set your name and password, then your hours. The first set-up only works on the computer it runs on.
- http://localhost:4330 : the page people book on.

Settings: `PORT`, `HOST`, `CALENDAR_URL` (the public address, with https) and `CALENDAR_DATA` (where the data file lives, `storage/` by default). For messages see below. One server is one person's calendar.

## Inside another product

```js
import { appFrom, calendar, keyIn } from './canopy-calendar/src/calendar.ts';

const cal = calendar({
  db,                       // a node:sqlite database. All tables start with cal_
  find: (name, owner) => …  // { owner, slug, name, about, photo, colour, back, book } or null
  key: keyIn('storage/calendar.key'), // locks saved passwords; made the first time
  site: 'https://your-domain.com',    // for the links in messages
  app: appFrom(mail, from, text),     // optional: a shared mailbox and number
});

// give it every request under /cal/ and /api/cal/
const out = await cal.handle({ method, path, query, body, owner, ip, base });

cal.page(person, query, me);  // the booking page, to serve at any address you like. `me`: the id of the signed-in person, if any
cal.about(owner);   // { on, types, next, news } for menus and badges
cal.remove(owner);  // delete everything about somebody
cal.list(owner);    // every booking, for an export
cal.knows(owner, reply); // did this email or phone number book before?
```

`owner` is your own id for the signed-in person, or undefined. **Your product must check the sign-in and that requests come from your own site** (the `Origin` header) before calling `handle`; `server.ts` shows how.

Pass the address’s query on to `page`: `v` opens a hidden visit, `o` is a one-time link, `embed` is for showing the page inside another website, and `try` lets the owner (`me`) practise a booking. When a reply says `frame: true`, allow framing for that reply only.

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
- **Messages**: people hear from you when they book, when something changes and before the visit, by email or text. From your own mailbox or Twilio number, or a shared one.
- **Card payments** through the owner’s Invoice Optic account. A time is kept for 30 minutes while somebody pays.
- **Deposits and money back**: ask for a part first, and send money back from a booking. A practice payment shows that it works before the first client pays.
- **Proposals**: a price people sign on their phone, with a deposit if you like.
- **Tables**: the smallest table that fits a party, inside or outside, with a waiting list.
- **Kept while you type**: a time is held for 8 minutes while somebody fills in the form.
- **One reminder** by email for people who stopped halfway, only if they ticked it.
- **Gift cards**: a code with money on it that works until it is empty. Sold on the page, or made by you.
- **Seven languages** for visitors: English, French, Spanish, German, Portuguese, Hindi and Indonesian. No native speaker has read them yet. The phone decides, and people can switch.
- **Where bookings come from**: the post, advert or website that led to each booking, from `?utm_source=…&utm_campaign=…` in the address. Nothing is kept for visitors who ask not to be tracked.
- **Practice**: the owner books as a client would, also while booking is off, and sees the messages that would go out. Nothing is saved or sent.
- **Signals**: other software hears about new, moved and cancelled bookings.
- **Desk**: week view, add, move, block time, came or missed, a reminder text to send from your own phone, clients with notes and history, numbers, a spreadsheet.

## Messages, payments and passwords

Each owner fills in their own mailbox (an app password from Gmail, iCloud or Yahoo, or any mail server), Twilio number and Invoice Optic key under Settings. These are stored locked with `calendar.key`. Keep that file with your backups, but in another place: without it the passwords have to be typed again.

To offer a shared sender to everybody, set:

- `CALENDAR_MAIL`: `smtps://name:password@host:465`, with signs like @ in the password written as %40, and `CALENDAR_MAIL_FROM`: the address people see.
- `CALENDAR_TEXT`: `accountSID|authToken|number` from Twilio.
- `CALENDAR_INVOICES`: the address of Invoice Optic, only if yours is not the usual one.

Mail and texts were tested with stand-in servers. Payment links need an Invoice Optic that has `POST /api/v1/invoices/{id}/share`. Deposits, money back, the practice payment and proposals need the newer addresses of its API; without them the desk says what is missing.

Words live in `src/words.ts` (messages) and `web/fr.json`, `es.json`, `de.json`, `pt.json` (pages). A test checks that no line is missing.

## Signals to other software

Under Settings the owner adds an https address. Canopy posts JSON there: `{ id, event, at, booking }`. Each request carries `x-canopy-time` and `x-canopy-signature`, which is `sha256=` and the HMAC-SHA256 of `time.body` with the secret shown on that screen. Check it before trusting a request. A failed one is tried again later. Private network addresses are refused. Nothing about a forgotten client is sent.

## Working on it

    npm install
    npm run check     types, tests and build together
    npm run build     after a change in browser/

The built files in `web/` are kept in the repository, so running it needs no install.

- `src/slots.ts` : works out the free times. No storage, no clock of its own, easy to test.
- `src/calendar.ts` : the one door in. `visitor.ts` and `owner.ts` answer the two sides, `crew.ts` the team, `polls.ts` the polls. `hooks.ts` : signals. `sheet.ts` : the spreadsheet. `reach.ts`, `mail.ts` and `words.ts` : messages. `pay.ts` and `gifts.ts` : payments and gift cards. `vault.ts` : locks passwords. `core.ts` and `db.ts` : what is shared and stored.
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

- Signals can also go to Slack, Discord or Microsoft Teams. Paste the address those programs give you, and each new booking becomes a short message there.

## Not there yet

- Part payments (deposits). A visit is paid in full or at the visit. Passes are not sold on the page.
- Other languages for the owner’s own screens. The translations have not been read by native speakers.
- Signals have been tested with a stand-in, not yet with Zapier or Make themselves.
