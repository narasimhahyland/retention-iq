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
          include: { recommendations: { take: 1, orderBy: { createdAt: 'desc' } } },
        },
      },
    });

    if (!policy) {
      res.status(404).json({ error: 'Policy not found' });
      return;
    }

    const totalRecords = await prisma.record.count({ where: { policyId: policy.id } });
    const strongMatch = await prisma.record.count({
      where: { policyId: policy.id, recommendations: { some: { confidenceScore: { gte: 80 } } } },
    });
    const needsReview = await prisma.record.count({
      where: { policyId: policy.id, recommendations: { some: { confidenceScore: { lt: 80 } } } },
    });
    const missingMeta = await prisma.record.count({
      where: { policyId: policy.id, metadata: { equals: null } },
    });

    res.json({ ...policy, stats: { totalRecords, strongMatch, needsReview, missingMetadata: missingMeta } });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch policy' });
  }
});
