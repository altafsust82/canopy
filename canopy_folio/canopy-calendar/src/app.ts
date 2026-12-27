// The shared mailbox and text account, as they are written in the settings of the server.
import type { App } from './reach.ts';

/** mail: smtps://name:password@host:465 with "from" beside it. text: SID|token|number. Signs like @ in a password are written as %40. */
export const appFrom = (mail = '', from = '', text = ''): App => {
  const a: App = {};
  if (mail) {
    const u = new URL(mail),
      user = decodeURIComponent(u.username);
    if (!/^smtps?:$/.test(u.protocol) || !u.hostname)
      throw new Error('The mail setting must look like smtps://name:password@host:465');
    a.mail = {
      ...{ host: u.hostname, port: Number(u.port) || (u.protocol === 'smtps:' ? 465 : 587) },
      ...{ user, pass: decodeURIComponent(u.password), from: from || user },
    };
  }
  const [sid = '', token = '', num = ''] = text.split('|');
  if (sid && token && num) a.text = { sid, token, num };
  return a;
};
