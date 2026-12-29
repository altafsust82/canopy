import assert from 'node:assert/strict';
import { test } from 'node:test';
import zlib from 'node:zlib';
import { fromLinkedIn, WANTED } from '../src/linkedin.ts';
import { readCv, toLines, wordLines, type Piece } from '../src/cv/read.ts';
import { fromExport, fromSite, hours, oldSite } from '../src/google.ts';
import { lead } from '../src/leads.ts';
import { zip } from '../src/zip.ts';

/* a made-up business, written the way Google wrote these pages */
const SITE = `<title>x</title><meta property="og:title" content="Willow &amp; Rye"/><meta property="og:description" content="Bakery in Leith"/>
<h1><span itemprop="name" data-field="headline">Willow &amp; Rye</span></h1><a href="tel:+44-131-496-0000" itemprop="telephone">Call</a>
<img src="https://lh3.googleusercontent.com/p/AF1QipAAAAAAAAAAAAAAAAAAAA=w480-h270-p"><img src="https://lh3.googleusercontent.com/p/AF1QipAAAAAAAAAAAAAAAAAAAA=w768"><img src="https://lh3.googleusercontent.com/p/AF1QipBBBBBBBBBBBBBBBBBBBB=w9"><img src="https://lh3.googleusercontent.com/a-/SomeReviewerFace1234567">
<div itemprop="disambiguatingDescription"><div>&#xE0CD; We bake sourdough every night and sell it until it is gone. Come early.</div></div>
<a href="https://www.google.com/maps/place/Willow/data=1" itemprop="hasMap">Map</a>
<address itemprop="address"><div>4 Mill Row</div><div>Leith EH6 0AA</div><div>United Kingdom</div></address>
<table itemprop="openingHours">${['Mon', 'Tue', 'Wed', 'Thu', 'Fri'].map((d) => `<tr><th>${d}:</th><td><span>8:00 AM</span> – <span>4:30 PM</span></td></tr>`).join('')}<tr><th>Sat:</th><td>9:00 AM – 1:00 PM</td></tr><tr><th>Sun:</th><td>Closed</td></tr></table>`;

test('an old Google site is read from its saved copy', () => {
  const s = fromSite(SITE)!;
  assert.equal(s.name, 'Willow & Rye');
  assert.equal(s.sort, 'Bakery');
  assert.equal(s.town, 'Leith');
  assert.equal(s.tel, '+44-131-496-0000');
  assert.equal(s.hours, 'Mon–Fri 8am–4:30pm, Sat 9am–1pm, Sun Closed');
  assert.equal(s.line, 'We bake sourdough every night and sell it until it is gone. Come early.');
  assert.equal(s.map, 'https://www.google.com/maps/place/Willow/data=1');
  /* each photo once, and never the face of somebody who left a review */
  assert.equal(s.pics.length, 2);
  assert.equal(fromSite('<title>Another page</title><h1>Hello</h1>'), null);
});
test('only addresses of old Google sites are looked up', () => {
  assert.equal(oldSite('Joe’s Bakery & Café'), 'joes-bakery-and-cafe.business.site');
  assert.equal(oldSite('https://joes.business.site/?x=1'), 'joes.business.site');
  assert.equal(oldSite('joes.negocio.site'), 'joes.negocio.site');
  for (const bad of [
    'linktr.ee/x',
    'http://evil.com/x.business.site',
    'a@b.com',
    'x.business.site.evil.com',
    '',
    '!',
  ])
    assert.equal(oldSite(bad), '', bad);
});
test('the export of a business is read in both of its forms', () => {
  const now = fromExport({
    title: 'Willow & Rye',
    phoneNumbers: { primaryPhone: '0131 496 0000' },
    storefrontAddress: { addressLines: ['4 Mill Row'], locality: 'Leith', postalCode: 'EH6 0AA' },
    categories: { primaryCategory: { displayName: 'Bakery' } },
    regularHours: {
      periods: ['MONDAY', 'TUESDAY'].map((openDay) => ({
        openDay,
        openTime: { hours: 9 },
        closeTime: { hours: 17, minutes: 30 },
      })),
    },
    profile: { description: 'Sourdough and cakes.' },
    serviceItems: [
      {
        freeFormServiceItem: { label: { displayName: 'Wedding cakes' } },
        price: { currencyCode: 'GBP', units: '180' },
      },
    ],
  })!;
  assert.equal(now.hours, 'Mon–Tue 09:00–17:30');
  assert.deepEqual(now.own, [{ t: 'Wedding cakes', p: '£180' }]);
  assert.match(now.map, /4%20Mill%20Row/);
  const older = fromExport({
    locationName: 'Willow',
    primaryPhone: '1',
    address: { locality: 'Leith' },
    regularHours: { periods: [{ openDay: 'SUNDAY', openTime: '10:00', closeTime: '14:00' }] },
  })!;
  assert.equal(older.town + ' ' + older.hours, 'Leith Sun 10:00–14:00');
  for (const other of [null, [], { title: 'A song' }, { name: 'x', links: [] }, 'x'])
    assert.equal(fromExport(other), null);
});
test('opening hours always fit', () => {
  const l = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'].map((day, i) => ({
    day,
    open: `${7 + i}:00 AM – ${1 + i}:30 PM`,
  }));
  assert.ok(hours(l).length <= 60 && hours(l).startsWith('Monday 7am–1:30pm'));
  assert.equal(hours(l.map((d) => ({ ...d, open: 'Open 24 hours' }))), 'Open 24 hours');
  assert.equal(hours([]), '');
});

const help = {
  netOf: (u: string) => (/instagram\.com\/\w/.test(u) ? 'instagram' : ''),
  jobs: ['Designer', 'Interior designer', 'Baker'],
};
const cv = (t: string, links: string[] = []) =>
  readCv(
    t.split('\n').map((x, i) => ({ t: x, size: i ? 11 : 24 })),
    links,
    help,
  );
test('a CV becomes a name, a sentence, a timeline and skills', () => {
  const r = cv(
    `MARTA OLSEN
Interior Designer
Bristol, United Kingdom | marta@olsen.example | +44 7700 900321 | martaolsen.com
PROFILE
Interior designer with twelve years of small homes. I plan rooms people stay in. My work has been shown in many places and I lead a team of four people now.
EXPERIENCE
Lead Designer, Studio North\tJan 2019 – Present
• Led 34 projects between £20,000 and £400,000.
Built the supplier list from 2016 to 2018 data.
Interior Designer
Harbour & Co
06/2014 - 12/2018
EDUCATION
BA Interior Architecture\t2011 – 2014
Skills: Space planning, Lighting; SketchUp
Awards
• Young Designer of the Year
References
Available on request`,
    ['https://instagram.com/marta'],
  );
  assert.deepEqual(
    [r.name, r.job, r.town, r.mail, r.tel],
    ['Marta Olsen', 'Interior designer', 'Bristol', 'marta@olsen.example', '+44 7700 900321'],
  );
  assert.equal(r.line, 'Interior designer with twelve years of small homes. I plan rooms people stay in.');
  assert.deepEqual(r.path, [
    { y: '2019–now', t: 'Lead Designer, Studio North' },
    { y: '2014–2018', t: 'Interior Designer, Harbour & Co' },
    { y: '2011–2014', t: 'BA Interior Architecture' },
  ]);
  assert.deepEqual(
    r.own.map((x) => x.t),
    ['Space planning', 'Lighting', 'SketchUp'],
  );
  assert.deepEqual(r.badge, ['Young Designer of the Year']);
  assert.deepEqual(r.nets, { instagram: 'https://instagram.com/marta', web: 'https://martaolsen.com/' });
});
test('a CV with nothing useful in it does not break', () => {
  for (const t of [
    '',
    '\n\n\n',
    '1234',
    'a'.repeat(5000),
    '((((((((('.repeat(300),
    '\t'.repeat(900),
    '2019 – 2020\n'.repeat(400),
  ]) {
    const at = Date.now(),
      r = cv(t);
    assert.ok(Date.now() - at < 1500, 'too slow: ' + t.slice(0, 9));
    assert.ok(r.path.length <= 10 && r.name.length <= 40 && r.line.length <= 141);
  }
});
test('two columns are read one after the other, and dates at the edge are not a column', () => {
  const p = (t: string, x: number, y: number): Piece => ({ t, x, y, w: t.length * 5, h: 10 });
  const two: Piece[] = [p('MARTA OLSEN INTERIOR DESIGNER WITH A LONG HEADING ACROSS THE PAGE', 40, 800)];
  for (let i = 0; i < 12; i++)
    two.push(p('left number ' + i, 40, 760 - i * 14), p('right side sentence ' + i, 300, 760 - i * 14));
  const l = toLines(two, 600).map((x) => x.t);
  assert.equal(l[0]!.slice(0, 5), 'MARTA');
  assert.equal(l[12], 'left number 11');
  assert.equal(l[13], 'right side sentence 0');
  const one: Piece[] = [];
  for (let i = 0; i < 8; i++) {
    one.push(p('Job ' + i, 40, 760 - i * 40), p('2019 – 2020', 480, 760 - i * 40));
    one.push(
      p('A long line that runs over nearly all of the page from one edge to the other', 40, 745 - i * 40),
    );
  }
  assert.equal(toLines(one, 600)[0]!.t, 'Job 0\t2019 – 2020');
});
test('the lines of a Word file', () => {
  const x = `<w:body><w:p><w:pPr><w:pStyle w:val="Title"/></w:pPr><w:r><w:t>Marta &amp; Co</w:t></w:r></w:p><w:p><w:r><w:t>Baker</w:t><w:tab/><w:t xml:space="preserve">2019 </w:t></w:r></w:p></w:body>`;
  assert.deepEqual(wordLines(x), [
    { t: 'Marta & Co', size: 56 },
    { t: 'Baker\t2019 ', size: 22 },
  ]);
});

/* a small ZIP file, made here */
const pack = (name: string, data: Buffer, says = data.length) => {
  const n = Buffer.from(name),
    z = zlib.deflateRawSync(data),
    a = Buffer.alloc(30),
    c = Buffer.alloc(46),
    e = Buffer.alloc(22);
  a.writeUInt32LE(0x04034b50, 0);
  a.writeUInt16LE(8, 8);
  a.writeUInt16LE(n.length, 26);
  c.writeUInt32LE(0x02014b50, 0);
  c.writeUInt16LE(8, 10);
  c.writeUInt32LE(z.length, 20);
  c.writeUInt32LE(says, 24);
  c.writeUInt16LE(n.length, 28);
  e.writeUInt32LE(0x06054b50, 0);
  e.writeUInt16LE(1, 10);
  e.writeUInt32LE(46 + n.length, 12);
  e.writeUInt32LE(30 + n.length + z.length, 16);
  return new Blob([a, n, z, c, n, e].map((b) => new Uint8Array(b)));
};
test('a ZIP file opens, and one that swells is stopped', async () => {
  const [e] = await zip(pack('Takeout/data.json', Buffer.from('{"title":"x"}')));
  assert.equal(await (await e!.open()).text(), '{"title":"x"}');
  /* it says ten bytes and holds forty million */
  const [bomb] = await zip(pack('a.json', Buffer.alloc(4e7), 10));
  await assert.rejects(bomb!.open(), /could not be opened/);
  await assert.rejects(zip(new Blob(['not a zip at all, only some words in a row'])), /could not be opened/);
});

test('the message that matters most is hot, and says why', () => {
  const ask = (body: string, x = {}, k = {}) =>
    lead(
      { body, about: '', reply: 'a@b.example', soon: '', via: '', ...x },
      { before: '', prices: {}, ...k },
    );
  const hot = ask('Hi, I need a new kitchen this week, my budget is around £8,000. Are you available?');
  assert.equal(hot.heat, 'hot');
  assert.deepEqual(hot.why, ['Sounds urgent', 'Named an amount: £8,000']);
  assert.equal(ask('How much is a cake for ten people?').heat, 'cool');
  assert.equal(ask('How much is a cake for ten people?', { soon: 'month' }).heat, 'warm');
  assert.equal(ask('Lovely work!').heat, 'cool');
  /* the words of calm win over the words of hurry inside them */
  assert.equal(ask('No rush, not urgent, just wondering about prices').heat, 'cool');
  assert.deepEqual(ask('We offer SEO and backlinks, only $99 this week. Book today!').why, [
    'May be selling something',
  ]);
  const known = ask('Can I come again next week?', {}, { before: 'booked' });
  assert.equal(known.heat, 'warm');
  assert.equal(known.why[0], 'Booked with you before');
  const dear = { prices: { Logo: 300, Brand: 4000, Card: 80 } };
  assert.match(ask('Hello', { about: 'Brand' }, dear).why[0]!, /one of your higher prices/);
  assert.equal(ask('Hello', { about: 'Card' }, dear).why[0], 'Asks about Card');
  /* a phone number is not an amount of money */
  assert.ok(!ask('Call me on 07700 900321').why.join().includes('amount'));
});

test('the copy of their data from LinkedIn: their own lists only', () => {
  const h = {
    netOf: (u: string) => (/behance/.test(u) ? 'behance' : ''),
    jobs: ['Designer', 'Interior designer'],
  };
  const c = fromLinkedIn(
    {
      profile:
        'First Name,Last Name,Headline,Summary,Geo Location,Twitter Handles,Websites\n' +
        'Nora,Finch,"Interior designer, Toronto","I plan quiet rooms. ""Less"" is my rule. ' +
        'x'.repeat(200) +
        '.","Greater Toronto Area, Canada",[norafinch],"[COMPANY:https://nora.example,PORTFOLIO:https://www.behance.net/nora,OTHER:javascript:alert(1)]"\n',
      positions:
        'Company Name,Title,Description,Location,Started On,Finished On\n' +
        'Finch Rooms,Senior Interior Designer,Line one,Toronto,Mar 2020,\nOld Co,Drafter,"a\nb",York,Jan 2015,Dec 2019\n',
      education:
        'School Name,Start Date,End Date,Notes,Degree Name,Activities\nYork University,2011,2014,,BA Design,\n',
      skills: 'Name\nLighting\nlighting\ncolour\n',
      certifications:
        'Name,Url,Authority,Started On,Finished On,License Number\nSafe Sites,,Board,Jan 2021,,1\n',
      'email addresses':
        'Email Address,Confirmed,Primary,Updated On\nold@a.example,Yes,No,\nnora@a.example,Yes,Yes,\n',
    },
    h,
  )!;
  assert.deepEqual(
    [c.name, c.job, c.town, c.mail, c.line],
    [
      'Nora Finch',
      'Interior designer',
      'Toronto',
      'nora@a.example',
      'I plan quiet rooms. "Less" is my rule.',
    ],
  );
  assert.deepEqual(c.nets, {
    web: 'https://nora.example',
    behance: 'https://www.behance.net/nora',
    x: 'https://x.com/norafinch',
  });
  assert.deepEqual(c.path, [
    { y: '2020–now', t: 'Senior Interior Designer, Finch Rooms' },
    { y: '2015–2019', t: 'Drafter, Old Co' },
    { y: '2011–2014', t: 'BA Design, York University' },
  ]);
  assert.deepEqual(c.own, [{ t: 'Lighting' }, { t: 'Colour' }]);
  assert.deepEqual(c.badge, ['Safe Sites']);
  assert.equal(fromLinkedIn({ profile: 'a,b\n1,2' }, h), null);
  for (const n of ['messages.csv', 'Connections.csv', 'x/Invitations.csv', 'Profile.csv.exe'])
    assert.ok(!WANTED.test(n), n);
  assert.ok(WANTED.test('Basic/Profile.csv'));
});
