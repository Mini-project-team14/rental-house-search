import assert from 'node:assert/strict';
import { test, before, after } from 'node:test';
import http from 'node:http';
import app from '../src/app.js';
import * as propertyService from '../src/services/propertyService.js';
import { NotFoundError } from '../../E1_Persistent_Index_Management/src/services/propertyService.js';

let server;
let baseUrl;

// In-memory mock data to isolate property tests and never corrupt database
const mockProperties = [
  {
    property_id: 1,
    owner_id: 1,
    location_id: 1,
    property_type: 'Rental House',
    bhk_room_type: '2 BHK',
    rent: 18000,
    location: '12th Cross, Indiranagar',
    description: 'Spacious 2BHK',
    owner: { owner_id: 1, owner_name: 'Owner One', email: 'owner1@example.com' },
    location_details: { location_id: 1, area: 'Indiranagar', city: 'Bengaluru', pincode: '560038' },
    images: [],
    amenities: []
  }
];

let nextMockPropertyId = 2;

const mockPropertyService = {
  async getAllProperties() {
    return [...mockProperties];
  },
  async getPropertyById(id) {
    const found = mockProperties.find((p) => p.property_id === Number(id));
    if (!found) throw new NotFoundError(`Property with property_id=${id} was not found.`);
    return found;
  },
  async getPropertiesByOwner(ownerId) {
    return mockProperties.filter((p) => p.owner_id === Number(ownerId));
  },
  async createProperty(input) {
    const newProp = {
      property_id: nextMockPropertyId++,
      ...input,
      images: input.images || [],
      amenities: input.amenity_ids || []
    };
    mockProperties.push(newProp);
    return newProp;
  },
  async updateProperty(id, input) {
    const prop = await this.getPropertyById(id);
    Object.assign(prop, input);
    return prop;
  },
  async deleteProperty(id) {
    const index = mockProperties.findIndex((p) => p.property_id === Number(id));
    if (index === -1) throw new NotFoundError(`Property with property_id=${id} was not found.`);
    const deleted = mockProperties.splice(index, 1)[0];
    return { deleted: true, property: deleted };
  },
  async addPropertyImages(id, images) {
    const prop = await this.getPropertyById(id);
    prop.images.push(...images);
    return images;
  },
  async addPropertyAmenities(id, amenityIds) {
    const prop = await this.getPropertyById(id);
    prop.amenities.push(...amenityIds);
    return amenityIds;
  }
};

before(async () => {
  propertyService.setPropertyServiceImpl(mockPropertyService);
  await new Promise((resolve) => {
    server = http.createServer(app).listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      baseUrl = `http://127.0.0.1:${port}`;
      resolve();
    });
  });
});

after(async () => {
  propertyService.resetPropertyServiceImpl();
  await new Promise((resolve) => server.close(resolve));
});

test('B1. Property Routes: GET /api/properties returns list of properties', async () => {
  const res = await fetch(`${baseUrl}/api/properties`);
  assert.equal(res.status, 200);

  const body = await res.json();
  assert.equal(body.success, true);
  assert.ok(Array.isArray(body.data));
  assert.equal(body.data.length, 1);
  assert.equal(body.data[0].property_id, 1);
});

test('B2. Property Routes: GET /api/properties/:id returns single property by ID', async () => {
  const res = await fetch(`${baseUrl}/api/properties/1`);
  assert.equal(res.status, 200);

  const body = await res.json();
  assert.equal(body.success, true);
  assert.equal(body.data.property_id, 1);
  assert.equal(body.data.property_type, 'Rental House');
});

test('B3. Property Routes: GET /api/properties/:id returns 404 for non-existent property', async () => {
  const res = await fetch(`${baseUrl}/api/properties/9999`);
  assert.equal(res.status, 404);

  const body = await res.json();
  assert.equal(body.success, false);
  assert.equal(body.error.code, 'NOT_FOUND');
});

test('B4. Property Routes: GET /api/properties/:id returns 400 for invalid ID format', async () => {
  const res = await fetch(`${baseUrl}/api/properties/not-a-number`);
  assert.equal(res.status, 400);

  const body = await res.json();
  assert.equal(body.success, false);
  assert.equal(body.error.code, 'VALIDATION_ERROR');
});

test('B5. Property Routes: POST /api/properties creates valid property', async () => {
  const payload = {
    owner_id: 1,
    location_id: 1,
    property_type: 'PG Accommodation',
    bhk_room_type: 'Single Room',
    rent: 9500,
    location: 'Near Metro Station',
    description: 'Clean PG with Wi-Fi and food',
    images: [{ image_url: 'http://example.com/pg1.jpg' }],
    amenity_ids: [1, 2]
  };

  const res = await fetch(`${baseUrl}/api/properties`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });

  assert.equal(res.status, 201);
  const body = await res.json();
  assert.equal(body.success, true);
  assert.equal(body.data.property_type, 'PG Accommodation');
  assert.equal(body.data.rent, 9500);
});

test('B6. Property Routes: POST /api/properties rejects missing required fields (rent, owner_id)', async () => {
  const payload = {
    location_id: 1,
    property_type: 'Rental House'
    // missing owner_id and rent
  };

  const res = await fetch(`${baseUrl}/api/properties`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });

  assert.equal(res.status, 400);
  const body = await res.json();
  assert.equal(body.success, false);
  assert.equal(body.error.code, 'VALIDATION_ERROR');
  assert.ok(body.error.details.some((d) => d.field === 'owner_id'));
  assert.ok(body.error.details.some((d) => d.field === 'rent'));
});

test('B7. Property Routes: POST /api/properties rejects negative rent value', async () => {
  const payload = {
    owner_id: 1,
    location_id: 1,
    property_type: 'Rental House',
    rent: -500
  };

  const res = await fetch(`${baseUrl}/api/properties`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });

  assert.equal(res.status, 400);
  const body = await res.json();
  assert.equal(body.success, false);
  assert.equal(body.error.code, 'VALIDATION_ERROR');
  assert.ok(body.error.details.some((d) => d.field === 'rent'));
});

test('B8. Property Routes: PUT /api/properties/:id updates property attributes', async () => {
  const res = await fetch(`${baseUrl}/api/properties/1`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ rent: 19500, description: 'Updated Indiranagar 2BHK' })
  });

  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.success, true);
  assert.equal(body.data.rent, 19500);
  assert.equal(body.data.description, 'Updated Indiranagar 2BHK');
});

test('B9. Property Routes: PUT /api/properties/:id rejects empty payload', async () => {
  const res = await fetch(`${baseUrl}/api/properties/1`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({})
  });

  assert.equal(res.status, 400);
  const body = await res.json();
  assert.equal(body.success, false);
  assert.equal(body.error.code, 'VALIDATION_ERROR');
});

test('B10. Property Routes: DELETE /api/properties/:id removes property', async () => {
  const res = await fetch(`${baseUrl}/api/properties/1`, {
    method: 'DELETE'
  });

  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.success, true);
  assert.equal(body.data.deleted, true);
});

test('B11. Property Routes: PATCH /api/properties/:id updates partial attributes', async () => {
  const createRes = await fetch(`${baseUrl}/api/properties`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      owner_id: 1,
      location_id: 1,
      property_type: 'Rental House',
      bhk_room_type: '2 BHK',
      rent: 16000,
      description: 'Before PATCH'
    })
  });
  assert.equal(createRes.status, 201);
  const created = await createRes.json();

  const patchRes = await fetch(`${baseUrl}/api/properties/${created.data.property_id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ rent: 17500 })
  });
  assert.equal(patchRes.status, 200);
  const patched = await patchRes.json();
  assert.equal(patched.data.rent, 17500);
  assert.equal(patched.data.description, 'Before PATCH');
});

test('B12. Property Routes: GET /api/properties rejects invalid owner_id query param', async () => {
  for (const invalid of ['abc', '0', '-2']) {
    const res = await fetch(`${baseUrl}/api/properties?owner_id=${invalid}`);
    assert.equal(res.status, 400);
    const body = await res.json();
    assert.equal(body.success, false);
    assert.equal(body.error.code, 'VALIDATION_ERROR');
  }
});
