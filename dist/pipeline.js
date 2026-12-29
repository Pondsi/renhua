export const DELETE_UNIT = '\u0000renhua:delete-unit\u0000';
export function createPlaceholderPipeline() {
    return {
        id: 'scaffold-placeholder',
        ready: false,
        extract(req) {
            if (req.kind === 'reply') {
                return { units: [], rebuild: () => ({ text: req.text }) };
            }
            const copy = { ...(req.args || {}) };
            return { units: [], rebuild: () => ({ args: copy }) };
        },
        async check() {
            return {};
        },
        async regenerate(unit) {
            return unit.text;
        },
    };
}
