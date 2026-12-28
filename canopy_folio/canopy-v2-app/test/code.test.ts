/* Colours in code samples: code stays text, whatever is in it. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { code } from '../src/page/code.ts';

const E = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const back = (s: string) =>
  s
    .replace(/<i class="k-[a-z]+">|<\/i>/g, '')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&');
const samples = [
  'const a = "hi"; // one\nif (a) return go(12.5, `x ${a}`);',
  '# a note\ndef add(a, b):\n    """words"""\n    return a + b  # sum',
  '<a href="https://x.example/?a=1&b=2" class=\'c\'>it</a><!-- <script>alert(1)</script> -->',
  'SELECT name FROM users WHERE id = 7 -- all',
  '.c { color: #b3124f; margin: 0 12px } /* note */',
  "I don't know, it's fine. 'yes'",
  '</code></pre><script>alert(1)</script><img src=x onerror="alert(1)">',
  '"never closed\n/* never closed \' ` <',
  '',
  'नमस्ते = "दुनिया"',
];
test('nothing is lost, added or let out', () => {
  for (const s of samples) {
    const h = code(E, s);
    assert.equal(back(h), s);
    assert.doesNotMatch(h.replace(/<i class="k-(?:note|text|tag|num|word|call|name)">|<\/i>/g, ''), /[<>]/);
  }
});
test('the parts get their colour', () => {
  const h = code(E, samples[0]!);
  for (const x of ['k-word">const', 'k-text">&quot;hi', 'k-note">// one', 'k-call">go', 'k-num">12.5'])
    assert.ok(h.includes(x), x);
  assert.match(code(E, samples[1]!), /k-note"># a note/);
  assert.match(code(E, samples[3]!), /k-word">SELECT.*k-word">FROM.*k-num">7.*k-note">-- all/);
  assert.match(code(E, samples[4]!), /k-name">color.*k-num">#b3124f/);
  assert.doesNotMatch(code(E, 'see https://x.example/a'), /k-note/);
});
test('nonsense does not make it slow', () => {
  for (const c of ['/*', '<!--', '"', "'", '`', '\\', '<a', '#', '- ', 'a'.repeat(9) + '(', '0x']) {
    const s = c.repeat(4000);
    const cpu = process.cpuUsage();
    assert.equal(back(code(E, s)), s);
    assert.ok(process.cpuUsage(cpu).user / 1000 < 400, c);
  }
});
