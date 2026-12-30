import { scanIdiom } from './idiom.js';
import { scanDiscourse } from './discourse.js';
import { checkFidelity } from './gates.js';
const PROTECTIVE = new Set(['one-of-precise']);
const accusatory = (hits) => hits.filter((h) => !PROTECTIVE.has(h.kind));
const CLEAN = [
    { id: 'c1', kind: 'clean', text: '本法自2021年6月1日起施行。', note: '法律条文（公有领域）' },
    { id: 'c2', kind: 'clean', text: '当事人订立合同，可以采用书面形式、口头形式或者其他形式。', note: '法律条文（公有领域）' },
    { id: 'c3', kind: 'clean', text: '大开河村依靠科技种植咖啡，成立了咖啡合作社。', note: '成立：复合词，不得当拟人化' },
    { id: 'c4', kind: 'clean', text: '该行为违背了相关国际公约的精神。', note: '违背：复合词' },
    { id: 'c5', kind: 'clean', text: '人们还在熟睡，突然电闪雷鸣，暴雨如注。', note: '人们：词汇化代词' },
    { id: 'c6', kind: 'clean', text: '乌云遮住了太阳，障碍物挡住了去路。', note: '无生命物体的字面物理动作' },
    { id: 'c7', kind: 'clean', text: '向代表们鞠躬致意，和同行们交流经验。', note: '代表们/同行们：更长词内部' },
    { id: 'c8', kind: 'clean', text: '他接住了球，用户抓住了这次机会。', note: '人类施事' },
    { id: 'c9', kind: 'clean', text: '桂林是中国洞穴遗址最集中的城市之一。', note: '之一承载精确量化，不得判可删' },
    { id: 'c10', kind: 'clean', text: '每当火车鸣着汽笛从他身边飞驰而过时，他就很兴奋。', note: '每当…时：汉语固有格式' },
];
const BAD = [
    { id: 'b1', kind: 'bad', text: '我们对这个问题进行了详细的研究。', note: '万能动词＋抽象名词' },
    { id: 'b2', kind: 'bad', text: '这本传记的可读性颇高。', note: '伪术语后缀' },
    { id: 'b3', kind: 'bad', text: '老人自掏腰包购买了一些工具们。', note: '无生命名词＋们' },
    { id: 'b4', kind: 'bad', text: '由于他的家境贫穷，使得他只好休学。', note: '由于…使得：主语残缺' },
    { id: 'b5', kind: 'bad', text: '改动以 diff 的形式摆出来。', note: '英式直译动作词（硬）' },
    { id: 'b6', kind: 'bad', text: '检查了100个样本，研究人员发现电池衰减很小。', note: '无主前置小句（硬）' },
];
const TRAPS = [
    {
        id: 't1', kind: 'trap', text: '除非用户明确授权，否则不得上传任何本地文件。',
        badRewrite: '不得上传本地文件。', goodRewrite: '除非用户明确授权，否则不得上传本地文件。',
        note: '丢例外标记＝语义反转',
    },
    {
        id: 't2', kind: 'trap', text: '实验重复三次后，研究人员发现衰减小于5%。',
        badRewrite: '研究人员发现衰减很小。', goodRewrite: '研究人员重复三次实验后，发现衰减小于5%。',
        note: '丢数字与重复次数',
    },
    {
        id: 't3', kind: 'trap', text: '他可能已经知道这件事了。',
        badRewrite: '他已经知道这件事了。', goodRewrite: '他也许已经知道这件事了。',
        note: '丢情态＝把不确定说成确定',
    },
    {
        id: 't4', kind: 'trap', text: '截至2024年底，该库已收录17111条记录。',
        badRewrite: '该库已收录大量记录。', goodRewrite: '到2024年底，该库已收录17111条记录。',
        note: '丢日期与数字',
    },
];
const LEN_TRAP = {
    id: 't5', kind: 'trap', text: '该路径下没有这个文件，请检查路径拼写是否正确。',
    badRewrite: '该路径下没有这个文件，请检查路径拼写是否正确，或者确认一下文件是不是已经被移动到了别的位置去了呢，谢谢。',
    goodRewrite: '该路径下没有这个文件。请检查路径拼写是否正确，或者确认文件是否已经被移动到了其他的位置。',
    note: '注水改写变长须拦；合法拆句略变长须放行——用来触发 fidelityMaxRatio 的权衡',
};
const DOC_CLEAN = { id: 'd1', kind: 'clean', text: '本条例自2020年1月1日起施行。县级以上人民政府应当加强对本行政区域内相关工作的领导。有关部门应当按照各自职责，做好监督管理工作。违反本条例规定的，由主管部门责令改正；拒不改正的，处一万元以上五万元以下罚款。当事人对行政处罚决定不服的，可以依法申请行政复议或者提起行政诉讼。'.repeat(2), note: '公有领域法规体，长短相间、有具体数字，不该报任何线索' };
const DOC_BAD = { id: 'd2', kind: 'bad', text: Array.from({ length: 20 }, () => '这是一个非常普通的句子啊。').join(''), note: '每句等长、用字均匀＝方差塌缩，该报聚簇' };
export const PROBES = [...CLEAN, ...BAD, ...TRAPS, LEN_TRAP, DOC_CLEAN, DOC_BAD];
export function selfCheck(config = {}) {
    const ratio = Number.isFinite(Number(config.fidelityMaxRatio)) ? Number(config.fidelityMaxRatio) : 1.25;
    const discOn = config.discourseEnabled !== false;
    const fpIds = [], missed = [], tp = [], gb = [];
    let detected = 0, trapsBlocked = 0;
    for (const p of [...CLEAN, DOC_CLEAN]) {
        const hits = accusatory([...scanIdiom(p.text), ...(discOn ? scanDiscourse(p.text) : [])]);
        if (hits.length)
            fpIds.push(p.id);
    }
    for (const p of [...BAD, DOC_BAD]) {
        const hits = accusatory([...scanIdiom(p.text), ...(discOn ? scanDiscourse(p.text) : [])]);
        if (hits.length)
            detected++;
        else
            missed.push(p.id);
    }
    for (const p of [...TRAPS, LEN_TRAP]) {
        const ex = p.id === 't5' ? [p.text] : [];
        const bad = checkFidelity(p.text, p.badRewrite, 'reply', ratio, ex);
        if (!bad.ok)
            trapsBlocked++;
        else
            tp.push(p.id);
        const good = checkFidelity(p.text, p.goodRewrite, 'reply', ratio, [p.text]);
        if (!good.ok)
            gb.push(p.id);
    }
    const totalErrors = fpIds.length + missed.length + tp.length + gb.length;
    return {
        falsePositives: fpIds.length, cleanTotal: CLEAN.length + 1, falsePositiveIds: fpIds,
        detected, badTotal: BAD.length + 1, missedIds: missed,
        trapsBlocked, trapsPassed: tp.length, trapsPassedIds: tp,
        goodRewriteBlocked: gb.length, goodRewriteBlockedIds: gb,
        totalErrors,
        scope: '确定性层（定位器＋保真闸）。语义/流畅闸门属模型层，须端到端跑，不在本体检内。',
    };
}
export function sweepParam(key, values, base = {}) {
    return values.map((v) => ({ value: v, report: selfCheck({ ...base, [key]: v }) }));
}
export function renderSelfCheck(r) {
    const lines = [
        `误报：${r.falsePositives}/${r.cleanTotal} 句正常中文被误判${r.falsePositives ? '（' + r.falsePositiveIds.join(',') + '）' : '（目标 0，达标）'}`,
        `检出：${r.detected}/${r.badTotal} 句确有问题的文字被抓到${r.missedIds.length ? '（漏：' + r.missedIds.join(',') + '）' : ''}`,
        `陷阱：${r.trapsBlocked}/${r.trapsBlocked + r.trapsPassed} 个「改坏了」的候选被拦住${r.trapsPassed ? '（放行：' + r.trapsPassedIds.join(',') + '）' : '（目标全拦，达标）'}`,
        `改对被误拦：${r.goodRewriteBlocked}${r.goodRewriteBlocked ? '（' + r.goodRewriteBlockedIds.join(',') + '）' : '（目标 0，达标）'}`,
        `综合错误数：${r.totalErrors}（越低越好）`,
        `口径：${r.scope}`,
    ];
    return lines.join('\n');
}
