import { cancellationRisk, complicationRisk, recoveryPlanFor, riskLevel } from '../../domain/riskEngine.js';
import { env } from '../../config/env.js';

/**
 * Service boundary for risk analysis.
 *
 * - AI service (Python FastAPI, ai-service/): logistic-regression models trained on SYNTHETIC data.
 *   Used when AI_SERVICE_URL is set and the service answers with model.type = 'ml'.
 * - Rule-based fallback (domain/riskEngine.js): transparent weighted scoring, used whenever the AI
 *   service is not configured, not running, or returns an error. Every result carries `source`
 *   ('ai-service' or 'rule-based') so the UI can label it honestly.
 */
export const ruleBased = { cancellation: cancellationRisk, complication: complicationRisk, plan: recoveryPlanFor };
const withSource = (r, source = 'rule-based') => (r ? { ...r, source } : r);

async function callAi(path, payload, { method = 'POST', timeout = 2500 } = {}) {
  if (!env.aiServiceUrl) return null;
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), timeout);
    const res = await fetch(`${env.aiServiceUrl.replace(/\/$/, '')}${path}`, { method, headers: { 'Content-Type': 'application/json' }, body: method === 'POST' ? JSON.stringify(payload) : undefined, signal: ctrl.signal });
    clearTimeout(t);
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}
const isMl = (r) => r?.model?.type === 'ml' && Number.isFinite(r.probability);

/** Cancellation risk for one case. The hospital's own thresholds (rules.risk) decide the level. */
export async function estimateCancellation(caseDto, patient, today, rules) {
  const ai = await callAi('/v1/risk/cancellation', { case: caseDto, patient, today });
  if (isMl(ai)) return { ...ai, level: riskLevel(ai.probability, rules), source: 'ai-service' };
  return withSource(cancellationRisk(caseDto, patient, today, rules));
}

/** Cancellation risk for many cases in one AI call (used by list endpoints). Falls back per case. */
export async function estimateCancellationBatch(entries, today, rules) {
  const fallback = () => entries.map(({ caseDto, patient }) => withSource(cancellationRisk(caseDto, patient, today, rules)));
  if (!entries.length) return [];
  const ai = await callAi('/v1/risk/cancellation/batch', { cases: entries.map(({ caseDto, patient }) => ({ case: caseDto, patient })), today }, { timeout: 4000 });
  if (!Array.isArray(ai?.results) || ai.results.length !== entries.length || !ai.results.every(isMl)) return fallback();
  return ai.results.map((r) => ({ ...r, level: riskLevel(r.probability, rules), source: 'ai-service' }));
}

/** Complication risk at discharge; the tier selects the recovery monitoring plan. */
export async function estimateComplication(caseDto, patient, template) {
  const ai = await callAi('/v1/risk/complication', { case: caseDto, patient });
  if (isMl(ai) && ['low', 'medium', 'high'].includes(ai.tier)) return { ...ai, source: 'ai-service' };
  return withSource(complicationRisk(caseDto, patient, template));
}

/** Live status of the AI connection (shown to administrators). */
export async function aiStatus() {
  if (!env.aiServiceUrl) return { configured: false, connected: false, using: 'rule-based', message: 'AI_SERVICE_URL is not set; the rule-based estimate is used.' };
  const h = await callAi('/health', null, { method: 'GET' });
  const connected = Boolean(h?.models?.cancellation && h?.models?.complication);
  return {
    configured: true, connected, url: env.aiServiceUrl, using: connected ? 'ai-service' : 'rule-based',
    version: h?.version || null, trainedAt: h?.trained_at || null, trainingData: h?.training_data || null, metrics: h?.metrics || null,
    message: connected ? 'Connected. Predictions come from models trained on synthetic data (not clinically validated).' : 'The AI service is not reachable or its models are not trained; the rule-based estimate is used.',
  };
}
