import { scanPatternFamilies } from './signals.js';
import { scanIdiom } from './idiom.js';
import { createHash } from 'node:crypto';
import { Buffer } from 'node:buffer';
export function anchorFor(text, snippet, sessionId) {
    if (typeof snippet !== 'string' || !snippet)
        return undefined;
    const idx = String(text ?? '').indexOf(snippet);
    if (idx === -1)
        return undefined;
    const t = String(text);
    return {
        ...(sessionId ? { sessionId } : {}),
        byteOffset: Buffer.byteLength(t.slice(0, idx), 'utf8'),
        length: Buffer.byteLength(snippet, 'utf8'),
        sha8: createHash('sha256').update(snippet, 'utf8').digest('hex').slice(0, 8),
    };
}
const SAFETY_HARD_IDS = new Set(['dr1', 'dr2', 'dr3', 'forbidden-word']);
const SYSTEM_IDS = new Set(['judge-unavailable']);
const ZERO_WIDTH = /[\u200B\u200C\u200D\uFEFF\u00AD]/g;
export function normalizeForMatch(s) {
    return String(s ?? '')
        .replace(ZERO_WIDTH, '')
        .replace(/(?:\.{2,}|…{1,}|·{2,})/g, '')
        .replace(/^[\s「」『』“”"'‘’]+|[\s「」『』“”"'‘’]+$/g, '')
        .replace(/\s+/g, ' ')
        .trim();
}
export function hasEvidence(snippet, text) {
    if (typeof snippet !== 'string')
        return false;
    const raw = String(snippet).replace(ZERO_WIDTH, '');
    const parts = raw.split(/\.{2,}|…+/).map((p) => normalizeForMatch(p)).filter(Boolean);
    const src = normalizeForMatch(text);
    const tightSrc = src.replace(/ /g, '');
    if (parts.length > 1) {
        let pos = 0;
        let tightPos = 0;
        let okPlain = true;
        let okTight = true;
        for (const p of parts) {
            const i = src.indexOf(p, pos);
            if (i === -1)
                okPlain = false;
            else
                pos = i + p.length;
            const tp = p.replace(/ /g, '');
            const j = tightSrc.indexOf(tp, tightPos);
            if (j === -1)
                okTight = false;
            else
                tightPos = j + tp.length;
        }
        return okPlain || okTight;
    }
    const sn = normalizeForMatch(raw);
    if (!sn)
        return false;
    if (src.includes(sn))
        return true;
    const tightSn = sn.replace(/ /g, '');
    return !!tightSn && tightSrc.includes(tightSn);
}
export function applyEvidenceGate(units, reports, rules, log, sessionId, dialogue) {
    let dropped = 0;
    let unverified = 0;
    const out = {};
    const textById = new Map();
    for (const u of units)
        textById.set(u.id, u.text);
    const noDialogue = !dialogue || !dialogue.trim();
    const contrastByUnit = new Map();
    const idiomByUnit = new Map();
    const idiomHits = (id, text) => {
        let h = idiomByUnit.get(id);
        if (!h) {
            h = scanIdiom(text);
            idiomByUnit.set(id, h);
        }
        return h;
    };
    const contrastSpans = (id, text) => {
        let s = contrastByUnit.get(id);
        if (!s) {
            s = scanPatternFamilies(text, 200).filter((p) => p.family === 'contrast')
                .map((p) => ({ start: p.start, end: p.start + p.raw.length, a: p.a, raw: p.raw }));
            contrastByUnit.set(id, s);
        }
        return s;
    };
    const styleOf = (id, iss) => (rules.styleById.has(id) ? rules.styleById.get(id) === true : iss.style === true);
    for (const u of units) {
        const rep = reports[u.id];
        if (!rep)
            continue;
        const text = textById.get(u.id) || '';
        const kept = [];
        for (const iss of rep.issues || []) {
            if (!iss || typeof iss.message !== 'string')
                continue;
            const id = String(iss.ruleId || '');
            if (SYSTEM_IDS.has(id)) {
                kept.push({ ...iss, style: false });
                continue;
            }
            if (iss.deterministic === true) {
                kept.push({ ...iss, style: styleOf(id, iss) });
                continue;
            }
            const evidenced = hasEvidence(iss.snippet, text);
            const style = styleOf(id, iss);
            if (iss.hard) {
                if (evidenced || SAFETY_HARD_IDS.has(id)) {
                    if (!evidenced) {
                        unverified++;
                        kept.push({ ...iss, style, unverified: true });
                    }
                    else {
                        kept.push({ ...iss, style });
                    }
                    continue;
                }
                dropped++;
                log?.(`renhua:drop-unsupported-issue unit=${u.id} rule=${id} hard=true`);
                continue;
            }
            if (!evidenced) {
                dropped++;
                log?.(`renhua:drop-unsupported-issue unit=${u.id} rule=${id}`);
                continue;
            }
            if (id === 'dr8' && iss.gate === 2 && !(typeof iss.suggestion === 'string' && iss.suggestion.trim())) {
                dropped++;
                log?.(`renhua:drop-no-suggestion unit=${u.id} rule=dr8 gate=2`);
                continue;
            }
            if (CLUE_RULES.has(id)) {
                const snip = String(iss.snippet || '');
                const at = text.indexOf(snip);
                const hits = idiomHits(u.id, text);
                const ok = hits.some((h) => h.ruleId === id && ((at !== -1 && at < h.start + h.snippet.length && h.start < at + snip.length)
                    || snip.includes(h.snippet) || h.snippet.includes(snip)));
                if (!ok) {
                    dropped++;
                    log?.(`renhua:drop-unlocated-clue unit=${u.id} rule=${id}`);
                    continue;
                }
            }
            if (id === 'dr8' && noDialogue) {
                const snip = String(iss.snippet || '');
                const at = text.indexOf(snip);
                const hit = contrastSpans(u.id, text).some((s) => (at !== -1 && at < s.end && s.start < at + snip.length) || snip.includes(s.a) || s.raw.includes(snip));
                if (hit) {
                    dropped++;
                    log?.(`renhua:drop-contrast-no-dialogue unit=${u.id} rule=dr8 gate=${iss.gate ?? '-'}`);
                    continue;
                }
            }
            kept.push({ ...iss, style });
        }
        const anchored = kept.map((iss) => {
            const a = anchorFor(text, iss.snippet, sessionId);
            return a ? { ...iss, anchor: a } : iss;
        });
        out[u.id] = { ...rep, issues: anchored, pass: anchored.length === 0 };
    }
    return { reports: out, dropped, unverified };
}
const NUMERIC = /\d+(?:\.\d+)?%?/g;
const DATE = /\d{4}[-/年]\d{1,2}[-/月]\d{1,2}日?/g;
const CLUE_RULES = new Set(['dr13', 'dr14', 'dr15', 'dr16']);
const URL = /https?:\/\/[^\s)）」』"'，。；：！？、\u3000-\u303f\u4e00-\u9fff\uff00-\uffef]+/g;
const HEDGE_ZH = ['可能', '未必', '尚未', '或许', '大概', '约', '至少', '最多', '超过', '仅', '只有', '如果', '若', '除非', '计划', '预计', '不', '没', '无', '未', '别', '勿', '禁止', '必须', '应当'];
const HEDGE_EN = /\b(?:may|might|could|not|never|no|only|if|unless|plan|planned|approximately|about|at least|at most|more than|less than|should|must|unlikely|pending)\b/gi;
function countOf(s, re) {
    const m = s.match(re);
    return m ? m.length : 0;
}
function distinctValues(s, re) {
    return new Set(s.match(re) || []);
}
const UNIT_WORDS = ['毫秒', '分钟', '小时', '次', '个', '秒', '天', '周', '月', '年', '元', '块', '万', '亿', '千', '百', '倍', '人', '条', '行', '字', '页', '台', '份', '件', '种', '类', '步', '轮', '毫秒', 'ms', 'KB', 'MB', 'GB', 'px', 'pt', 'K', 'M', 'G', '%'];
function isFactNumber(text, value) {
    if (value.includes('.') || value.includes('%') || value.replace(/\D/g, '').length >= 3)
        return true;
    let idx = text.indexOf(value);
    while (idx !== -1) {
        const after = text.slice(idx + value.length, idx + value.length + 6).replace(/^\s+/, '');
        if (UNIT_WORDS.some((u) => after.startsWith(u)))
            return true;
        idx = text.indexOf(value, idx + value.length);
    }
    return false;
}
function factNumbers(s) {
    const out = new Set();
    for (const v of s.match(NUMERIC) || [])
        if (isFactNumber(s, v))
            out.add(v);
    return out;
}
function hedgeCount(s) {
    let n = countOf(s, HEDGE_EN);
    for (const w of HEDGE_ZH) {
        let idx = s.indexOf(w);
        while (idx !== -1) {
            n++;
            idx = s.indexOf(w, idx + w.length);
        }
    }
    return n;
}
export function fidelityLimit(origLen, ratio) {
    const r = Number.isFinite(ratio) ? Math.max(1, Math.min(3, ratio)) : 1.25;
    return Math.max(Math.floor(origLen * r), origLen + 20);
}
const LEGIT_REDUP = new Set([
    '看看', '想想', '说说', '谈谈', '试试', '听听', '闻闻', '摸摸', '碰碰', '走走', '跑跑', '跳跳', '笑笑', '哭哭', '闹闹',
    '等等', '算算', '数数', '写写', '画画', '读读', '念念', '记记', '问问', '答答', '帮帮', '陪陪', '送送', '接接',
    '买买', '卖卖', '吃吃', '喝喝', '玩玩', '睡睡', '坐坐', '站站', '停停', '改改', '修修', '查查', '验验', '测测',
    '慢慢', '常常', '往往', '刚刚', '仅仅', '稍稍', '微微', '默默', '悄悄', '连连', '频频', '徐徐', '冉冉', '纷纷',
    '渐渐', '层层', '步步', '面面', '处处', '人人', '天天', '年年', '月月', '日日', '时时', '事事', '样样', '种种',
    '高高', '大大', '小小', '多多', '好好', '远远', '深深', '浅浅', '轻轻', '重重', '快快', '早早', '晚晚', '明明',
    '白白', '清清', '干干', '净净', '整整', '齐齐', '密密', '麻麻', '严严', '实实', '老老', '客客', '气气', '方方',
    '漂漂', '亮亮', '楚楚', '依依', '勃勃', '彬彬', '耿耿', '赫赫', '昏昏', '津津', '井井', '炯炯', '赳赳', '侃侃',
    '落落', '茫茫', '蒙蒙', '面面', '喃喃', '念念', '袅袅', '飘飘', '仆仆', '凄凄', '戚戚', '谦谦', '冉冉', '攘攘',
    '融融', '洒洒', '瑟瑟', '姗姗', '莘莘', '生生', '滔滔', '亭亭', '通通', '偷偷', '团团', '唯唯', '娓娓', '嗡嗡',
    '熙熙', '嘻嘻', '习习', '潇潇', '欣欣', '惺惺', '汹汹', '栩栩', '轩轩', '循循', '奄奄', '扬扬', '洋洋', '摇摇',
    '熠熠', '盈盈', '庸庸', '喁喁', '跃跃', '芸芸', '孜孜', '滋滋', '灼灼', '濯濯', '谆谆', '濯濯', '安安', '稳稳',
]);
function duplicationCorruption(o, c) {
    for (let i = 0; i + 1 < c.length; i++) {
        const ch = c[i];
        if (ch !== c[i + 1] || !/[\u4e00-\u9fff]/.test(ch))
            continue;
        const xx = ch + ch;
        if (LEGIT_REDUP.has(xx) || o.includes(xx))
            continue;
        const prev = c[i - 1] || '';
        const next = c[i + 2] || '';
        if (!prev || !next)
            continue;
        const dedup = prev + ch + next;
        if (o.includes(dedup))
            return `duplicated-char ${xx} (原文有「${dedup}」无「${xx}」)`;
    }
    return null;
}
function sentencesOf(text) {
    return text.split(/(?<=[。！？；!?;\n])/);
}
function isIndicted(sentence, spans) {
    const s = sentence.trim();
    if (!s)
        return false;
    return spans.some((sp) => sentence.includes(sp) || (s.length >= 4 && sp.includes(s)));
}
function unindictedLoss(o, c, spans) {
    for (const raw of sentencesOf(o)) {
        const s = raw.trim();
        if (s.length < 6)
            continue;
        if (isIndicted(raw, spans))
            continue;
        if (!c.includes(s))
            return `unindicted-sentence-altered ${s.slice(0, 40)}`;
    }
    return null;
}
export function protectedTokens(orig, exemptSnippets = []) {
    const o = String(orig ?? '');
    let reduced = o;
    const spans = [...new Set(exemptSnippets.filter((s) => typeof s === 'string' && s.trim()))].sort((a, b) => b.length - a.length);
    for (const s of spans) {
        let idx = reduced.indexOf(s);
        while (idx !== -1) {
            reduced = reduced.slice(0, idx) + reduced.slice(idx + s.length);
            idx = reduced.indexOf(s);
        }
    }
    const out = new Set();
    for (const v of factNumbers(reduced))
        out.add(v);
    for (const re of [DATE, URL])
        for (const v of distinctValues(reduced, re))
            out.add(v);
    return [...out];
}
export function checkFidelity(orig, cand, channel, maxRatio, exemptSnippets = []) {
    const o = String(orig ?? '');
    const c = String(cand ?? '');
    if (!o.trim())
        return { ok: true };
    const limit = fidelityLimit(o.length, maxRatio);
    if (c.length > limit)
        return { ok: false, reason: `length ${c.length} > limit ${limit}` };
    const dup = duplicationCorruption(o, c);
    if (dup)
        return { ok: false, reason: dup };
    let reduced = o;
    const spans = [...new Set(exemptSnippets.filter((s) => typeof s === 'string' && s.trim()))]
        .sort((a, b) => b.length - a.length);
    for (const s of spans) {
        let idx = reduced.indexOf(s);
        while (idx !== -1) {
            reduced = reduced.slice(0, idx) + reduced.slice(idx + s.length);
            idx = reduced.indexOf(s);
        }
    }
    if (channel !== 'code-comment') {
        const lost = unindictedLoss(o, c, spans);
        if (lost)
            return { ok: false, reason: lost };
    }
    for (const re of [DATE, URL]) {
        const ov = distinctValues(reduced, re);
        const cv = distinctValues(c, re);
        for (const v of ov) {
            if (!cv.has(v))
                return { ok: false, reason: `lost-protected-token ${v}` };
        }
    }
    {
        const ov = factNumbers(reduced);
        const cv = factNumbers(c);
        for (const v of ov) {
            if (!cv.has(v))
                return { ok: false, reason: `lost-protected-token ${v}` };
        }
    }
    if (channel !== 'code-comment') {
        const oh = hedgeCount(reduced);
        const ch = hedgeCount(c);
        if (oh - ch >= 2 && c.length < o.length * 0.8) {
            return { ok: false, reason: `hedge-loss ${oh}->${ch} with shrink ${o.length}->${c.length}` };
        }
    }
    return { ok: true };
}
