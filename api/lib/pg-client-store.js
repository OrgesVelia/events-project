import { pool } from './db.js';
import { NotFoundError, ConflictError } from './errors.js';

const COLUMNS = 'id, name, industry, type, website, phone, annual_event_budget, created_at, updated_at';

function toClient(row) {
  return {
    id: row.id,
    name: row.name,
    industry: row.industry,
    type: row.type,
    website: row.website,
    phone: row.phone,
    annualEventBudget: row.annual_event_budget,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}



export class PgClientStore {
  constructor(db = pool) {
    this.db = db;
  }

  async list({ q, industry, type, limit = 20, offset = 0 } = {}) {
    // pieces of sql for conditions in the sql
    const conditions = [];
    // matching values
    const values = [];
    // adds a filter or a condition
    function addCondition(sqlBefore, value, sqlAfter = '') {
      values.push(value);
      conditions.push(`${sqlBefore} $${values.length}${sqlAfter}`);
    }

    if (q)        addCondition(`name ILIKE '%' ||`, q, ` || '%'`);
    if (industry) addCondition('industry =', industry);
    if (type)     addCondition('type =', type);

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const n = values.length;

    const [page, count] = await Promise.all([
      this.db.query(
        `SELECT ${COLUMNS} FROM clients ${where}
         ORDER BY name, id
         LIMIT $${n + 1} OFFSET $${n + 2}`,
        [...values, limit, offset]),
      this.db.query(`SELECT count(*)::int AS total FROM clients ${where}`, values),
    ]);

    return { total: count.rows[0].total, items: page.rows.map(toClient) };
  }

  async get(id) {
    const { rows } = await this.db.query(`SELECT ${COLUMNS} FROM clients WHERE id = $1`, [id]);
    if (rows.length === 0) throw new NotFoundError('Client', id);
    return toClient(rows[0]);
  }

  async create(input) {
    // No id: the column default draws the next CLT- number from the sequence.
    try {
      const { rows } = await this.db.query(
        `INSERT INTO clients (name, industry, type, website, phone, annual_event_budget)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING ${COLUMNS}`,
        [input.name, input.industry, input.type, input.website, input.phone, input.annualEventBudget],
      );
      return toClient(rows[0]);
    } catch (err) {
      rethrowDuplicateName(err, input.name);
    }
  }

  async replace(id, input) {
    try {
      const { rows } = await this.db.query(
        `UPDATE clients
            SET name = $2, industry = $3, type = $4, website = $5, phone = $6,
                annual_event_budget = $7, updated_at = now()
          WHERE id = $1
          RETURNING ${COLUMNS}`,
        [id, input.name, input.industry, input.type, input.website, input.phone, input.annualEventBudget],
      );
      if (rows.length === 0) throw new NotFoundError('Client', id);
      return toClient(rows[0]);
    } catch (err) {
      if (err instanceof NotFoundError) throw err;
      rethrowDuplicateName(err, input.name);
    }
  }

  async remove(id) {
    try {
      const { rowCount } = await this.db.query('DELETE FROM clients WHERE id = $1', [id]);
      if (rowCount === 0) throw new NotFoundError('Client', id);
    } catch (err) {
      
      if (err.code === '23503') {
        throw new ConflictError(`Client ${id} still has planners or bookings`);
      }
      throw err;
    }
  }
}
//throws 409 instead of 500 error
function rethrowDuplicateName(err, name) {
  if (err.code === '23505') throw new ConflictError(`A client named "${name}" already exists`);
  throw err;
}
