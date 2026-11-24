-- Step 2: E1 - Persistent Index Management Engine
-- Demonstration JOIN queries and CRUD verification queries.

-- 1. JOIN: Properties with Owner, Location, Images, and Amenities
SELECT
    p.property_id,
    p.property_type,
    p.bhk_room_type,
    p.rent,
    po.owner_name,
    l.area,
    l.city,
    l.pincode,
    STRING_AGG(DISTINCT a.amenity_name, ', ' ORDER BY a.amenity_name) AS amenities,
    COUNT(DISTINCT pi.image_id) AS image_count
FROM property p
JOIN property_owner po ON po.owner_id = p.owner_id
JOIN location l ON l.location_id = p.location_id
LEFT JOIN property_amenity pa ON pa.property_id = p.property_id
LEFT JOIN amenity a ON a.amenity_id = pa.amenity_id
LEFT JOIN property_image pi ON pi.property_id = p.property_id
GROUP BY p.property_id, p.property_type, p.bhk_room_type, p.rent, po.owner_name, l.area, l.city, l.pincode
ORDER BY p.property_id;

-- 2. JOIN: Conversations with Property, Owner, Tenant, and Chat Messages
SELECT
    c.conversation_id,
    p.property_type,
    po.owner_name,
    t.tenant_name,
    cm.message_id,
    cm.sender_type,
    cm.message_text,
    cm.is_read,
    cm.timestamp
FROM conversation c
JOIN property p ON p.property_id = c.property_id
JOIN property_owner po ON po.owner_id = c.owner_id
JOIN tenant t ON t.tenant_id = c.tenant_id
JOIN chat_message cm ON cm.conversation_id = c.conversation_id
ORDER BY c.conversation_id, cm.message_id;
