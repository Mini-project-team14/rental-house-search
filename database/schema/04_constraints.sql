-- Step 2: E1 - Persistent Index Management Engine
-- Constraints and Validation Rules

-- Unique email constraints for owners and tenants
ALTER TABLE property_owner
    ADD CONSTRAINT uq_property_owner_email UNIQUE (email);

ALTER TABLE tenant
    ADD CONSTRAINT uq_tenant_email UNIQUE (email);

-- Prevent duplicate amenity names
ALTER TABLE amenity
    ADD CONSTRAINT uq_amenity_name UNIQUE (amenity_name);

-- Prevent duplicate location entries for same area, city, pincode
ALTER TABLE location
    ADD CONSTRAINT uq_location_area_city_pincode UNIQUE (area, city, pincode);

-- Non-negative rent validation
ALTER TABLE property
    ADD CONSTRAINT chk_property_rent_non_negative CHECK (rent >= 0);

-- Valid sender_type values for chat messages
ALTER TABLE chat_message
    ADD CONSTRAINT chk_chat_message_sender_type CHECK (sender_type IN ('OWNER', 'TENANT'));

-- Non-empty message text
ALTER TABLE chat_message
    ADD CONSTRAINT chk_chat_message_not_blank CHECK (LENGTH(TRIM(message_text)) > 0);
