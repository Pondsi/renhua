import { maskCodeRegions, ZH_UNITS } from './signals.js';
export const PROPER_NOUNS = {
    github: 'GitHub', gitlab: 'GitLab', gitee: 'Gitee', javascript: 'JavaScript', typescript: 'TypeScript',
    python: 'Python', nodejs: 'Node.js', 'node.js': 'Node.js', mysql: 'MySQL', postgresql: 'PostgreSQL',
    mongodb: 'MongoDB', redis: 'Redis', nginx: 'Nginx', docker: 'Docker', kubernetes: 'Kubernetes',
    linux: 'Linux', windows: 'Windows', macos: 'macOS', ios: 'iOS', android: 'Android',
    json: 'JSON', html: 'HTML', css: 'CSS', yaml: 'YAML', sql: 'SQL', nosql: 'NoSQL',
    api: 'API', url: 'URL', uri: 'URI', http: 'HTTP', https: 'HTTPS', cpu: 'CPU', gpu: 'GPU',
    sdk: 'SDK', cli: 'CLI', gui: 'GUI', ide: 'IDE', ui: 'UI', ux: 'UX',
    swift: 'Swift', rust: 'Rust', golang: 'Go', java: 'Java', kotlin: 'Kotlin', ruby: 'Ruby', php: 'PHP',
    vue: 'Vue', react: 'React', angular: 'Angular', django: 'Django', flask: 'Flask', spring: 'Spring',
    tensorflow: 'TensorFlow', pytorch: 'PyTorch', ollama: 'Ollama', openai: 'OpenAI', chatgpt: 'ChatGPT',
    deepseek: 'DeepSeek', qwen: 'Qwen', claude: 'Claude', anthropic: 'Anthropic', wasm: 'Wasm',
};
const CJK = '\u4e00-\u9fff\u3400-\u4dbf';
const LATIN = 'A-Za-z0-9';
function isUnitBoundary(s, i) {
    for (const u of ZH_UNITS) {
        if (s.startsWith(u, i))
            return true;
    }
    return false;
}
function spaceBetween(s, mask, includeDigits) {
    const latinCls = includeDigits ? LATIN : 'A-Za-z';
    let out = '';
    let n = 0;
    for (let i = 0; i < s.length; i++) {
        const ch = s[i];
        out += ch;
        if (mask[i] || i + 1 >= s.length)
            continue;
        const next = s[i + 1];
        if (mask[i + 1])
            continue;
        const cjkNow = new RegExp(`[${CJK}]`).test(ch);
        const latinNow = new RegExp(`[${latinCls}]`).test(ch);
        const cjkNext = new RegExp(`[${CJK}]`).test(next);
        const latinNext = new RegExp(`[${latinCls}]`).test(next);
        if (cjkNow && latinNext) {
            out += ' ';
            n++;
        }
        else if (latinNow && cjkNext) {
            if (includeDigits && isUnitBoundary(s, i + 1))
                continue;
            out += ' ';
            n++;
        }
    }
    return { out, n };
}
function collapsePunct(s, mask) {
    let out = '';
    let n = 0;
    let i = 0;
    while (i < s.length) {
        const ch = s[i];
        if (!mask[i] && '！!？?。.，,；;：:、'.includes(ch) && ch !== '、') {
            let j = i + 1;
            while (j < s.length && s[j] === ch && !mask[j])
                j++;
            if (j - i > 1) {
                if ('！!？?，,；;：:。'.includes(ch)) {
                    out += ch;
                    n += j - i - 1;
                    i = j;
                    continue;
                }
            }
        }
        out += ch;
        i++;
    }
    return { out, n };
}
function fixProperNouns(s, mask) {
    let out = '';
    let n = 0;
    const re = /[A-Za-z][A-Za-z0-9.]*/g;
    let last = 0;
    let m;
    while ((m = re.exec(s)) !== null) {
        const key = m[0].toLowerCase();
        const want = PROPER_NOUNS[key];
        out += s.slice(last, m.index);
        if (want && want !== m[0] && !mask[m.index]) {
            const before = m.index > 0 ? s[m.index - 1] : '';
            const after = s[m.index + m[0].length] || '';
            const glued = /[A-Za-z0-9_./-]/.test(before) || /[A-Za-z0-9_]/.test(after);
            if (!glued) {
                out += want;
                n++;
            }
            else
                out += m[0];
        }
        else
            out += m[0];
        last = m.index + m[0].length;
    }
    out += s.slice(last);
    return { out, n };
}
function fullWidthPunct(s, mask) {
    const map = { ',': '，', '.': '。', ';': '；', ':': '：', '!': '！', '?': '？', '(': '（', ')': '）' };
    let out = '';
    let n = 0;
    for (let i = 0; i < s.length; i++) {
        const ch = s[i];
        const to = map[ch];
        if (!to || mask[i]) {
            out += ch;
            continue;
        }
        const prev = i > 0 ? s[i - 1] : '';
        const next = s[i + 1] || '';
        const cjkNear = new RegExp(`[${CJK}]`).test(prev) || new RegExp(`[${CJK}]`).test(next);
        if (ch === '.' && (/[0-9]/.test(prev) || /[0-9]/.test(next))) {
            out += ch;
            continue;
        }
        if (cjkNear) {
            out += to;
            n++;
        }
        else
            out += ch;
    }
    return { out, n };
}
export function fixTypography(text, mode = 'safe') {
    const s = String(text ?? '');
    if (!s || mode === 'off')
        return { text: s, changes: 0, kinds: [] };
    const mask = maskCodeRegions(s);
    const kinds = [];
    let changes = 0;
    let cur = s;
    const step = (fn, kind) => {
        const m = maskCodeRegions(cur);
        const r = fn(cur, m);
        if (r.n > 0) {
            cur = r.out;
            changes += r.n;
            kinds.push(kind);
        }
    };
    step((t, m) => spaceBetween(t, m, mode === 'full'), 'cjk-latin-space');
    step(collapsePunct, 'repeated-punct');
    step(fixProperNouns, 'proper-noun-case');
    if (mode === 'full')
        step(fullWidthPunct, 'fullwidth-punct');
    void mask;
    return { text: cur, changes, kinds };
}
