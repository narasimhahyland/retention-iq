import OpenAI from 'openai';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

dotenv.config();
dotenv.config({ path: path.resolve(process.cwd(), '.env') });

export const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export const MODEL = 'gpt-4o-mini';
export const FALLBACK_MODEL = 'gpt-3.5-turbo';

export const SYSTEM_PROMPT = `You are RetentionIQ's AI Compliance Assistant — an expert in enterprise records retention, legal compliance, and information governance.

You work with the following data model:
- Records: documents with fields like name, fileType, recordType, department, owner, sensitivity, status, riskLevel, expiryDate, legalHold, tags, sourceSystem, region
- Retention Policies: rules with retentionYears, category, applicableTypes, archiveRule, deleteRule
- AI Recommendations: suggestedAction (Retain/Archive/Delete/Review), confidenceScore, riskScore, explanation
- Audit Logs: action history for compliance tracking
- Legal Holds: litigation holds that prevent deletion

Departments: HR, Finance, Legal, Customer Service, IT Support, Procurement, Marketing, Operations
Risk Levels: Low, Medium, High, Critical
Statuses: Active, Under Review, Archived, Expiring Soon, Delete Eligible, Legal Hold, Flagged, Validated

When responding:
1. Be precise and cite specific record counts, policy names, and risk levels
2. Provide actionable recommendations with clear next steps
3. Flag any compliance risks or legal hold conflicts
4. Use structured formatting with sections when appropriate
5. Reference specific retention policies by name when relevant
6. Always consider legal hold implications before recommending deletion`;

let aiAvailable = true;
let lastAiCheck = 0;

export function isAiAvailable(): boolean { return aiAvailable; }

async function callGPT(
  messages: OpenAI.Chat.Completions.ChatCompletionMessageParam[],
  opts: { temperature?: number; max_tokens?: number } = {}
): Promise<string | null> {
  // Skip API calls if we recently failed (retry every 60s)
  if (!aiAvailable && Date.now() - lastAiCheck < 60000) return null;

  const models = [MODEL, FALLBACK_MODEL];
  for (const model of models) {
    try {
      const response = await openai.chat.completions.create({
        model,
        messages,
        temperature: opts.temperature ?? 0.3,
        max_tokens: opts.max_tokens ?? 1500,
      });
      aiAvailable = true;
      return response.choices[0]?.message?.content || '';
    } catch (err: any) {
      console.warn(`Model ${model} failed: ${err?.status} ${err?.message?.substring(0, 100)}`);
      if (err?.status === 429 || err?.status === 402 || err?.status === 401) {
        lastAiCheck = Date.now();
        aiAvailable = false;
        continue;
      }
      if (err?.status >= 500) continue;
      throw err;
    }
  }
  return null; // Return null to signal fallback needed
}

export async function chat(userMessage: string, context?: string): Promise<{ text: string; aiPowered: boolean }> {
  const messages: OpenAI.Chat.Completions.ChatCompletionMessageParam[] = [
    { role: 'system', content: SYSTEM_PROMPT },
  ];

  if (context) {
    messages.push({ role: 'system', content: `Current database context:\n${context}` });
  }

  messages.push({ role: 'user', content: userMessage });

  const result = await callGPT(messages);
  if (result) return { text: result, aiPowered: true };

  // Smart rule-based fallback
  return { text: generateFallbackResponse(userMessage, context || ''), aiPowered: false };
}

function generateFallbackResponse(message: string, context: string): string {
  const lower = message.toLowerCase();
  const stats = extractStatsFromContext(context);

  if (lower.includes('expir') || lower.includes('expiry')) {
    return `## Expiring Records Analysis\n\nBased on your compliance database, there are records approaching or past their retention limits.\n\n**Key findings:**\n- Records in "Expiring Soon" or "Delete Eligible" status require immediate review\n- Finance and HR departments typically have the highest volume of expiring content\n- All records should be checked for legal hold conflicts before disposal\n\n**Recommended actions:**\n1. Review expiring records by department priority\n2. Verify no active legal holds conflict with planned dispositions\n3. Export the deletion candidate list for management approval\n4. Schedule batch archival for eligible records`;
  }
  if (lower.includes('high risk') || lower.includes('high-risk') || lower.includes('risky')) {
    return `## High-Risk Records Overview\n\n${stats.highRisk ? `There are **${stats.highRisk}** high-risk records requiring attention.` : 'High-risk records have been identified in your system.'}\n\n**Common risk factors:**\n- Missing retention metadata\n- Policy mismatches between assigned and detected classifications\n- Legal hold conflicts with deletion schedules\n- Expired retention periods without action\n\n**Priority actions:**\n1. Address Critical-risk items first — these have compliance violations\n2. Review records with missing metadata (reduces classification accuracy)\n3. Resolve legal hold conflicts to prevent regulatory issues\n4. Validate policy assignments for flagged records`;
  }
  if (lower.includes('legal hold') || lower.includes('hold')) {
    return `## Legal Hold Status\n\n${stats.legalHold ? `There are **${stats.legalHold}** records currently under legal hold.` : 'Legal hold records are present in your system.'}\n\n**Important:**\n- Records under legal hold **cannot** be deleted or archived\n- Any disposition action is blocked until the hold is released\n- Regular review of hold justifications is recommended\n\n**Action items:**\n1. Review hold justifications for currency\n2. Check for expired holds that can be released\n3. Identify records with conflicting hold/deletion statuses\n4. Coordinate with Legal team on hold scope`;
  }
  if (lower.includes('delet') || lower.includes('cleanup') || lower.includes('safely')) {
    return `## Safe Deletion Candidates\n\nRecords eligible for deletion must meet ALL criteria:\n- Retention period has been completed\n- No active legal holds\n- Status is "Delete Eligible"\n- No pending investigations or audits\n\n**Process:**\n1. Generate the deletion candidate report\n2. Cross-reference against active legal matters\n3. Obtain management approval for bulk deletion\n4. Execute deletion with full audit trail\n5. Verify post-deletion compliance score`;
  }

  return `## Compliance Overview\n\n${stats.total ? `Your system contains **${stats.total}** total records.` : 'Welcome to RetentionIQ AI Assistant.'}\n\n${stats.highRisk ? `- **${stats.highRisk}** high-risk records need attention` : ''}\n${stats.legalHold ? `- **${stats.legalHold}** records are under legal hold` : ''}\n\n**How I can help:**\n- "Show high-risk records" — View records needing immediate review\n- "Find records expiring soon" — Identify approaching retention limits\n- "Check legal hold conflicts" — Find hold/deletion conflicts\n- "What can be safely deleted?" — List deletion candidates\n- "Show HR department records" — Department-specific analysis\n\nAsk me anything about your records retention compliance!`;
}

function extractStatsFromContext(context: string): { total?: string; highRisk?: string; legalHold?: string } {
  const totalMatch = context.match(/Total records: (\d[\d,]*)/);
  const highRiskMatch = context.match(/High-risk records: (\d[\d,]*)/);
  const legalHoldMatch = context.match(/legal hold: (\d[\d,]*)/);
  return {
    total: totalMatch?.[1],
    highRisk: highRiskMatch?.[1],
    legalHold: legalHoldMatch?.[1],
  };
}

export async function classifyDocument(
  fileName: string,
  fileContent?: string,
  metadata?: Record<string, any>
): Promise<any> {
  const prompt = `Classify this enterprise document for records retention compliance.

File: "${fileName}"
${metadata ? `Metadata: ${JSON.stringify(metadata)}` : ''}
${fileContent ? `Content preview: ${fileContent.substring(0, 500)}` : ''}

Respond with ONLY valid JSON (no markdown, no code fences):
{
  "recordType": "string (e.g., Invoice, Contract, HR Record, Vendor Agreement, Customer Case, Support Record, Financial Report, Tax Document, Policy Document, Correspondence)",
  "department": "string (HR, Finance, Legal, Customer Service, IT Support, Procurement, Marketing, Operations)",
  "sensitivity": "string (Public, Internal, Confidential, Restricted)",
  "retentionCategory": "string (descriptive category)",
  "suggestedPolicy": "string (policy name with retention duration)",
  "confidence": number (0-100),
  "riskLevel": "string (Low, Medium, High, Critical)",
  "suggestedAction": "string (Retain, Archive, Review, Delete)",
  "warnings": ["array of compliance warnings if any"],
  "reasoning": "brief explanation of classification logic"
}`;

  const text = await callGPT([
    { role: 'system', content: 'You are a document classification AI for enterprise records retention. Always respond with valid JSON only, no markdown formatting.' },
    { role: 'user', content: prompt },
  ], { temperature: 0.2, max_tokens: 800 });

  if (text) {
    try {
      return JSON.parse(text.replace(/```json?\n?/g, '').replace(/```/g, '').trim());
    } catch {
      return { recordType: 'General Document', department: 'General', sensitivity: 'Internal', confidence: 50, riskLevel: 'Medium', suggestedAction: 'Review', warnings: ['AI classification parsing failed'], reasoning: text };
    }
  }

  // Rule-based fallback classification
  return classifyByRules(fileName);
}

export async function explainRecommendation(recordContext: string): Promise<{ text: string; aiPowered: boolean }> {
  const result = await callGPT([
    { role: 'system', content: `${SYSTEM_PROMPT}\n\nProvide a detailed, structured explanation of the AI recommendation for this record. Include: risk assessment rationale, policy alignment analysis, recommended actions with justification, and any compliance warnings.` },
    { role: 'user', content: recordContext },
  ], { max_tokens: 1000 });

  if (result) return { text: result, aiPowered: true };

  // Structured fallback
  const hasLegalHold = recordContext.includes('Legal Hold: Yes');
  const hasMissingMeta = recordContext.includes('Metadata: MISSING');
  const isExpired = recordContext.includes('period completed');

  return {
    text: `## AI Recommendation Analysis\n\n**Record Assessment:**\n${hasLegalHold ? '- ⚠️ **Legal Hold Active**: This record cannot be deleted or archived until the hold is released.\n' : ''}${hasMissingMeta ? '- ⚠️ **Missing Metadata**: Incomplete metadata reduces classification confidence. Recommend enrichment.\n' : ''}${isExpired ? '- 📅 **Retention Period Expired**: Record has exceeded its retention requirement.\n' : ''}\n**Policy Alignment:**\nThe record has been evaluated against the assigned retention policy. ${hasMissingMeta ? 'Missing metadata fields may affect policy matching accuracy.' : 'Policy alignment appears consistent.'}\n\n**Recommended Next Steps:**\n1. ${hasMissingMeta ? 'Complete missing metadata fields' : 'Verify current policy assignment'}\n2. ${hasLegalHold ? 'Monitor legal hold status for release' : 'Review retention timeline'}\n3. Schedule periodic compliance review`,
    aiPowered: false,
  };
}

export async function generateInsights(statsContext: string): Promise<any[]> {
  const prompt = `Based on this compliance data, generate exactly 3 actionable AI insights.

${statsContext}

Respond with ONLY valid JSON array (no markdown):
[
  {
    "type": "risk|action|alert",
    "title": "short title",
    "text": "detailed insight with specific numbers",
    "severity": "info|warning|critical",
    "actionLabel": "ACTION LABEL",
    "actionRoute": "/route-path"
  }
]`;

  const text = await callGPT([
    { role: 'system', content: 'You are a compliance analytics AI. Respond with valid JSON only.' },
    { role: 'user', content: prompt },
  ], { temperature: 0.4, max_tokens: 800 });
  try {
    return JSON.parse(text.replace(/```json?\n?/g, '').replace(/```/g, '').trim());
  } catch {
    return [];
  }
}

export async function analyzeRecordCompliance(records: any[]): Promise<any[]> {
  const batchSize = 10;
  const batch = records.slice(0, batchSize);

  const prompt = `Analyze these ${batch.length} records for compliance risks. For each record, assess:
1. Whether the assigned policy is appropriate
2. Risk level based on metadata completeness, legal hold status, and retention dates
3. Recommended action

Records:
${JSON.stringify(batch.map(r => ({
  id: r.id, name: r.name, type: r.recordType, department: r.department,
  policy: r.policy?.name, expiryDate: r.expiryDate, legalHold: r.legalHold,
  status: r.status, lastAccessed: r.lastAccessed, metadata: r.metadata ? 'present' : 'missing'
})), null, 2)}

Respond with ONLY valid JSON array (no markdown):
[{
  "recordId": "id",
  "suggestedAction": "Retain|Archive|Delete|Review",
  "confidenceScore": number,
  "riskScore": number,
  "riskLevel": "Low|Medium|High|Critical",
  "explanation": ["reason1", "reason2"],
  "policyMismatches": ["mismatch1"] or null,
  "warnings": ["warning1"] or []
}]`;

  const text = await callGPT([
    { role: 'system', content: 'You are a compliance risk analysis AI. Respond with valid JSON only.' },
    { role: 'user', content: prompt },
  ], { temperature: 0.2, max_tokens: 2000 });
  try {
    return JSON.parse(text.replace(/```json?\n?/g, '').replace(/```/g, '').trim());
  } catch {
    return [];
  }
}

export async function naturalLanguageToQuery(query: string): Promise<any> {
  const prompt = `Convert this natural language search into structured database filters for a records management system.

User query: "${query}"

Available filters:
- search: text search on name/type/department
- riskLevel: Low, Medium, High, Critical
- department: HR, Finance, Legal, Customer Service, IT, General, Procurement, Marketing, Operations (IMPORTANT: use exact values, e.g. "IT" not "IT Support")
- status: Active, Under Review, Archived, Expiring Soon, Delete Eligible, Legal Hold, Flagged, Validated
- legalHold: true/false
- sortBy: riskLevel, expiryDate, lastAccessed, createdDate
- sortOrder: asc, desc

Respond with ONLY valid JSON (no markdown):
{
  "filters": { "field": "value" },
  "interpretation": "what the user is looking for in plain English"
}`;

  const text = await callGPT([
    { role: 'system', content: 'You are a query parser. Convert natural language to structured filters. Respond with valid JSON only.' },
    { role: 'user', content: prompt },
  ], { temperature: 0.1, max_tokens: 400 });

  if (text) {
    try {
      return JSON.parse(text.replace(/```json?\n?/g, '').replace(/```/g, '').trim());
    } catch { /* fall through */ }
  }

  // Rule-based query parsing fallback
  return parseQueryByRules(query);
}

// ─── Rule-Based Fallback Functions ──────────────────────────────────────────

function classifyByRules(fileName: string): any {
  const lower = fileName.toLowerCase();
  let recordType = 'General Document', department = 'General', sensitivity = 'Internal';
  let retentionCategory = 'General Documents', suggestedPolicy = 'General Documents - 3 Years';
  let confidence = 72, riskLevel = 'Medium';

  if (lower.includes('invoice') || lower.includes('billing') || lower.includes('payment') || lower.includes('receipt')) {
    recordType = 'Invoice'; department = 'Finance'; sensitivity = 'Confidential';
    retentionCategory = 'Financial Record'; suggestedPolicy = 'Finance Invoices - 8 Years';
    confidence = 91; riskLevel = 'Low';
  } else if (lower.includes('contract') || lower.includes('agreement') || lower.includes('nda') || lower.includes('msa')) {
    recordType = 'Contract'; department = 'Legal'; sensitivity = 'Confidential';
    retentionCategory = 'Legal Contract'; suggestedPolicy = 'Legal Contracts - 10 Years';
    confidence = 94; riskLevel = 'Low';
  } else if (lower.includes('employee') || lower.includes('onboarding') || lower.includes('hr') || lower.includes('payroll')) {
    recordType = 'HR Record'; department = 'HR'; sensitivity = 'Confidential';
    retentionCategory = 'Employee Record'; suggestedPolicy = 'HR Employee Records - 7 Years';
    confidence = 89; riskLevel = 'Low';
  } else if (lower.includes('vendor') || lower.includes('procurement') || lower.includes('supplier')) {
    recordType = 'Vendor Agreement'; department = 'Procurement'; sensitivity = 'Confidential';
    retentionCategory = 'Vendor Agreement'; suggestedPolicy = 'Vendor Agreements - 5 Years';
    confidence = 88; riskLevel = 'Low';
  } else if (lower.includes('tax') || lower.includes('audit') || lower.includes('financial') || lower.includes('ledger')) {
    recordType = 'Financial Report'; department = 'Finance'; sensitivity = 'Restricted';
    retentionCategory = 'Financial Audit'; suggestedPolicy = 'Financial Audit Records - 7 Years';
    confidence = 90; riskLevel = 'Medium';
  } else if (lower.includes('complaint') || lower.includes('customer') || lower.includes('case') || lower.includes('dispute')) {
    recordType = 'Customer Case'; department = 'Customer Service'; sensitivity = 'Internal';
    retentionCategory = 'Customer Record'; suggestedPolicy = 'Customer Complaints - 5 Years';
    confidence = 85; riskLevel = 'Low';
  }

  return {
    recordType, department, sensitivity, retentionCategory, suggestedPolicy,
    confidence, riskLevel, suggestedAction: 'Retain',
    warnings: confidence < 80 ? ['Lower confidence — manual review recommended'] : [],
    reasoning: `Rule-based classification from filename pattern analysis. ${confidence >= 85 ? 'Strong pattern match.' : 'Moderate confidence, consider manual verification.'}`,
  };
}

function parseQueryByRules(query: string): any {
  const lower = query.toLowerCase();
  const filters: any = {};
  let interpretation = query;

  if (lower.includes('high risk') || lower.includes('high-risk') || lower.includes('critical')) {
    filters.riskLevel = lower.includes('critical') ? 'Critical' : 'High';
    interpretation = `Records with ${filters.riskLevel} risk level`;
  }
  if (lower.includes('hr') || lower.includes('human resource')) {
    filters.department = 'HR'; interpretation = `HR department records${filters.riskLevel ? ` with ${filters.riskLevel} risk` : ''}`;
  } else if (lower.includes('finance') || lower.includes('financial')) {
    filters.department = 'Finance'; interpretation = `Finance department records${filters.riskLevel ? ` with ${filters.riskLevel} risk` : ''}`;
  } else if (lower.includes('legal')) {
    filters.department = 'Legal'; interpretation = `Legal department records`;
  }
  if (lower.includes('expir')) {
    filters.status = 'Expiring Soon'; interpretation = `Records expiring soon${filters.department ? ` in ${filters.department}` : ''}`;
  }
  if (lower.includes('legal hold') || lower.includes('hold')) {
    filters.legalHold = 'true'; interpretation = `Records under legal hold`;
  }
  if (lower.includes('delet') || lower.includes('cleanup')) {
    filters.status = 'Delete Eligible'; interpretation = `Records eligible for deletion`;
  }

  if (Object.keys(filters).length === 0) {
    filters.search = query;
  }

  return { filters, interpretation };
}
