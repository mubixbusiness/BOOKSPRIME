/* BOOKSPRIME — Customer Website Script */
(function () {
  "use strict";

  // BOOKSPRIME — Sound Effects
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  const soundContext = AudioContextClass ? new AudioContextClass() : null;

  function playCartSound(type = "add") {
    if (!soundContext) return;

    if (soundContext.state === "suspended") {
      soundContext.resume().catch(() => {});
    }

    const oscillator = soundContext.createOscillator();
    const gain = soundContext.createGain();

    oscillator.connect(gain);
    gain.connect(soundContext.destination);

    const now = soundContext.currentTime;

    if (type === "add") {
      oscillator.type = "sine";
      oscillator.frequency.setValueAtTime(660, now);
      oscillator.frequency.exponentialRampToValueAtTime(990, now + 0.12);
    } else {
      oscillator.type = "triangle";
      oscillator.frequency.setValueAtTime(420, now);
      oscillator.frequency.exponentialRampToValueAtTime(180, now + 0.2);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.16, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.25);

    oscillator.start(now);
    oscillator.stop(now + 0.26);
  }

  // Configuration
  const C = window.BOOKSPRIME_CONFIG || {};
  const DB = window.BOOKSPRIME_DB || null;

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[c]));

  const page = document.body.dataset.page;
  const params = new URLSearchParams(location.search);

  /* ---------- Icons ---------- */

  const s = (p, extra = "") =>
    `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"
      stroke-width="2" stroke-linecap="round" stroke-linejoin="round"
      ${extra}>${p}</svg>`;

  const ICON = {
    cart: s('<circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/><path d="M2 3h3l2.7 11.5a2 2 0 0 0 2 1.5h7.6a2 2 0 0 0 2-1.5L21 7H6"/>'),
    gift: s('<rect x="3" y="10" width="18" height="11" rx="2"/><path d="M2 7h20v4H2zM12 7v14M12 7H8.5a2.5 2.5 0 1 1 2.5-2.5V7Zm0 0h3.5A2.5 2.5 0 1 0 12 4.5V7Z"/>'),
    search: s('<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>'),
    home: s('<path d="M3 11 12 3l9 8"/><path d="M5 10v10h14V10"/>', 'fill="currentColor"'),
    list: s('<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>'),
    fire: s('<path d="M12 2s5 4 5 9a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-5 1-8Z" fill="currentColor"/>'),
    star: s('<path d="m12 2 3 6.5 7 .8-5.2 4.8 1.5 7L12 17.6 5.7 21l1.5-7L2 9.3l7-.8Z" fill="currentColor"/>'),
    chat: s('<path d="M21 12a8 8 0 0 1-11.5 7.2L3 21l1.8-5.5A8 8 0 1 1 21 12Z"/>'),
    phone: s('<path d="M5 3h4l2 5-2.5 1.5a11 11 0 0 0 6 6L16 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 5a2 2 0 0 1 2-2Z"/>'),
    back: s('<path d="M19 12H5M11 6l-6 6 6 6"/>'),
    up: s('<path d="m6 15 6-6 6 6"/>'),
    yt: s('<path d="M9 8v8l7-4Z" fill="currentColor"/>'),
    ig: s('<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r=".8" fill="currentColor"/>'),
    tg: s('<path d="m21 4-3 16-6-5-3 3v-5L21 4 4 11l5 2"/>'),
    tt: s('<path d="M14 3v11.5a3.5 3.5 0 1 1-3-3.5M14 3c.5 3 2.5 4.5 5 4.5"/>'),
    logo: `<svg viewBox="0 0 64 64"><path d="M32 16C26 11 14 10 6 13v36c8-3 20-2 26 3Z" fill="#F58200"/><path d="M32 16c6-5 18-6 26-3v36c-8-3-20-2-26 3Z" fill="#FFA033"/><path d="M32 16v36" stroke="#151515" stroke-width="2"/></svg>`
  };

  /* ---------- Translations ---------- */

  const T = {
    tj: {
      ph_search: "Ҷустуҷӯи китоб...",
      slogan: "Баҳри дониш, барои оянда!",
      currency: "сомонӣ",
      nav_home: "Асосӣ",
      nav_catalog: "Каталог",
      nav_bundles: "Наборҳо",
      nav_russian: "Китобҳои русӣ",
      russian_books: "Китобҳои русӣ",
      nav_new: "Китобҳои нав",
      nav_pop: "Китобҳои машҳур",
      nav_fb: "Фикрҳо",
      nav_contact: "Бо мо тамос",
      hero_title: "Китоб — калиди <span>дониш</span> ва муваффақият!",
      hero_text: "Беҳтарин китобҳоро бо нархи дастрас харидорӣ кунед.",
      order: "Фармоиш додан",
      f1: "Расонидани зуд<br><small>ба тамоми кишвар</small>",
      f2: "Пардохти бехатар",
      f3: "Дастгирии 24/7",
      new_books: "Китобҳои нав",
      all_new: "Ҳамаи китобҳои нав",
      pop_books: "Китобҳои машҳур",
      all_books: "Ҳамаи китобҳо",
      add: "Ба сабад",
      added: "Ба сабад илова шуд",
      new: "Нав",
      sale: "Тахфиф",
      links: "Паёмвандҳо",
      about: "Дар бораи мо",
      contact_us: "Бо мо дар тамос",
      socials: "Мо дар шабакаҳо",
      rights: "Ҳамаи ҳуқуқҳо ҳифз шудаанд.",
      catalog: "Каталог",
      all: "Ҳама",
      sort_new: "Аввал нав",
      sort_cheap: "Аввал арзон",
      sort_exp: "Аввал гарон",
      nothing: "Китобе ёфт нашуд.",
      empty_catalog: "Ҳоло китоб илова нашудааст.",
      err_cfg: "Пайвастшавӣ ба Supabase танзим нашудааст. Калиди publishable-ро дар config.js гузоред.",
      err_load: "Маълумот бор нашуд. Пайвастшавиро санҷед ва саҳифаро нав кунед.",
      author: "Муаллиф",
      category: "Категория",
      back: "Ба каталог",
      not_found: "Китоб ёфт нашуд.",
      cart: "Сабад",
      cart_empty: "Сабади шумо холист",
      cart_empty_p: "Китобҳои дӯстдоштаатонро аз каталог интихоб кунед.",
      remove: "Нест кардан",
      total: "Ҷамъ",
      clear: "Сабадро тоза кардан",
      order_hello: "Салом! Мехоҳам фармоиш диҳам:",
      go_catalog: "Ба каталог",
      cat_business: "Бизнес",
      cat_psychology: "Психология",
      cat_self: "Рушди шахсӣ",
      cat_literature: "Адабиёт",
      cat_other: "Дигар +"
    },

    ru: {
      ph_search: "Поиск книги...",
      slogan: "Источник знаний для будущего!",
      currency: "сомони",
      nav_home: "Главная",
      nav_catalog: "Каталог",
      nav_bundles: "Наборы",
      nav_russian: "Книги на русском",
      russian_books: "Книги на русском",
      nav_new: "Новинки",
      nav_pop: "Популярные",
      nav_fb: "Отзывы",
      nav_contact: "Связаться с нами",
      hero_title: "Книга — ключ к <span>знаниям</span> и успеху!",
      hero_text: "Лучшие книги по доступным ценам.",
      order: "Заказать",
      f1: "Быстрая доставка<br><small>по всей стране</small>",
      f2: "Безопасная оплата",
      f3: "Поддержка 24/7",
      new_books: "Новые книги",
      all_new: "Все новинки",
      pop_books: "Популярные книги",
      all_books: "Все книги",
      add: "В корзину",
      added: "Добавлено в корзину",
      new: "Новинка",
      sale: "Скидка",
      links: "Ссылки",
      about: "О нас",
      contact_us: "Связь с нами",
      socials: "Мы в соцсетях",
      rights: "Все права защищены.",
      catalog: "Каталог",
      all: "Все",
      sort_new: "Сначала новые",
      sort_cheap: "Сначала дешёвые",
      sort_exp: "Сначала дорогие",
      nothing: "Книги не найдены.",
      empty_catalog: "Книги пока не добавлены.",
      err_cfg: "Supabase не настроен. Вставьте publishable-ключ в config.js.",
      err_load: "Не удалось загрузить данные. Проверьте соединение и обновите страницу.",
      author: "Автор",
      category: "Категория",
      back: "В каталог",
      not_found: "Книга не найдена.",
      cart: "Корзина",
      cart_empty: "Ваша корзина пуста",
      cart_empty_p: "Выберите любимые книги в каталоге.",
      remove: "Удалить",
      total: "Итого",
      clear: "Очистить корзину",
      order_hello: "Здравствуйте! Хочу заказать:",
      go_catalog: "В каталог",
      cat_business: "Бизнес",
      cat_psychology: "Психология",
      cat_self: "Саморазвитие",
      cat_literature: "Литература",
      cat_other: "Другое +"
    },

    en: {
      ph_search: "Search books...",
      slogan: "Knowledge for the future!",
      currency: "TJS",
      nav_home: "Home",
      nav_catalog: "Catalog",
      nav_bundles: "Bundles",
      nav_russian: "Russian books",
      russian_books: "Russian books",
      nav_new: "New books",
      nav_pop: "Popular books",
      nav_fb: "Feedback",
      nav_contact: "Contact us",
      hero_title: "Books — the key to <span>knowledge</span> and success!",
      hero_text: "The best books at affordable prices.",
      order: "Order now",
      f1: "Fast delivery<br><small>across the country</small>",
      f2: "Secure payment",
      f3: "Support 24/7",
      new_books: "New books",
      all_new: "All new books",
      pop_books: "Popular books",
      all_books: "All books",
      add: "Add to cart",
      added: "Added to cart",
      new: "New",
      sale: "Sale",
      links: "Links",
      about: "About us",
      contact_us: "Contact us",
      socials: "Follow us",
      rights: "All rights reserved.",
      catalog: "Catalog",
      all: "All",
      sort_new: "Newest first",
      sort_cheap: "Cheapest first",
      sort_exp: "Most expensive first",
      nothing: "No books found.",
      empty_catalog: "No books have been added yet.",
      err_cfg: "Supabase is not configured. Put the publishable key in config.js.",
      err_load: "Data could not be loaded. Check your connection and reload.",
      author: "Author",
      category: "Category",
      back: "Back to catalog",
      not_found: "Book not found.",
      cart: "Cart",
      cart_empty: "Your cart is empty",
      cart_empty_p: "Pick your favourite books from the catalog.",
      remove: "Remove",
      total: "Total",
      clear: "Clear cart",
      order_hello: "Hello! I would like to order:",
      go_catalog: "Go to catalog",
      cat_business: "Business",
      cat_psychology: "Psychology",
      cat_self: "Personal growth",
      cat_literature: "Literature",
      cat_other: "Other +"
    }
  };

  let lang = localStorage.getItem("BOOKSPRIME_lang");
  if (!T[lang]) lang = "tj";

  const t = key => (T[lang] && T[lang][key]) || T.tj[key] || key;

  const money = n =>
    `${Number(n || 0).toLocaleString("en-US", {
      maximumFractionDigits: 2
    })} ${t("currency")}`;

  /* ---------- Cart ---------- */

  let BOOKS = [];
  let PUBLIC_BUNDLES = [];

  const getCart = () => {
    try {
      const value = JSON.parse(localStorage.getItem("BOOKSPRIME_cart"));
      return Array.isArray(value) ? value : [];
    } catch {
      return [];
    }
  };

  const setCart = cart => {
    localStorage.setItem("BOOKSPRIME_cart", JSON.stringify(cart));
    updateCount();
  };

  const cartQty = () =>
    getCart().reduce((total, item) => total + Number(item.qty || 0), 0);

  function updateCount() {
    const el = $("#cartCount");
    if (!el) return;

    const n = cartQty();
    el.textContent = n;
    el.style.display = n ? "flex" : "none";
  }

  function addToCart(id) {
    const book = BOOKS.find(item => String(item.id) === String(id));
    if (!book) return;

    const cart = getCart();
    const item = cart.find(x =>
      String(x.id) === String(id) && x.type !== "bundle"
    );

    if (item) {
      item.qty++;
    } else {
      cart.push({
        id: book.id,
        type: "book",
        title: book.title,
        price: Number(book.price),
        image_url: book.image_url,
        qty: 1
      });
    }

    setCart(cart);
    playCartSound("add");
    toast(t("added"));
  }

  function toast(message) {
    let el = $("#toast");

    if (!el) {
      el = document.createElement("div");
      el.id = "toast";
      el.className = "toast";
      el.innerHTML = `
        <span class="toast-check">✓</span>
        <span class="toast-text"></span>
      `;
      document.body.appendChild(el);
    }

    el.querySelector(".toast-text").textContent = message;
    el.classList.add("show");

    clearTimeout(el._t);
    el._t = setTimeout(() => el.classList.remove("show"), 1800);
  }

  /* ---------- Layout ---------- */

  function navItem(href, icon, label, active) {
    return `<a href="${href}" class="${active ? "on" : ""}">
      ${ICON[icon]}<span>${label}</span>
    </a>`;
  }

  function buildHeader() {
    const filter = params.get("filter");
    const sort = params.get("sort");
    const isCatalog = page === "catalog";
    const header = $("#site-header");

    if (!header) return;

    header.innerHTML = `
      <header class="top">
        <div class="top-in">
          <a href="index.html" class="logo">
            ${ICON.logo}
            <div>
              <b>BOOKSPRIME</b>
              <small>${t("slogan")}</small>
            </div>
          </a>

          <form class="search" id="hSearch">
            ${ICON.search}
            <input type="search" id="hSearchInput"
              placeholder="${t("ph_search")}"
              value="${esc(params.get("q") || "")}">
          </form>

          <div class="top-right">
            <div class="langs">
              ${["tj", "ru", "en"].map(l => `
                <button data-lang="${l}" class="${l === lang ? "on" : ""}">
                  ${l.toUpperCase()}
                </button>
              `).join("")}
            </div>

            <a href="cart.html" class="cart-link" aria-label="${t("cart")}">
              ${ICON.cart}
              <span class="cnt" id="cartCount">0</span>
            </a>
          </div>
        </div>

        <nav class="mainnav">
          <div class="in">
            ${navItem("index.html", "home", t("nav_home"), page === "home")}
            ${navItem("catalog.html", "list", t("nav_catalog"), isCatalog && !filter && !sort)}
            ${navItem("bundles.html", "gift", t("nav_bundles"), page === "bundles")}
            ${navItem("russian.html", "list", t("nav_russian"), page === "russian")}
            ${navItem("catalog.html?sort=new", "fire", t("nav_new"), isCatalog && sort === "new")}
            ${navItem("catalog.html?filter=popular", "star", t("nav_pop"), isCatalog && filter === "popular")}
            ${navItem("index.html#feedbackPanel", "chat", t("nav_fb"), false)}
            ${navItem("contact.html", "phone", t("nav_contact"), false)}
          </div>
        </nav>
      </header>
    `;

    const searchForm = $("#hSearch");

    if (searchForm) {
      searchForm.addEventListener("submit", event => {
        event.preventDefault();

        const q = $("#hSearchInput").value.trim();

        if (page === "catalog") {
          if (q) params.set("q", q);
          else params.delete("q");

          history.replaceState(null, "", "?" + params.toString());
          renderCatalog();
        } else {
          location.href = "catalog.html?q=" + encodeURIComponent(q);
        }
      });
    }

    $$("[data-lang]").forEach(button => {
      button.addEventListener("click", () => {
        localStorage.setItem("BOOKSPRIME_lang", button.dataset.lang);
        location.reload();
      });
    });

    updateCount();
  }

  function buildFooter() {
    const footer = $("#site-footer");
    if (!footer) return;

    const whatsapp = String(C.WHATSAPP || "").replace(/\D/g, "");
    const whatsappView = C.WHATSAPP_VIEW || C.WHATSAPP || "";
    const instagram = C.INSTAGRAM || "";
    const instagramView = C.INSTAGRAM_VIEW || "Instagram";
    const telegram = C.TELEGRAM || "";
    const telegramView = C.TELEGRAM_VIEW || "Telegram";
    const youtube = C.YOUTUBE || "";
    const tiktok = C.TIKTOK || "";

    footer.innerHTML = `
      <footer class="footer" id="contact">
        <div class="cols">
          <a href="index.html" class="logo">
            ${ICON.logo}
            <div>
              <b>BOOKSPRIME</b>
              <small>${t("slogan")}</small>
            </div>
          </a>

          <div>
            <h4>${t("links")}</h4>
            <ul>
              <li><a href="index.html">${t("nav_home")}</a></li>
              <li><a href="catalog.html">${t("nav_catalog")}</a></li>
              <li><a href="bundles.html">${t("nav_bundles")}</a></li>
              <li><a href="russian.html">${t("nav_russian")}</a></li>
              <li><a href="contact.html">${t("nav_contact")}</a></li>
            </ul>
          </div>

          <div class="contact">
            <h4>${t("contact_us")}</h4>
            <ul>
              ${whatsapp ? `
                <li>
                  ${ICON.phone}
                  <a href="https://wa.me/${encodeURIComponent(whatsapp)}"
                     target="_blank" rel="noopener">
                    ${esc(whatsappView)}
                  </a>
                </li>
              ` : ""}

              ${instagram ? `
                <li>
                  ${ICON.ig}
                  <a href="${esc(instagram)}" target="_blank" rel="noopener">
                    ${esc(instagramView)}
                  </a>
                </li>
              ` : ""}

              ${telegram ? `
                <li>
                  ${ICON.tg}
                  <a href="${esc(telegram)}" target="_blank" rel="noopener">
                    ${esc(telegramView)}
                  </a>
                </li>
              ` : ""}
            </ul>
          </div>

          <div>
            <h4>${t("socials")}</h4>
            <div class="socials">
              ${youtube ? `<a class="s-yt" href="${esc(youtube)}" target="_blank" rel="noopener" aria-label="YouTube">${ICON.yt}</a>` : ""}
              ${instagram ? `<a class="s-ig" href="${esc(instagram)}" target="_blank" rel="noopener" aria-label="Instagram">${ICON.ig}</a>` : ""}
              ${telegram ? `<a class="s-tg" href="${esc(telegram)}" target="_blank" rel="noopener" aria-label="Telegram">${ICON.tg}</a>` : ""}
              ${tiktok ? `<a class="s-tt" href="${esc(tiktok)}" target="_blank" rel="noopener" aria-label="TikTok">${ICON.tt}</a>` : ""}
            </div>
          </div>
        </div>

        <div class="copy">
          © ${new Date().getFullYear()} BOOKSPRIME. ${t("rights")}
        </div>
      </footer>

      <button class="to-top" id="toTop" aria-label="Up">
        ${ICON.up}
      </button>
    `;

    const up = $("#toTop");

    if (up) {
      up.addEventListener("click", () =>
        window.scrollTo({ top: 0, behavior: "smooth" })
      );

      window.addEventListener("scroll", () =>
        up.classList.toggle("show", window.scrollY > 400)
      );
    }
  }

  function applyI18n() {
    $$("[data-i18n]").forEach(el => {
      el.innerHTML = t(el.dataset.i18n);
    });

    $$("[data-i18n-ph]").forEach(el => {
      el.placeholder = t(el.dataset.i18nPh);
    });

    $$("[data-icon]").forEach(el => {
      el.innerHTML = ICON[el.dataset.icon] || "";
    });

    document.documentElement.lang = lang === "tj" ? "tg" : lang;
  }

  /* ---------- Data ---------- */

  async function loadBooks() {
    if (!DB) throw new Error("cfg");

    const { data, error } = await DB
      .from("books")
      .select("*")
      .eq("is_active", true)
      .order("created_at", { ascending: false });

    if (error) throw error;

    BOOKS = data || [];
    return BOOKS;
  }

  const errBox = error =>
    `<div class="notice error">${
      error && error.message === "cfg" ? t("err_cfg") : t("err_load")
    }</div>`;

  const isSale = book =>
    book.old_price && Number(book.old_price) > Number(book.price);

  const isNew = book =>
    book.created_at &&
    Date.now() - new Date(book.created_at).getTime() < 30 * 864e5;

  function card(book) {
    return `
      <article class="book-card">
        <a href="book.html?id=${encodeURIComponent(book.id)}" class="cover">
          ${isNew(book) ? `<span class="badge">${t("new")}</span>` : ""}
          ${isSale(book) ? `<span class="badge sale">${t("sale")}</span>` : ""}
          <img loading="lazy" src="${esc(book.image_url || "")}" alt="${esc(book.title)}">
        </a>

        <a class="b-title" href="book.html?id=${encodeURIComponent(book.id)}">
          ${esc(book.title)}
        </a>

        ${book.author ? `<div class="b-author">${esc(book.author)}</div>` : ""}

        <div class="b-price">
          ${money(book.price)}
          ${isSale(book) ? `<s>${money(book.old_price)}</s>` : ""}
        </div>

        <button class="btn btn-sm" data-add="${esc(book.id)}">
          ${ICON.cart}${t("add")}
        </button>
      </article>
    `;
  }

  const loader = '<div class="loader"></div>';

  /* ---------- Russian Book Detection ---------- */

  function isRussianBook(book) {
  const value = String(
    book.language ??
    book.lang ??
    book.book_language ??
    book.edition_language ??
    book.language_code ??
    ""
  ).toLowerCase().trim();

  return [
    "ru",
    "rus",
    "russian",
    "рус",
    "русӣ",
    "руси",
    "русский",
    "русский язык"
  ].includes(value);
}
  /* ---------- HOME PAGE ---------- */

  async function pageHome() {
    const newGrid = $("#newGrid");
    const popGrid = $("#popGrid");
    const popSec = $("#popSec");
    const bundleGrid = $("#bundleGrid");
    const russianGrid = $("#russianGrid");

    const bundleSec = $("#bundleSection");
    const russianSec = $("#russianSection");

    if (!newGrid) return;

    newGrid.innerHTML = loader;
    if (bundleGrid) bundleGrid.innerHTML = loader;
    if (russianGrid) russianGrid.innerHTML = loader;

    try {
      await loadBooks();
console.log("RUSSIAN DEBUG:", BOOKS.map(b => ({
  title: b.title,
  language: b.language,
  lang: b.lang,
  book_language: b.book_language,
  edition_language: b.edition_language
})));
      const books = [...BOOKS];

      const newest = [...books].sort((a, b) =>
        new Date(b.created_at || 0) - new Date(a.created_at || 0)
      );

      newGrid.innerHTML = newest.slice(0, 5).map(card).join("") ||
        `<div class="notice">${t("empty_catalog")}</div>`;

      const popular = books
        .filter(book => book.is_popular === true)
        .slice(0, 5);

      if (popSec && popGrid) {
        popSec.hidden = !popular.length;
        popGrid.innerHTML = popular.map(card).join("");
      }

      const russianBooks = books.filter(isRussianBook);

      if (russianGrid) {
        russianGrid.innerHTML = russianBooks.length
          ? russianBooks.slice(0, 5).map(card).join("")
          : `<div class="notice">${
              lang === "ru" ? "Русские книги пока не добавлены."
              : lang === "en" ? "No Russian-language books yet."
              : "Ҳоло китоби русӣ илова нашудааст."
            }</div>`;
      }

      if (russianSec) russianSec.hidden = false;

      if (bundleGrid) {
        const { data: bundles, error: bundleError } = await DB
          .from("book_bundles")
          .select("*")
          .eq("is_active", true)
          .order("created_at", { ascending: false });

        if (bundleError) throw bundleError;

        PUBLIC_BUNDLES = bundles || [];

        bundleGrid.innerHTML = PUBLIC_BUNDLES.length
          ? PUBLIC_BUNDLES.slice(0, 3).map(bundleCard).join("")
          : `<div class="notice">${
              lang === "ru" ? "Наборы пока не добавлены."
              : lang === "en" ? "No bundles yet."
              : "Ҳоло набор илова нашудааст."
            }</div>`;

        if (bundleSec) bundleSec.hidden = false;
      }
    } catch (error) {
      console.error("BOOKSPRIME HOME ERROR:", error);
      newGrid.innerHTML = errBox(error);
      if (bundleGrid) bundleGrid.innerHTML = errBox(error);
      if (russianGrid) russianGrid.innerHTML = errBox(error);
    }
  }

  /* ---------- RUSSIAN BOOKS PAGE ---------- */

  async function pageRussian() {
    // Supports both old and current HTML IDs
    const root = $("#russianRoot") || $("#russianGrid");
    if (!root) return;

    root.innerHTML = loader;

    try {
      await loadBooks();

      const russianBooks = BOOKS.filter(isRussianBook);

      root.innerHTML = russianBooks.length
        ? russianBooks.map(card).join("")
        : `<div class="notice">${
            lang === "ru" ? "Русские книги пока не добавлены."
            : lang === "en" ? "No Russian-language books yet."
            : "Ҳоло китоби русӣ илова нашудааст."
          }</div>`;
    } catch (error) {
      console.error("RUSSIAN BOOKS ERROR:", error);
      root.innerHTML = errBox(error);
    }
  }

  /* ---------- Catalog Categories ---------- */

  const CATEGORIES = [
    { key: "", label: "all" },
    { key: "business", label: "cat_business" },
    { key: "psychology", label: "cat_psychology" },
    { key: "self", label: "cat_self" },
    { key: "literature", label: "cat_literature" },
    { key: "other", label: "cat_other" }
  ];

  function normalizeCategory(value) {
    return String(value || "")
      .toLowerCase()
      .trim()
      .replace(/[ъь]/g, "")
      .replace(/ё/g, "е")
      .replace(/[\s_-]+/g, "");
  }

  function getCategoryKey(value) {
    const category = normalizeCategory(value);

    if (
      category.includes("бизнес") ||
      category.includes("business") ||
      category.includes("бизн")
    ) return "business";

    if (
      category.includes("психолог") ||
      category.includes("psycholog")
    ) return "psychology";

    if (
      category.includes("рушд") ||
      category.includes("саморазвит") ||
      category.includes("личност") ||
      category.includes("self") ||
      category.includes("personal")
    ) return "self";

    if (
      category.includes("адаби") ||
      category.includes("литератур") ||
      category.includes("literature") ||
      category.includes("classic") ||
      category.includes("классик")
    ) return "literature";

    return "other";
  }

  let catState = { cat: "" };

  async function pageCatalog() {
    const grid = $("#catGrid");
    const chips = $("#chips");
    const sortSel = $("#sortSel");

    if (!grid) return;

    grid.innerHTML = loader;

    if (sortSel) {
      sortSel.value = params.get("sort") || "new";

      sortSel.addEventListener("change", event => {
        params.set("sort", event.target.value);
        history.replaceState(null, "", "?" + params.toString());
        renderCatalog();
      });
    }

    try {
      await loadBooks();
    } catch (error) {
      console.error(error);
      grid.innerHTML = errBox(error);
      return;
    }

    catState.cat = "";

    if (chips) {
      chips.classList.add("catalog-chips");

      chips.innerHTML = CATEGORIES.map(category => `
        <button
          type="button"
          class="chip ${category.key === "" ? "on" : ""}"
          data-cat="${category.key}">
          ${t(category.label)}
        </button>
      `).join("");

      chips.addEventListener("click", event => {
        const button = event.target.closest(".chip");
        if (!button) return;

        catState.cat = button.dataset.cat;

        $$("#chips .chip").forEach(item =>
          item.classList.toggle("on", item === button)
        );

        renderCatalog();
      });
    }

    renderCatalog();
  }

  function renderCatalog() {
    const grid = $("#catGrid");
    if (!grid) return;

    const q = (params.get("q") || "").toLowerCase().trim();
    const filter = params.get("filter");
    const sort = params.get("sort") || "new";

    const searchInput = $("#hSearchInput");
    if (searchInput) searchInput.value = params.get("q") || "";

    let list = BOOKS.filter(book => {
      const matchesSearch =
        !q ||
        `${book.title} ${book.author || ""} ${book.category || ""}`
          .toLowerCase()
          .includes(q);

      const matchesCategory =
        !catState.cat ||
        getCategoryKey(book.category) === catState.cat;

      const matchesFilter =
        filter !== "popular" || book.is_popular;

      return matchesSearch && matchesCategory && matchesFilter;
    });

    if (sort === "cheap") {
      list.sort((a, b) => Number(a.price) - Number(b.price));
    } else if (sort === "exp") {
      list.sort((a, b) => Number(b.price) - Number(a.price));
    } else {
      list.sort((a, b) =>
        new Date(b.created_at || 0) - new Date(a.created_at || 0)
      );
    }

    grid.innerHTML = list.map(card).join("") || `
      <div class="notice">
        ${BOOKS.length ? t("nothing") : t("empty_catalog")}
      </div>
    `;
  }

  /* ---------- Book Page ---------- */

  async function pageBook() {
    const box = $("#bookBox");
    if (!box) return;

    const id = params.get("id");
    box.innerHTML = loader;

    if (!DB) {
      box.innerHTML = errBox({ message: "cfg" });
      return;
    }

    const { data, error } = await DB
      .from("books")
      .select("*")
      .eq("id", id || "")
      .eq("is_active", true)
      .maybeSingle();

    if (error) {
      console.error(error);
      box.innerHTML = errBox(error);
      return;
    }

    if (!data) {
      box.innerHTML = `<div class="notice">${t("not_found")}</div>`;
      return;
    }

    BOOKS = [data];
    document.title = data.title + " — BOOKSPRIME";

    box.innerHTML = `
      <div class="detail">
        <div class="pic">
          <img src="${esc(data.image_url || "")}" alt="${esc(data.title)}">
        </div>

        <div>
          <h1>${esc(data.title)}</h1>

          <div class="meta">
            ${data.author ? `${t("author")}: ${esc(data.author)}<br>` : ""}
            ${data.category ? `${t("category")}: ${esc(data.category)}` : ""}
          </div>

          <div class="price">
            ${money(data.price)}
            ${isSale(data) ? `<s>${money(data.old_price)}</s>` : ""}
          </div>

          <div class="desc">${esc(data.description)}</div>

          <button class="btn" data-add="${esc(data.id)}">
            ${ICON.cart}${t("add")}
          </button>
          <br>

          <a class="back" href="catalog.html">
            ${ICON.back}${t("back")}
          </a>
        </div>
      </div>
    `;
  }
/* =========================================
   BOOKSPRIME — PREMIUM BUNDLES
========================================= */

function bundleBookList(bundle) {
  const ids = Array.isArray(bundle.book_ids)
    ? bundle.book_ids.map(String)
    : [];

  return ids
    .map(id => BOOKS.find(book => String(book.id) === id))
    .filter(Boolean);
}

function bundleGift(bundle) {
  if (!bundle.gift_text && !bundle.gift_image_url) {
    return null;
  }

  return {
    title: bundle.gift_text || "Туҳфа",
    name: bundle.gift_text || "Туҳфа",
    image_url: bundle.gift_image_url || ""
  };
}

function bundlePrice(bundle) {
  return Number(bundle.bundle_price || 0);
}

function bundleOriginalPrice(bundle, books) {
  const total = books.reduce(
    (sum, book) => sum + Number(book.price || 0),
    0
  );

  return total > bundlePrice(bundle) ? total : 0;
}

function bundleItems(bundle) {
  const books = bundleBookList(bundle).map(book => ({
    title: book.title,
    image: book.image_url,
    price: book.price,
    type: "book"
  }));

  const gift = bundleGift(bundle);

  if (gift) {
    books.push({
      title: gift.title,
      image: gift.image_url,
      price: 0,
      type: "gift"
    });
  }

  return books;
}

function bundleCard(bundle) {
  const books = bundleBookList(bundle);
  const oldPrice = bundleOriginalPrice(bundle, books);
  const price = bundlePrice(bundle);

  const discount = oldPrice
    ? Math.round((1 - price / oldPrice) * 100)
    : 0;

  return `
    <article class="bp-premium-card">

      <div class="bp-premium-top">
        <span class="bp-premium-tag">🎁 КОМПЛЕКТ</span>
        <span class="bp-premium-count">
          ${books.length} КИТОБ
        </span>
      </div>

      <button
        type="button"
        class="bp-premium-preview"
        data-bundle-open="${esc(bundle.id)}">

        <div class="bp-premium-books">
          ${books.slice(0, 6).map((book, i) => `
            <div class="bp-premium-book"
                 style="--book-index:${i}">
              <img
                src="${esc(book.image_url || "")}"
                alt="${esc(book.title)}"
                loading="lazy">
            </div>
          `).join("")}
        </div>

        <span class="bp-premium-open">
          Дидани комплект →
        </span>
      </button>

      <div class="bp-premium-content">

        <h2>${esc(bundle.title)}</h2>

        <div class="bp-premium-price">
          ${money(price)}
          ${oldPrice ? `
            <del>${money(oldPrice)}</del>
          ` : ""}
        </div>

        ${discount ? `
          <span class="bp-premium-discount">
            −${discount}% ТАХФИФ
          </span>
        ` : ""}

        <button
          class="bp-premium-buy"
          type="button"
          data-bundle-add="${esc(bundle.id)}">
          ${ICON.cart}
          Ба корзина
        </button>

      </div>
    </article>
  `;
}

/* ---------- MODAL ---------- */

function renderBundleModal(bundle, index = 0) {
  const books = bundleBookList(bundle);
  const items = bundleItems(bundle);
  const selected = items[index] || items[0];

  if (!selected) return "";

  const price = bundlePrice(bundle);
  const oldPrice = bundleOriginalPrice(bundle, books);
  const gift = bundleGift(bundle);

  const titles = books.map(book => book.title).join("; ");

  return `
    <div class="bp-modal-overlay" data-bundle-modal>

      <div class="bp-modal">

        <button
          type="button"
          class="bp-modal-close"
          data-modal-close>
          ×
        </button>

        <h2 class="bp-modal-heading">КОМПЛЕКТ</h2>

        <div class="bp-modal-layout">

          <div class="bp-modal-left">

            <div class="bp-modal-main-image"
                 data-main-image>
              ${selected.image ? `
                <img
                  src="${esc(selected.image)}"
                  alt="${esc(selected.title)}">
              ` : `<span>🎁</span>`}
            </div>

            <div class="bp-modal-thumbs">

              ${items.map((item, i) => `
                <button
                  type="button"
                  class="bp-modal-thumb ${i === index ? "active" : ""}"
                  data-gallery-index="${i}">

                  ${item.image ? `
                    <img src="${esc(item.image)}"
                         alt="${esc(item.title)}">
                  ` : `<span>🎁</span>`}

                  ${item.type === "gift" ? `
                    <small>ТУҲФА</small>
                  ` : ""}
                </button>
              `).join("")}

            </div>

            <div class="bp-modal-selected">
              ${esc(selected.title)}
              ${selected.type === "gift"
                ? '<span>🎁 РОЙГОН</span>'
                : ""}
            </div>

          </div>

          <div class="bp-modal-info">

            <span class="bp-modal-popular">
              НАБОРИ МАХСУС
            </span>

            <h1>${esc(bundle.title)}</h1>

            <div class="bp-modal-orange">
              ${books.length} КИТОБ · ${money(price)}
            </div>

            <p class="bp-modal-description">
              ${books.length} китоб дар як комплект.
              ${titles ? `Китобҳо: ${esc(titles)}.` : ""}
              ${gift ? `Туҳфа: ${esc(gift.title)}.` : ""}
            </p>

            <div class="bp-modal-divider"></div>

            <div class="bp-modal-detail">
              <span>📖 Дар комплект:</span>
              <b>${books.length} китоб</b>
            </div>

            <div class="bp-modal-detail">
              <span>💰 Нарх:</span>
              <b>${money(price)}</b>
            </div>

            ${gift ? `
              <div class="bp-modal-detail">
                <span>🎁 Туҳфа:</span>
                <b>${esc(gift.title)}</b>
              </div>
            ` : ""}

            ${bundle.ends_at ? `
              <div class="bp-modal-detail">
                <span>📅 То санаи:</span>
                <b>${new Date(bundle.ends_at)
                  .toLocaleDateString("tg-TJ")}</b>
              </div>
            ` : ""}

          </div>

        </div>

        <div class="bp-modal-price">
          <span>Нарх</span>
          <div>
            ${money(price)}
            ${oldPrice ? `
              <del>${money(oldPrice)}</del>
            ` : ""}
          </div>
        </div>

        <button
          type="button"
          class="bp-modal-buy"
          data-bundle-add="${esc(bundle.id)}">
          ${ICON.cart}
          Ба корзина
        </button>

      </div>
    </div>
  `;
}

/* ---------- LOAD BUNDLES ---------- */

async function pageBundles() {
  const root = $("#bundlesRoot") || $("#bundleGrid");
  if (!root) return;

  root.innerHTML =
    '<div class="bp-loading">Наборҳо бор шуда истодаанд...</div>';

  if (!DB) {
    root.innerHTML = errBox({ message: "cfg" });
    return;
  }

  try {
    await loadBooks();

    const { data, error } = await DB
      .from("book_bundles")
      .select("*")
      .eq("is_active", true)
      .order("created_at", { ascending: false });

    if (error) throw error;

    PUBLIC_BUNDLES = data || [];

    if (!PUBLIC_BUNDLES.length) {
      root.innerHTML = `
        <div class="bp-empty">
          <span>🎁</span>
          <h2>Ҳоло набор нест</h2>
          <p>Наборҳои нав ба зудӣ пайдо мешаванд.</p>
        </div>
      `;
      return;
    }

    root.innerHTML = `
      <div class="bp-premium-grid">
        ${PUBLIC_BUNDLES.map(bundleCard).join("")}
      </div>
    `;

  } catch (error) {
    console.error("BUNDLES ERROR:", error);

    root.innerHTML = `
      <div class="bp-error">
        Наборҳо бор нашуданд.
        ${esc(error.message)}
      </div>
    `;
  }

  root.addEventListener("click", event => {
    const open = event.target.closest("[data-bundle-open]");
    const close = event.target.closest("[data-modal-close]");
    const thumb = event.target.closest("[data-gallery-index]");

    if (open) {
      const bundle = PUBLIC_BUNDLES.find(
        x => String(x.id) === open.dataset.bundleOpen
      );

      if (bundle) {
        root.insertAdjacentHTML(
          "beforeend",
          renderBundleModal(bundle)
        );
        document.body.classList.add("bp-modal-open");
      }
      return;
    }

    if (close || event.target.classList.contains("bp-modal-overlay")) {
      root.querySelector("[data-bundle-modal]")?.remove();
      document.body.classList.remove("bp-modal-open");
      return;
    }

    if (thumb) {
      const modal = root.querySelector("[data-bundle-modal]");
      const bundle = PUBLIC_BUNDLES.find(
        x => String(x.id) ===
        modal?.querySelector("[data-bundle-add]")?.dataset.bundleAdd
      );

      if (bundle && modal) {
        const index = Number(thumb.dataset.galleryIndex);
        const newModal = renderBundleModal(bundle, index);
        modal.outerHTML = newModal;
      }
    }
  });
}

/* ---------- ADD BUNDLE TO CART ---------- */

function addBundleToCart(id) {
  const bundle = PUBLIC_BUNDLES.find(
    item => String(item.id) === String(id)
  );

  if (!bundle) return;

  const books = bundleBookList(bundle);
  const gift = bundleGift(bundle);
  const cartId = `bundle:${bundle.id}`;

  const cart = getCart();

  const existing = cart.find(
    item => item.type === "bundle" &&
            String(item.id) === String(cartId)
  );

  if (existing) {
    existing.qty = Number(existing.qty || 0) + 1;
  } else {
    cart.push({
      id: cartId,
      type: "bundle",
      bundle_id: bundle.id,
      title: bundle.title,
      price: bundlePrice(bundle),
      old_price: bundleOriginalPrice(bundle, books),
      image_url: books[0]?.image_url ||
                 bundle.gift_image_url || "",
      books,
      gift,
      qty: 1
    });
  }

  setCart(cart);
  playCartSound("add");
  toast("Набор ба корзина илова шуд!");
}
  /* ---------- Cart Page ---------- */

  function pageCart() {
    const box = $("#cartBox");
    if (!box) return;

    const cart = getCart();

    if (!cart.length) {
      box.innerHTML = `
        <div class="empty">
          ${ICON.cart}
          <h2>${t("cart_empty")}</h2>
          <p>${t("cart_empty_p")}</p>
          <a class="btn" href="catalog.html">${t("go_catalog")}</a>
        </div>
      `;
      return;
    }

    const bookCount = cart.reduce(
      (sum, item) => sum + (
        item.type === "bundle"
          ? (Array.isArray(item.books) ? item.books.length : 1) *
            Math.max(0, Number(item.qty) || 0)
          : Math.max(0, Number(item.qty) || 0)
      ),
      0
    );

    const freeDelivery = bookCount >= 3;
    const remaining = Math.max(0, 3 - bookCount);
    const progress = Math.min(100, (bookCount / 3) * 100);

    const deliveryTitle = lang === "ru"
      ? "Бесплатная доставка"
      : lang === "en"
        ? "Free delivery"
        : "Доставкаи ройгон";

    const deliveryMessage = freeDelivery
      ? (
          lang === "ru"
            ? "🎉 Поздравляем! Доставка бесплатная!"
            : lang === "en"
              ? "🎉 Congratulations! Your delivery is free!"
              : "🎉 Табрик! Шумо доставкаи ройгон гирифтед!"
        )
      : (
          lang === "ru"
            ? `Добавьте ещё ${remaining} ${remaining === 1 ? "книгу" : "книги"} — и доставка будет бесплатной!`
            : lang === "en"
              ? `Add ${remaining} more book${remaining === 1 ? "" : "s"} to get free delivery!`
              : `Боз ${remaining} китоб илова кунед — доставка ройгон мешавад!`
        );

    const countLabel = lang === "ru"
      ? "книг"
      : lang === "en"
        ? "books"
        : "китоб";

    const total = cart.reduce(
      (sum, item) =>
        sum + Number(item.price || 0) * Number(item.qty || 0),
      0
    );

    box.innerHTML = `
      <div class="cart-wrap">
        <div>
          ${cart.map(item => `
            <div class="cart-item">
              <img
                src="${esc(item.image_url || "")}"
                alt="${esc(item.title || "")}">

              <div>
                <h3>${esc(item.title || "")}</h3>

                <div>
                  ${money(item.price)}
                  ${item.type === "bundle" ? '<span class="cart-bundle-tag">НАБОР</span>' : ""}
                </div>

                ${item.type === "bundle" ? `
                  <small class="cart-bundle-details">
                    ${(item.books || []).map(book =>
                      esc(book.title || book.name || "Китоб")
                    ).join(" · ")}
                    ${item.gift
                      ? ` · 🎁 ${esc(item.gift.title || item.gift.name || "Туҳфа")}`
                      : ""}
                  </small>
                ` : ""}

                <div class="qty">
                  <button data-dec="${esc(item.id)}" aria-label="-">−</button>
                  <b>${Number(item.qty) || 0}</b>
                  <button data-inc="${esc(item.id)}" aria-label="+">+</button>
                </div>
              </div>

              <div class="sum">
                ${money(Number(item.price || 0) * Number(item.qty || 0))}
                <button class="rm" data-rm="${esc(item.id)}">
                  ${t("remove")}
                </button>
              </div>
            </div>
          `).join("")}
        </div>

        <aside class="summary">
          <div style="
            background:#fff4e8;
            border:1px solid #ffd2a3;
            border-radius:14px;
            padding:16px;
            margin-bottom:18px;
            color:#222;
          ">
            <div style="font-size:17px;font-weight:800;margin-bottom:9px;">
              🚚 ${deliveryTitle}
            </div>

            <div style="font-size:14px;margin-bottom:12px;">
              ${deliveryMessage}
            </div>

            <div style="height:9px;background:#eadbca;border-radius:20px;overflow:hidden;">
              <div style="
                width:${progress}%;
                height:100%;
                background:#F58200;
                border-radius:20px;
                transition:width .3s;
              "></div>
            </div>

            <div style="font-size:12px;font-weight:700;margin-top:9px;color:#9b5200;">
              ${bookCount} / 3 ${countLabel}
            </div>

            ${freeDelivery ? `
              <div style="color:#168348;font-weight:800;margin-top:10px;">
                ✓ ${
                  lang === "ru"
                    ? "Доставка бесплатная"
                    : lang === "en"
                      ? "Free delivery unlocked"
                      : "Доставка ройгон шуд!"
                }
              </div>
            ` : ""}
          </div>

          <div class="row">
            <span>${t("total")}</span>
            <span>${money(total)}</span>
          </div>

          <button class="btn" id="orderBtn">
            ${ICON.cart}${t("order")}
          </button>

          <button class="btn btn-ghost" id="clearBtn">
            ${t("clear")}
          </button>
        </aside>
      </div>
    `;

    $("#orderBtn").onclick = () => {
      const whatsapp = String(C.WHATSAPP || "").replace(/\D/g, "");

      if (!whatsapp) {
        toast(
          lang === "ru"
            ? "Номер WhatsApp не настроен."
            : lang === "en"
              ? "WhatsApp number is not configured."
              : "Рақами WhatsApp дар config.js танзим нашудааст."
        );
        return;
      }

      const lines = cart.map(item => {
        if (item.type === "bundle") {
          const included = (item.books || [])
            .map(book => book.title || book.name)
            .filter(Boolean)
            .join(", ");

          const giftText = item.gift
            ? `; туҳфа: ${item.gift.title || item.gift.name || "китоб"}`
            : "";

          return `• НАБОР: ${item.title} × ${item.qty}
  Китобҳо: ${included}${giftText}
  Нарх: ${Number(item.price || 0) * Number(item.qty || 0)} TJS`;
        }

        return `• ${item.title} × ${item.qty} = ${
          Number(item.price || 0) * Number(item.qty || 0)
        } TJS`;
      });

      const deliveryLine = freeDelivery
        ? (
            lang === "ru"
              ? "🚚 Доставка: БЕСПЛАТНО"
              : lang === "en"
                ? "🚚 Delivery: FREE"
                : "🚚 Доставка: РОЙГОН"
          )
        : (
            lang === "ru"
              ? `🚚 До бесплатной доставки осталось ${remaining} книг.`
              : lang === "en"
                ? `🚚 Add ${remaining} more book(s) for free delivery.`
                : `🚚 Барои доставкаи ройгон боз ${remaining} китоб илова кардан лозим аст.`
          );

      const orderText =
        `${t("order_hello")}\n${lines.join("\n")}\n${t("total")}: ${total} TJS\n${deliveryLine}`;

      const url =
        `https://wa.me/${encodeURIComponent(whatsapp)}?text=${encodeURIComponent(orderText)}`;

      window.open(url, "_blank", "noopener");
    };

    $("#clearBtn").onclick = () => {
      setCart([]);
      pageCart();
    };
  }

  /* ---------- Global Clicks ---------- */

  document.addEventListener("click", event => {
    const target = event.target;
    if (!(target instanceof Element)) return;

    const bundleAdd = target.closest("[data-bundle-add]");

    if (bundleAdd) {
      addBundleToCart(bundleAdd.dataset.bundleAdd);
      return;
    }

    const add = target.closest("[data-add]");

    if (add) {
      addToCart(add.dataset.add);
      return;
    }

    const inc = target.closest("[data-inc]");
    const dec = target.closest("[data-dec]");
    const remove = target.closest("[data-rm]");

    if (inc || dec || remove) {
      let cart = getCart();

      const id =
        (inc && inc.dataset.inc) ||
        (dec && dec.dataset.dec) ||
        (remove && remove.dataset.rm);

      const item = cart.find(x => String(x.id) === String(id));
      if (!item) return;

      if (inc) item.qty = Number(item.qty || 0) + 1;
      if (dec) item.qty = Number(item.qty || 0) - 1;

      if (remove || item.qty < 1) {
        cart = cart.filter(x => String(x.id) !== String(id));
      }

      setCart(cart);
      pageCart();
    }
  });

  /* ---------- Init ---------- */

  buildHeader();
  buildFooter();
  applyI18n();

  if (page === "home") {
    pageHome();
  } else if (page === "catalog") {
    pageCatalog();
  } else if (page === "book") {
    pageBook();
  } else if (page === "cart") {
    pageCart();
  } else if (page === "bundles") {
    pageBundles();
  } else if (page === "russian") {
    pageRussian();
  }

})();
