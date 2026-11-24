-- Step 2: E1 - Persistent Index Management Engine
-- Primary Keys and Foreign Keys for all 9 approved entities and relationships.

-- ============================================================================
-- 1. PRIMARY KEYS
-- ============================================================================

ALTER TABLE property_owner
    ADD CONSTRAINT pk_property_owner PRIMARY KEY (owner_id);

ALTER TABLE location
    ADD CONSTRAINT pk_location PRIMARY KEY (location_id);

ALTER TABLE property
    ADD CONSTRAINT pk_property PRIMARY KEY (property_id);

ALTER TABLE property_image
    ADD CONSTRAINT pk_property_image PRIMARY KEY (image_id);

ALTER TABLE amenity
    ADD CONSTRAINT pk_amenity PRIMARY KEY (amenity_id);

ALTER TABLE property_amenity
    ADD CONSTRAINT pk_property_amenity PRIMARY KEY (property_id, amenity_id);

ALTER TABLE tenant
    ADD CONSTRAINT pk_tenant PRIMARY KEY (tenant_id);

ALTER TABLE conversation
    ADD CONSTRAINT pk_conversation PRIMARY KEY (conversation_id);

ALTER TABLE chat_message
    ADD CONSTRAINT pk_chat_message PRIMARY KEY (message_id);

-- ============================================================================
-- 2. FOREIGN KEYS (APPROVED ER RELATIONSHIPS)
-- ============================================================================

-- Relationship 1: PROPERTY_OWNER LISTS PROPERTY
ALTER TABLE property
    ADD CONSTRAINT fk_property_owner
    FOREIGN KEY (owner_id) REFERENCES property_owner (owner_id)
    ON UPDATE CASCADE ON DELETE RESTRICT;

-- Relationship 2: PROPERTY LOCATED_IN LOCATION
ALTER TABLE property
    ADD CONSTRAINT fk_property_location
    FOREIGN KEY (location_id) REFERENCES location (location_id)
    ON UPDATE CASCADE ON DELETE RESTRICT;

-- Relationship 3: PROPERTY HAS PROPERTY_IMAGE
ALTER TABLE property_image
    ADD CONSTRAINT fk_property_image_property
    FOREIGN KEY (property_id) REFERENCES property (property_id)
    ON UPDATE CASCADE ON DELETE CASCADE;

-- Relationship 4 (confirmed): PROPERTY HAS PROPERTY_AMENITY
ALTER TABLE property_amenity
    ADD CONSTRAINT fk_property_amenity_property
    FOREIGN KEY (property_id) REFERENCES property (property_id)
    ON UPDATE CASCADE ON DELETE CASCADE;

-- Relationship 5: PROPERTY_AMENITY REFERENCES_TO AMENITY
ALTER TABLE property_amenity
    ADD CONSTRAINT fk_property_amenity_amenity
    FOREIGN KEY (amenity_id) REFERENCES amenity (amenity_id)
    ON UPDATE CASCADE ON DELETE RESTRICT;

-- Relationship 6: PROPERTY ABOUT CONVERSATION
ALTER TABLE conversation
    ADD CONSTRAINT fk_conversation_property
    FOREIGN KEY (property_id) REFERENCES property (property_id)
    ON UPDATE CASCADE ON DELETE RESTRICT;

-- Relationship 7: PROPERTY_OWNER RECEIVES CONVERSATION
ALTER TABLE conversation
    ADD CONSTRAINT fk_conversation_owner
    FOREIGN KEY (owner_id) REFERENCES property_owner (owner_id)
    ON UPDATE CASCADE ON DELETE RESTRICT;

-- Relationship 8: TENANT STARTS CONVERSATION
ALTER TABLE conversation
    ADD CONSTRAINT fk_conversation_tenant
    FOREIGN KEY (tenant_id) REFERENCES tenant (tenant_id)
    ON UPDATE CASCADE ON DELETE RESTRICT;

-- Relationship 9: CONVERSATION CONTAINS CHAT_MESSAGE
ALTER TABLE chat_message
    ADD CONSTRAINT fk_chat_message_conversation
    FOREIGN KEY (conversation_id) REFERENCES conversation (conversation_id)
    ON UPDATE CASCADE ON DELETE CASCADE;
