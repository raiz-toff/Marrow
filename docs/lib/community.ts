import { randomBytes } from 'node:crypto';

export const SHARE_REPO_OWNER = process.env.MARROW_SHARE_REPO_OWNER || 'raiz-toff';
export const SHARE_REPO_NAME = process.env.MARROW_SHARE_REPO_NAME || 'marrow-sharing-diagrams';
export const SHARE_REPO_BRANCH = process.env.MARROW_SHARE_REPO_BRANCH || 'main';
export const SHARE_ID_REGEX = /^[a-z0-9][a-z0-9-]{1,47}$/;

export interface ShareMeta {
  id: string;
  title: string;
  description?: string;
  author?: string;
  listed: boolean;
  nodes: number;
  edges: number;
  zones: number;
  bytes: number;
  createdAt: string;
}

export interface ShareIndex {
  version: number;
  items: ShareMeta[];
}

export function isValidShareId(id: string): boolean {
  return SHARE_ID_REGEX.test(id);
}

/** Generate a short, URL-safe 8-character lowercase alphanumeric share id. */
export function generateShareId(): string {
  const alphabet = 'abcdefghjkmnpqrstuvwxyz23456789';
  const bytes = randomBytes(8);
  let out = '';
  for (let i = 0; i < 8; i++) {
    out += alphabet[bytes[i]! % alphabet.length];
  }
  return out;
}

function getShareToken(): string | undefined {
  const raw = process.env.MARROW_SHARE_GITHUB_TOKEN?.trim();
  return raw || undefined;
}

function rawCdnUrl(relPath: string): string {
  return `https://raw.githubusercontent.com/${SHARE_REPO_OWNER}/${SHARE_REPO_NAME}/${SHARE_REPO_BRANCH}/${relPath}`;
}

function contentsApiUrl(relPath: string): string {
  return `https://api.github.com/repos/${SHARE_REPO_OWNER}/${SHARE_REPO_NAME}/contents/${relPath}?ref=${encodeURIComponent(SHARE_REPO_BRANCH)}`;
}

function githubApiHeaders(token?: string, accept = 'application/vnd.github+json'): Record<string, string> {
  return {
    Accept: accept,
    'User-Agent': 'marrow-docs-community',
    'X-GitHub-Api-Version': '2022-11-28',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

/**
 * Read a file from the public backing repo:
 * 1. Fast GitHub raw CDN (`revalidate` cache, zero API quota).
 * 2. Immediate fallback to GitHub Contents API (`no-store`) so brand-new shares
 *    resolve with 0-second delay before the raw CDN warms up.
 */
async function fetchRepoText(relPath: string, revalidateSeconds: number): Promise<string | null> {
  try {
    const cdnRes = await fetch(rawCdnUrl(relPath), {
      next: { revalidate: revalidateSeconds },
    });
    if (cdnRes.ok) {
      return await cdnRes.text();
    }
  } catch {
    // Fall through to Contents API fallback
  }

  try {
    const apiRes = await fetch(contentsApiUrl(relPath), {
      headers: githubApiHeaders(getShareToken(), 'application/vnd.github.raw+json'),
      cache: 'no-store',
    });
    if (apiRes.ok) {
      return await apiRes.text();
    }
  } catch {
    // Ignore network failure and return null
  }
  return null;
}

export async function listCommunityShares(): Promise<ShareMeta[]> {
  // Prefer Contents API when token is configured so newly published items appear immediately,
  // otherwise use the 30s-revalidated raw CDN index.
  const token = getShareToken();
  if (token) {
    try {
      const apiRes = await fetch(contentsApiUrl('index.json'), {
        headers: githubApiHeaders(token, 'application/vnd.github.raw+json'),
        next: { revalidate: 15 },
      });
      if (apiRes.ok) {
        const parsed = (await apiRes.json()) as ShareIndex;
        if (Array.isArray(parsed.items)) return parsed.items.filter((i) => i.listed);
      }
    } catch {
      // Fallback to raw CDN
    }
  }

  const raw = await fetchRepoText('index.json', 30);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as ShareIndex;
    return Array.isArray(parsed.items) ? parsed.items.filter((i) => i.listed) : [];
  } catch {
    return [];
  }
}

export async function getShareMeta(id: string): Promise<ShareMeta | null> {
  if (!isValidShareId(id)) return null;
  const raw = await fetchRepoText(`shares/${id}/meta.json`, 60);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as ShareMeta;
  } catch {
    return null;
  }
}

export async function getShareYaml(id: string): Promise<string | null> {
  if (!isValidShareId(id)) return null;
  return fetchRepoText(`shares/${id}/topology.yaml`, 60);
}

export async function getShareHtml(id: string): Promise<string | null> {
  if (!isValidShareId(id)) return null;
  return fetchRepoText(`shares/${id}/diagram.html`, 300);
}

async function ghJson<T>(url: string, token: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: {
      ...githubApiHeaders(token),
      ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
      ...(init?.headers || {}),
    },
    cache: 'no-store',
  });
  if (!res.ok) {
    const detail = await res.text().catch(() => '');
    throw new Error(`GitHub API ${res.status}: ${detail.slice(0, 240)}`);
  }
  return (await res.json()) as T;
}

/**
 * Commit `shares/<id>/{meta.json,topology.yaml,diagram.html}` (plus updated
 * `index.json` when `meta.listed === true`) in ONE atomic Git commit on
 * `raiz-toff/marrow-sharing-diagrams`.
 */
export async function publishShareToGitHub(params: {
  meta: ShareMeta;
  yaml: string;
  html: string;
}): Promise<void> {
  const token = getShareToken();
  if (!token) {
    throw new Error('SHARE_TOKEN_MISSING');
  }

  const repoApi = `https://api.github.com/repos/${SHARE_REPO_OWNER}/${SHARE_REPO_NAME}`;
  const { meta, yaml, html } = params;

  const createBlob = async (content: string) => {
    const blob = await ghJson<{ sha: string }>(`${repoApi}/git/blobs`, token, {
      method: 'POST',
      body: JSON.stringify({ content, encoding: 'utf-8' }),
    });
    return blob.sha;
  };

  const [metaBlob, yamlBlob, htmlBlob] = await Promise.all([
    createBlob(JSON.stringify(meta, null, 2) + '\n'),
    createBlob(yaml.endsWith('\n') ? yaml : `${yaml}\n`),
    createBlob(html),
  ]);

  // Retry up to 2 times in case two users publish at the exact same millisecond
  for (let attempt = 0; attempt < 3; attempt++) {
    const ref = await ghJson<{ object: { sha: string } }>(
      `${repoApi}/git/refs/heads/${SHARE_REPO_BRANCH}`,
      token,
    );
    const parentCommitSha = ref.object.sha;
    const parentCommit = await ghJson<{ tree: { sha: string } }>(
      `${repoApi}/git/commits/${parentCommitSha}`,
      token,
    );

    const treeEntries: Array<{ path: string; mode: '100644'; type: 'blob'; sha: string }> = [
      { path: `shares/${meta.id}/meta.json`, mode: '100644', type: 'blob', sha: metaBlob },
      { path: `shares/${meta.id}/topology.yaml`, mode: '100644', type: 'blob', sha: yamlBlob },
      { path: `shares/${meta.id}/diagram.html`, mode: '100644', type: 'blob', sha: htmlBlob },
    ];

    if (meta.listed) {
      let currentItems: ShareMeta[] = [];
      try {
        const idxRes = await fetch(
          `${repoApi}/contents/index.json?ref=${encodeURIComponent(parentCommitSha)}`,
          {
            headers: githubApiHeaders(token, 'application/vnd.github.raw+json'),
            cache: 'no-store',
          },
        );
        if (idxRes.ok) {
          const parsed = (await idxRes.json()) as ShareIndex;
          if (Array.isArray(parsed.items)) currentItems = parsed.items;
        }
      } catch {
        currentItems = [];
      }

      const nextIndex: ShareIndex = {
        version: 1,
        items: [meta, ...currentItems.filter((item) => item.id !== meta.id)].slice(0, 200),
      };
      const indexBlob = await createBlob(JSON.stringify(nextIndex, null, 2) + '\n');
      treeEntries.push({ path: 'index.json', mode: '100644', type: 'blob', sha: indexBlob });
    }

    const newTree = await ghJson<{ sha: string }>(`${repoApi}/git/trees`, token, {
      method: 'POST',
      body: JSON.stringify({
        base_tree: parentCommit.tree.sha,
        tree: treeEntries,
      }),
    });

    const newCommit = await ghJson<{ sha: string }>(`${repoApi}/git/commits`, token, {
      method: 'POST',
      body: JSON.stringify({
        message: `share(${meta.id}): ${meta.title.slice(0, 72)}`,
        tree: newTree.sha,
        parents: [parentCommitSha],
      }),
    });

    const updateRes = await fetch(`${repoApi}/git/refs/heads/${SHARE_REPO_BRANCH}`, {
      method: 'PATCH',
      headers: {
        ...githubApiHeaders(token),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ sha: newCommit.sha, force: false }),
      cache: 'no-store',
    });

    if (updateRes.ok) {
      return;
    }
    if ((updateRes.status !== 422 && updateRes.status !== 409) || attempt === 2) {
      const detail = await updateRes.text().catch(() => '');
      throw new Error(`Failed updating ref (${updateRes.status}): ${detail.slice(0, 200)}`);
    }
  }
}
