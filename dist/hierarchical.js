import { factUnits, auditFactUnits } from './gates.js';
function stripFence(s) {
    const t = s.trim();
    const m = t.match(/^```[a-zA-Z]*\n([\s\S]*?)\n```$/);
    return m ? m[1].trim() : t;
}
function parseJson(s) {
    const t = stripFence(s);
    try {
        return JSON.parse(t);
    }
    catch { }
    const m = t.match(/\{[\s\S]*\}/);
    if (m) {
        try {
            return JSON.parse(m[0]);
        }
        catch { }
    }
    return null;
}
async function call(ctx, system, user, maxTokens, temperature) {
    const res = await ctx.complete({ messages: [{ role: 'system', content: system }, { role: 'user', content: user }], temperature, maxTokens, purpose: 'renhua-rewrite' });
    return String(res?.text ?? '');
}
async function genOutline(text, facts, ctx) {
    const system = [
        '你是中文文本整形规划器。任务：为「去 AI 味整篇重写」写一个架构骨架，不要写正文。',
        '骨架决定：分几段、每段写什么（一句话目标）、每段必须包含哪些事实（从给定事实清单分配，每个事实恰好分配一次）。',
        '原则：长短句相间、详略相间（重点展开次要略写）、删总分总壳与机械排比、抽象概括换具体细节。',
        '只输出 JSON：{"paragraphs":[{"goal":"本段写什么","facts":["分配的事实原文"]}]}。不要解释。',
    ].join('\n');
    const user = '【原文】\n' + text + '\n\n【必须保留的事实清单（每个恰好分配到一个段落）】\n' + (facts.length ? facts.map((f) => '- ' + f).join('\n') : '（无）') + '\n\n请输出架构 JSON。';
    const raw = await call(ctx, system, user, 2048, 0.3);
    const j = parseJson(raw);
    if (!j || !Array.isArray(j.paragraphs) || !j.paragraphs.length)
        return null;
    return j;
}
async function genParagraph(text, spec, idx, total, register, ctx) {
    const system = [
        '你是中文文本整形器。只写当前这一段，不要写其它段。',
        '硬约束：①本段必须逐字包含下列分配的事实：' + (spec.facts.length ? spec.facts.join('、') : '（无）') + '；②不得改变任何事实/数字/日期/条件/否定/指称/情态；③不得新增原文没有的事实。',
        '文风：去 AI 味（硬要求）＞舒适＞易于阅读和理解。长短句相间、有详略、有具体细节、允许口语停顿；不要机械排比与空洞升华。',
        '与全文一致：沿用全局寄存器里的实体/术语/指称，不要换说法。',
        '只输出本段文字，不要解释、不要 Markdown 围栏。',
    ].join('\n');
    const user = '【原文（供参考事实与语气）】\n' + text + '\n\n【本段目标（第' + (idx + 1) + '/' + total + '段）】\n' + spec.goal + '\n\n【全局寄存器（实体/术语/指称，须沿用）】\n' + (register || '（首段，自行建立）') + '\n\n请写本段。';
    return stripFence(await call(ctx, system, user, 2048, 0.4));
}
function buildRegister(paras) {
    const joined = paras.join('\n');
    const names = [...new Set((joined.match(/[\u4e00-\u9fff]{2,4}(?=(?:说|表示|认为|指出|强调))|《[^》]{2,20}》|「[^」]{2,20}」/g) || []))].slice(0, 20);
    return names.join('、');
}
export async function hierarchicalRewrite(unit, report, ctx, cfg) {
    const text = unit.text;
    const facts = factUnits(text).map((u) => u.value);
    let outline = null;
    try {
        outline = await genOutline(text, facts, ctx);
    }
    catch (e) {
        ctx.log('renhua:hier-outline-failed ' + String(e?.message || e));
    }
    if (!outline)
        return null;
    const assigned = new Set();
    for (const p of outline.paragraphs)
        for (const f of p.facts || [])
            assigned.add(f);
    const unassigned = facts.filter((f) => !assigned.has(f));
    if (unassigned.length)
        outline.paragraphs[outline.paragraphs.length - 1].facts.push(...unassigned);
    const paras = [];
    for (let i = 0; i < outline.paragraphs.length; i++) {
        const reg = buildRegister(paras);
        let p = '';
        try {
            p = await genParagraph(text, outline.paragraphs[i], i, outline.paragraphs.length, reg, ctx);
        }
        catch (e) {
            ctx.log('renhua:hier-para-failed ' + i + ' ' + String(e?.message || e));
        }
        if (!p || !p.trim())
            return null;
        paras.push(p.trim());
    }
    let assembled = paras.join('\n\n');
    const lost = auditFactUnits(text, assembled);
    if (lost.length) {
        const tail = '\n\n' + lost.map((u) => u.value).join('；') + '。';
        assembled += tail;
        ctx.log('renhua:hier-fact-backfill ' + lost.map((u) => u.kind + ':' + u.value).join('|'));
        const still = auditFactUnits(text, assembled);
        if (still.length) {
            ctx.log('renhua:hier-fact-loss ' + still.length);
            return null;
        }
    }
    ctx.log('renhua:hier-rewrite paras=' + paras.length + ' facts=' + facts.length + ' backfill=' + lost.length);
    return assembled;
}
