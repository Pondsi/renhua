export function splitAssertions(text, max = 40) {
    const s = String(text ?? '');
    const out = [];
    const re = /[^。！？!?；;\n]+[。！？!?；;]?/g;
    let m;
    while ((m = re.exec(s)) !== null) {
        const raw = m[0];
        const trimmed = raw.trim();
        if (!trimmed)
            continue;
        if (/^\s{0,3}#{1,6}\s/.test(raw))
            continue;
        if (/^\s*(?:[-*+]|\d+[.)、])\s*$/.test(trimmed))
            continue;
        if (/^[=\-*_\s]+$/.test(trimmed))
            continue;
        if (trimmed.length < 6)
            continue;
        out.push({ index: out.length, start: m.index, end: m.index + raw.length, text: trimmed });
        if (out.length >= max)
            break;
    }
    return out;
}
export function supportRatio(labels) {
    let supported = 0;
    let unsupported = 0;
    let unknown = 0;
    for (const l of labels) {
        if (l === 'supported')
            supported++;
        else if (l === 'unsupported')
            unsupported++;
        else
            unknown++;
    }
    const judged = supported + unsupported;
    return { ratio: judged ? supported / judged : 1, supported, unsupported, unknown, judged };
}
const CODE_HINTS = [
    /[;{}]\s*$/, /^\s*(?:const|let|var|function|class|import|export|return|if|for|while|def|print|console\.log)\b/,
    /=>\s*[{(]/, /\w+\s*=\s*[^=]/, /\w+\([^)]*\)\s*[;{]/, /^\s*(?:npm|pip|git|curl|node|python)\s+\S/,
];
const DEAD_CODE_WHITELIST = [
    /@param|@returns?|@throws|@example|@deprecated|@see|@typedef/,
    /TODO|FIXME|XXX|HACK|NOTE|NB|WARNING|IMPORTANT/i,
    /https?:\/\//,
    /示例|例如|比如|伪代码|样例|举例|e\.g\.|i\.e\.|example/i,
    /许可证|版权|copyright|license|SPDX/i,
    /eslint|tslint|prettier|noqa|type:\s*ignore|@ts-|pylint|ruff/,
    /^\s*[#/*\-]+\s*={3,}/,
];
export function detectCommentedCode(commentText) {
    const s = String(commentText ?? '').trim();
    if (!s)
        return { suspect: false, reason: null, whitelisted: false };
    const whitelisted = DEAD_CODE_WHITELIST.some((re) => re.test(s));
    if (whitelisted)
        return { suspect: false, reason: null, whitelisted: true };
    const cjk = (s.match(/[\u4e00-\u9fff]/g) || []).length;
    if (cjk >= 4 && !/[;{}=()]/.test(s))
        return { suspect: false, reason: null, whitelisted: false };
    const hit = CODE_HINTS.find((re) => re.test(s));
    if (!hit)
        return { suspect: false, reason: null, whitelisted: false };
    return { suspect: true, reason: '注释体呈可执行代码形态（疑似被注释掉的死代码）', whitelisted: false };
}
export function auditWaivers(usage) {
    const dead = usage.filter((u) => u.candidates > 0 && u.suppressed === 0);
    const live = usage.filter((u) => u.suppressed > 0);
    return { dead, live, total: usage.length };
}
export function confidenceFromLogprobs(logprobs) {
    if (!logprobs || typeof logprobs !== 'object')
        return null;
    const content = logprobs.content;
    if (!Array.isArray(content) || !content.length)
        return null;
    let sum = 0;
    let n = 0;
    for (const t of content) {
        const lp = t?.logprob;
        if (typeof lp === 'number' && Number.isFinite(lp)) {
            sum += lp;
            n++;
        }
    }
    if (!n)
        return null;
    const mean = sum / n;
    return { confidence: Math.exp(mean), tokens: n };
}
const SYNONYM_GROUPS = [
    ['提升', '提高', '增强', '改善'],
    ['方案', '方法', '途径', '举措'],
    ['重要', '关键', '核心', '至关重要'],
    ['帮助', '协助', '助力', '支持'],
    ['快速', '迅速', '高效', '敏捷'],
];
export function detectSynonymCycling(text, windowChars = 200) {
    const s = String(text ?? '');
    const out = [];
    for (const g of SYNONYM_GROUPS) {
        const hits = [];
        for (const w of g) {
            let i = s.indexOf(w);
            while (i !== -1) {
                hits.push({ w, i });
                i = s.indexOf(w, i + w.length);
            }
        }
        if (hits.length < 3)
            continue;
        hits.sort((a, b) => a.i - b.i);
        for (let k = 0; k + 2 < hits.length; k++) {
            const win = hits.slice(k, k + 3);
            if (win[2].i - win[0].i <= windowChars && new Set(win.map((x) => x.w)).size >= 3) {
                out.push({ group: g, hits: win.map((x) => x.w), index: win[0].i });
                break;
            }
        }
    }
    return out;
}
export function detectPassiveClues(text) {
    const s = String(text ?? '');
    const out = [];
    const re = /(?:被|由|受到|得以|获(?:得)?)(?![动]?词)/g;
    let m;
    while ((m = re.exec(s)) !== null) {
        out.push({ index: m.index, phrase: m[0] });
        if (out.length >= 12)
            break;
    }
    return out;
}
