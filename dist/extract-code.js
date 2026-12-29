import { DELETE_UNIT } from './pipeline.js';
const C_BLOCK = [['/*', '*/']];
const LANG_BY_EXT = {
    js: { line: ['//'], block: C_BLOCK, tpl: true, regex: true },
    jsx: { line: ['//'], block: C_BLOCK, tpl: true, regex: true },
    mjs: { line: ['//'], block: C_BLOCK, tpl: true, regex: true },
    cjs: { line: ['//'], block: C_BLOCK, tpl: true, regex: true },
    ts: { line: ['//'], block: C_BLOCK, tpl: true, regex: true },
    tsx: { line: ['//'], block: C_BLOCK, tpl: true, regex: true },
    mts: { line: ['//'], block: C_BLOCK, tpl: true, regex: true },
    cts: { line: ['//'], block: C_BLOCK, tpl: true, regex: true },
    jsonc: { line: ['//'], block: C_BLOCK },
    java: { line: ['//'], block: C_BLOCK },
    c: { line: ['//'], block: C_BLOCK },
    h: { line: ['//'], block: C_BLOCK },
    cpp: { line: ['//'], block: C_BLOCK },
    cc: { line: ['//'], block: C_BLOCK },
    cxx: { line: ['//'], block: C_BLOCK },
    hpp: { line: ['//'], block: C_BLOCK },
    hh: { line: ['//'], block: C_BLOCK },
    hxx: { line: ['//'], block: C_BLOCK },
    cs: { line: ['//'], block: C_BLOCK },
    go: { line: ['//'], block: C_BLOCK, rawBacktick: true },
    rs: { line: ['//'], block: C_BLOCK, rawRust: true, lifetimeAware: true },
    swift: { line: ['//'], block: C_BLOCK, tpl: true },
    kt: { line: ['//'], block: C_BLOCK, tpl: true },
    kts: { line: ['//'], block: C_BLOCK, tpl: true },
    scala: { line: ['//'], block: C_BLOCK, tpl: true },
    dart: { line: ['//'], block: C_BLOCK, tpl: true },
    m: { line: ['//'], block: C_BLOCK },
    mm: { line: ['//'], block: C_BLOCK },
    zig: { line: ['//'], block: [] },
    v: { line: ['//'], block: C_BLOCK },
    groovy: { line: ['//'], block: C_BLOCK, tpl: true },
    gradle: { line: ['//'], block: C_BLOCK, tpl: true },
    php: { line: ['//', '#'], block: C_BLOCK },
    css: { line: [], block: C_BLOCK },
    scss: { line: ['//'], block: C_BLOCK },
    less: { line: ['//'], block: C_BLOCK },
    sass: { line: ['//'], block: C_BLOCK },
    py: { line: ['#'], block: [], pyTriple: true },
    pyw: { line: ['#'], block: [], pyTriple: true },
    pyi: { line: ['#'], block: [], pyTriple: true },
    rb: { line: ['#'], block: [] },
    pl: { line: ['#'], block: [] },
    pm: { line: ['#'], block: [] },
    r: { line: ['#'], block: [] },
    jl: { line: ['#'], block: [], pyTriple: true },
    toml: { line: ['#'], block: [], pyTriple: true },
    yaml: { line: ['#'], block: [] },
    yml: { line: ['#'], block: [] },
    ini: { line: ['#'], block: [] },
    cfg: { line: ['#'], block: [] },
    conf: { line: ['#'], block: [] },
    tf: { line: ['#'], block: C_BLOCK },
    hcl: { line: ['#'], block: C_BLOCK },
    nix: { line: ['#'], block: [] },
    ex: { line: ['#'], block: [] },
    exs: { line: ['#'], block: [] },
    cr: { line: ['#'], block: [] },
    sh: { line: ['#'], block: [], dollarBrace: true },
    bash: { line: ['#'], block: [], dollarBrace: true },
    zsh: { line: ['#'], block: [], dollarBrace: true },
    ksh: { line: ['#'], block: [], dollarBrace: true },
    sql: { line: ['--'], block: C_BLOCK, sqlQuotes: true },
    lua: { line: ['--'], block: [['--[[', ']]']], sqlQuotes: true },
    hs: { line: ['--'], block: [['{-', '-}']] },
    elm: { line: ['--'], block: [['{-', '-}']] },
    ada: { line: ['--'], block: [] },
    adb: { line: ['--'], block: [] },
    ads: { line: ['--'], block: [] },
};
const SPECIAL_CODE_FILES = {
    dockerfile: { line: ['#'], block: [] },
    makefile: { line: ['#'], block: [] },
    gnumakefile: { line: ['#'], block: [] },
    'cmakelists.txt': { line: ['#'], block: [] },
    'cmakelists.txt.in': { line: ['#'], block: [] },
};
const FALLBACK_CODE_SPEC = { line: ['//'], block: C_BLOCK };
const MARKDOWN_EXTS = new Set(['md', 'markdown', 'mdx']);
const PLAIN_TEXT_EXTS = new Set(['txt', 'text']);
const NON_CODE_EXTS = new Set([
    'png', 'jpg', 'jpeg', 'gif', 'webp', 'bmp', 'ico', 'svg', 'pdf', 'zip', 'gz', 'tar', '7z', 'rar',
    'docx', 'doc', 'pptx', 'ppt', 'xlsx', 'xls', 'mp3', 'mp4', 'wav', 'mov', 'avi', 'ttf', 'woff', 'woff2',
    'so', 'dll', 'dylib', 'exe', 'bin', 'lock', 'csv', 'tsv', 'json', 'html', 'htm', 'xml', 'vue', 'svelte',
]);
function normalizeExtList(v) {
    const out = new Set();
    if (Array.isArray(v)) {
        for (const x of v) {
            if (typeof x === 'string' && x.trim())
                out.add(x.trim().toLowerCase().replace(/^\.+/, ''));
        }
    }
    return out;
}
export function extOfPath(p) {
    const base = String(p || '').split(/[\\/]/).pop() || '';
    const idx = base.lastIndexOf('.');
    if (idx <= 0)
        return '';
    return base.slice(idx + 1).toLowerCase();
}
export function classifyPath(p, extra) {
    const raw = String(p || '').trim();
    if (!raw)
        return 'unknown';
    const base = raw.split(/[\\/]/).pop() || '';
    const lowerBase = base.toLowerCase();
    if (SPECIAL_CODE_FILES[lowerBase])
        return 'code';
    const ext = extOfPath(raw);
    if (!ext)
        return 'unknown';
    if (MARKDOWN_EXTS.has(ext))
        return 'markdown';
    if (PLAIN_TEXT_EXTS.has(ext))
        return 'plain-text';
    if (LANG_BY_EXT[ext])
        return 'code';
    if (extra) {
        if (normalizeExtList(extra.proseExtensions).has(ext))
            return 'markdown';
        if (normalizeExtList(extra.codeExtensions).has(ext))
            return 'code';
    }
    if (NON_CODE_EXTS.has(ext))
        return 'non-code';
    return 'unknown';
}
function langSpecForPath(p, kind, extra) {
    const lowerBase = (String(p || '').split(/[\\/]/).pop() || '').toLowerCase();
    if (SPECIAL_CODE_FILES[lowerBase])
        return SPECIAL_CODE_FILES[lowerBase];
    const ext = extOfPath(p);
    if (LANG_BY_EXT[ext])
        return LANG_BY_EXT[ext];
    if (kind === 'code')
        return FALLBACK_CODE_SPEC;
    return FALLBACK_CODE_SPEC;
}
function cleanLineBody(raw) {
    return raw.replace(/^[\t ]+/, '').replace(/[\t ]+$/, '');
}
function cleanBlockBody(raw) {
    const lines = raw.split(/\r?\n/).map((ln) => ln.replace(/^[\t ]*\*(?:[\t ]+)?/, '').replace(/[\t ]+$/, ''));
    return lines.join('\n').trim();
}
export function scanComments(source, spec) {
    const src = String(source ?? '');
    const n = src.length;
    const spans = [];
    const stack = [{ type: 'code', braces: 0 }];
    const lineOpeners = [...spec.line].sort((a, b) => b.length - a.length);
    const blockOpeners = spec.block.map(([o, c]) => ({ o, c })).sort((a, b) => b.o.length - a.o.length);
    let lastSig = '';
    let lastWord = '';
    let curIdent = '';
    const regexKeywords = new Set([
        'return', 'typeof', 'case', 'in', 'of', 'instanceof', 'void', 'delete', 'throw', 'yield', 'await', 'else', 'do', 'new',
    ]);
    const isIdentCh = (c) => /[A-Za-z0-9_$]/.test(c);
    const isRePrevPunct = (c) => '(,=:[!&|?{};+-*~^<>%'.includes(c);
    function emitLine(start, bodyStart, bodyEnd, open) {
        const rawBody = src.slice(bodyStart, bodyEnd);
        const text = cleanLineBody(rawBody);
        if (text.trim())
            spans.push({ start, bodyStart, bodyEnd, end: bodyEnd, open, close: '', isLine: true, text, rawBody });
    }
    function emitBlock(start, bodyStart, closeStart, end, open, close) {
        const rawBody = src.slice(bodyStart, closeStart);
        const text = cleanBlockBody(rawBody);
        if (text.trim())
            spans.push({ start, bodyStart, bodyEnd: closeStart, end, open, close, isLine: false, text, rawBody });
    }
    let i = 0;
    while (i < n) {
        const ctx = stack[stack.length - 1];
        const ch = src[i];
        if (ctx.type === 'sq' || ctx.type === 'dq') {
            if (ch === '\\') {
                i += 2;
                continue;
            }
            if (spec.sqlQuotes && ch === (ctx.type === 'sq' ? "'" : '"') && src[i + 1] === ch) {
                i += 2;
                continue;
            }
            if (ch === (ctx.type === 'sq' ? "'" : '"')) {
                stack.pop();
                lastSig = ')';
                lastWord = '';
                curIdent = '';
                i += 1;
                continue;
            }
            if (ch === '\n' || ch === '\r') {
                stack.pop();
                lastSig = '';
                lastWord = '';
                curIdent = '';
                i += 1;
                continue;
            }
            i += 1;
            continue;
        }
        if (ctx.type === 'tsq' || ctx.type === 'tdq') {
            if (ch === '\\') {
                i += 2;
                continue;
            }
            const delim = ctx.type === 'tsq' ? "'''" : '"""';
            if (src.startsWith(delim, i)) {
                stack.pop();
                lastSig = ')';
                lastWord = '';
                curIdent = '';
                i += 3;
                continue;
            }
            i += 1;
            continue;
        }
        if (ctx.type === 'rawbt') {
            if (ch === '`') {
                stack.pop();
                lastSig = ')';
                lastWord = '';
                i += 1;
                continue;
            }
            i += 1;
            continue;
        }
        if (ctx.type === 'rawrust') {
            if (ch === '"') {
                const hashes = ctx.hashes || 0;
                let ok = true;
                for (let k = 0; k < hashes; k++)
                    if (src[i + 1 + k] !== '#') {
                        ok = false;
                        break;
                    }
                if (ok) {
                    stack.pop();
                    lastSig = ')';
                    lastWord = '';
                    i += 1 + hashes;
                    continue;
                }
            }
            i += 1;
            continue;
        }
        if (ctx.type === 'tpl') {
            if (ch === '\\') {
                i += 2;
                continue;
            }
            if (ch === '`') {
                stack.pop();
                lastSig = ')';
                lastWord = '';
                i += 1;
                continue;
            }
            if (ch === '$' && src[i + 1] === '{') {
                stack.push({ type: 'code', fromTpl: true, braces: 0 });
                lastSig = '';
                lastWord = '';
                curIdent = '';
                i += 2;
                continue;
            }
            i += 1;
            continue;
        }
        if (ctx.type === 'regex') {
            if (ch === '\\') {
                i += 2;
                continue;
            }
            if (ch === '\n' || ch === '\r') {
                stack.pop();
                i += 1;
                continue;
            }
            if (ch === '[') {
                ctx.inClass = true;
                i += 1;
                continue;
            }
            if (ch === ']') {
                ctx.inClass = false;
                i += 1;
                continue;
            }
            if (ch === '/' && !ctx.inClass) {
                stack.pop();
                i += 1;
                while (i < n && /[a-zA-Z]/.test(src[i]))
                    i += 1;
                lastSig = ')';
                lastWord = '';
                curIdent = '';
                continue;
            }
            i += 1;
            continue;
        }
        if (ctx.fromTpl && ch === '{') {
            ctx.braces = (ctx.braces || 0) + 1;
            lastSig = ch;
            lastWord = '';
            curIdent = '';
            i += 1;
            continue;
        }
        if (ctx.braces !== undefined && ch === '}') {
            if (ctx.fromTpl && ctx.braces === 0) {
                stack.pop();
                lastSig = '}';
                lastWord = '';
                curIdent = '';
                i += 1;
                continue;
            }
            if ((ctx.braces || 0) > 0)
                ctx.braces = (ctx.braces || 0) - 1;
            lastSig = ch;
            lastWord = '';
            curIdent = '';
            i += 1;
            continue;
        }
        let matchedComment = false;
        for (const b of blockOpeners) {
            if (!src.startsWith(b.o, i))
                continue;
            let open = b.o;
            let bodyStart = i + b.o.length;
            if (b.o === '/*' && src.startsWith('/**', i) && src[i + 3] !== '/') {
                open = '/**';
                bodyStart = i + 3;
            }
            const closeIdx = src.indexOf(b.c, bodyStart);
            const hasClose = closeIdx !== -1;
            const closeStart = hasClose ? closeIdx : n;
            const end = hasClose ? closeIdx + b.c.length : n;
            emitBlock(i, bodyStart, closeStart, end, open, b.c);
            i = end;
            if (curIdent) {
                lastWord = curIdent;
                curIdent = '';
            }
            matchedComment = true;
            break;
        }
        if (matchedComment)
            continue;
        for (const op of lineOpeners) {
            if (!src.startsWith(op, i))
                continue;
            if (op === '#') {
                if (spec.dollarBrace && (ctx.braces || 0) > 0)
                    continue;
                if (src[i - 1] === '$')
                    continue;
                if (i === 0 && src.startsWith('#!', 0)) {
                    let j = i;
                    while (j < n && src[j] !== '\n' && src[j] !== '\r')
                        j += 1;
                    i = j;
                    matchedComment = true;
                    break;
                }
            }
            let j = i + op.length;
            while (j < n && src[j] !== '\n' && src[j] !== '\r')
                j += 1;
            emitLine(i, i + op.length, j, op);
            i = j;
            if (curIdent) {
                lastWord = curIdent;
                curIdent = '';
            }
            matchedComment = true;
            break;
        }
        if (matchedComment)
            continue;
        if (spec.rawRust && (ch === 'r' || (ch === 'b' && src[i + 1] === 'r'))) {
            const startQ = ch === 'b' ? i + 2 : i + 1;
            if (src[startQ] === '"' || src[startQ] === '#') {
                let k = startQ;
                while (src[k] === '#')
                    k += 1;
                if (src[k] === '"') {
                    stack.push({ type: 'rawrust', hashes: k - startQ });
                    i = k + 1;
                    curIdent = '';
                    continue;
                }
            }
        }
        if (spec.pyTriple && (src.startsWith("'''", i) || src.startsWith('"""', i))) {
            stack.push({ type: src.startsWith("'''", i) ? 'tsq' : 'tdq' });
            i += 3;
            lastSig = '';
            lastWord = '';
            curIdent = '';
            continue;
        }
        if (ch === "'") {
            if (spec.lifetimeAware) {
                let closes = -1;
                for (let k = i + 1; k < Math.min(n, i + 6); k++) {
                    if (src[k] === '\n' || src[k] === '\r')
                        break;
                    if (src[k] === '\\') {
                        k += 1;
                        continue;
                    }
                    if (src[k] === "'") {
                        closes = k;
                        break;
                    }
                }
                if (closes === -1) {
                    lastSig = "'";
                    lastWord = '';
                    curIdent = '';
                    i += 1;
                    continue;
                }
            }
            if (!spec.noSingleQuote) {
                stack.push({ type: 'sq' });
                i += 1;
                lastSig = '';
                lastWord = '';
                curIdent = '';
                continue;
            }
        }
        if (ch === '"') {
            stack.push({ type: 'dq' });
            i += 1;
            lastSig = '';
            lastWord = '';
            curIdent = '';
            continue;
        }
        if (ch === '`') {
            if (spec.tpl) {
                stack.push({ type: 'tpl' });
                i += 1;
                lastSig = '';
                lastWord = '';
                curIdent = '';
                continue;
            }
            if (spec.rawBacktick) {
                stack.push({ type: 'rawbt' });
                i += 1;
                lastSig = '';
                lastWord = '';
                curIdent = '';
                continue;
            }
        }
        if (spec.dollarBrace && ch === '$' && src[i + 1] === '{') {
            ctx.braces = (ctx.braces || 0) + 1;
            lastSig = '{';
            lastWord = '';
            curIdent = '';
            i += 2;
            continue;
        }
        if (ch === '/' && spec.regex) {
            if (!lastSig || isRePrevPunct(lastSig) || (lastWord && regexKeywords.has(lastWord))) {
                stack.push({ type: 'regex', inClass: false });
                i += 1;
                lastSig = '';
                lastWord = '';
                curIdent = '';
                continue;
            }
        }
        if (isIdentCh(ch)) {
            curIdent += ch;
            lastSig = ch;
        }
        else {
            if (curIdent) {
                lastWord = curIdent;
                curIdent = '';
            }
            if (!/\s/.test(ch)) {
                lastSig = ch;
                lastWord = '';
            }
        }
        i += 1;
    }
    return spans;
}
export function scanCommentsForPath(source, filePath, extra) {
    const kind = classifyPath(filePath, extra);
    return scanComments(source, langSpecForPath(filePath, kind, extra));
}
export function stripCommentDelimiters(text) {
    let s = String(text ?? '').trim();
    s = s.replace(/^```[a-zA-Z0-9_-]*\s*\n?/, '').replace(/\n?```$/, '').trim();
    if (s.startsWith('/*') && s.endsWith('*/') && s.length >= 4)
        s = s.slice(2, -2).trim();
    s = s.replace(/^\/\/+\s?/, '');
    s = s.replace(/^#\s+/, '');
    s = s.replace(/^--\s+/, '');
    s = s.replace(/^\*(?:\s+|$)/, '');
    s = s.replace(/\s*\*\/\s*$/, '').trim();
    return s;
}
export function lineCommentBody(newBody) {
    const clean = stripCommentDelimiters(newBody).replace(/\s+/g, ' ').replace(/\*\//g, '* /').trim();
    return clean;
}
export function blockCommentBody(newBody) {
    const clean = stripCommentDelimiters(newBody).replace(/\*\//g, '* /').replace(/\s+/g, ' ').trim();
    return clean;
}
export function buildCodeCommentPayload(source, pathForLang, opts) {
    const kind = classifyPath(pathForLang, opts.extra);
    const spec = langSpecForPath(pathForLang, kind, opts.extra);
    const found = scanComments(source, spec);
    const units = [];
    const origByUnitId = new Map();
    const spans = [];
    for (let k = 0; k < found.length; k++) {
        const sp = found[k];
        const unitId = `${opts.idPrefix}c${k}`;
        units.push({
            id: unitId,
            channel: 'code-comment',
            label: `${opts.label} 注释${sp.open}`,
            text: sp.text,
            format: 'plain',
            ...(opts.context ? { context: opts.context } : {}),
        });
        origByUnitId.set(unitId, sp.text);
        spans.push({ unitId, span: sp });
    }
    return {
        units,
        apply(byId) {
            const withDeletion = render(true);
            if (codeSkeleton(withDeletion, spec) === codeSkeleton(source, spec))
                return withDeletion;
            return render(false);
            function render(allowDelete) {
                const parts = [];
                let cursor = 0;
                for (const item of spans) {
                    const { unitId, span } = item;
                    const next = byId[unitId];
                    if (typeof next !== 'string' || next === origByUnitId.get(unitId))
                        continue;
                    if (next === DELETE_UNIT) {
                        if (!allowDelete)
                            continue;
                        const cut = deletionRange(source, span);
                        if (!cut)
                            continue;
                        parts.push(source.slice(cursor, cut.from));
                        if (cut.insert)
                            parts.push(cut.insert);
                        cursor = cut.to;
                        continue;
                    }
                    if (!next.trim())
                        continue;
                    const body = span.isLine ? lineCommentBody(next) : blockCommentBody(next);
                    if (!body)
                        continue;
                    parts.push(source.slice(cursor, span.bodyStart));
                    parts.push(span.isLine ? ` ${body}` : ` ${body} `);
                    cursor = span.bodyEnd;
                }
                parts.push(source.slice(cursor));
                return parts.join('');
            }
        },
    };
}
function deletionRange(source, span) {
    if (!span.isLine)
        return { from: span.start, to: span.end, insert: ' ' };
    const lineStart = source.lastIndexOf('\n', Math.max(0, span.start - 1)) + 1;
    const prefix = source.slice(lineStart, span.start);
    if (prefix.trim()) {
        let ws = span.start;
        while (ws > lineStart && /[ \t]/.test(source[ws - 1]))
            ws--;
        return { from: ws, to: span.end };
    }
    if (lineStart > 0) {
        const prevEnd = lineStart - 1;
        const prevStart = source.lastIndexOf('\n', Math.max(0, prevEnd - 1)) + 1;
        const prevLine = source.slice(prevStart, prevEnd).replace(/\r$/, '');
        if (/\\$/.test(prevLine))
            return null;
    }
    let lineEnd = source.indexOf('\n', span.end);
    lineEnd = lineEnd === -1 ? source.length : lineEnd + 1;
    return { from: lineStart, to: lineEnd };
}
function codeSkeleton(src, spec) {
    const found = scanComments(src, spec);
    let out = '';
    let cursor = 0;
    for (const sp of found) {
        out += src.slice(cursor, sp.start);
        out += ' ';
        cursor = sp.end;
    }
    out += src.slice(cursor);
    return out.replace(/\s+/g, ' ').trim();
}
