/** Shared by the pages that act on many ticked papers at once (CalmSelectBar). */

export const papers = (n: number) => `${n} paper${n === 1 ? '' : 's'}`;

const UUID = /^[0-9a-f-]{36}$/i;
export const BULK_MAX = 300;

/** The ticked ids: real uuids only, no repeats. */
export const tickedIds = (form: FormData): string[] =>
  [...new Set(form.getAll('ids').map(String).filter((x) => UUID.test(x)))].slice(0, BULK_MAX);

/**
 * Run one database call per paper, a few at a time, and keep going past
 * failures. `fn` returns an error message, or null when it worked.
 */
export async function eachPaper<T>(list: T[], fn: (item: T) => Promise<string | null>): Promise<{ done: number; errors: string[] }> {
  const AT_ONCE = 6;
  let done = 0;
  const errors: string[] = [];
  for (let i = 0; i < list.length; i += AT_ONCE) {
    const results = await Promise.all(
      list.slice(i, i + AT_ONCE).map((x) => fn(x).catch((e) => (e instanceof Error ? e.message : String(e)))),
    );
    for (const r of results) r === null ? done++ : errors.push(r);
  }
  return { done, errors };
}

/** "Moved 3 papers." plus what did not work, if anything. */
export const bulkResult = (did: string, { done, errors }: { done: number; errors: string[] }): { kind: 'ok' | 'err'; text: string } => ({
  kind: errors.length ? 'err' : 'ok',
  text: `${done || !errors.length ? `${did}.` : 'Nothing was changed.'}${errors.length ? ` Not changed (${errors.length}): ${[...new Set(errors)].slice(0, 5).join(' ')}` : ''}`,
});
