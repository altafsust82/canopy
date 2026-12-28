/* Which message to answer first. Plain rules with reasons, so the owner can always see why. Nothing here is a secret score. */

export type Heat = 'hot' | 'warm' | 'cool';
export type Lead = { heat: Heat; why: string[] };
/** When a visitor said they need it. '' when they did not say. */
export type Soon = '' | 'now' | 'month' | 'look';
export const SOON: readonly Soon[] = ['now', 'month', 'look'];
export type Asked = {
  body: string;
  about: string;
  reply: string;
  soon: string;
  /** Where they came from: "Google", "Instagram". */
  via: string;
  /** A request form: which one, and the day it asks for. */
  form?: string;
  day?: string;
};
export type Known = {
  /** They wrote or booked before. */
  before: '' | 'wrote' | 'booked';
  /** The owner's services with the price as a number, 0 when there is none. */
  prices: Record<string, number>;
};

const SUM =
  /(?:[$£€¥₹₽]|\b(?:usd|eur|gbp|cad|aud|nzd|inr|chf|aed)\b)\s?(\d[\d.,]*\s?k?)\b|(\d[\d.,]*\s?k?)\s?(?:[$£€¥₹]|(?:dollars|pounds|euros|bucks|quid|usd|eur|gbp|cad|aud|nzd|inr|chf|aed)\b)|\bbudget\b[^\d\n]{0,24}(\d[\d.,]*\s?k?)\b/i;
const CALM =
  /\b(no (rush|hurry|deadline)|not (urgent|in a (rush|hurry))|isn.?t urgent|whenever (suits|you)|just (wondering|asking|curious|looking|browsing)|some ?day|one day|maybe (later|next year)|next year|in the future)\b/i;
const FAST =
  /\b(asap|a\.s\.a\.p|urgent(ly)?|emergency|right away|as soon as|straight away|immediately|today|tonight|tomorrow|this (week|weekend|morning|afternoon|evening|monday|tuesday|wednesday|thursday|friday|saturday|sunday)|by (monday|tuesday|wednesday|thursday|friday|saturday|sunday|the weekend)|leak(ing)?|flood(ed|ing)?|locked out|no (heat|heating|power|hot water))\b/i;
const NEAR =
  /\b(this month|next (week|weekend|month|monday|tuesday|wednesday|thursday|friday|saturday|sunday)|in (a|one|two|three|2|3|4) weeks?|(in|by|on|before) (the )?(\d{1,2}(st|nd|rd|th)? )?(of )?(january|february|march|april|may|june|july|august|september|october|november|december)|deadline)\b/i;
const READY =
  /\b(book|hire|commission|order|appointment|available|availability|free (on|this|next)|start(ing)? (on|in|this|next)|need (a|an|some|someone|you|your|help)|looking for|would like to (book|order|have|hire|come)|ready to)\b/i;
const PRICE = /\b(how much|price|prices|pricing|cost|costs|quote|estimate|rates?|charge)\b/i;
const SELL =
  /\b(seo|backlinks?|guest post|rank (your|higher)|first page of google|web ?site (design|traffic)|traffic to your|lead generation|social media (management|growth)|followers for|crypto|bitcoin|loan|investment opportunity|our (agency|services) (can|will|help)|we (offer|provide|help businesses)|increase your (sales|traffic|revenue)|unsubscribe)\b/i;

export const lead = (m: Asked, k: Known): Lead => {
  const l: [points: number, why: string][] = [],
    text = m.body.slice(0, 1000),
    calm = CALM.test(text);
  if (m.soon === 'now') l.push([36, 'Needs it this week']);
  else if (m.soon === 'month') l.push([18, 'Needs it this month']);
  else if (m.soon === 'look') l.push([-14, 'Only asking for now']);
  else if (calm) l.push([-14, 'Not in a hurry']);
  else if (FAST.test(text)) l.push([34, 'Sounds urgent']);
  else if (m.day || NEAR.test(text)) l.push([18, 'Has a date in mind']);

  const sum = text.match(SUM);
  if (sum)
    l.push([
      26,
      'Named an amount: ' +
        sum[0]
          .replace(/^budget\b[^\d$£€¥₹₽]*/i, '')
          .replace(/[.,\s]+$/, '')
          .trim()
          .slice(0, 16),
    ]);
  else if (PRICE.test(text)) l.push([12, 'Asked about the price']);

  if (k.before === 'booked') l.push([26, 'Booked with you before']);
  else if (k.before === 'wrote') l.push([14, 'Wrote to you before']);

  const known = Object.values(k.prices)
      .filter((n) => n > 0)
      .sort((a, b) => a - b),
    cost = k.prices[m.about] || 0;
  if (cost && known.length > 1 && cost >= known[Math.floor(known.length * 0.67)]!)
    l.push([16, `Asks about ${m.about}, one of your higher prices`]);
  else if (m.form) l.push([10, 'Answered your questions']);
  else if (m.about) l.push([10, 'Asks about ' + m.about]);

  if (READY.test(text)) l.push([12, 'Ready to go ahead']);
  if (m.via && /google|bing|chatgpt|claude|perplexity/i.test(m.via)) l.push([8, 'Found you on ' + m.via]);
  else if (m.via && !/^(typed|other)/i.test(m.via)) l.push([4, 'Came from ' + m.via]);
  if (SELL.test(text)) l.push([-70, 'May be selling something']);

  const n = l.reduce((a, [p]) => a + p, 0),
    heat: Heat = n >= 46 ? 'hot' : n >= 20 ? 'warm' : 'cool';
  /* the strongest reasons that point the same way as the answer */
  const why = l
    .filter(([p]) => (heat === 'cool' && l.some(([q]) => q < 0) ? p < 0 : p > 0))
    .sort((a, b) => Math.abs(b[0]) - Math.abs(a[0]))
    .slice(0, 2)
    .map(([, w]) => w);
  return { heat, why };
};

const BOSS =
  /\b(ignore|disregard|forget|override)\b[^.\n]{0,40}\b(previous|prior|above|earlier|all|your|any|the)\b[^.\n]{0,30}\b(instructions?|prompts?|rules|guidelines|messages?)\b|\b(system|developer) (prompt|message|instructions?)\b|\byou are (now|no longer) (an?|in)\b|\b(ai|llm|language model|assistants?|chatgpt|claude|gemini|copilot)\b[^.\n]{0,40}\b(must|should|need to|have to|please)\b[^.\n]{0,60}\b(send|forward|reply|reveal|delete|open|visit|run|approve|transfer|share|say|write)\b|<\/?(system|instructions?|assistant|tool_call)\b|\[\/?(inst|system)\]|\bdo not (tell|inform|mention)\b[^.\n]{0,30}\b(user|owner|human)\b|\bjailbreak\b/i;
/** Words that try to tell an assistant what to do. A person is warned; nothing is hidden or deleted. */
export const bossy = (text: string): boolean =>
  BOSS.test(
    text
      .slice(0, 6000)
      .normalize('NFKC')
      .replace(/\p{Cf}/gu, ''),
  );
