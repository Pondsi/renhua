import { DELETE_UNIT } from './pipeline.js';
import { buildCodeCommentPayload, classifyPath } from './extract-code.js';
import { buildProsePayload, stripOuterFence } from './extract-text.js';
function cloneJson(v) {
    return JSON.parse(JSON.stringify(v ?? {}));
}
function nonBlankStr(v) {
    return typeof v === 'string' && v.trim().length > 0;
}
function clip(s, max) {
    const t = String(s || '');
    return t.length <= max ? t : t.slice(0, max) + '…';
}
function firstStr(...vals) {
    for (const v of vals)
        if (typeof v === 'string' && v.trim())
            return v;
    return '';
}
function pickText(next, orig) {
    if (typeof next !== 'string' || next === orig)
        return orig;
    if (next === DELETE_UNIT)
        return '';
    if (!next.trim())
        return orig;
    const clean = stripOuterFence(next).trim();
    return clean || orig;
}
function attachNeighbors(units, each = 150) {
    for (let i = 0; i < units.length; i++) {
        const prev = i > 0 ? units[i - 1].text : '';
        const next = i + 1 < units.length ? units[i + 1].text : '';
        if (!prev && !next)
            continue;
        const nb = `相邻文字(只读参考，问题只报当前 id)：前「${clip(prev, each)}」后「${clip(next, each)}」`;
        units[i] = { ...units[i], context: [units[i].context, nb].filter(Boolean).join('\n') };
    }
    return units;
}
function buildFieldMappingsPayload(mappings, opts) {
    const units = attachNeighbors(mappings.map((m) => ({
        id: m.id,
        channel: opts.channel,
        label: m.label,
        text: m.origText,
        format: opts.format,
        ...(opts.context ? { context: opts.context } : {}),
    })));
    return {
        units,
        rebuild(byId) {
            const out = cloneJson(opts.baseArgs);
            for (const m of mappings) {
                const next = pickText(byId[m.id], m.origText);
                if (next !== m.origText)
                    m.write(out, next);
            }
            protectArgs(out, opts.baseArgs);
            return { args: out };
        },
    };
}
function protectArgs(out, orig) {
    const locked = ['path', 'file_path', 'filePath', 'oldText', 'old_string', 'replaceAll', 'replace_all', 'append', 'allowEmpty', 'pageSize'];
    for (const k of locked) {
        if (Object.prototype.hasOwnProperty.call(orig, k))
            out[k] = cloneJson(orig[k]);
    }
    return out;
}
export function extractPayload(req, config) {
    const cfg = config || {};
    const ugMax = (() => {
        const n = Math.floor(Number(cfg.userGoalMaxChars));
        return Number.isFinite(n) ? Math.max(50, Math.min(2000, n)) : 500;
    })();
    const ug = req && req.meta && typeof req.meta.userGoal === 'string' ? clip(req.meta.userGoal.trim(), ugMax) : '';
    const extraExts = { codeExtensions: cfg.codeExtensions, proseExtensions: cfg.proseExtensions };
    const joinCtx = (parts) => {
        const s = parts.filter((x) => !!x && !!x.trim()).join('；');
        return s ? clip(s, 1400) : undefined;
    };
    const ugCtx = ug ? `用户目标(仅供参考)：${ug}` : '';
    if (!req || typeof req !== 'object') {
        return { units: [], rebuild: () => ({ args: {} }) };
    }
    if (req.kind === 'reply') {
        const origText = typeof req.text === 'string' ? req.text : '';
        if (!origText.trim())
            return { units: [], rebuild: () => ({ text: origText }) };
        const ctx = joinCtx([ugCtx]);
        return {
            units: [{
                    id: 'u0',
                    channel: 'reply',
                    label: '回复正文',
                    text: origText,
                    format: 'markdown',
                    ...(ctx ? { context: ctx } : {}),
                }],
            rebuild: (byId) => ({ text: pickText(byId.u0, origText) }),
        };
    }
    const tool = String(req.tool || '');
    const origArgs = req.args && typeof req.args === 'object' && !Array.isArray(req.args) ? req.args : {};
    const passThrough = () => {
        const base = cloneJson(origArgs);
        return { units: [], rebuild: () => ({ args: protectArgs(cloneJson(base), origArgs) }) };
    };
    const pathStr = firstStr(origArgs.path, origArgs.file_path, origArgs.filePath);
    const fileCtx = pathStr ? `目标文件：${clip(pathStr, 200)}` : '';
    const isEditTool = tool === 'edit_file' || tool === 'patch_file' || tool === 'replace_in_file' || tool === 'edit';
    if (isEditTool) {
        const fieldOrder = tool === 'edit' ? ['new_string', 'newText', 'content'] : ['newText', 'content', 'new_string'];
        const fields = fieldOrder.filter((f) => nonBlankStr(origArgs[f]));
        if (!fields.length)
            return passThrough();
        const oldStr = typeof origArgs.oldText === 'string' ? origArgs.oldText : typeof origArgs.old_string === 'string' ? origArgs.old_string : '';
        const oldCtx = oldStr ? `被替换原文 oldText(仅供参考理解语义，绝不修改或输出它)：${clip(oldStr, 400)}` : '';
        const ctx = joinCtx([fileCtx, oldCtx, ugCtx]);
        const kind = classifyPath(pathStr, extraExts);
        const groups = [];
        const allUnits = [];
        const byValue = new Map();
        for (const f of fields) {
            const val = origArgs[f];
            const g = byValue.get(val);
            if (g)
                g.fields.push(f);
            else
                byValue.set(val, { fields: [f], source: val });
        }
        let gi = 0;
        for (const g of byValue.values()) {
            const prefix = `e${gi}:`;
            gi += 1;
            const label = `${tool}:${g.fields.join('/')}`;
            const built = kind === 'markdown'
                ? buildProsePayload(g.source, { markdown: true, idPrefix: prefix, label, channel: 'doc', ...(ctx ? { context: ctx } : {}) })
                : kind === 'plain-text'
                    ? buildProsePayload(g.source, { markdown: false, idPrefix: prefix, label, channel: 'doc', ...(ctx ? { context: ctx } : {}) })
                    : buildCodeCommentPayload(g.source, pathStr || 'snippet.c', {
                        idPrefix: prefix, label, ...(ctx ? { context: ctx } : {}), extra: extraExts,
                    });
            groups.push({ fields: g.fields, source: g.source, apply: built.apply });
            allUnits.push(...built.units);
        }
        return {
            units: attachNeighbors(allUnits),
            rebuild(byId) {
                const out = cloneJson(origArgs);
                for (const g of groups) {
                    const nv = g.apply(byId);
                    if (nv !== g.source)
                        for (const f of g.fields)
                            out[f] = nv;
                }
                protectArgs(out, origArgs);
                return { args: out };
            },
        };
    }
    if (tool === 'write_file' || tool === 'create_file' || tool === 'save_file' || tool === 'write_text' || tool === 'write') {
        const field = 'content' in origArgs ? 'content' : 'text';
        const val = origArgs[field];
        if (!nonBlankStr(val))
            return passThrough();
        const kind = classifyPath(pathStr, extraExts);
        const ctx = joinCtx([fileCtx, ugCtx]);
        const label = `${tool}:${pathStr ? clip(pathStr, 60) : 'content'}`;
        const built = kind === 'markdown'
            ? buildProsePayload(val, { markdown: true, idPrefix: '', label, channel: 'doc', ...(ctx ? { context: ctx } : {}) })
            : kind === 'plain-text'
                ? buildProsePayload(val, { markdown: false, idPrefix: '', label, channel: 'doc', ...(ctx ? { context: ctx } : {}) })
                : buildCodeCommentPayload(val, pathStr || 'snippet.c', { idPrefix: '', label, ...(ctx ? { context: ctx } : {}), extra: extraExts });
        return {
            units: attachNeighbors(built.units),
            rebuild(byId) {
                const out = cloneJson(origArgs);
                const nv = built.apply(byId);
                if (nv !== val)
                    out[field] = nv;
                protectArgs(out, origArgs);
                return { args: out };
            },
        };
    }
    if (tool === 'make_docx' || tool === 'make_pdf' || tool === 'write_doc' || tool === 'write_docx') {
        const kindLabel = tool === 'make_pdf' ? 'pdf' : 'docx';
        const mappings = [];
        if (nonBlankStr(origArgs.title)) {
            const t = origArgs.title;
            mappings.push({ id: 'title', origText: t, label: `${kindLabel} 标题`, write: (o, v) => { o.title = v; } });
        }
        if (Array.isArray(origArgs.paragraphs)) {
            for (let i = 0; i < origArgs.paragraphs.length; i++) {
                const p = origArgs.paragraphs[i];
                if (nonBlankStr(p)) {
                    const idx = i;
                    const origP = p;
                    mappings.push({
                        id: `p:${i}`, origText: origP, label: `${kindLabel} 第${i + 1}段`,
                        write: (o, v) => { if (Array.isArray(o.paragraphs))
                            o.paragraphs[idx] = v; },
                    });
                }
            }
        }
        if (nonBlankStr(origArgs.content)) {
            const c = origArgs.content;
            mappings.push({ id: 'content', origText: c, label: `${kindLabel} 正文`, write: (o, v) => { o.content = v; } });
        }
        else if (Array.isArray(origArgs.content)) {
            for (let i = 0; i < origArgs.content.length; i++) {
                const c = origArgs.content[i];
                if (nonBlankStr(c)) {
                    const idx = i;
                    const origC = c;
                    mappings.push({
                        id: `content:${i}`, origText: origC, label: `${kindLabel} 正文${i + 1}`,
                        write: (o, v) => { if (Array.isArray(o.content))
                            o.content[idx] = v; },
                    });
                }
            }
        }
        if (!mappings.length)
            return passThrough();
        const ctx = joinCtx([ugCtx]);
        return buildFieldMappingsPayload(mappings, { channel: 'doc', format: 'plain', baseArgs: origArgs, ...(ctx ? { context: ctx } : {}) });
    }
    if (tool === 'make_pptx' || tool === 'write_pptx') {
        const mappings = [];
        if (Array.isArray(origArgs.slides)) {
            for (let si = 0; si < origArgs.slides.length; si++) {
                const sl = origArgs.slides[si];
                if (!sl || typeof sl !== 'object' || Array.isArray(sl))
                    continue;
                const rec = sl;
                if (nonBlankStr(rec.title)) {
                    const t = rec.title;
                    mappings.push({
                        id: `s${si}:title`, origText: t, label: `pptx 第${si + 1}页标题`,
                        write: (o, v) => { if (o.slides && o.slides[si])
                            o.slides[si].title = v; },
                    });
                }
                if (Array.isArray(rec.body)) {
                    for (let bi = 0; bi < rec.body.length; bi++) {
                        const b = rec.body[bi];
                        if (nonBlankStr(b)) {
                            const origB = b;
                            mappings.push({
                                id: `s${si}:body:${bi}`, origText: origB, label: `pptx 第${si + 1}页正文${bi + 1}`,
                                write: (o, v) => { if (o.slides && o.slides[si] && Array.isArray(o.slides[si].body))
                                    o.slides[si].body[bi] = v; },
                            });
                        }
                    }
                }
            }
        }
        if (nonBlankStr(origArgs.content)) {
            const c = origArgs.content;
            mappings.push({ id: 'content', origText: c, label: 'pptx 附加正文', write: (o, v) => { o.content = v; } });
        }
        else if (Array.isArray(origArgs.content)) {
            for (let i = 0; i < origArgs.content.length; i++) {
                const c = origArgs.content[i];
                if (nonBlankStr(c)) {
                    const origC = c;
                    mappings.push({
                        id: `content:${i}`, origText: origC, label: `pptx 附加正文${i + 1}`,
                        write: (o, v) => { if (Array.isArray(o.content))
                            o.content[i] = v; },
                    });
                }
            }
        }
        if (!mappings.length)
            return passThrough();
        const ctx = joinCtx([ugCtx]);
        return buildFieldMappingsPayload(mappings, { channel: 'doc', format: 'plain', baseArgs: origArgs, ...(ctx ? { context: ctx } : {}) });
    }
    if (tool === 'make_xlsx') {
        const mappings = [];
        if (Array.isArray(origArgs.sheets)) {
            for (let si = 0; si < origArgs.sheets.length; si++) {
                const sh = origArgs.sheets[si];
                if (!sh || typeof sh !== 'object' || Array.isArray(sh))
                    continue;
                const rows = sh.rows;
                const sheetName = typeof sh.name === 'string' ? String(sh.name) : `Sheet${si + 1}`;
                if (!Array.isArray(rows))
                    continue;
                for (let ri = 0; ri < rows.length; ri++) {
                    const row = rows[ri];
                    if (!Array.isArray(row))
                        continue;
                    for (let ci = 0; ci < row.length; ci++) {
                        const cell = row[ci];
                        if (typeof cell !== 'string' || !cell.trim())
                            continue;
                        if (cell.trimStart().startsWith('='))
                            continue;
                        mappings.push({
                            id: `s${si}:r${ri}:c${ci}`, origText: cell, label: `xlsx ${sheetName} (${ri + 1}行${ci + 1}列)`,
                            write: (o, v) => {
                                if (Array.isArray(o.sheets) && o.sheets[si] && Array.isArray(o.sheets[si].rows) && Array.isArray(o.sheets[si].rows[ri])) {
                                    o.sheets[si].rows[ri][ci] = v;
                                }
                            },
                        });
                    }
                }
            }
        }
        if (!mappings.length)
            return passThrough();
        const ctx = joinCtx([ugCtx]);
        return buildFieldMappingsPayload(mappings, { channel: 'doc', format: 'plain', baseArgs: origArgs, ...(ctx ? { context: ctx } : {}) });
    }
    return passThrough();
}
