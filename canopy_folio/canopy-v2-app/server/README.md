# Canopy server

One program that runs the app, accounts and published pages. It needs Node 24 or newer (tested on 26) and nothing else.

    node server/server.mjs

Open http://localhost:4321. `Start-Canopy.cmd` in the folder above does the same.

## Turn on "Continue with Google"

1. Open https://console.cloud.google.com/auth/clients and create a client of type **Web application**. Google asks for an app name and your email first.
2. Add this redirect address: `http://localhost:4321/auth/google/callback`
3. Copy `server/settings.example.env` to `storage/settings.env` and fill in `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`.
4. Restart Canopy. The button appears by itself.

While the Google app is in "testing", only people you add as test users can sign in. Microsoft works the same way.

## What is where

- `storage/canopy.db`: people, pages, photos, messages and follows. Back this folder up and never share it.
- `server/server.mjs`: addresses and rules. `auth.mjs`: passwords and sessions. `oidc.mjs`: Google and Microsoft. `render.mjs`: draws published pages. `store.mjs`: the database.
- `page.js` draws the photo page and the older looks. `styles.js` draws Trade, Wall and Cinema, and decides which three looks a job sees first.
- `rules.js`: what a page may show. The app and the server share it.

## Addresses

- `/name` (or `/@name`): a published page. `/name.json`: the same page as data. The @name and the link are the same word.
- `/directory` and `/directory.json?q=plumber+leeds`: people who chose to be listed.
- `/sitemap.xml`, `/robots.txt`, `/llms.txt`

## Messages, following and codes

- Visitors write through the form on a page. Messages arrive under My account, Messages. Only the page's owner can read them. There is a limit per visitor and per page against spam. The owner can switch messages off.
- Following needs an account. A removed follower is not told and cannot follow again.
- Each page has a QR code in four colours. A code holds the address it was made on, so make a new one after moving to a real domain.
- Publishing also saves a picture that WhatsApp, iMessage and others show with the link. They can only fetch it once the site is online.
- No alerts go out for new messages or unpublished drafts yet: that needs an email sender.

## Booking

Booking comes from Canopy Calendar, a product of its own in `../canopy-calendar`. Owners turn it on under Calendar on their home screen; their booking page is `/name/book`. Its data is in the same `canopy.db`, in tables that start with `cal_`. Remove the folder and Canopy runs without booking.

## Forgotten password

There is no email sender yet, so nobody can reset a password by themselves. You can do it on this computer:

    node tools/reset-password.mjs person@email.com

## Before opening it to the public

- A host, a domain and HTTPS. Set `CANOPY_URL`, `HOST=0.0.0.0` and, behind a proxy, `CANOPY_PROXY=1`.
- An email sender, to check addresses, reset passwords, announce new messages and remind people of unpublished drafts.
- A privacy page, terms, and a way to report a bad page.
- Regular backups of `storage/`.

## Try it on a phone

Start it with `Start-Canopy-Phone.cmd`. A page opens with a QR code; scan it with the phone's camera. Phone and computer must be on the same Wi-Fi, or the computer on the phone's hotspot. Anyone on that network can open Canopy while it runs, so use this at home or on your own hotspot. Google sign-in works only on the computer, because Google does not accept network addresses.
