# Canopy server

One program that runs the app, accounts and published pages. It needs Node 24 or newer (tested on 26) and nothing else.

    node server/server.mjs

Open http://localhost:4321. `Start-Canopy.cmd` in the folder above does the same.

## Turn on "Continue with Google"

1. Open https://console.cloud.google.com/auth/clients and create a client of type **Web application**. Google asks for an app name and your email first.
2. Add this redirect address: `http://localhost:4321/auth/google/callback`
3. Copy `server/settings.example.env` to `storage/settings.env` and fill in `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`.
4. Restart Canopy. The button appears by itself.

With Google on, somebody who signs in with a company Google account also proves the website of that company, without a code. Ask for the code before anybody can sell.

While the Google app is in "testing", only people you add as test users can sign in. Microsoft works the same way.

## What is where

- `storage/canopy.db`: people, pages, photos, messages and follows. Back this folder up and never share it.
- `server/server.mjs`: addresses and rules. `auth.mjs`: passwords and sessions. `oidc.mjs`: Google and Microsoft. `render.mjs`: draws published pages. `store.mjs`: the database.
- `import.mjs`: reads a page someone brings over. `agent.mjs`: what AI assistants may do. `export.mjs`: the download of everything. `unsafe.mjs`: the list of harmful websites. `pages.mjs`: the pages at `/switch`, `/privacy` and `/new`.
- `page.js` draws the photo page and the older looks. `styles.js` draws Trade, Wall and Cinema, and decides which three looks a job sees first. `worlds.js` draws Linen, Menu, Cubist and Clinic, and holds light and dark, corners, spacing, badges, projects and timelines for all of them.
- `src/drawn/` draws ten more full styles, such as Leafy gate, String lights and Coffee counter. With the photo page, the seven styles above and 14 older looks, that makes 32. It also draws the two swipe styles, `cards` (Full bleed) and `deck`, so 34 in all.
- `rules.js`: what a page may show. The app and the server share it.

## Addresses

- `/name` (or `/@name`): a published page. `/name.json`: the same page as data. The @name and the link are the same word.
- `/directory` and `/directory.json?q=plumber+leeds`: people who chose to be listed.
- `/sitemap.xml`, `/robots.txt`, `/llms.txt`
- `/name/mcp`: the page's address for AI assistants (MCP). `/name/llms.txt` and `/name/canopy.json`: the same page as plain text and as a list of what an assistant can do.
- `/switch`: how to bring a page over. `/privacy`: what is kept. `/new`: what changed.

## Safety

- Canopy answers only to its own addresses: this computer, the home network, and `CANOPY_URL`. Any other name gets "421".
- `CANOPY_URL` must start with `https://`, or Canopy does not start.
- Once a day the database is copied to `storage/backups` and checked. Copies are kept for a week. To go back: close Canopy, move `canopy.db`, `canopy.db-wal` and `canopy.db-shm` out of `storage`, then put a copy there and name it `canopy.db`. The copies are on the same disk, so keep another one somewhere else.
- My account shows how many devices are signed in, and can sign out the others.
- Before strangers can sign up, Canopy still needs https, an email check, a copy kept elsewhere and a screen for reports.

## Messages, following and codes

- Visitors write through the form on a page. Messages arrive under My account, Messages. Only the page's owner can read them. There is a limit per visitor and per page against spam. The owner can switch messages off.
- Following needs an account. A removed follower is not told and cannot follow again.
- Each page has a QR code in four colours. A code holds the address it was made on, so make a new one after moving to a real domain.
- Publishing also saves a picture that WhatsApp, iMessage and others show with the link. They can only fetch it once the site is online.
- No alerts go out for new messages or unpublished drafts yet: that needs an email sender.

## Bringing a page over

People paste the address of their Linktree, Carrd, Bento, Buffer or own page. Canopy reads its public name, photo, line and links, and the person ticks what to keep. The server only opens public web addresses, checks every redirect, and stops at a size and time limit. Some sites refuse to be read; the person then adds links by hand. `CANOPY_IMPORT_TEST` lets the tests read one local address: never set it on a real server.

## Visitors

Counts of visits, taps and where people came from, per day. No cookies, no addresses and nothing about who visited are stored. Browsers that ask not to be counted are not counted, and nor are owners on their own page.

## AI assistants

An assistant can read a published page, see free times, and prepare a message or booking. It cannot send or book: the visitor opens the prepared link and confirms. Owners can switch this off, or ask AI companies not to train on their page, under AI assistants on the home screen.

## Reports

"Report this page" at the foot of each page saves to the `reports` table. There is no screen for reading them yet, and no alert.

## Booking

Booking comes from Canopy Calendar, a product of its own in `../canopy-calendar`. Owners turn it on under Calendar on their home screen; their booking page is `/name/book`. Its data is in the same `canopy.db`, in tables that start with `cal_`. Remove the folder and Canopy runs without booking.

## Forgotten password

There is no email sender yet, so nobody can reset a password by themselves. You can do it on this computer:

    node tools/reset-password.mjs person@email.com

## Before opening it to the public

- A host, a domain and HTTPS. Set `CANOPY_URL`, `HOST=0.0.0.0` and, behind a proxy, `CANOPY_PROXY=1`.
- An email sender, to check addresses, reset passwords, announce new messages and remind people of unpublished drafts.
- Terms, a legal check of the privacy page, and someone who reads the reports.
- Regular backups of `storage/`.

## Pictures

Each example picture is saved twice, as `.webp` and `.avif`. The server sends the smaller AVIF at the `.webp` address to browsers that can show it.

When an owner switches on "Not for AI training", `label.mjs` writes the IPTC/PLUS "no AI training" label and the owner's name into each picture as it is sent, without changing the picture. Hidden noise in the style of Glaze is left out on purpose: [a 2025 study](https://www.usenix.org/conference/usenixsecurity25/presentation/foerster) showed it can be removed.

## Harmful links

Once a day Canopy fetches a public list of harmful websites (Phishing.Database, MIT licence) and compares links on this computer. No link, page or person is sent anywhere. Links on the list are hidden and cannot be published. A link behind a shortener cannot be judged.

## After changing the profiles or older designs

Run `node tools/build.mjs`. `KEEP` in that file lists the older looks that are used. It writes `build/profiles.js` (loaded at the start) and `build/designs.js` (loaded only when an older design is shown).

Files are sent with a version in their address, so browsers keep them until they change. Restart Canopy after changing files on the server.

## Try it on a phone

Start it with `Start-Canopy-Phone.cmd`. A page opens with a QR code; scan it with the phone's camera. Phone and computer must be on the same Wi-Fi, or the computer on the phone's hotspot. Anyone on that network can open Canopy while it runs, so use this at home or on your own hotspot. Google sign-in works only on the computer, because Google does not accept network addresses.

## Changing Canopy

Running Canopy needs only Node. Changing it needs a few tools: open this folder (canopy-v2-app) and run `npm install` once.

    npm run dev      starts Canopy, and rebuilds and restarts it when a file changes
    npm run check    checks the types, runs the tests and builds
    npm run attack   the attack test below

Canopy is moving to TypeScript one file at a time. New code goes in `src/`. The server reads those files directly; Vite joins them into `build/shared.js` for the browser, and that file is kept in the repository. Done so far: `rules.ts` (what visitors may see) and `qr.ts`.

## Attack test

    node canopy_folio/canopy-v2-app/test/attack.mjs

Sends tens of thousands of wrong, huge and hostile requests to a separate copy with empty storage. It should end with "problems 0".
