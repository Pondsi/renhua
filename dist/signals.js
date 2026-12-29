const SEG = '[^，。；！？\\n]';
const FAMILY_PATTERNS = [
    { family: 'contrast', re: new RegExp(`不是(${SEG}{1,40}?)(?:，|,)?\\s*(?:而是|反倒是|反而是|其实是|是)(${SEG}{1,60})`, 'g') },
    { family: 'contrast', re: new RegExp(`并非(${SEG}{1,40}?)(?:，|,)?\\s*(?:而是|是)(${SEG}{1,60})`, 'g') },
    { family: 'contrast', re: new RegExp(`与其说(${SEG}{1,40}?)不如说(${SEG}{1,60})`, 'g') },
    { family: 'contrast', re: new RegExp(`没有(${SEG}{1,30}?)只有(${SEG}{1,60})`, 'g') },
    { family: 'contrast', re: new RegExp(`不(?:要|能|应)(${SEG}{1,30}?)(?:，|,)?\\s*而要(${SEG}{1,60})`, 'g') },
    { family: 'contrast', re: new RegExp(`不在于(${SEG}{1,30}?)而在于(${SEG}{1,60})`, 'g') },
    { family: 'contrast', re: new RegExp(`不是(${SEG}{1,30}?)，(${SEG}{1,40}?)才是`, 'g') },
    { family: 'contrast', re: new RegExp(`我说的不是(${SEG}{1,40})`, 'g') },
    { family: 'contrast', re: new RegExp(`不(?:是|生产|提供|负责|卖|赚|改|做|管)(${SEG}{1,24}?)，\\s*(?:它|这|那|其|而是|反倒|反而|其实|管|是|负责|提供|处理)(${SEG}{1,60})`, 'g') },
    { family: 'contrast', re: new RegExp(`不是(${SEG}{1,24}?)。\\s*(?:这|那|它|他|她)?是(${SEG}{1,60})`, 'g') },
    { family: 'contrast', re: new RegExp(`并不是(${SEG}{1,24}?)，\\s*(?:而是|它|这|那|其实|反倒|反而)?(${SEG}{1,60})`, 'g') },
    { family: 'progressive', re: new RegExp(`不仅(?:仅)?(${SEG}{1,40}?)(?:，|,)?\\s*(?:而且|还|更|也|并且|甚至|还要|还需)(${SEG}{1,60})`, 'g') },
    { family: 'progressive', re: new RegExp(`不但(${SEG}{1,40}?)(?:，|,)?\\s*(?:而且|还|更|也|甚至)(${SEG}{1,60})`, 'g') },
    { family: 'progressive', re: new RegExp(`不(?:只|光|止)(${SEG}{1,40}?)(?:，|,)?\\s*(?:更|也|还|还有)(${SEG}{1,60})`, 'g') },
    { family: 'progressive', re: new RegExp(`除了(${SEG}{1,40}?)(?:之外|以外)?(?:，|,)?\\s*(?:还要|还需|还需要|也要|还)(${SEG}{1,60})`, 'g') },
    { family: 'progressive', re: new RegExp(`既(?:要)?(${SEG}{1,30}?)(?:，|,)?\\s*又(?:要)?(${SEG}{1,60})`, 'g') },
    { family: 'progressive', re: new RegExp(`何止(${SEG}{1,40})`, 'g') },
];
export function scanPatternFamilies(text, cap = 20) {
    const s = String(text ?? '');
    const out = [];
    if (!s)
        return out;
    for (const { family, re } of FAMILY_PATTERNS) {
        re.lastIndex = 0;
        let m;
        while ((m = re.exec(s)) !== null) {
            out.push({
                family,
                start: m.index,
                end: m.index + m[0].length,
                a: (m[1] || '').trim(),
                b: (m[2] || '').trim(),
                raw: m[0],
            });
            if (m.index === re.lastIndex)
                re.lastIndex++;
            if (out.length >= cap * 3)
                break;
        }
    }
    out.sort((x, y) => x.start - y.start);
    const dedup = [];
    for (const c of out) {
        const last = dedup[dedup.length - 1];
        if (last && c.start < last.end) {
            if (c.end - c.start > last.end - last.start)
                dedup[dedup.length - 1] = c;
            continue;
        }
        dedup.push(c);
        if (dedup.length >= cap)
            break;
    }
    return dedup;
}
export const BUZZWORDS = ['赋能', '抓手', '闭环', '无缝', '深度融合', '助力', '打通', '沉淀', '范式', '生态化反', '颗粒度', '拉通', '心智', '组合拳', '护城河', '底层逻辑', '顶层设计', '对齐', '复盘', '迭代', '进行', '首先', '其次'];
export const BUZZ_SURENESS = {
    赋能: 2, 抓手: 2, 生态化反: 2, 颗粒度: 2, 心智: 2, 组合拳: 2, 护城河: 2, 底层逻辑: 2, 顶层设计: 2, 拉通: 2,
    闭环: 1, 无缝: 1, 深度融合: 1, 助力: 1, 打通: 1, 沉淀: 1, 范式: 1, 对齐: 1, 复盘: 1, 迭代: 1,
    进行: 0, 首先: 0, 其次: 0,
};
export const BUZZ_WHITELIST = [
    '闭环反馈', '反馈闭环', '闭环控制', '闭环系统', '闭环管理',
    '无缝切换', '无缝集成', '无缝衔接', '无缝迁移',
    '进行测试', '进行校验', '进行验证', '进行单元测试', '进行回归测试',
    '单元测试', '回归测试', '压力测试', '集成测试', '冒烟测试',
    '迭代器', '迭代次数', '左对齐', '右对齐', '居中对齐', '对齐方式', '内存对齐',
    '第一范式', '第二范式', '第三范式', 'BC范式', '数据库范式',
    '复盘会议', '心智模型',
];
export const ZH_UNITS = ['年', '月', '日', '天', '号', '时', '分', '秒', '个', '条', '次', '元', '岁', '周', '毫秒', '微秒', '分钟', '小时', '字节', '像素'];
export const ABBRS = ['API', 'URL', 'URI', 'HTTP', 'HTTPS', 'JSON', 'XML', 'YAML', 'CSV', 'CPU', 'GPU', 'TPU', 'SDK', 'CLI', 'GUI', 'UI', 'UX', 'ID', 'IDE', 'SQL', 'NoSQL', 'HTML', 'CSS', 'JS', 'TS', 'OS', 'IO', 'AI', 'ML', 'LLM', 'RAG', 'OK', 'TBD', 'TODO', 'FIXME', 'KB', 'MB', 'GB', 'TB', 'MS', 'PX', 'FPS', 'QPS', 'TPS'];
export const CHANGELOG_PHRASES = [
    '新增了', '新增功能', '修复了', '修好了', '改成了', '改为', '更新了', '按需求', '按要求', '本次修改', '本次更新', '这次改动', '原来的', '之前是', '以前是', '现已', '已改成',
    'now uses', 'previously', 'as requested', 'added support', 'fixed bug', 'updated to', 'changed to', 'this patch', 'per request', 'no longer',
];
export const LASTING_CONSTRAINT_MARKERS = ['因为', '由于', '必须', '否则', '兼容', '绕过', '上游', '协议要求', '不变量', 'workaround', 'because', 'must', 'otherwise', 'legacy', 'required by', 'invariant'];
export function detectChangeNarration(text) {
    const s = String(text ?? '');
    const lower = s.toLowerCase();
    const hit = CHANGELOG_PHRASES.find((p) => lower.includes(p.toLowerCase())) || null;
    const lasting = LASTING_CONSTRAINT_MARKERS.some((m) => lower.includes(m.toLowerCase()));
    return { hit, lasting };
}
export function dialogueEvidenceForA(a, dialogue) {
    const A = String(a || '').replace(/[\s，。、；：！？「」『』“”"'（）()]/g, '');
    const D = String(dialogue || '');
    if (A.length < 2 || !D)
        return { hit: false, matched: [], grams: 0 };
    const grams = new Set();
    for (let i = 0; i + 2 <= A.length; i++)
        grams.add(A.slice(i, i + 2));
    const matched = [...grams].filter((g) => D.includes(g));
    return { hit: matched.length > 0, matched: matched.slice(0, 4), grams: grams.size };
}
const PHRASE_SETS = {
    throatClearing: ['在当今', '随着', '不断发展', '快速发展', '日新月异', '众所周知', '毋庸置疑', '值得注意的是', '让我们深入', '让我们一起', '首先让我们', '在这里', '接下来让我们', 'here\'s the thing', 'in today\'s', 'as we all know', 'it is worth noting', 'let\'s dive', 'let us delve'],
    genericEnding: ['总而言之', '综上所述', '总的来说', '让我们拭目以待', '未来可期', '敬请期待', '希望对你有帮助', '希望能帮到你', '祝你', '愿你', '相信在不久的将来', '归根结底', '在快速发展的今天', 'in conclusion', 'overall,', 'hope this helps', 'the future is bright', 'only time will tell'],
    significancePuff: ['里程碑', '划时代', '革命性', '颠覆性', '举足轻重', '不可或缺', '至关重要', '深远影响', '重大意义', '新篇章', '新纪元', 'pivotal', 'groundbreaking', 'revolutionary', 'game-changing', 'a testament to', 'plays a crucial role', 'significant milestone'],
    weaselAttribution: ['研究表明', '专家认为', '据统计', '数据显示', '有观点认为', '业内人士', '众所周知', '普遍认为', '研究表明', 'studies show', 'experts say', 'research suggests', 'it is widely believed', 'according to experts', 'many people believe'],
    metadiscourse: ['换句话说', '也就是说', '换言之', '简单来说', '简而言之', '下面我们将', '接下来我将', '正如前面提到的', '如上所述', '值得一提的是', '需要指出的是', 'in other words', 'that is to say', 'as mentioned earlier', 'it should be noted', 'let me explain'],
    gildingTail: ['彰显了', '体现了', '反映了', '标志着', '象征着', '展现了', '凸显了', '昭示了', 'underscores', 'highlights the', 'reflects the', 'symbolizes', 'stands as a testament', 'speaks to'],
    serviceShell: ['好问题', '问得好', '你说得对', '你说得完全正确', '当然可以', '很高兴为你', '很高兴帮您', '如果需要我可以', '还需要我', '要不要我再', '随时告诉我', 'great question', 'excellent question', 'you\'re absolutely right', 'of course!', 'happy to help', 'feel free to ask', 'let me know if'],
};
function findPhrases(s, mask, phrases, cap = 8) {
    const out = [];
    const lower = s.toLowerCase();
    for (const p of phrases) {
        let idx = lower.indexOf(p.toLowerCase());
        while (idx !== -1 && out.length < cap) {
            if (!mask[idx])
                out.push({ index: idx, phrase: p });
            idx = lower.indexOf(p.toLowerCase(), idx + p.length);
        }
        if (out.length >= cap)
            break;
    }
    return out.sort((a, b) => a.index - b.index);
}
export function scanSlopCandidates(text, cap = 8) {
    const s = String(text ?? '');
    const mask = maskCodeRegions(s);
    const out = {};
    for (const key of Object.keys(PHRASE_SETS)) {
        out[key] = findPhrases(s, mask, PHRASE_SETS[key], cap);
    }
    let boldCount = 0;
    const bold = /\*\*[^*\n]+\*\*/g;
    let m;
    while ((m = bold.exec(s)) !== null)
        if (!mask[m.index])
            boldCount++;
    let emojiHeadingCount = 0;
    for (const line of s.split('\n')) {
        if (/^\s{0,3}#{1,6}\s/.test(line) && /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u.test(line))
            emojiHeadingCount++;
    }
    let bannerCount = 0;
    for (const line of s.split('\n')) {
        if (/^\s*(={4,}|-{4,}|\*{4,}|#{4,})\s*$/.test(line) && !/^\s{0,3}#{1,6}\s+\S/.test(line))
            bannerCount++;
    }
    out.decorativeFormat = { boldCount, emojiHeadingCount, bannerCount };
    const threeItemSpans = [];
    const sentenceRe = /[^。！？!?\n]+[。！？!?]?/g;
    while ((m = sentenceRe.exec(s)) !== null) {
        const sen = m[0];
        const parts = sen.split('、');
        if (parts.length === 3 && parts.every((p) => p.trim().length >= 2 && p.trim().length <= 12) && !mask[m.index]) {
            threeItemSpans.push({ index: m.index, raw: sen.trim().slice(0, 60) });
        }
        if (threeItemSpans.length >= cap)
            break;
    }
    out.threeItemSpans = threeItemSpans;
    return out;
}
export function renderCandidates(c) {
    const lines = [];
    const push = (label, arr, note) => {
        if (!arr.length)
            return;
        lines.push(`${label}（${note}）：${arr.map((x) => `「${x.phrase || x.raw}」@${x.index}`).join('、')}`);
    };
    push('开头清嗓子候选', c.throatClearing, 'T04：真承担背景交代的保留，空铺垫才改');
    push('套话收尾候选', c.genericEnding, 'T05：真总结信息的保留，空升华/祝福才删');
    push('意义拔高候选', c.significancePuff, 'T02：有具体依据的保留，空拔高才改');
    push('模糊归因候选', c.weaselAttribution, 'T09：能给出可回溯出处的保留，无出处才改');
    push('元话语候选', c.metadiscourse, 'T11：真承担逻辑衔接的保留，自我播报才删');
    push('句尾贴金候选', c.gildingTail, 'T10：尾巴给出真实原因/用途的保留，只表意义才删');
    push('客服壳候选', c.serviceShell, 'T06：用户明确要求客服/邮件/问候语体的保留');
    push('三项并列候选', c.threeItemSpans, 'T07：三项各有独立信息的保留，强凑才改');
    const d = c.decorativeFormat;
    if (d.boldCount || d.emojiHeadingCount || d.bannerCount) {
        lines.push(`装饰格式计数：加粗 ${d.boldCount} 处、emoji 标题 ${d.emojiHeadingCount} 处、纯分隔横幅 ${d.bannerCount} 处（T14：正当强调与结构保留，机械装饰才改）`);
    }
    if (!lines.length)
        return '';
    return '【句式与表达候选（只是定位线索，不是判定；须按规则逐处语义判断并适用豁免）】\n' + lines.join('\n');
}
const CITATION_RESIDUE = /contentReference\[oaicite:\d+\]\{index=\d+\}|\bciteturn\d+search\d+\w*|\boai_citation\d*|\[cite:\s*\d+\]|\[citation:\s*\d+\]/gi;
const TRACKING_PARAM = /[?&]utm_source=(?:chatgpt\.com|openai|copilot\.com)/gi;
const ZERO_WIDTH_RE = /[\u200B\u200C\u200D\uFEFF\u00AD]/g;
export function maskCodeRegions(s) {
    const mask = new Array(s.length).fill(false);
    const paint = (from, to) => { for (let i = from; i < to && i < s.length; i++)
        mask[i] = true; };
    const fence = /```[\s\S]*?(?:```|$)/g;
    let m;
    while ((m = fence.exec(s)) !== null) {
        paint(m.index, m.index + m[0].length);
        if (m.index === fence.lastIndex)
            fence.lastIndex++;
    }
    const inline = /`[^`\n]+`/g;
    while ((m = inline.exec(s)) !== null) {
        let covered = false;
        for (let i = m.index; i < m.index + m[0].length; i++)
            if (mask[i]) {
                covered = true;
                break;
            }
        if (covered)
            continue;
        paint(m.index, m.index + m[0].length);
    }
    const url = /https?:\/\/[^\s)）」』"'`]+/g;
    while ((m = url.exec(s)) !== null)
        paint(m.index, m.index + m[0].length);
    return mask;
}
const codeMask = maskCodeRegions;
export function scanSlopSignals(text, cap = 20) {
    const s = String(text ?? '');
    const mask = codeMask(s);
    const allBuzz = [];
    for (const w of BUZZWORDS) {
        let idx = s.indexOf(w);
        while (idx !== -1) {
            if (!mask[idx]) {
                const exempt = BUZZ_WHITELIST.some((t) => {
                    const ti = s.indexOf(t);
                    return ti !== -1 && idx >= ti && idx < ti + t.length;
                });
                allBuzz.push({ word: w, index: idx, sureness: BUZZ_SURENESS[w] ?? 1, exempt });
            }
            idx = s.indexOf(w, idx + w.length);
        }
    }
    const zeroCounts = new Map();
    for (const b of allBuzz)
        if (b.sureness === 0)
            zeroCounts.set(b.word, (zeroCounts.get(b.word) || 0) + 1);
    const buzzwords = allBuzz.filter((b) => b.sureness >= 1 || (zeroCounts.get(b.word) || 0) >= 3).slice(0, cap);
    let emDashCount = 0;
    let colonCount = 0;
    for (let i = 0; i < s.length; i++) {
        if (mask[i])
            continue;
        if (s.startsWith('——', i)) {
            emDashCount++;
            i++;
        }
        else if (s[i] === '—')
            emDashCount++;
        else if (s[i] === '：' || s[i] === ':')
            colonCount++;
    }
    const sentences = s.split(/[。！？!?\n]+/).map((x) => x.trim()).filter((x) => x.length >= 4);
    const openings = new Map();
    for (const sen of sentences) {
        const p = sen.slice(0, 4);
        openings.set(p, (openings.get(p) || 0) + 1);
    }
    const repeatedOpenings = [...openings.entries()]
        .filter(([, n]) => n >= 3)
        .map(([prefix, count]) => ({ prefix, count }))
        .slice(0, 5);
    let threeItemLists = 0;
    for (const sen of sentences) {
        const parts = sen.split('、');
        if (parts.length === 3 && parts.every((p) => p.trim().length >= 2 && p.trim().length <= 12))
            threeItemLists++;
    }
    const changeNarration = [];
    const lower = s.toLowerCase();
    for (const p of CHANGELOG_PHRASES) {
        const idx = lower.indexOf(p.toLowerCase());
        if (idx !== -1 && !mask[idx])
            changeNarration.push({ index: idx, phrase: p });
        if (changeNarration.length >= 6)
            break;
    }
    return {
        buzzwords,
        emDashCount,
        colonCount,
        repeatedOpenings,
        threeItemLists,
        zeroWidthCount: (s.match(ZERO_WIDTH_RE) || []).length,
        citationResidueCount: (s.match(CITATION_RESIDUE) || []).length,
        trackingParamCount: (s.match(TRACKING_PARAM) || []).length,
        changeNarration,
    };
}
export function renderSignals(sig, patterns, evidence) {
    const lines = [];
    if (patterns.length) {
        lines.push('句式家族候选（dr8 双闸逐条判；A＝背景项，B＝真正要说的项）：');
        for (const p of patterns) {
            const ev = evidence?.get(p.start);
            const evText = ev ? `　对话证据=${ev.hit ? '有(' + ev.matched.join('/') + ')' : '无（A 的关键词在对话中 0 次字面出现）'}` : '';
            lines.push(`- [${p.family === 'contrast' ? '对立' : '递进'}] A=「${p.a.slice(0, 40)}」 B=「${p.b.slice(0, 40)}」 原句=「${p.raw.slice(0, 80)}」${evText}`);
        }
    }
    if (sig.buzzwords.length) {
        lines.push(`套词出现位置（dr10 逐处判；sureness 2=高置信空话 1=需判 0=成簇才列；exempt=true 是正常术语必须放行）：${sig.buzzwords.map((b) => `${b.word}@${b.index}(s${b.sureness}${b.exempt ? ',豁免' : ''})`).join('、')}`);
    }
    if (sig.changeNarration.length) {
        lines.push(`疑似变更日志式注释短语（dr6）：${sig.changeNarration.map((c) => `「${c.phrase}」@${c.index}`).join('、')}。若描述的是长期约束/兼容绕过则属保护区必须保留；不确定就保留并报告，绝不编造删除理由。`);
    }
    if (sig.emDashCount)
        lines.push(`破折号 ${sig.emDashCount} 处（逐处判：解释说明放行，无信息装饰才改）`);
    if (sig.colonCount)
        lines.push(`冒号 ${sig.colonCount} 处（逐处判：正当提示下文放行）`);
    if (sig.threeItemLists)
        lines.push(`三项并列 ${sig.threeItemLists} 处（逐处判：三项各有独立信息放行，强凑才改）`);
    if (sig.repeatedOpenings.length)
        lines.push(`连续同开头：${sig.repeatedOpenings.map((r) => `「${r.prefix}」×${r.count}`).join('、')}`);
    if (sig.trackingParamCount)
        lines.push(`AI 分享链接追踪参数 ${sig.trackingParamCount} 处（dr9：确属残留才清理，本身是讨论对象则保留）`);
    if (!lines.length)
        return '';
    return '【机器线索（仅为线索，不是判定；仍须按规则逐处语义判断并适用豁免）】\n' + lines.join('\n');
}
export function cleanMachineResidue(text) {
    const s = String(text ?? '');
    if (!s)
        return { text: s, removed: 0 };
    const mask = codeMask(s);
    const combined = /[\u200B\u200C\u200D\uFEFF\u00AD]|contentReference\[oaicite:\d+\]\{index=\d+\}|\bciteturn\d+search\d+\w*|\boai_citation\d*|\[cite:\s*\d+\]|\[citation:\s*\d+\]/gi;
    let removed = 0;
    let out = '';
    let cursor = 0;
    let m;
    while ((m = combined.exec(s)) !== null) {
        if (m.index === combined.lastIndex)
            combined.lastIndex++;
        if (mask[m.index])
            continue;
        out += s.slice(cursor, m.index);
        cursor = m.index + m[0].length;
        removed++;
    }
    out += s.slice(cursor);
    return { text: out, removed };
}
export function residueMatches(text, cap = 6) {
    const s = String(text ?? '');
    if (!s)
        return [];
    const mask = codeMask(s);
    const re = /[\u200B\u200C\u200D\uFEFF\u00AD]|contentReference\[oaicite:\d+\]\{index=\d+\}|\bciteturn\d+search\d+\w*|\boai_citation\d*|\[cite:\s*\d+\]|\[citation:\s*\d+\]/gi;
    const out = [];
    let m;
    while ((m = re.exec(s)) !== null) {
        if (m.index === re.lastIndex)
            re.lastIndex++;
        if (mask[m.index])
            continue;
        out.push(m[0]);
        if (out.length >= cap)
            break;
    }
    return out;
}
export function buildDialogueContext(raw, maxMessages = 10, maxChars = 5000) {
    const nMsg = Number.isFinite(Number(maxMessages)) ? Math.max(1, Math.min(50, Math.floor(Number(maxMessages)))) : 10;
    const nChar = Number.isFinite(Number(maxChars)) ? Math.max(200, Math.min(20000, Math.floor(Number(maxChars)))) : 5000;
    const lines = [];
    if (typeof raw === 'string') {
        const all = raw.split('\n').map((x) => x.trim()).filter(Boolean);
        lines.push(...all.slice(-nMsg));
    }
    else if (Array.isArray(raw)) {
        for (const m of raw.slice(-nMsg)) {
            if (!m || typeof m !== 'object')
                continue;
            const rec = m;
            const role = String(rec.role || 'user');
            if (role !== 'user' && role !== 'assistant')
                continue;
            let content = '';
            if (typeof rec.content === 'string')
                content = rec.content;
            else if (Array.isArray(rec.content)) {
                content = rec.content
                    .map((b) => (b && typeof b === 'object' && typeof b.text === 'string') ? String(b.text) : '')
                    .join('');
            }
            content = content.replace(/\s+/g, ' ').trim();
            if (content)
                lines.push(`[${role}] ${content}`);
        }
    }
    if (!lines.length)
        return '';
    let joined = lines.join('\n');
    const cap = Math.max(1, nChar - 1);
    if (joined.length > cap)
        joined = joined.slice(joined.length - cap);
    return joined;
}
