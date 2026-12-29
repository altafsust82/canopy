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
- `server/server.mjs` starts it. `server.ts`: the web server. `settings.ts`: settings and limits. `route.ts`: which address does what. `api.ts`: what the app can ask for. `web.ts`: files, answers and checks on requests. `kept.ts`: what the server keeps at hand.
- `auth.ts`: passwords and sessions. `oidc.ts`: Google and Microsoft. `store.ts`: the database. `backup.ts`: the daily copy. `clean.ts`: what may be saved. `render.ts`: published pages.
- `import.ts`: reads a page someone brings over, with `src/google.ts` for old Google sites. `agent.ts`: what AI assistants may do. `export.ts`: the download of everything. `label.ts`: the "no AI training" label in pictures. `sources.ts`: GitHub, ORCID and several pages at once. `feeds.ts`: newest posts. `talk.ts`: messages, guest book, waiting lists and reviews. `entry.ts`, `codes.ts`: passkeys and codes. `locker.ts`: the key that locks things. `names.ts`: names that are kept back. `shorts.ts`: short links. `parts.ts`: a link and a picture for each service and part. `sites.ts`: the names of websites people come from. `easy.ts`: the easier page. `health.ts`: the status page. `unsafe.ts`: the list of harmful websites. `calendar.ts`: finds Canopy Calendar. `pages.ts`: the pages at `/switch`, `/privacy` and `/new`.
- `src/app/`: the app. It starts in `main.ts`. `views/` holds the screens, `acts/` what buttons do, `events/` taps and typing, `forms/` the editing forms, `share/` the poster and picture. `road.ts` holds the places in the menu, what Back does and how one screen makes room for the next. `nav.ts` draws the menu: a bar on phones, a column on computers. Nothing sets a whole screen again: `src/page/patch.ts` compares the new HTML with what is there and changes only what differs. Mark an element with `data-hold` when something else fills it in.
- `src/page/`: draws a page. The app and the server both use it, so they always agree. `photo.ts` is the photo page, `styles.ts` the seven styles Trade, Wall, Cinema, Linen, Menu, Cubist and Clinic, and `choose.ts` decides which three looks a job sees first.
- `letters.ts`: first answers, news and the weekly summary, sent from the owner's own mailbox. `week.ts`: when a week begins where somebody lives. `news.ts`: who asked for news. `saved.ts`: copies of a page, and what a service costs. `folio.ts` and `where.ts`: Apple Music, Bandcamp, Dribbble and Behance. `club.ts`: ideas and votes, pages picked by us, badges for an event and a page as a CV.
- `seen.ts`: when a part shows, and to whom. `rates.ts`: what money is worth, once a day from the European Central Bank. `goods.ts`: products from a Shopify shop or a spreadsheet. `live.ts`: applause and “live now”. `groups.ts`: groups, people somebody recommends and dates. `programs.ts`: programmes about money, all off until you switch them on.
- `src/drawn/`: 32 more full styles, such as Leafy gate, Coffee counter and First edition, and the two swipe styles, `cards` (Full bleed) and `deck`. That makes 42 looks in all.
- `care.ts` and `roles.ts`: looking after pages of other people, and what each role may do. Every new address in `/api/` needs a line in `roles.ts`. `rooms.ts`: comments on a draft. `stock.ts`: shared pictures and what each page used in a month. `bits.ts` and `library.ts`: parts and looks somebody keeps for the next page.
- `parcels.ts`: where an order is, at `/order/…`, and files that open once they are paid. `cases.ts`: projects from somebody's own website; it follows robots.txt and reads at most twelve pages. `press.ts`: the press kit. `weekly.ts`: published numbers, looked up again once a week. `lettering.ts`: a font of their own. `model.ts`: 3D objects (GLB files).
- `directory.ts`, `finder.ts`, `meaning.ts` and `concierge.ts`: the list of people, how searching it works, and what assistants may ask it. `map.ts`, `print.ts`, `person.ts`, `schema.ts` and `terms.ts`: the map of a page, the printed page, who is behind it, the shape of the data, and prices as data. `invite.ts` and `gone.ts`: invitations, and addresses that no longer exist.
- `data/ideas.json`: the ideas people can vote for. Change it freely; keep the `id` of an idea, because votes hang on it. `node tools/club.mjs` picks pages for `/picks`, and shows or removes wishes.
- `src/public/`: the little that a published page needs in the browser, such as share, message and follow.
- `src/rules.ts`: what a page may show. `src/qr.ts`: QR codes. The app and the server share both.

- `ties.ts` and `tied.ts`: accounts people connect elsewhere (Instagram, TikTok, YouTube, Spotify, ORCID, Google Business). `mind.ts`: help from Claude. `wallet.ts`: cards for the wallet of a phone. Each stays hidden until its lines in `settings.env` are filled in; `settings.example.env` says where to get them.
- `lang.ts` and `src/words.ts`: the words of a published page in the visitor's language. The words are in `data/words.txt`, one line for each phrase, and need only a text editor. Hindi and Indonesian have not been read by a native speaker yet.
- `node tools/watch.mjs`: what is new in the standards Canopy follows, and whether bringing pages over still works. The list is `data/watch.txt`; add the pages and news lists you want to follow.

## Addresses

- `/name` (or `/@name`): a published page. `/name.json`: the same page as data. The @name and the link are the same word.
- `/directory` and `/directory.json?q=plumber+leeds`: people who chose to be listed.
- `/sitemap.xml`, `/robots.txt`, `/llms.txt`
- `/name/mcp`: the page's address for AI assistants (MCP). `/name/llms.txt` and `/name/canopy.json`: the same page as plain text and as a list of what an assistant can do.
- `/switch`: how to bring a page over. `/privacy`: what is kept. `/new`: what changed. `/names`: who gets a name. `/status`: is it working.
- `/ideas`: vote for what comes next. `/picks`: pages picked by us. `/e/code`: the badge of a guest. `/name/cv`: a page as a CV to print.
- `/name/book?try=1`: the owner practises a booking. Nothing is saved or sent.
- `/name/prices`, `/name/shop` and so on: a part the owner gave its own address. `/name?to=word`: also shows parts kept for people with that link. `/name?lens=work`: the right parts first. `/name/tables`: codes for tables, to print.
- `/programs`, `/looks`, `/partners`: only when a programme is on.
- `/name?for=word`: opens at one service or part, with its own picture from `/c/…jpg`.
- `/name/press`: the press kit. `/order/…`: where an order is.
- `/name/.well-known/ucp`: the prices of a page for shopping assistants (Universal Commerce Protocol). An assistant can put an order together, but only the buyer can send it. Real assistants find it once Canopy has an https address of its own.
- `/name/word`: a short link the owner made. `/name?easy=1`: the easier page.

## Safety

- Canopy answers only to its own addresses: this computer, the home network, and `CANOPY_URL`. Any other name gets "421".
- `CANOPY_URL` must start with `https://`, or Canopy does not start.
- Once a day the database is copied to `storage/backups` and checked. Copies are kept for a week and locked with `storage/canopy.key`. **Keep a copy of that key somewhere else than the backups: without it no copy opens.** `CANOPY_COPIES` names a second folder for the copies, for example on another disk. To go back: `node tools/restore.mjs storage/backups/canopy-2027-01-31.locked opened.db`, close Canopy, move `canopy.db`, `canopy.db-wal` and `canopy.db-shm` out of `storage`, then put the opened file there and name it `canopy.db`.
- People can add a passkey, or a code from an app on their phone after the password. Eight spare codes help when the phone is gone. Passkeys work on `localhost` and on a real https address, not on an address of numbers in the home network.
- `/status` and `/status.json` say whether Canopy works, from the minutes it marks itself.
- My account shows how many devices are signed in, and can sign out the others.
- Before strangers can sign up, Canopy still needs https, an email check, a copy kept elsewhere and a screen for reports.

## Messages, following and codes

- Visitors write through the form on a page. Messages arrive under My account, Messages. Only the page's owner can read them. There is a limit per visitor and per page against spam. The owner can switch messages off.
- Following needs an account. A removed follower is not told and cannot follow again.
- Each page has a QR code in four colours. A code holds the address it was made on, so make a new one after moving to a real domain.
- Publishing also saves a picture that WhatsApp, iMessage and others show with the link. They can only fetch it once the site is online.
- Once an owner fills in a mailbox under Calendar, Settings, Canopy can answer a first message by itself, tell the owner about it, send news to people who said yes, and send a summary every Monday. Without a mailbox nothing goes out.

## Parts of a page

Owners can add prices, packages, questions, videos, files, reviews, press, a countdown and places. `src/page/blocks.ts` draws them, `src/rules.ts` says what they may hold, and each has its own address, such as `/name#prices`.

- **Locked parts** never leave the server without the code, also not to assistants. Twelve wrong codes stop that visitor for a quarter of an hour.
- **Files** are PDF or sound, up to 10 MB each. A file that asks for a name and email first opens with an address that works for one hour.
- **Videos** load only after a tap, so nothing goes to YouTube, Vimeo or Loom before that.
- **Before publishing** the app asks the server whether each link still answers. A site that refuses robots counts as fine.

## Bringing a page over

People paste the address of their Linktree, Carrd, Bento, Buffer or own page. Canopy reads its public name, photo, line and links, and the person ticks what to keep. The server only opens public web addresses, checks every redirect, and stops at a size and time limit. Some sites refuse to be read; the person then adds links by hand.

**An old Google site.** Google closed its free business websites in March 2024. Canopy asks web.archive.org for the last saved copy of `name.business.site` and reads name, kind of business, town, hours, words and up to six photos. If no copy was kept, the owner can use the file from Google Takeout (Google Business Profile), which also holds services and prices.

**GitHub and ORCID.** `sources.ts` reads what both show to everybody, without a key: who it is, pinned projects with their stars, posts, studies, grants and published work. The list goes to the "Latest" part of the page and is read again at most once an hour. An ORCID number is checked for typing mistakes. It gets a tick only when the person signs in at ORCID. How often work is cited comes from OpenAlex.

**Several pages at once.** Up to four addresses of one person. The first page that says something wins, and every item keeps the page it came from. A page that cannot be read becomes a link when it is on a known network.

**LinkedIn.** The ZIP that LinkedIn gives its members is opened in the browser. Only the files about the person's own career are read (`src/linkedin.ts` holds the list).

**A CV.** PDF and Word files are read in the browser and never sent to the server. `build/cv.js` (550 KB) loads only when somebody chooses a CV. It contains [PDF.js](https://github.com/mozilla/pdf.js), Apache License 2.0. A scanned CV has no text to read, and Canopy says so. Headings are understood in English.

`CANOPY_IMPORT_TEST` lets the tests read one local address: never set it on a real server.

## Visitors

Counts of visits, taps and where people came from, per day. No cookies, no addresses and nothing about who visited are stored. Browsers that ask not to be counted are not counted, and nor are owners on their own page.

## Which message first

Messages that wait for an answer are marked Hot, Warm or Can wait, with the reason beside it. `src/leads.ts` holds the rules: how soon, a named amount, which service, booked before, and which website they came from. They are plain rules in English, without AI, and nothing is sent anywhere.

## AI assistants

An assistant can read a published page, see free times, and prepare a message or booking. It cannot send or book: the visitor opens the prepared link and confirms. Owners can switch this off, or ask AI companies not to train on their page, under AI assistants on the home screen.

## Reports

"Report this page" at the foot of each page saves to the `reports` table. There is no screen for reading them yet, and no alert.

## Booking

Booking comes from Canopy Calendar, a product of its own in `../canopy-calendar`. Owners turn it on under Calendar on their home screen; their booking page is `/name/book`. Its data is in the same `canopy.db`, in tables that start with `cal_`. Remove the folder and Canopy runs without booking.

Its messages, card payments and gift cards are set by each owner under Calendar, Settings. A shared mailbox or number for everybody goes in `settings.env` (`CANOPY_MAIL`, `CANOPY_MAIL_FROM`, `CANOPY_TEXT`). Saved passwords are locked with `storage/calendar.key`: keep a copy of it somewhere else than the backups.

## Forgotten password

Canopy itself does not send email yet, only its calendar does, so nobody can reset a password by themselves. You can do it on this computer:

    node tools/reset-password.mjs person@email.com

Add `--no-code` when they also lost their phone and their spare codes.

## Before opening it to the public

- A host, a domain and HTTPS. Set `CANOPY_URL`, `HOST=0.0.0.0` and, behind a proxy, `CANOPY_PROXY=1`.
- An email sender, to check addresses, reset passwords, announce new messages and remind people of unpublished drafts.
- Terms, a legal check of the privacy page, and someone who reads the reports.
- Regular backups of `storage/`.

## Programmes about money

Friends who bring friends, designers who sell a look, agencies, free Pro for students and charities, and prices by country are built and off. The fee on work that came through the directory only counts and never charges; it has to be named, `all` does not switch it on. Nobody sees them until `CANOPY_PROGRAMS` in `storage/settings.env` names them. `node tools/programs.mjs` shows who asks, says yes or no, and lists what you owe. It never moves money by itself: Pro is not on sale yet, and paying people out stays a decision you make by hand. Have your terms checked before you switch one on.

## Pictures

Each example picture is saved twice, as `.webp` and `.avif`. The server sends the smaller AVIF at the `.webp` address to browsers that can show it.

When an owner switches on "Not for AI training", `label.ts` writes the IPTC/PLUS "no AI training" label and the owner's name into each picture as it is sent, without changing the picture. Hidden noise in the style of Glaze is left out on purpose: [a 2025 study](https://www.usenix.org/conference/usenixsecurity25/presentation/foerster) showed it can be removed.

## Harmful links

Once a day Canopy fetches a public list of harmful websites (Phishing.Database, MIT licence) and compares links on this computer. No link, page or person is sent anywhere. Links on the list are hidden and cannot be published. A link behind a shortener cannot be judged.

## After changing the profiles

Run `node tools/build.mjs`. It writes `build/profiles.js` (sample people, networks and colours), `build/data.js` (kinds of work) and `build/fonts.css`. The sources of the first 255 designs are still in `profiles/`, but no page uses them.

Files are sent with a version in their address, so browsers keep them until they change. Restart Canopy after changing files on the server.

## Try it on a phone

Start it with `Start-Canopy-Phone.cmd`. A page opens with a QR code; scan it with the phone's camera. Phone and computer must be on the same Wi-Fi, or the computer on the phone's hotspot. Anyone on that network can open Canopy while it runs, so use this at home or on your own hotspot. Google sign-in works only on the computer, because Google does not accept network addresses.

## Changing Canopy

Running Canopy needs only Node. Changing it needs a few tools: open this folder (canopy-v2-app) and run `npm install` once.

    npm run dev      starts Canopy, and rebuilds and restarts it when a file changes
    npm run check    checks the types, runs the tests and builds
    npm run attack   the attack test below

Canopy is written in TypeScript. The server reads its files directly. Vite joins `src/app/` into `build/app.js` and `src/public/` into `build/public.js` for the browser, and `src/cv/` into `build/cv.js`. All are kept in the repository, so run `npm run build` before saving a change there; `npm run check` says when they are out of date.

## Attack test

    node canopy_folio/canopy-v2-app/test/attack.mjs

Sends tens of thousands of wrong, huge and hostile requests to a separate copy with empty storage. It should end with "problems 0".
