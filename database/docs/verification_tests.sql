-- Step 2: E1 - Persistent Index Management Engine
-- Automated Verification Tests: CRUD + Primary Key + Foreign Key + Check + Referential Integrity.

-- 1. Valid CRUD Test (INSERT -> SELECT -> UPDATE -> DELETE)
INSERT INTO property_owner (owner_id, owner_name, contact_information, phone, email)
VALUES (99, 'Temp Test Owner', 'Test Contact', '9000000099', 'temp.test@example.com');

SELECT owner_id, owner_name, email FROM property_owner WHERE owner_id = 99;

UPDATE property_owner SET owner_name = 'Temp Test Owner Updated' WHERE owner_id = 99;

SELECT owner_id, owner_name FROM property_owner WHERE owner_id = 99;

DELETE FROM property_owner WHERE owner_id = 99;

-- 2. Constraint & Referential Integrity Rejection Tests
DO $$
BEGIN
    -- Test A: Duplicate Primary Key
    BEGIN
        INSERT INTO property_owner (owner_id, owner_name, phone, email)
        VALUES (1, 'Duplicate PK', '9999999999', 'dup.pk@example.com');
        RAISE EXCEPTION 'FAILED: Duplicate primary key was allowed';
    EXCEPTION WHEN unique_violation THEN
        RAISE NOTICE 'PASS [Duplicate PK rejected]: %', SQLERRM;
    END;

    -- Test B: Invalid Foreign Key
    BEGIN
        INSERT INTO property (property_id, owner_id, location_id, property_type, rent)
        VALUES (99, 9999, 1, 'Rental House', 10000.00);
        RAISE EXCEPTION 'FAILED: Invalid foreign key was allowed';
    EXCEPTION WHEN foreign_key_violation THEN
        RAISE NOTICE 'PASS [Invalid FK rejected]: %', SQLERRM;
    END;

    -- Test C: Duplicate UNIQUE email
    BEGIN
        INSERT INTO tenant (tenant_id, tenant_name, email, phone)
        VALUES (99, 'Dup Email Tenant', 'aarav.demo@example.com', '9888888888');
        RAISE EXCEPTION 'FAILED: Duplicate email was allowed';
    EXCEPTION WHEN unique_violation THEN
        RAISE NOTICE 'PASS [Duplicate email rejected]: %', SQLERRM;
    END;

    -- Test D: CHECK constraint on negative rent
    BEGIN
        INSERT INTO property (property_id, owner_id, location_id, property_type, rent)
        VALUES (99, 1, 1, 'PG', -500.00);
        RAISE EXCEPTION 'FAILED: Negative rent was allowed';
    EXCEPTION WHEN check_violation THEN
        RAISE NOTICE 'PASS [Negative rent rejected]: %', SQLERRM;
    END;

    -- Test E: CHECK constraint on sender_type
    BEGIN
        INSERT INTO chat_message (message_id, conversation_id, message_text, sender_type)
        VALUES (99, 1, 'Invalid sender test', 'ADMIN');
        RAISE EXCEPTION 'FAILED: Invalid sender_type was allowed';
    EXCEPTION WHEN check_violation THEN
        RAISE NOTICE 'PASS [Invalid sender_type rejected]: %', SQLERRM;
    END;

    -- Test F: ON DELETE RESTRICT referential integrity
    BEGIN
        DELETE FROM property_owner WHERE owner_id = 1;
        RAISE EXCEPTION 'FAILED: Deleting referenced owner was allowed';
    EXCEPTION WHEN foreign_key_violation OR restrict_violation THEN
        RAISE NOTICE 'PASS [Referential integrity ON DELETE RESTRICT enforced]: %', SQLERRM;
    END;
END $$;
