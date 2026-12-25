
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
      }
    } catch (error) {
      newGrid.innerHTML = errBox(error);
      if (bundleGrid) bundleGrid.innerHTML = errBox(error);
      if (russianGrid) russianGrid.innerHTML = errBox(error);
    }
  }

  /* ---------- BUNDLE HELPERS ---------- */

  function bundleBookList(bundle) {
    const ids = Array.isArray(bundle.book_ids) ? bundle.book_ids : [];

    return ids.map(id => BOOKS.find(book =>
      String(book.id) === String(id)
    )).filter(Boolean);
  }

  function bundleCard(bundle) {
    const books = bundleBookList(bundle);
    const cover = bundle.cover_image_url ||
      books[0]?.image_url || "";

    const oldPrice = Number(bundle.old_price || 0);
    const price = Number(bundle.bundle_price || 0);
    const discount = oldPrice > price && oldPrice > 0
      ? Math.round((oldPrice - price) / oldPrice * 100)
      : 0;

    return `
      <article class="bp-premium-card">
        <a class="bp-premium-cover"
           href="bundles.html?id=${encodeURIComponent(bundle.id)}">
          ${discount ? `<span class="bp-premium-discount">−${discount}%</span>` : ""}
          <img src="${esc(cover)}" loading="lazy"
               alt="${esc(bundle.title)}">
        </a>

        <div class="bp-premium-info">
          <h3>${esc(bundle.title)}</h3>
          ${bundle.description ? `
            <p>${esc(bundle.description)}</p>
          ` : ""}

          <div class="bp-premium-books">
            <span>${ICON.gift}</span>
            <span>${books.length} китоб дар набор</span>
          </div>

          <div class="bp-premium-prices">
            <strong>${money(price)}</strong>
            ${oldPrice > price ? `<del>${money(oldPrice)}</del>` : ""}
          </div>

          <div class="bp-premium-actions">
            <button class="btn" data-bundle-add="${esc(bundle.id)}">
              ${ICON.cart}${t("add")}
            </button>
            <a href="bundles.html?id=${encodeURIComponent(bundle.id)}"
               class="bp-premium-details">
              Маълумоти бештар
            </a>
          </div>
        </div>
      </article>
    `;
  }

  function bundleItems(bundle) {
    return bundleBookList(bundle).map(book => ({
      id: book.id,
      title: book.title,
      image: book.image_url,
      price: Number(book.price || 0)
    }));
  }

  /* ---------- ADD BUNDLE TO CART ---------- */

  function addBundleToCart(id) {
    const bundle = PUBLIC_BUNDLES.find(item =>
      String(item.id) === String(id)
    );

    if (!bundle) return;

    const cart = getCart();
    const existing = cart.find(item =>
      item.type === "bundle" &&
      String(item.id) === String(bundle.id)
    );

    if (existing) {
      existing.qty = Number(existing.qty || 1) + 1;
    } else {
      cart.push({
        id: bundle.id,
        type: "bundle",
        title: bundle.title,
        price: Number(bundle.bundle_price || 0),
        old_price: Number(bundle.old_price || 0),
        image_url: bundle.cover_image_url ||
          bundleBookList(bundle)[0]?.image_url || "",
        description: bundle.description || "",
        book_ids: bundle.book_ids || [],
        qty: 1
      });
    }

    setCart(cart);
    playCartSound("add");
    toast(t("added"));
  }

  /* ---------- BUNDLE DETAILS MODAL ---------- */

  function closeBundleModal() {
    const modal = $("#bundleModal");
    if (modal) modal.remove();
    document.body.classList.remove("modal-open");
  }

  function renderBundleModal(bundle) {
    closeBundleModal();

    const books = bundleItems(bundle);
    const cover = bundle.cover_image_url ||
      books[0]?.image || "";

    const oldPrice = Number(bundle.old_price || 0);
    const price = Number(bundle.bundle_price || 0);

    const modal = document.createElement("div");
    modal.id = "bundleModal";
    modal.className = "bp-modal";

    modal.innerHTML = `
      <div class="bp-modal-backdrop" data-bundle-close></div>

      <section class="bp-modal-content" role="dialog"
               aria-modal="true" aria-label="${esc(bundle.title)}">

        <button class="bp-modal-close" data-bundle-close
                aria-label="Close">×</button>

        <div class="bp-modal-layout">
          <div class="bp-modal-image">
            <img id="bundleMainImage"
                 src="${esc(cover)}"
                 alt="${esc(bundle.title)}">
          </div>

          <div class="bp-modal-info">
            <span class="bp-modal-label">${ICON.gift} BOOKSPRIME НАБОР</span>

            <h2>${esc(bundle.title)}</h2>

            ${bundle.description ? `
              <p class="bp-modal-description">
                ${esc(bundle.description)}
              </p>
            ` : ""}

            <div class="bp-modal-price">
              <strong>${money(price)}</strong>
              ${oldPrice > price ? `<del>${money(oldPrice)}</del>` : ""}
            </div>

            <div class="bp-modal-includes">
              <h3>Дар дохили набор:</h3>

              ${books.map(book => `
                <div class="bp-modal-book">
                  <img src="${esc(book.image || "")}"
                       alt="${esc(book.title)}">
                  <div>
                    <b>${esc(book.title)}</b>
                    <small>${money(book.price)}</small>
                  </div>
                </div>
              `).join("")}

              ${bundle.gift_text ? `
                <div class="bp-modal-gift">
                  ${ICON.gift}
                  <span>${esc(bundle.gift_text)}</span>
                </div>
              ` : ""}
            </div>

            <button class="btn bp-modal-add"
                    data-bundle-add="${esc(bundle.id)}">
              ${ICON.cart} ${t("add")}
            </button>
          </div>
        </div>
      </section>
    `;

    document.body.appendChild(modal);
    document.body.classList.add("modal-open");

    modal.querySelectorAll("[data-bundle-close]").forEach(button => {
      button.addEventListener("click", closeBundleModal);
    });

    document.addEventListener("keydown", function escModal(event) {
      if (event.key === "Escape") {
        closeBundleModal();
        document.removeEventListener("keydown", escModal);
      }
    });
  }

  /* ---------- BUNDLES PAGE ---------- */

  async function pageBundles() {
    const grid = $("#bundlesGrid") || $("#bundleGrid");
    if (!grid) return;

    grid.innerHTML = loader;

    try {
      await loadBooks();

      const { data, error } = await DB
        .from("book_bundles")
        .select("*")
        .eq("is_active", true)
        .order("created_at", { ascending: false });

      if (error) throw error;

      PUBLIC_BUNDLES = data || [];

      const selectedId = params.get("id");

      if (selectedId) {
        const selected = PUBLIC_BUNDLES.find(item =>
          String(item.id) === String(selectedId)
        );

        if (selected) {
          grid.innerHTML = bundleCard(selected);
          renderBundleModal(selected);
          return;
        }
      }

      grid.innerHTML = PUBLIC_BUNDLES.length
        ? PUBLIC_BUNDLES.map(bundleCard).join("")
        : `<div class="notice">Ҳоло набор илова нашудааст.</div>`;

    } catch (error) {
      grid.innerHTML = errBox(error);
    }
  }

  /* ---------- CATALOG PAGE ---------- */

  async function renderCatalog() {
    const grid = $("#catalogGrid");
    if (!grid) return;

    grid.innerHTML = loader;

    try {
      await loadBooks();

      let list = [...BOOKS];

      const q = (params.get("q") || "").toLowerCase().trim();
      const filter = params.get("filter");
      const sort = params.get("sort");

      if (q) {
        list = list.filter(book =>
          [book.title, book.author, book.category]
            .some(value => String(value || "").toLowerCase().includes(q))
        );
      }

      if (filter === "popular") {
        list = list.filter(book => book.is_popular === true);
      }

      if (sort === "new") {
        list.sort((a, b) =>
          new Date(b.created_at || 0) - new Date(a.created_at || 0)
        );
      } else if (sort === "cheap") {
        list.sort((a, b) => Number(a.price) - Number(b.price));
      } else if (sort === "exp") {
        list.sort((a, b) => Number(b.price) - Number(a.price));
      }

      grid.innerHTML = list.length
        ? list.map(card).join("")
        : `<div class="notice">${t("nothing")}</div>`;

    } catch (error) {
      grid.innerHTML = errBox(error);
    }
  }

  /* ---------- BOOK DETAILS PAGE ---------- */

  async function pageBook() {
    const root = $("#bookDetails");
    if (!root) return;

    root.innerHTML = loader;

    try {
      await loadBooks();

      const id = params.get("id");
      const book = BOOKS.find(item => String(item.id) === String(id));

      if (!book) {
        root.innerHTML = `<div class="notice">${t("not_found")}</div>`;
        return;
      }

      root.innerHTML = `
        <div class="book-detail">
          <div class="book-detail-cover">
            <img src="${esc(book.image_url || "")}"
                 alt="${esc(book.title)}">
          </div>

          <div class="book-detail-info">
            <h1>${esc(book.title)}</h1>

            ${book.author ? `
              <p><b>${t("author")}:</b> ${esc(book.author)}</p>
            ` : ""}

            ${book.category ? `
              <p><b>${t("category")}:</b> ${esc(book.category)}</p>
            ` : ""}

            <div class="book-detail-price">
              <strong>${money(book.price)}</strong>
              ${isSale(book) ? `<del>${money(book.old_price)}</del>` : ""}
            </div>

            ${book.description ? `
              <div class="book-description">
                ${esc(book.description)}
              </div>
            ` : ""}

            <button class="btn" data-add="${esc(book.id)}">
              ${ICON.cart}${t("add")}
            </button>

            <a href="catalog.html" class="back-link">
              ${ICON.back}${t("back")}
            </a>
          </div>
        </div>
      `;

    } catch (error) {
      root.innerHTML = errBox(error);
    }
  }

  /* ---------- CART PAGE ---------- */

  function pageCart() {
    const root = $("#cartContent");
    if (!root) return;

    function render() {
      const cart = getCart();

      if (!cart.length) {
        root.innerHTML = `
          <div class="cart-empty">
            <div class="cart-empty-icon">${ICON.cart}</div>
            <h2>${t("cart_empty")}</h2>
            <p>${t("cart_empty_p")}</p>
            <a href="catalog.html" class="btn">${t("go_catalog")}</a>
          </div>
        `;
        updateCount();
        return;
      }

      const total = cart.reduce((sum, item) =>
        sum + Number(item.price || 0) * Number(item.qty || 1), 0
      );

      root.innerHTML = `
        <div class="cart-layout">
          <div class="cart-items">
            ${cart.map((item, index) => `
              <article class="cart-item">
                <div class="cart-item-image">
                  <img src="${esc(item.image_url || "")}"
                       alt="${esc(item.title)}">
                </div>

                <div class="cart-item-info">
                  <span class="cart-item-type">
                    ${item.type === "bundle" ? "НАБОР BOOKSPRIME" : "КИТОБ"}
                  </span>

                  <h3>${esc(item.title)}</h3>

                  ${item.description ? `
                    <p>${esc(item.description)}</p>
                  ` : ""}

                  <strong>${money(item.price)}</strong>

                  <div class="cart-quantity">
                    <button data-qty-minus="${index}" aria-label="Кам кардан">−</button>
                    <span>${Number(item.qty || 1)}</span>
                    <button data-qty-plus="${index}" aria-label="Зиёд кардан">+</button>
                  </div>

                  <button class="cart-remove" data-remove="${index}">
                    ${t("remove")}
                  </button>
                </div>

                <div class="cart-item-subtotal">
                  ${money(Number(item.price || 0) * Number(item.qty || 1))}
                </div>
              </article>
            `).join("")}
          </div>

          <aside class="cart-summary">
            <h2>${t("cart")}</h2>

            <div class="cart-summary-line">
              <span>${t("total")}</span>
              <strong>${money(total)}</strong>
            </div>

            <button class="btn cart-order" id="orderWhatsApp">
              ${ICON.phone} Фармоиш додан
            </button>

            <button class="cart-clear" id="clearCart">
              ${t("clear")}
            </button>
          </aside>
        </div>
      `;

      root.querySelectorAll("[data-qty-minus]").forEach(button => {
        button.addEventListener("click", () => {
          const index = Number(button.dataset.qtyMinus);
          const items = getCart();

          if (!items[index]) return;

          items[index].qty = Number(items[index].qty || 1) - 1;

          if (items[index].qty <= 0) items.splice(index, 1);

          setCart(items);
          render();
        });
      });

      root.querySelectorAll("[data-qty-plus]").forEach(button => {
        button.addEventListener("click", () => {
          const index = Number(button.dataset.qtyPlus);
          const items = getCart();

          if (!items[index]) return;

          items[index].qty = Number(items[index].qty || 1) + 1;

          setCart(items);
          render();
        });
      });

      root.querySelectorAll("[data-remove]").forEach(button => {
        button.addEventListener("click", () => {
          const index = Number(button.dataset.remove);
          const items = getCart();

          items.splice(index, 1);
          setCart(items);
          playCartSound("remove");
          render();
        });
      });

      const clear = $("#clearCart");

      if (clear) {
        clear.addEventListener("click", () => {
          if (!confirm("Сабад пурра тоза карда шавад?")) return;

          setCart([]);
          render();
        });
      }

      const order = $("#orderWhatsApp");

      if (order) {
        order.addEventListener("click", () => {
          const phone = String(C.WHATSAPP || "").replace(/\D/g, "");

          if (!phone) {
            toast("Рақами WhatsApp дар config.js танзим нашудааст.");
            return;
          }

          const items = getCart();

          let message = t("order_hello") + "\n\n";

          items.forEach((item, index) => {
            message += `${index + 1}. ${item.title}\n`;
            message += `   Миқдор: ${item.qty}\n`;
            message += `   Нарх: ${money(item.price)}\n\n`;
          });

          const sum = items.reduce((total, item) =>
            total + Number(item.price || 0) * Number(item.qty || 1), 0
          );

          message += `ҶАМЪ: ${money(sum)}`;

          window.open(
            `https://wa.me/${phone}?text=${encodeURIComponent(message)}`,
            "_blank",
            "noopener"
          );
        });
      }

      updateCount();
    }

    render();
  }

  /* ---------- RUSSIAN BOOKS PAGE ---------- */

  async function pageRussian() {
    const grid = $("#russianGrid") || $("#catalogGrid");
    if (!grid) return;

    grid.innerHTML = loader;

    try {
      await loadBooks();

      const books = BOOKS.filter(isRussianBook);

      grid.innerHTML = books.length
        ? books.map(card).join("")
        : `<div class="notice">${
            lang === "ru"
              ? "Русские книги пока не добавлены."
              : "Ҳоло китоби русӣ илова нашудааст."
          }</div>`;

    } catch (error) {
      grid.innerHTML = errBox(error);
    }
  }

  /* ---------- FEEDBACK ---------- */

  async function pageFeedback() {
    const root = $("#feedbackList");
    if (!root || !DB) return;

    try {
      const { data, error } = await DB
        .from("feedback")
        .select("*")
        .eq("is_approved", true)
        .order("created_at", { ascending: false });

      if (error) throw error;

      root.innerHTML = (data || []).map(item => `
        <article class="feedback-card">
          <h3>${esc(item.name)}</h3>
          <p>${esc(item.message)}</p>
        </article>
      `).join("") || `<div class="notice">Ҳоло фикру мулоҳиза нест.</div>`;

    } catch (error) {
      root.innerHTML = `<div class="notice error">${esc(error.message)}</div>`;
    }
  }

  async function submitFeedback(event) {
    event.preventDefault();

    const form = event.currentTarget;
    const name = $("#feedbackName")?.value.trim();
    const message = $("#feedbackMessage")?.value.trim();
    const status = $("#feedbackStatus");

    if (!name || !message) {
      if (status) status.textContent = "Ном ва фикри худро нависед.";
      return;
    }

    if (!DB) {
      if (status) status.textContent = t("err_cfg");
      return;
    }

    const button = form.querySelector('button[type="submit"]');

    if (button) button.disabled = true;

    try {
      const { error } = await DB.from("feedback").insert({
        name,
        message,
        is_approved: false
      });

      if (error) throw error;

      form.reset();

      if (status) {
        status.textContent = "Ташаккур! Фикри шумо барои санҷиш фиристода шуд.";
      }

    } catch (error) {
      if (status) status.textContent = "Хато: " + error.message;
    } finally {
      if (button) button.disabled = false;
    }
  }

  /* ---------- EVENT HANDLERS ---------- */

  function bindEvents() {
    document.addEventListener("click", event => {
      const addButton = event.target.closest("[data-add]");

      if (addButton) {
        event.preventDefault();

        const id = addButton.dataset.add;
        const book = BOOKS.find(item => String(item.id) === String(id));

        if (book) addToCart(book);

        return;
      }

      const bundleButton = event.target.closest("[data-bundle-add]");

      if (bundleButton) {
        event.preventDefault();

        const id = bundleButton.dataset.bundleAdd;
        const bundle = PUBLIC_BUNDLES.find(item => String(item.id) === String(id));

        if (bundle) addBundleToCart(bundle);

        return;
      }

      const closeButton = event.target.closest("[data-close-bundle]");

      if (closeButton) {
        closeBundleModal();
        return;
      }

      const langButton = event.target.closest("[data-lang]");

      if (langButton) {
        const nextLang = langButton.dataset.lang;

        if (["tj", "ru", "en"].includes(nextLang)) {
          lang = nextLang;
          localStorage.setItem("BOOKSPRIME_lang", lang);
          location.reload();
        }
      }
    });

    document.addEventListener("submit", event => {
      if (event.target.matches("#feedbackForm")) {
        submitFeedback(event);
      }
    });

    document.addEventListener("keydown", event => {
      if (event.key === "Escape") {
        closeBundleModal();
      }
    });
  }

  /* ---------- SEARCH ---------- */

  function bindSearch() {
    const search = $("#siteSearch");
    if (!search) return;

    search.addEventListener("keydown", event => {
      if (event.key !== "Enter") return;

      const query = search.value.trim();

      if (query) {
        location.href = `catalog.html?q=${encodeURIComponent(query)}`;
      }
    });
  }

  /* ---------- LANGUAGE ---------- */

  function initLanguage() {
    document.querySelectorAll("[data-current-lang]").forEach(element => {
      element.textContent = lang.toUpperCase();
    });
  }

  /* ---------- PAGE INITIALIZATION ---------- */

  async function initPage() {
    buildHeader();
    buildFooter();
    applyI18n();
    updateCount();

    bindEvents();
    bindSearch();
    initLanguage();

    if (page === "index.html" || page === "") {
      await pageHome();
      await pageFeedback();
    }

    if (page === "catalog.html") {
      await renderCatalog();
    }

    if (page === "book.html") {
      await pageBook();
    }

    if (page === "cart.html") {
      pageCart();
    }

    if (page === "bundles.html") {
      await pageBundles();
    }

    if (page === "russian.html") {
      await pageRussian();
    }

    if (page === "contact.html") {
      // Саҳифаи тамос аз HTML истифода мебарад.
    }
  }

  /* ---------- START ---------- */

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initPage);
  } else {
    initPage();
  }

})();
