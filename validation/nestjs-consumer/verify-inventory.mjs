import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

export function verify(report, scanner, imageId, revision, now = Date.now()) {
  assert.equal(scanner.Version, '0.76.1');
  const updated = scanner.VulnerabilityDB?.UpdatedAt;
  const age = now - Date.parse(updated);
  assert(age >= 0 && age <= 86_400_000, 'Missing or stale Trivy database');
  assert.match(imageId, /^sha256:[0-9a-f]{64}$/);
  assert.match(revision, /^[0-9a-f]{40}(-dirty)?$/);
  assert.equal(report.SchemaVersion, 2);
  assert.equal(report.ArtifactType, 'container_image');
  const { OS, ImageID, ImageConfig } = report.Metadata;
  assert.equal(ImageID, imageId);
  assert.equal(ImageConfig.config.Labels['org.opencontainers.image.revision'], revision);
  assert.equal(OS.Family, 'debian');
  assert(OS.Name && !OS.EOSL, 'Missing or unsupported OS');

  const debian = new Set();
  const node = new Set();
  const counts = { CRITICAL: 0, HIGH: 0, MEDIUM: 0, LOW: 0, UNKNOWN: 0 };
  let fixable = 0;
  for (const result of report.Results) {
    assert(Array.isArray(result.Packages) && result.Packages.length, 'Empty inventory');
    const packages = result.Class === 'os-pkgs' && result.Type === 'debian' ? debian : node;
    if (packages === node) {
      assert.equal(result.Class, 'lang-pkgs');
      assert.equal(result.Type, 'node-pkg');
    }
    for (const item of result.Packages) {
      assert(item.Name && item.Version);
      packages.add(item.Name);
    }
    assert.deepEqual(result.ExperimentalModifiedFindings ?? [], [], 'Unexpected suppressed findings');
    const findings = result.Vulnerabilities ?? [];
    assert(Array.isArray(findings), 'Invalid vulnerability list');
    for (const finding of findings) {
      assert(finding.VulnerabilityID && finding.PkgName && finding.InstalledVersion);
      assert(Object.hasOwn(counts, finding.Severity));
      counts[finding.Severity]++;
      if (finding.FixedVersion) fixable++;
    }
  }
  assert(debian.has('libc6') && node.has('@nestjs/core') && node.has('@sdcorejs/nestjs'), 'Incomplete inventory');
  const review = Object.values(counts).some(n => n > 0);
  return { revision, imageId, scanner: scanner.Version, updated, counts, fixable,
    result: review ? 'REVIEW_REQUIRED' : 'NO_FINDINGS' };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [dir, id, revision] = process.argv.slice(2);
  const raw = readFileSync(join(dir, 'image.json'));
  const scanner = JSON.parse(readFileSync(join(dir, 'scanner.json')));
  const receipt = verify(JSON.parse(raw), scanner, id, revision);
  receipt.sha256 = createHash('sha256').update(raw).digest('hex');
  writeFileSync(join(dir, 'receipt.json'), JSON.stringify(receipt, null, 2) + '\n');
  console.log(dir, receipt);
  if (receipt.result === 'REVIEW_REQUIRED') console.warn('::warning::Review Trivy findings before release');
}
