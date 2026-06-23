import { registerHandler } from '../router.js';
import type { HandlerContext } from '../context.js';
import { selectionState } from '../../server/store.js';

async function handle(_ctx: HandlerContext, _args: any) {
  const sel = selectionState.elements;
  if (!sel || sel.length === 0) {
    return { content: [{ type: 'text', text: 'No element currently selected. Please click on an element in the canvas first.' }] };
  }
  return { content: [{ type: 'text', text: `Selected ${sel.length} element(s) at ${selectionState.timestamp || 'unknown time'}:\n\n${JSON.stringify(sel, null, 2)}\n\nUse this data to understand the element\'s exact state before proposing modifications.` }] };
}

registerHandler('get_selection', handle);
