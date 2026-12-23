# BOOKSPRIME — дастури насб

## Файлҳо
index.html, catalog.html, book.html, gallery.html, cart.html, admin-login.html, admin.html,
style.css, script.js, admin.js, config.js, supabase-setup.sql

## Қадамҳо
1. Supabase → **SQL Editor** → мундариҷаи `supabase-setup.sql`-ро гузошта **Run** кунед.
2. Supabase → **Authentication → Users → Add user**: email + парол барои худатон (ин ҳисоби админ).
3. Дар SQL Editor ин сатрро бо email-и худ иҷро кунед:
   ```sql
   insert into public.admins (user_id)
   select id from auth.users where email = 'EMAIL-И-ШУМО@example.com';
   ```
4. Supabase → **Project Settings → API**: калиди **publishable (anon)**-ро нусхa карда, дар `config.js` ба ҷои `PASTE_PUBLISHABLE_KEY_HERE` гузоред. (Калиди service_role-ро ҲЕҶ ГОҲ нагузоред.)
5. `config.js`: рақами WhatsApp, Instagram, Telegram-ро иваз кунед.
6. Дар VS Code бо **Live Server** `index.html`-ро кушоед.
7. Админ: `admin-login.html` → ворид шавед → китоб илова кунед. Онҳо худкор дар Каталог ва Галереяи 3D пайдо мешаванд (`gallery.html`).

## Ихтиёрӣ
Расми замина барои hero: файли `images/hero.jpg` гузоред (агар набошад, замина сиёҳ мемонад).

## Санҷиш (пеш аз истифода)
- Бе вуруд `admin.html`-ро кушоед → ба `admin-login.html` бармегардад.
- Бо корбари оддӣ (на дар `admins`) ворид шавед → «иҷозат надорад».
- Китоб илова/таҳрир/нест кунед → Каталог ва Галереяро нав кунед.
- Сабад: илова, зиёд/кам кардан, нест кардан, «Фармоиш додан» → WhatsApp.
- Телефонро бо DevTools (F12 → иконаи мобайл) санҷед.
