import { Router, Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
export const complianceRouter = Router();

function buildDateFilter(range: string): { gte: Date } | null {
  const now = new Date();
  switch (range) {
    case 'Last 7 Days':
      return { gte: new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000) };
    case 'Last 30 Days':
      return { gte: new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000) };
    case 'Last 90 Days':
      return { gte: new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000) };
    case 'This Quarter': {
      const qMonth = Math.floor(now.getMonth() / 3) * 3;
      return { gte: new Date(now.getFullYear(), qMonth, 1) };
    }
    case 'This Year':
      return { gte: new Date(now.getFullYear(), 0, 1) };
    default:
      return null;
  }
}

complianceRouter.get('/dashboard', async (req: Request, res: Response) => {
  try {
    const { dateRange } = req.query;
    const dateFilter = buildDateFilter(String(dateRange || 'All Time'));

    const baseWhere = dateFilter ? { createdDate: dateFilter } : {};
    const mergeWhere = (extra: any) => ({ ...baseWhere, ...extra });

    const [
      _savedStats,
      totalRecords,
      riskGroups,
      departmentBreakdown,
      riskByDepartment,
      recentFlagged,
      expiringRecords,
      legalHoldCount,
      archiveCandidates,
      deleteCandidates,
      missingMetadataCount,
      policyMismatchCount,
      recordsWithExpiry,
    ] = await Promise.all([
      prisma.complianceStats.findFirst(),
      prisma.record.count({ where: baseWhere }),
      prisma.record.groupBy({ by: ['riskLevel'], where: baseWhere, _count: { id: true } }),
      prisma.record.groupBy({ by: ['department'], where: baseWhere, _count: { id: true }, orderBy: { _count: { id: 'desc' } } }),
      prisma.record.groupBy({ by: ['department', 'riskLevel'], where: baseWhere, _count: { id: true } }),
      prisma.record.findMany({
        where: mergeWhere({ riskLevel: { in: ['High', 'Critical', 'Medium'] } }),
        take: 5,
        orderBy: { updatedAt: 'desc' },
        include: {
          policy: { select: { name: true } },
          recommendations: { take: 1, orderBy: { createdAt: 'desc' } },
        },
      }),
      prisma.record.groupBy({
        by: ['status'],
        where: mergeWhere({ status: { in: ['Expiring Soon', 'Delete Eligible'] } }),
        _count: { id: true },
      }),
      prisma.record.count({ where: mergeWhere({ legalHold: true }) }),
      prisma.record.count({
        where: mergeWhere({ status: 'Active', lastAccessed: { lt: new Date(Date.now() - 365 * 2 * 24 * 60 * 60 * 1000) } }),
      }),
      prisma.record.count({ where: mergeWhere({ status: 'Delete Eligible', legalHold: false }) }),
      prisma.record.count({ where: mergeWhere({ metadata: { equals: null } }) }),
      prisma.record.count({
        where: mergeWhere({ recommendations: { some: { policyMismatches: { not: { equals: null } } } } }),
      }),
      prisma.record.findMany({
        where: mergeWhere({ expiryDate: { not: null } }),
        select: { expiryDate: true },
      }),
    ]);

    const riskMap: Record<string, number> = {};
    for (const g of riskGroups) riskMap[g.riskLevel] = g._count.id;
    const lowRiskCount = riskMap['Low'] || 0;
    const mediumRiskCount = riskMap['Medium'] || 0;
    const highRiskCount = riskMap['High'] || 0;
    const criticalRiskCount = riskMap['Critical'] || 0;
    const complianceScore = totalRecords > 0
      ? Math.round(((totalRecords - highRiskCount - criticalRiskCount) / totalRecords) * 100)
      : 100;

    const stats = {
      totalRecords, complianceScore,
      highRiskCount: highRiskCount + criticalRiskCount,
      legalHoldCount,
      archiveCandidates, deleteCandidates,
      lowRiskCount, mediumRiskCount,
      criticalRiskCount, policyMismatchCount,
      missingMetadataCount,
    };

    const riskDistribution = [
      { level: 'Low', count: lowRiskCount },
      { level: 'Medium', count: mediumRiskCount },
      { level: 'High', count: highRiskCount },
      { level: 'Critical', count: criticalRiskCount },
    ];

    // Build monthly expiry trend for the past 6 months
    const now = new Date();
    const monthNames = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
    const monthlyTrend: Array<{ month: string; count: number }> = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const start = new Date(d.getFullYear(), d.getMonth(), 1);
      const end = new Date(d.getFullYear(), d.getMonth() + 1, 1);
      const count = recordsWithExpiry.filter(
        (r) => r.expiryDate && r.expiryDate >= start && r.expiryDate < end
      ).length;
      monthlyTrend.push({ month: monthNames[d.getMonth()], count });
    }

    const holdConflicts = await prisma.record.count({
      where: mergeWhere({ legalHold: true, status: { in: ['Delete Eligible', 'Archived'] } }),
    });

    res.json({
      stats,
      riskDistribution,
      departmentBreakdown,
      riskByDepartment,
      recentFlagged,
      expiringRecords,
      monthlyTrend,
      dateRange: String(dateRange || 'All Time'),
      actionCounts: {
        highRisk: highRiskCount + criticalRiskCount,
        policyMismatches: policyMismatchCount,
        archiveCandidates,
        holdConflicts,
        missingMetadata: missingMetadataCount,
      },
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
