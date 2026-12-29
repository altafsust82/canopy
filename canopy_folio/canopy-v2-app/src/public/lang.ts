/* Words that appear later, such as "Message sent", in the language of the visitor. English pages load nothing. */
import { teller, type Words } from '../words.ts';

const tongue = document.body.dataset.lang;
if (tongue) {
  void fetch('/api/words/' + tongue)
    .then((r) => (r.ok ? (r.json() as Promise<Words>) : Promise.reject(Error('no words'))))
    .then((words) => {
      const NAMES = ['aria-label', 'placeholder', 'title'];
      const shy = 'script,style,pre,textarea,[contenteditable],.own';
      /* what is on the page now is finished: what the server left in place, the owner wrote */
      const own = new Set<string>();
      const all = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      while (all.nextNode()) own.add(all.currentNode.nodeValue!.trim());
      for (const k of Object.keys(words)) own.delete(k);
      const say = teller(tongue, words, own);
      const text = (n: Node) => {
        const up = n.parentElement;
        const t = n.nodeValue || '';
        if (!up || up.closest(shy)) return;
        const s = say(t);
        if (s && s !== t) {
          n.nodeValue = s;
          up.lang = tongue;
        }
      };
      const names = (e: Element) => {
        for (const k of NAMES) {
          const v = e.getAttribute(k);
          const s = v && say(v);
          if (s && s !== v) e.setAttribute(k, s);
        }
      };
      const deep = (n: Node) => {
        if (n instanceof Text) return text(n);
        if (!(n instanceof Element) || n.closest(shy)) return;
        names(n);
        n.querySelectorAll('[aria-label],[placeholder],[title]').forEach(names);
        const w = document.createTreeWalker(n, NodeFilter.SHOW_TEXT);
        const found: Node[] = [];
        while (w.nextNode()) found.push(w.currentNode);
        found.forEach(text);
      };
      const watch = new MutationObserver((l) => {
        for (const m of l) {
          if (m.type === 'childList') m.addedNodes.forEach(deep);
          else if (m.type === 'characterData') text(m.target);
          else names(m.target as Element);
        }
        /* what was just written here is not news */
        watch.takeRecords();
      });
      watch.observe(document.body, {
        subtree: true,
        childList: true,
        characterData: true,
        attributeFilter: NAMES,
      });
      /* what the scripts put there while the words were on their way */
      document.querySelectorAll('dialog,#said,[data-follow]').forEach(deep);
    })
    .catch(() => {});
}
