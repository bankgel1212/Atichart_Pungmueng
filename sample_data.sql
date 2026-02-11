-- ข้อมูลตัวอย่างสำหรับโปรเจกต์ EduFlow (รุ่นแก้ไขข้อผิดพลาด Foreign Key)
-- สคริปต์นี้จะเริ่มจากการสร้าง User ในระบบ Auth ของ Supabase ก่อนเพื่อให้ถูกต้องตามเงื่อนไขของฐานข้อมูล

-- 0. เตรียม Extension ที่จำเป็น
CREATE EXTENSION IF NOT EXISTS pgcrypto;

DO $$
DECLARE
    -- กำหนดรหัส UUID สำหรับผู้ใช้งาน 5 ท่าน
    u1 UUID := '11111111-1111-1111-1111-111111111111'; -- สมชาย (Creator)
    u2 UUID := '22222222-2222-2222-2222-222222222222'; -- สมหญิง (Creator)
    u3 UUID := '33333333-3333-3333-3333-333333333333'; -- วิชัย (Learner)
    u4 UUID := '44444444-4444-4444-4444-444444444444'; -- มานี (Learner)
    u5 UUID := '55555555-5555-5555-5555-555555555555'; -- ก้องเกียรติ (Learner)
    
    c1 UUID := uuid_generate_v4(); -- เนื้อหาที่ 1
    c2 UUID := uuid_generate_v4(); -- เนื้อหาที่ 2
    c3 UUID := uuid_generate_v4(); -- เนื้อหาที่ 3
    c4 UUID := uuid_generate_v4(); -- เนื้อหาที่ 4
    c5 UUID := uuid_generate_v4(); -- เนื้อหาที่ 5
    
    com1 UUID := uuid_generate_v4();
BEGIN

    -- 1. สร้างบัญชีใน auth.users (เลี่ยงข้อผิดพลาด profiles_id_fkey)
    -- รหัสผ่านสำหรับทุกบัญชีคือ 'password123'
    INSERT INTO auth.users (id, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, aud, role)
    VALUES 
    (u1, 'somchai@example.com', crypt('password123', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{}', 'authenticated', 'authenticated'),
    (u2, 'somying@example.com', crypt('password123', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{}', 'authenticated', 'authenticated'),
    (u3, 'wichai@example.com', crypt('password123', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{}', 'authenticated', 'authenticated'),
    (u4, 'manee@example.com', crypt('password123', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{}', 'authenticated', 'authenticated'),
    (u5, 'kong@example.com', crypt('password123', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{}', 'authenticated', 'authenticated')
    ON CONFLICT (id) DO NOTHING;

    -- 2. สร้างข้อมูลโปรไฟล์ (Profiles)
    INSERT INTO public.profiles (id, username, full_name, role, avatar_url) VALUES
    (u1, 'somchai_dev', 'สมชาย สายชล', 'creator', 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=100&h=100&fit=crop'),
    (u2, 'somying_art', 'สมหญิง จริงใจ', 'creator', 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=100&h=100&fit=crop'),
    (u3, 'wichai_learner', 'วิชัย ใฝ่รู้', 'learner', 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=100&h=100&fit=crop'),
    (u4, 'manee_smile', 'มานี มีความสุข', 'learner', 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=100&h=100&fit=crop'),
    (u5, 'kong_best', 'ก้องเกียรติ เรียนดี', 'learner', 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&h=100&fit=crop')
    ON CONFLICT (id) DO UPDATE SET 
        full_name = EXCLUDED.full_name,
        role = EXCLUDED.role;

    -- 3. ข้อมูลเนื้อหา (Contents)
    INSERT INTO public.contents (id, creator_id, title, description, content_type, category, status, views_count, tags, media_url, thumbnail_url) VALUES
    (c1, u1, 'พื้นฐานการเขียนโปรแกรม Python สำหรับผู้เริ่มต้น', 'เรียนรู้วิธีการเขียนโปรแกรมภาษา Python ตั้งแต่พื้นฐานจนถึงการทำงานกับข้อมูลเบื้องต้น', 'video', 'Technology', 'published', 1250, ARRAY['python', 'coding', 'beginner'], 'https://www.youtube.com/watch?v=rfscVS0vtbw', 'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?w=600&h=400&fit=crop'),
    (c2, u1, 'การสร้างเว็บไซต์ด้วย React และ Tailwind CSS', 'เจาะลึกการพัฒนาเว็บแอปพลิเคชันยุคใหม่ด้วย React พร้อมการตกแต่งที่สวยงามด้วย Tailwind', 'video', 'Technology', 'published', 840, ARRAY['react', 'web design', 'frontend'], 'https://www.youtube.com/watch?v=T_j60n1zueE', 'https://images.unsplash.com/photo-1633356122544-f134324a6cee?w=600&h=400&fit=crop'),
    (c3, u2, 'เทคนิคการวาดภาพสีน้ำ: จากพื้นฐานสู่มืออาชีพ', 'คอร์สเรียนนี้จะสอนเทคนิคการคุมโทนสีและการใช้แปรงสำหรับงานสีน้ำที่ละมุนตา', 'video', 'Art', 'published', 450, ARRAY['art', 'watercolor', 'painting'], 'https://www.youtube.com/watch?v=1s9DofG6-l4', 'https://images.unsplash.com/photo-1513364776144-60967b0f800f?w=600&h=400&fit=crop'),
    (c4, u2, 'การตลาดดิจิทัล 101 สำหรับธุรกิจ SME', 'คู่มือรวมกลยุทธ์การทำตลาดบนโลกออนไลน์เพื่อเพิ่มยอดขายให้กับธุรกิจขนาดเล็ก', 'pdf', 'Business', 'published', 2100, ARRAY['marketing', 'business', 'sme'], 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf', 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=600&h=400&fit=crop'),
    (c5, u1, 'จิตวิทยาการสื่อสารเพื่อการทำงานเป็นทีม', 'ทำความเข้าใจพฤติกรรมมนุษย์และวิธีการสื่อสารที่ช่วยลดความขัดแย้งในที่ทำงาน', 'article', 'Education', 'published', 320, ARRAY['psychology', 'soft skills', 'teamwork'], 'https://example.com/article/psychology', 'https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=600&h=400&fit=crop');

    -- 4. ข้อมูลความคิดเห็น (Comments)
    INSERT INTO public.comments (id, content_id, user_id, text, created_at) VALUES
    (com1, c1, u3, 'เนื้อหาสอนเข้าใจง่ายมากครับ ขอบคุณครับ!', NOW() - INTERVAL '2 days'),
    (uuid_generate_v4(), c1, u4, 'อยากให้สอนเรื่องการต่อ Database ด้วยค่ะ', NOW() - INTERVAL '1 day'),
    (uuid_generate_v4(), c3, u5, 'สีน้ำยากกว่าที่คิด แต่ครูสอนสนุกมาก', NOW() - INTERVAL '5 hours'),
    (uuid_generate_v4(), c4, u3, 'เนื้อหาแน่นมากครับ เป็นประโยชน์กับธุรกิจผมจริงๆ', NOW() - INTERVAL '3 days'),
    (uuid_generate_v4(), c2, u4, 'ชอบดีไซน์ในคลิปมากค่ะ สวยมาก', NOW() - INTERVAL '12 hours');

    -- ตัวอย่างการตอบกลับ (Replies)
    INSERT INTO public.comments (content_id, user_id, text, parent_id, created_at) VALUES
    (c1, u1, 'ยินดีครับ ติดตามตอนต่อไปได้เลย!', com1, NOW() - INTERVAL '1 day');

    -- 5. ข้อมูลประวัติการเข้าชม (View History)
    INSERT INTO public.view_history (user_id, content_id, viewed_at) VALUES
    (u3, c1, NOW() - INTERVAL '2 days'),
    (u4, c1, NOW() - INTERVAL '1 day'),
    (u4, c2, NOW() - INTERVAL '12 hours'),
    (u5, c3, NOW() - INTERVAL '4 hours'),
    (u3, c4, NOW() - INTERVAL '3 days');

    -- 6. ข้อมูลรายการโปรด (Favorites)
    INSERT INTO public.favorites (user_id, content_id) VALUES
    (u3, c1),
    (u4, c1),
    (u4, c2),
    (u5, c3),
    (u3, c4);

END $$;
