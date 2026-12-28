import { createRequire } from 'node:module';

// Node only. Keep package metadata out of the application bundle. Core 3.15 renamed the table
// option quickSearch to search and replaced window.confirm with its own dialog, so the new contract
// applies from 22.3.15 on. ProductListState type-checks the key against the installed declaration.
const core = createRequire(import.meta.url)('@sdcorejs/angular/package.json');
const since315 = core.version.localeCompare('22.3.15', 'en', { numeric: true }) >= 0;
export const tableSearchKey = since315 ? 'search' : 'quickSearch';
export const inPageConfirmation = since315;
