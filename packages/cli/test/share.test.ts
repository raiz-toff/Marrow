import { createServer } from 'node:http';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { beforeAll, describe, expect, test } from 'vitest';

const repoRoot = fileURLToPath(new URL('../../..', import.meta.url));
const cli = join(repoRoot, 'packages', 'cli', 'dist', 'index.js');
const validFixture = join(repoRoot, 'fixtures', 'valid', 'small-office.yaml');
const invalidFixture = join(repoRoot, 'fixtures', 'invalid', 'bad-icon.yaml');

function runSync(args: string[]) {
  const res = spawnSync(process.execPath, [cli, ...args], { cwd: repoRoot, encoding: 'utf8' });
  return { status: res.status, stdout: res.stdout, stderr: res.stderr };
}

function runAsync(args: string[]): Promise<{ status: number | null; stdout: string; stderr: string }> {
  return new Promise((resolve) => {
    const child = spawn(process.execPath, [cli, ...args], { cwd: repoRoot });
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (chunk) => {
      stdout += String(chunk);
    });
    child.stderr.on('data', (chunk) => {
      stderr += String(chunk);
    });
    child.on('close', (status) => resolve({ status, stdout, stderr }));
  });
}

beforeAll(() => {
  if (!existsSync(cli)) {
    throw new Error('CLI not built — run npm run compile first');
  }
});

describe('marrow share CLI', () => {
  test('usage and local validation gates before hitting the network', () => {
    expect(runSync(['share']).status).toBe(2);
    expect(runSync(['share', '/no/such/file.yaml']).status).toBe(2);
    expect(runSync(['share', invalidFixture, '--server', 'http://127.0.0.1:1']).status).toBe(1);
  });

  test('posts validated YAML to /api/share and prints live share URL', async () => {
    let receivedBody: Record<string, unknown> | null = null;
    const server = createServer((req, res) => {
      let raw = '';
      req.on('data', (c) => {
        raw += String(c);
      });
      req.on('end', () => {
        receivedBody = JSON.parse(raw) as Record<string, unknown>;
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(
          JSON.stringify({
            ok: true,
            id: 'abc12345',
            url: 'https://marrowdiagram.vercel.app/s/abc12345',
            rawUrl: 'https://marrowdiagram.vercel.app/s/abc12345/raw',
          }),
        );
      });
    });

    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
    const addr = server.address();
    const port = typeof addr === 'object' && addr ? addr.port : 0;

    try {
      const res = await runAsync([
        'share',
        validFixture,
        '--public',
        '--author',
        'raiz-toff',
        '--server',
        `http://127.0.0.1:${port}`,
      ]);
      expect(res.status, res.stderr).toBe(0);
      expect(res.stdout).toContain('https://marrowdiagram.vercel.app/s/abc12345');
      expect(receivedBody).toMatchObject({
        author: 'raiz-toff',
        listed: true,
      });
      expect(String(receivedBody?.['yaml'] || '')).toContain('marrow:');
    } finally {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
  });
});
