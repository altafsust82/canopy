/* What buttons do: sharing. */
import { $, type Trouble } from '../dom.ts';
import { S, WEB } from '../state.ts';
import { acts } from './index.ts';
import { go } from '../flow.ts';
import { poster } from '../share/poster.ts';
import { publish } from '../publish.ts';
import { save } from '../api.ts';
import { say } from '../say.ts';
import { PART } from '../../page/blocks.ts';

export const shareActs = {
  async copy() {
    try {
      await navigator.clipboard.writeText(S.page!.url);
      say('Link copied');
    } catch {
      say('Press and hold the link to copy it.');
    }
  },
  async share() {
    try {
      if (navigator.share) {
        await navigator.share({ title: S.name, url: S.page!.url });
      } else {
        acts().copy();
      }
    } catch {}
  },
  async nfc() {
    const b = $('[data-a=nfc]');
    try {
      b!.textContent = 'Hold the tag to your phone';
      await new globalThis.NDEFReader!().write({ records: [{ recordType: 'url', data: S.page!.url }] });
      say('Done. Tap the tag to try it.');
    } catch {
      say('The tag was not written. Turn on NFC and hold it still.');
    }
    b!.textContent = 'Write my link to a tag';
  },
  async saveqr() {
    try {
      const b = await new Promise<Blob>((r) => poster(S.qs, true).toBlob((x) => r(x!), 'image/png'));
      const n = S.page!.slug + (S.qp ? '-' + PART[S.qp] : '') + '-qr.png';
      const f = new File([b], n, { type: 'image/png' });
      if (navigator.canShare?.({ files: [f] }) && matchMedia('(pointer:coarse)').matches) {
        await navigator.share({ files: [f], title: S.name });
        return;
      }
      const a = document.createElement('a');
      a.href = URL.createObjectURL(b);
      a.download = n;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 9000);
      say('Picture saved');
    } catch (err) {
      const e = err as Trouble;
      if (e.name !== 'AbortError') {
        say('Press and hold the code to save it.');
      }
    }
  },
  send() {
    const n = S.name.trim();
    $('#en')!.textContent = n ? '' : 'Add the name for your page.';
    if (!n) {
      return $('#pn')!.focus();
    }
    save();
    if (!WEB) {
      return go('done');
    }
    if (!S.user) {
      S.after = 'publish';
      S.acc = 'up';
      S.word = '';
      return go('account');
    }
    publish();
  },
};
