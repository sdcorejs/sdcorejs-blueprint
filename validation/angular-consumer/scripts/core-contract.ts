import { createRequire } from 'node:module';

// Node only. Keep package metadata out of the application bundle. A new table API
// must also type-check against the installed declaration in ProductListState.
const core = createRequire(import.meta.url)('@sdcorejs/angular/package.json');
export const tableSearchKey = core.version === '22.3.16' ? 'search' : 'quickSearch';
export const inPageConfirmation = core.version === '22.3.16';
