// Shared by the scripts in this folder. Keys only come from .env.
try {
  process.loadEnvFile();
} catch {} // No .env: then only what is published can be read.

export const PROJECT = 'r8ceqzox';
const HOST = `https://${PROJECT}.api.sanity.io/v2026-12-01`;

/** A clear message in Dutch, because the owner reads it. */
export const stop = (message) => {
  console.error(`\n${message}\n`);
  process.exit(1);
};

export async function call(path, { token, ...options } = {}) {
  let problem;
  for (let attempt = 1; attempt <= 4; attempt++) {
    try {
      const response = await fetch(path.startsWith('https:') ? path : HOST + path, {
        ...options,
        headers: { ...options.headers, ...(token && { Authorization: `Bearer ${token}` }) },
        signal: AbortSignal.timeout(120_000),
      });
      if (response.ok) return response;
      problem = new Error(`Sanity antwoordt ${response.status}: ${(await response.text()).slice(0, 400)}`);
      if (response.status < 500 && response.status !== 429) break;
    } catch (error) {
      problem = error;
    }
    await new Promise((resolve) => setTimeout(resolve, attempt * 1000));
  }
  throw problem;
}

export const query = async (dataset, groq, token) =>
  (await (await call(`/data/query/${dataset}?perspective=raw&query=${encodeURIComponent(groq)}`, { token })).json()).result;

export const mutate = async (dataset, mutations, token) =>
  (await call(`/data/mutate/${dataset}?returnIds=true`, {
    method: 'POST', token, headers: { 'content-type': 'application/json' }, body: JSON.stringify({ mutations }),
  })).json();

export const upload = async (dataset, bytes, type, filename, token) =>
  (await (await call(`/assets/images/${dataset}?filename=${encodeURIComponent(filename)}`, {
    method: 'POST', token, headers: { 'content-type': type }, body: bytes,
  })).json()).document;

/** Photos have a fixed name made from their content, so they can be checked. */
export const TYPES = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', gif: 'image/gif', svg: 'image/svg+xml', avif: 'image/avif', heic: 'image/heic', heif: 'image/heif', tif: 'image/tiff', tiff: 'image/tiff' };
