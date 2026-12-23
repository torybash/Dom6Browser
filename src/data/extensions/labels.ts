import type { Row } from '../tsv';

/** Drops labels that say only "<Unknown>", which a browser takes for a tag. Such a weapon then shows "Special". */
export function dropUnknownLabels(labels: Row[]): void {
  labels.splice(0, labels.length, ...labels.filter((r) => r.bit_name?.trim() !== '<Unknown>'));
}
