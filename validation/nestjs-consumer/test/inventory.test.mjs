import assert from 'node:assert/strict';
import test from 'node:test';
import { verify } from '../verify-inventory.mjs';

const id = 'sha256:' + '1'.repeat(64);
const sha = '2'.repeat(40);
const now = Date.parse('2026-02-01T00:00:00Z');
const scanner = { Version: '0.76.1', VulnerabilityDB: { UpdatedAt: new Date(now).toISOString() } };
const report = {
  SchemaVersion: 2, ArtifactType: 'container_image',
  Metadata: { OS: { Family: 'debian', Name: '13' }, ImageID: id,
    ImageConfig: { config: { Labels: { 'org.opencontainers.image.revision': sha } } } },
  Results: [
    { Class: 'os-pkgs', Type: 'debian', Packages: [{ Name: 'libc6', Version: '2' }] },
    { Class: 'lang-pkgs', Type: 'node-pkg', Packages: [
      { Name: '@nestjs/core', Version: '11' }, { Name: '@sdcorejs/nestjs', Version: '1' },
    ] },
  ],
};

test('an unpatched finding still requires review', () => {
  assert.equal(verify(report, scanner, id, sha, now).result, 'NO_FINDINGS');
  const copy = structuredClone(report);
  const finding = { PkgName: 'libc6', InstalledVersion: '2', VulnerabilityID: 'test', Severity: 'HIGH' };
  copy.Results[0].Vulnerabilities = [finding];
  const receipt = verify(copy, scanner, id, sha, now);
  assert.equal(receipt.result, 'REVIEW_REQUIRED');
  assert.equal(receipt.counts.HIGH, 1);
  assert.equal(receipt.fixable, 0);
  finding.FixedVersion = '3';
  assert.equal(verify(copy, scanner, id, sha, now).fixable, 1);
});

test('reject mismatched, stale, partial or suppressed inventory', () => {
  assert.throws(() => verify(report, scanner, id, 'a'.repeat(40), now));
  assert.throws(() => verify(report, scanner, id, sha, now + 86_400_001));
  for (const change of [
    data => { data.Metadata.ImageID = 'other'; },
    data => { data.Results[0].Vulnerabilities = ''; },
    data => data.Results.pop(),
    data => data.Results.shift(),
    data => { data.Results[0].ExperimentalModifiedFindings = [{}]; },
  ]) {
    const copy = structuredClone(report);
    change(copy);
    assert.throws(() => verify(copy, scanner, id, sha, now));
  }
});
