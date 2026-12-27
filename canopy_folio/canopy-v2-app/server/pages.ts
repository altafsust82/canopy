/* Small pages about Canopy itself. Keep every sentence true: they describe what the program does. */
type Small = { title: string; html: string | ((now: number) => string) };
const page = (title: string, html: string): Small => ({ title, html: '<div class="doc">' + html + '</div>' });
const from = [
  ['Linktree', 'Open your Linktree page, copy its address and paste it into Canopy.'],
  ['Carrd', 'Copy the address of your Carrd page. Canopy keeps your links and your words, not the design.'],
  [
    'Buffer Start Page',
    'Copy your start.page address while it is still online. <a href="/buffer">See the three steps</a>.',
  ],
  [
    'Bento or Read.cv',
    'These have closed. Find your old page on web.archive.org and paste that long address. If you saved your page or an export file, open the file instead.',
  ],
  [
    'Tap Bio',
    'Tap Bio has closed, and the copies of its pages on web.archive.org are empty. If your links are in a note, a message or a saved page, copy them and choose “Paste your links”. Canopy sorts them for you. Pick “Swipe cards” to keep pages people swipe through.',
  ],
  ['Your own website', 'Paste its address. Canopy finds your name, picture, accounts and links.'],
];
/* people leaving Buffer. It closes its Start Page product on 2 February 2027; the words change by themselves after that day. */
const PETAL = 'M60 214C22 154 2 112 2 60a58 58 0 0 1 116 0c0 52-20 94-58 154z';
const buffer = (now: number): string => {
  const over = now >= Date.UTC(2027, 1, 2);
  const step = (n: number, t: string, x: string) =>
    `<li><i aria-hidden="true"><svg viewBox="0 0 120 216"><path d="${PETAL}"/></svg><b>${n}</b></i><div><h2>${t}</h2><p>${x}</p></div></li>`;
  return `<div class="buf"><h1>Leaving Buffer? Bring your page to Canopy</h1><p class="lead">${over ? 'Buffer has closed its Start Page product.' : 'Buffer is closing its Start Page product.'} Canopy is staying open.</p><form action="/"><label for="br">${over ? 'Your old page on web.archive.org' : 'Your start.page link'}</label><div><input id="br" name="bring" maxlength="500" inputmode="url" autocapitalize="off" autocomplete="off" spellcheck="false" placeholder="${over ? 'web.archive.org/web/…' : 'yourname.start.page'}" required><button>Bring it over</button></div></form><ol>${step(1, 'Canopy reads your page', 'Your name, photo, words and links. You tick what to keep.')}${step(2, 'You publish', 'Pick a look, then get your own Canopy link.')}${over ? step(3, 'Change the link in your profiles', 'Put your new Canopy link where the old one was: Instagram, TikTok, your email signature.') : step(3, 'Point the old link here', 'In Buffer, open your Start Page and look for its moving tool. If it lets you set a new address, paste your Canopy link. Then change the link in your profiles too.')}</ol><p class="q">${over ? 'Your old page is no longer online. If you saved it as a file, <a href="/?bring">open the file instead</a>.' : 'Do this before 2 February 2027, when Buffer removes pages that have not moved.'} Canopy is not connected to Buffer.</p></div>`;
};
export const PAGES: Record<string, Small> = {
  '/buffer': { title: 'Leaving Buffer? Bring your page to Canopy', html: buffer },
  '/switch': page(
    'Bring your page over',
    `<h1>Bring your page over</h1><p>Moving takes one link. You see everything Canopy found and tick what to keep. Nothing goes online until you publish.</p>${from.map(([t, x]) => `<h2>${t}</h2><p>${x}</p>`).join('')}<p><a class="b" href="/?bring">Start now</a></p><p class="q">Only bring over a page that is yours. The names above belong to their owners, and Canopy is not connected to them.</p>`,
  ),
  '/privacy': page(
    'Your privacy',
    `<h1>Your privacy, in plain words</h1><h2>If you have a page</h2><p>Canopy keeps your email, your page, your photos, your messages and your bookings, so it can show them. Your password is stored scrambled, so nobody can read it. An email or number you mark as private never appears on your page. Amounts you write down are only for you. If you prove a website is yours, Canopy remembers that and the date.</p><h2>If you visit a page</h2><p>Canopy counts visits and taps as plain numbers. It does not use tracking cookies, does not store your address and cannot tell who you are. If your browser asks not to be tracked, you are not counted.</p><h2>If you write or book</h2><p>What you type goes to the owner of that page: your name, how to reach you, your answers, how soon you need it if you say so and, if you join a waiting list, the days that suit you. A message also says which website brought you, such as Google, unless your browser asks not to be tracked. Canopy marks messages that look urgent for the owner, with simple rules on its own computer. The owner may let people in their team see their own bookings, and may send bookings to other software they use. The owner can keep a private note about their visitors. They can delete all of it at any time, and the visits then stay only as numbers.</p><h2>Taking it with you, or deleting it</h2><p>Under Account you can download everything as one file, or delete your account. Deleting removes your page, photos, messages and bookings straight away. Canopy makes one safety copy a day in case something breaks. Those copies are removed after a week, and what you deleted goes with them.</p><h2>If you bring a CV or an old site</h2><p>A CV is read on your own device. The file is not sent to Canopy, only what you choose to keep. For an old Google site, Canopy asks web.archive.org for the saved copy of that address.</p><h2>Harmful links</h2><p>Canopy keeps a public list of harmful websites on its own computer and compares links with it there. Your links are not sent to anybody.</p><h2>If you connect another calendar</h2><p>Canopy reads only when you are busy. Names of events, guests and notes are not kept, and visitors never see them. Removing the calendar deletes those times.</p><h2>Video calls</h2><p>Picture and sound go straight between the two of you, or through a relay that cannot read them. Canopy does not record.</p><p class="q">This describes how the program works. It is not a legal document.</p>`,
  ),
  '/new': page(
    'What is new',
    `<h1>What is new</h1><h2>December 2026</h2><ul><li>Had a free Google website? Canopy finds the saved copy and builds your page from it.</li><li>Turn your CV into a page: choose a PDF or Word file and pick from five looks.</li><li>Messages show which to answer first, and why.</li><li>In your calendar: discount codes, rooms and equipment, meeting polls, a sign-in for each person in your team, public holidays, signals to other software and a spreadsheet of your bookings.</li><li>A much bigger booking calendar: prices, extras, classes, a team, repeated visits, your own questions, a waiting list, passes, links for one booking, client notes and numbers. You can also put it on your own website.</li><li>Two styles made of cards people swipe through: Full bleed and Deck.</li><li>Ten new page styles, each with its own drawings: Leafy gate, String lights, Gig poster, Wax seal, Coffee counter, Food truck, Name badge, Arch, Tiles and Grid.</li><li>Fewer, better looks to choose from: 34 in all.</li><li>Pictures load faster.</li><li>Your other calendars: Google, Outlook or Apple. Times you are busy there cannot be booked here.</li><li>A private video room for each video booking.</li><li>A reminder to follow up when somebody goes quiet, with the words ready.</li><li>Your name on your pictures, a closed door for AI training robots, and a “not for AI training” label inside each picture, if you want them.</li><li>Links to known harmful websites are stopped.</li><li>Light, dark and automatic for every design.</li><li>Leaving Buffer or Tap Bio? There is a way in for both.</li><li>Bring your page over from Linktree, Carrd, your website or a saved file.</li><li>Your own links with titles, in any order, and one that stands out.</li><li>Choose a colour, lettering and a status such as Open now.</li><li>See how many people visit and what they tap, without tracking anyone.</li><li>AI assistants can read your page and find free times. A person always confirms.</li><li>Download everything you have as one file.</li><li>Online booking, with your own hours.</li><li>Three new page styles: Trade, Wall and Cinema.</li></ul>`,
  ),
};
