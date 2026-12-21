import { pool } from "./db.js";
import { NotFoundError, ValidationError, ConflictError } from "./errors.js";

const COLUMNS = 'id, client_id, first_name, last_name, email, phone, title, created_at, updated_at';

function toPlanner(row){
    return {
        id: row.id,
        clientId: row.client_id,
        firstName: row.first_name,
        lastName: row.last_name,
        email: row.email,
        phone: row.phone,
        title: row.title,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
    };
}

export class PgPlannerStore {
    constructor(db = pool){ this.db = db; }

    async listByClient(clientId){
        const { rows } = await this.db.query(
            `SELECT ${COLUMNS} FROM planners WHERE client_id = $1 ORDER BY last_name, first_name, id`,
            [clientId],
        );
        return rows.map(toPlanner);
    }

    async list({ clientId, q, limit = 20, offset = 0 } = {}){
        // pieces of sql for conditions in the sql
        const conditions = [];
        // matching values
        const values = [];

        if (q) {
            // one parameter used twice; parentheses keep the OR from mixing with the ANDs
            values.push(q);
            const p = `$${values.length}`;
            conditions.push(`(first_name ILIKE '%' || ${p} || '%' OR last_name ILIKE '%' || ${p} || '%')`);
        }
        if (clientId) {
            values.push(clientId);
            conditions.push(`client_id = $${values.length}`);
        }

        const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
        const n = values.length;

        const [page, count] = await Promise.all([
            this.db.query(
                `SELECT ${COLUMNS} FROM planners ${where}
                 ORDER BY last_name, first_name, id
                 LIMIT $${n + 1} OFFSET $${n + 2}`,
                [...values, limit, offset]),
            this.db.query(`SELECT count(*)::int AS total FROM planners ${where}`, values),
        ]);
        return { total: count.rows[0].total, items: page.rows.map(toPlanner) };
    }

    async get(id) {
        const { rows } = await this.db.query(`SELECT ${COLUMNS} FROM planners WHERE id = $1`, [id]);
        if (rows.length === 0) throw new NotFoundError('Planner', id);
        return toPlanner(rows[0]);
    }

    async create(input) {
        // No id: the column default draws the next PLN- number from the sequence.
        try {
            const { rows } = await this.db.query(
                `INSERT INTO planners (client_id, first_name, last_name, email, phone, title)
                 VALUES ($1, $2, $3, $4, $5, $6)
                 RETURNING ${COLUMNS}`,
                [input.clientId, input.firstName, input.lastName, input.email, input.phone, input.title],
            );
            return toPlanner(rows[0]);
        } catch (err) {
            rethrowWriteError(err, input);
        }
    }

    async replace(id, input) {
        try {
            const { rows } = await this.db.query(
                `UPDATE planners
                    SET client_id = $2, first_name = $3, last_name = $4, email = $5, phone = $6,
                        title = $7, updated_at = now()
                  WHERE id = $1
                  RETURNING ${COLUMNS}`,
                [id, input.clientId, input.firstName, input.lastName, input.email, input.phone, input.title],
            );
            if (rows.length === 0) throw new NotFoundError('Planner', id);
            return toPlanner(rows[0]);
        } catch (err) {
            if (err instanceof NotFoundError) throw err;
            rethrowWriteError(err, input);
        }
    }

    async remove(id) {
        // Their bookings stay; the database clears planner_id on them (migration 003).
        const { rowCount } = await this.db.query('DELETE FROM planners WHERE id = $1', [id]);
        if (rowCount === 0) throw new NotFoundError('Planner', id);
    }
}

// When the database rejects a save, respond with specific error.
function rethrowWriteError(err, input) {
    // Email is already used by another planner.
    if (err.code === '23505') throw new ConflictError(`A planner with email "${input.email}" already exists`);
    // Client doesn't exist, or the planner was moved to a new client but still has bookings with the old one.
    if (err.code === '23503') {
        if (err.constraint?.startsWith('bookings')) {
            throw new ConflictError('Planner still has bookings for its current client');
        }
        throw new ValidationError(`Unknown client: ${input.clientId}`, 'clientId');
    }
    throw err;
}
