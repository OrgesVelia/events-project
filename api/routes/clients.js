import { Router } from 'express';
import { ValidationError } from '../lib/errors.js';
import { parsePaging } from '../lib/paging.js';
import { matchFromList, trimText, INDUSTRIES, CLIENT_TYPES } from '../lib/normalize.js';
import { parseClientEntry } from '../lib/schema.js';


export function clientsRouter({ clientStore, plannerStore, bookingStore }) {
  const router = Router();

  router.get('/', async (req, res) => {
    const filters = parseClientFilters(req.query);
    const { limit, offset } = parsePaging(req.query);
    const { total, items } = await clientStore.list({ ...filters, limit, offset });
    res.json({ count: items.length, total, limit, offset, items });
  });

  router.get('/:id', async (req, res) => {
    res.json(await clientStore.get(req.params.id));
  });

  router.get('/:id/planners', async (req, res) => {
    await clientStore.get(req.params.id); // 404 if the client doesn't exist
    const items = await plannerStore.listByClient(req.params.id);
    res.json({ count: items.length, items });
  });

  router.get('/:id/bookings', async (req, res) => {
    await clientStore.get(req.params.id); // 404 if the client doesn't exist
    const items = await bookingStore.listByClient(req.params.id);
    res.json({ count: items.length, items });
  });

  router.post('/', async (req, res) => {
    const input = parseClientEntry(req.body);
    const entry = await clientStore.create(input);
    res.status(201).location(`/clients/${entry.id}`).json(entry);
  });

  router.put('/:id', async (req, res) => {
    const input = parseClientEntry(req.body);
    res.json(await clientStore.replace(req.params.id, input));
  });

  router.delete('/:id', async (req, res) => {
    await clientStore.remove(req.params.id);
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

function parseClientFilters(query) {
  const filters = {};

  const q = trimText(single(query, 'q'));
  if (q !== null) filters.q = q;

 const industry = trimText(single(query, 'industry'));
    if (industry !== null) {
    filters.industry = matchFromList(industry, INDUSTRIES);
    if (filters.industry === null) throw new ValidationError(`Unknown industry: ${industry}`, 'industry');
    }

  const type = trimText(single(query, 'type'));
  if (type !== null) {
    filters.type = matchFromList(type, CLIENT_TYPES);
    if (filters.type === null) throw new ValidationError(`Unknown type: ${type}`, 'type');
  }

  return filters;
}
