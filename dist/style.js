const DIMS = [
    ['oral', '口语度/介入度', '多用语气词与人称代词、短句、单双音词偏口语', '少语气词与代词、长句、偏书面'],
    ['narrative', '叙事度', '多用过去/「了」、第三人称、时间副词', '少叙事标记，偏静态陈述'],
    ['elaboration', '铺陈/显化度', '显式因果/条件/顺承复句与顺序词', '意合、少连接词、靠语序与语境'],
    ['hedging', '模糊谦敬度', '多用模糊限制语与情态、插入语、谦敬', '直陈、少限定与谦敬'],
    ['affect', '情感强度', '增强语与形容词密度高、可感叹', '克制、少增强语与感叹'],
    ['classical', '典雅度', '偏文言词与四字格、单音节择古', '纯白话、少四字格'],
];
export function normalizeStyle(style) {
    const s = (style && typeof style === 'object' ? style : {});
    const out = {};
    for (const [k] of DIMS) {
        const n = Number(s[k]);
        out[k] = Number.isFinite(n) ? Math.max(0, Math.min(100, Math.round(n))) : 50;
    }
    return out;
}
export function renderStyle(style) {
    const s = normalizeStyle(style);
    const lines = [];
    for (const [k, name, hi, lo] of DIMS) {
        const v = s[k];
        if (v === 50)
            continue;
        const dir = v > 50 ? hi : lo;
        const strength = Math.abs(v - 50) >= 30 ? '明显' : '轻微';
        lines.push(`- ${name}=${v}：${strength}偏向「${dir}」`);
    }
    if (!lines.length)
        return '';
    return '【风格参数（宿主指定，只调审美风格）】\n' + lines.join('\n')
        + '\n硬约束：风格调整**不得改变语义、事实、数字、日期、链接、限定与否定**，不得改变语域得体性（正式场合不得口语化失礼）。'
        + '语义等价与流畅度由保真闸与判官兜底；与保义冲突时**保义优先**。';
}
export function renderGates(semanticGate, fluencyGate) {
    const sg = Number.isFinite(Number(semanticGate)) ? Math.max(0, Math.min(6, Number(semanticGate))) : 4.5;
    const fg = Number.isFinite(Number(fluencyGate)) ? Math.max(0, Math.min(5, Number(fluencyGate))) : 4;
    return ['【质量闸门（宿主设定，必须遵守）】',
        '对每个单元在 results 元素里附 "semanticScore"（0–6）与 "fluencyScore"（0–5）：',
        '- semanticScore：改写后与原文的语义等价度。6完全等价／5大部分等价／4大致等价／3不等价但共享细节／2同话题／1完全不同。论元、数字、日期、链接、限定、否定、指称任一丢失即不得高于 3。',
        '- fluencyScore：中文通顺自然度。5完全自然／4基本自然／3尚可／2生硬／1不通。',
        '拒收线：semanticScore < ' + sg + ' 或 fluencyScore < ' + fg + ' 的候选会被代码直接拒收，退回历次最优稿。',
        '因此：宁可少改，不可丢义；改完必须自评这两项，不得省略。'].join('\n');
}
