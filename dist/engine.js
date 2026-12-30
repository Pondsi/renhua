import { DELETE_UNIT } from './pipeline.js';
import { buildDialogueContext } from './signals.js';
import { mergeInjections } from './injections.js';
import { aiFlavorScore } from './discourse.js';
export const MAX_RETRIES_CAP = 10;
export const DEFAULT_MAX_RETRIES = 3;
export const DEFAULT_TOTAL_DEADLINE_MS = 120_000;
export const DEFAULT_CALL_TIMEOUT_MS = 45_000;
export function clampInt(v, min, max, fallback) {
    const n = Math.floor(Number(v));
    if (!Number.isFinite(n))
        return fallback;
    return Math.max(min, Math.min(max, n));
}
export function lessScore(a, b) {
    if (a[0] !== b[0])
        return a[0] < b[0];
    if (a[1] !== b[1])
        return a[1] < b[1];
    return a[2] < b[2];
}
export function scoreReports(units, reports) {
    const hard = [];
    const soft = [];
    for (const u of units) {
        const r = reports[u.id];
        if (!r)
            continue;
        for (const iss of r.issues || []) {
            if (iss && iss.hard)
                hard.push(iss);
            else if (iss)
                soft.push(iss);
        }
    }
    let ai = 0;
    for (const u of units)
        ai += aiFlavorScore(u.text);
    return { score: [hard.length, ai, soft.length, hard.length + soft.length], hard, soft };
}
function withTimeout(fn, ms, outer) {
    const capMs = Math.max(50, Math.min(ms, DEFAULT_TOTAL_DEADLINE_MS * 4));
    const ctrl = new AbortController();
    const onAbort = () => ctrl.abort();
    try {
        if (outer?.aborted)
            ctrl.abort();
        else
            outer?.addEventListener('abort', onAbort, { once: true });
    }
    catch { }
    let timer = null;
    const timeoutPromise = new Promise((_, reject) => {
        timer = setTimeout(() => { try {
            ctrl.abort();
        }
        catch { } reject(new Error('renhua-step-timeout')); }, capMs);
    });
    return Promise.race([fn(ctrl.signal), timeoutPromise]).finally(() => {
        if (timer)
            clearTimeout(timer);
        try {
            outer?.removeEventListener('abort', onAbort);
        }
        catch { }
    });
}
function summarizeIssues(list, max = 8) {
    const out = [];
    for (const it of list.slice(0, max)) {
        const m = String(it.message || '').trim().slice(0, 200);
        if (m)
            out.push((it.ruleId ? `[${it.ruleId}] ` : '') + m);
    }
    return out.join('；').slice(0, 1500);
}
export function createEngine(options) {
    const pipeline = options.pipeline;
    const baseConfig = { ...(options.config || {}) };
    const complete = options.complete;
    const log = options.log || (() => { });
    async function shenCha(req, signal) {
        const cfg = baseConfig;
        if (cfg.enabled === false)
            return { decision: 'pass', details: { skipped: 'disabled' } };
        if (req.kind === 'reply' && cfg.checkReplies === false)
            return { decision: 'pass', details: { skipped: 'reply-disabled' } };
        if (req.kind === 'write' && cfg.checkWrites === false)
            return { decision: 'pass', details: { skipped: 'write-disabled' } };
        if (!pipeline.ready)
            return { decision: 'pass', details: { engine: pipeline.id, ready: false } };
        const start = Date.now();
        const totalMs = clampInt(cfg.totalDeadlineMs, 1000, 600_000, DEFAULT_TOTAL_DEADLINE_MS);
        const callMs = clampInt(cfg.timeoutPerCallMs, 500, 480_000, DEFAULT_CALL_TIMEOUT_MS);
        const maxRetries = clampInt(cfg.maxRetries, 0, MAX_RETRIES_CAP, DEFAULT_MAX_RETRIES);
        const deadline = Math.min(start + totalMs, Date.now() + 600_000);
        const dialogue = cfg.dialogueContext === 'off'
            ? ''
            : buildDialogueContext(req.meta?.recentDialogue, cfg.dialogueContextMaxMessages, cfg.dialogueContextMaxChars);
        if (!dialogue && cfg.dialogueContext !== 'off')
            log('renhua:dialogue-context-absent 宿主未提供最近对话，dr8 双闸降级为保守放行');
        const injections = mergeInjections(cfg, req.meta);
        const ctx = { complete, config: cfg, signal, deadline, log, ...(dialogue ? { dialogue } : {}), ...(injections.length ? { injections } : {}), ...(req.meta?.sessionId ? { sessionId: req.meta.sessionId } : {}) };
        try {
            const ex = await withTimeout((sig) => Promise.resolve(pipeline.extract(req, { ...ctx, signal: sig })), Math.min(callMs, Math.max(500, deadline - Date.now())), signal);
            const units = (ex?.units || []).filter((u) => u && u.id && typeof u.text === 'string');
            if (!units.length)
                return { decision: 'pass', details: { emptyUnits: true } };
            const origById = {};
            for (const u of units)
                origById[u.id] = u.text;
            let bestById = { ...origById };
            const unitById = (byId) => units.map((u) => ({ ...u, text: byId[u.id] ?? u.text, origText: origById[u.id] }));
            let bestReports = await withTimeout(() => pipeline.check(unitById(bestById), ctx), Math.min(callMs, Math.max(200, deadline - Date.now())), signal);
            let { score: bestScore, hard: bestHard, soft: bestSoft } = scoreReports(units, bestReports);
            let attemptsUsed = 0;
            for (let attempt = 1; attempt <= maxRetries; attempt++) {
                if (bestScore[0] === 0 && bestScore[2] === 0)
                    break;
                if (signal?.aborted || Date.now() >= deadline)
                    break;
                attemptsUsed = attempt;
                const candById = { ...bestById };
                const candUnits = unitById(candById);
                for (const u of candUnits) {
                    if (signal?.aborted || Date.now() >= deadline)
                        break;
                    const rep = bestReports[u.id];
                    if (!rep || !rep.issues?.length)
                        continue;
                    try {
                        const nt = await withTimeout((sig) => pipeline.regenerate(u, rep, { ...ctx, signal: sig }, attempt), Math.min(callMs, Math.max(200, deadline - Date.now())), signal);
                        const canDelete = u.channel === 'code-comment' && cfg.allowCommentDeletion !== false;
                        const acceptable = typeof nt === 'string' && nt !== u.text && (nt === DELETE_UNIT ? canDelete : !!nt.trim());
                        if (acceptable)
                            candById[u.id] = nt;
                    }
                    catch (e) {
                        log('regenerate-failed:' + String(e?.message || e));
                    }
                }
                let candReports = {};
                try {
                    candReports = await withTimeout(() => pipeline.check(unitById(candById), ctx), Math.min(callMs, Math.max(200, deadline - Date.now())), signal);
                }
                catch (e) {
                    log('recheck-failed:' + String(e?.message || e));
                    continue;
                }
                const { score: candScore, hard: candHard, soft: candSoft } = scoreReports(units, candReports);
                const semGate = Number.isFinite(Number(cfg.semanticGate)) ? Math.max(0, Math.min(6, Number(cfg.semanticGate))) : 4.5;
                const fluGate = Number.isFinite(Number(cfg.fluencyGate)) ? Math.max(0, Math.min(5, Number(cfg.fluencyGate))) : 4;
                let gateBlocked = false;
                for (const u of units) {
                    const m = candReports[u.id]?.meta;
                    if (!m)
                        continue;
                    if (typeof m.semanticScore === 'number' && m.semanticScore < semGate) {
                        gateBlocked = true;
                        log(`renhua:semantic-gate-reject unit=${u.id} score=${m.semanticScore} < ${semGate}`);
                    }
                    if (typeof m.fluencyScore === 'number' && m.fluencyScore < fluGate) {
                        gateBlocked = true;
                        log(`renhua:fluency-gate-reject unit=${u.id} score=${m.fluencyScore} < ${fluGate}`);
                    }
                }
                let adopt = !gateBlocked && lessScore(candScore, bestScore);
                if (!adopt && !gateBlocked && !lessScore(bestScore, candScore) && cfg.pairwiseTieBreak !== false && typeof pipeline.compare === 'function') {
                    const changed = units.some((u) => candById[u.id] !== bestById[u.id]);
                    if (changed && !signal?.aborted && Date.now() < deadline) {
                        try {
                            const pref = await withTimeout(() => pipeline.compare(unitById(bestById), unitById(candById), ctx), Math.min(callMs, Math.max(200, deadline - Date.now())), signal);
                            if (pref === 'b')
                                adopt = true;
                        }
                        catch (e) {
                            log('pairwise-failed:' + String(e?.message || e));
                        }
                    }
                }
                if (adopt) {
                    bestById = candById;
                    bestReports = candReports;
                    bestScore = candScore;
                    bestHard = candHard;
                    bestSoft = candSoft;
                }
            }
            const detail = { engine: pipeline.id, attemptsUsed, hardFails: bestScore[0], softFails: bestScore[2], elapsedMs: Date.now() - start };
            if (Object.values(bestReports).some((r) => r?.meta?.judgeTruncated === true))
                detail.judgeTruncated = true;
            const rebuildChecked = () => {
                const r = ex.rebuild(bestById);
                const leaked = (typeof r.text === 'string' && r.text.includes(DELETE_UNIT))
                    || (r.args && JSON.stringify(r.args).includes(DELETE_UNIT));
                if (leaked) {
                    log('renhua:delete-sentinel-leak 回退原文');
                    return null;
                }
                return r;
            };
            const isPass = bestScore[0] === 0 && bestScore[2] === 0;
            if (isPass) {
                const unchanged = units.every((u) => bestById[u.id] === origById[u.id]);
                if (unchanged)
                    return { decision: 'pass', details: detail };
                const rebuilt = rebuildChecked();
                if (!rebuilt)
                    return { decision: 'pass', details: { ...detail, sentinelLeak: true } };
                if (req.kind === 'reply') {
                    const t = typeof rebuilt.text === 'string' && rebuilt.text.trim() ? rebuilt.text : bestById[units[0].id] || req.text;
                    return { decision: 'replace', text: t, details: detail };
                }
                return { decision: 'replace', args: rebuilt.args || req.args, details: detail };
            }
            if (bestScore[0] > 0 || cfg.strictAll === true) {
                const issues = bestScore[0] > 0 ? bestHard : [...bestHard, ...bestSoft];
                return {
                    decision: 'block',
                    reason: summarizeIssues(issues),
                    details: detail,
                };
            }
            const rebuilt = rebuildChecked();
            if (!rebuilt)
                return { decision: 'pass', details: { ...detail, sentinelLeak: true } };
            const policy = cfg.softNotice === 'always' || cfg.softNotice === 'never' ? cfg.softNotice : 'style-silent';
            const noticeSoft = policy === 'always' ? bestSoft : policy === 'never' ? [] : bestSoft.filter((i) => i.style !== true);
            const suppressed = bestSoft.length - noticeSoft.length;
            if (suppressed > 0)
                detail.noticeSuppressed = suppressed;
            const notice = noticeSoft.length
                ? `人话提示：经 ${attemptsUsed} 次整改仍有软性要求未完全满足（${summarizeIssues(noticeSoft, 3)}），已给出本次最优版本。`
                : undefined;
            if (req.kind === 'reply') {
                const t = typeof rebuilt.text === 'string' && rebuilt.text.trim() ? rebuilt.text : bestById[units[0].id] || req.text;
                return { decision: 'replace', text: t, ...(notice ? { notice } : {}), details: detail };
            }
            return { decision: 'replace', args: rebuilt.args || req.args, ...(notice ? { notice } : {}), details: detail };
        }
        catch (e) {
            log('shenCha-error:' + String(e?.message || e));
            return { decision: 'pass', details: { error: String(e?.message || e).slice(0, 200) } };
        }
    }
    return {
        shenCha,
        zhuangTai() {
            return { ready: !!pipeline.ready, engine: pipeline.id, contractVersion: 1 };
        },
    };
}
