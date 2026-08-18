import { access, mkdir, writeFile } from 'node:fs/promises';

const distDirectory = new URL('../dist/', import.meta.url);

try {
  await access(distDirectory);
} catch {
  throw new Error('Expected dist/ to exist before static artifact generation.');
}

await mkdir(new URL('./blog/', distDirectory), { recursive: true });
await writeFile(new URL('./.nojekyll', distDirectory), '');

console.log('Static artifact hook completed.');
