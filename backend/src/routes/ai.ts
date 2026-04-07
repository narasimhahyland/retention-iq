import { Router, Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import {
  chat,
  classifyDocument,
  explainRecommendation,
  generateInsights,
  analyzeRecordCompliance,
  naturalLanguageToQuery,
  isAiAvailable,
} from '../services/openai.js';

const prisma = new PrismaClient();
export const aiRouter = Router();

// ─── AI Status ────────────────────────────────────────────────────────────────
aiRouter.get('/status', (_req: Request, res: Response) => {
  res.json({ aiAvailable: isAiAvailable(), engine: isAiAvailable() ? 'GPT-4o-mini' : 'Rule-Based Engine' });
});

// ─── AI Copilot Chat ──────────────────────────────────────────────────────────
aiRouter.post('/chat', async (req: Request, res: Response) => {
  try {
    const { message } = req.body;
    if (!message) {
      res.status(400).json({ error: 'Message is required' });
      return;
    }

    // Gather real database context for the AI
    const [totalRecords, highRisk, legalHoldCount, expiringSoon, deptBreakdown, recentRecords] = await Promise.all([
      prisma.record.count(),
      prisma.record.count({ where: { riskLevel: { in: ['High', 'Critical'] } } }),
      prisma.record.count({ where: { legalHold: true } }),
      prisma.record.count({ where: { status: 'Expiring Soon' } }),
      prisma.record.groupBy({ by: ['department'], _count: { id: true }, orderBy: { _count: { id: 'desc' } } }),
      prisma.record.findMany({ take: 10, orderBy: { updatedAt: 'desc' }, include: { policy: { select: { name: true } } } }),
    ]);

    // Smart record lookup based on user intent
    const lowerMsg = message.toLowerCase();
    let targetRecords: any[] = [];
    const where: any = {};

    // Risk level detection
    if (lowerMsg.includes('critical')) where.riskLevel = 'Critical';
    else if (lowerMsg.includes('high risk') || lowerMsg.includes('high-risk') || lowerMsg.includes('risky') || lowerMsg.includes('high')) where.riskLevel = { in: ['High', 'Critical'] };
    else if (lowerMsg.includes('medium risk') || lowerMsg.includes('medium')) where.riskLevel = 'Medium';
    else if (lowerMsg.includes('low risk')) where.riskLevel = 'Low';

    // Status detection
    if (lowerMsg.includes('expir')) where.status = { in: ['Expiring Soon', 'Delete Eligible'] };
    else if (lowerMsg.includes('delet') || lowerMsg.includes('cleanup') || lowerMsg.includes('safely')) { where.status = 'Delete Eligible'; where.legalHold = false; }
    else if (lowerMsg.includes('archived')) where.status = 'Archived';
    else if (lowerMsg.includes('active')) where.status = 'Active';
    else if (lowerMsg.includes('flagged')) where.status = 'Flagged';
    else if (lowerMsg.includes('review')) where.status = 'Under Review';

    // Legal hold detection
    if (lowerMsg.includes('legal hold') || (lowerMsg.includes('hold') && !lowerMsg.includes('should'))) where.legalHold = true;

    // Department detection — use word boundary matching to avoid false positives (e.g. "critical" matching "it")
    const deptPatterns: Array<{ pattern: RegExp; dept: string }> = [
      { pattern: /\bhr\b|human resource/i, dept: 'HR' },
      { pattern: /\bfinance\b|\bfinancial\b/i, dept: 'Finance' },
      { pattern: /\blegal\b(?!\s*hold)/i, dept: 'Legal' },
      { pattern: /\bcustomer\b/i, dept: 'Customer Service' },
      { pattern: /\bit\s+(?:support|department|dept|team|records)\b|\btechnology\b|\binfrastructure\b/i, dept: 'IT' },
      { pattern: /\bprocurement\b|\bvendor\b/i, dept: 'Procurement' },
      { pattern: /\bmarketing\b/i, dept: 'Marketing' },
      { pattern: /\boperations?\b/i, dept: 'Operations' },
      { pattern: /\bgeneral\b/i, dept: 'General' },
    ];
    for (const { pattern, dept } of deptPatterns) {
      if (pattern.test(lowerMsg)) { where.department = dept; break; }
    }

    // Only query if we have meaningful filters; otherwise let GPT respond with general context
    if (Object.keys(where).length > 0) {
      targetRecords = await prisma.record.findMany({
        where,
        take: 20,
        orderBy: { updatedAt: 'desc' },
        include: { policy: { select: { name: true } } },
      });
    } else if (lowerMsg.includes('record') || lowerMsg.includes('show') || lowerMsg.includes('list') || lowerMsg.includes('find') || lowerMsg.includes('get') || lowerMsg.includes('search')) {
      // Generic "show me records" request — return recent ones
      targetRecords = await prisma.record.findMany({
        take: 15,
        orderBy: { updatedAt: 'desc' },
        include: { policy: { select: { name: true } } },
      });
    }

    const context = `
Database Summary:
- Total records: ${totalRecords}
- High-risk records: ${highRisk}
- Records under legal hold: ${legalHoldCount}
- Records expiring soon: ${expiringSoon}
- Department breakdown: ${deptBreakdown.map(d => `${d.department}: ${d._count.id}`).join(', ')}

${targetRecords.length > 0 ? `\nRelevant records found (${targetRecords.length}):\n${JSON.stringify(targetRecords.map(r => ({
  name: r.name, type: r.recordType, department: r.department,
  risk: r.riskLevel, status: r.status, policy: r.policy?.name,
  legalHold: r.legalHold, expiryDate: r.expiryDate,
})), null, 2)}` : ''}

Recent activity:\n${recentRecords.slice(0, 5).map(r => `- ${r.name} (${r.department}, ${r.riskLevel} risk, ${r.status})`).join('\n')}`;

    const aiResponse = await chat(message, context);

    const departmentBreakdown = targetRecords.reduce((acc: Record<string, number>, r) => {
      acc[r.department] = (acc[r.department] || 0) + 1;
      return acc;
    }, {});

    res.json({
      message: aiResponse.text,
      aiPowered: aiResponse.aiPowered,
      records: targetRecords.map((r) => ({
        id: r.id, name: r.name, department: r.department,
        riskLevel: r.riskLevel, status: r.status,
        expiryDate: r.expiryDate, policy: r.policy?.name,
      })),
      departmentBreakdown,
      suggestedActions: [],
      totalResults: targetRecords.length,
    });
  } catch (error: any) {
    console.error('AI Chat error:', error?.message || error);
    res.status(500).json({ error: 'AI chat failed', details: error?.message });
  }
});

// ─── AI Explain Recommendation ────────────────────────────────────────────────
aiRouter.get('/explain/:recordId', async (req: Request, res: Response) => {
  try {
    const record = await prisma.record.findUnique({
      where: { id: req.params.recordId },
      include: { policy: true, recommendations: { take: 1, orderBy: { createdAt: 'desc' } }, auditLogs: { take: 5, orderBy: { createdAt: 'desc' } } },
    });

    if (!record) {
      res.status(404).json({ error: 'Record not found' });
      return;
    }

    const rec = record.recommendations[0];
    const recordContext = `
Record: ${record.name}
Type: ${record.recordType} | Department: ${record.department} | Owner: ${record.owner}
Sensitivity: ${record.sensitivity} | Region: ${record.region}
Status: ${record.status} | Risk Level: ${record.riskLevel}
File Type: ${record.fileType} | Size: ${record.fileSize}
Created: ${record.createdDate.toISOString()} | Last Accessed: ${record.lastAccessed.toISOString()}
Expiry Date: ${record.expiryDate?.toISOString() || 'Not set'}
Legal Hold: ${record.legalHold ? `Yes - ${record.legalHoldReason || 'No reason specified'}` : 'No'}
Assigned Policy: ${record.policy?.name || 'None'} (${record.policy?.retentionYears || '?'} years, ${record.policy?.category || 'uncategorized'})
Policy Archive Rule: ${record.policy?.archiveRule || 'N/A'}
Policy Delete Rule: ${record.policy?.deleteRule || 'N/A'}
Tags: ${record.tags.join(', ') || 'None'}
Metadata: ${record.metadata ? 'Present' : 'MISSING'}
Source System: ${record.sourceSystem}
${rec ? `\nCurrent AI Recommendation: ${rec.suggestedAction} (confidence: ${rec.confidenceScore}%, risk score: ${rec.riskScore})` : ''}
Recent Audit Activity: ${record.auditLogs.map(l => `${l.action} by ${l.performedBy}`).join('; ') || 'None'}`;

    const aiExplanation = await explainRecommendation(recordContext);

    res.json({
      record: { name: record.name, type: record.recordType, department: record.department },
      suggestedAction: rec?.suggestedAction || 'Review',
      confidence: rec?.confidenceScore || 75,
      riskScore: rec?.riskScore || 50,
      explanation: aiExplanation.text,
      aiPowered: aiExplanation.aiPowered,
      reasons: rec?.explanation || [],
      warnings: [],
      nextSteps: [],
    });
  } catch (error: any) {
    console.error('AI Explain error:', error?.message || error);
    res.status(500).json({ error: 'Explanation failed', details: error?.message });
  }
});

// ─── AI Insights (Dashboard) ─────────────────────────────────────────────────
aiRouter.get('/insights', async (_req: Request, res: Response) => {
  try {
    const [totalRecords, highRiskDepts, archivable, holdConflicts, expiringSoon, missingMeta, riskBreakdown] = await Promise.all([
      prisma.record.count(),
      prisma.record.groupBy({
        by: ['department'],
        where: { riskLevel: { in: ['High', 'Critical'] } },
        _count: { id: true },
        orderBy: { _count: { id: 'desc' } },
        take: 5,
      }),
      prisma.record.count({
        where: { status: 'Active', lastAccessed: { lt: new Date(Date.now() - 365 * 2 * 24 * 60 * 60 * 1000) } },
      }),
      prisma.record.count({
        where: { legalHold: true, status: { in: ['Delete Eligible', 'Archived'] } },
      }),
      prisma.record.count({ where: { status: 'Expiring Soon' } }),
      prisma.record.count({ where: { metadata: { equals: null } } }),
      prisma.record.groupBy({ by: ['riskLevel'], _count: { id: true } }),
    ]);

    const statsContext = `
Compliance Database Overview:
- Total records: ${totalRecords}
- High-risk departments: ${highRiskDepts.map(d => `${d.department} (${d._count.id} high-risk)`).join(', ')}
- Records eligible for archive (inactive >2 years): ${archivable}
- Legal hold conflicts (hold + deletion status): ${holdConflicts}
- Records expiring soon: ${expiringSoon}
- Records with missing metadata: ${missingMeta}
- Risk distribution: ${riskBreakdown.map(r => `${r.riskLevel}: ${r._count.id}`).join(', ')}

Generate 3 insights focusing on: (1) the highest risk area, (2) an optimization opportunity, (3) a compliance alert.`;

    const insights = await generateInsights(statsContext);

    const topDept = highRiskDepts[0]?.department || 'HR';
    const topDeptCount = highRiskDepts[0]?._count?.id || 0;

    const finalInsights = insights.length > 0 ? insights : [
      { type: 'risk', title: 'High-Risk Department Identified', text: `The ${topDept} department has the highest risk with ${topDeptCount} high-risk records identified. Immediate review and remediation of these records are recommended to mitigate potential compliance issues.`, severity: 'critical', actionLabel: `Review ${topDept} Records`, actionParams: { riskLevel: 'High', department: topDept }, actionRoute: '/retention-review' },
      { type: 'action', title: 'Opportunity to Archive Inactive Records', text: `There are ${archivable} records eligible for archiving due to inactivity for over 2 years. Archiving these records can optimize database management and reduce clutter.`, severity: 'info', actionLabel: 'Archive Inactive Records', actionParams: { status: 'Archive Eligible' }, actionRoute: '/retention-review' },
      { type: 'alert', title: 'Records with Missing Metadata', text: `There are ${missingMeta} records with missing metadata. This poses a compliance risk and should be addressed to ensure accurate classification and policy matching.`, severity: 'warning', actionLabel: 'Review Missing Metadata', actionParams: { status: 'Missing Metadata' }, actionRoute: '/retention-review' },
    ];

    for (const insight of finalInsights) {
      if ((insight as any).actionParams && (insight as any).actionRoute) continue;

      const text = (insight.text || '').toLowerCase();
      const label = (insight.actionLabel || '').toLowerCase();
      const type = (insight.type || '').toLowerCase();

      let detectedDept: string | undefined;
      for (const d of highRiskDepts) {
        if (text.includes(d.department.toLowerCase()) || label.includes(d.department.toLowerCase())) {
          detectedDept = d.department;
          break;
        }
      }

      if (type === 'risk' || label.includes('risk') || (label.includes('review') && detectedDept)) {
        (insight as any).actionParams = { riskLevel: 'High', department: detectedDept || topDept };
        (insight as any).actionRoute = '/retention-review';
      } else if (label.includes('archive') || text.includes('archive')) {
        (insight as any).actionParams = { status: 'Archive Eligible' };
        (insight as any).actionRoute = '/retention-review';
      } else if (label.includes('metadata') || text.includes('metadata')) {
        (insight as any).actionParams = { status: 'Missing Metadata' };
        (insight as any).actionRoute = '/retention-review';
      } else if (label.includes('expir') || text.includes('expir')) {
        (insight as any).actionParams = { status: 'Expiring Soon' };
        (insight as any).actionRoute = '/retention-review';
      } else if (label.includes('hold') || label.includes('conflict') || text.includes('hold conflict')) {
        (insight as any).actionParams = {};
        (insight as any).actionRoute = '/exceptions';
      } else if (detectedDept) {
        (insight as any).actionParams = { department: detectedDept };
        (insight as any).actionRoute = '/retention-review';
      }
    }

    res.json({ insights: finalInsights });
  } catch (error: any) {
    console.error('AI Insights error:', error?.message || error);
    res.status(500).json({ error: 'Failed to generate insights', details: error?.message });
  }
});

// ─── AI Document Classification ───────────────────────────────────────────────
aiRouter.post('/classify', async (req: Request, res: Response) => {
  try {
    const { fileName, fileContent, metadata } = req.body;
    if (!fileName) {
      res.status(400).json({ error: 'fileName is required' });
      return;
    }

    const classification = await classifyDocument(fileName, fileContent, metadata);

    res.json({ fileName, classification });
  } catch (error: any) {
    console.error('AI Classify error:', error?.message || error);
    res.status(500).json({ error: 'Classification failed', details: error?.message });
  }
});

// ─── AI Compliance Scan ───────────────────────────────────────────────────────
aiRouter.post('/scan', async (req: Request, res: Response) => {
  try {
    const { recordIds } = req.body;

    const records = recordIds
      ? await prisma.record.findMany({ where: { id: { in: recordIds } }, include: { policy: true } })
      : await prisma.record.findMany({ take: 20, orderBy: { updatedAt: 'desc' }, include: { policy: true } });

    const aiResults = await analyzeRecordCompliance(records);

    // Save AI recommendations to DB
    for (const result of aiResults) {
      const matchingRecord = records.find(r => r.id === result.recordId);
      if (!matchingRecord) continue;

      await prisma.aiRecommendation.create({
        data: {
          recordId: result.recordId,
          suggestedAction: result.suggestedAction || 'Review',
          confidenceScore: result.confidenceScore || 75,
          riskScore: result.riskScore || 50,
          riskLevel: result.riskLevel || 'Medium',
          explanation: result.explanation || [],
          policyMismatches: result.policyMismatches || null,
        },
      });

      // Update record risk level if AI suggests different
      if (result.riskLevel && result.riskLevel !== matchingRecord.riskLevel) {
        await prisma.record.update({
          where: { id: result.recordId },
          data: { riskLevel: result.riskLevel },
        });
      }

      // Create audit log
      await prisma.auditLog.create({
        data: {
          recordId: result.recordId,
          action: `AI Scan: ${result.suggestedAction} (${result.confidenceScore}% confidence)`,
          performedBy: 'RetentionIQ AI Engine',
          newState: JSON.stringify(result),
          notes: `Automated compliance scan - Risk: ${result.riskLevel}`,
        },
      });
    }

    // Refresh compliance stats
    const [total, highRisk, legalHoldCount, archiveCandidates, deleteCandidates, lowRisk, mediumRisk, criticalRisk, missingMeta, policyMismatch] = await Promise.all([
      prisma.record.count(),
      prisma.record.count({ where: { riskLevel: { in: ['High', 'Critical'] } } }),
      prisma.record.count({ where: { legalHold: true } }),
      prisma.record.count({ where: { status: 'Active', lastAccessed: { lt: new Date(Date.now() - 365 * 2 * 24 * 60 * 60 * 1000) } } }),
      prisma.record.count({ where: { status: 'Delete Eligible', legalHold: false } }),
      prisma.record.count({ where: { riskLevel: 'Low' } }),
      prisma.record.count({ where: { riskLevel: 'Medium' } }),
      prisma.record.count({ where: { riskLevel: 'Critical' } }),
      prisma.record.count({ where: { metadata: { equals: null } } }),
      prisma.record.count({ where: { recommendations: { some: { policyMismatches: { not: { equals: null } } } } } }),
    ]);

    await prisma.complianceStats.upsert({
      where: { id: (await prisma.complianceStats.findFirst())?.id || 'new' },
      update: {
        totalRecords: total, highRiskCount: highRisk, legalHoldCount,
        archiveCandidates, deleteCandidates, lowRiskCount: lowRisk,
        mediumRiskCount: mediumRisk, criticalRiskCount: criticalRisk,
        missingMetadataCount: missingMeta, policyMismatchCount: policyMismatch,
        complianceScore: Math.round(((total - highRisk - criticalRisk) / total) * 100),
      },
      create: {
        totalRecords: total, highRiskCount: highRisk, legalHoldCount,
        archiveCandidates, deleteCandidates, lowRiskCount: lowRisk,
        mediumRiskCount: mediumRisk, criticalRiskCount: criticalRisk,
        missingMetadataCount: missingMeta, policyMismatchCount: policyMismatch,
        complianceScore: Math.round(((total - highRisk - criticalRisk) / total) * 100),
      },
    });

    res.json({
      scanned: records.length,
      analyzed: aiResults.length,
      results: aiResults,
      message: `AI scan complete. Analyzed ${aiResults.length} records. ${aiResults.filter(r => r.riskLevel === 'High' || r.riskLevel === 'Critical').length} high-risk items found.`,
    });
  } catch (error: any) {
    console.error('AI Scan error:', error?.message || error);
    res.status(500).json({ error: 'AI scan failed', details: error?.message });
  }
});

// ─── Natural Language Search ──────────────────────────────────────────────────
aiRouter.post('/search', async (req: Request, res: Response) => {
  try {
    const { query } = req.body;
    if (!query) {
      res.status(400).json({ error: 'Query is required' });
      return;
    }

    const parsed = await naturalLanguageToQuery(query);
    const filters = parsed.filters || {};
    const where: any = {};

    // Normalize department names to match actual DB values
    const deptNormalize: Record<string, string> = {
      'it support': 'IT', 'it department': 'IT', 'information technology': 'IT', 'it': 'IT',
      'customer service': 'Customer Service', 'support': 'Customer Service',
      'human resources': 'HR', 'human resource': 'HR', 'hr': 'HR',
      'finance': 'Finance', 'legal': 'Legal', 'general': 'General',
      'procurement': 'Procurement', 'marketing': 'Marketing', 'operations': 'Operations',
    };

    // Extract department from search field if GPT put it there
    if (filters.search) {
      const searchLower = filters.search.toLowerCase().replace(/\brecords?\b/gi, '').trim();
      const matchedDept = deptNormalize[searchLower];
      if (matchedDept) {
        if (!filters.department) filters.department = matchedDept;
      } else if (searchLower) {
        where.OR = [
          { name: { contains: filters.search, mode: 'insensitive' } },
          { recordType: { contains: filters.search, mode: 'insensitive' } },
          { department: { contains: filters.search, mode: 'insensitive' } },
        ];
      }
    }

    // "high risk" should include both High and Critical
    if (filters.riskLevel) {
      const rl = filters.riskLevel;
      if (rl === 'High') where.riskLevel = { in: ['High', 'Critical'] };
      else where.riskLevel = rl;
    }

    if (filters.department) {
      const normalizedDept = deptNormalize[filters.department.toLowerCase()] || filters.department;
      where.department = normalizedDept;
    }
    if (filters.status) where.status = filters.status;
    if (filters.legalHold !== undefined) where.legalHold = filters.legalHold === true || filters.legalHold === 'true';

    const orderBy: any = {};
    if (filters.sortBy) {
      orderBy[filters.sortBy] = filters.sortOrder || 'desc';
    } else {
      orderBy.updatedAt = 'desc';
    }

    const records = await prisma.record.findMany({
      where,
      orderBy,
      take: 25,
      include: { policy: { select: { name: true } }, recommendations: { take: 1, orderBy: { createdAt: 'desc' } } },
    });

    res.json({
      query,
      interpretation: parsed.interpretation || query,
      filters: parsed.filters || {},
      records: records.map(r => ({
        id: r.id, name: r.name, recordType: r.recordType,
        department: r.department, riskLevel: r.riskLevel,
        status: r.status, expiryDate: r.expiryDate,
        legalHold: r.legalHold,
        policy: r.policy ? { name: r.policy.name } : null,
        owner: (r as any).owner || '',
        fileType: (r as any).fileType || '',
        sensitivity: (r as any).sensitivity || '',
        recommendations: r.recommendations.map(rec => ({
          suggestedAction: rec.suggestedAction,
          confidenceScore: rec.confidenceScore,
        })),
      })),
      totalResults: records.length,
    });
  } catch (error: any) {
    console.error('AI Search error:', error?.message || error);
    res.status(500).json({ error: 'Search failed', details: error?.message });
  }
});
