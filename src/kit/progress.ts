/** Plain progress wording (PLAYBOOK section 22). Say what is happening, with numbers where known. */
export function countOf(n: number, singular: string, plural = `${singular}s`): string {
  return `${n} ${n === 1 ? singular : plural}`;
}

/** e.g. progressDetail('Uploading', 14, 'file') gives "Busy uploading 14 files." */
export function progressDetail(verb: string, n: number, singular: string, plural?: string): string {
  return `Busy ${verb.toLowerCase()} ${countOf(n, singular, plural)}.`;
}

/** Percentage for a determinate bar, clamped to 0 to 100, or undefined when the total is not known. */
export function percent(done: number, total: number): number | undefined {
  if (!Number.isFinite(total) || total <= 0) return undefined;
  return Math.max(0, Math.min(100, Math.round((done / total) * 100)));
}

/** e.g. doneDetail('uploaded', 14, 'file') gives "Done! 14 files uploaded" (no closing full stop, it is a banner). Keeps the title of what was done. */
export function doneDetail(pastVerb: string, n: number, singular: string, plural?: string): string {
  return `Done! ${countOf(n, singular, plural)} ${pastVerb}`;
}
