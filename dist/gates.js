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
const LEXICALIZED_NEG = [
    '不得不', '不无', '无不', '不错', '不但', '不仅', '不管', '不论', '无论', '不禁', '不由得', '不由',
    '不约而同', '不亦乐乎', '不以为然', '不置可否', '不胫而走', '不谋而合', '不速之客', '不可思议', '不无关系',
    '无所谓', '无非', '无妨', '无怪', '难怪', '未来', '未必', '无疑', '未经', '不迭', '不啻', '不佞',
];
const NEG_MARKERS = ['不得', '不应', '不可', '不能', '不许', '禁止', '切勿', '务必', '不得', '不', '没', '无', '未', '别', '勿', '莫', '非', '否'];
const EXCEPTION_MARKERS = ['除非', '否则', '要不然', '不然', '除此以外', '除此之外'];
function stripLexicalized(s) {
    let out = s;
    for (const w of LEXICALIZED_NEG)
        out = out.split(w).join('');
    return out;
}
function negCount(s) {
    const t = stripLexicalized(s);
    let n = 0;
    for (const w of NEG_MARKERS) {
        let idx = t.indexOf(w);
        while (idx !== -1) {
            n++;
            idx = t.indexOf(w, idx + w.length);
        }
    }
    return n;
}
function negationLoss(reduced, cand) {
    for (const w of EXCEPTION_MARKERS) {
        if (reduced.includes(w) && !cand.includes(w))
            return `lost-exception-marker ${w}`;
    }
    const on = negCount(reduced), cn = negCount(cand);
    if (on > 0 && cn === 0)
        return `negation-polarity-loss ${on}->0`;
    if (on > cn)
        return `negation-loss ${on}->${cn}`;
    return null;
}
function sentCV(text) {
    const ss = text.split(/(?<=[。！？])/).map((s) => s.replace(/\s+/g, '').trim()).filter((s) => s.length >= 8 && /[\u4e00-\u9fff]{4,}/.test(s));
    if (ss.length < 6)
        return null;
    const mean = (a) => a.reduce((s, x) => s + x, 0) / a.length;
    const sd = (a) => { const m = mean(a); return Math.sqrt(a.reduce((s, x) => s + (x - m) ** 2, 0) / Math.max(1, a.length - 1)); };
    const cv = (a) => { const m = mean(a); return m > 0 ? sd(a) / m : 0; };
    return { len: cv(ss.map((s) => s.length)), ttr: cv(ss.map((s) => new Set(s.split('')).size / s.length)), n: ss.length };
}
function varianceCollapse(orig, cand) {
    const o = sentCV(orig), c = sentCV(cand);
    if (!o || !c)
        return null;
    if (o.len >= 0.288 && c.len < o.len * 0.55)
        return `variance-collapse-length ${o.len.toFixed(3)}->${c.len.toFixed(3)} (n=${o.n})`;
    if (o.ttr >= 0.058 && c.ttr < o.ttr * 0.55)
        return `variance-collapse-ttr ${o.ttr.toFixed(3)}->${c.ttr.toFixed(3)} (n=${o.n})`;
    return null;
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
export function checkFidelity(orig, cand, channel, maxRatio, exemptSnippets = [], deStripRatio = 0.4) {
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
        const neg = negationLoss(reduced, c);
        if (neg)
            return { ok: false, reason: neg };
        const rel = relationLoss(reduced, c);
        if (rel)
            return { ok: false, reason: rel };
        const lostUnits = auditFactUnits(reduced, c).filter((u) => u.kind === 'quote' || u.kind === 'name');
        if (lostUnits.length)
            return { ok: false, reason: 'lost-fact-unit ' + lostUnits.map((u) => u.kind + ':' + u.value).join('|') };
        const od = (reduced.match(/的/g) || []).length / Math.max(1, reduced.length);
        const cd = (c.match(/的/g) || []).length / Math.max(1, c.length);
        if (od >= 0.02 && cd < od * deStripRatio && c.length < o.length * 0.9) {
            return { ok: false, reason: `de-density-stripped ${(100 * od).toFixed(1)}%->${(100 * cd).toFixed(1)}% with shrink ${o.length}->${c.length}` };
        }
        const vc = varianceCollapse(o, c);
        if (vc)
            return { ok: false, reason: vc };
    }
    return { ok: true };
}
const QUOTE_RE = /[「『"“]([^」』"”]{2,60})[」』"”]|《([^》]{2,40})》/g;
const NAME_RE = /([\u4e00-\u9fff]{2,4})(?=(?:说|表示|认为|指出|强调|透露|宣布|回应|告诉记者|介绍|坦言|直言))/g;
export function factUnits(text) {
    const out = [];
    const seen = new Set();
    const push = (kind, value) => { const k = kind + ':' + value; if (!seen.has(k)) {
        seen.add(k);
        out.push({ kind, value });
    } };
    for (const v of factNumbers(text))
        push('number', v);
    for (const v of distinctValues(text, DATE))
        push('date', v);
    for (const v of distinctValues(text, URL))
        push('url', v);
    for (const m of text.matchAll(QUOTE_RE))
        push('quote', (m[1] || m[2] || '').trim());
    for (const m of text.matchAll(NAME_RE))
        push('name', m[1]);
    return out.filter((u) => u.value.length >= 2);
}
export function auditFactUnits(orig, cand) {
    const norm = (s) => s.replace(/\s+/g, '').replace(/[，。、；：！？]/g, '').replace(/[０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xFEE0));
    const c = norm(cand);
    return factUnits(orig).filter((u) => !c.includes(norm(u.value)));
}
const REL_UNITS = ['毫秒', '分钟', '小时', '公里', '千米', '千克', '公斤', '毫升', '厘米', '毫米', '毫克', '吨', '升', '次', '个', '只', '条', '张', '把', '台', '件', '种', '类', '天', '日', '周', '月', '年', '元', '块', '万', '亿', '千', '百', '倍', '人', '行', '字', '页', '份', '步', '轮', '成', '折', '米', '克', '秒', 'ms', 'KB', 'MB', 'GB', 'TB', 'px', 'pt', '%', '％'];
const UNIT_NORM = { '千米': '公里', '公斤': '千克', '％': '%', '日': '天' };
const APPROX_WORDS = ['约', '大约', '左右', '上下', '多', '余', '近', '将近', '大概'];
function numUnitBindings(s) {
    const t = s.replace(/\s+/g, '');
    const out = new Set();
    const re = /(\d+(?:\.\d+)?)(%|％)?/g;
    let m;
    while ((m = re.exec(t))) {
        const value = m[1];
        let unit = m[2] ? '%' : '';
        if (!unit) {
            const after = t.slice(m.index + m[0].length);
            for (const u of REL_UNITS) {
                if (after.startsWith(u)) {
                    unit = u;
                    break;
                }
            }
        }
        if (!unit)
            continue;
        out.add(value + '|' + (UNIT_NORM[unit] || unit));
    }
    return out;
}
function hasApprox(s, value, unit) {
    const t = s.replace(/\s+/g, '');
    const bind = value + unit;
    let idx = t.indexOf(bind);
    while (idx !== -1) {
        const before = t.slice(Math.max(0, idx - 3), idx);
        const after = t.slice(idx + bind.length, idx + bind.length + 3);
        if (APPROX_WORDS.some((w) => before.endsWith(w) || after.startsWith(w)))
            return true;
        idx = t.indexOf(bind, idx + bind.length);
    }
    return false;
}
function numUnitLoss(reduced, cand) {
    const ob = numUnitBindings(reduced), cb = numUnitBindings(cand);
    const cValues = new Set(cand.match(/\d+(?:\.\d+)?/g) || []);
    for (const b of ob) {
        if (cb.has(b))
            continue;
        const [value, unit] = b.split('|');
        if (!cValues.has(value))
            continue;
        const cUnit = [...cb].find((x) => x.split('|')[0] === value)?.split('|')[1];
        if (cUnit && cUnit !== unit)
            return `number-unit-changed ${value}${unit}->${value}${cUnit}`;
        if (!cUnit)
            return `number-unit-lost ${value}${unit}`;
    }
    for (const b of ob) {
        if (!cb.has(b))
            continue;
        const [value, unit] = b.split('|');
        const rawUnit = Object.keys(UNIT_NORM).find((k) => UNIT_NORM[k] === unit) || unit;
        if (hasApprox(reduced, value, unit) || hasApprox(reduced, value, rawUnit)) {
            if (!hasApprox(cand, value, unit) && !hasApprox(cand, value, rawUnit))
                return `approx-lost ${value}${unit}`;
        }
    }
    const MULT = /(增加|增长|提高|提升|扩大)(了|到)(\d+(?:\.\d+)?)倍/g;
    const om = new Map();
    for (const m of reduced.matchAll(MULT))
        om.set(m[1] + m[3], m[2]);
    for (const m of cand.matchAll(MULT)) {
        const k = m[1] + m[3];
        if (om.has(k) && om.get(k) !== m[2])
            return `multiplier-semantics-changed ${m[1]}${om.get(k)}${m[3]}倍->${m[1]}${m[2]}${m[3]}倍`;
    }
    return null;
}
function comparativeLoss(reduced, cand) {
    const bi = /([一-鿿A-Za-z0-9]{2,6})比([一-鿿A-Za-z0-9]{2,6})([一-鿿]{1,2})/g;
    const oPairs = new Set();
    for (const m of reduced.matchAll(bi))
        oPairs.add(m[1] + '|' + m[2] + '|' + m[3]);
    for (const m of cand.matchAll(bi)) {
        const rev = m[2] + '|' + m[1] + '|' + m[3];
        if (m[1] !== m[2] && oPairs.has(rev) && !oPairs.has(m[1] + '|' + m[2] + '|' + m[3])) {
            return `comparative-reversed ${m[2]}比${m[1]}${m[3]} (原文 ${m[1]}比${m[2]}${m[3]})`;
        }
    }
    const dirMarkers = [['超过', '>'], ['超越', '>'], ['高于', '>'], ['大于', '>'], ['优于', '>'], ['不如', '<'], ['不及', '<'], ['逊于', '<'], ['低于', '<'], ['小于', '<'], ['劣于', '<']];
    for (const [mk] of dirMarkers) {
        const re = new RegExp('([一-鿿A-Za-z0-9]{2,6})' + mk + '([一-鿿A-Za-z0-9]{2,6})', 'g');
        const oSet = new Set();
        for (const m of reduced.matchAll(re))
            oSet.add(m[1] + '|' + m[2]);
        for (const m of cand.matchAll(re)) {
            if (m[1] !== m[2] && oSet.has(m[2] + '|' + m[1]) && !oSet.has(m[1] + '|' + m[2])) {
                return `comparative-reversed ${m[2]}${mk}${m[1]} (原文 ${m[1]}${mk}${m[2]})`;
            }
        }
    }
    const sup = /最([一-鿿]{1,4})/g;
    for (const m of reduced.matchAll(sup)) {
        const x = m[1];
        const after = reduced.slice(m.index + m[0].length, m.index + m[0].length + 2);
        if (after.startsWith('之一'))
            continue;
        if (cand.includes('最' + x + '之一'))
            return `uniqueness-lost 最${x}->最${x}之一`;
    }
    return null;
}
const PROP_NEG = [['不认为', '认为'], ['不觉得', '觉得'], ['不承认', '承认'], ['不相信', '相信'], ['不同意', '同意'], ['否认', '承认'], ['并非', '是']];
function negScopeLoss(reduced, cand) {
    const rc = stripLexicalized(reduced);
    const cc = stripLexicalized(cand);
    for (const [cue, verb] of PROP_NEG) {
        if (!rc.includes(cue))
            continue;
        let idx = cc.indexOf(verb);
        while (idx !== -1) {
            const prev = idx > 0 ? cc[idx - 1] : '';
            if (!['不', '非', '没', '未', '否'].includes(prev))
                return `negation-scope-shift ${cue}->${verb}（命题否定被肯定/移动）`;
            idx = cc.indexOf(verb, idx + verb.length);
        }
    }
    return null;
}
const DATE_EVENT = /(\d{4}年(?:\d{1,2}月(?:\d{1,2}日)?)?|\d{4}[-/]\d{1,2}[-/]\d{1,2})([一-鿿]{0,8}?)(成立|发布|上市|出生|收购|创立|建成|开通|宣布|创办|设立)/g;
function dateEntityLoss(reduced, cand) {
    const ot = [...reduced.matchAll(DATE_EVENT)].map((m) => ({ date: m[1], subj: m[2], verb: m[3] }));
    const ct = [...cand.matchAll(DATE_EVENT)].map((m) => ({ date: m[1], subj: m[2], verb: m[3] }));
    const sameSubj = (a, b) => a === b || a.includes(b) || b.includes(a);
    for (const o of ot) {
        for (const c of ct) {
            if (o.date === c.date && o.verb === c.verb && !sameSubj(o.subj, c.subj) && o.subj && c.subj) {
                return `date-entity-changed ${o.date}${o.subj}${o.verb}->${c.date}${c.subj}${c.verb}`;
            }
            if (o.verb === c.verb && sameSubj(o.subj, c.subj) && o.subj && o.date !== c.date) {
                return `date-attachment-changed ${o.date}${o.subj}${o.verb}->${c.date}${c.subj}${c.verb}`;
            }
        }
    }
    return null;
}
export function relationLoss(reduced, cand) {
    return numUnitLoss(reduced, cand) || comparativeLoss(reduced, cand) || negScopeLoss(reduced, cand) || dateEntityLoss(reduced, cand);
}
