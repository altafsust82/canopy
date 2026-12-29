/* The same page, easier to read: large words, black on white, one column, no decoration. Every contrast here is at least 7 to 1. */
import { asks, tipTo } from '../src/rules.ts';
import { E } from '../src/page/index.ts';
import type { Public } from './clean.ts';
import { accounts, at, form, json, open, tell, type About } from './render.ts';

const lines = (t?: string) => E(t || '').replace(/\n/g, '<br>');
const link = (u: string, t: string) => `<a href="${E(u)}" rel="noopener">${E(t)}</a>`;
export const easy = (l: Public, o: About): string => {
  const j = json(l, o);
  const part = (t: string, inner: string) => (inner ? `<section><h2>${t}</h2>${inner}</section>` : '');
  const list = (x: string[]) => (x.length ? `<ul>${x.map((y) => `<li>${y}</li>`).join('')}</ul>` : '');
  const row = (a?: string, b?: string, c?: string) =>
    `<b>${E(a || '')}</b>${b ? `<span>${E(b)}</span>` : ''}${c ? `<p>${lines(c)}</p>` : ''}`;
  const phone = l.facts.find((f) => f[0] === 'Phone')?.[1];
  const mail = l.facts.find((f) => f[0] === 'Email')?.[1];
  const forms = open(l, 'form').filter((x) => asks(x.q!).length);
  const lists = [...open(l, 'pack').filter((x) => x.s), ...open(l, 'count').filter((x) => x.b)];

  const shut = j.private_parts?.length || open(l, 'file').some((x) => x.b);
  const body = [
    `<header>${l.photo ? `<img src="${E(l.photo)}" alt="${E(l.name)}">` : ''}<h1>${E(l.name)}</h1><p>${E(at(l))}</p>${j.status ? `<p><b>${E(j.status)}</b></p>` : ''}${l.line ? `<p>${E(l.line)}</p>` : ''}</header>`,
    `<nav aria-label="Get in touch">${[
      l.msg && '<a href="#message">Write a message</a>',
      o.book && link(o.book, 'Book a time'),
      phone && link('tel:' + phone.replace(/[^+\d]/g, ''), 'Call ' + phone),
      j.contact.whatsapp && link(j.contact.whatsapp, 'WhatsApp'),
      mail && link('mailto:' + mail, 'Email ' + mail),
      ...forms.map(
        (x) =>
          `<a href="#request" data-form="${E(x.t!)}" data-q="${E(x.q!)}"${x.b ? ' data-files' : ''}>${E(x.t!)}</a>`,
      ),
      ...lists.map((x) => `<a href="#list" data-list="${E(x.t!)}">Waiting list: ${E(x.t!)}</a>`),
    ]
      .filter(Boolean)
      .join('')}</nav>`,
    part('Hours', j.hours ? `<p>${E(j.hours)}</p>` : ''),
    part('Services', list(l.services.map((n) => row(n, l.info[n]?.p, l.info[n]?.d)))),
    part('Prices', list((j.prices || []).map((x) => row(x.name, x.price, x.about)))),
    part(
      'Packages',
      list((j.packages || []).map((x) => row(x.name, x.price, (x.includes || []).join('\n')))),
    ),
    part(
      'Coming up',
      j.coming_up
        ? `<p>${row(j.coming_up.what, new Date(j.coming_up.when!).toUTCString().slice(0, 16))}</p>`
        : '',
    ),
    part('Questions', list((j.questions || []).map((x) => row(x.question, '', x.answer)))),
    part(
      'Projects',
      list(
        (j.projects || []).map((x) =>
          row(x.name, '', [x.needed, x.done, x.result].filter(Boolean).join('\n')),
        ),
      ),
    ),
    part('Timeline', list((j.timeline || []).map((x) => row(x.when, x.what)))),
    part('Certificates and awards', list((j.credentials || []).map((x) => E(x)))),
    part('In numbers', list((j.numbers || []).map((x) => row(x.number, x.what)))),
    part(
      'What people say',
      list(
        (j.reviews || []).map((x) =>
          row([x.by, x.from].filter(Boolean).join(', '), x.stars ? x.stars + ' out of 5' : '', x.text),
        ),
      ),
    ),
    part(
      'Ratings elsewhere',
      list(
        (j.ratings || []).map((x) =>
          link(
            /^https?:/i.test(x.url!) ? x.url! : 'https://' + x.url,
            `${x.on}: ${x.stars} out of 5${x.reviews ? `, ${x.reviews.toLocaleString('en')} reviews` : ''}`,
          ),
        ),
      ),
    ),
    part('Seen in', list((j.seen_in || []).map((x) => (x.url ? link(x.url, x.name!) : E(x.name || ''))))),
    part(
      'Places',
      list(
        (j.places || []).map(
          (x) =>
            row(x.name || x.address, x.name && x.address, [x.hours, x.note].filter(Boolean).join('\n')) +
            ' ' +
            link(
              'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(x.address || ''),
              'Open the map',
            ),
        ),
      ),
    ),
    part('Latest', list((j.latest || []).map((x) => link(x.url, x.title)))),
    part(
      'Notes',
      list(
        (j.notes || []).map((x) =>
          x.code ? `<b>${E(x.title || '')}</b><pre>${E(x.text || '')}</pre>` : row(x.title, '', x.text),
        ),
      ),
    ),
    part(
      'Videos and files',
      list([
        ...(j.videos || []).map((x) => link(x.url!, x.name || 'Video')),
        ...(j.files || []).flatMap((x) => ('url' in x && x.url ? [link(x.url, x.name || 'File')] : [])),
      ]),
    ),
    part(
      'Pictures',
      [
        ...open(l, 'high').map((x) => [x.w!, x.t!] as const),
        ...l.work.map((w, i) => [w, l.pics?.[w]?.d || 'Work ' + (i + 1)] as const),
      ]
        .filter((x, i, a) => a.findIndex((y) => y[0] === x[0]) === i)
        .map(([w, t]) => `<img src="${E(w)}" alt="${E(t)}" loading="lazy">`)
        .join(''),
    ),
    part(
      'Guest book',
      open(l, 'wall').length
        ? list((o.notes || []).map((x) => row(x.n, '', x.t + (x.a ? '\n' + l.name + ': ' + x.a : '')))) +
            '<a href="#sign" data-sign>Leave a note</a>'
        : '',
    ),
    part(
      'Newsletter',
      open(l, 'news')
        .map(
          (x) =>
            `<p>${E(x.t!)}${x.d ? '. ' + E(x.d) : ''}</p><a href="${E(o.url)}#news">Sign up on the full page</a>`,
        )
        .join(''),
    ),
    part(
      'Homes',
      list(
        (j.homes || []).map(
          (x) =>
            row(
              x.name,
              [x.price, x.state === 'free' ? '' : x.state].filter(Boolean).join(', '),
              [x.where, x.about].filter(Boolean).join('\n'),
            ) + (x.url ? ' ' + link(x.url, 'Details') : ''),
        ),
      ),
    ),
    part(
      'Dates',
      list(
        (j.dates || []).map(
          (x) =>
            row(
              x.name,
              new Date(x.when_local + 'Z').toUTCString().slice(0, 22) + (x.where ? ', ' + x.where : ''),
              x.about,
            ) +
            (x.sign_up ? `<a href="#list" data-list="${E(x.name || '')}">I am coming</a>` : '') +
            (x.tickets ? ' ' + link(x.tickets, 'Tickets') : ''),
        ),
      ),
    ),
    part(
      'Shop',
      list(
        (j.shop || []).map(
          (x) =>
            row(x.name, x.sold_out ? 'Sold out' : x.price, x.about) +
            (x.url && !x.sold_out ? ' ' + link(x.url, x.paid_link ? 'Buy (paid link)' : 'Buy') : ''),
        ),
      ),
    ),
    part('Course', list((j.course || []).map((x) => row(x.lesson, x.when, x.about)))),
    part(
      'Licences',
      list(
        (j.licences || []).map(
          (x) =>
            row(
              x.name,
              [x.from, x.number && 'No. ' + x.number, x.valid_until && 'until ' + x.valid_until]
                .filter(Boolean)
                .join(', '),
            ) + (x.check_at ? ' ' + link(x.check_at, 'Check it there') : ''),
        ),
      ),
    ),
    part('Where I work', j.works_in ? `<p>${E(j.works_in)}</p>` : ''),
    part(
      'What it costs, roughly',
      list(
        (j.estimate || []).map((x) =>
          row(
            x.question,
            '',
            x.choices
              .map(
                (c) => `${c.choice}: ${c.from === c.to ? c.from : c.from + ' to ' + c.to} ${x.money || ''}`,
              )
              .join('\n'),
          ),
        ),
      ),
    ),
    part(
      'Groups',
      list(
        (j.groups || []).map((x) =>
          link(/^https?:/i.test(x.url!) ? x.url! : 'https://' + x.url, x.name || x.on),
        ),
      ),
    ),
    part(
      'Recommended people',
      list((j.recommends || []).map((x) => link(x.url, x.name) + (x.why ? `<p>${E(x.why)}</p>` : ''))),
    ),
    part(
      'Things to try and ways to pay',
      j.demos || j.pay_directly ? `<p>Open these on the <a href="/${o.un}?easy=0">full page</a>.</p>` : '',
    ),
    part('Links', list(accounts(l).map((x) => link(x.url, x.name)))),
    part(
      'Say thanks',
      list(
        open(l, 'tip').flatMap((x) => {
          const t = tipTo(x.u!);
          return t ? [link(t.u, x.t || t.from)] : [];
        }),
      ),
    ),
    part(
      'Donate',
      list(
        open(l, 'give').flatMap((x) => {
          const t = tipTo(x.u!);
          return t ? [(x.d ? `<p>${E(x.d)}</p>` : '') + link(t.u, `${x.t}, on ${t.from}`)] : [];
        }),
      ),
    ),
    part(
      'Media kit',
      list(
        (j.media_kit || []).map((x) =>
          row(
            x.channel,
            x.followers.toLocaleString('en') + ' followers',
            [
              x.usual_views && x.usual_views.toLocaleString('en') + ' usual views',
              x.engagement && x.engagement + ' engagement',
              x.audience,
            ]
              .filter(Boolean)
              .join('\n'),
          ),
        ),
      ),
    ),
    shut
      ? `<p>Some parts ask for a code or your name first. Open them on the <a href="/${o.un}?easy=0">full page</a>.</p>`
      : '',
  ].join('');
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${E(l.name)}, easier to read</title><link rel="canonical" href="${E(o.url)}"><meta name="robots" content="noindex"><link rel="icon" href="/icon.svg" type="image/svg+xml"><link rel="stylesheet" href="/public.css"></head><body class="ezy"><a class="ezb" href="/${o.un}?easy=0">Back to the full page</a><main>${body}</main>${l.msg ? form(l, o) : ''}${tell(l)}<footer><a href="/?like=${o.un}">Make a page like this with Canopy</a></footer><script src="/build/public.js" defer></script></body></html>`;
};
