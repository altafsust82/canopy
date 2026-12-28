# Canopy

A page for your work in seconds: say what you do, add where people can find you, publish.

![The start screen](canopy_folio/canopy-v2-app/screens/phone-01-question.jpg)

## What it does

- Knows 240 jobs and shows a finished page for each.
- Your own page stays in view while you build it, with a switch between Edit and Public view. Publishing opens the live page.
- One box for social links, website, email, phone and city. Private details stay private.
- Publishing with accounts, an @name, and a page that is also readable as data for AI assistants.
- Brings a page over from Linktree, Carrd and similar sites.
- Own links in any order, one highlighted, with a choice of colours and lettering.
- Visitor counts without tracking.
- AI assistants can read a page and prepare a message or booking. A person always confirms.
- Everything can be downloaded in one ZIP.
- Parts to add to a page: prices, packages, questions, video, files, reviews, press, a countdown and places. Any part can be locked with a code.
- Messages with search, ready answers, private notes, a day to come back and a board from New to Won.
- A check of links and missing details before publishing.
- Messages from visitors, work photos, following, a QR code and a link preview picture.
- 34 page looks, two of them made of cards people swipe through, each with light, dark and automatic. Each job sees the looks that fit it first: copper pipes for a plumber, a comic page for an illustrator.
- Other calendars block busy times, and video bookings get a private room.
- Booking: visitors pick a free time, with classes, repeat visits, extras, a team and a waiting list. This is [Canopy Calendar](canopy_folio/canopy-calendar/), which also runs on its own.
- The calendar writes to people before their visit, takes card payments through Invoice Optic, sells gift cards and speaks five languages.

## Run it

Needs [Node](https://nodejs.org) 24 or newer and nothing else.

    node canopy_folio/canopy-v2-app/server/server.mjs

Then open http://localhost:4321. On Windows, double-click `canopy_folio/Start-Canopy.cmd`, or `Start-Canopy-Phone.cmd` to try it on a phone on the same Wi-Fi.

More in the [server guide](canopy_folio/canopy-v2-app/server/README.md). Accounts and messages are kept in `canopy_folio/canopy-v2-app/storage/`, which is never uploaded.

## State

Early version, for running on your own computer. The people on the example pages are made up.
