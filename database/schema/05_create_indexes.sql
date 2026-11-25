-- Step 4: E1 - Persistent Index Management Engine
-- Approved PostgreSQL B-tree Indexes for Property Search and E1 CRUD Lookups.
-- Does not alter Primary Keys, Foreign Keys, or the approved ER diagram.

-- 1. Foreign-key and location JOIN index on property(location_id)
CREATE INDEX IF NOT EXISTS idx_property_location_id
    ON property USING btree (location_id);

-- 2. City search index on location(city)
-- (Avoids redundancy with uq_location_area_city_pincode which leads with area)
CREATE INDEX IF NOT EXISTS idx_location_city
    ON location USING btree (city);

-- 3. Pincode search index on location(pincode)
CREATE INDEX IF NOT EXISTS idx_location_pincode
    ON location USING btree (pincode);

-- 4. Rent range filtering and sorting index on property(rent)
CREATE INDEX IF NOT EXISTS idx_property_rent
    ON property USING btree (rent);

-- 5. Property type equality filtering index on property(property_type)
CREATE INDEX IF NOT EXISTS idx_property_property_type
    ON property USING btree (property_type);

-- 6. BHK / room type filtering index on property(bhk_room_type)
CREATE INDEX IF NOT EXISTS idx_property_bhk_room_type
    ON property USING btree (bhk_room_type);

-- 7. Reverse-lookup index on property_amenity(amenity_id)
-- (pk_property_amenity is (property_id, amenity_id), so amenity_id lookups need this index)
CREATE INDEX IF NOT EXISTS idx_property_amenity_amenity_id
    ON property_amenity USING btree (amenity_id);

-- 8. Owner lookup index on property(owner_id) for getPropertiesByOwner and FK checks
CREATE INDEX IF NOT EXISTS idx_property_owner_id
    ON property USING btree (owner_id);

-- 9. Property image lookup index on property_image(property_id) for E1 batch joins
CREATE INDEX IF NOT EXISTS idx_property_image_property_id
    ON property_image USING btree (property_id);
