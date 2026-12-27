/* Corners, lines and spacing the owner may change. Empty means: as drawn. */
import { mix } from './mix.ts';
import type { Me } from './types.ts';

const CORNER: Record<string, string> = { square: '5px', soft: '15px', round: '34px' };
const LINE: Record<string, string> = { thin: '1.5px', bold: '3px' };
const CARD =
  '.r,.t,.rw,.inf,.big>*,.act>*,.gs>*,.bt,.br>*,.pj,.card1,.sl,.mb,.gal>*,.film>*,.hd.pc,.sxa,.bdg li,.av1,' +
  '.pkg,.qa,.vd,.vf,.fl,.sy,.cd0 span,.plc,.lkd';
const ROWS = '.r,.rw,.gs>*,.ls>*,.sv>*,.sl,.li1';
const LINED = '.r,.t,.rw,.inf,.big>*,.act>*,.gs>*,.bt,.br>*,.pj,.card1,.sl,.mb,.qa,.fl,.sy,.plc';
const ROOM: Record<string, string> = {
  tight:
    `.fnt :is(${ROWS}){min-height:52px!important;padding-block:4px!important}` +
    '.fnt :is(.r,.rw,.sl,.inf){margin-top:7px!important}.fnt .gs{gap:7px!important}.fnt .xs{margin-top:20px}' +
    '.fnt .t{min-height:92px}',
  airy:
    `.fnt :is(${ROWS}){min-height:84px!important}.fnt :is(.r,.rw,.sl,.inf){margin-top:20px!important}` +
    '.fnt .gs{gap:20px!important}.fnt .ts,.fnt .gal{gap:18px!important}.fnt .xs{margin-top:48px}' +
    '.fnt .ln{margin-top:22px!important}',
};

export const shape = ({ round = '', edge = '', room = '' }: Me): string => {
  const corner = CORNER[round];
  const line = LINE[edge];
  return (
    (corner ? `.fnt :is(${CARD}){border-radius:${corner}!important}` : '') +
    (round === 'square' ? '.fnt .so>*,.fnt .tile,.fnt .av{border-radius:6px!important}' : '') +
    (line
      ? `.fnt :is(${LINED}){outline:${line} solid ${edge === 'bold' ? 'currentColor' : mix(60)};outline-offset:-${line}}` +
        '.fnt :is(.r,.rw,.big>*,.act>*,.inf):is(a,button):focus-visible{outline-offset:3px}'
      : '') +
    (ROOM[room] ?? '')
  );
};
