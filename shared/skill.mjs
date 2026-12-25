// The header of SKILL.md, read as strictly as a YAML reader would: only "name: word" and one folded text.
export function header(text) {
  const m = text.replaceAll('\r\n', '\n').match(/^---\nname: ([a-z0-9-]{1,64})\ndescription: >-\n((?:  \S.*\n)+)---\n/);
  if (!m)
    throw new Error(
      'SKILL.md: the header must be "name: some-name", then "description: >-" and lines that begin with two spaces',
    );
  const description = m[2]
    .split('\n')
    .map((l) => l.trim())
    .join(' ')
    .trim();
  if (description.length > 1024)
    throw new Error(`SKILL.md: the description has ${description.length} letters, 1024 are allowed`);
  return { name: m[1], description };
}
