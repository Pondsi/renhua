const ENTAILMENT_SYSTEM = [
    '你是中文事实一致性判官。给定【原文】和【改写】，判断改写是否被原文蕴含（保住事实与语义）。',
    '严格只依据原文，不要用世界知识补充原文没有的信息。先把改写在心里拆成原子断言（数字/日期/专名/主客关系/否定/情态/因果），逐条核对原文是否有证据；按句核对，不要只看整篇表面相似。',
    '判定：entail＝改写的所有事实与语义都被原文支持（合法释义/同义替换/语序调整但意思不变）；contradict＝改写与原文冲突（主客互换、数字/单位变、否定反转、实体换、因果变等）；neutral＝原文未提及或无法判断。',
    '高词重叠不等于保义：主语宾语互换、施受反转、增减倍数口径变化即使词面几乎相同也是 contradict。',
    '只输出一个 JSON 对象，不要解释、不要围栏：{"label":"entail|neutral|contradict","evidence":"原文中支持或反驳的关键句（逐字引用）","reason":"一句话依据"}。',
].join('\n');
export async function checkEntailment(orig, cand, ctx, cfg) {
    if (cfg.entailmentCheck === false)
        return { ok: true, label: 'skipped' };
    const o = String(orig ?? ''), c = String(cand ?? '');
    if (!o.trim() || !c.trim() || o === c)
        return { ok: true, label: 'entail' };
    try {
        const res = await ctx.complete({
            messages: [{ role: 'system', content: ENTAILMENT_SYSTEM }, { role: 'user', content: `【原文】\n${o}\n\n【改写】\n${c}` }],
            temperature: 0, maxTokens: 1024, purpose: 'renhua-entailment',
            ...(cfg.entailmentModel ? { model: String(cfg.entailmentModel) } : {}),
        });
        const txt = String(res?.text ?? '');
        const m = txt.match(/\{[\s\S]*\}/);
        if (!m) {
            ctx.log('renhua:entailment-unavailable no-json unit-text-len=' + c.length);
            return { ok: true, label: 'unavailable' };
        }
        let parsed;
        try {
            parsed = JSON.parse(m[0]);
        }
        catch {
            ctx.log('renhua:entailment-unavailable parse-fail');
            return { ok: true, label: 'unavailable' };
        }
        const label = String(parsed.label || '').toLowerCase();
        const reason = String(parsed.reason || '').slice(0, 120);
        if (label === 'contradict')
            return { ok: false, label, reason };
        if (label === 'neutral' && cfg.entailmentRejectNeutral === true)
            return { ok: false, label, reason };
        return { ok: true, label: label || 'entail', reason };
    }
    catch (e) {
        ctx.log('renhua:entailment-unavailable ' + String(e?.message || e).slice(0, 80));
        return { ok: true, label: 'unavailable' };
    }
}
