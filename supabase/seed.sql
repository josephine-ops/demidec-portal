-- Local development seed data. Loaded by `supabase db reset`.

insert into public.years (year, is_active) values
  (2026, true);

insert into public.subjects (slug, name, sort_order) values
  ('art', 'Art', 1),
  ('economics', 'Economics', 2),
  ('language-and-literature', 'Language and Literature', 3),
  ('math', 'Mathematics', 4),
  ('music', 'Music', 5),
  ('science', 'Science', 6),
  ('social-science', 'Social Science', 7),
  ('all-subjects', 'All Subjects', 8),
  ('speech-essay-interview', 'Speech, Essay & Interview', 9);

insert into public.resource_types (slug, name, sort_order) values
  ('resource-guide', 'Resource Guide', 1),
  ('practice-test', 'Practice Test', 2),
  ('flashcards', 'Flashcards', 3),
  ('power-guide', 'Power Guide', 4),
  ('cram-kit', 'Cram Kit', 5),
  ('workbook', 'Workbook', 6),
  ('focused-quiz', 'Focused Quizzes', 7),
  ('section-exam', 'Section Exams', 8),
  ('leveled-exam', 'Leveled Exams', 9),
  ('comprehensive-exam', 'Comprehensive Exams', 10),
  ('powerpoint', 'PowerPoint Lectures', 11),
  ('super-quiz-relay', 'Super Quiz Relays', 12),
  ('competition-exam', 'Mock Competition Exams', 13),
  ('demidanger', 'DemiDanger', 14),
  ('listening-test', 'Music Listening Tests', 15),
  ('impromptu', 'Impromptu Topics', 16),
  ('essay-topics', 'Essay Topics', 17),
  ('crunch-kit', 'Super Quiz Crunch Kit', 18);

-- 2026-2027 order form catalog. Mirrors DemiDec_Order_Form_2026.pdf.
-- online_price_cents / cardstock_price_cents are stored in cents to avoid
-- float rounding on tax/total calcs. cardstock_shipping_cents is the
-- per-unit cardstock surcharge.
insert into public.order_form_items
  (sku_code, year, name, description, category, online_price_cents, cardstock_price_cents, cardstock_shipping_cents, sort_order)
values
  ('26PACA', '2026-2027', 'The Complete Course of Studies',
   'Resources, Power Guides, DemiDrills, Cram Kits, 500+ tests, and more! Our most popular package since 1994. Includes 26RGP, 26PGP, 26WBP, 26CKP, 26FQP, 26SEP, 26LEP & 26CEP.',
   'bundle', 98000, null, 0, 10),
  ('26FC8K', '2026-2027', '6,000 Flashcards in Six Subjects',
   'Sort by topic, category, and difficulty level, in cardstock or on-screen. Includes 26SCF, 26SSF, 26LLF, 26ECF, 26ARF & 26MUF.',
   'bundle', 42000, 52500, 9000, 20),
  ('26CBK', '2026-2027', 'Curriculum Booster Kit',
   'Our classic discount bundle is back! All our boosters in one kaboodle. Includes 26PPT, 26SQR, 26COMP, 26JEP, 26MLT, 26IT, 26SQCK & 26ET.',
   'bundle', 50000, null, 0, 30),

  ('26PPT', '2026-2027', 'PowerPoint Lectures in Seven Subjects',
   'Teach each subject with customized lecture slides and notes.',
   'curriculum_booster', 29000, null, 0, 110),
  ('26SQR', '2026-2027', 'Seven-Subject Super Quiz Relays',
   '12 PowerPoint exams that simulate the multi-subject Super Quiz.',
   'curriculum_booster', 22000, null, 0, 120),
  ('26COMP', '2026-2027', 'Mock Competition Exam Sets',
   '3 precise simulated competitions—perfect for scrimmages.',
   'curriculum_booster', 19000, null, 0, 130),
  ('26JEP', '2026-2027', 'DemiDanger Quiz Show (For PowerPoint)',
   'It''s a bit like Jeopardy®: students answer our answers with questions.',
   'curriculum_booster', 17000, null, 0, 140),
  ('26MLT', '2026-2027', 'Music Listening Tests',
   '10 music recognition quizzes testing this year''s selections.',
   'curriculum_booster', 13000, null, 0, 150),
  ('26IT', '2026-2027', '1000 Updated Impromptu Topics',
   'Practice spontaneous speaking with three categories of topics.',
   'curriculum_booster', 10500, null, 0, 160),
  ('26SQCK', '2026-2027', 'Super Quiz Crunch Kit',
   '7 subjects in less than 60 pages: for when the last minute is too late.',
   'curriculum_booster', 11000, null, 0, 170),
  ('26ET', '2026-2027', 'Practice Essay Topics',
   '100 topics modeled after those teams will face at competition.',
   'curriculum_booster', 10500, null, 0, 180),

  ('26RGP', '2026-2027', 'Resource Guides',
   'Learn all 10 events from the bottom up.',
   'core_learning', 38000, null, 0, 210),
  ('26PGP', '2026-2027', 'Power Guides',
   'Master all the testable details in each subject.',
   'core_learning', 38000, null, 0, 220),
  ('26CKP', '2026-2027', 'Cram Kits',
   'Review in a hurry when competition is near.',
   'core_learning', 38000, null, 0, 230),
  ('26WBP', '2026-2027', 'Workbooks',
   '100+ solo (or team) review exercises for 6 subjects.',
   'core_learning', 25000, null, 0, 240),
  ('26FQP', '2026-2027', 'Focused Quizzes',
   'Drill down to the subtopic: 40 per subject.',
   'core_learning', 38000, null, 0, 250),
  ('26SEP', '2026-2027', 'Section Exams',
   'Split every subject into sections for testing.',
   'core_learning', 25000, null, 0, 260),
  ('26LEP', '2026-2027', 'Leveled Exams',
   'Easy, medium, and hard exams: 3 per subject.',
   'core_learning', 17000, null, 0, 270),
  ('26CEP', '2026-2027', 'Comprehensive Exams',
   'Full-length tests: 10 per subject.',
   'core_learning', 32000, null, 0, 280),

  ('26SCF', '2026-2027', '1,000 Science Flashcards', null,
   'flashcards', 12000, 13500, 2500, 310),
  ('26SSF', '2026-2027', '1,000 Social Science Flashcards', null,
   'flashcards', 12000, 13500, 2500, 320),
  ('26LLF', '2026-2027', '1,000 Language & Literature Flashcards', null,
   'flashcards', 12000, 13500, 2500, 330),
  ('26ECF', '2026-2027', '1,000 Economics Flashcards', null,
   'flashcards', 12000, 13500, 2500, 340),
  ('26ARF', '2026-2027', '1,000 Art Flashcards', null,
   'flashcards', 12000, 13500, 2500, 350),
  ('26MUF', '2026-2027', '1,000 Music Flashcards', null,
   'flashcards', 12000, 13500, 2500, 360);

-- What the bundles unlock (single items default to their own code).
update public.order_form_items set grants = array['RGP','PGP','WBP','CKP','FQP','SEP','LEP','CEP']
  where sku_code = '26PACA';
update public.order_form_items set grants = array['SCF','SSF','LLF','ECF','ARF','MUF']
  where sku_code = '26FC8K';
update public.order_form_items set grants = array['PPT','SQR','COMP','JEP','MLT','IT','SQCK','ET']
  where sku_code = '26CBK';

-- Default mail list for capturing emails from /free-sample submissions.
-- The free-sample server action looks this list up by slug-name.
insert into public.mail_lists (name, description) values
  ('Free sample leads', 'Visitors who downloaded a free sample from /free-sample.');
