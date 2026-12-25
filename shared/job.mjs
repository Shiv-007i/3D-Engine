// Finds mistakes in a job file before Blender starts. The finished examples are the rule: what all of them have must be there,
// and what has the same name must be of the same kind.
import fs from 'node:fs';
import path from 'node:path';

const kind = (v) =>
  v === null
    ? 'nothing'
    : Array.isArray(v)
      ? 'list'
      : typeof v === 'object'
        ? 'group'
        : typeof v === 'string'
          ? 'text'
          : typeof v;
// may be left out, though every example has it; or is known, though no example uses it
const OPTIONAL = ['seed', 'yardRadius', 'recipe'];
const show = (v) => (JSON.stringify(v) ?? 'nothing').slice(0, 60);

export function faults(job, dir) {
  const examples = fs
      .readdirSync(dir)
      .filter((f) => f.endsWith('.json'))
      .map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'))),
    out = [];
  if (kind(job) !== 'group') return [`expected a group { }, found ${show(job)}`];
  const walk = (mine, theirs, at) => {
    const all = [...new Set(theirs.flatMap(Object.keys))];
    for (const k of all) {
      const seen = theirs.filter((t) => k in t).map((t) => t[k]),
        kinds = [...new Set(seen.map(kind))],
        name = at + k;
      if (!(k in mine)) {
        if (!at && seen.length === examples.length && !OPTIONAL.includes(k))
          out.push(`${name}: is missing; for example ${show(seen[0])}`);
        continue;
      }
      if (!kinds.includes(kind(mine[k])))
        out.push(`${name}: expected a ${kinds.join(' or ')} such as ${show(seen[0])}, found ${show(mine[k])}`);
      else if (kind(mine[k]) === 'group')
        walk(
          mine[k],
          seen.filter((v) => kind(v) === 'group'),
          `${name}.`,
        );
    }
    if (!at)
      for (const k of Object.keys(mine))
        if (!all.includes(k) && !OPTIONAL.includes(k)) out.push(`${k}: is not known here; there are ${all.join(', ')}`);
  };
  walk(job, examples, '');
  return out;
}
