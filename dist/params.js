export const PARAM_GROUPS = [
    { id: 'gate', label: '质量闸门', note: '决定「改写稿能不能被采纳」。调松会放进出问题的文字，调紧会一个字都不改。' },
    { id: 'retry', label: '整改与超时', note: '决定「改几轮、等多久」。调高更彻底但更慢，调低更快但可能改不干净。' },
    { id: 'discourse', label: '篇章级线索', note: '决定「整篇文章的哪些痕迹会被提示给判官」。只影响提示，不直接拦截。' },
    { id: 'style', label: '风格', note: '决定「往哪个方向改文风」。50＝不改变原文风格。' },
    { id: 'context', label: '对话上下文', note: '决定「判官能看到多少前文」。涉密环境可关。' },
    { id: 'notice', label: '提示与排版', note: '决定「软问题怎么告诉你、要不要动排版」。' },
    { id: 'rule', label: '规则与禁词', note: '你自己加的额外要求。只能增加要求，不能豁免内置硬规则。' },
];
export const PARAMS = [
    {
        key: 'semanticGate', label: '语义等价闸门', group: 'gate', type: 'number',
        default: 4.5, min: 0, max: 6, step: 0.1, unit: '分（0–6）', danger: true,
        what: '改写稿必须保住原意才能被采纳。这一项是「意思保住了多少」的最低分：6＝完全等价，5＝大部分，4＝大致，3＝不等价但共享细节，2＝同话题，1＝完全不同。',
        why: '默认 4.5 来自 GYAFC 实测：500 句×5 名标注员，人工正式改写的语义分只有 4.57/6，不是 6。4.5 是人类天花板级，既能覆盖去壳/换语序/补代词等平滑变换，又挡住丢区间、丢条件的改写。',
        raise: '调高（如 5.5）＝要求几乎逐字保义。后果：判出了问题却一个字都不敢改，整改率骤降，很多本可改善的文字原样放行。',
        lower: '调低（如 3.0）＝允许意思有明显变化。后果：文字变顺了，但事实/数字/条件可能悄悄变了——这是最危险的失效模式。',
    },
    {
        key: 'fluencyGate', label: '流畅度闸门', group: 'gate', type: 'number',
        default: 4.0, min: 0, max: 5, step: 0.1, unit: '分（0–5）', danger: true,
        what: '改写稿读起来必须够顺才能被采纳。这一项是「顺不顺」的最低分。',
        why: '默认 4.0：低于 4 的改写通常引入了新的别扭（语序乱、搭配生硬），采纳它等于越改越差。',
        raise: '调高（如 4.8）＝只要稍微不顺就拒收。后果：整改率下降，保守但可能漏掉本可改善的文字。',
        lower: '调低（如 2.5）＝允许改得更别扭。后果：采纳了读着更差的稿子，违背「不越改越差」的设计目标。',
    },
    {
        key: 'fidelityMaxRatio', label: '字数膨胀上限', group: 'gate', type: 'number',
        default: 1.25, min: 1, max: 3, step: 0.05, unit: '倍',
        what: '改写稿字数最多是原文的多少倍。锚定原文，防多轮整改越改越长。短文本另有 +20 字绝对余量。',
        why: '默认 1.25：去翻译腔通常是删冗余（变短），偶尔拆长句（略变长）。1.25 倍够拆句，又挡住注水。',
        raise: '调高（如 2.0）＝允许改写稿翻倍。后果：可能采纳注水稿，篇幅冒充深度。',
        lower: '调低（如 1.05）＝几乎不许变长。后果：拆长句、补代词这类必要改写会被拒收。',
    },
    {
        key: 'deStripRatio', label: '「的」字抽血判据', group: 'gate', type: 'number',
        default: 0.4, min: 0.1, max: 0.9, step: 0.05, unit: '倍',
        what: '防「为了去 AI 味把文字改残」。原文本来用「的」（密度≥2%），改写后「的」密度掉到原文的这个倍数以下、且文本缩短，就判为抽血并拒收。',
        why: '默认 0.4：绝对下限不可迁移——实测 3.6% 的绝对下限会误拦 47.2% 的母语句（那是网文体校准值）。相对判据只在「掉得特别狠」时才拦。',
        raise: '调高（如 0.7）＝掉三成就拦。后果：正常的「的」字精简会被误拦，整改率下降。',
        lower: '调低（如 0.2）＝掉八成才拦。后果：电报体抽血（把「的」几乎删光）可能放行，文字变得生硬。',
    },
    {
        key: 'maxRetries', label: '最大整改轮数', group: 'retry', type: 'number',
        default: 3, min: 0, max: 10, step: 1, unit: '轮',
        what: '检查不合格时最多重新改写几轮。每轮都取历次最优稿，不会越改越差。',
        why: '默认 3：实测多数问题 1–2 轮收敛；3 轮覆盖绝大多数，再多收益递减而耗时线性增长。引擎硬顶 10。',
        raise: '调高（如 6）＝更彻底。后果：更慢、更费 token；超过 4 轮后改善通常很小。',
        lower: '调低（如 1）＝只改一轮。后果：复杂问题改不干净，软违规残余更多。设 0＝只检查不改。',
    },
    {
        key: 'strictAll', label: '软违规也拦截', group: 'retry', type: 'boolean',
        default: false,
        what: '默认：硬违规绝不放行，软违规（文风类）穷尽整改后交付历史最优稿并如实标注。开启后软违规未清零也不放行。',
        why: '默认 false：文风是梯度问题，追求 100% 清零会导致无限整改或过度改写。硬规则（安全/事实）已经绝不放行。',
        raise: '开启＝更严格。后果：大量文字被 block，用户拿到的是「检查失败」而不是可用的稿子。',
        lower: '关闭（默认）＝文风问题如实标注但仍交付。后果：可能交付带轻微文风问题的文字，但有说明。',
    },
    {
        key: 'pairwiseTieBreak', label: '同分交换双跑', group: 'retry', type: 'boolean',
        default: true,
        what: '两个候选质量分相同时，交换顺序再判一次，两次都更优才采纳，不一致判平。防判官的位置偏差。',
        why: '默认 true：实测 LLM 判官位置一致性只有 65%（GPT-4）到 23.8%（Claude-v1），单次比较不可靠。',
        raise: '开启（默认）＝更稳。代价：同分时多一次模型调用。',
        lower: '关闭＝省一次调用。后果：同分时可能因位置偏差采纳较差的稿子。',
    },
    {
        key: 'timeoutPerCallMs', label: '单次模型调用超时', group: 'retry', type: 'number',
        default: 45000, min: 500, max: 480000, step: 1000, unit: '毫秒',
        what: '单次判官/改写调用的超时。长文判官输出可达上万 token，本地大模型需要更长时间。',
        why: '默认 45000（45 秒）：覆盖多数云端模型；本地大模型或超长文需调高，否则重试会超时并 fail-open（放行未检查的文字）。',
        raise: '调高（如 120000）＝给本地大模型更多时间。后果：单次检查更慢，但减少超时导致的 fail-open。',
        lower: '调低（如 10000）＝更快失败。后果：长文/慢模型频繁超时，fail-open 放行未检查文字——这是静默失效。',
    },
    {
        key: 'totalDeadlineMs', label: '单次检查总预算', group: 'retry', type: 'number',
        default: 180000, min: 5000, max: 1800000, step: 5000, unit: '毫秒',
        what: '一次完整检查（含所有整改轮）的总时间上限。到点即交付历次最优稿。',
        why: '默认 180000（3 分钟）：覆盖 3 轮整改×每轮多次调用。保证终止性。',
        raise: '调高＝允许更久的检查。后果：用户等更久。',
        lower: '调低＝更快交付。后果：整改轮数被截断，可能没改完就交付。',
    },
    {
        key: 'discourseEnabled', label: '篇章级线索', group: 'discourse', type: 'boolean',
        default: true,
        what: '是否扫描整篇文章的结构/细节/语用/格式痕迹，并把客观事实提示给判官。只影响提示，不直接拦截。',
        why: '默认 true：实测句子级特征对 AI 味几乎零判别力（228 组合 TPR@1% 最大 4.3%），AI 味主要是篇章级属性，必须看整篇。',
        raise: '开启（默认）＝判官能看到篇章级客观事实。',
        lower: '关闭＝只看句子级。后果：整篇的结构/格式问题不会被提示，AI 味去除能力下降。',
    },
    {
        key: 'discDashFloor', label: '破折号提示下限', group: 'discourse', type: 'number',
        default: 2, min: 0, max: 20, step: 0.5, unit: '处/千字',
        what: '破折号密度超过同体裁母语 P90、且超过这个绝对下限，才提示判官。',
        why: '默认 2：多数体裁母语破折号 P90＝0，任何一次出现都超 P90；加绝对下限防「一个破折号就报」。实测破折号是判别力最强的篇章特征（AUC .722）。',
        raise: '调高（如 5）＝更宽容。后果：破折号偏多的文字不再被提示。',
        lower: '调低（如 0.5）＝更敏感。后果：正当的破折号用法也被提示，判官注意力被稀释。',
    },
    {
        key: 'discColonFloor', label: '冒号提示下限', group: 'discourse', type: 'number',
        default: 8, min: 0, max: 40, step: 1, unit: '处/千字',
        what: '冒号密度超过同体裁母语 P90、且超过这个绝对下限，才提示判官。',
        why: '默认 8：冒号在中文里承担正当的解释/列举功能，只有明显偏多才提示。',
        raise: '调高＝更宽容。后果：冒号滥用不再被提示。',
        lower: '调低＝更敏感。后果：正当的解释性冒号也被提示。',
    },
    {
        key: 'discBoldFloor', label: '加粗提示下限', group: 'discourse', type: 'number',
        default: 6, min: 0, max: 40, step: 1, unit: '处/千字',
        what: '行内加粗标记密度超过这个值才提示。母语 prose 几乎不用行内加粗。',
        why: '默认 6：实测 AI 文本加粗密度 4.1/千字 vs 母语 0.002，是显著差异；6 以上基本可断定是装饰性加粗。',
        raise: '调高＝更宽容。后果：加粗滥用不再被提示。',
        lower: '调低＝更敏感。后果：正当的强调也被提示。',
    },
    {
        key: 'discEmojiFloor', label: 'emoji 提示下限', group: 'discourse', type: 'number',
        default: 0.5, min: 0, max: 10, step: 0.1, unit: '个/千字',
        what: '正文里 emoji 密度超过这个值才提示。',
        why: '默认 0.5：正式中文正文几乎不用 emoji；聊天场景用户明确要求的除外（判官裁决）。',
        raise: '调高＝更宽容。后果：emoji 装饰不再被提示。',
        lower: '调低（如 0）＝任何 emoji 都提示。后果：聊天里正当的表情也被提示。',
    },
    {
        key: 'discDisclaimerMin', label: '免责堆叠提示阈值', group: 'discourse', type: 'number',
        default: 2, min: 1, max: 10, step: 1, unit: '处',
        what: '免责/提醒句（需要注意的是/请注意/仅供参考/不构成建议…）达到这个数量才提示堆叠。',
        why: '默认 2：单条免责可能是必要的；两条以上通常是堆叠。',
        raise: '调高＝更宽容。后果：免责堆叠不再被提示。',
        lower: '调低到 1＝单条也提示。后果：必要的安全提醒也被提示。',
    },
    {
        key: 'discClusterMin', label: '弱线索聚簇阈值', group: 'discourse', type: 'number',
        default: 2, min: 1, max: 6, step: 1, unit: '条',
        what: '弱线索（单独不足以立案）达到这个数量才额外给「整体文风问题」的聚簇提示。',
        why: '默认 2：单条弱线索可能是噪声；两条共现才提示整体问题。这是 SlopSift/humanizer 的成熟做法。',
        raise: '调高＝更保守。后果：只有很多弱线索同时出现才提示整体问题。',
        lower: '调低到 1＝单条弱线索也提示整体问题。后果：噪声被当成整体问题。',
    },
    {
        key: 'exemplarsEnabled', label: '检索母语范例', group: 'discourse', type: 'boolean',
        default: true,
        what: '改写时从本地母语范例库检索几条同语体的自然句子，喂给改写器当风格参考（只参考语气/节奏，不照抄内容、不引入范例事实）。需先设 exemplarsPath 指向本地索引。',
        why: '默认 true 但未设路径时自然无效：retrieve-then-edit 有实测（TinyStyler 800M 少样本胜 GPT-4、ZeroStylus 检索句+段模板），廉价提升「像人」。索引由本地已授权语料构建，不入远端发布包。',
        raise: '开启＋设路径＝改写更贴近母语自然度。',
        lower: '关闭＝不检索范例。后果：少一个提升自然度的杠杆，但更省一次本地检索。',
    },
    {
        key: 'exemplarsTopK', label: '范例条数', group: 'discourse', type: 'number',
        default: 3, min: 1, max: 8, step: 1, unit: '条',
        what: '每次改写检索几条母语范例。',
        why: '默认 3：2–5 条足够给风格锚点；太多会稀释注意力、占提示篇幅。',
        raise: '调高（如 6）＝更多风格参考。后果：提示变长、可能引入不相关范例。',
        lower: '调低到 1＝只给最相关一条。后果：风格锚点单一。',
    },
    {
        key: 'exemplarsPath', label: '母语范例索引路径', group: 'discourse', type: 'text',
        default: '',
        what: '本地母语范例索引 JSON 的绝对路径（dev/corpus/build-exemplar-index.mjs 从已授权语料构建）。留空＝不启用检索。',
        why: '默认空：范例库含已授权语料，只能本地用、严禁随远端发布包分发；故不内置默认路径，由使用者指向本地索引。',
        raise: '设为有效本地索引路径＝启用检索范例。',
        lower: '留空＝关闭检索（功能无效但无害）。',
    },
    {
        key: 'entailmentCheck', label: 'L1 模型蕴含校验', group: 'gate', type: 'boolean',
        default: true,
        what: '改写候选过了确定性事实闸后，再用宿主判官把改写拆成原子断言逐条核对原文（claim 分解＋证据引用），抓确定性闸漏掉的开放语义事实改动（主客互换/因果/含义）。判官故障时放行并留痕（fail-open）。',
        why: '默认 true：真实数据实测确定性闸只覆盖可判定事实（极端对抗负例召回 9.9%），开放语义须模型补（LLM-judge 真实改动 8/10）。代码注释通道跳过省调用。',
        raise: '开启（默认）＝多一道开放语义事实兜底，每次改写多一次宿主调用。',
        lower: '关闭＝只靠确定性闸。后果：论元互换/因果反转等开放语义改动可能漏检，但省一次调用、更快。',
    },
    {
        key: 'entailmentRejectNeutral', label: '蕴含严拒中立', group: 'gate', type: 'boolean',
        default: false, danger: true,
        what: '蕴含判官判 neutral（原文未明确蕴含改写）时是否也拒收。默认只拒 contradict（明确冲突）。',
        why: '默认 false：neutral 常是合法释义判官拿不准，严拒会过度拦截、阻碍去 AI 味；确定性闸已守可判定事实。',
        raise: '开启＝保义宁严，neutral 也拒。后果：事实更稳但整改率下降，很多本可改善的文字原样放行。',
        lower: '关闭（默认）＝只拒明确冲突。后果：极少数判官拿不准的改动可能放行。',
    },
    {
        key: 'entailmentModel', label: '蕴含判官模型', group: 'gate', type: 'text',
        default: '',
        what: '指定蕴含判官用的模型（留空沿用会话模型）。',
        why: '默认空：建议与改写模型异源以降自偏（判官给自家文本打高分的倾向）；单宿主时靠温度 0＋证据引用降偏。',
        raise: '设为另一模型＝异源判官，降自偏。',
        lower: '留空＝沿用会话模型（省配置，但同源自偏风险略高）。',
    },
    ...['oral', 'narrative', 'elaboration', 'hedging', 'affect', 'classical'].map((k) => {
        const M = {
            oral: ['口语度/介入度', '多用语气词与人称代词、短句、单双音词偏口语', '调高＝更像聊天，更亲切但可能不够正式', '调低＝更书面，更正式但可能生硬'],
            narrative: ['叙事度', '多用过去/「了」、第三人称、时间副词', '调高＝更像讲故事', '调低＝更偏静态陈述'],
            elaboration: ['铺陈/显化度', '显式因果/条件/顺承复句与顺序词', '调高＝逻辑连接更明确，但更啰嗦、更翻译腔', '调低＝更意合，更简洁但可能跳跃'],
            hedging: ['模糊谦敬度', '多用模糊限制语与情态、插入语、谦敬', '调高＝更委婉，但可能显得不确定', '调低＝更直陈，更果断但可能武断'],
            affect: ['情感强度', '增强语与形容词密度高、可感叹', '调高＝更有感染力，但可能夸张', '调低＝更克制，更冷静但可能平淡'],
            classical: ['典雅度', '偏文言词与四字格、单音节择古', '调高＝更典雅，但可能晦涩', '调低＝纯白话，更易懂但可能少韵味'],
        };
        const [label, what, raise, lower] = M[k];
        return {
            key: 'style' + k[0].toUpperCase() + k.slice(1), label, group: 'style', type: 'number',
            default: 50, min: 0, max: 100, step: 5, unit: '（0–100）',
            what: what + '。50＝不改变原文风格。只调审美，不改语体/体裁（那等于改语义）。',
            why: '默认 50＝中性，不注入任何风格指令，保持原文风格。依据 Biber 多维分析与冯胜利语体语法。',
            raise, lower,
        };
    }),
    {
        key: 'dialogueContext', label: '对话上下文', group: 'context', type: 'enum',
        default: 'recent', options: [{ value: 'recent', label: '最近对话（默认）' }, { value: 'off', label: '关闭' }],
        what: '判官能看到多少前文。对立壳「不是A而是B」是否成立，取决于前文有没有让人误以为 A。',
        why: '默认 recent：没有前文，判官无法判断「否定一个读者本就不会有的误解」这类问题。',
        raise: '开启（默认）＝判官能判语境相关问题。',
        lower: '关闭＝涉密/强隔离环境。后果：语境相关问题判不了，对立壳等规则会退化。',
    },
    {
        key: 'dialogueContextMaxMessages', label: '上下文条数上限', group: 'context', type: 'number',
        default: 10, min: 1, max: 50, step: 1, unit: '条',
        what: '最多取最近几条对话给判官。',
        why: '默认 10：覆盖多数语境需求，又不让提示过长稀释注意力。',
        raise: '调高＝更多语境。后果：提示更长，判官注意力被稀释，可能漏报。',
        lower: '调低＝更少语境。后果：跨多轮的语境问题判不了。',
    },
    {
        key: 'dialogueContextMaxChars', label: '上下文总字数上限', group: 'context', type: 'number',
        default: 5000, min: 500, max: 20000, step: 500, unit: '字',
        what: '上下文总字数上限（实现截到 4999 以满足「小于 5000」）。',
        why: '默认 5000：与条数上限双重约束，防超长上下文。',
        raise: '调高＝允许更长上下文。后果：提示更长，注意力稀释。',
        lower: '调低＝更短上下文。后果：长对话的早期语境丢失。',
    },
    {
        key: 'softNotice', label: '软残余提示', group: 'notice', type: 'enum',
        default: 'style-silent',
        options: [{ value: 'always', label: '总是提示' }, { value: 'style-silent', label: '文风静默、事实仍挂（默认）' }, { value: 'never', label: '从不提示' }],
        what: '整改后仍有软违规时怎么告诉你。硬违规照旧 block。',
        why: '默认 style-silent：文风问题挂一堆小字会干扰阅读；事实类问题必须让你知道。',
        raise: 'always＝所有软问题都提示。后果：小字很多，干扰阅读。',
        lower: 'never＝都不提示。后果：你不知道还有哪些问题没改干净。',
    },
    {
        key: 'typography', label: '中文排版整改', group: 'notice', type: 'enum',
        default: 'off',
        options: [{ value: 'off', label: '关闭（默认）' }, { value: 'safe', label: '安全项' }, { value: 'full', label: '全部（含争议项）' }],
        what: '确定性排版整改：safe＝中英空格/重复标点/专名大小写；full＝另含数字间距与标点全角化。',
        why: '默认 off：不静默重排用户文字。排版是作者的选择，不是缺陷。',
        raise: 'safe/full＝自动整理排版。后果：可能改动你有意为之的排版。',
        lower: 'off（默认）＝不动排版。',
    },
    {
        key: 'allowCommentDeletion', label: '允许删无信息注释', group: 'notice', type: 'boolean',
        default: true,
        what: '允许删除整条无信息的代码注释（签名回声/流水账/变更日志）。仅 code-comment 通道，回复正文永不整体删除。',
        why: '默认 true：无信息注释是噪声，删掉比留着好。保护区（为什么/隐性约束/安全说明）一律保留。',
        raise: '开启（默认）＝可删无信息注释。',
        lower: '关闭＝只精炼不删。后果：签名回声类注释会留着。',
    },
    {
        key: 'rulesLanguage', label: '规则语言', group: 'rule', type: 'enum',
        default: 'auto', options: [{ value: 'auto', label: '自动（默认）' }, { value: 'zh', label: '中文' }, { value: 'en', label: 'English' }],
        what: '内置规则用哪个语言版本喂判官。auto 按文字 CJK 占比自动选。中文为单一事实源。',
        why: '默认 auto：中文文字用中文规则更准，英文文字用英文译版。',
        raise: '强制 zh/en＝固定语言。后果：另一语言的文字可能判不准。',
        lower: 'auto（默认）＝自动选。',
    },
];
export function defaultParams() {
    const out = {};
    for (const p of PARAMS)
        out[p.key] = p.default;
    return out;
}
export function clampParam(key, value) {
    const p = PARAMS.find((x) => x.key === key);
    if (!p)
        return value;
    if (p.type === 'boolean')
        return value === true || value === 'true';
    if (p.type === 'enum')
        return p.options.some((o) => o.value === value) ? value : p.default;
    if (p.type === 'number') {
        const n = Number(value);
        if (!Number.isFinite(n))
            return p.default;
        return Math.max(p.min ?? -Infinity, Math.min(p.max ?? Infinity, n));
    }
    return String(value ?? p.default);
}
