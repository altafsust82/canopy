/** The name of the website a visitor came from. Only known names are kept, never the address. */
const SITES = {
  Google: /(^|\.)google\./,
  Bing: /(^|\.)bing\.com$/,
  Instagram: /(^|\.)instagram\.com$/,
  Facebook: /(^|\.)(facebook|fb)\.com$/,
  TikTok: /(^|\.)tiktok\.com$/,
  YouTube: /(^|\.)youtube\.com$/,
  LinkedIn: /(^|\.)(linkedin\.com|lnkd\.in)$/,
  X: /(^|\.)(t\.co|twitter\.com|x\.com)$/,
  WhatsApp: /(^|\.)whatsapp\.com$/,
  Pinterest: /(^|\.)pinterest\./,
  ChatGPT: /(^|\.)(chatgpt|openai)\.com$/,
  Perplexity: /(^|\.)perplexity\.ai$/,
  Claude: /(^|\.)claude\.ai$/,
};
export const camefrom = (host: string): string =>
  Object.entries(SITES).find((x) => x[1].test(host.toLowerCase()))?.[0] || 'Other websites';
