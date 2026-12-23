-- ============================================================================
-- goonucart: Seed Data
-- Launch Campus: University of Jos (UNIJOS) + 8 Core Categories
-- Note: Any demo listings/requests created for testing are explicitly tagged
--       with is_demo = true so they can be removed cleanly before launch via:
--         DELETE FROM public.listings WHERE is_demo = true;
--         DELETE FROM public.requests WHERE is_demo = true;
--         DELETE FROM public.bundles WHERE is_demo = true;
-- ============================================================================

insert into public.campuses (name, slug, short_name, city, state, country, currency, areas, is_active)
values (
  'University of Jos',
  'unijos',
  'UNIJOS',
  'Jos',
  'Plateau',
  'Nigeria',
  'NGN',
  array[
    'Permanent Site (Naraguta)',
    'Bauchi Road Campus',
    'Village Hostel',
    'Abuja Hostel',
    'Zion Hostel',
    'Students'' Village',
    'Angwan Rukuba',
    'Farin Gada',
    'Lamingo',
    'Rayfield',
    'Terminus / Town'
  ],
  true
)
on conflict (slug) do update set
  name = excluded.name,
  short_name = excluded.short_name,
  areas = excluded.areas,
  is_active = excluded.is_active;

insert into public.categories (name, slug, icon, description, sort_order, is_active)
values
  ('Gadgets', 'gadgets', 'smartphone', 'Phones, laptops, power banks, accessories, repairs', 1, true),
  ('Books & Handouts', 'books-handouts', 'book-open', 'Textbooks, past questions, lecture handouts, lab coats', 2, true),
  ('Fashion', 'fashion', 'shirt', 'Clothing, shoes, thrift wear, bags, watches', 3, true),
  ('Food', 'food', 'utensils', 'Homemade meals, snacks, provisions, gas refills', 4, true),
  ('Services', 'services', 'wrench', 'Tutoring, graphics, hair, laundry, typing, printing', 5, true),
  ('Accommodation', 'accommodation', 'home', 'Off-campus rooms, hostel transfers, roommates', 6, true),
  ('Events', 'events', 'ticket', 'Campus tickets, dinners, seminars, workshops', 7, true),
  ('Others', 'others', 'package', 'Furniture, kitchenware, room essentials & more', 8, true)
on conflict (slug) do update set
  name = excluded.name,
  icon = excluded.icon,
  description = excluded.description,
  sort_order = excluded.sort_order,
  is_active = excluded.is_active;
