import { DISCOURSE_REF } from './discourse-reference.js';
const cnt = (s, re) => (s.match(re) || []).length;
const mean = (a) => (a.length ? a.reduce((s, x) => s + x, 0) / a.length : 0);
const sd = (a) => { const m = mean(a); return Math.sqrt(a.reduce((s, x) => s + (x - m) ** 2, 0) / Math.max(1, a.length - 1)); };
const cv = (a) => { const m = mean(a); return m > 0 ? sd(a) / m : 0; };
const per1k = (n, len) => (n / Math.max(1, len)) * 1000;
const SENT = /(?<=[。！？])/;
const sentences = (t) => t.split(SENT).map((s) => s.replace(/\s+/g, '').trim()).filter((s) => s.length >= 8 && /[\u4e00-\u9fff]{4,}/.test(s));
export function detectGenre(text) {
    const t = text.slice(0, 2000);
    const score = {
        law: cnt(t, /(本院|原告|被告|上诉人|被上诉人|依照《|中华人民共和国.{0,12}法|第[一二三四五六七八九十百]+条|判决|裁定)/g) * 3,
        policy: cnt(t, /(现将|特此通知|各省、|自治区|直辖市|国务院|部委|办法|条例|规定|意见|通知|根据.{0,16}精神)/g) * 2,
        news: cnt(t, /(记者|本报讯|新华社|日电|报道|通讯员|本报|中新网|央广网)/g) * 3,
        soe: cnt(t, /(公司|集团|报告期|社会责任|营业收入|净利润|同比|归属于母公司|可持续发展报告)/g) * 2,
        science: cnt(t, /(研究|科学家|实验|分子|细胞|基因|算法|模型|观测|样本|假设|数据表明)/g),
        oral: cnt(t, /(哈哈|呵呵|楼主|沙发|顶一下|吐槽|咋|啥|俺|咱|亲们|小伙伴们|点赞|转发|围观|打call|666|233)/g) * 3,
        prose: cnt(t, /(仿佛|宛如|像是|似的|心头|眼底|暮色|晨光|微风|静静地|默默地|说道|问道|答道|笑道|叹道|喊道|叫道|心想|暗自|忽然|突然|渐渐|缓缓|轻轻|深深|淡淡|冷冷|悄悄|默默|静静|慢慢|匆匆|缓缓)/g) * 2 + cnt(t, /[「『"][^」』"]{2,40}[」』"]/g) * 1,
    };
    let best = 'general', bv = 2;
    for (const [g, v] of Object.entries(score))
        if (v > bv) {
            best = g;
            bv = v;
        }
    return best;
}
function ref(genre, key) {
    return (DISCOURSE_REF[genre] || DISCOURSE_REF.general)[key] || DISCOURSE_REF.general[key];
}
function band(v, r) {
    if (v < r.p10)
        return `低于母语同体裁 P10（${r.p10}）`;
    if (v > r.p90)
        return `高于母语同体裁 P90（${r.p90}）`;
    if (v < r.p50)
        return `介于 P10–P50（中位 ${r.p50}）`;
    return `介于 P50–P90（中位 ${r.p50}）`;
}
const VARIANCE_REF = {
    cvLen: { p5: 0.288, p10: 0.335, p50: 0.512 },
    cvClause: { p5: 0.299, p10: 0.345, p50: 0.522 },
    cvTTR: { p5: 0.058, p10: 0.069, p50: 0.114 },
};
const DISCLAIMER = /(需要注意的是|请注意|仅供参考|不构成.{0,8}建议|请谨慎|务必注意|温馨提示|免责声明|以上信息|请以官方为准)/g;
const POLITE = /(希望对你有帮助|好问题|问得好|当然可以|还需要我|要不要我|让我们拭目以待|未来可期|总而言之|综上所述)/g;
const STANCE = /(我认为|我觉得|在我看来|我不同意|我倾向|我怀疑|我不确定|我猜|笔者认为|窃以为|依我看)/g;
const INFERENCE = /(说明|表明|意味着|可以推断|由此可见|因此可以|预计|将会|有望)/g;
const OVERVIEW = /(本文将|下面将|接下来将|首先介绍|总的来说|总体而言|简而言之|概括来说|主要包括以下|从以下几个方面)/g;
const SUMMARY = /(总之|综上|总而言之|综上所述|由此可见|归根结底|说到底|让我们|未来可期|拭目以待)/g;
const ABSTRACT_OPEN = /(至关重要|具有重要意义|意义重大|是关键|是核心|不可或缺|举足轻重|发挥着.{0,6}作用)/g;
const DETAIL = /(\d|https?:\/\/|[A-Z]{2,}|年|月|日)/g;
export function scanDiscourse(text, genre, opts = {}) {
    if (opts.enabled === false)
        return [];
    const DASH = Number.isFinite(Number(opts.dashFloor)) ? Number(opts.dashFloor) : 2;
    const COLON = Number.isFinite(Number(opts.colonFloor)) ? Number(opts.colonFloor) : 8;
    const BOLD = Number.isFinite(Number(opts.boldFloor)) ? Number(opts.boldFloor) : 6;
    const EMOJI = Number.isFinite(Number(opts.emojiFloor)) ? Number(opts.emojiFloor) : 0.5;
    const DISMIN = Number.isFinite(Number(opts.disclaimerMin)) ? Number(opts.disclaimerMin) : 2;
    const CLUSMIN = Number.isFinite(Number(opts.clusterMin)) ? Number(opts.clusterMin) : 2;
    const t = String(text ?? '');
    if (t.length < 200)
        return [];
    const g = genre || detectGenre(t);
    const ss = sentences(t);
    if (ss.length < 4)
        return [];
    const hits = [];
    const weak = [];
    const add = (dimension, ruleId, kind, snippet, start, fact, isWeak = false) => {
        const h = { ruleId, kind: `disc-${dimension}-${kind}`, snippet: snippet.slice(0, 40), start, fact: `[${dimension}]${isWeak ? '（弱线索，单独不足以立案）' : ''} ${fact}` };
        (isWeak ? weak : hits).push(h);
    };
    const paras = t.split(/\n\s*\n/).map((p) => p.trim()).filter((p) => p.length > 0);
    const first = paras[0] || t.slice(0, 200);
    const last = paras[paras.length - 1] || t.slice(-200);
    if (OVERVIEW.test(first) && !DETAIL.test(first)) {
        add('structure', 'dr4', 'overview-only', first, 0, `首段只做概览、不含具体事实（无数字/日期/专名）：「${first.slice(0, 30)}…」。删掉它读者不损失任何事实。`, true);
    }
    if (paras.length >= 3 && SUMMARY.test(last) && !DETAIL.test(last)) {
        add('structure', 'dr4', 'summary-only', last, Math.max(0, t.length - last.length), `末段只做总结、不含新事实：「${last.slice(0, 30)}…」。与首段概览构成总分总壳。`, true);
    }
    if (paras.length >= 3) {
        let abstractOpens = 0;
        for (const p of paras) {
            const head = p.split(SENT)[0] || '';
            if (ABSTRACT_OPEN.test(head) && !DETAIL.test(head))
                abstractOpens++;
        }
        if (abstractOpens >= Math.ceil(paras.length * 0.6)) {
            add('structure', 'dr4', 'abstract-topic-sentences', paras[0].slice(0, 40), 0, `${paras.length} 段里 ${abstractOpens} 段的首句是抽象概括而非具体内容（≥60%）。每段先搭一个概括台子再讲事实，是英文 topic-sentence 体的直译。`);
        }
    }
    hits.push(...scanProsody(t));
    if (ss.length >= 8) {
        const cvLen = cv(ss.map((s) => s.length));
        const cvClause = cv(ss.map((s) => cnt(s, /[，、；]/g) + 1));
        const cvTTR = cv(ss.map((s) => new Set(s.split('')).size / s.length));
        const V = [
            ['句长', cvLen, VARIANCE_REF.cvLen, '句长过于均匀'],
            ['小句数', cvClause, VARIANCE_REF.cvClause, '每句的小句数过于均匀'],
            ['词汇多样性', cvTTR, VARIANCE_REF.cvTTR, '每句的用字重复率过于均匀'],
        ];
        const low = V.filter(([, v, r]) => v < r.p5);
        if (low.length >= 2) {
            const detail = V.map(([name, v, r]) => `${name} CV=${v.toFixed(3)}（母语 P5=${r.p5}、中位 ${r.p50}）`).join('；');
            add('variance', 'dr15', 'collapse-cluster', ss[0], 0, `方差塌缩 ${low.length}/3 维低于母语文档 P5：${detail}。内容可能没问题，但整篇节奏/复杂度太均匀——这是「每句都对、整篇像 AI」的机制（Sourati 2026 Nature Human Behaviour：LLM 润色保留内容但复杂度方差降 21–50%；我方 C-ReD 复现 TPR@5% 最高 72.2%）。改法：长短句相间、详略相间、虚实相生，不要每句都一个模板。对应刘大櫆「音节者神气之迹」、朱光潜「套板反应」。`);
        }
    }
    const detail = per1k(cnt(t, DETAIL), t.length);
    const rd = ref('general', 'detailPer1k');
    if (detail < rd.p10 && rd.p10 > 0)
        add('detail', 'dr11', 'low-detail', t.slice(0, 40), 0, `具体细节密度 ${detail.toFixed(2)}/千字（数字/日期/链接/专名），${band(detail, rd)}。抽象陈述多、可核验的 specifics 少。`, true);
    const disN = cnt(t, DISCLAIMER);
    if (disN >= DISMIN)
        add('pragmatics', 'dr4', 'disclaimer-pile', t.slice(0, 40), 0, `免责/提醒句 ${disN} 处（需要注意的是/请注意/仅供参考/不构成建议…）。非用户要求时属堆叠。`);
    const polN = cnt(t, POLITE);
    if (polN >= 1)
        add('pragmatics', 'dr7', 'service-boilerplate', t.slice(0, 40), 0, `服务套话 ${polN} 处（希望对你有帮助/好问题/当然可以/让我们拭目以待…）。`);
    const infN = cnt(t, INFERENCE);
    const uncN = cnt(t, /(不确定|未检索到|待确认|可能错了|没有把握|存疑|我无法确认|或许|大概)/g);
    if (infN >= 5 && uncN === 0)
        add('pragmatics', 'dr11', 'over-certain', t.slice(0, 40), 0, `推断标记 ${infN} 处（说明/表明/意味着/预计…）但零不确定表达。把推断说成确定。`, true);
    const dash = per1k(cnt(t, /——/g), t.length);
    const colon = per1k(cnt(t, /：/g), t.length);
    const bold = per1k(cnt(t, /\*\*/g), t.length);
    const emoji = per1k(cnt(t, /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu), t.length);
    const rDash = ref(g, 'dashPer1k'), rColon = ref(g, 'colonPer1k');
    if (dash > rDash.p90 && dash >= DASH)
        add('format', 'dr10', 'dash-excess', t.slice(0, 40), 0, `破折号 ${dash.toFixed(2)}/千字，${band(dash, rDash)}。`);
    if (colon > rColon.p90 && colon >= COLON)
        add('format', 'dr10', 'colon-excess', t.slice(0, 40), 0, `冒号 ${colon.toFixed(2)}/千字，${band(colon, rColon)}。`);
    if (bold > BOLD)
        add('format', 'dr10', 'bold-excess', t.slice(0, 40), 0, `加粗标记 ${bold.toFixed(2)}/千字（>${BOLD}）。母语 prose 几乎不用行内加粗。`);
    if (emoji > EMOJI)
        add('format', 'dr10', 'emoji-excess', t.slice(0, 40), 0, `emoji ${emoji.toFixed(2)}/千字。正文里的装饰性 emoji。`);
    hits.push(...weak);
    if (weak.length >= CLUSMIN) {
        hits.push({ ruleId: 'dr4', kind: 'disc-cluster', snippet: t.slice(0, 40), start: 0, fact: `篇章级弱线索聚簇 ${weak.length} 条（${weak.map((h) => h.kind.replace('disc-', '')).join('、')}）。单条不足以立案，共现才提示整体文风问题。` });
    }
    return hits.sort((a, b) => a.start - b.start);
}
export function renderDiscourseHits(hits) {
    if (!hits.length)
        return '';
    const lines = hits.map((h) => `- ${h.fact}（定位：「${h.snippet}」）`);
    return `篇章级线索（G4，只报客观值与母语同体裁分位，不是分数；是否该改由你逐处裁决）：\n${lines.join('\n')}`;
}
export function aiFlavorScore(text, genre) {
    const hits = scanDiscourse(text, genre);
    let s = 0;
    for (const h of hits) {
        if (h.kind.includes('variance-collapse-cluster'))
            s += 3;
        else if (h.kind.includes('format-'))
            s += 1;
        else if (h.kind.includes('structure-'))
            s += 1;
        else if (h.kind.includes('pragmatics-'))
            s += 1;
        else if (h.kind.includes('disc-cluster'))
            s += 1;
        else if (h.kind.includes('detail-'))
            s += 0.5;
    }
    return s;
}
const DISYLL_VERBS = ['进行', '开展', '实施', '加以', '予以', '给予', '采取', '展开', '种植', '修建', '建造', '购买', '销售', '生产', '制造', '研发', '探索', '研究', '分析', '讨论', '解决', '处理', '改善', '提高', '降低', '增加', '减少', '优化', '调整', '修改', '说明', '解释', '描述', '总结', '归纳', '比较', '对比', '评估', '评价', '判断', '决定', '选择', '安排', '计划', '准备', '突破', '创新', '改革', '改造', '转变', '转化', '升级', '迭代', '推进', '推动', '促进', '加强', '强化', '深化', '细化', '实化', '具体化'];
const MONO_NOUNS = new Set('树花草木房车船路桥山河湖海田地园林果菜粮油盐茶酒烟糖布纸笔墨书画琴棋球旗灯钟表镜窗门墙瓦砖石沙土泥灰尘烟雾云雨雪霜冰风雷电光声音色香味气力功名权利钱财物品人情理法道术学问案卷册页行字词句文诗歌曲艺'.split(''));
export function scanProsody(text) {
    const hits = [];
    const re = new RegExp('(' + DISYLL_VERBS.join('|') + ')([\\u4e00-\\u9fff])(?=[，。；、！？\\s]|$)', 'g');
    let m;
    while ((m = re.exec(text)) !== null && hits.length < 12) {
        if (!MONO_NOUNS.has(m[2]))
            continue;
        hits.push({ ruleId: 'dr15', kind: 'disc-prosody-2plus1', snippet: m[0], start: m.index, fact: `[prosody]「${m[1]}${m[2]}」是双音动词＋单音宾语（2+1），违汉语韵律（Luo 2015 眼动：注视/回视增加）。改单音动词「${m[2] === '树' ? '种树' : m[1][0] + m[2]}」或双音宾语「${m[1]}${m[2]}木/类」。` });
    }
    return hits;
}
export function scanTopicChain(text) {
    const hits = [];
    const ss = text.split(/(?<=[。！？])/).map((x) => x.replace(/s+/g, '').trim()).filter((x) => x.length >= 4 && /[一-鿿]{2,}/.test(x));
    const contentWords = (s) => new Set((s.match(/[\u4e00-\u9fff]{2,}/g) || []).filter((w) => !/^(我们|你们|他们|它们|这个|那个|这些|那些|这里|那里|现在|目前|今天|昨天|明天|时候|情况|问题|东西|事情|方面|部分|一些|很多|非常|比较|可以|需要|应该|必须|已经|正在|将要|就是|还是|但是|因为|所以|如果|虽然|而且|并且)$/.test(w)));
    let streak = 0;
    for (let i = 1; i < ss.length && hits.length < 12; i++) {
        const prev = ss[i - 1], cur = ss[i];
        if (cur.length < 4)
            continue;
        const pw = contentWords(prev), cw = contentWords(cur);
        let shared = false;
        for (const w of cw)
            if (pw.has(w)) {
                shared = true;
                break;
            }
        if (shared) {
            streak = 0;
            continue;
        }
        if (/^[\u4e00-\u9fff]{1,2}(了|着|过|到|在|是|有|能|会|可以|应该|必须)/.test(cur) && !/^(它|其|该|此|这|那|他|她|他们|她们|它们)/.test(cur)) {
            streak++;
            if (streak >= 3)
                hits.push({ ruleId: 'dr14', kind: 'disc-topic-switch', snippet: cur.slice(0, 30), start: text.indexOf(cur), fact: `[topic] 连续 ${streak} 句话题中断且零主语、无显性重提（持续不连贯）。汉语单次零主语切换是常态，连续多次才提示。建议补出话题主语。` });
        }
    }
    return hits;
}
