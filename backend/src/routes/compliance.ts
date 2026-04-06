import { Router, Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
export const complianceRouter = Router();

complianceRouter.get('/dashboard', async (_req: Request, res: Response) => {
  try {
    const stats = await prisma.complianceStats.findFirst();

    const departmentBreakdown = await prisma.record.groupBy({
      by: ['department'],
      _count: { id: true },
    });

    const riskByDepartment = await prisma.record.groupBy({
      by: ['department', 'riskLevel'],
      _count: { id: true },
    });

    const recentFlagged = await prisma.record.findMany({
      where: { riskLevel: { in: ['High', 'Critical', 'Medium'] } },
      take: 5,
      orderBy: { updatedAt: 'desc' },
      include: { recommendations: { take: 1, orderBy: { createdAt: 'desc' } } },
    });

    const expiringRecords = await prisma.record.groupBy({
      by: ['status'],
      where: { status: { in: ['Expiring Soon', 'Delete Eligible'] } },
      _count: { id: true },
    });

    res.json({
      stats: stats || {
        totalRecords: 12480, complianceScore: 86,
        highRiskCount: 142, legalHoldCount: 318,
        archiveCandidates: 1024, deleteCandidates: 287,
        lowRiskCount: 8942, mediumRiskCount: 3114,
        criticalRiskCount: 22, policyMismatchCount: 234,
        missingMetadataCount: 156,
      },
      departmentBreakdown,
      riskByDepartment,
      recentFlagged,
      expiringRecords,
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch dashboard data' });
  }
});

complianceRouter.get('/exceptions', async (req: Request, res: Response) => {
  try {
    const { severity, type } = req.query;

    const where: any = { riskLevel: { in: ['High', 'Critical'] } };
    if (severity) where.riskLevel = String(severity);

    const exceptions = await prisma.record.findMany({
      where,
      take: 50,
      orderBy: { updatedAt: 'desc' },
      include: {
        policy: { select: { name: true } },
        recommendations: { take: 1, orderBy: { createdAt: 'desc' } },
      },
    });

    const summary = {
      policyMismatches: await prisma.record.count({
        where: { recommendations: { some: { policyMismatches: { not: { equals: null } } } } },
      }),
      missingMetadata: await prisma.record.count({ where: { metadata: { equals: null } } }),
      legalHoldConflicts: await prisma.record.count({
        where: { legalHold: true, status: { in: ['Delete Eligible', 'Archived'] } },
      }),
      expiringSoon: await prisma.record.count({ where: { status: 'Expiring Soon' } }),
      criticalRisk: await prisma.record.count({ where: { riskLevel: 'Critical' } }),
    };

    res.json({ exceptions, summary });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch exceptions' });
  }
});

complianceRouter.post('/scan', async (req: Request, res: Response) => {
  try {
    const { recordIds } = req.body;

    const records = recordIds
      ? await prisma.record.findMany({ where: { id: { in: recordIds } }, include: { policy: true } })
      : await prisma.record.findMany({ take: 50, include: { policy: true } });

    const results = records.map((record) => {
      let riskScore = 0;
      const explanations: string[] = [];
      const mismatches: string[] = [];

      if (!record.metadata) { riskScore += 20; explanations.push('Missing metadata fields'); }
      if (!record.expiryDate) { riskScore += 15; explanations.push('No expiry date set'); }
      if (record.legalHold && record.status === 'Delete Eligible') {
        riskScore += 30; mismatches.push('Legal hold conflict: marked for deletion while under hold');
      }

      const now = new Date();
      if (record.expiryDate && record.expiryDate < now) {
        riskScore += 10; explanations.push('Retention period has expired');
      }

      const lastAccessedDays = (now.getTime() - record.lastAccessed.getTime()) / (1000 * 60 * 60 * 24);
      if (lastAccessedDays > 365 * 3) { riskScore += 5; explanations.push('Content inactive for over 3 years'); }

      let suggestedAction = 'Retain';
      if (riskScore <= 25 && record.expiryDate && record.expiryDate < now && !record.legalHold) {
        suggestedAction = lastAccessedDays > 365 * 5 ? 'Delete' : 'Archive';
      } else if (mismatches.length > 0 || riskScore > 50) {
        suggestedAction = 'Review';
      }

      const riskLevel = riskScore <= 25 ? 'Low' : riskScore <= 50 ? 'Medium' : riskScore <= 75 ? 'High' : 'Critical';

      return {
        recordId: record.id,
        suggestedAction,
        confidenceScore: Math.max(60, 100 - riskScore),
        riskScore,
        riskLevel,
        explanation: explanations,
        policyMismatches: mismatches.length > 0 ? mismatches : null,
      };
    });

    res.json({ scanned: results.length, results });
  } catch (error) {
    res.status(500).json({ error: 'Scan failed' });
  }
});
