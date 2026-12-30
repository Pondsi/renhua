import { readFileSync, existsSync } from 'node:fs';
const cache = new Map();
export function loadExemplars(path) {
    if (!path || typeof path !== 'string')
        return [];
    const hit = cache.get(path);
    if (hit)
        return hit;
    let list = [];
    try {
        if (existsSync(path)) {
            const j = JSON.parse(readFileSync(path, 'utf8'));
            const arr = Array.isArray(j) ? j : (Array.isArray(j?.exemplars) ? j.exemplars : []);
            list = arr.filter((x) => !!x && typeof x.text === 'string' && x.text.trim().length >= 6);
        }
    }
    catch {
        list = [];
    }
    cache.set(path, list);
    return list;
}
function bigrams(s) {
    const t = String(s ?? '').replace(/\s+/g, '');
    const out = new Set();
    for (let i = 0; i + 1 < t.length; i++)
        out.add(t.slice(i, i + 2));
    return out;
}
function jaccard(a, b) {
    if (!a.size || !b.size)
        return 0;
    let inter = 0;
    for (const x of a)
        if (b.has(x))
            inter++;
    return inter / (a.size + b.size - inter);
}
export function retrieveExemplars(text, cfg, genre) {
    if (cfg.exemplarsEnabled === false)
        return [];
    const list = loadExemplars(cfg.exemplarsPath);
    if (!list.length)
        return [];
    const k = Math.max(1, Math.min(8, Number.isFinite(Number(cfg.exemplarsTopK)) ? Number(cfg.exemplarsTopK) : 3));
    const qb = bigrams(text);
    const scored = [];
    for (const e of list) {
        let s = jaccard(qb, bigrams(e.text));
        if (genre && e.genre === genre)
            s += 0.15;
        scored.push({ t: e.text, s });
    }
    scored.sort((a, b) => b.s - a.s);
    const out = [];
    for (const x of scored) {
        if (out.length >= k)
            break;
        if (x.s <= 0)
            continue;
        if (text.includes(x.t) || x.t.includes(text))
            continue;
        out.push(x.t);
    }
    return out;
}
export function renderExemplars(text, cfg, genre) {
    const ex = retrieveExemplars(text, cfg, genre);
    if (!ex.length)
        return '';
    return '【母语范例（仅供风格/节奏参考，体会其自然语气与长短句变化；不要照抄内容，不要引入范例里的事实或话题）】\n'
        + ex.map((t, i) => `${i + 1}. ${t}`).join('\n');
}
