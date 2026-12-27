# Canopy

A page for your work in seconds: say what you do, add where people can find you, publish.

![The start screen](canopy_folio/canopy-v2-app/screens/phone-01-question.jpg)

## What it does

- Knows 240 jobs and shows a finished page for each.
- One box for social links, website, email, phone and city. Private details stay private.
- Publishing with accounts, an @name, and a page that is also readable as data for AI assistants.
- Messages from visitors, work photos, following, a QR code and a link preview picture.

- Booking: visitors pick a free time. This is [Canopy Calendar](canopy_folio/canopy-calendar/), which also runs on its own.

## Run it

Needs [Node](https://nodejs.org) 24 or newer and nothing else.

    node canopy_folio/canopy-v2-app/server/server.mjs

Then open http://localhost:4321. On Windows, double-click `canopy_folio/Start-Canopy.cmd`, or `Start-Canopy-Phone.cmd` to try it on a phone on the same Wi-Fi.

More in the [server guide](canopy_folio/canopy-v2-app/server/README.md). Accounts and messages are kept in `canopy_folio/canopy-v2-app/storage/`, which is never uploaded.

## State

Early version, for running on your own computer. The people on the example pages are made up.
