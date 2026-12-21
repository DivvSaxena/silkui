// Checks that every registry item in public/r matches the source in registry/silk,
// and (with --live) that silkui.dev serves exactly the same registry files.
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const live = process.argv.includes('--live');
const problems = [];
const index = JSON.parse(readFileSync('registry.json', 'utf8'));
const files = readdirSync('public/r').filter((f) => f.endsWith('.json')).sort();
const names = index.items.map((i) => `${i.name}.json`).sort();
if (JSON.stringify(files) !== JSON.stringify(names)) problems.push(`registry.json lists ${names.join(', ')} but public/r has ${files.join(', ')}`);

for (const f of files) {
  const item = JSON.parse(readFileSync(join('public/r', f), 'utf8'));
  for (const file of item.files ?? []) {
    const src = file.path;
    if (!existsSync(src)) { problems.push(`${f}: ${src} is missing`); continue; }
    if (readFileSync(src, 'utf8') !== file.content) problems.push(`${f}: ${src} differs from the registry content`);
  }
  if (item.meta?.access !== 'free' && item.type !== 'registry:lib') problems.push(`${f}: not marked free`);
  if (live) {
    const res = await fetch(`https://silkui.dev/r/${f}`);
    if (!res.ok) problems.push(`${f}: silkui.dev returned ${res.status}`);
    else if (JSON.stringify(await res.json()) !== JSON.stringify(item)) problems.push(`${f}: silkui.dev serves a different version`);
  }
}

if (problems.length) {
  console.error(problems.map((p) => `✗ ${p}`).join('\n'));
  process.exit(1);
}
console.log(`registry: ${files.length} items consistent${live ? ' with silkui.dev' : ''}`);
