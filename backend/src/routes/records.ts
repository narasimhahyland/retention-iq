import { Router, Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
export const recordsRouter = Router();

recordsRouter.get('/', async (req: Request, res: Response) => {
  try {
    const {
      search, riskLevel, department, status, legalHold,
      policyMismatch, sort, sortBy, sortOrder, page = '1', limit = '25'
    } = req.query;

    const where: any = {};

    if (search) {
      where.OR = [
        { name: { contains: String(search), mode: 'insensitive' } },
        { recordType: { contains: String(search), mode: 'insensitive' } },
        { department: { contains: String(search), mode: 'insensitive' } },
      ];
    }
    if (riskLevel) {
      const rl = String(riskLevel);
      where.riskLevel = rl === 'High' ? { in: ['High', 'Critical'] } : rl;
    }
    if (department) where.department = String(department);

    if (status) {
      const s = String(status);
      if (s === 'Missing Metadata') {
        where.metadata = { equals: null };
      } else if (s === 'Archive Eligible') {
        where.status = 'Active';
        where.lastAccessed = { lt: new Date(Date.now() - 365 * 2 * 24 * 60 * 60 * 1000) };
      } else {
        where.status = s;
      }
    }
    if (legalHold === 'true') where.legalHold = true;

    let orderBy: any = {};
    const sortParam = sort ? String(sort) : sortBy ? String(sortBy) : null;
    if (sortParam === 'highestRisk') {
      orderBy = [
        { riskLevel: 'desc' },
        { updatedAt: 'desc' },
      ];
    } else if (sortParam === 'expiryDate') {
      orderBy = { expiryDate: 'asc' };
    } else if (sortParam === 'newest') {
      orderBy = { createdDate: 'desc' };
    } else if (sortParam === 'confidence') {
      orderBy = { updatedAt: 'desc' };
    } else if (sortParam) {
      orderBy[sortParam] = sortOrder === 'asc' ? 'asc' : 'desc';
    } else {
      orderBy = { updatedAt: 'desc' };
    }

    const skip = (Number(page) - 1) * Number(limit);
    const [records, total] = await Promise.all([
      prisma.record.findMany({
        where,
        orderBy,
        skip,
        take: Number(limit),
        include: {
          policy: { select: { name: true, retentionYears: true } },
          recommendations: { take: 1, orderBy: { createdAt: 'desc' } },
        },
      }),
      prisma.record.count({ where }),
    ]);

    res.json({ records, total, page: Number(page), limit: Number(limit), totalPages: Math.ceil(total / Number(limit)) });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch records' });
  }
});

recordsRouter.get('/ids', async (req: Request, res: Response) => {
  try {
    const { search, riskLevel, department, status, legalHold } = req.query;
    const where: any = {};

    if (search) {
      where.OR = [
        { name: { contains: String(search), mode: 'insensitive' } },
        { recordType: { contains: String(search), mode: 'insensitive' } },
        { department: { contains: String(search), mode: 'insensitive' } },
      ];
    }
    if (riskLevel) {
      const rl = String(riskLevel);
      where.riskLevel = rl === 'High' ? { in: ['High', 'Critical'] } : rl;
    }
    if (department) where.department = String(department);
    if (status) {
      const s = String(status);
      if (s === 'Missing Metadata') {
        where.metadata = { equals: null };
      } else if (s === 'Archive Eligible') {
        where.status = 'Active';
        where.lastAccessed = { lt: new Date(Date.now() - 365 * 2 * 24 * 60 * 60 * 1000) };
      } else {
        where.status = s;
      }
    }
    if (legalHold === 'true') where.legalHold = true;

    const records = await prisma.record.findMany({ where, select: { id: true } });
    res.json({ ids: records.map(r => r.id), total: records.length });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch record IDs' });
  }
});

recordsRouter.get('/:id', async (req: Request, res: Response) => {
  try {
    const record = await prisma.record.findUnique({
      where: { id: req.params.id },
      include: {
        policy: true,
        recommendations: { orderBy: { createdAt: 'desc' } },
        auditLogs: { orderBy: { createdAt: 'desc' } },
      },
    });

    if (!record) {
      res.status(404).json({ error: 'Record not found' });
      return;
    }

    res.json(record);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch record' });
  }
});

recordsRouter.patch('/:id', async (req: Request, res: Response) => {
  try {
    const { status, legalHold, legalHoldReason, policyId, riskLevel } = req.body;
    const record = await prisma.record.update({
      where: { id: req.params.id },
      data: {
        ...(status && { status }),
        ...(legalHold !== undefined && { legalHold }),
        ...(legalHoldReason && { legalHoldReason }),
        ...(policyId && { policyId }),
        ...(riskLevel && { riskLevel }),
      },
    });

    await prisma.auditLog.create({
      data: {
        recordId: record.id,
        action: `Updated: ${Object.keys(req.body).join(', ')}`,
        performedBy: 'Compliance Admin',
        newState: JSON.stringify(req.body),
        notes: `Bulk/manual update`,
      },
    });

    res.json(record);
  } catch (error) {
    res.status(500).json({ error: 'Failed to update record' });
  }
});

recordsRouter.post('/bulk-action', async (req: Request, res: Response) => {
  try {
    const { recordIds, action } = req.body;

    const statusMap: Record<string, string> = {
      archive: 'Archived',
      delete: 'Deleted',
      review: 'Under Review',
      hold: 'Legal Hold',
    };

    const newStatus = statusMap[action] || 'Active';

    await prisma.record.updateMany({
      where: { id: { in: recordIds } },
      data: {
        status: newStatus,
        ...(action === 'hold' && { legalHold: true }),
      },
    });

    const auditEntries = recordIds.map((id: string) => ({
      recordId: id,
      action: `Bulk ${action}`,
      performedBy: 'Compliance Admin',
      newState: newStatus,
      notes: `Bulk action applied to ${recordIds.length} records`,
    }));

    await prisma.auditLog.createMany({ data: auditEntries });

    res.json({ success: true, affected: recordIds.length, newStatus });
  } catch (error) {
    res.status(500).json({ error: 'Bulk action failed' });
  }
});

recordsRouter.post('/', async (req: Request, res: Response) => {
  try {
    const data = req.body;
    const record = await prisma.record.create({ data });
    res.status(201).json(record);
  } catch (error) {
    res.status(500).json({ error: 'Failed to create record' });
  }
});
