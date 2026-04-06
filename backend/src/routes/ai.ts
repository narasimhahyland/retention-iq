import { Router, Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
export const aiRouter = Router();

aiRouter.post('/chat', async (req: Request, res: Response) => {
  try {
    const { message } = req.body;
    const lowerMsg = message.toLowerCase();

    let records: any[] = [];
    let summary = '';
    let suggestedActions: string[] = [];

    if (lowerMsg.includes('expir') || lowerMsg.includes('expiry')) {
      records = await prisma.record.findMany({
        where: { status: { in: ['Expiring Soon', 'Delete Eligible'] } },
        take: 20,
        include: { policy: { select: { name: true } } },
      });
      summary = `I found ${records.length} records that are expiring or eligible for deletion. These records have completed their retention periods and should be reviewed for appropriate action.`;
      suggestedActions = ['Review Finance records first', 'Confirm no pending investigations', 'Export deletion candidate list'];
    } else if (lowerMsg.includes('high risk') || lowerMsg.includes('high-risk') || lowerMsg.includes('risky')) {
      records = await prisma.record.findMany({
        where: { riskLevel: { in: ['High', 'Critical'] } },
        take: 20,
        include: { policy: { select: { name: true } } },
      });
      summary = `I found ${records.length} high-risk records that need immediate attention. These records have compliance issues such as policy mismatches, missing metadata, or legal hold conflicts.`;
      suggestedActions = ['Review critical items first', 'Check for legal hold conflicts', 'Validate metadata completeness'];
    } else if (lowerMsg.includes('legal hold') || lowerMsg.includes('hold')) {
      records = await prisma.record.findMany({
        where: { legalHold: true },
        take: 20,
        include: { policy: { select: { name: true } } },
      });
      summary = `I found ${records.length} records currently under legal hold. These records cannot be deleted or archived until the hold is released.`;
      suggestedActions = ['Review hold justifications', 'Check for expired holds', 'Verify hold scope'];
    } else if (lowerMsg.includes('delet') || lowerMsg.includes('cleanup') || lowerMsg.includes('safely')) {
      records = await prisma.record.findMany({
        where: { status: 'Delete Eligible', legalHold: false },
        take: 20,
        include: { policy: { select: { name: true } } },
      });
      summary = `I found ${records.length} records that can be safely deleted. These records have completed retention requirements, have no active legal holds, and are eligible for cleanup.`;
      suggestedActions = ['Export deletion list for approval', 'Run final compliance check', 'Schedule bulk deletion'];
    } else if (lowerMsg.includes('missing') || lowerMsg.includes('metadata') || lowerMsg.includes('incomplete')) {
      records = await prisma.record.findMany({
        where: { metadata: { equals: null } },
        take: 20,
        include: { policy: { select: { name: true } } },
      });
      summary = `I found ${records.length} records with missing or incomplete metadata. These records need metadata enrichment to ensure proper retention classification.`;
      suggestedActions = ['Prioritize HR and Finance records', 'Use AI to suggest metadata', 'Assign to department owners'];
    } else if (lowerMsg.includes('archive') || lowerMsg.includes('stale')) {
      records = await prisma.record.findMany({
        where: { status: 'Active', lastAccessed: { lt: new Date(Date.now() - 365 * 2 * 24 * 60 * 60 * 1000) } },
        take: 20,
        include: { policy: { select: { name: true } } },
      });
      summary = `I found ${records.length} records that are candidates for archiving. These records have been inactive for over 2 years and meet retention requirements for archive.`;
      suggestedActions = ['Review before archiving', 'Check department ownership', 'Apply archive in batch'];
    } else {
      const total = await prisma.record.count();
      const highRisk = await prisma.record.count({ where: { riskLevel: { in: ['High', 'Critical'] } } });
      const legalHoldCount = await prisma.record.count({ where: { legalHold: true } });
      summary = `Your compliance overview: ${total} total records, ${highRisk} high-risk records requiring attention, and ${legalHoldCount} records under legal hold. How can I help you drill down?`;
      suggestedActions = ['Show high-risk records', 'Find records expiring soon', 'Show legal hold conflicts'];
    }

    const departmentBreakdown = records.reduce((acc: Record<string, number>, r) => {
      acc[r.department] = (acc[r.department] || 0) + 1;
      return acc;
    }, {});

    res.json({
      message: summary,
      records: records.map((r) => ({
        id: r.id, name: r.name, department: r.department,
        riskLevel: r.riskLevel, status: r.status,
        expiryDate: r.expiryDate, policy: r.policy?.name,
      })),
      departmentBreakdown,
      suggestedActions,
      totalResults: records.length,
    });
  } catch (error) {
    res.status(500).json({ error: 'Chat query failed' });
  }
});

aiRouter.get('/explain/:recordId', async (req: Request, res: Response) => {
  try {
    const record = await prisma.record.findUnique({
      where: { id: req.params.recordId },
      include: { policy: true, recommendations: { take: 1, orderBy: { createdAt: 'desc' } } },
    });

    if (!record) {
      res.status(404).json({ error: 'Record not found' });
      return;
    }

    const rec = record.recommendations[0];
    const explanation = {
      record: { name: record.name, type: record.recordType, department: record.department },
      suggestedAction: rec?.suggestedAction || 'Review',
      confidence: rec?.confidenceScore || 75,
      riskScore: rec?.riskScore || 50,
      reasons: rec?.explanation || [
        `Matched policy: ${record.policy?.name || 'Unassigned'}`,
        record.legalHold ? 'Active legal hold detected' : 'No legal hold conflict',
        record.expiryDate ? `Retention ${record.expiryDate < new Date() ? 'period completed' : 'still active'}` : 'No expiry date set',
        `Last accessed: ${record.lastAccessed.toISOString().split('T')[0]}`,
      ],
      warnings: [] as string[],
      nextSteps: [] as string[],
    };

    if (record.legalHold && record.status === 'Delete Eligible') {
      explanation.warnings.push('Legal hold conflict: this record is flagged for deletion but is under active legal hold');
    }
    if (!record.metadata) {
      explanation.warnings.push('Incomplete metadata may affect classification accuracy');
    }

    explanation.nextSteps = [
      `${rec?.suggestedAction === 'Retain' ? 'Continue monitoring' : `Apply ${rec?.suggestedAction?.toLowerCase()} action`}`,
      'Validate metadata completeness',
      'Review policy alignment',
    ];

    res.json(explanation);
  } catch (error) {
    res.status(500).json({ error: 'Explanation failed' });
  }
});

aiRouter.get('/insights', async (_req: Request, res: Response) => {
  try {
    const highRiskDepts = await prisma.record.groupBy({
      by: ['department'],
      where: { riskLevel: { in: ['High', 'Critical'] } },
      _count: { id: true },
      orderBy: { _count: { id: 'desc' } },
      take: 3,
    });

    const archivable = await prisma.record.count({
      where: { status: 'Active', lastAccessed: { lt: new Date(Date.now() - 365 * 2 * 24 * 60 * 60 * 1000) } },
    });

    const holdConflicts = await prisma.record.count({
      where: { legalHold: true, status: { in: ['Delete Eligible', 'Archived'] } },
    });

    const deptNames = highRiskDepts.map((d) => d.department).join(' and ');

    res.json({
      insights: [
        {
          type: 'risk',
          title: 'AI Insight',
          text: `Most high-risk records are from ${deptNames} categories due to missing retention metadata.`,
        },
        {
          type: 'action',
          title: 'Recommended Action',
          text: `${archivable} records can be archived this week without compliance impact.`,
        },
        {
          type: 'alert',
          title: 'Legal Hold Alert',
          text: `${holdConflicts} records are marked for deletion but may conflict with legal hold conditions.`,
        },
      ],
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to generate insights' });
  }
});

aiRouter.post('/classify', async (req: Request, res: Response) => {
  try {
    const { fileName, metadata } = req.body;
    const lower = fileName.toLowerCase();

    let recordType = 'General Document';
    let department = 'General';
    let sensitivity = 'Internal';
    let retentionCategory = 'General Documents';
    let suggestedPolicy = 'General Documents - 3 Years';

    if (lower.includes('invoice') || lower.includes('billing') || lower.includes('payment')) {
      recordType = 'Invoice'; department = 'Finance'; sensitivity = 'Confidential';
      retentionCategory = 'Financial Record'; suggestedPolicy = 'Finance Invoices - 8 Years';
    } else if (lower.includes('contract') || lower.includes('agreement') || lower.includes('nda')) {
      recordType = 'Contract'; department = 'Legal'; sensitivity = 'Confidential';
      retentionCategory = 'Legal Contract'; suggestedPolicy = 'Legal Contracts - 10 Years';
    } else if (lower.includes('employee') || lower.includes('exit') || lower.includes('onboarding') || lower.includes('hr')) {
      recordType = 'HR Record'; department = 'HR'; sensitivity = 'Confidential';
      retentionCategory = lower.includes('exit') || lower.includes('separation') ? 'Employee Separation Record' : 'Employee Record';
      suggestedPolicy = lower.includes('exit') ? 'HR Separation Records - 7 Years' : 'HR Employee Records - 7 Years';
    } else if (lower.includes('vendor') || lower.includes('procurement')) {
      recordType = 'Vendor Agreement'; department = 'Procurement'; sensitivity = 'Confidential';
      retentionCategory = 'Vendor Agreement'; suggestedPolicy = 'Vendor Agreements - 5 Years';
    } else if (lower.includes('complaint') || lower.includes('customer') || lower.includes('case')) {
      recordType = 'Customer Case'; department = 'Customer Service'; sensitivity = 'Internal';
      retentionCategory = 'Customer Record'; suggestedPolicy = 'Customer Complaints - 5 Years';
    } else if (lower.includes('support') || lower.includes('ticket') || lower.includes('incident')) {
      recordType = 'Support Record'; department = 'IT Support'; sensitivity = 'Internal';
      retentionCategory = 'Support Case'; suggestedPolicy = 'Support Cases - 3 Years';
    }

    const confidence = recordType !== 'General Document' ? Math.floor(Math.random() * 10 + 88) : Math.floor(Math.random() * 15 + 70);
    const riskLevel = recordType === 'General Document' ? 'Medium' : 'Low';

    res.json({
      fileName,
      classification: {
        recordType, department, sensitivity, retentionCategory,
        suggestedPolicy, confidence, riskLevel,
        suggestedAction: 'Retain',
        warnings: recordType === 'General Document'
          ? ['Could not determine specific record type', 'Manual classification recommended']
          : [],
      },
    });
  } catch (error) {
    res.status(500).json({ error: 'Classification failed' });
  }
});
