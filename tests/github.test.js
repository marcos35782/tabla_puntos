/**
 * Tests del cliente de GitHub (js/core/github.js) contra una API simulada en memoria.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const { createClient, base64ToUtf8 } = require('../js/core/github');

/** Repo falso: guarda archivos en memoria y responde como la API REST de GitHub. */
function fakeGitHub({ push = true, files = {}, conflictOnce = false } = {}) {
    let head = 'c0';
    const commits = { c0: { tree: 't0' } };
    const trees = { t0: { ...files } };
    const blobs = {};
    const calls = [];
    let n = 0;
    let conflicted = false;

    const json = (status, body) => ({ ok: status < 300, status, json: async () => body });

    async function fetch(url, opts = {}) {
        const method = opts.method || 'GET';
        const path = url.replace('https://api.github.com', '');
        const body = opts.body ? JSON.parse(opts.body) : null;
        calls.push({ method, path, auth: opts.headers.Authorization });
        if (opts.headers.Authorization !== 'Bearer ok') return json(401, { message: 'Bad credentials' });

        if (method === 'GET' && path === '/repos/o/r') return json(200, { default_branch: 'main', permissions: { push } });
        if (method === 'GET' && path === '/user') return json(200, { login: 'marcos' });
        let m;
        if (method === 'GET' && (m = /^\/repos\/o\/r\/contents\/(.+)\?ref=main$/.exec(path))) {
            const p = decodeURIComponent(m[1]);
            const content = trees[commits[head].tree][p];
            return content === undefined ? json(404, { message: 'Not Found' }) : json(200, { content: Buffer.from(content).toString('base64') });
        }
        if (method === 'GET' && path === '/repos/o/r/git/ref/heads/main') return json(200, { object: { sha: head } });
        if (method === 'GET' && (m = /^\/repos\/o\/r\/git\/commits\/(\w+)$/.exec(path))) return json(200, { tree: { sha: commits[m[1]].tree } });
        if (method === 'POST' && path === '/repos/o/r/git/blobs') {
            const sha = `b${++n}`;
            blobs[sha] = Buffer.from(body.content, 'base64').toString('utf8');
            return json(201, { sha });
        }
        if (method === 'POST' && path === '/repos/o/r/git/trees') {
            const sha = `t${++n}`;
            trees[sha] = { ...trees[body.base_tree] };
            body.tree.forEach(e => { trees[sha][e.path] = blobs[e.sha]; });
            return json(201, { sha });
        }
        if (method === 'POST' && path === '/repos/o/r/git/commits') {
            const sha = `c${++n}`;
            commits[sha] = { tree: body.tree, parent: body.parents[0], message: body.message };
            return json(201, { sha });
        }
        if (method === 'PATCH' && path === '/repos/o/r/git/refs/heads/main') {
            if (conflictOnce && !conflicted) {
                conflicted = true;
                return json(422, { message: 'Update is not a fast forward' });
            }
            head = body.sha;
            return json(200, {});
        }
        return json(404, { message: `sin ruta ${method} ${path}` });
    }

    return { fetch, calls, file: p => trees[commits[head].tree][p], headCommit: () => commits[head] };
}

test('verify: token válido con permiso de escritura', async () => {
    const gh = fakeGitHub();
    const info = await createClient({ repo: 'o/r', token: 'ok', fetch: gh.fetch }).verify();
    assert.equal(info.canPush, true);
    assert.equal(info.login, 'marcos');
});

test('verify: token inválido da un mensaje claro', async () => {
    const gh = fakeGitHub();
    await assert.rejects(createClient({ repo: 'o/r', token: 'malo', fetch: gh.fetch }).verify(), /token no es válido/);
});

test('commitFiles: varios archivos en UN commit (texto y binario/base64)', async () => {
    const gh = fakeGitHub({ files: { 'config/drivers.json': '[]' } });
    const client = createClient({ repo: 'o/r', token: 'ok', fetch: gh.fetch });
    const res = await client.commitFiles([
        { path: 'config/drivers.json', text: '[{"name":"Ñandú"}]\n' },
        { path: 'data/raw/s1/monza/2026_12_9_21_0_RACE.json', base64: Buffer.from('{"TrackName":"monza"}').toString('base64') }
    ], 'Prueba');
    assert.match(res.url, /commit\/c\d+/);
    assert.equal(gh.file('config/drivers.json'), '[{"name":"Ñandú"}]\n');
    assert.equal(gh.file('data/raw/s1/monza/2026_12_9_21_0_RACE.json'), '{"TrackName":"monza"}');
    assert.equal(gh.headCommit().message, 'Prueba');
    assert.equal(gh.calls.filter(c => c.method === 'PATCH').length, 1);
});

test('commitFiles: si el repo cambió en el medio, reintenta solo', async () => {
    const gh = fakeGitHub({ conflictOnce: true });
    await createClient({ repo: 'o/r', token: 'ok', fetch: gh.fetch }).commitFiles([{ path: 'a.txt', text: 'hola' }], 'Reintento');
    assert.equal(gh.file('a.txt'), 'hola');
    assert.equal(gh.calls.filter(c => c.method === 'PATCH').length, 2);
});

test('readText: lee UTF-8 y devuelve null si no existe', async () => {
    const gh = fakeGitHub({ files: { 'config/championship.json': '{"title":"Campeón ñ"}' } });
    const client = createClient({ repo: 'o/r', token: 'ok', fetch: gh.fetch });
    assert.equal(await client.readText('config/championship.json'), '{"title":"Campeón ñ"}');
    assert.equal(await client.readText('no/existe.json'), null);
    assert.equal(base64ToUtf8(Buffer.from('árbol').toString('base64')), 'árbol');
});
