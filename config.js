/* ============================================================
   BOOKSPRIME — танзимот (танҳо ҳамин файлро таҳрир кунед)
   ВАЖНО: Дар ин ҷо танҳо калиди "publishable / anon" гузоред.
   Калиди "service_role"-ро ҲЕҶ ГОҲ дар сайт нагузоред!
   ============================================================ */
window.BOOKSPRIME_CONFIG = {
  SUPABASE_URL: "https://brdwbnufckcclxugmukj.supabase.co",
  SUPABASE_PUBLISHABLE_KEY: "sb_publishable_gdwQmL5Q-dW1ZvUXw_S30A_Nk3OPAtF",
  BUCKET: "book-images",

  // Рақами WhatsApp барои фармоиш (бе + ва фосила)
// WhatsApp
WHATSAPP: "992119910064",
WHATSAPP_VIEW: "+992 119 910 064",

// Instagram
INSTAGRAM: "https://instagram.com/kitobprime",
INSTAGRAM_VIEW: "@kitobprime",

// Telegram
TELEGRAM: "https://t.me/kitobprime",
TELEGRAM_VIEW: "@kitobprime",

// Website
WEBSITE: "https://kitobprime.ru",
WEBSITE_VIEW: "kitobprime.ru",

// TikTok
TIKTOK: "https://www.tiktok.com/@kitobprime",
};

(function () {
  const c = window.BOOKSPRIME_CONFIG;
  const ok = window.supabase && c.SUPABASE_PUBLISHABLE_KEY && !c.SUPABASE_PUBLISHABLE_KEY.startsWith("PASTE");
  window.BOOKSPRIME_DB = ok ? window.supabase.createClient(c.SUPABASE_URL, c.SUPABASE_PUBLISHABLE_KEY) : null;
})();
