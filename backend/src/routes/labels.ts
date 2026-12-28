import { Router } from 'express';
import * as tasks from '#src/services/task.js';

export const labelsRouter = Router();

labelsRouter.get('/', async (req, res) => {
  res.json({ labels: await tasks.listLabels(req.userId!) });
});
