import { Router } from 'express';
import { ValidationError } from '../lib/errors.js';
import { parsePaging } from '../lib/paging.js';
import { trimText } from '../lib/normalize.js';
import { parsePlannerEntry } from '../lib/schema.js';


export function plannersRouter({ plannerStore }) {
  const router = Router();

  router.get('/', async (req, res) => {
    const filters = parsePlannerFilters(req.query);
    const { limit, offset } = parsePaging(req.query);
    const { total, items } = await plannerStore.list({ ...filters, limit, offset });
    res.json({ count: items.length, total, limit, offset, items });
  });

  router.get('/:id', async (req, res) => {
    res.json(await plannerStore.get(req.params.id));
  });


  router.post('/', async (req, res) => {
    const input = parsePlannerEntry(req.body);
    const entry = await plannerStore.create(input);
    res.status(201).location(`/planners/${entry.id}`).json(entry);
  });

  router.put('/:id', async (req, res) => {
    const input = parsePlannerEntry(req.body);
    res.json(await plannerStore.replace(req.params.id, input));
  });

  router.delete('/:id', async (req, res) => {
    await plannerStore.remove(req.params.id);
    res.status(204).end();
  });

  return router;
}


function single(query, key) {
  const value = query[key];
  if (value === undefined) return undefined;
  if (typeof value !== 'string') throw new ValidationError(`${key} must be given once`, key);
  return value;
}

function parsePlannerFilters(query) {
  const filters = {};

  const q = trimText(single(query, 'q'));
  if (q !== null) filters.q = q;
  
  const clientId = trimText(single(query, 'clientId'));
  if (clientId !== null) filters.clientId = clientId;


  return filters;
}
