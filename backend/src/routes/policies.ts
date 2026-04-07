import { Router, Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
export const policiesRouter = Router();

policiesRouter.get('/', async (_req: Request, res: Response) => {
  try {
    const policies = await prisma.retentionPolicy.findMany({
      include: { _count: { select: { records: true } } },
      orderBy: { name: 'asc' },
    });

    const enriched = await Promise.all(
      policies.map(async (policy) => {
        const mismatchCount = await prisma.record.count({
          where: {
            policyId: policy.id,
            recommendations: { some: { policyMismatches: { not: { equals: null } } } },
          },
        });
        return { ...policy, recordCount: policy._count.records, mismatchCount };
      })
    );

    res.json(enriched);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch policies' });
  }
});

policiesRouter.get('/:id', async (req: Request, res: Response) => {
  try {
    const policy = await prisma.retentionPolicy.findUnique({
      where: { id: req.params.id },
      include: {
        records: {
          take: 50,
          orderBy: { updatedAt: 'desc' },
          include: { recommendations: { take: 1, orderBy: { createdAt: 'desc' } } },
        },
      },
    });

    if (!policy) {
      res.status(404).json({ error: 'Policy not found' });
      return;
    }

    const [totalRecords, strongMatch, needsReview, missingMeta, mismatchCount] = await Promise.all([
      prisma.record.count({ where: { policyId: policy.id } }),
      prisma.record.count({
        where: { policyId: policy.id, recommendations: { some: { confidenceScore: { gte: 80 } } } },
      }),
      prisma.record.count({
        where: { policyId: policy.id, recommendations: { some: { confidenceScore: { lt: 80 } } } },
      }),
      prisma.record.count({
        where: { policyId: policy.id, metadata: { equals: null } },
      }),
      prisma.record.count({
        where: { policyId: policy.id, recommendations: { some: { policyMismatches: { not: { equals: null } } } } },
      }),
    ]);

    const flaggedRecords = await prisma.record.findMany({
      where: {
        policyId: policy.id,
        OR: [
          { recommendations: { some: { policyMismatches: { not: { equals: null } } } } },
          { recommendations: { some: { confidenceScore: { lt: 80 } } } },
          { metadata: { equals: null } },
        ],
      },
      take: 50,
      orderBy: { updatedAt: 'desc' },
      include: { recommendations: { take: 1, orderBy: { createdAt: 'desc' } } },
    });

    res.json({
      ...policy,
      recordCount: totalRecords,
      mismatchCount,
      stats: { totalRecords, strongMatch, needsReview, missingMetadata: missingMeta },
      flaggedRecords,
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch policy' });
  }
});
