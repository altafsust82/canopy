/*! Contains PDF.js, Copyright Mozilla Foundation, Apache License 2.0: https://www.apache.org/licenses/LICENSE-2.0 */
/* Opens a CV on the person's own device. The file is never sent anywhere. Loaded only when somebody chooses a CV.
   Reading PDF is done by PDF.js (Mozilla, Apache License 2.0). */
import * as pdf from 'pdfjs-dist/legacy/build/pdf.mjs';
// @ts-expect-error the worker comes without types. It runs here in the page, so no second program has to be started.
import * as worker from 'pdfjs-dist/legacy/build/pdf.worker.mjs';
import { zip } from '../zip.ts';
import { readCv, toLines, wordLines, type Cv, type Help, type Line } from './read.ts';

Object.assign(globalThis, { pdfjsWorker: worker });

const none =
  'There is no text in that file. It may be a scan or a picture. Save your CV as a PDF from the program you wrote it in.';

const fromPdf = async (f: Blob): Promise<[Line[], string[]]> => {
  const job = pdf.getDocument({
    data: new Uint8Array(await f.arrayBuffer()),
    disableFontFace: true,
    useSystemFonts: false,
    useWasm: false,
    useWorkerFetch: false,
    enableXfa: false,
    stopAtErrors: false,
    verbosity: 0,
  });
  try {
    const d = await job.promise,
      lines: Line[] = [],
      links: string[] = [];
    for (let n = 1; n <= Math.min(d.numPages, 12); n++) {
      const p = await d.getPage(n),
        c = await p.getTextContent();
      lines.push(
        ...toLines(
          c.items.flatMap((i) =>
            'str' in i
              ? [
                  {
                    t: i.str,
                    x: i.transform[4],
                    y: i.transform[5],
                    w: i.width,
                    h: i.height || Math.abs(i.transform[3]) || 10,
                  },
                ]
              : [],
          ),
          p.view[2]! - p.view[0]!,
        ),
      );
      for (const a of await p.getAnnotations()) if (typeof a.url === 'string') links.push(a.url);
    }
    return [lines, links];
  } catch (e) {
    throw new Error(
      (e as Error).name === 'PasswordException'
        ? 'That PDF is locked with a password. Save it without one and try again.'
        : 'That PDF could not be opened.',
    );
  } finally {
    void job.destroy();
  }
};

const fromWord = async (f: Blob): Promise<[Line[], string[]]> => {
  const l = await zip(f),
    part = async (n: RegExp) => {
      let s = '';
      for (const e of l.filter((x) => n.test(x.name)).slice(0, 4)) s += await (await e.open()).text();
      return s;
    };
  const [top, body, rels] = await Promise.all([
    part(/^word\/header\d*\.xml$/),
    part(/^word\/document\d*\.xml$/),
    part(/^word\/_rels\/document\d*\.xml\.rels$/),
  ]);
  if (!body) throw new Error('That is not a Word file.');
  return [
    [...wordLines(top), ...wordLines(body)],
    [...rels.matchAll(/Target="((?:https?:|mailto:|tel:)[^"]+)"/g)].map((m) => m[1]!.replace(/&amp;/g, '&')),
  ];
};

const open = async (f: Blob, h: Help): Promise<Cv> => {
  if (f.size > 2e7) throw new Error('That file is too large.');
  const start = new TextDecoder('latin1').decode(await f.slice(0, 1024).arrayBuffer());
  const [lines, links] = start.includes('%PDF-')
    ? await fromPdf(f)
    : start.startsWith('PK')
      ? await fromWord(f)
      : start.startsWith('\u00d0\u00cf')
        ? await Promise.reject(new Error('That is an old Word file. Save it as PDF or DOCX and try again.'))
        : await Promise.reject(new Error('Choose a PDF or a Word file (DOCX).'));
  if (lines.reduce((a, x) => a + x.t.trim().length, 0) < 40) throw new Error(none);
  return readCv(lines, links, h);
};
Object.assign(globalThis, { CanopyCv: open });
