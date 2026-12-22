// New in this app: the published data file about independents, for tools that are not written in TypeScript
// (Dominions Battle Helper reads it). scripts/build-data.mjs writes it to public/data/independents.json.
// Unit ids are vanilla ids; look their stats up in dom6inspector's gamedata at `source.dom6inspector`.
import type { Era, IndependentsApi } from './independents';
import seenJson from '../garrisons/seen.json';

type IdsByEra = Record<Era, number[]>;

/** Units seen in one kind of army. A unit can be in both lists. */
interface SeenIn {
  troops: IdsByEra;
  commanders: IdsByEra;
}

export interface IndependentsFile {
  /** goes up when a change would break a reader; new fields do not change it */
  format: 1;
  source: {
    /** the dom6inspector commit the unit ids belong to */
    dom6inspector: string;
  };
  /** what each independent type lets the owner of a province recruit there */
  types: {
    id: number;
    name: string;
    /** eras in which the map generator can place the type; empty when only events, sites and mods can */
    eras: Era[];
    troops: number[];
    commanders: number[];
  }[];
  /** units seen in generated games: complete for no era, and `rolls` says how many provinces were looked at */
  seen: {
    gameVersion: string;
    rolls: Record<Era, number>;
    garrison: SeenIn;
    throneGuardians: SeenIn;
  };
}

export function independentsFile(api: IndependentsApi, dom6inspector: string): IndependentsFile {
  return {
    format: 1,
    source: { dom6inspector },
    types: api.all.map((p) => ({
      id: p.id,
      name: p.label,
      eras: api.eras.filter((e) => p.availability.eras.includes(e) || p.availability.specialEras.includes(e)),
      troops: p.recruits.map((u) => u.id),
      commanders: p.commanders.map((u) => u.id),
    })),
    seen: {
      gameVersion: seenJson.gameVersion,
      rolls: seenJson.rolls,
      garrison: seenJson.garrison,
      throneGuardians: seenJson.throneGuardians,
    },
  };
}
