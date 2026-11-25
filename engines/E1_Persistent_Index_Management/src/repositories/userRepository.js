import { query } from '../config/db.js';

export async function insertTenant({ tenant_name, email, phone }, client = null) {
  const res = await query(
    `INSERT INTO tenant (tenant_name, email, phone)
     VALUES ($1, $2, $3)
     RETURNING tenant_id, tenant_name, email, phone`,
    [tenant_name.trim(), email.trim().toLowerCase(), phone.trim()],
    client
  );
  return res.rows[0];
}

export async function findTenantById(tenantId, client = null) {
  const res = await query(
    `SELECT tenant_id, tenant_name, email, phone
     FROM tenant
     WHERE tenant_id = $1`,
    [tenantId],
    client
  );
  return res.rows[0] ?? null;
}

export async function findTenantByEmail(email, client = null) {
  const res = await query(
    `SELECT tenant_id, tenant_name, email, phone, 'TENANT' AS role
     FROM tenant
     WHERE LOWER(email) = $1`,
    [email.trim().toLowerCase()],
    client
  );
  return res.rows[0] ?? null;
}

export async function insertOwner(
  { owner_name, email, phone, contact_information },
  client = null
) {
  const res = await query(
    `INSERT INTO property_owner (owner_name, email, phone, contact_information)
     VALUES ($1, $2, $3, $4)
     RETURNING owner_id, owner_name, email, phone, contact_information`,
    [
      owner_name.trim(),
      email.trim().toLowerCase(),
      phone.trim(),
      contact_information?.trim() || null
    ],
    client
  );
  return res.rows[0];
}

export async function findOwnerById(ownerId, client = null) {
  const res = await query(
    `SELECT owner_id, owner_name, email, phone, contact_information
     FROM property_owner
     WHERE owner_id = $1`,
    [ownerId],
    client
  );
  return res.rows[0] ?? null;
}

export async function findOwnerByEmail(email, client = null) {
  const res = await query(
    `SELECT owner_id, owner_name, email, phone, contact_information, 'OWNER' AS role
     FROM property_owner
     WHERE LOWER(email) = $1`,
    [email.trim().toLowerCase()],
    client
  );
  return res.rows[0] ?? null;
}
