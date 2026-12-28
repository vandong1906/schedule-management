import { Router } from 'express';
import {
  createTaskSchema,
  listQuerySchema,
  searchQuerySchema,
  updateTaskSchema,
} from '#src/schemas/task.js';
import * as tasks from '#src/services/task.js';

export const tasksRouter = Router();

tasksRouter.get('/', async (req, res) => {
  const query = listQuerySchema.parse(req.query);
  res.json({ tasks: await tasks.listTasks(req.userId!, query) });
});

tasksRouter.get('/unscheduled', async (req, res) => {
  res.json({ tasks: await tasks.listUnscheduled(req.userId!) });
});

tasksRouter.get('/search', async (req, res) => {
  const { q } = searchQuerySchema.parse(req.query);
  res.json({ tasks: await tasks.searchTasks(req.userId!, q) });
});

tasksRouter.post('/', async (req, res) => {
  const input = createTaskSchema.parse(req.body);
  res.status(201).json({ task: await tasks.createTask(req.userId!, input) });
});

tasksRouter.patch('/:id', async (req, res) => {
  const input = updateTaskSchema.parse(req.body);
  res.json({ task: await tasks.updateTask(req.userId!, req.params.id, input) });
});

tasksRouter.delete('/:id', async (req, res) => {
  await tasks.deleteTask(req.userId!, req.params.id);
  res.status(204).end();
});
