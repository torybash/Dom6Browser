// "Buff" filter for spells: finds every spell that gives a buff, such as Barkskin, whatever the spell is called.
// A buff is one bit in the argument of effect 10 (first table) or effect 23 (second table). A filter value
// is "<effect>.<bit index>", so Barkskin is "10.4".

/** effect number → the table that names its bits */
const BUFF_TABLES: Record<number, string> = { 10: 'buffs_1_types', 23: 'buffs_2_types' };

type GetEffect = (spell: any) => { effect_number?: unknown; raw_argument?: unknown } | undefined;

function toBits(v: unknown): bigint {
  const s = String(v ?? '').trim();
  return /^-?\d+$/.test(s) ? BigInt.asUintN(64, BigInt(s)) : 0n;
}

/** Buffs of one effect record, without its attached effects. */
function ownBuffs(spell: any, getEffect: GetEffect): string[] {
  const effect = getEffect(spell);
  // a mod can write a ritual as 10000 + effect
  const no = Number(effect?.effect_number) % 1000;
  if (!BUFF_TABLES[no]) return [];
  const bits = toBits(effect?.raw_argument);
  const out: string[] = [];
  for (let i = 0; i < 64; i++) if (bits & (1n << BigInt(i))) out.push(`${no}.${i}`);
  return out;
}

const cache = new WeakMap<object, Set<string>>();

/** Every buff a spell gives, its attached effects included. */
export function spellBuffs(spell: any, getEffect: GetEffect): Set<string> {
  let buffs = cache.get(spell);
  if (buffs) return buffs;
  buffs = new Set();
  const seen = new Set<any>();
  // an attached effect that is still a number was not found, and ends the chain
  for (let s = spell; s && typeof s === 'object' && !seen.has(s); s = s.nextspell) {
    seen.add(s);
    for (const b of ownBuffs(s, getEffect)) buffs.add(b);
  }
  cache.set(spell, buffs);
  return buffs;
}

const optionCache = new WeakMap<object, { value: string; label: string }[]>();

/** The buffs that at least one spell gives, by name. Bits without a real name are left out. */
export function buffOptions(DMI: any): { value: string; label: string }[] {
  if (!DMI?.modctx?.spelldata) return [{ value: '', label: 'Any spell' }];
  let options = optionCache.get(DMI);
  if (options) return options;

  const used = new Set<string>();
  for (const s of DMI.modctx.spelldata) for (const b of ownBuffs(s, DMI.MSpell.getEffect)) used.add(b);

  const named: { value: string; label: string }[] = [];
  for (const [no, table] of Object.entries(BUFF_TABLES)) {
    for (const row of DMI.modctx[table] ?? []) {
      const bits = toBits(row.bit_value);
      const label = String(row.bit_name ?? '').replace(/{.*?}/g, '').trim();
      if (!bits || !label || /^[?<]/.test(label)) continue;
      const value = `${no}.${bits.toString(2).length - 1}`;
      if (used.has(value)) named.push({ value, label });
    }
  }
  named.sort((a, b) => a.label.localeCompare(b.label));
  options = [{ value: '', label: 'Any spell' }, ...named];
  optionCache.set(DMI, options);
  return options;
}
