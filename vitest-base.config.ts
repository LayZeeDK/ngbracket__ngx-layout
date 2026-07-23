import { defineConfig } from 'vitest/config';
import { fileURLToPath, URL } from 'node:url';

const workspacePath = (path: string) =>
  fileURLToPath(new URL(path, import.meta.url));

/**
 * Base Vitest configuration merged by the Angular `@angular/build:unit-test`
 * builder (referenced via the `runnerConfig` option in angular.json).
 *
 * `restoreMocks` restores spies created with `vi.spyOn` before each test,
 * matching the per-test spy sandboxing that the previous Karma/Jasmine
 * setup provided. Specs re-create their spies in `beforeEach`, so call
 * counts must start fresh for every test.
 */
export default defineConfig({
  resolve: {
    alias: [
      {
        find: '@ngbracket/ngx-layout/_private-utils/testing',
        replacement: workspacePath(
          './projects/libs/flex-layout/_private-utils/testing',
        ),
      },
      {
        find: '@ngbracket/ngx-layout/_private-utils',
        replacement: workspacePath(
          './projects/libs/flex-layout/_private-utils',
        ),
      },
      {
        find: '@ngbracket/ngx-layout/core',
        replacement: workspacePath('./projects/libs/flex-layout/core'),
      },
      {
        find: '@ngbracket/ngx-layout/extended',
        replacement: workspacePath('./projects/libs/flex-layout/extended'),
      },
      {
        find: '@ngbracket/ngx-layout/flex',
        replacement: workspacePath('./projects/libs/flex-layout/flex'),
      },
      {
        find: '@ngbracket/ngx-layout/grid',
        replacement: workspacePath('./projects/libs/flex-layout/grid'),
      },
      {
        find: '@ngbracket/ngx-layout/server',
        replacement: workspacePath('./projects/libs/flex-layout/server'),
      },
      {
        find: '@ngbracket/ngx-layout',
        replacement: workspacePath('./projects/libs/flex-layout/public-api.ts'),
      },
    ],
  },
  test: {
    restoreMocks: true,
  },
});
