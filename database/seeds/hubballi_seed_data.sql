-- Hubballi (Hubli) & Nearby Locations Seed Dataset
-- Inserts 10 property owners near Hubballi, 10 Hubballi/Dharwad locations,
-- 10 properties (Rental Houses & PGs), 2-3 high-resolution images per property,
-- amenities & links, and 2 tenant users.

BEGIN;

-- 1. 10 Property Owners near Hubballi (Hubli)
INSERT INTO property_owner (owner_id, owner_name, contact_information, phone, email) VALUES
    (11, 'Basavaraj Patil', 'Available 9 AM - 8 PM • Vidyanagar', '9448123401', 'basavaraj.vidyanagar@example.com'),
    (12, 'Mallikarjun Hiremath', 'Call or WhatsApp • Keshwapur', '9448123402', 'mallikarjun.keshwapur@example.com'),
    (13, 'Savita Deshpande', 'Available 10 AM - 7 PM • Deshpande Nagar', '9448123403', 'savita.deshpandenagar@example.com'),
    (14, 'Gururaj Kulkarni', 'Direct Site Visits Welcome • Gokul Road', '9448123404', 'gururaj.gokulroad@example.com'),
    (15, 'Veena Angadi', 'Students & Working Professionals • Shirur Park', '9448123405', 'veena.shirurpark@example.com'),
    (16, 'Shivanand Shettar', 'Available 8 AM - 9 PM • Navanagar', '9448123406', 'shivanand.navanagar@example.com'),
    (17, 'Lakshmi Joshi', 'WhatsApp Preferred • Unkal Cross', '9448123407', 'lakshmi.unkal@example.com'),
    (18, 'Prashant Kalburgi', 'Evening Visits 5 PM - 8 PM • Kusugal Road', '9448123408', 'prashant.kusugal@example.com'),
    (19, 'Anand Mugali', 'Available 9 AM - 8 PM • Akshay Park', '9448123409', 'anand.akshaypark@example.com'),
    (20, 'Deepa Nadkarni', 'Verified Host • Sattur Campus Belt', '9448123410', 'deepa.sattur@example.com')
ON CONFLICT (owner_id) DO NOTHING;

-- 2. 10 Locations in and near Hubballi (Hubli)
INSERT INTO location (location_id, area, city, pincode) VALUES
    (11, 'Vidyanagar', 'Hubballi', '580021'),
    (12, 'Keshwapur', 'Hubballi', '580023'),
    (13, 'Deshpande Nagar', 'Hubballi', '580029'),
    (14, 'Gokul Road', 'Hubballi', '580030'),
    (15, 'Shirur Park', 'Hubballi', '580021'),
    (16, 'Navanagar', 'Hubballi', '580025'),
    (17, 'Unkal Cross', 'Hubballi', '580031'),
    (18, 'Kusugal Road', 'Hubballi', '580023'),
    (19, 'Akshay Park', 'Hubballi', '580030'),
    (20, 'Sattur', 'Hubballi-Dharwad', '580009')
ON CONFLICT (location_id) DO NOTHING;

-- 3. 10 Houses / PG Properties in Hubballi (Hubli)
INSERT INTO property (property_id, owner_id, location_id, property_type, bhk_room_type, rent, location, description) VALUES
    (11, 11, 11, 'Rental House', '3 BHK', 24000.00, 'Near KLE Technological University (BVB), Vidyanagar, Hubballi (Hubli)', 'Luxury 3 BHK contemporary independent villa house with covered car porch, modular kitchen, and warm ambient architectural lighting near Vidyanagar Hubli.'),
    (12, 12, 12, 'Rental House', '2 BHK', 16500.00, 'Beside Ramesh Bhavan Circle, Keshwapur, Hubballi (Hubli)', 'Modern semi-furnished 2 BHK duplex house in quiet Keshwapur Hubli residential lane with private parking and balcony.'),
    (13, 13, 13, 'Rental House', '2 BHK', 18500.00, 'Near Karnataka Gymkhana Ground, Deshpande Nagar, Hubballi (Hubli)', 'Prime 2 BHK family rental house in Deshpande Nagar Hubli close to schools, parks, and BRTS bus rapid transit.'),
    (14, 14, 14, 'Rental House', '3 BHK', 26000.00, 'Opposite Urban Oasis Mall, Gokul Road, Hubballi (Hubli)', 'Spacious 3 BHK independent architectural duplex villa near Hubballi Airport and IT Park on Gokul Road Hubli.'),
    (15, 15, 15, 'PG', 'Single Sharing', 8500.00, '2nd Stage Main Road, Shirur Park, Hubballi (Hubli)', 'Executive single-occupancy PG accommodation in Shirur Park Hubli featuring Wi-Fi, 3 meals, study desk, and housekeeping.'),
    (16, 16, 16, 'Rental House', '1 BHK', 9500.00, 'Near BRTS Corridor, Navanagar, Hubballi (Hubli)', 'Clean 1 BHK modern ground-floor house along Hubli-Dharwad BRTS corridor in Navanagar with 24/7 water supply.'),
    (17, 17, 17, 'Rental House', '2 BHK', 15500.00, 'Near Unkal Lake & President Hotel, Unkal Cross, Hubballi (Hubli)', 'Airy 2 BHK residential house overlooking greenery near Unkal Lake Hubli with covered parking and power backup.'),
    (18, 18, 18, 'Rental House', '3 BHK', 22000.00, 'Oxford College Layout, Kusugal Road, Hubballi (Hubli)', 'Newly built 3 BHK duplex family home on Kusugal Road Hubli featuring stone exterior, modular dining area, and terrace.'),
    (19, 19, 19, 'Rental House', '2 BHK', 19500.00, 'Akshay Park Colony, Gokul Road, Hubballi (Hubli)', 'Premium 2 BHK modern villa unit in gated Akshay Park Hubli with sunlit bedrooms, lawn courtyard, and parking.'),
    (20, 20, 20, 'PG', 'Double Sharing', 6500.00, 'Near SDM Medical & Engineering Campus, Sattur, Hubballi-Dharwad', 'Budget-friendly twin-sharing student & medical PG near Sattur between Hubli and Dharwad with meals, Wi-Fi, and CCTV.')
ON CONFLICT (property_id) DO NOTHING;

-- 4. High-Resolution Images (2-3 images per house/property, served from /assets/properties/)
INSERT INTO property_image (image_id, property_id, image_url, image_name) VALUES
    (11, 11, '/assets/properties/hubballi_luxury_villa.jpg', 'vidyanagar_villa_exterior.jpg'),
    (12, 11, '/assets/properties/modern_living_interior.jpg', 'vidyanagar_living_room.jpg'),
    (13, 11, '/assets/properties/modern_kitchen_dining.jpg', 'vidyanagar_modular_kitchen.jpg'),

    (14, 12, '/assets/properties/modern_duplex_exterior.jpg', 'keshwapur_house_front.jpg'),
    (15, 12, '/assets/properties/modern_living_interior.jpg', 'keshwapur_living_area.jpg'),
    (16, 12, '/assets/properties/modern_bedroom_suite.jpg', 'keshwapur_master_bedroom.jpg'),

    (17, 13, '/assets/properties/hubballi_luxury_villa.jpg', 'deshpande_nagar_facade.jpg'),
    (18, 13, '/assets/properties/modern_bedroom_suite.jpg', 'deshpande_nagar_bedroom.jpg'),
    (19, 13, '/assets/properties/modern_kitchen_dining.jpg', 'deshpande_nagar_kitchen.jpg'),

    (20, 14, '/assets/properties/modern_duplex_exterior.jpg', 'gokul_road_duplex_exterior.jpg'),
    (21, 14, '/assets/properties/modern_living_interior.jpg', 'gokul_road_living_room.jpg'),
    (22, 14, '/assets/properties/modern_kitchen_dining.jpg', 'gokul_road_dining_kitchen.jpg'),

    (23, 15, '/assets/properties/modern_pg_room.jpg', 'shirur_park_pg_room.jpg'),
    (24, 15, '/assets/properties/modern_bedroom_suite.jpg', 'shirur_park_suite_view.jpg'),

    (25, 16, '/assets/properties/modern_living_interior.jpg', 'navanagar_1bhk_living.jpg'),
    (26, 16, '/assets/properties/modern_kitchen_dining.jpg', 'navanagar_1bhk_kitchen.jpg'),

    (27, 17, '/assets/properties/hubballi_luxury_villa.jpg', 'unkal_cross_villa_exterior.jpg'),
    (28, 17, '/assets/properties/modern_living_interior.jpg', 'unkal_cross_living.jpg'),
    (29, 17, '/assets/properties/modern_bedroom_suite.jpg', 'unkal_cross_bedroom.jpg'),

    (30, 18, '/assets/properties/modern_duplex_exterior.jpg', 'kusugal_road_exterior.jpg'),
    (31, 18, '/assets/properties/modern_kitchen_dining.jpg', 'kusugal_road_kitchen.jpg'),
    (32, 18, '/assets/properties/modern_bedroom_suite.jpg', 'kusugal_road_bedroom.jpg'),

    (33, 19, '/assets/properties/hubballi_luxury_villa.jpg', 'akshay_park_villa_front.jpg'),
    (34, 19, '/assets/properties/modern_living_interior.jpg', 'akshay_park_living_room.jpg'),
    (35, 19, '/assets/properties/modern_bedroom_suite.jpg', 'akshay_park_bedroom.jpg'),

    (36, 20, '/assets/properties/modern_pg_room.jpg', 'sattur_pg_twin_room.jpg'),
    (37, 20, '/assets/properties/modern_kitchen_dining.jpg', 'sattur_pg_dining.jpg')
ON CONFLICT (image_id) DO NOTHING;

-- 5. Amenities & Property-Amenity Links
INSERT INTO amenity (amenity_id, amenity_name, amenity_type) VALUES
    (4, '24/7 Water', 'Utility'),
    (5, 'Power Backup', 'Utility'),
    (6, 'CCTV Security', 'Safety')
ON CONFLICT (amenity_name) DO NOTHING;

INSERT INTO property_amenity (property_id, amenity_id)
SELECT p_id, a_id
FROM (VALUES
    (11, 1), (11, 2), (11, 4), (11, 5), (11, 6),
    (12, 1), (12, 2), (12, 4),
    (13, 1), (13, 2), (13, 5),
    (14, 1), (14, 2), (14, 4), (14, 5), (14, 6),
    (15, 1), (15, 3), (15, 4), (15, 6),
    (16, 2), (16, 4),
    (17, 1), (17, 2), (17, 5),
    (18, 1), (18, 2), (18, 4), (18, 5),
    (19, 1), (19, 2), (19, 4), (19, 6),
    (20, 1), (20, 3), (20, 6)
) AS pairs(p_id, a_id)
WHERE EXISTS (SELECT 1 FROM amenity a WHERE a.amenity_id = pairs.a_id)
ON CONFLICT (property_id, amenity_id) DO NOTHING;

-- 6. 2 New Tenant Users
INSERT INTO tenant (tenant_id, tenant_name, email, phone) VALUES
    (11, 'Rohan Deshpande', 'rohan.hubli.tenant@example.com', '9845112201'),
    (12, 'Sneha Kulkarni', 'sneha.hubli.tenant@example.com', '9845112202')
ON CONFLICT (tenant_id) DO NOTHING;

-- 7. Sync PostgreSQL Identity Sequences
SELECT setval(pg_get_serial_sequence('property_owner', 'owner_id'), COALESCE(MAX(owner_id), 1)) FROM property_owner;
SELECT setval(pg_get_serial_sequence('location', 'location_id'), COALESCE(MAX(location_id), 1)) FROM location;
SELECT setval(pg_get_serial_sequence('property', 'property_id'), COALESCE(MAX(property_id), 1)) FROM property;
SELECT setval(pg_get_serial_sequence('property_image', 'image_id'), COALESCE(MAX(image_id), 1)) FROM property_image;
SELECT setval(pg_get_serial_sequence('amenity', 'amenity_id'), COALESCE(MAX(amenity_id), 1)) FROM amenity;
SELECT setval(pg_get_serial_sequence('tenant', 'tenant_id'), COALESCE(MAX(tenant_id), 1)) FROM tenant;

COMMIT;
