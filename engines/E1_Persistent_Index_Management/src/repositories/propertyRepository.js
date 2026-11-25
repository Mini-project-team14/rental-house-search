import { query } from '../config/db.js';

const UPDATABLE_COLUMNS = [
  'owner_id',
  'location_id',
  'property_type',
  'bhk_room_type',
  'rent',
  'location',
  'description'
];

const PROPERTY_JOIN_SELECT = `
  SELECT
    p.property_id,
    p.owner_id,
    p.location_id,
    p.property_type,
    p.bhk_room_type,
    p.rent,
    p.location,
    p.description,
    po.owner_name,
    po.contact_information AS owner_contact_information,
    po.phone AS owner_phone,
    po.email AS owner_email,
    l.area AS location_area,
    l.city AS location_city,
    l.pincode AS location_pincode
  FROM property p
  JOIN property_owner po ON po.owner_id = p.owner_id
  JOIN location l ON l.location_id = p.location_id
`;

/**
 * Formats a joined property row together with its images and amenities.
 */
function formatPropertyRecord(row, images = [], amenities = []) {
  return {
    property_id: row.property_id,
    owner_id: row.owner_id,
    location_id: row.location_id,
    property_type: row.property_type,
    bhk_room_type: row.bhk_room_type,
    rent: Number(row.rent),
    location: row.location,
    description: row.description,
    owner: {
      owner_id: row.owner_id,
      owner_name: row.owner_name,
      contact_information: row.owner_contact_information,
      phone: row.owner_phone,
      email: row.owner_email
    },
    location_details: {
      location_id: row.location_id,
      area: row.location_area,
      city: row.location_city,
      pincode: row.location_pincode
    },
    images,
    amenities
  };
}

/**
 * Attach images and amenities for a batch of property rows using only 2 extra queries.
 */
async function attachRelatedMediaAndAmenities(rows, client = null) {
  if (rows.length === 0) {
    return [];
  }

  const propertyIds = rows.map((row) => row.property_id);

  const imagesResult = await query(
    `SELECT image_id, property_id, image_url, image_name
     FROM property_image
     WHERE property_id = ANY($1::int[])
     ORDER BY image_id`,
    [propertyIds],
    client
  );

  const amenitiesResult = await query(
    `SELECT pa.property_id, a.amenity_id, a.amenity_name, a.amenity_type
     FROM property_amenity pa
     JOIN amenity a ON a.amenity_id = pa.amenity_id
     WHERE pa.property_id = ANY($1::int[])
     ORDER BY a.amenity_id`,
    [propertyIds],
    client
  );

  const imagesByProperty = new Map();
  for (const img of imagesResult.rows) {
    if (!imagesByProperty.has(img.property_id)) {
      imagesByProperty.set(img.property_id, []);
    }
    imagesByProperty.get(img.property_id).push({
      image_id: img.image_id,
      image_url: img.image_url,
      image_name: img.image_name
    });
  }

  const amenitiesByProperty = new Map();
  for (const am of amenitiesResult.rows) {
    if (!amenitiesByProperty.has(am.property_id)) {
      amenitiesByProperty.set(am.property_id, []);
    }
    amenitiesByProperty.get(am.property_id).push({
      amenity_id: am.amenity_id,
      amenity_name: am.amenity_name,
      amenity_type: am.amenity_type
    });
  }

  return rows.map((row) =>
    formatPropertyRecord(
      row,
      imagesByProperty.get(row.property_id) ?? [],
      amenitiesByProperty.get(row.property_id) ?? []
    )
  );
}

export async function ownerExists(ownerId, client = null) {
  const res = await query(
    'SELECT 1 FROM property_owner WHERE owner_id = $1',
    [ownerId],
    client
  );
  return res.rowCount > 0;
}

export async function locationExists(locationId, client = null) {
  const res = await query(
    'SELECT 1 FROM location WHERE location_id = $1',
    [locationId],
    client
  );
  return res.rowCount > 0;
}

export async function propertyExists(propertyId, client = null) {
  const res = await query(
    'SELECT 1 FROM property WHERE property_id = $1',
    [propertyId],
    client
  );
  return res.rowCount > 0;
}

export async function insertProperty(data, client = null) {
  const res = await query(
    `INSERT INTO property
       (owner_id, location_id, property_type, bhk_room_type, rent, location, description)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     RETURNING property_id, owner_id, location_id, property_type, bhk_room_type, rent, location, description`,
    [
      data.owner_id,
      data.location_id,
      data.property_type,
      data.bhk_room_type ?? null,
      data.rent,
      data.location ?? null,
      data.description ?? null
    ],
    client
  );
  return res.rows[0];
}

export async function insertPropertyImage(propertyId, image, client = null) {
  const res = await query(
    `INSERT INTO property_image (property_id, image_url, image_name)
     VALUES ($1, $2, $3)
     RETURNING image_id, property_id, image_url, image_name`,
    [propertyId, image.image_url, image.image_name ?? null],
    client
  );
  return res.rows[0];
}

export async function linkPropertyAmenity(propertyId, amenityId, client = null) {
  const res = await query(
    `INSERT INTO property_amenity (property_id, amenity_id)
     VALUES ($1, $2)
     ON CONFLICT (property_id, amenity_id) DO NOTHING
     RETURNING property_id, amenity_id`,
    [propertyId, amenityId],
    client
  );
  return res.rows[0] ?? { property_id: propertyId, amenity_id: amenityId };
}

export async function findPropertyById(propertyId, client = null) {
  const res = await query(
    `${PROPERTY_JOIN_SELECT}
     WHERE p.property_id = $1`,
    [propertyId],
    client
  );
  const enriched = await attachRelatedMediaAndAmenities(res.rows, client);
  return enriched[0] ?? null;
}

export async function findAllProperties(client = null) {
  const res = await query(
    `${PROPERTY_JOIN_SELECT}
     ORDER BY p.property_id`,
    [],
    client
  );
  return attachRelatedMediaAndAmenities(res.rows, client);
}

export async function findAllPropertyIds(client = null) {
  const res = await query(
    'SELECT property_id FROM property ORDER BY property_id',
    [],
    client
  );
  return res.rows.map((row) => row.property_id);
}

export async function findPropertiesByIds(propertyIds = [], client = null) {
  if (!Array.isArray(propertyIds) || propertyIds.length === 0) {
    return [];
  }
  const res = await query(
    `${PROPERTY_JOIN_SELECT}
     WHERE p.property_id = ANY($1::int[])
     ORDER BY p.property_id`,
    [propertyIds],
    client
  );
  return attachRelatedMediaAndAmenities(res.rows, client);
}

export async function findPropertiesByOwner(ownerId, client = null) {
  const res = await query(
    `${PROPERTY_JOIN_SELECT}
     WHERE p.owner_id = $1
     ORDER BY p.property_id`,
    [ownerId],
    client
  );
  return attachRelatedMediaAndAmenities(res.rows, client);
}

export async function updatePropertyById(propertyId, updates, client = null) {
  const setClauses = [];
  const values = [];
  let paramIndex = 1;

  for (const column of UPDATABLE_COLUMNS) {
    if (updates[column] !== undefined) {
      setClauses.push(`${column} = $${paramIndex}`);
      values.push(updates[column]);
      paramIndex += 1;
    }
  }

  if (setClauses.length === 0) {
    return null;
  }

  values.push(propertyId);

  const res = await query(
    `UPDATE property
     SET ${setClauses.join(', ')}
     WHERE property_id = $${paramIndex}
     RETURNING property_id, owner_id, location_id, property_type, bhk_room_type, rent, location, description`,
    values,
    client
  );

  return res.rows[0] ?? null;
}

export async function countDependentConversations(propertyId, client = null) {
  const res = await query(
    'SELECT COUNT(*)::int AS count FROM conversation WHERE property_id = $1',
    [propertyId],
    client
  );
  return res.rows[0].count;
}

export async function deletePropertyById(propertyId, client = null) {
  const res = await query(
    `DELETE FROM property
     WHERE property_id = $1
     RETURNING property_id, owner_id, location_id, property_type`,
    [propertyId],
    client
  );
  return res.rows[0] ?? null;
}
