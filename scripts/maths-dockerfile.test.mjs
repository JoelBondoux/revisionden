import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

/**
 * F55: Docker Hub refuses anonymous base-image pulls from CI runners (401 and 429 from
 * auth.docker.io), so the maths engine image pulls the same official image through Google's
 * Docker Hub mirror, pinned by digest so the build is the same everywhere.
 */
const dockerfile = readFileSync(new URL('../services/maths/Dockerfile', import.meta.url), 'utf8');
const froms = dockerfile
  .split('\n')
  .map((line) => line.trim())
  .filter((line) => /^FROM\s/i.test(line))
  .map((line) => line.split(/\s+/)[1]);

test('the maths engine Dockerfile has a base image', () => {
  assert.ok(froms.length > 0);
});

test('every base image names a registry host, never a bare Docker Hub name', () => {
  for (const image of froms) {
    const first = image.split('/')[0];
    assert.ok(
      image.includes('/') && (first.includes('.') || first.includes(':')),
      `${image} would be pulled from Docker Hub`,
    );
    assert.ok(!/^(docker\.io|registry-1\.docker\.io|index\.docker\.io)\//.test(image), image);
  }
});

test('the python base comes from mirror.gcr.io and is pinned by digest', () => {
  const python = froms.find((image) => image.includes('/library/python:'));
  assert.ok(python, 'no python base image');
  assert.match(python, /^mirror\.gcr\.io\/library\/python:3\.13-slim@sha256:[0-9a-f]{64}$/);
});
