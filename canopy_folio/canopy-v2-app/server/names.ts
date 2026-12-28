/* Names of well-known companies. Only somebody who proved that company's website, or signed in with a business email
   there, can take one. The list is short on purpose: it stops the obvious cases, and /names says what to do for others. */
const LIST =
  'google youtube apple amazon microsoft facebook instagram whatsapp meta netflix spotify tiktok twitter snapchat linkedin pinterest reddit discord twitch telegram openai anthropic nvidia intel samsung sony nintendo xbox playstation adobe canva figma notion slack zoom dropbox shopify stripe paypal visa mastercard revolut airbnb uber lyft booking expedia tripadvisor nike adidas puma reebok gucci prada chanel hermes dior zara ikea lego disney marvel pixar bbc cnn nytimes guardian forbes starbucks mcdonalds burgerking kfc subway pepsi cocacola nestle unilever tesla toyota honda bmw mercedes audi volkswagen porsche ferrari ford shell bp vodafone verizon tmobile orange hsbc barclays lloyds natwest monzo chase citibank walmart target costco tesco sainsburys asda aldi lidl boots sephora loreal nivea rolex omega boeing airbus emirates ryanair easyjet fedex ups dhl github gitlab atlassian salesforce oracle ibm cisco dell lenovo huawei xiaomi linktree carrd buffer calendly squarespace wix wordpress etsy ebay patreon substack medium unicef oxfam redcross who nhs fifa uefa nba nfl'.split(
    ' ',
  );
const ELSE: Record<string, string> = {
  bbc: 'bbc.co.uk',
  telegram: 'telegram.org',
  notion: 'notion.so',
  zoom: 'zoom.us',
  linktree: 'linktr.ee',
  carrd: 'carrd.co',
  twitch: 'twitch.tv',
  guardian: 'theguardian.com',
  burgerking: 'bk.com',
  cocacola: 'coca-cola.com',
  tmobile: 't-mobile.com',
  chase: 'chase.com',
  redcross: 'redcross.org',
  who: 'who.int',
  nhs: 'nhs.uk',
  tesco: 'tesco.com',
  unicef: 'unicef.org',
  oxfam: 'oxfam.org',
};
const BRANDS = new Map(LIST.map((n) => [n, ELSE[n] || n + '.com']));
/** The website that has to be proved for this name, or ''. "coca-cola" and "coca_cola" are the same name. */
export const brandOf = (slug: string): string => BRANDS.get(slug.replace(/[-_]/g, '')) || '';
/** A name goes back when its page is offline and its owner has not signed in for this long. */
export const AWAY = 365 * 864e5;
