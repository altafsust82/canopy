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
    '.fnt .t{min-height:92px}.fnt .dish{padding-block:10px!important}.fnt .mh,.fnt .orn{margin-top:20px!important}' +
    '.fnt .tg{gap:4px!important}.fnt .tg.t2{margin-top:4px!important}.fnt .sv>*{min-height:66px!important}',
  airy:
    `.fnt :is(${ROWS}){min-height:84px!important}.fnt :is(.r,.rw,.sl,.inf){margin-top:20px!important}` +
    '.fnt .gs{gap:20px!important}.fnt .ts,.fnt .gal{gap:18px!important}.fnt .xs{margin-top:48px}' +
    '.fnt .ln{margin-top:22px!important}.fnt .dish{padding-block:23px!important}.fnt .mh{margin-top:54px!important}' +
    '.fnt .tg{gap:15px!important}.fnt .tg.t2{margin-top:15px!important}.fnt .sv>*{min-height:112px!important}',
};

/* the older designs are built from other parts, so they have rows of their own. A row never gets too low for a thumb. */
const OLDER: Record<string, string> = {
  tight:
    '.fn-w{row-gap:9px!important}.fn-b{gap:8px!important}.fnt:not(.k-rule) .fn-c{gap:6px!important}' +
    '.fn-a{min-height:46px!important;padding-block:3px!important}.k-tile .fn-links .fn-a{min-height:78px!important}' +
    'dl>div{padding-block:6px!important}.gal{gap:5px!important}.xx .xs{margin-top:20px!important}' +
    '.xx .od{min-height:48px!important}',
  airy:
    '.fn-w{row-gap:28px!important}.fn-b{gap:20px!important}.fnt:not(.k-rule) .fn-c{gap:15px!important}' +
    '.fn-a{min-height:68px!important;padding-block:12px!important}.k-tile .fn-links .fn-a{min-height:124px!important}' +
    'dl>div{padding-block:18px!important}.gal{gap:16px!important}.xx .xs{margin-top:54px!important}' +
    '.xx .od{min-height:74px!important}',
};
export const roomOlder = (room = ''): string => (OLDER[room] ? `<style>.pf{${OLDER[room]}}</style>` : '');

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
