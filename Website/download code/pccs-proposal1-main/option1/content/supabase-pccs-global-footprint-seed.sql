-- PCCS Global Footprint seed data: 1 header row + 6 country rows +
-- 14 company rows, parsed verbatim from option1/pages/group.html (EN) and
-- option1/pages/group-cn.html (CN).
--
-- Prerequisite: run supabase-pccs-global-footprint.sql first, then
-- scripts/migrate-global-footprint-logos-to-storage.mjs with --apply so the
-- logo URLs below resolve to real objects in the pccs-media bucket.
--
-- Safe to re-run: uses ON CONFLICT updates for header/countries and a
-- WHERE NOT EXISTS guard for companies.

-- 1 header row.
insert into public.pccs_global_footprint_header (
  kicker_en, kicker_zh,
  headline_en, headline_zh,
  description_en, description_zh,
  published
) values (
  'Global Footprint',
  '全球布局',
  'Operations across
six locations.',
  '业务覆盖马来西亚、
中国、柬埔寨、越南等地。',
  'From Batu Pahat to Suzhou, from Phnom Penh to Binh Thuan — one integrated production chain spanning four manufacturing countries and two financial hubs.',
  '从生产基地到区域枢纽，成工业以一体化运营串联设计、制造、金融与交付。',
  true
)
on conflict do nothing;

-- 6 country rows.
insert into public.pccs_global_footprint_countries (
  slug, modifier_class, card_number, sort_order,
  location_en, location_zh,
  role_en, role_zh,
  published
) values
  ('china',     'footprint-card--china',     '01', 1, 'China',     '中国',     '',                       '',       true),
  ('cambodia',  'footprint-card--cambodia',  '02', 2, 'Cambodia',  '柬埔寨',   '',                       '',       true),
  ('vietnam',   'footprint-card--vietnam',   '03', 3, 'Vietnam',   '越南',     'Manufacturing facilities', '制造设施', true),
  ('malaysia',  'footprint-card--malaysia',  '04', 4, 'Malaysia',  '马来西亚', '',                       '',       true),
  ('hongkong',  'footprint-card--hongkong',  '05', 5, 'Hong Kong', '香港',     'Financial hub',          '金融枢纽', true),
  ('singapore', 'footprint-card--singapore', '06', 6, 'Singapore', '新加坡',   'Medical equipment',      '医疗设备', true)
on conflict (slug) do update set
  modifier_class = excluded.modifier_class,
  card_number    = excluded.card_number,
  sort_order     = excluded.sort_order,
  location_en    = excluded.location_en,
  location_zh    = excluded.location_zh,
  role_en        = excluded.role_en,
  role_zh        = excluded.role_zh,
  published      = excluded.published;

-- 14 company rows. Idempotent: skipped if a row for the same
-- (country_slug, company_name) already exists. logo_image_url values point
-- at the deterministic Supabase Storage paths set up by
-- scripts/migrate-global-footprint-logos-to-storage.mjs.
insert into public.pccs_global_footprint_companies (
  country_slug, sort_order,
  unit_label_en, unit_label_zh,
  company_name,
  address_en, address_zh,
  logo_image_url, logo_alt, logo_variant,
  primary_link_en, primary_link_zh, website_url,
  show_detail_address, show_detail_phone, show_detail_email,
  published
)
select * from (values

  ('china', 1,
    'Suzhou · Manufacturing', '苏州 · 制造',
    'PCCS Garments (Suzhou) Ltd.',
    'No. 2188 Di Tang Road, Zhenze Development Area, Zhenze, Wujiang, Jiangsu, China',
    '中国江苏省吴江市震泽镇震泽开发区迪塘路 2188 号',
    'https://dgorcusvenmgbfbglaff.supabase.co/storage/v1/object/public/pccs-media/global-footprint/pccs-garments-suzhou/logo.webp',
    'SGL PCCS Garments Suzhou', 'wide',
    '../shows/51/18.html', '../shows/52/18.html', '',
    true, true, true,
    true),

  ('china', 2,
    'Shandong · Manufacturing', '山东 · 制造',
    'PCCS Garments (Shandong) Ltd.',
    'East of Nanfan Road Extension to Nanhuan Road, Shanxian Economic Development Zone, Shandong Province, China',
    '中国山东省单县经济开发区南樊路延伸段至南环路以东',
    'https://dgorcusvenmgbfbglaff.supabase.co/storage/v1/object/public/pccs-media/global-footprint/pccs-garments-shandong/logo.webp',
    'SGL PCCS Garments Shandong', 'wide',
    '../shows/51/17.html', '../shows/52/17.html', '',
    true, true, true,
    true),

  ('china', 3,
    'Shanghai · Design & development', '上海 · 设计与开发',
    'Thirty Three (Shanghai) Ltd.',
    'Room 210, No. 31, 28 Danba Road, Putuo District, Shanghai 200062, China',
    '中国上海市普陀区丹巴路 28 弄 31 号 210 室，邮编 200062',
    'https://dgorcusvenmgbfbglaff.supabase.co/storage/v1/object/public/pccs-media/global-footprint/thirty-three-shanghai/logo.webp',
    'Thirty Three', 'thirty-three',
    '', '', 'http://www.thirtythree33.net/',
    true, false, false,
    true),

  ('cambodia', 1,
    'Manufacturing', '制造',
    'Wan He Da Manufacturing Co. Ltd.',
    'National Road No. 4, Phum Ang, Sangkat Chom Chao, Khan Porsenchey, Phnom Penh, Cambodia',
    'National Road No. 4, Phum Ang, Sangkat Chom Chao, Khan Porsenchey, Phnom Penh, Cambodia',
    'https://dgorcusvenmgbfbglaff.supabase.co/storage/v1/object/public/pccs-media/global-footprint/wan-he-da-manufacturing/logo.webp',
    'WHD', '',
    '../shows/52/19.html', '../shows/53/19.html', '',
    true, true, true,
    true),

  ('cambodia', 2,
    'Manufacturing', '制造',
    'Thirty Three Apparels (Cambodia) Co. Ltd.',
    'Plots P2-067 and P2-068, Royal Group Phnom Penh Special Economic Zone, National Road No. 4, Phnom Penh, Cambodia',
    'Plots P2-067 and P2-068, Royal Group Phnom Penh Special Economic Zone, National Road No. 4, Phnom Penh, Cambodia',
    'https://dgorcusvenmgbfbglaff.supabase.co/storage/v1/object/public/pccs-media/global-footprint/thirty-three-apparels-cambodia/logo.webp',
    'Thirty Three', 'thirty-three',
    '../shows/52/23.html', '../shows/53/20.html', '',
    true, true, true,
    true),

  ('cambodia', 3,
    'Embellishment', '特殊工艺',
    'Beauty Silk Screen Ltd.',
    'No. 3, Confederation of Russia, Sangkat Tuk Thla, Khan Russey Keo, Phnom Penh, Cambodia',
    'No. 3, Confederation of Russia, Sangkat Tuk Thla, Khan Russey Keo, Phnom Penh, Cambodia',
    'https://dgorcusvenmgbfbglaff.supabase.co/storage/v1/object/public/pccs-media/global-footprint/beauty-silk-screen/logo.webp',
    'Beauty Silk Screen', '',
    '', '', 'https://www.beautysilkscreen.com/',
    true, false, false,
    true),

  ('cambodia', 4,
    'Embellishment', '特殊工艺',
    'Perfect Seamless Garment (Cambodia) Ltd.',
    '28A, Street Veng Sreng, Phum Traparng Thleung, Sangkat Chom Chao, Khan Porsenchey, Phnom Penh, Cambodia',
    '28A, Street Veng Sreng, Phum Traparng Thleung, Sangkat Chom Chao, Khan Porsenchey, Phnom Penh, Cambodia',
    'https://dgorcusvenmgbfbglaff.supabase.co/storage/v1/object/public/pccs-media/global-footprint/perfect-seamless-garment/logo.webp',
    'Perfect Seamless Garment', '',
    '', '', 'https://perfectseamlessgc.com.kh/',
    true, false, false,
    true),

  ('vietnam', 1,
    '', '',
    'Binh Thuan – Nha Be Garment Joint Stock Company',
    '204 Thong Nhat Street, Tan Thien Ward, La Gi Town, Binh Thuan, Vietnam',
    '204 Thong Nhat Street, Tan Thien Ward, La Gi Town, Binh Thuan, Vietnam',
    'https://dgorcusvenmgbfbglaff.supabase.co/storage/v1/object/public/pccs-media/global-footprint/binh-thuan-nha-be/logo.png',
    'NBC Nhabe Corporation', '',
    '', '', '',
    false, false, false,
    true),

  ('vietnam', 2,
    '', '',
    'Tuy Phong Garment Factory',
    'North Tuy Phong Industrial Zone, Lac Tri Village, Phu Lac Commune, Tuy Phong District, Binh Thuan Province, Vietnam',
    'North Tuy Phong Industrial Zone, Lac Tri Village, Phu Lac Commune, Tuy Phong District, Binh Thuan Province, Vietnam',
    'https://dgorcusvenmgbfbglaff.supabase.co/storage/v1/object/public/pccs-media/global-footprint/tuy-phong-garment/logo.png',
    'NBC Nhabe Corporation', '',
    '', '', '',
    false, false, false,
    true),

  ('malaysia', 1,
    'HQ & corporate office · Marketing', '总部与企业办公室 · 市场',
    'PCCS Group Berhad',
    'Lot 1376, GM 127, Mukim Simpang Kanan, Jalan Kluang, 83000 Batu Pahat, Johor, Malaysia',
    'Lot 1376, GM 127, Mukim Simpang Kanan, Jalan Kluang, 83000 Batu Pahat, Johor, Malaysia',
    'https://dgorcusvenmgbfbglaff.supabase.co/storage/v1/object/public/pccs-media/global-footprint/pccs-group-berhad/logo.webp',
    'PCCS', '',
    '', '', '',
    false, false, false,
    true),

  ('malaysia', 2,
    'Medical equipment', '医疗设备',
    'La Prima Medtech Sdn. Bhd.',
    'Lot 1376, GM 127, Mukim Simpang Kanan, Jalan Kluang, 83000 Batu Pahat, Johor, Malaysia',
    'Lot 1376, GM 127, Mukim Simpang Kanan, Jalan Kluang, 83000 Batu Pahat, Johor, Malaysia',
    'https://dgorcusvenmgbfbglaff.supabase.co/storage/v1/object/public/pccs-media/global-footprint/la-prima-medtech/logo.webp',
    'La Prima', '',
    '', '', 'https://www.laprimamedical.com/',
    true, false, false,
    true),

  ('malaysia', 3,
    'Financing & insurance', '融资与保险',
    'Southern Auto Capital Sdn. Bhd.',
    '28A (Upstairs), Jalan Kencana 1A/21, Taman Pura Kencana, 83300 Batu Pahat, Johor, Malaysia',
    '28A (Upstairs), Jalan Kencana 1A/21, Taman Pura Kencana, 83300 Batu Pahat, Johor, Malaysia',
    'https://dgorcusvenmgbfbglaff.supabase.co/storage/v1/object/public/pccs-media/global-footprint/southern-auto-capital/logo.webp',
    'EZFY', '',
    '../shows/58/14.html', '../shows/58/14-cn.html', 'https://ezfygroup.com/',
    true, true, true,
    true),

  ('hongkong', 1,
    '', '',
    'PCCS (Hong Kong) Ltd.',
    'Room 806P, 8/F, First Group Centre, 23 Wang Chiu Road, Kowloon Bay, Kowloon, Hong Kong, China',
    '香港九龙九龙湾宏照道 23 号第一集团中心 8 楼 806P 室',
    'https://dgorcusvenmgbfbglaff.supabase.co/storage/v1/object/public/pccs-media/global-footprint/pccs-hong-kong/logo.webp',
    'HK', '',
    '../shows/51/15.html', '../shows/52/15.html', '',
    true, true, true,
    true),

  ('singapore', 1,
    '', '',
    'La Prima Medicare Pte. Ltd.',
    'Unit SO-27-01, Level 27, Menara 1, KL Eco City, No. 3 Jalan Bangsar, 59200 Kuala Lumpur, Malaysia',
    'Unit SO-27-01, Level 27, Menara 1, KL Eco City, No. 3 Jalan Bangsar, 59200 Kuala Lumpur, Malaysia',
    'https://dgorcusvenmgbfbglaff.supabase.co/storage/v1/object/public/pccs-media/global-footprint/la-prima-medicare/logo.webp',
    'La Prima', '',
    '', '', 'https://www.laprimamedical.com/',
    true, false, false,
    true)

) as src (
  country_slug, sort_order,
  unit_label_en, unit_label_zh,
  company_name,
  address_en, address_zh,
  logo_image_url, logo_alt, logo_variant,
  primary_link_en, primary_link_zh, website_url,
  show_detail_address, show_detail_phone, show_detail_email,
  published
)
where not exists (
  select 1 from public.pccs_global_footprint_companies existing
  where existing.country_slug = src.country_slug
    and existing.company_name = src.company_name
);
