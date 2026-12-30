import { readdirSync } from 'node:fs';
import { NextRequest } from 'next/server';
import { describe, expect, it } from 'vitest';
import { proxy, STATIC_FILES } from '@/proxy';

const run = (path: string) =>
  proxy(new NextRequest(`http://localhost:3000${path}`));

describe('proxy', () => {
  it.each(['/x1.php', '/x.d/page', '/fr/a.png'])(
    'answers an uncached 404 for %s',
    (path) => {
      const response = run(path);
      expect(response.status).toBe(404);
      expect(response.headers.get('cache-control')).toBe('no-store');
    },
  );

  it.each([...STATIC_FILES, '/vi/a.b'])('lets %s through', (path) => {
    expect(run(path).headers.get('x-middleware-next')).toBe('1');
  });

  it.each(['/apix', '/_nextx', '/fr'])(
    'sends %s to the default language',
    (path) => {
      expect(run(path).headers.get('location')).toBe(
        `http://localhost:3000/vi${path}`,
      );
    },
  );

  it('knows every file in public/', () => {
    const files = readdirSync('public', {
      recursive: true,
      withFileTypes: true,
    })
      .filter((entry) => entry.isFile() && entry.name !== '.gitkeep')
      .map((entry) =>
        `${entry.parentPath}/${entry.name}`.replace(/^public/, ''),
      );
    expect(STATIC_FILES).toEqual(expect.arrayContaining(files));
  });
});
