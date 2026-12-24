import { pool } from "./db.js";
import { NotFoundError, ValidationError, ConflictError } from "./errors.js";
import { STATUS_TYPES } from './normalize.js';

// Every read joins clients so each booking comes back with its clientName.
const COLUMNS = 'b.id, b.client_id, c.name AS client_name, b.planner_id, b.name, b.status, b.contract_value, b.event_date, b.created_at, b.updated_at';
const FROM = 'bookings b JOIN clients c ON c.id = b.client_id';

function toBooking(row){
    return {
        id: row.id,
        clientId: row.client_id,
        clientName: row.client_name,
        plannerId: row.planner_id,
        name: row.name,
        status: row.status,
        // pg returns numeric columns as strings; send a number in the JSON
        contractValue: Number(row.contract_value),
        eventDate: row.event_date,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
    };
}

export class PgBookingStore {
    constructor(db = pool){ this.db = db; }

    async listByClient(clientId){
        const { rows } = await this.db.query(
            `SELECT ${COLUMNS} FROM ${FROM} WHERE b.client_id = $1 ORDER BY b.event_date, b.id`,
            [clientId],
        );
        return rows.map(toBooking);
    }

    async list({ status, clientId, limit = 20, offset = 0 } = {}){
        // pieces of sql for conditions in the sql
        const conditions = [];
        // matching values
        const values = [];
        // adds a filter or a condition
        function addCondition(sqlBefore, value, sqlAfter = '') {
            values.push(value);
            conditions.push(`${sqlBefore} $${values.length}${sqlAfter}`);
        }
        if (status)   addCondition('b.status =', status);
        if (clientId) addCondition('b.client_id =', clientId);

        const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
        const n = values.length;

        const [page, count] = await Promise.all([
            this.db.query(
                `SELECT ${COLUMNS} FROM ${FROM} ${where}
                 ORDER BY b.event_date, b.id
                 LIMIT $${n + 1} OFFSET $${n + 2}`,
                [...values, limit, offset]),
            this.db.query(`SELECT count(*)::int AS total FROM bookings b ${where}`, values),
        ]);
        return { total: count.rows[0].total, items: page.rows.map(toBooking) };
    }

    async get(id) {
        const { rows } = await this.db.query(`SELECT ${COLUMNS} FROM ${FROM} WHERE b.id = $1`, [id]);
        if (rows.length === 0) throw new NotFoundError('Booking', id);
        return toBooking(rows[0]);
    }

    async create(input) {
        // No id: the column default draws the next BKG- number from the sequence.
        try {
            // RETURNING can't join, so the insert runs in a WITH and we join clients after.
            const { rows } = await this.db.query(
                `WITH saved AS (
                   INSERT INTO bookings (client_id, planner_id, name, status, contract_value, event_date)
                   VALUES ($1, $2, $3, $4, $5, $6)
                   RETURNING *
                 )
                 SELECT ${COLUMNS} FROM saved b JOIN clients c ON c.id = b.client_id`,
                [input.clientId, input.plannerId, input.name, input.status, input.contractValue, input.eventDate],
            );
            return toBooking(rows[0]);
        } catch (err) {
            rethrowWriteError(err, input);
        }
    }

    async replace(id, input) {
        try {
            const { rows } = await this.db.query(
                `WITH saved AS (
                   UPDATE bookings
                      SET client_id = $2, planner_id = $3, name = $4, status = $5, contract_value = $6,
                          event_date = $7, updated_at = now()
                    WHERE id = $1
                    RETURNING *
                 )
                 SELECT ${COLUMNS} FROM saved b JOIN clients c ON c.id = b.client_id`,
                [id, input.clientId, input.plannerId, input.name, input.status, input.contractValue, input.eventDate],
            );
            if (rows.length === 0) throw new NotFoundError('Booking', id);
            return toBooking(rows[0]);
        } catch (err) {
            if (err instanceof NotFoundError) throw err;
            rethrowWriteError(err, input);
        }
    }

    async remove(id) {
        // Nothing references bookings, so a delete can't hit a foreign key.
        const { rowCount } = await this.db.query('DELETE FROM bookings WHERE id = $1', [id]);
        if (rowCount === 0) throw new NotFoundError('Booking', id);
    }

    async bookingPipeline(){
        const [pipeline, open] = await Promise.all([
            this.db.query(
            `SELECT status, count(*)::int as count, sum(contract_value) as amount 
            FROM bookings
            GROUP BY status`),

            this.db.query(
            `SELECT count(*)::int as count,
            sum(contract_value) as amount
            FROM bookings
            WHERE status IN ('Inquiry', 'Tentative Hold', 
            'Contract Sent', 'Deposit Received')`)]
            
        )
        return {
        // GROUP BY skips statuses with no bookings, so walk the full list and fill those in with 0.
        // REMEMBER: sum() over numeric arrives as a string, so Number() it.
        statuses: STATUS_TYPES.map((status) => {
            const row = pipeline.rows.find((r) => r.status === status);
            return { status, count: row ? row.count : 0, amount: row ? Number(row.amount) : 0 };
        }),
        open: { count: open.rows[0].count, amount: Number(open.rows[0].amount) },
        };
    }
}

// When the database rejects a save, respond with specific error.
function rethrowWriteError(err, input) {
    // Client or planner doesn't exist.
    if (err.code === '23503') {
        if (err.constraint === 'bookings_client_id_fkey') {
            throw new ValidationError(`Unknown client: ${input.clientId}`, 'clientId');
        }
        // Planner doesn't exist or belongs to a different client.
        throw new ValidationError(
            `Planner ${input.plannerId} does not exist or does not belong to client ${input.clientId}`,
            'plannerId',
        );
    }
    // Completed booking with no contract value (spec: 409).
    if (err.code === '23514' && err.constraint === 'bookings_check') {
        throw new ConflictError('Completed bookings need a contract value above 0');
    }
    throw err;
}
