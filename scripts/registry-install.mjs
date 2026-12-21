// Clean install check: serves public/r locally, installs every item into a fresh
// Vite + React + TypeScript app with the real shadcn CLI, then typechecks and builds it.
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { mkdtempSync, mkdirSync, readFileSync, readdirSync, writeFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const ROOT = resolve('.');
const PORT = 4466;
const LOCAL = `http://localhost:${PORT}`;
const server = createServer((req, res) => {
  const name = (req.url ?? '').replace(/^\/r\//, '').replace(/[^a-z0-9.-]/gi, '');
  const file = join(ROOT, 'public/r', name);
  if (!name.endsWith('.json') || !existsSync(file)) return res.writeHead(404).end();
  res.writeHead(200, { 'content-type': 'application/json' }).end(readFileSync(file, 'utf8').replaceAll('https://silkui.dev/r/', `${LOCAL}/r/`));
});
await new Promise((r) => server.listen(PORT, r));

const dir = mkdtempSync(join(tmpdir(), 'silk-install-'));
// Async so the local registry server above keeps answering while commands run.
const sh = (cmd) => new Promise((ok, fail) => {
  const p = spawn(cmd, { cwd: dir, shell: true, stdio: 'inherit', env: { ...process.env, CI: '1' } });
  p.on('exit', (code) => (code === 0 ? ok() : fail(new Error(`${cmd} exited with ${code}`))));
});
const w = (p, s) => { mkdirSync(join(dir, p, '..'), { recursive: true }); writeFileSync(join(dir, p), s); };
w('package.json', JSON.stringify({ name: 'silk-install-check', private: true, type: 'module' }, null, 2));
w('index.html', '<!doctype html><html><body><div id="root"></div><script type="module" src="/src/main.tsx"></script></body></html>');
w('tsconfig.json', JSON.stringify({ compilerOptions: { target: 'ES2022', lib: ['ES2023', 'DOM', 'DOM.Iterable'], module: 'ESNext', moduleResolution: 'Bundler', jsx: 'react-jsx', strict: true, noEmit: true, skipLibCheck: true, paths: { '@/*': ['./src/*'] }, types: ['vite/client'] }, include: ['src'] }, null, 2));
w('vite.config.ts', "import { defineConfig } from 'vite';\nimport react from '@vitejs/plugin-react';\nimport { fileURLToPath } from 'node:url';\nexport default defineConfig({ plugins: [react()], resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } } });\n");
w('src/index.css', 'body { margin: 0; }\n');
w('components.json', JSON.stringify({ $schema: 'https://ui.shadcn.com/schema.json', style: 'new-york', rsc: false, tsx: true, tailwind: { config: '', css: 'src/index.css', baseColor: 'neutral', cssVariables: true }, aliases: { components: '@/components', utils: '@/lib/utils', ui: '@/components/ui', lib: '@/lib', hooks: '@/hooks' } }, null, 2));
w('src/lib/utils.ts', 'export const cn = (...c: (string | false | undefined)[]) => c.filter(Boolean).join(" ");\n');

try {
  await sh('npm install --silent --no-audit --no-fund react@19 react-dom@19 && npm install --silent --no-audit --no-fund -D vite@8 @vitejs/plugin-react@6 typescript@6 @types/react@19 @types/react-dom@19');
  const items = readdirSync(join(ROOT, 'public/r')).filter((f) => f.endsWith('.json') && f !== 'silk-foundation.json').map((f) => f.replace(/\.json$/, ''));
  const shadcn = join(ROOT, 'node_modules/.bin/shadcn');
  for (const i of items) await sh(`"${shadcn}" add ${LOCAL}/r/${i}.json --yes --overwrite`);
  // Render every example once so their imports and props typecheck against the installed files.
  const examples = readdirSync(join(ROOT, 'examples')).filter((f) => f.endsWith('.tsx'));
  for (const f of examples) w(`src/examples/${f}`, readFileSync(join(ROOT, 'examples', f), 'utf8').replaceAll('../registry/silk/', '@/components/silk/'));
  w('src/main.tsx', `import { createRoot } from 'react-dom/client';\n${examples.map((f, n) => `import E${n} from './examples/${f.replace(/\.tsx$/, '')}';`).join('\n')}\ncreateRoot(document.getElementById('root')!).render(<>${examples.map((_, n) => `<E${n} />`).join('')}</>);\n`);
  await sh('npx tsc --noEmit -p . && npx vite build --logLevel warn');
  console.log(`install: ${items.length} items installed, ${examples.length} examples typechecked and built in ${dir}`);
} finally {
  server.close();
}
