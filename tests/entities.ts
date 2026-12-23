// Turns entities into text that can be compared.

/** Every kind of entity: [modctx data key, name in links]. */
export const KINDS = [
  ['wpndata', 'wpn'],
  ['armordata', 'armor'],
  ['itemdata', 'item'],
  ['unitdata', 'unit'],
  ['spelldata', 'spell'],
  ['sitedata', 'site'],
  ['mercdata', 'merc'],
  ['eventdata', 'event'],
  ['nationdata', 'nation'],
] as const;

/** Html without the random ids of the description containers, and with single spaces. */
export function normalizeHtml(h: string): string {
  // the second form is a random number below 0.000001
  return h.replace(/\b[cd](?:0\d+|\d+e-\d+)/g, 'cUID').replace(/\s+/g, ' ');
}

/** An entity's own fields as plain values: links become ids, functions are left out. */
export function serializeEntity(o: any): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const k of Object.keys(o)) {
    if (typeof o[k] === 'function' || k === 'dupes') continue;
    out[k] = serializeValue(o[k], 0);
  }
  return out;
}

function serializeValue(v: any, depth: number): unknown {
  if (v == null || typeof v === 'number' || typeof v === 'boolean') return v;
  if (typeof v === 'string') return normalizeHtml(v);
  if (typeof v === 'function') return undefined;
  if (depth > 0) {
    if (Array.isArray(v)) return `[${v.length}]`;
    return v.id !== undefined ? `#${v.id}` : v.name !== undefined ? `@${v.name}` : '{obj}';
  }
  if (Array.isArray(v)) return v.map((x) => serializeValue(x, depth + 1));
  if (v.id !== undefined && v.name !== undefined) return `#${v.id}`;
  const o: Record<string, unknown> = {};
  for (const k of Object.keys(v)) {
    if (typeof v[k] !== 'function') o[k] = serializeValue(v[k], depth + 1);
  }
  return o;
}
