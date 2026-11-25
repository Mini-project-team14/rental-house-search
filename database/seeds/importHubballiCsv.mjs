import dns from 'node:dns';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Pool, buildPoolConfig } from '../../engines/E1_Persistent_Index_Management/src/config/db.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const CSV_PATH = path.resolve(__dirname, 'hubballi_dharwad_60.csv');

function parseCsvLine(line) {
  const fields = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      fields.push(current);
      current = '';
    } else {
      current += ch;
    }
  }
  fields.push(current);
  return fields;
}

function parseCsv(content) {
  const lines = content
    .split(/\r?\n/)
    .map((l) => l.trimEnd())
    .filter(Boolean);
  const headers = parseCsvLine(lines[0]);
  return lines.slice(1).map((line) => {
    const values = parseCsvLine(line);
    const row = {};
    headers.forEach((h, idx) => {
      row[h] = (values[idx] ?? '').trim();
    });
    return row;
  });
}

function toOwnerEmail(ownerName) {
  const slug = ownerName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '.')
    .replace(/^\.+|\.+$/g, '');
  return `${slug}.hd@example.com`;
}

function normalizePropertyType(rawType) {
  if (/pg/i.test(rawType || '')) {
    return 'PG';
  }
  return 'Rental House';
}

function normalizeAmenities(rawAmenities) {
  const tokens = String(rawAmenities || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  const normalized = new Set();
  for (const token of tokens) {
    normalized.add(token);
    if (/parking/i.test(token)) {
      normalized.add('Parking');
    }
  }
  return Array.from(normalized);
}

async function createPoolWithFallbackDns() {
  buildPoolConfig();
  const url = process.env.DATABASE_URL || '';
  const match = url.match(/@([^:/?]+)/);
  const host = match ? match[1] : process.env.DB_HOST;

  try {
    const pool = new Pool(buildPoolConfig());
    await pool.query('SELECT 1');
    return pool;
  } catch (err) {
    if (err.code !== 'ENOTFOUND' || !host) {
      throw err;
    }
    dns.setServers(['8.8.8.8', '1.1.1.1']);
    const addresses = await dns.promises.resolve4(host);
    return new Pool({
      host: addresses[0],
      port: Number(process.env.DB_PORT) || 5432,
      database: process.env.DB_NAME || 'neondb',
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      ssl: { rejectUnauthorized: false, servername: host }
    });
  }
}

async function main() {
  const csvRaw = fs.readFileSync(CSV_PATH, 'utf8');
  const rows = parseCsv(csvRaw);
  const pool = await createPoolWithFallbackDns();
  const client = await pool.connect();

  let ownersCreated = 0;
  let locationsCreated = 0;
  let propertiesInserted = 0;
  let propertiesSkipped = 0;
  let imagesInserted = 0;

  try {
    await client.query('BEGIN');

    // Resync sequences first to avoid conflicts with previously seeded explicit IDs
    for (const [table, pk] of [
      ['property_owner', 'owner_id'],
      ['location', 'location_id'],
      ['property', 'property_id'],
      ['property_image', 'image_id'],
      ['amenity', 'amenity_id']
    ]) {
      await client.query(
        `SELECT setval(pg_get_serial_sequence($1, $2), COALESCE((SELECT MAX(${pk}) FROM ${table}), 1))`,
        [table, pk]
      );
    }

    for (const row of rows) {
      const ownerEmail = toOwnerEmail(row.owner_name);
      const cleanPhone = String(row.owner_phone || '').slice(0, 20);
      const contactNotes = `${row.city} • ${row.availability || 'Available'}`;

      const existingOwner = await client.query(
        'SELECT owner_id FROM property_owner WHERE email = $1',
        [ownerEmail]
      );
      let ownerId;
      if (existingOwner.rows.length > 0) {
        ownerId = existingOwner.rows[0].owner_id;
      } else {
        const insOwner = await client.query(
          `INSERT INTO property_owner (owner_name, contact_information, phone, email)
           VALUES ($1, $2, $3, $4) RETURNING owner_id`,
          [row.owner_name, contactNotes, cleanPhone, ownerEmail]
        );
        ownerId = insOwner.rows[0].owner_id;
        ownersCreated++;
      }

      const existingLoc = await client.query(
        'SELECT location_id FROM location WHERE area = $1 AND city = $2 AND pincode = $3',
        [row.locality, row.city, row.pincode]
      );
      let locationId;
      if (existingLoc.rows.length > 0) {
        locationId = existingLoc.rows[0].location_id;
      } else {
        const insLoc = await client.query(
          `INSERT INTO location (area, city, pincode)
           VALUES ($1, $2, $3) RETURNING location_id`,
          [row.locality, row.city, row.pincode]
        );
        locationId = insLoc.rows[0].location_id;
        locationsCreated++;
      }

      const tag = `[${row.house_id}]`;
      const existingProp = await client.query(
        'SELECT property_id FROM property WHERE description LIKE $1',
        [`${tag}%`]
      );
      if (existingProp.rows.length > 0) {
        propertiesSkipped++;
        continue;
      }

      const mappedType = normalizePropertyType(row.property_type);
      const rawRent = Number(row.monthly_rent_inr);
      const rent = Number.isFinite(rawRent) && rawRent >= 0 ? rawRent : 0;
      const pricingNote =
        row.listing_type === 'Sale' && row.sale_price_lakhs
          ? `For Sale: ₹${row.sale_price_lakhs} Lakhs`
          : `Rent: ₹${rent}/mo • Deposit: ₹${row.security_deposit_inr || 0}`;

      const fullLocationText = `${row.landmark}, ${row.locality}, ${row.city} (${row.latitude}, ${row.longitude})`;
      const fullDescription = `${tag} ${row.title} (${row.property_type}, ${row.area_sqft} sq.ft, ${row.furnishing}, ${row.facing}-facing, ${row.preferred_tenants}, ${pricingNote}). ${row.description}`;

      const insProp = await client.query(
        `INSERT INTO property (owner_id, location_id, property_type, bhk_room_type, rent, location, description)
         VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING property_id`,
        [ownerId, locationId, mappedType, row.bhk, rent, fullLocationText, fullDescription]
      );
      const propertyId = insProp.rows[0].property_id;
      propertiesInserted++;

      const imagePairs = [
        [row.overall_image_url, `${row.house_id}_frontal.jpg`],
        [row.bedroom_image_url, `${row.house_id}_bedroom.jpg`],
        [row.bathroom_image_url, `${row.house_id}_bathroom.jpg`],
        [row.kitchen_image_url, `${row.house_id}_kitchen.jpg`]
      ].filter(([u]) => Boolean(u));

      for (const [imgUrl, imgName] of imagePairs) {
        await client.query(
          `INSERT INTO property_image (property_id, image_url, image_name) VALUES ($1, $2, $3)`,
          [propertyId, imgUrl, imgName]
        );
        imagesInserted++;
      }

      const amenities = normalizeAmenities(row.amenities);
      for (const amenityName of amenities) {
        await client.query(
          `INSERT INTO amenity (amenity_name, amenity_type) VALUES ($1, $2)
           ON CONFLICT (amenity_name) DO NOTHING`,
          [amenityName, /parking|power|water/i.test(amenityName) ? 'Utility' : 'Facility']
        );
        const amRes = await client.query(
          'SELECT amenity_id FROM amenity WHERE amenity_name = $1',
          [amenityName]
        );
        if (amRes.rows.length > 0) {
          await client.query(
            `INSERT INTO property_amenity (property_id, amenity_id) VALUES ($1, $2)
             ON CONFLICT (property_id, amenity_id) DO NOTHING`,
            [propertyId, amRes.rows[0].amenity_id]
          );
        }
      }
    }

    await client.query('COMMIT');

    const totals = await client.query(
      `SELECT
        (SELECT COUNT(*)::int FROM property_owner) AS owners,
        (SELECT COUNT(*)::int FROM location) AS locations,
        (SELECT COUNT(*)::int FROM property) AS properties,
        (SELECT COUNT(*)::int FROM property_image) AS images,
        (SELECT COUNT(*)::int FROM amenity) AS amenities,
        (SELECT COUNT(*)::int FROM property_amenity) AS prop_amenities`
    );

    console.log('IMPORT_SUMMARY:', {
      ownersCreated,
      locationsCreated,
      propertiesInserted,
      propertiesSkipped,
      imagesInserted,
      totals: totals.rows[0]
    });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('IMPORT_FAILED:', err.message);
    process.exitCode = 1;
  } finally {
    client.release();
    await pool.end();
  }
}

main();
