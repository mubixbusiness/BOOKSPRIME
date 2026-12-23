/* ============================================================
   BOOKSPRIME — танзимот (танҳо ҳамин файлро таҳрир кунед)
   ВАЖНО: Дар ин ҷо танҳо калиди "publishable / anon" гузоред.
   Калиди "service_role"-ро ҲЕҶ ГОҲ дар сайт нагузоред!
   ============================================================ */
window.BOOKSPRIME_CONFIG = {
  SUPABASE_URL: "https://brdwbnufckcclxugmukj.supabase.co",
  SUPABASE_PUBLISHABLE_KEY: "PASTE_PUBLISHABLE_KEY_HERE",
  BUCKET: "book-images",

  // Рақами WhatsApp барои фармоиш (бе + ва фосила)
  WHATSAPP: "992901234567",
  WHATSAPP_VIEW: "+992 90 123 45 67",
  INSTAGRAM: "https://instagram.com/BOOKSPRIME.tj",
  INSTAGRAM_VIEW: "@BOOKSPRIME.tj",
  TELEGRAM: "https://t.me/BOOKSPRIME",
  TELEGRAM_VIEW: "t.me/BOOKSPRIME",
  YOUTUBE: "https://youtube.com",
  TIKTOK: "https://tiktok.com"
};

(function () {
  const c = window.BOOKSPRIME_CONFIG;
  const ok = window.supabase && c.SUPABASE_PUBLISHABLE_KEY && !c.SUPABASE_PUBLISHABLE_KEY.startsWith("PASTE");
  window.BOOKSPRIME_DB = ok ? window.supabase.createClient(c.SUPABASE_URL, c.SUPABASE_PUBLISHABLE_KEY) : null;
})();
