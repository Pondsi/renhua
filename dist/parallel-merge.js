const GRADIENT_MARKERS = ['甚至', '更', '尤其', '特别', '不仅', '不但', '何况', '况且'];
const REPETITION_MARKERS = ['同样', '也', '亦', '还', '又'];
const NON_EXHAUSTIVE = ['等', '等等', '之一', '例如', '比如', '诸如', '之类'];
const VERB_ANCHORS = ['没有', '没', '不', '未能', '未', '无', '是', '在', '有', '能', '会', '要', '可以', '属于', '喜欢', '支持', '反对'];
function splitClauses(text) {
    const out = [];
    const re = /[^，。；,;!！?？\n]+[，；,;]?/g;
    let m;
    while ((m = re.exec(text))) {
        const raw = m[0];
        const sep = /[，；,;]$/.test(raw) ? raw.slice(-1) : '';
        const body = (sep ? raw.slice(0, -1) : raw).trim();
        if (body)
            out.push({ body, start: m.index, end: m.index + raw.length, sep });
    }
    return out;
}
function stripRepetition(s) {
    let out = s;
    for (const w of REPETITION_MARKERS)
        out = out.split(w).join('');
    return out.trim();
}
function commonSuffix(strs) {
    if (strs.length < 2)
        return '';
    const minLen = Math.min(...strs.map((s) => s.length));
    let i = 0;
    while (i < minLen && strs.every((s) => s[s.length - 1 - i] === strs[0][strs[0].length - 1 - i]))
        i++;
    return i > 0 ? strs[0].slice(strs[0].length - i) : '';
}
function commonPrefix(strs) {
    if (strs.length < 2)
        return '';
    const minLen = Math.min(...strs.map((s) => s.length));
    let i = 0;
    while (i < minLen && strs.every((s) => s[i] === strs[0][i]))
        i++;
    return i > 0 ? strs[0].slice(0, i) : '';
}
function hasVerbAnchor(s) {
    return VERB_ANCHORS.some((v) => s.includes(v));
}
function insertDou(predicate) {
    let best = -1;
    for (const v of VERB_ANCHORS) {
        const idx = predicate.indexOf(v);
        if (idx !== -1 && (best === -1 || idx < best))
            best = idx;
    }
    if (best === -1)
        return predicate;
    return predicate.slice(0, best) + '都' + predicate.slice(best);
}
function samePolarity(clauses) {
    const neg = clauses.map((c) => /没有|没|不|未|无|非/.test(c));
    return neg.every((x) => x === neg[0]);
}
function buildCandidate(group, text) {
    const bodies = group.map((c) => c.body);
    if (bodies.some((b) => GRADIENT_MARKERS.some((g) => b.includes(g))))
        return null;
    const norm = bodies.map(stripRepetition);
    const n = norm.length;
    const minShared = n >= 3 ? 3 : 6;
    const Qs = commonSuffix(norm);
    const Qp = commonPrefix(norm);
    const suffixOk = Qs.length >= minShared && (n >= 3 || hasVerbAnchor(Qs));
    const prefixOk = Qp.length >= minShared && (n >= 3 || hasVerbAnchor(Qp));
    if (!suffixOk && !prefixOk)
        return null;
    const useSuffix = Qs.length >= Qp.length;
    const shared = useSuffix ? Qs : Qp;
    const slots = norm.map((b) => (useSuffix ? b.slice(0, b.length - shared.length) : b.slice(shared.length)).trim());
    if (slots.some((x) => !x || x.length < 2 || x.length > 12))
        return null;
    if (new Set(slots).size !== slots.length)
        return null;
    if (!samePolarity(norm))
        return null;
    if (norm.some((b, k) => b !== (useSuffix ? slots[k] + shared : shared + slots[k])))
        return null;
    const rawAll = bodies.join('，');
    const exhaustive = !NON_EXHAUSTIVE.some((w) => rawAll.includes(w));
    const merged = useSuffix
        ? slots.join('、') + (exhaustive ? insertDou(shared) : shared)
        : shared + slots.join('、');
    return {
        start: group[0].start, end: group[group.length - 1].end,
        raw: text.slice(group[0].start, group[group.length - 1].end),
        clauses: bodies, slots, predicate: shared, exhaustive, merged,
    };
}
export function scanParallelMerge(text, cap = 50) {
    const clauses = splitClauses(text);
    const out = [];
    let i = 0;
    while (i < clauses.length && out.length < cap) {
        const run = [clauses[i]];
        let j = i;
        while (j + 1 < clauses.length && /[，；,;]/.test(clauses[j].sep)) {
            run.push(clauses[j + 1]);
            j++;
        }
        if (run.length >= 2) {
            let found = null;
            for (let n = run.length; n >= 2 && !found; n--) {
                for (let s = 0; s + n <= run.length; s++) {
                    const cand = buildCandidate(run.slice(s, s + n), text);
                    if (cand) {
                        found = cand;
                        break;
                    }
                }
            }
            if (found)
                out.push(found);
        }
        i = j + 1;
    }
    return out;
}
export function renderParallelMerge(cands) {
    if (!cands.length)
        return '';
    return '并列小句合并候选（提取公因式。判机械/有意义：差异项近义平铺、无递进无情感增量＝机械→合并；命中任一＝有意义→保留：①递进不仅/甚至/更/尤其且量级升级（同样/也/亦/还表「另一项也如此」是纯重复＝机械信号，非递进）②对举/格言/谚语③语义递进（差异项非近义、有层次深化）④情感蓄势/反复咏叹⑤climactic逐步推进⑥咏叹/哲思语气（或许/也许/啊重复，或由具体到抽象）。拿不准偏保留。非穷尽举例（等/之一）不加「都」）：\n'
        + cands.map((c) => `- 原「${c.raw.slice(0, 80)}」→ 建议「${c.merged}」${c.exhaustive ? '' : '（非穷尽，不加都）'}`).join('\n');
}
