import { Router, Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
export const auditRouter = Router();

auditRouter.get('/:recordId', async (req: Request, res: Response) => {
  try {
    const logs = await prisma.auditLog.findMany({
      where: { recordId: req.params.recordId },
      orderBy: { createdAt: 'desc' },
    });
    res.json(logs);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch audit logs' });
  }
});
