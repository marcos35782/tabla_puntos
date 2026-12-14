/**
 * Cliente mínimo de la API de GitHub para que el panel admin guarde cambios
 * directo en el repo (sin servidor propio). Cada guardado es UN commit atómico,
 * aunque toque varios archivos, y dispara el deploy automático.
 *
 * El token lo pega el admin una sola vez y queda SOLO en su navegador (localStorage).
 * Debe ser un "fine-grained token" con acceso únicamente a este repo y permiso
 * Contents: Read and write.
 */
(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else {
        root.App = root.App || {};
        root.App.github = api;
    }
})(typeof self !== 'undefined' ? self : this, function () {
    'use strict';

    const API = 'https://api.github.com';

    class GitHubError extends Error {
        constructor(message, status) {
            super(message);
            this.status = status;
        }
    }

    function friendlyError(status, body) {
        if (status === 401) return 'El token no es válido o venció. Volvé a conectarlo.';
        if (status === 403) return 'El token no tiene permiso de escritura en el repo (Contents: Read and write).';
        if (status === 404) return 'No se encontró el repo o el token no tiene acceso a él.';
        if (status === 409 || status === 422) return 'El repo cambió mientras guardabas. Probá de nuevo.';
        return (body && body.message) ? `GitHub respondió: ${body.message}` : `Error de GitHub (${status}).`;
    }

    /** UTF-8 -> base64 (funciona en navegador y en Node). */
    function utf8ToBase64(text) {
        if (typeof Buffer !== 'undefined') return Buffer.from(text, 'utf8').toString('base64');
        const bytes = new TextEncoder().encode(text);
        return bytesToBase64(bytes);
    }

    function bytesToBase64(bytes) {
        if (typeof Buffer !== 'undefined') return Buffer.from(bytes).toString('base64');
        let bin = '';
        const chunk = 0x8000;
        for (let i = 0; i < bytes.length; i += chunk) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
        return btoa(bin);
    }

    function base64ToUtf8(b64) {
        const clean = String(b64).replace(/\s/g, '');
        if (typeof Buffer !== 'undefined') return Buffer.from(clean, 'base64').toString('utf8');
        const bin = atob(clean);
        const bytes = Uint8Array.from(bin, c => c.charCodeAt(0));
        return new TextDecoder().decode(bytes);
    }

    /**
     * @param {{ repo: string, branch?: string, token: string, fetch?: Function }} opts
     */
    function createClient({ repo, branch = 'main', token, fetch: fetchImpl }) {
        const doFetch = fetchImpl || (typeof fetch !== 'undefined' ? fetch.bind(globalThis) : null);
        if (!doFetch) throw new Error('fetch no disponible');
        const encPath = p => p.split('/').map(encodeURIComponent).join('/');

        async function request(method, path, body) {
            let res;
            try {
                res = await doFetch(`${API}${path}`, {
                    method,
                    headers: {
                        Accept: 'application/vnd.github+json',
                        ...(token ? { Authorization: `Bearer ${token}` } : {}),
                        'X-GitHub-Api-Version': '2022-11-28',
                        ...(body ? { 'Content-Type': 'application/json' } : {})
                    },
                    body: body ? JSON.stringify(body) : undefined
                });
            } catch (e) {
                throw new GitHubError('No hay conexión con GitHub. Revisá internet.', 0);
            }
            const data = res.status === 204 ? null : await res.json().catch(() => null);
            if (!res.ok) throw new GitHubError(friendlyError(res.status, data), res.status);
            return data;
        }

        /** Verifica el token: devuelve { login, canPush }. */
        async function verify() {
            const info = await request('GET', `/repos/${repo}`);
            let login = null;
            try { login = (await request('GET', '/user')).login; } catch (e) { /* algunos tokens no pueden leer /user */ }
            const canPush = !!(info.permissions && (info.permissions.push || info.permissions.admin));
            return { login, canPush, defaultBranch: info.default_branch };
        }

        /** Lee un archivo de texto del repo. Devuelve null si no existe. */
        async function readText(path) {
            try {
                const file = await request('GET', `/repos/${repo}/contents/${encPath(path)}?ref=${encodeURIComponent(branch)}`);
                return base64ToUtf8(file.content);
            } catch (e) {
                if (e.status === 404) return null;
                throw e;
            }
        }

        /**
         * Commit atómico de varios archivos.
         * files: [{ path, text }], [{ path, base64 }] o [{ path, delete: true }]
         */
        async function commitFiles(files, message, { retries = 1 } = {}) {
            if (!files.length) throw new GitHubError('No hay archivos para guardar.', 0);
            try {
                const ref = await request('GET', `/repos/${repo}/git/ref/heads/${encodeURIComponent(branch)}`);
                const headSha = ref.object.sha;
                const head = await request('GET', `/repos/${repo}/git/commits/${headSha}`);

                const tree = [];
                for (const f of files) {
                    if (f.delete) {
                        tree.push({ path: f.path, mode: '100644', type: 'blob', sha: null });
                        continue;
                    }
                    const blob = await request('POST', `/repos/${repo}/git/blobs`, {
                        content: f.base64 !== undefined ? f.base64 : utf8ToBase64(f.text),
                        encoding: 'base64'
                    });
                    tree.push({ path: f.path, mode: '100644', type: 'blob', sha: blob.sha });
                }
                const newTree = await request('POST', `/repos/${repo}/git/trees`, { base_tree: head.tree.sha, tree });
                const commit = await request('POST', `/repos/${repo}/git/commits`, { message, tree: newTree.sha, parents: [headSha] });
                await request('PATCH', `/repos/${repo}/git/refs/heads/${encodeURIComponent(branch)}`, { sha: commit.sha });
                return { sha: commit.sha, url: `https://github.com/${repo}/commit/${commit.sha}` };
            } catch (e) {
                // Si alguien commiteó en el medio, se reintenta sobre la versión nueva
                if (retries > 0 && (e.status === 409 || e.status === 422)) return commitFiles(files, message, { retries: retries - 1 });
                throw e;
            }
        }

        /** Últimos commits de la rama: [{ sha, message, date, author }]. */
        async function listCommits(perPage = 10) {
            const list = await request('GET', `/repos/${repo}/commits?sha=${encodeURIComponent(branch)}&per_page=${perPage}`);
            return (list || []).map(c => ({
                sha: c.sha,
                message: (c.commit && c.commit.message) || '',
                date: c.commit && c.commit.author && c.commit.author.date,
                author: (c.author && c.author.login) || (c.commit && c.commit.author && c.commit.author.name) || ''
            }));
        }

        /** Un commit con sus archivos: { sha, message, parent, files: [{ filename, status, previous_filename }] }. */
        async function getCommit(sha) {
            const c = await request('GET', `/repos/${repo}/commits/${sha}`);
            return {
                sha: c.sha,
                message: (c.commit && c.commit.message) || '',
                parent: c.parents && c.parents[0] ? c.parents[0].sha : null,
                files: (c.files || []).map(f => ({ filename: f.filename, status: f.status, previous_filename: f.previous_filename }))
            };
        }

        /** Archivos que cambiaron entre dos commits. */
        async function changedBetween(base, head) {
            const cmp = await request('GET', `/repos/${repo}/compare/${base}...${head}`);
            return (cmp.files || []).map(f => f.filename);
        }

        /** Contenido (base64) de un archivo en un commit dado. Devuelve null si no existía. */
        async function readBase64At(path, ref) {
            try {
                const file = await request('GET', `/repos/${repo}/contents/${encPath(path)}?ref=${encodeURIComponent(ref)}`);
                if (file.content && file.encoding === 'base64') return file.content.replace(/\s/g, '');
                const blob = await request('GET', `/repos/${repo}/git/blobs/${file.sha}`);   // archivos grandes
                return String(blob.content || '').replace(/\s/g, '');
            } catch (e) {
                if (e.status === 404) return null;
                throw e;
            }
        }

        /**
         * Deshace un commit con un commit nuevo que devuelve sus archivos a como estaban antes.
         * Si después alguien cambió esos mismos archivos, no lo hace (para no pisar cambios más nuevos).
         */
        async function revertCommit(sha, message) {
            const target = await getCommit(sha);
            if (!target.parent) throw new GitHubError('Ese cambio no se puede deshacer.', 0);
            const ref = await request('GET', `/repos/${repo}/git/ref/heads/${encodeURIComponent(branch)}`);
            const head = ref.object.sha;
            const touched = target.files.flatMap(f => [f.filename, f.previous_filename].filter(Boolean));
            if (head !== target.sha) {
                const later = new Set(await changedBetween(target.sha, head));
                const clash = touched.filter(p => later.has(p));
                if (clash.length) {
                    throw new GitHubError(`Después de esta publicación se volvieron a cambiar los mismos archivos (${clash.slice(0, 3).join(', ')}). Deshacé primero las más nuevas.`, 0);
                }
            }
            const files = [];
            for (const f of target.files) {
                if (f.status === 'added') { files.push({ path: f.filename, delete: true }); continue; }
                if (f.status === 'renamed') {
                    files.push({ path: f.filename, delete: true });
                    const old = await readBase64At(f.previous_filename, target.parent);
                    if (old !== null) files.push({ path: f.previous_filename, base64: old });
                    continue;
                }
                const before = await readBase64At(f.filename, target.parent);
                files.push(before === null ? { path: f.filename, delete: true } : { path: f.filename, base64: before });
            }
            return commitFiles(files, message || `Deshacer: ${target.message.split('\n')[0]}`);
        }

        return { verify, readText, commitFiles, listCommits, getCommit, changedBetween, readBase64At, revertCommit };
    }

    return { createClient, GitHubError, utf8ToBase64, bytesToBase64, base64ToUtf8 };
});
