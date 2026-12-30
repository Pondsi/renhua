const VOLITIONAL_VERBS = [
    '伸手', '点头', '摇头', '招手', '挥手', '握手', '拥抱', '抚', '摸', '舔', '吮', '嚼', '啃', '叼', '衔',
    '挠', '搔', '搀', '扶', '搂', '揽', '尝', '闻', '咬', '吞', '咽', '捏', '拧', '掰', '撕', '扯', '拽', '攥', '掐', '捂', '掖', '揣',
];
const CALQUE_VERBS = ['摆', '摆放', '接', '立', '站'];
const LITERAL_VERBS = [
    '抓', '握', '抱', '背', '扛', '抬', '举', '扔', '丢', '踢', '踩', '坐', '躺', '爬', '扑', '拍', '遮', '挡', '掩',
    '推', '拉', '拖', '顶', '驮', '拎', '端', '捧', '托',
];
const BODY_VERBS = [...VOLITIONAL_VERBS, ...CALQUE_VERBS, ...LITERAL_VERBS];
const COMPLEMENTS = ['住', '了', '出来', '起来', '上去', '下来', '得动', '不动', '得住', '不住', '得下', '不下', '得了', '不了', '得着', '不着'];
const COMPOUND_LEFT = {
    背: '违背负', 立: '成矗建树设确林独直耸屹挺中孤对竖鼎壁鹤', 接: '对连迎直间承嫁剪交链衔焊粘拼移转递紧密切邻跟',
    摆: '摇', 站: '车驿兵岗哨网', 抓: '紧', 握: '掌把', 推: '助', 托: '烘寄拜委',
    抱: '环拥', 抬: '哄', 举: '列枚', 顶: '屋山', 端: '开极终', 捧: '吹',
    遮: '拦', 挡: '遮阻抵', 掩: '遮', 拉: '拖', 拖: '延', 踢: '拳', 踩: '践', 咬: '叮', 吞: '并侵', 咽: '吞呜',
    揽: '包', 扯: '牵', 衔: '头', 摸: '触', 扶: '搀', 搂: '拥', 闻: '寡',
};
const IDIOM_OK = [
    '抓住重点', '抓住关键', '抓住机遇', '抓住机会', '抓住主线', '抓住本质', '抓住核心', '抓住方向', '抓住时机', '抓住要害', '抓住龙头',
    '抓重点', '抓关键', '抓机遇', '抓机会', '抓主线', '抓本质', '抓核心', '抓时机',
    '摆事实', '摆道理', '摆龙门阵', '站得住脚', '站住脚', '站得住', '立得住脚', '顶住压力', '扛住压力', '接下来', '接下去',
    '摸得着', '摸不着', '看得见', '摸得着、听得见', '抓得住', '握得住', '立得住', '行得通', '站得住',
];
const HUMAN_AGENTS = [
    '他', '她', '我', '你', '您', '咱', '谁', '人', '人们', '大家', '众人', '用户', '开发者', '读者', '作者', '车主',
    '顾客', '客户', '玩家', '孩子', '儿童', '学生', '老师', '教师', '司机', '乘客', '行人', '老人', '妇女', '男子',
    '女子', '工人', '农民', '士兵', '医生', '护士', '律师', '法官', '警察', '队员', '球员', '选手', '运动员', '选手',
    '母亲', '父亲', '妈妈', '爸爸', '父母', '儿子', '女儿', '兄弟', '姐妹', '朋友', '同事', '老板', '员工', '顾客',
    '先生', '女士', '小姐', '教授', '博士', '院士', '专家', '学者', '记者', '编辑', '主任', '经理', '总裁', '董事长',
    '市长', '省长', '部长', '院长', '校长', '会长', '作家', '诗人', '画家', '大夫', '师傅', '同志', '同学', '家长',
    '教练', '裁判', '导游', '客服', '管理员', '负责人', '发言人', '代表', '委员', '议员', '官员', '干部', '村民', '居民',
];
const ABSTRACT_TOPICS = [
    '改动', '差异', '任务', '功能', '方案', '流程', '进度', '结果', '问题', '需求', '能力', '秩序', '价值', '意义',
    '数据', '信息', '内容', '文字', '文章', '代码', '界面', '消息', '权限', '确认', '环节', '步骤', '阶段', '局面',
    '趋势', '风险', '机会', '挑战', '优势', '劣势', '特点', '亮点', '卖点', '门槛', '前提', '条件', '基础', '核心',
    '关键', '重点', '难点', '痛点', '逻辑', '结构', '体系', '机制', '制度', '政策', '规则', '标准', '规范', '目标',
    '目的', '方向', '路线', '策略', '打法', '玩法', '生态', '格局', '态势', '节奏', '力度', '深度', '广度', '温度',
    '账单', '报价', '价格', '成本', '利润', '收入', '支出', '预算', '资金', '电池', '续航', '质保', '保修', '保养',
    '说法', '观点', '论断', '主张', '立场', '借口', '理由', '论点', '结论', '判断', '解释', '定义', '概念', '理论',
    '历史', '时代', '社会', '国家', '市场', '命运', '未来', '科学', '技术', '算法', '模型', '系统', '程序', '服务',
    '平台', '产品', '城市', '经济', '文化', '教育', '法律', '时间', '岁月', '自然', '生活', '世界', '命运',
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
    const sents = sentences(text);
    let m;
    while ((m = re.exec(text)) !== null && hits.length < cap) {
        const start = m.index;
        const verb = m[1];
        const prev = start > 0 ? text[start - 1] : '';
        if (prev && (COMPOUND_LEFT[verb] || '').includes(prev))
            continue;
        if (LITERAL_VERBS.includes(verb))
            continue;
        const sent = sents.find((s) => start >= s.start && start < s.start + s.text.length);
        const clauseStart = sent ? Math.max(sent.start, text.lastIndexOf('，', start) + 1, text.lastIndexOf('、', start) + 1) : Math.max(0, start - 16);
        const before = text.slice(clauseStart, start);
        const beforeWide = text.slice(sent ? sent.start : Math.max(0, start - 16), start);
        const agentScope = beforeWide.replace(/(?:向|对|给|跟|和|与|为|替|朝|往|被|让|叫)(?:我们|你们|他们|她们|它们|他|她|我|你|您|咱|人|人们|大家)/g, '');
        if (HUMAN_AGENTS.some((h) => agentScope.includes(h)))
            continue;
        const after = text.slice(start + m[0].length, start + m[0].length + 6);
        if (/^[球杯碗盘桌椅箱包裹书笔手机电脑]/.test(after))
            continue;
        if (/(?:把|将)[^，。；]{0,6}[球杯碗盘桌椅箱包裹书笔]/.test(before))
            continue;
        const topic = ABSTRACT_TOPICS.find((t) => before.includes(t) || after.includes(t));
        if (!topic)
            continue;
        if (ANIMATE_AGENTS.some((a) => agentScope.includes(a)))
            continue;
        if (/(?:被|让|叫|给|遭|受)[^，。；]{0,8}$/.test(before))
            continue;
        const around = text.slice(Math.max(0, start - 6), start + m[0].length + 6);
        if (IDIOM_OK.some((x) => around.includes(x)))
            continue;
        const snippet = text.slice(start, Math.min(text.length, start + m[0].length + 4));
        hits.push({
            ruleId: 'dr13',
            kind: 'anthropomorphic-verb',
            snippet,
            start,
            fact: topic
                ? `抽象话题「${topic}」配人体动作动词「${m[0]}」，中文不这样搭配`
                : `人体动作动词「${m[0]}」的施事不是人（本句动词前无人称/人类名词）`,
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
            const atPrev = prev.text.indexOf(e);
            const preCur = at > 0 ? cur.text[at - 1] : '';
            const prePrev = atPrev > 0 ? prev.text[atPrev - 1] : '';
            const postCur = cur.text[at + e.length] || '';
            const postPrev = prev.text[atPrev + e.length] || '';
            if (/[不没未别请应须要予让使令]/.test(preCur) || /[不没未别请应须要予让使令]/.test(prePrev))
                continue;
            if (/[了着过]/.test(postCur) || /[了着过]/.test(postPrev))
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
const ANIMATE_AGENTS = ['蚊子', '跳蚤', '虱子', '虫子', '蚂蚁', '蜜蜂', '苍蝇', '狗', '猫', '鸟', '鸡', '鸭', '鹅', '猪', '牛', '羊', '马', '鱼', '蛇', '鼠', '老虎', '狮子', '狼', '熊', '猴', '兔子', '宠物'];
const NON_HUMAN_NOUNS = [
    '工具', '问题', '房间', '设备', '项目', '要求', '困难', '影响', '办法', '措施', '信息', '现象', '平台', '文件', '数据',
    '功能', '模块', '接口', '参数', '配置', '任务', '目录', '字段', '记录', '消息', '事件', '状态', '结果', '选项', '按钮',
    '页面', '组件', '服务', '实例', '节点', '集群', '容器', '镜像', '脚本', '函数', '变量', '常量', '类型', '属性', '方法',
    '对象', '数组', '列表', '字典', '集合', '队列', '单元格', '工作表', '幻灯片',
    '文档', '段落', '句子', '词语', '字符', '标点', '数字', '字母', '单位', '维度', '指标', '阈值', '边界', '条件', '约束',
    '规则', '策略', '算法', '模型', '网络', '协议', '端口', '地址', '路径', '链接', '域名', '证书', '密钥', '令牌', '账号',
    '密码', '权限', '角色', '产品', '商品', '订单', '包裹', '快递', '车辆', '汽车', '手机', '电脑', '软件', '硬件', '应用',
    '程序', '系统', '网站', '网页', '文章', '书籍', '杂志', '报纸', '电影', '歌曲', '视频', '图片', '照片', '音乐', '游戏',
    '城市', '国家', '地区', '学校', '公司', '企业', '机构', '组织', '部门', '行业', '产业', '市场', '品牌', '店铺', '酒店',
    '餐厅', '菜品', '食物', '水果', '蔬菜', '植物', '花朵', '树木', '星星', '月亮', '太阳', '云朵', '山峰', '河流',
];
const NOUN_LEFT_OK = /[的了和与及、，。；：！？（）\s些个种类多等这那各每数几半两十百千万亿0-9]/;
const EURO_PATTERNS = [
    { kind: 'weak-verb', re: /(进行|作出|做出|予以|加以|给予|采取|开展|实施|展开)(?:了|一个|一次)?(?:[\u4e00-\u9fff]{0,6}的)?(研究|讨论|分析|贡献|反应|试验|实验|调查|处理|解决|改善|提高|降低|增加|减少|优化|调整|修改|说明|解释|描述|总结|归纳|比较|对比|评估|评价|判断|决定|选择|安排|计划|准备|突破|创新|改革|改造|转变|转化|升级|迭代)/g, fact: '万能动词＋抽象名词（文字的义肢），应还原为单个正规动词' },
    { kind: 'pseudo-jargon', re: /(可读性|可听性|可看性|可玩性|知名度|前瞻性|危险性|严重性|热情型|专业性|难度很高|具有很高的|颇具|更具)/g, fact: '伪术语/名词化后缀，中文本可直接用形容词或动词' },
    { kind: 'one-of', re: /(最[^，。；]{1,12}之一|之一|其中之一)/g, fact: '「…之一」多为英文 one of 的直译，范围明确或无需照顾同类时应删' },
    { kind: 'plural-men', re: /(民众|听众|观众|读者|球员|顾客|乘客|师生|同胞|官员|文武百官)们/g, fact: '已表多数的指人名词再加「们」多为冗余（民众们/听众们）；是否该改由判官按语域裁决' },
    { kind: 'plural-men-inanimate', re: new RegExp(`(${NON_HUMAN_NOUNS.join('|')})们`, 'g'), leftGuard: NOUN_LEFT_OK, fact: '无生命名词加「们」是硬套英文复数，中文无此形态' },
    { kind: 'passive-bei', re: /被(升为|选为|指出|怀疑|准许|允许|接受|吓倒|告知|通知|要求|建议|认为|誉为|称为|评为)/g, fact: '该用主动语气或受事主语句（糖都吃光了），不必套「被」' },
    { kind: 'adverb-de', re: /(成功地|苦心孤诣地|苦口婆心地|苦中作乐地|顺利地|圆满地)/g, fact: '「地」字副词冗余，动词本身已含结果' },
    { kind: 'copula-shi', re: /是(很|非常|十分|特别|相当|极)[^，。；]{1,8}的/g, fact: '中文形容词可直接作谓语，不必加系词「是」…的' },
    { kind: 'when-dang', re: /当[^，。；]{2,20}(的时候|时|之时)/g, fact: '「当…时」是 when 的直译，中文多可省' },
    { kind: 'due-shide', re: /由于[^。；]{2,24}(使得|使|让|导致)/g, fact: '「由于…使得…」造成主语残缺，删「由于」或「使得」' },
    { kind: 'about-guanyu', re: /(^|[。！？；\n])(关于|有关)[^，。；]{2,16}(的|，)/g, boundary: true, fact: '句首「关于/有关」多为冗余介词' },
    { kind: 'cause-death', re: /(造成|导致)[^，。；]{1,12}(死亡|伤亡|的发生|的出现|的产生)/g, fact: '迂回作态，直接用动词（死了九十八人）' },
    { kind: 'article-yige', re: /(一个|一项|一种|一位)[^，。；]{0,2}(问题|方案|功能|特点|优势|挑战|机会|风险|目标|任务|过程|阶段)/g, fact: '「一＋量词」是不定冠词 a/an 的直译，不强调数量时可省' },
    { kind: 'imperative-pile', re: /(?:^|[。！？；\n])\s*(请确保|请注意|请记住|请考虑|请务必|务必|确保|记住|注意|别忘了|不要忘记|一定要|千万要?|请)[^，。；]{2,24}/g, fact: '句首祈使（请/务必/确保/记住/注意）是英文手册体直译；中文叙述应改为陈述句，连续多句祈使尤其不协调' },
    { kind: 'front-load', re: /(重要的是|最重要的是|关键在于|关键点是|核心是|核心在于|重点是|重点在于|值得注意的是|需要强调的是|必须指出的是|需要指出的是|值得一提的是)[^，。；]{0,30}/g, fact: '「重要的是/关键在于/值得注意的是」是英文 BLUF 框架直译；中文常可直说结论，不必先搭一个强调台' },
];
export function scanEuropeanized(text, cap = 24) {
    const buckets = new Map();
    const push = (h) => {
        const b = buckets.get(h.kind);
        if (b) {
            if (b.length < cap)
                b.push(h);
        }
        else
            buckets.set(h.kind, [h]);
    };
    for (const p of EURO_PATTERNS) {
        const re = new RegExp(p.re.source, p.re.flags);
        let m;
        while ((m = re.exec(text)) !== null) {
            const off = p.boundary ? m[1].length : 0;
            if (p.leftGuard) {
                const prev = m.index > 0 ? text[m.index - 1] : '';
                if (prev && !p.leftGuard.test(prev))
                    continue;
            }
            push({ ruleId: 'dr15', kind: p.kind, snippet: m[0].slice(off), start: m.index + off, fact: p.fact });
            if ((buckets.get(p.kind)?.length ?? 0) >= cap)
                break;
        }
    }
    const deRe = /[^，。；！？\n]{0,12}的[^，。；！？\n]{0,12}的[^，。；！？\n]{0,12}的[^，。；！？\n]{0,12}/g;
    let m2;
    while ((m2 = deRe.exec(text)) !== null) {
        push({ ruleId: 'dr15', kind: 'de-pile', snippet: m2[0].slice(0, 40), start: m2.index, fact: '短句内连用三个以上「的」，层次被压平，应改并列或后饰' });
        if ((buckets.get('de-pile')?.length ?? 0) >= cap)
            break;
    }
    let hits = [...buckets.values()].flat();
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
    for (const h of hits) {
        if (h.kind !== 'one-of')
            continue;
        const left = text.slice(Math.max(0, h.start - 24), h.start);
        if (/最|首|第一|唯一|排名|前列|之最|数一数二|数得上/.test(left + h.snippet)) {
            h.kind = 'one-of-precise';
            h.fact = '「之一」在此承载精确量化（最高级/序数/排名），删除会把「其中之一」变成「唯一」，改变命题真值——不得删';
        }
    }
    hits = hits.filter((h) => !(h.kind === 'about-guanyu' && /^有关(部门|人员|单位|方面|规定|要求|事项|情况|问题|资料|信息)/.test(h.snippet)));
    hits = hits.filter((h) => {
        if (h.kind !== 'when-dang')
            return true;
        const left = text.slice(Math.max(0, h.start - 2), h.start);
        return !/每|正|恰|每当/.test(left);
    });
    const byKind = new Map();
    for (const h of hits) {
        const b = byKind.get(h.kind);
        if (b)
            b.push(h);
        else
            byKind.set(h.kind, [h]);
    }
    for (const b of byKind.values())
        b.sort((a, c) => a.start - c.start);
    const out = [];
    for (let round = 0; out.length < cap; round++) {
        let added = 0;
        for (const b of byKind.values()) {
            if (round < b.length && out.length < cap) {
                out.push(b[round]);
                added++;
            }
        }
        if (!added)
            break;
    }
    return out.sort((a, b) => a.start - b.start);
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
