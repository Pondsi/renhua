const BODY_VERBS = [
    '摆', '摆放', '接', '抓', '握', '抱', '背', '扛', '抬', '举', '扔', '丢', '踢', '踩', '站', '坐', '躺', '爬',
    '扑', '咬', '吞', '咽', '尝', '闻', '伸手', '点头', '摇头', '招手', '挥手', '握手', '拥抱', '抚', '摸', '拍',
    '捏', '拧', '掰', '撕', '扯', '拽', '搀', '扶', '搂', '揽', '揣', '掖', '端', '捧', '托', '顶', '驮', '拎',
    '攥', '掐', '挠', '搔', '舔', '吮', '嚼', '啃', '叼', '衔', '捂', '掩', '遮', '挡', '推', '拉', '拖', '拽', '立',
];
const COMPLEMENTS = ['住', '了', '出来', '起来', '上去', '下来', '得动', '不动', '得住', '不住', '得下', '不下', '得了', '不了', '得着', '不着'];
const HUMAN_AGENTS = [
    '他', '她', '我', '你', '您', '咱', '谁', '人', '人们', '大家', '众人', '用户', '开发者', '读者', '作者', '车主',
    '顾客', '客户', '玩家', '孩子', '儿童', '学生', '老师', '教师', '司机', '乘客', '行人', '老人', '妇女', '男子',
    '女子', '工人', '农民', '士兵', '医生', '护士', '律师', '法官', '警察', '队员', '球员', '选手', '运动员', '选手',
    '母亲', '父亲', '妈妈', '爸爸', '父母', '儿子', '女儿', '兄弟', '姐妹', '朋友', '同事', '老板', '员工', '顾客',
];
const ABSTRACT_TOPICS = [
    '改动', '差异', '任务', '功能', '方案', '流程', '进度', '结果', '问题', '需求', '能力', '秩序', '价值', '意义',
    '数据', '信息', '内容', '文字', '文章', '代码', '界面', '消息', '权限', '确认', '环节', '步骤', '阶段', '局面',
    '趋势', '风险', '机会', '挑战', '优势', '劣势', '特点', '亮点', '卖点', '门槛', '前提', '条件', '基础', '核心',
    '关键', '重点', '难点', '痛点', '逻辑', '结构', '体系', '机制', '制度', '政策', '规则', '标准', '规范', '目标',
    '目的', '方向', '路线', '策略', '打法', '玩法', '生态', '格局', '态势', '节奏', '力度', '深度', '广度', '温度',
    '账单', '报价', '价格', '成本', '利润', '收入', '支出', '预算', '资金', '电池', '续航', '质保', '保修', '保养',
];
const SENT_SPLIT = /(?<=[。！？；!?;\n])/;
const PRONOUNS = ['它', '它们', '其', '该', '此', '这', '那', '他', '她', '他们', '她们', '本人', '前者', '后者'];
const STOP_ENTITIES = new Set([
    '真实', '重要', '明显', '常见', '具体', '实际', '相关', '主要', '基本', '一般', '特殊', '普通', '正常', '正确', '错误', '严重', '简单', '复杂', '困难', '容易', '清楚', '清晰', '模糊', '明确', '准确', '精确', '完整', '完全', '充分', '足够', '必要', '必需', '关键', '核心', '重点', '核心', '真正', '虚假', '有效', '无效', '有用', '无用', '良好', '优秀', '卓越', '杰出', '突出', '显著', '巨大', '庞大', '微小', '细小', '重大', '轻微', '强烈', '剧烈', '温和', '温柔', '粗暴', '严厉', '严格', '宽松', '紧张', '轻松', '愉快', '悲伤', '愤怒', '平静', '激动', '兴奋', '沮丧', '焦虑', '担心', '放心', '满意', '失望', '希望', '绝望', '自信', '自卑', '骄傲', '谦虚', '诚实', '虚伪', '善良', '邪恶', '美丽', '丑陋', '漂亮', '难看', '干净', '肮脏', '整洁', '凌乱', '安静', '吵闹', '热闹', '冷清', '明亮', '昏暗', '黑暗', '光明', '温暖', '寒冷', '炎热', '凉爽', '干燥', '潮湿', '新鲜', '陈旧', '古老', '年轻', '年老', '年幼', '快速', '缓慢', '迅速', '迟缓', '早', '晚', '新', '旧', '好', '坏', '大', '小', '多', '少', '高', '低', '长', '短', '宽', '窄', '厚', '薄', '重', '轻', '硬', '软', '强', '弱', '深', '浅', '远', '近', '前', '后', '左', '右', '上', '下', '中', '外', '内', '全', '部', '分', '整', '个', '些', '种', '类', '样', '般', '等', '各', '每', '某', '本', '该', '此', '那', '这',
    '我们', '你们', '他们', '它们', '自己', '大家', '这样', '那样', '这里', '那里', '现在', '目前', '今天', '昨天',
    '明天', '时候', '情况', '问题', '东西', '事情', '方面', '部分', '一些', '很多', '非常', '比较', '可以', '需要',
    '应该', '必须', '已经', '正在', '将要', '就是', '还是', '但是', '因为', '所以', '如果', '虽然', '而且', '并且',
]);
function sentences(text) {
    const out = [];
    let pos = 0;
    for (const part of text.split(SENT_SPLIT)) {
        if (part)
            out.push({ text: part, start: pos });
        pos += part.length;
    }
    return out;
}
export function scanAnthropomorphic(text, cap = 24) {
    const hits = [];
    const verbAlt = BODY_VERBS.slice().sort((a, b) => b.length - a.length).join('|');
    const compAlt = COMPLEMENTS.slice().sort((a, b) => b.length - a.length).join('|');
    const re = new RegExp(`(${verbAlt})(?:${compAlt})`, 'g');
    let m;
    while ((m = re.exec(text)) !== null && hits.length < cap) {
        const start = m.index;
        const before = text.slice(Math.max(0, start - 16), start);
        if (HUMAN_AGENTS.some((h) => before.includes(h)))
            continue;
        const after = text.slice(start + m[0].length, start + m[0].length + 6);
        if (/^[球杯碗盘桌椅箱包裹书笔手机电脑]/.test(after))
            continue;
        if (/(?:把|将)[^，。；]{0,6}[球杯碗盘桌椅箱包裹书笔]/.test(before))
            continue;
        const topic = ABSTRACT_TOPICS.find((t) => before.includes(t) || after.includes(t));
        const snippet = text.slice(start, Math.min(text.length, start + m[0].length + 4));
        hits.push({
            ruleId: 'dr13',
            kind: 'anthropomorphic-verb',
            snippet,
            start,
            fact: topic
                ? `抽象话题「${topic}」配人体动作动词「${m[0]}」，中文不这样搭配`
                : `人体动作动词「${m[0]}」的施事不是人（前文 16 字内无人称/人类名词）`,
        });
    }
    return hits;
}
export function scanPronounChain(text, cap = 16) {
    const hits = [];
    const ss = sentences(text);
    const sharedEntities = (a, b) => {
        const found = new Set();
        for (let i = 0; i < b.length; i++) {
            for (let len = Math.min(8, b.length - i); len >= 2; len--) {
                const w = b.slice(i, i + len);
                if (found.has(w))
                    break;
                if (a.includes(w)) {
                    found.add(w);
                    break;
                }
            }
        }
        const arr = [...found].sort((x, y) => y.length - x.length);
        return arr.filter((w) => !arr.some((o) => o !== w && o.length > w.length && o.includes(w)));
    };
    for (let i = 1; i < ss.length && hits.length < cap; i++) {
        const prev = ss[i - 1];
        const cur = ss[i];
        if (cur.text.trim().length < 8)
            continue;
        for (const e of sharedEntities(prev.text, cur.text)) {
            if (STOP_ENTITIES.has(e))
                continue;
            if (!/[\u4e00-\u9fffA-Za-z]/.test(e))
                continue;
            if (/^[的了是在和与及或并且而就不都很也还只]/.test(e))
                continue;
            const at = cur.text.indexOf(e);
            if (at === -1)
                continue;
            const head = cur.text.slice(0, at);
            if (PRONOUNS.some((p) => head.includes(p)))
                continue;
            if (PRONOUNS.some((p) => prev.text.includes(p)))
                continue;
            if (/(不要|不得|禁止|切勿|谨防|务必|应当|应该|须|拒绝|举报|报警|小心|注意)/.test(cur.text + prev.text))
                continue;
            hits.push({
                ruleId: 'dr14',
                kind: 'pronoun-chain',
                snippet: cur.text.slice(Math.max(0, at - 6), Math.min(cur.text.length, at + e.length + 8)).trim(),
                start: cur.start + at,
                fact: `「${e}」在相邻两句重复出现，前句未用代词，本句该实体前也没有代词/指示词`,
            });
            break;
        }
    }
    return hits;
}
const EURO_PATTERNS = [
    { kind: 'weak-verb', re: /(进行|作出|做出|予以|加以|给予|采取|开展|实施|展开)(?:了|一个|一次)?(?:[\u4e00-\u9fff]{0,6}的)?(研究|讨论|分析|贡献|反应|试验|实验|调查|处理|解决|改善|提高|降低|增加|减少|优化|调整|修改|说明|解释|描述|总结|归纳|比较|对比|评估|评价|判断|决定|选择|安排|计划|准备|突破|创新|改革|改造|转变|转化|升级|迭代)/g, fact: '万能动词＋抽象名词（文字的义肢），应还原为单个正规动词' },
    { kind: 'pseudo-jargon', re: /(可读性|可听性|可看性|可玩性|知名度|前瞻性|危险性|严重性|热情型|专业性|难度很高|具有很高的|颇具|更具)/g, fact: '伪术语/名词化后缀，中文本可直接用形容词或动词' },
    { kind: 'one-of', re: /(最[^，。；]{1,12}之一|之一|其中之一)/g, fact: '「…之一」多为英文 one of 的直译，范围明确或无需照顾同类时应删' },
    { kind: 'plural-men', re: /(民众|听众|观众|读者|球员|顾客|乘客|师生|同胞|官员|文武百官|人)们/g, fact: '无生命或已表多数的名词加「们」是硬套英文复数' },
    { kind: 'passive-bei', re: /被(升为|选为|指出|怀疑|准许|允许|接受|吓倒|告知|通知|要求|建议|认为|誉为|称为|评为)/g, fact: '该用主动语气或受事主语句（糖都吃光了），不必套「被」' },
    { kind: 'adverb-de', re: /(成功地|苦心孤诣地|苦口婆心地|苦中作乐地|顺利地|圆满地)/g, fact: '「地」字副词冗余，动词本身已含结果' },
    { kind: 'copula-shi', re: /是(很|非常|十分|特别|相当|极)[^，。；]{1,8}的/g, fact: '中文形容词可直接作谓语，不必加系词「是」…的' },
    { kind: 'when-dang', re: /当[^，。；]{2,20}(的时候|时|之时)/g, fact: '「当…时」是 when 的直译，中文多可省' },
    { kind: 'due-shide', re: /由于[^。；]{2,24}(使得|使|让|导致)/g, fact: '「由于…使得…」造成主语残缺，删「由于」或「使得」' },
    { kind: 'about-guanyu', re: /^(关于|有关)[^，。；]{2,16}(的|，)/g, fact: '句首「关于/有关」多为冗余介词' },
    { kind: 'cause-death', re: /(造成|导致)[^，。；]{1,12}(死亡|伤亡|的发生|的出现|的产生)/g, fact: '迂回作态，直接用动词（死了九十八人）' },
    { kind: 'article-yige', re: /(一个|一项|一种|一位)[^，。；]{0,2}(问题|方案|功能|特点|优势|挑战|机会|风险|目标|任务|过程|阶段)/g, fact: '「一＋量词」是不定冠词 a/an 的直译，不强调数量时可省' },
    { kind: 'imperative-pile', re: /(?:^|[。！？；\n])\s*(请确保|请注意|请记住|请考虑|请务必|务必|确保|记住|注意|别忘了|不要忘记|一定要|千万要?|请)[^，。；]{2,24}/g, fact: '句首祈使（请/务必/确保/记住/注意）是英文手册体直译；中文叙述应改为陈述句，连续多句祈使尤其不协调' },
    { kind: 'front-load', re: /(重要的是|最重要的是|关键在于|关键点是|核心是|核心在于|重点是|重点在于|值得注意的是|需要强调的是|必须指出的是|需要指出的是|值得一提的是)[^，。；]{0,30}/g, fact: '「重要的是/关键在于/值得注意的是」是英文 BLUF 框架直译；中文常可直说结论，不必先搭一个强调台' },
];
export function scanEuropeanized(text, cap = 24) {
    let hits = [];
    for (const p of EURO_PATTERNS) {
        const re = new RegExp(p.re.source, p.re.flags);
        let m;
        while ((m = re.exec(text)) !== null && hits.length < cap) {
            hits.push({ ruleId: 'dr15', kind: p.kind, snippet: m[0], start: m.index, fact: p.fact });
        }
        if (hits.length >= cap)
            break;
    }
    const imp = hits.filter((h) => h.kind === 'imperative-pile').sort((a, b) => a.start - b.start);
    const keep = new Set();
    for (let i = 0; i < imp.length; i++) {
        for (let j = i + 1; j < imp.length; j++) {
            if (imp[j].start - imp[i].start <= 80) {
                keep.add(imp[i]);
                keep.add(imp[j]);
            }
        }
    }
    hits = hits.filter((h) => h.kind !== 'imperative-pile' || keep.has(h));
    const deRe = /[^，。；！？\n]{0,12}的[^，。；！？\n]{0,12}的[^，。；！？\n]{0,12}的[^，。；！？\n]{0,12}/g;
    let m2;
    while ((m2 = deRe.exec(text)) !== null && hits.length < cap) {
        hits.push({ ruleId: 'dr15', kind: 'de-pile', snippet: m2[0].slice(0, 40), start: m2.index, fact: '短句内连用三个以上「的」，层次被压平，应改并列或后饰' });
    }
    return hits;
}
const DANGLING_VERBS = [
    '检查', '检测', '测试', '测量', '统计', '调查', '分析', '观察', '记录', '对比', '比较', '试验', '实验',
    '跑', '行驶', '使用', '运营', '采集', '收集', '抽样', '走访', '访谈', '查阅', '检索', '监测', '跟踪',
    '评估', '核算', '清点', '盘点', '排查', '检修', '更换', '维修', '保养', '充电', '放电', '循环', '衰减',
    '读取', '扫描', '遍历', '执行', '运行', '调用', '编译', '构建', '部署', '发布', '验证', '校验', '复核',
    '询问', '咨询', '采访', '调研', '考察', '勘查', '审计', '盘点', '试用', '体验', '操作', '驾驶', '骑行',
];
const COGNITION_VERBS = ['发现', '知道', '证明', '表明', '显示', '证实', '意识到', '认识到', '得知', '看出', '了解到', '确认', '断定', '推断', '得出结论', '注意到', '觉察', '发觉'];
const NUM_MEASURE = '[0-9一二三四五六七八九十百千万几两半]+[个只条块项次种台辆份位名件套批轮天年月日小时分钟秒度倍成公里千米米瓦时度电]?';
export function scanDanglingClause(text, cap = 12) {
    const hits = [];
    const verbAlt = DANGLING_VERBS.slice().sort((a, b) => b.length - a.length).join('|');
    const cogAlt = COGNITION_VERBS.slice().sort((a, b) => b.length - a.length).join('|');
    const re = new RegExp(`(?:^|[。！？；\\n])\\s*((?:${verbAlt})了?[^，。；！？\\n]{0,20}?${NUM_MEASURE}[^，。；！？\\n]{0,16})[，,]\\s*([^，。；！？\\n]{1,14}?)(${cogAlt})`, 'g');
    let m;
    while ((m = re.exec(text)) !== null && hits.length < cap) {
        const lead = m[1];
        const agent = m[2];
        const cog = m[3];
        if (/^(经过|通过|在|随着|当|由于|为了|作为|据|根据|按|按照)/.test(lead))
            continue;
        if (/^(但|而|却|于是|所以|因此|然后|接着|同时|另外|此外|不过|然而|其实|结果)/.test(agent))
            continue;
        const bare = lead.replace(/了/, '');
        const suggestion = `${agent}经过${bare}${cog}`;
        hits.push({
            ruleId: 'dr16',
            kind: 'dangling-clause',
            snippet: `${lead}，${agent}${cog}`,
            start: m.index,
            fact: `前一小句「${lead}」以动词开头、无主语，施事「${agent}」到第二小句才出现（英语 Having V-ed O, S found P 的直译）。应改为「${suggestion}…」：施事前置，前句降为「经过/通过」状语`,
        });
    }
    return hits;
}
export function scanIdiom(text) {
    return [...scanAnthropomorphic(text), ...scanPronounChain(text), ...scanEuropeanized(text), ...scanDanglingClause(text)];
}
export function renderIdiomHits(hits) {
    if (!hits.length)
        return '';
    const lines = hits.slice(0, 20).map((h) => `- [${h.ruleId}/${h.kind}] 原句片段=「${h.snippet}」 客观事实：${h.fact}`);
    return '【中文地道性线索（代码定位，判定仍由你做）】\n' + lines.join('\n');
}
