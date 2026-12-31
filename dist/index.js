import { createDefaultPipeline } from './default-pipeline.js';
import { createEngine } from './engine.js';
export const RENHUA_CONTRACT_VERSION = 1;
export { createPlaceholderPipeline, DELETE_UNIT } from './pipeline.js';
export { createEngine, MAX_RETRIES_CAP, DEFAULT_MAX_RETRIES, DEFAULT_TOTAL_DEADLINE_MS, DEFAULT_CALL_TIMEOUT_MS, clampInt, lessScore, scoreReports } from './engine.js';
export { createDefaultPipeline, JUDGE_SYSTEM_PROMPT, DELETE_MARKER, splitSentences } from './default-pipeline.js';
export { DEFAULT_RULES, DEFAULT_RULES_EN, compileRules, detectLang, buildRulesPromptForChannel, findForbiddenWordIssues } from './rules.js';
export { extractPayload } from './extract.js';
export { classifyPath, scanComments, scanCommentsForPath, stripCommentDelimiters, buildCodeCommentPayload, lineCommentBody, blockCommentBody } from './extract-code.js';
export { findProseSpans, stripOuterFence } from './extract-text.js';
export { extractJudgeJson, normalizeJudgeResults, mergeUnitIssues } from './judge-json.js';
export { applyEvidenceGate, checkFidelity, hasEvidence, normalizeForMatch, fidelityLimit, anchorFor } from './gates.js';
export { scanPatternFamilies, scanSlopSignals, renderSignals, cleanMachineResidue, residueMatches, buildDialogueContext, BUZZWORDS, BUZZ_SURENESS, BUZZ_WHITELIST, ZH_UNITS, ABBRS, CHANGELOG_PHRASES, LASTING_CONSTRAINT_MARKERS, detectChangeNarration, maskCodeRegions, scanSlopCandidates, renderCandidates, dialogueEvidenceForA } from './signals.js';
export { fixTypography, PROPER_NOUNS } from './typography.js';
export { mergeInjections, renderInjections } from './injections.js';
export { splitAssertions, supportRatio, detectCommentedCode, auditWaivers, confidenceFromLogprobs, detectSynonymCycling, detectPassiveClues } from './analysis.js';
export { COMPARE_SYSTEM_PROMPT } from './default-pipeline.js';
export { scanAnthropomorphic, scanPronounChain, scanEuropeanized, scanDanglingClause, scanIdiom, renderIdiomHits } from './idiom.js';
export { scanDiscourse, renderDiscourseHits, detectGenre, aiFlavorScore, scanProsody, scanTopicChain } from './discourse.js';
export { PARAMS, PARAM_GROUPS, defaultParams, clampParam } from './params.js';
export { selfCheck, sweepParam, renderSelfCheck, PROBES } from './selfcheck.js';
export { factUnits, auditFactUnits, relationLoss } from './gates.js';
export { hierarchicalRewrite } from './hierarchical.js';
export { retrieveExemplars, renderExemplars, loadExemplars } from './exemplars.js';
export { checkEntailment } from './entailment.js';
export { scanParallelMerge, renderParallelMerge } from './parallel-merge.js';
export { renderStyle, normalizeStyle, renderGates } from './style.js';
export function createRenhua(options) {
    if (!options || typeof options.complete !== 'function') {
        throw new Error('renhua createRenhua: options.complete (HostCompleteFn) is required');
    }
    const pipeline = options.pipeline || createDefaultPipeline();
    return createEngine({ ...options, pipeline });
}
export default { createRenhua, RENHUA_CONTRACT_VERSION };
