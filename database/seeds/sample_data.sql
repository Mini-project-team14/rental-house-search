-- Step 2: E1 - Persistent Index Management Engine
-- Demonstration Sample Data (Synthetic records strictly for testing schema & relationships).
-- Do NOT treat these records as real rental-market listings.

BEGIN;

-- 1. Property Owners
INSERT INTO property_owner (owner_id, owner_name, contact_information, phone, email) VALUES
    (1, 'Ramesh Kulkarni', 'Available 9 AM - 8 PM', '9876543210', 'ramesh.demo@example.com'),
    (2, 'Sunita Deshmukh', 'WhatsApp preferred', '9822011223', 'sunita.demo@example.com');

-- 2. Locations
INSERT INTO location (location_id, area, city, pincode) VALUES
    (1, 'BTM Layout', 'Bengaluru', '560076'),
    (2, 'Kothrud', 'Pune', '411038');

-- 3. Properties (Rental Houses and PG properties)
INSERT INTO property (property_id, owner_id, location_id, property_type, bhk_room_type, rent, location, description) VALUES
    (1, 1, 1, 'Rental House', '2 BHK', 18000.00, 'Near Udupi Garden Signal, BTM Layout', 'Demo 2 BHK semi-furnished rental house near bus stop'),
    (2, 2, 2, 'PG', 'Double Sharing', 7500.00, 'Paud Road, Kothrud', 'Demo PG accommodation with twin sharing room');

-- 4. Property Images
INSERT INTO property_image (image_id, property_id, image_url, image_name) VALUES
    (1, 1, 'https://example.com/demo/house-btm-living.jpg', 'living_room.jpg'),
    (2, 1, 'https://example.com/demo/house-btm-kitchen.jpg', 'kitchen.jpg'),
    (3, 2, 'https://example.com/demo/pg-kothrud-room.jpg', 'pg_double_sharing.jpg');

-- 5. Amenities
INSERT INTO amenity (amenity_id, amenity_name, amenity_type) VALUES
    (1, 'Wi-Fi', 'Connectivity'),
    (2, 'Parking', 'Utility'),
    (3, 'Meals Included', 'Food');

-- 6. Property-Amenity Links
INSERT INTO property_amenity (property_id, amenity_id) VALUES
    (1, 1),
    (1, 2),
    (2, 1),
    (2, 3);

-- 7. Tenants
INSERT INTO tenant (tenant_id, tenant_name, email, phone) VALUES
    (1, 'Aarav Sharma', 'aarav.demo@example.com', '9900112233'),
    (2, 'Priya Nair', 'priya.demo@example.com', '9911223344');

-- 8. Conversations
INSERT INTO conversation (conversation_id, property_id, owner_id, tenant_id, created_at) VALUES
    (1, 1, 1, 1, '2026-11-24 10:00:00'),
    (2, 2, 2, 2, '2026-11-24 11:30:00');

-- 9. Chat Messages
INSERT INTO chat_message (message_id, conversation_id, message_text, timestamp, sender_type, is_read) VALUES
    (1, 1, 'Hello, is this 2 BHK rental house available from next month?', '2026-11-24 10:01:00', 'TENANT', TRUE),
    (2, 1, 'Yes, it is available for family or working professionals.', '2026-11-24 10:05:00', 'OWNER', FALSE),
    (3, 2, 'Does the PG rent include breakfast and dinner?', '2026-11-24 11:31:00', 'TENANT', FALSE);

-- Sync identity sequences after explicit IDs
SELECT setval(pg_get_serial_sequence('property_owner', 'owner_id'), COALESCE(MAX(owner_id), 1)) FROM property_owner;
SELECT setval(pg_get_serial_sequence('location', 'location_id'), COALESCE(MAX(location_id), 1)) FROM location;
SELECT setval(pg_get_serial_sequence('property', 'property_id'), COALESCE(MAX(property_id), 1)) FROM property;
SELECT setval(pg_get_serial_sequence('property_image', 'image_id'), COALESCE(MAX(image_id), 1)) FROM property_image;
SELECT setval(pg_get_serial_sequence('amenity', 'amenity_id'), COALESCE(MAX(amenity_id), 1)) FROM amenity;
SELECT setval(pg_get_serial_sequence('tenant', 'tenant_id'), COALESCE(MAX(tenant_id), 1)) FROM tenant;
SELECT setval(pg_get_serial_sequence('conversation', 'conversation_id'), COALESCE(MAX(conversation_id), 1)) FROM conversation;
SELECT setval(pg_get_serial_sequence('chat_message', 'message_id'), COALESCE(MAX(message_id), 1)) FROM chat_message;

COMMIT;
