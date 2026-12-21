import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { pool } from '../lib/db.js';
import { trimText, normalizeIndustry, normalizeClientType, 
  normalizeAnnualEventBudget, normalizePhoneNumber, 
  normalizeEmail, normalizeStatus, normalizeEventDate } from '../lib/normalize.js';

// ----------------------------READ ALL THE FILES----------------------------------
const DATA_DIR = join(import.meta.dirname, '..', 'data'); 

export async function loadJson(filename) {
  const text = await readFile(join(DATA_DIR, filename), 'utf-8');
  return JSON.parse(text);
}

export async function loadAll() {
  const [clients, planners, bookings] = await Promise.all([
    // run these promises in parallel and await the results
    loadJson('clients.json'),
    loadJson('planners.json'),
    loadJson('bookings.json'),
    
  ]);
  return { clients, planners, bookings };
}
// --------------------------------------------------------------------------------

const {clients, planners, bookings} = await loadAll();

const clientAccepted = []
const clientRejected = []
const keptIdByName = new Map();   
const mergedInto   = new Map();

for (const client of clients){
  const name = trimText(client.name)
  if (name === null){
    clientRejected.push({id:client.id, reason:'missing_field'});
    continue;
  }

  const key = name.toLowerCase();
  if (keptIdByName.has(key)){
    mergedInto.set(client.id, keptIdByName.get(key));
    continue;
  }
  keptIdByName.set(key,client.id)

  clientAccepted.push({
    id: client.id,
    name,
    industry: normalizeIndustry(client.industry),
    type: normalizeClientType(client.type),
    website: trimText(client.website),
    phone: normalizePhoneNumber(client.phone),
    annualEventBudget: normalizeAnnualEventBudget(client.annualEventBudget)
  })

}



const plannerAccepted=[]
const plannerRejected=[]
const keptEmails = new Set()
const keptClientIdsSet = new Set(clientAccepted.map((c) => c.id));

for (const planner of planners){
  const firstName = trimText(planner.firstName)
  const lastName = trimText(planner.lastName)
  if(firstName === null || lastName === null){
    plannerRejected.push({id:planner.id,reason:"missing_field"});
    continue;
  }
  const keptClientId = mergedInto.get(planner.clientId) ?? planner.clientId;
  
  if(!keptClientIdsSet.has(keptClientId)){
    plannerRejected.push({id:planner.id, reason:"unknown_client"});
    continue;
  }

  const email = normalizeEmail(planner.email);

  if (email !== null){
    if(keptEmails.has(email)){
      plannerRejected.push({id:planner.id, reason:"duplicate_email"});
      continue;
    }
    keptEmails.add(email)
  }
  

  plannerAccepted.push({
    id: planner.id,
    clientId: keptClientId,
    firstName: firstName,
    lastName: lastName,
    email:email,
    phone: normalizePhoneNumber(planner.phone),
    title: trimText(planner.title)
  })
}


const bookingAccepted = []
const bookingRejected = []
const keptPlannersById = new Map(plannerAccepted.map((p) => [p.id, p]));
let plannersCleared = 0
for (const booking of bookings){
  const name = trimText(booking.name)
  const status = normalizeStatus(booking.status)
  const date = normalizeEventDate(booking.eventDate)
  if (name === null || trimText(booking.status) === null || booking.contractValue == null || date === null){
    bookingRejected.push({id:booking.id, reason: 'missing_field'});
    continue;
  }
  const keptClientId = mergedInto.get(booking.clientId) ?? booking.clientId

  if (!keptClientIdsSet.has(keptClientId)){
    bookingRejected.push({id:booking.id, reason: 'unknown_client'});
    continue;
  }

  if (status===null){
    bookingRejected.push({id:booking.id, reason: 'invalid_status'})
    continue;
  }

  const contractValue = normalizeAnnualEventBudget(booking.contractValue)
  if(contractValue < 0){
    bookingRejected.push({id:booking.id, reason: 'negative_amount'})
    continue;
  }
  if(contractValue === 0 && status === 'Completed'){
    bookingRejected.push({id:booking.id, reason: 'completed_zero'})
    continue;
  }
  if (contractValue === null) {
    bookingRejected.push({ id: booking.id, reason: 'missing_field' });
    continue;
  }

  let plannerId = booking.plannerId ?? null;
  if (plannerId !== null) {
    const planner = keptPlannersById.get(plannerId);
    if (!planner || planner.clientId !== keptClientId) {
      plannerId = null;
      plannersCleared++;
    }
  }

  bookingAccepted.push({
    id: booking.id,
    clientId: keptClientId,
    plannerId: plannerId,
    name: name,
    status: status,
    contractValue,
    eventDate: date
  })

}






// ------------------------------------------------INSERTS INTO TABLES IN DATABASES--------------------------------------------
const db = await pool.connect()
try{
  await db.query("BEGIN")
  await db.query('DELETE FROM bookings');
  await db.query('DELETE FROM planners');
  await db.query('DELETE FROM clients');
  for (const client of clientAccepted){
    await db.query(`INSERT INTO clients(id, name, industry, type, website, phone, annual_event_budget)
    VALUES($1,$2,$3,$4,$5,$6,$7)`,
    [client.id, client.name, client.industry, client.type, client.website, client.phone, client.annualEventBudget])
  }
  for (const planner of plannerAccepted){
    await db.query(`INSERT INTO planners(id, client_id, first_name, last_name, email, phone, title)
      VALUES($1,$2,$3,$4,$5,$6,$7)`,
    [planner.id, planner.clientId, planner.firstName, planner.lastName, planner.email, planner.phone, planner.title])
  }
  for (const booking of bookingAccepted){
    await db.query(`INSERT INTO bookings(id, client_id, planner_id, name, status, contract_value, event_date)
      VALUES($1,$2,$3,$4,$5,$6,$7)`,
    [booking.id, booking.clientId, booking.plannerId, booking.name, booking.status, booking.contractValue, booking.eventDate]
    )
  }

  await db.query("COMMIT")
  console.log(`clients:   ${clients.length} read, ${clientAccepted.length} loaded, ${mergedInto.size} merged`);
  console.log(`planners: ${planners.length} read, ${plannerAccepted.length} loaded, ${plannerRejected.length} rejected (missing_field ${plannerRejected.filter((p)=>p.reason === 'missing_field').length}, unknown_client ${plannerRejected.filter((p)=>p.reason === 'unknown_client').length}, duplicate_email ${plannerRejected.filter((p)=>p.reason === 'duplicate_email').length})`)
  console.log(`bookings: ${bookings.length} read, ${bookingAccepted.length} loaded, ${bookingRejected.length} rejected (missing_field ${bookingRejected.filter((p)=>p.reason === 'missing_field').length}, unknown_client ${bookingRejected.filter((p)=>p.reason === 'unknown_client').length}, invalid_status ${bookingRejected.filter((p)=>p.reason === 'invalid_status').length}, negative_amount ${bookingRejected.filter((p)=>p.reason === 'negative_amount').length})\n ${plannersCleared} planners cleared `)

}catch(err){
  await db.query("ROLLBACK")
  console.error("Seed failed, nothing was changed:", err.message );
  process.exitCode = 1

}finally{
  db.release()
  await pool.end()
}
// ------------------------------------------------------------------------------------------------------------------------------------

