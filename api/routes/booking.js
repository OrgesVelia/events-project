import { Router } from 'express';
import { ValidationError } from '../lib/errors.js';
import { parsePaging } from '../lib/paging.js';
import { STATUS_TYPES, matchFromList, trimText } from '../lib/normalize.js';
import { parseBookingEntry } from '../lib/schema.js';


export function bookingsRouter({ bookingStore }) {
  const router = Router();

  router.get('/', async (req, res) => {
    const filters = parseBookingFilters(req.query);
    const { limit, offset } = parsePaging(req.query);
    const { total, items } = await bookingStore.list({ ...filters, limit, offset });
    res.json({ count: items.length, total, limit, offset, items });
  });

  router.get('/:id', async (req, res) => {
    res.json(await bookingStore.get(req.params.id));
  });




  router.post('/', async (req, res) => {
    const input = parseBookingEntry(req.body);
    const entry = await bookingStore.create(input);
    res.status(201).location(`/bookings/${entry.id}`).json(entry);
  });

  router.put('/:id', async (req, res) => {
    const input = parseBookingEntry(req.body);
    res.json(await bookingStore.replace(req.params.id, input));
  });

  router.delete('/:id', async (req, res) => {
    await bookingStore.remove(req.params.id);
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

function parseBookingFilters(query) {
  const filters = {};

  const status = trimText(single(query, 'status'));
  if (status !== null) {
    filters.status = matchFromList(status, STATUS_TYPES);
    if (filters.status === null) throw new ValidationError(`Unknown status: ${status}`, 'status');
  }
  const clientId = trimText(single(query, 'clientId'));
  if (clientId !== null) filters.clientId = clientId;


  return filters;
}
