/* WebMCP: when the browser has an assistant, it can use this page's tools directly. Reading and preparing only. */
import { me } from './visits.ts';

interface Tool {
  name: string;
  description: string;
  inputSchema: object;
  annotations?: object;
}
/** Not in the browser's own types yet. */
interface Assistant {
  registerTool?: (t: Tool & { execute: (a?: object) => Promise<unknown> }) => Promise<void>;
}
type May = { modelContext?: Assistant };

const mc = (document as May).modelContext || (navigator as May).modelContext;
if (mc?.registerTool && document.querySelector('link[title="For assistants"]')) {
  (async () => {
    const go = async (m: string, p?: object) =>
      (
        await (
          await fetch('/' + me + '/mcp', {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: m, params: p }),
          })
        ).json()
      ).result;
    try {
      for (const t of (await go('tools/list')).tools as Tool[]) {
        await mc.registerTool!({
          name: t.name,
          description: t.description,
          inputSchema: t.inputSchema,
          annotations: t.annotations,
          execute: (a) => go('tools/call', { name: t.name, arguments: a || {} }),
        });
      }
    } catch {}
  })();
}
