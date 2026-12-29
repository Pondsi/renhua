function stripJsonNoiseOutsideStrings(text) {
    let out = '';
    let inStr = false;
    let esc = false;
    for (let i = 0; i < text.length; i++) {
        const c = text[i];
        if (inStr) {
            out += c;
            if (esc)
                esc = false;
            else if (c === '\\')
                esc = true;
            else if (c === '"')
                inStr = false;
            continue;
        }
        if (c === '"') {
            inStr = true;
            out += c;
            continue;
        }
        if (c === '/' && text[i + 1] === '/') {
            while (i < text.length && text[i] !== '\n')
                i += 1;
            continue;
        }
        if (c === '/' && text[i + 1] === '*') {
            i += 2;
            while (i < text.length && !(text[i] === '*' && text[i + 1] === '/'))
                i += 1;
            i += 1;
            continue;
        }
        if (c === ',') {
            let j = i + 1;
            while (j < text.length && /\s/.test(text[j]))
                j += 1;
            if (text[j] === '}' || text[j] === ']')
                continue;
        }
        out += c;
    }
    return out;
}
function dropStrayQuotesAfterLiterals(text) {
    let out = '';
    let inStr = false;
    let esc = false;
    for (let i = 0; i < text.length; i++) {
        const c = text[i];
        if (inStr) {
            out += c;
            if (esc)
                esc = false;
            else if (c === '\\')
                esc = true;
            else if (c === '"')
                inStr = false;
            continue;
        }
        if (c === '"') {
            if (/(?:true|false|null|\d)$/.test(out.slice(-16).replace(/\s+$/, '')))
                continue;
            inStr = true;
        }
        out += c;
    }
    return out;
}
function tryParseJsonSlice(slice) {
    try {
        return JSON.parse(slice);
    }
    catch { }
    const denoised = stripJsonNoiseOutsideStrings(slice);
    try {
        return JSON.parse(denoised);
    }
    catch { }
    try {
        return JSON.parse(dropStrayQuotesAfterLiterals(denoised));
    }
    catch {
        return null;
    }
}
function looksLikeJudgeJson(v) {
    if (Array.isArray(v))
        return v.some((x) => x && typeof x === 'object');
    if (!v || typeof v !== 'object')
        return false;
    const r = v;
    if (Array.isArray(r.results))
        return true;
    if ('id' in r || 'unitId' in r)
        return 'pass' in r || 'issues' in r;
    return false;
}
function collectBalancedJsonObjects(text) {
    const found = [];
    const s = dropStrayQuotesAfterLiterals(text.replace(/^\uFEFF/, ''));
    for (let start = 0; start < s.length; start++) {
        const ch0 = s[start];
        if (ch0 !== '{' && ch0 !== '[')
            continue;
        const stack = [];
        let inStr = false;
        let esc = false;
        let okEnd = -1;
        for (let i = start; i < s.length; i++) {
            const c = s[i];
            if (inStr) {
                if (esc)
                    esc = false;
                else if (c === '\\')
                    esc = true;
                else if (c === '"')
                    inStr = false;
                continue;
            }
            if (c === '"') {
                inStr = true;
                continue;
            }
            if (c === '{')
                stack.push('}');
            else if (c === '[')
                stack.push(']');
            else if (c === '}' || c === ']') {
                if (stack[stack.length - 1] !== c)
                    break;
                stack.pop();
                if (stack.length === 0) {
                    okEnd = i;
                    break;
                }
            }
        }
        if (okEnd !== -1) {
            const parsed = tryParseJsonSlice(s.slice(start, okEnd + 1));
            if (parsed !== null && typeof parsed === 'object') {
                found.push(parsed);
                if (looksLikeJudgeJson(parsed))
                    return found;
            }
            start = okEnd;
        }
    }
    return found;
}
function salvageTruncated(raw) {
    const s = dropStrayQuotesAfterLiterals(raw.replace(/^\uFEFF/, ''));
    const results = [];
    let recovered = 0;
    const idRe = /"id"\s*:\s*"([^"]+)"/g;
    let m;
    while ((m = idRe.exec(s)) !== null) {
        const id = m[1];
        const after = s.slice(m.index + m[0].length);
        const arrAt = after.search(/"issues"\s*:\s*\[/);
        if (arrAt === -1)
            continue;
        const open = m.index + m[0].length + arrAt + after.slice(arrAt).indexOf('[');
        const issues = [];
        let depth = 0;
        let inStr = false;
        let esc = false;
        let objStart = -1;
        for (let i = open + 1; i < s.length; i++) {
            const c = s[i];
            if (inStr) {
                if (esc)
                    esc = false;
                else if (c === '\\')
                    esc = true;
                else if (c === '"')
                    inStr = false;
                continue;
            }
            if (c === '"') {
                inStr = true;
                continue;
            }
            if (c === '{') {
                if (depth === 0)
                    objStart = i;
                depth++;
                continue;
            }
            if (c === '}') {
                depth--;
                if (depth === 0 && objStart !== -1) {
                    const parsed = tryParseJsonSlice(s.slice(objStart, i + 1));
                    if (parsed && typeof parsed === 'object') {
                        issues.push(parsed);
                        recovered++;
                    }
                    objStart = -1;
                }
                continue;
            }
            if (c === ']' && depth === 0)
                break;
        }
        if (issues.length)
            results.push({ id, pass: false, issues });
    }
    return results.length ? { results, recovered } : null;
}
export function extractJudgeJson(rawText) {
    const raw = String(rawText ?? '').replace(/^\uFEFF/, '').trim();
    if (!raw)
        return null;
    const direct = tryParseJsonSlice(raw);
    if (direct !== null && typeof direct === 'object')
        return direct;
    const candidates = [];
    const fenceRe = /```(?:json|JSON)?[ \t]*([\s\S]*?)```/g;
    let m;
    while ((m = fenceRe.exec(raw)) !== null) {
        if (m[1] && m[1].trim())
            candidates.push(m[1].trim());
    }
    if ((raw.match(/```/g) || []).length % 2 === 1) {
        const lastFence = raw.lastIndexOf('```');
        const tail = raw.slice(lastFence + 3).replace(/^[a-zA-Z]*[ \t]*\r?\n/, '').trim();
        if (tail.startsWith('{') || tail.startsWith('['))
            candidates.push(tail);
    }
    candidates.push(raw);
    let firstAny = null;
    for (const cand of candidates) {
        const objs = collectBalancedJsonObjects(cand);
        for (const o of objs) {
            if (looksLikeJudgeJson(o))
                return o;
            if (firstAny === null)
                firstAny = o;
        }
    }
    const salvaged = salvageTruncated(raw);
    if (salvaged)
        return { results: salvaged.results, truncatedSalvage: true, recovered: salvaged.recovered };
    return firstAny;
}
export function mergeUnitIssues(lists) {
    const out = [];
    const seen = new Set();
    for (const list of lists) {
        for (const iss of list || []) {
            if (!iss)
                continue;
            const key = `${iss.hard ? 1 : 0}|${iss.ruleId || ''}|${iss.message}`;
            if (seen.has(key))
                continue;
            seen.add(key);
            out.push(iss);
            if (out.length >= 24)
                return out;
        }
    }
    return out;
}
function firstMsg(...vals) {
    for (const v of vals)
        if (typeof v === 'string' && v.trim())
            return v.trim().slice(0, 300);
    return '';
}
export function normalizeJudgeResults(parsed, units, severityById, ruleTextById) {
    let list = [];
    if (Array.isArray(parsed))
        list = parsed;
    else if (parsed && typeof parsed === 'object') {
        const r = parsed;
        if (Array.isArray(r.results))
            list = r.results;
        else if (r.data && typeof r.data === 'object' && Array.isArray(r.data.results)) {
            list = r.data.results;
        }
        else if ('id' in r || 'unitId' in r || 'pass' in r || 'issues' in r)
            list = [r];
    }
    const validIds = new Set(units.map((u) => u.id));
    const issuesById = new Map();
    const assertionLabelsById = new Map();
    const scoresById = new Map();
    for (const rawItem of list) {
        if (!rawItem || typeof rawItem !== 'object' || Array.isArray(rawItem))
            continue;
        const item = rawItem;
        const rawId = item.id ?? item.unitId;
        if (typeof rawId !== 'string' && typeof rawId !== 'number')
            continue;
        const id = String(rawId);
        if (!validIds.has(id))
            continue;
        const collected = [];
        const itemRuleIdRaw = item.ruleId ?? item.rule_id;
        const itemRuleId = typeof itemRuleIdRaw === 'string' || typeof itemRuleIdRaw === 'number' ? String(itemRuleIdRaw).slice(0, 64) : '';
        if (Array.isArray(item.issues)) {
            for (const iss of item.issues.slice(0, 24)) {
                if (typeof iss === 'string') {
                    const msg = iss.trim().slice(0, 300);
                    if (msg)
                        collected.push({ hard: false, message: msg });
                    continue;
                }
                if (!iss || typeof iss !== 'object' || Array.isArray(iss))
                    continue;
                const o = iss;
                const ridRaw = o.ruleId ?? o.rule_id ?? o.rule;
                const rid = typeof ridRaw === 'string' || typeof ridRaw === 'number' ? String(ridRaw).slice(0, 64) : '';
                let hard = o.hard === true;
                if (rid && severityById.has(rid))
                    hard = severityById.get(rid);
                let message = firstMsg(o.message, o.reason, o.desc, o.description, o.detail, o.problem);
                if (!message) {
                    const rt = rid ? ruleTextById.get(rid) : undefined;
                    message = rt ? `违反规则：${rt.slice(0, 180)}` : hard ? '违反硬性规则（模型未给出具体说明）' : '不符合规则要求';
                }
                const snipRaw = o.snippet ?? o.quote;
                const snippet = typeof snipRaw === 'string' && snipRaw.trim() ? snipRaw.slice(0, 120) : '';
                const sugRaw = o.suggestion ?? o.alternative ?? o.replacement;
                const suggestion = typeof sugRaw === 'string' && sugRaw.trim() ? sugRaw.slice(0, 300) : '';
                const gateNum = Number(o.gate);
                const gate = gateNum === 1 || gateNum === 2 ? gateNum : undefined;
                collected.push({
                    ...(rid ? { ruleId: rid } : {}),
                    hard,
                    message,
                    ...(snippet ? { snippet } : {}),
                    ...(suggestion ? { suggestion } : {}),
                    ...(gate !== undefined ? { gate } : {}),
                    ...(o.delete === true ? { delete: true } : {}),
                });
            }
        }
        else {
            const passFalse = item.pass === false || item.pass === 'false';
            if (passFalse) {
                let hard = item.hard === true;
                if (itemRuleId && severityById.has(itemRuleId))
                    hard = severityById.get(itemRuleId);
                const msg = firstMsg(item.message, item.reason, item.feedback) ||
                    (itemRuleId && ruleTextById.get(itemRuleId) ? `违反规则：${ruleTextById.get(itemRuleId).slice(0, 180)}` : hard ? '违反硬性规则' : '未通过规则检查');
                const itemSnipRaw = item.snippet ?? item.quote;
                const itemSnippet = typeof itemSnipRaw === 'string' && itemSnipRaw.trim() ? itemSnipRaw.slice(0, 120) : '';
                collected.push({ ...(itemRuleId ? { ruleId: itemRuleId } : {}), hard, message: msg, ...(itemSnippet ? { snippet: itemSnippet } : {}) });
            }
        }
        const prev = issuesById.get(id) || [];
        issuesById.set(id, mergeUnitIssues([prev, collected]));
        if (Array.isArray(item.assertions)) {
            const labels = [];
            for (const a of item.assertions.slice(0, 60)) {
                if (!a || typeof a !== 'object')
                    continue;
                const rec = a;
                const i = Number(rec.i);
                const label = String(rec.label || '');
                if (Number.isInteger(i) && i >= 0 && ['supported', 'unsupported', 'unknown'].includes(label))
                    labels.push({ i, label });
            }
            if (labels.length)
                assertionLabelsById.set(id, labels);
        }
        const ss = Number(item.semanticScore);
        const fs = Number(item.fluencyScore);
        if (Number.isFinite(ss) || Number.isFinite(fs)) {
            scoresById.set(id, {
                ...(Number.isFinite(ss) ? { semanticScore: Math.max(0, Math.min(6, ss)) } : {}),
                ...(Number.isFinite(fs) ? { fluencyScore: Math.max(0, Math.min(5, fs)) } : {}),
            });
        }
    }
    const byId = {};
    for (const u of units) {
        if (issuesById.has(u.id)) {
            const issues = issuesById.get(u.id);
            const labels = assertionLabelsById.get(u.id);
            const scores = scoresById.get(u.id);
            const meta = { ...(labels ? { assertionLabels: labels } : {}), ...(scores || {}) };
            byId[u.id] = { pass: issues.length === 0, issues, ...(Object.keys(meta).length ? { meta } : {}) };
        }
    }
    const missingIds = units.filter((u) => !byId[u.id]).map((u) => u.id);
    return { byId, missingIds };
}
