function splitLinesWithOffsets(src) {
    const out = [];
    const n = src.length;
    let pos = 0;
    while (pos < n) {
        let j = pos;
        while (j < n && src[j] !== '\n' && src[j] !== '\r')
            j += 1;
        let end = j;
        if (src[j] === '\r' && src[j + 1] === '\n')
            end = j + 2;
        else if (src[j] === '\r' || src[j] === '\n')
            end = j + 1;
        out.push({ start: pos, contentEnd: j, text: src.slice(pos, j) });
        pos = end;
    }
    return out;
}
function fenceOpenOf(line) {
    const m = /^ {0,3}(`{3,}|~{3,})(.*)$/.exec(line);
    if (!m)
        return null;
    const marker = m[1];
    const rest = m[2] || '';
    if (marker[0] === '`' && rest.includes('`'))
        return null;
    return { ch: marker[0], len: marker.length };
}
function isFenceClose(line, fence) {
    const m = /^ {0,3}(`+|~+)[ \t]*$/.exec(line);
    if (!m)
        return false;
    const marker = m[1];
    return marker[0] === fence.ch && marker.length >= fence.len;
}
export function findProseSpans(source, opts) {
    const src = String(source ?? '');
    const markdown = opts?.markdown !== false;
    const lines = splitLinesWithOffsets(src);
    const spans = [];
    let fence = null;
    let inHtmlComment = false;
    let curStart = -1;
    let curEnd = -1;
    const flush = () => {
        if (curStart >= 0 && curEnd > curStart) {
            const text = src.slice(curStart, curEnd);
            if (text.trim())
                spans.push({ start: curStart, end: curEnd, text });
        }
        curStart = -1;
        curEnd = -1;
    };
    for (const ln of lines) {
        if (fence) {
            if (isFenceClose(ln.text, fence))
                fence = null;
            continue;
        }
        if (inHtmlComment) {
            if (ln.text.includes('-->'))
                inHtmlComment = false;
            continue;
        }
        const trimmedLeft = ln.text.replace(/^[ \t]+/, '');
        if (trimmedLeft.startsWith('<!--')) {
            flush();
            if (!ln.text.includes('-->', ln.text.indexOf('<!--') + 4))
                inHtmlComment = true;
            continue;
        }
        const fo = fenceOpenOf(ln.text);
        if (fo) {
            flush();
            fence = fo;
            continue;
        }
        if (/^[ \t]*$/.test(ln.text)) {
            flush();
            continue;
        }
        if (markdown && /^ {0,3}(?:([-*_])(?:[ \t]*\1){2,})[ \t]*$/.test(ln.text)) {
            flush();
            continue;
        }
        if (markdown && /^ {0,3}#{1,6}(?:[ \t]+|$)/.test(ln.text)) {
            flush();
            const s = ln.start + (ln.text.length - trimmedLeft.length);
            const e = ln.contentEnd - (ln.text.match(/[ \t]*$/)?.[0].length || 0);
            if (e > s)
                spans.push({ start: s, end: e, text: src.slice(s, e) });
            continue;
        }
        if (curStart < 0)
            curStart = ln.start + (ln.text.length - trimmedLeft.length);
        const trailLen = ln.text.match(/[ \t]*$/)?.[0].length || 0;
        curEnd = ln.contentEnd - trailLen;
    }
    flush();
    return spans;
}
export function stripOuterFence(raw) {
    let s = String(raw ?? '').replace(/^\uFEFF/, '').trim();
    if (s.startsWith('```')) {
        const firstNl = s.indexOf('\n');
        if (firstNl !== -1 && /^```[a-zA-Z0-9_+-]*[ \t]*$/.test(s.slice(0, firstNl)) && s.endsWith('```')) {
            s = s.slice(firstNl + 1, s.length - 3).trim();
        }
    }
    const tagMatch = /^<(text|result|output)>\s*([\s\S]*?)\s*<\/\1>$/.exec(s);
    if (tagMatch)
        s = tagMatch[2].trim();
    return s;
}
export function buildProsePayload(source, opts) {
    const found = findProseSpans(source, { markdown: opts.markdown });
    const units = [];
    const origById = new Map();
    for (let k = 0; k < found.length; k++) {
        const sp = found[k];
        const unitId = `${opts.idPrefix}t${k}`;
        units.push({
            id: unitId,
            channel: opts.channel,
            label: `${opts.label} 段落${k + 1}`,
            text: sp.text,
            format: opts.markdown ? 'markdown' : 'plain',
            ...(opts.context ? { context: opts.context } : {}),
        });
        origById.set(unitId, sp.text);
    }
    return {
        units,
        apply(byId) {
            const parts = [];
            let cursor = 0;
            for (let k = 0; k < found.length; k++) {
                const unitId = `${opts.idPrefix}t${k}`;
                const next = byId[unitId];
                if (typeof next !== 'string' || !next.trim() || next === origById.get(unitId))
                    continue;
                const clean = stripOuterFence(next).trim();
                if (!clean)
                    continue;
                parts.push(source.slice(cursor, found[k].start));
                parts.push(clean);
                cursor = found[k].end;
            }
            parts.push(source.slice(cursor));
            return parts.join('');
        },
    };
}
