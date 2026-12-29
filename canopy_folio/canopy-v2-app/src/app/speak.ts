/* Say it instead of typing it: a few sentences become the first page. */
import { BACK, svg } from './icons.ts';
import { $, esc } from './dom.ts';
import { J, S } from './state.ts';
import { spoken } from '../spoken.ts';
import { found } from './bring.ts';
import { say } from './say.ts';

type Heard = { results: { isFinal: boolean; 0: { transcript: string } }[]; resultIndex: number };
type Ear = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start(): void;
  stop(): void;
  abort(): void;
  onresult: ((e: Heard) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
};
const Ears = (): (new () => Ear) | undefined => {
  const w = globalThis as unknown as Record<string, new () => Ear>;
  return w.SpeechRecognition || w.webkitSpeechRecognition;
};
const MIC =
  'M12 3.500a3 3 0 0 1 3 3v5a3 3 0 0 1-6 0v-5a3 3 0 0 1 3-3zM5.500 11.500a6.500 6.500 0 0 0 13 0M12 18v3';
let ear: Ear | null = null;
/** Stops listening, when the screen is left as well. */
export const hush = () => {
  const e = ear;
  ear = null;
  e?.abort();
};
const button = (on: boolean) => {
  const b = $('#spk');
  if (!b) return;
  b.classList.toggle('on', on);
  b.setAttribute('aria-pressed', String(on));
  b.querySelector('span')!.textContent = on ? 'Listening. Tap to stop' : 'Start talking';
};
const listen = () => {
  const Ear = Ears()!;
  const box = $('#spt') as HTMLTextAreaElement;
  const e = new Ear();
  ear = e;
  e.lang = /^en/i.test(navigator.language) ? navigator.language : 'en-GB';
  e.continuous = e.interimResults = true;
  const before = box.value.trim();
  e.onresult = (r) => {
    if (ear !== e || !box.isConnected) return hush();
    const all = Array.from(r.results, (x) => {
      const t = x[0].transcript.trim();
      return t && t.charAt(0).toUpperCase() + t.slice(1) + (x.isFinal && !/[.!?]$/.test(t) ? '.' : '');
    });
    box.value = S.told = [before, ...all].filter(Boolean).join(' ').slice(0, 3000);
    box.scrollTop = box.scrollHeight;
  };
  e.onerror = (x) => {
    if (ear !== e || x.error === 'no-speech' || x.error === 'aborted') return;
    ear = null;
    $('#spx')!.textContent = /not-allowed|service/.test(x.error)
      ? 'Your browser did not allow the microphone. You can type here instead.'
      : 'Listening did not work here. You can type instead.';
  };
  e.onend = () => {
    if (ear === e) ear = null;
    button(false);
  };
  $('#spx')!.textContent = '';
  e.start();
  button(true);
};

export const speakViews = {
  speak() {
    return `<header class="bar">${BACK}<span></span></header><main class="pub bri"><h1 tabindex="-1">Say it in your words</h1><p class="sub2">Who you are, what you do, where, and what it costs. English for now.</p>${
      Ears()
        ? `<button class="spkb" id="spk" data-a="talk" aria-pressed="false"><i>${svg(MIC, 30, 1.9)}</i><span>Start talking</span></button>`
        : ''
    }<label class="nf spb"><span>${Ears() ? 'Or type it here' : 'Type it here'}</span><textarea id="spt" rows="5" maxlength="3000" placeholder="I’m Ada and I’m a potter in Leeds. I make bowls and cups. Lessons are £60.">${esc(S.told)}</textarea></label><p class="err" id="spx" role="alert"></p><p class="hint">${Ears() ? 'Listening is done by your browser, and some browsers send the sound to their maker for that. ' : ''}Canopy works the words out on this device.</p></main><div class="end"><button class="btn" data-a="told">Make my page</button></div>`;
  },
};
export const speakActs = {
  talk() {
    if (ear) {
      ear.stop();
      return;
    }
    try {
      listen();
    } catch {
      ear = null;
      button(false);
      say('Listening did not work here. You can type instead.');
    }
  },
  told() {
    const t = ($('#spt') as HTMLTextAreaElement).value.trim();
    hush();
    button(false);
    S.told = t;
    const o = spoken(
      t,
      J.map((j) => j.name),
    );
    if (!o.name && !o.job && !o.own.length) {
      $('#spx')!.textContent = t
        ? 'Nothing to start from yet. Try "I’m Ada, and I’m a potter in Leeds."'
        : 'Say or type a sentence first.';
      return $('#spt')!.focus();
    }
    S.bk = 'told';
    return found(async () => ({
      ...{ feel: '', name: o.name, line: o.line, job: o.job, nets: {}, more: [] },
      ...{ mail: o.mail, tel: o.tel, photo: '', left: 0 },
      ...(o.town ? { town: o.town } : {}),
      ...(o.own.length ? { own: o.own } : {}),
    }));
  },
};
