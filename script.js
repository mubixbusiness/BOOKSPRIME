/* KITOBPRIME — Customer Website Script */
(function () {
  "use strict";

  // KITOBPRIME — Sound Effects
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  const soundContext = AudioContextClass ? new AudioContextClass() : null;

  function playSound(type) {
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
    } else if (type === "remove") {
      oscillator.type = "triangle";
      oscillator.frequency.setValueAtTime(420, now);
      oscillator.frequency.exponentialRampToValueAtTime(180, now + 0.12);
    } else {
      oscillator.type = "sine";
      oscillator.frequency.setValueAtTime(520, now);
      oscillator.frequency.exponentialRampToValueAtTime(300, now + 0.1);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.12, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);

    oscillator.start(now);
    oscillator.stop(now + 0.2);
  }

  const C = window.KITOBPRIME_CONFIG || {};
  const DB = window.KITOBPRIME_DB || {};

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

  const page = document.body.dataset.page || "home";

  const STORAGE_CART = "KITOBPRIME_cart";
  const STORAGE_LANG = "KITOBPRIME_lang";

  const LANGUAGES = ["tg", "ru", "en"];

  let currentLang = localStorage.getItem(STORAGE_LANG) || "tg";

  if (!LANGUAGES.includes(currentLang)) {
    currentLang = "tg";
  }

  let BOOKS = [];
  let PUBLIC_BUNDLES = [];
  let EBOOKS = [];
  let FEEDBACK = [];

  let cart = getCart();

  const translations = {
    tg: {
      home: "Асосӣ",
      catalog: "Каталог",
      bundles: "Наборҳои китобӣ",
      russian: "Китобҳои русӣ",
      ebooks: "Китобҳои электронӣ",
      new: "Китобҳои нав",
      popular: "Китобҳои машҳур",
      feedback: "Фикрҳо",
      contact: "Бо мо тамос",
      search: "Ҷустуҷӯи китоб...",
      add: "Ба сабад",
      added: "Илова шуд",
      details: "Маълумоти бештар",
      price: "Нарх",
      author: "Муаллиф",
      category: "Категория",
      description: "Тавсиф",
      empty: "Ҳоло китоб нест.",
      loading: "Бор шуда истодааст...",
      error: "Маълумот бор нашуд.",
      cart: "Сабад",
      emptyCart: "Сабади шумо холӣ аст.",
      total: "Ҳамагӣ",
      order: "Фармоиш тавассути WhatsApp",
      quantity: "Миқдор",
      remove: "Нест кардан",
      close: "Пӯшидан",
      name: "Ном",
      phone: "Рақами телефон",
      message: "Паём",
      send: "Фиристодан",
      feedbackTitle: "Фикри худро нависед",
      feedbackPlaceholder: "Фикри худро нависед...",
      thankYou: "Ташаккур барои фикратон!",
      bundleLabel: "Набори махсус",
      ebookLabel: "Китоби электронӣ",
      noResults: "Ягон натиҷа ёфт нашуд.",
      freeDelivery: "Расонидани ройгон дар Душанбе аз 3 китоб",
      delivery: "Расонидан",
      insideDushanbe: "Дар дохили Душанбе",
      outsideDushanbe: "Берун аз Душанбе",
      audiobookSoon: "Аудиокитобҳо дар ҳоли омодасозӣ ҳастанд.",
      currency: "сомонӣ",
      oldPrice: "Нархи пешина",
      newPrice: "Нархи нав",
      all: "Ҳама",
      popularTitle: "Китобҳои машҳур",
      newTitle: "Китобҳои нав",
      catalogTitle: "Каталоги китобҳо",
      bundlesTitle: "Наборҳои китобӣ",
      russianTitle: "Китобҳои русӣ",
      ebooksTitle: "Китобҳои электронӣ",
      contactTitle: "Бо мо тамос гиред",
      feedbackHeading: "Фикру пешниҳодҳои шумо",
      continueShopping: "Идома додани харид",
      orderEmpty: "Аввал ба сабад китоб илова кунед.",
      selectDelivery: "Навъи расониданро интихоб кунед.",
      deliveryNote: "Барои 3 ё зиёда китоби оддӣ расонидан дар Душанбе ройгон аст.",
      bundle: "Набор",
      book: "Китоб",
      ebook: "Китоби электронӣ",
      success: "Амалиёт бомуваффақият анҷом ёфт."
    },

    ru: {
      home: "Главная",
      catalog: "Каталог",
      bundles: "Книжные наборы",
      russian: "Русские книги",
      ebooks: "Электронные книги",
      new: "Новинки",
      popular: "Популярные",
      feedback: "Отзывы",
      contact: "Контакты",
      search: "Поиск книги...",
      add: "В корзину",
      added: "Добавлено",
      details: "Подробнее",
      price: "Цена",
      author: "Автор",
      category: "Категория",
      description: "Описание",
      empty: "Пока книг нет.",
      loading: "Загрузка...",
      error: "Не удалось загрузить данные.",
      cart: "Корзина",
      emptyCart: "Ваша корзина пуста.",
      total: "Итого",
      order: "Заказать через WhatsApp",
      quantity: "Количество",
      remove: "Удалить",
      close: "Закрыть",
      name: "Имя",
      phone: "Номер телефона",
      message: "Сообщение",
      send: "Отправить",
      feedbackTitle: "Оставьте свой отзыв",
      feedbackPlaceholder: "Напишите ваш отзыв...",
      thankYou: "Спасибо за ваш отзыв!",
      bundleLabel: "Специальный набор",
      ebookLabel: "Электронная книга",
      noResults: "Ничего не найдено.",
      freeDelivery: "Бесплатная доставка по Душанбе от 3 книг",
      delivery: "Доставка",
      insideDushanbe: "По Душанбе",
      outsideDushanbe: "За пределы Душанбе",
      audiobookSoon: "Аудиокниги находятся в разработке.",
      currency: "сомони",
      oldPrice: "Старая цена",
      newPrice: "Новая цена",
      all: "Все",
      popularTitle: "Популярные книги",
      newTitle: "Новые книги",
      catalogTitle: "Каталог книг",
      bundlesTitle: "Книжные наборы",
      russianTitle: "Русские книги",
      ebooksTitle: "Электронные книги",
      contactTitle: "Свяжитесь с нами",
      feedbackHeading: "Ваши отзывы и предложения",
      continueShopping: "Продолжить покупки",
      orderEmpty: "Сначала добавьте книги в корзину.",
      selectDelivery: "Выберите способ доставки.",
      deliveryNote: "При покупке 3 и более обычных книг доставка по Душанбе бесплатная.",
      bundle: "Набор",
      book: "Книга",
      ebook: "Электронная книга",
      success: "Операция успешно выполнена."
    },

    en: {
      home: "Home",
      catalog: "Catalog",
      bundles: "Book Sets",
      russian: "Russian Books",
      ebooks: "E-books",
      new: "New Books",
      popular: "Popular Books",
      feedback: "Reviews",
      contact: "Contact",
      search: "Search books...",
      add: "Add to cart",
      added: "Added",
      details: "More details",
      price: "Price",
      author: "Author",
      category: "Category",
      description: "Description",
      empty: "No books available yet.",
      loading: "Loading...",
      error: "Could not load data.",
      cart: "Cart",
      emptyCart: "Your cart is empty.",
      total: "Total",
      order: "Order via WhatsApp",
      quantity: "Quantity",
      remove: "Remove",
      close: "Close",
      name: "Name",
      phone: "Phone number",
      message: "Message",
      send: "Send",
      feedbackTitle: "Write your review",
      feedbackPlaceholder: "Write your review...",
      thankYou: "Thank you for your feedback!",
      bundleLabel: "Special set",
      ebookLabel: "E-book",
      noResults: "No results found.",
      freeDelivery: "Free delivery in Dushanbe for 3+ books",
      delivery: "Delivery",
      insideDushanbe: "Inside Dushanbe",
      outsideDushanbe: "Outside Dushanbe",
      audiobookSoon: "Audiobooks are currently in preparation.",
      currency: "TJS",
      oldPrice: "Old price",
      newPrice: "New price",
      all: "All",
      popularTitle: "Popular Books",
      newTitle: "New Books",
      catalogTitle: "Book Catalog",
      bundlesTitle: "Book Sets",
      russianTitle: "Russian Books",
      ebooksTitle: "E-books",
      contactTitle: "Contact Us",
      feedbackHeading: "Your Feedback",
      continueShopping: "Continue Shopping",
      orderEmpty: "Add books to your cart first.",
      selectDelivery: "Choose a delivery method.",
      deliveryNote: "Free delivery in Dushanbe when buying 3 or more regular books.",
      bundle: "Set",
      book: "Book",
      ebook: "E-book",
      success: "Operation completed successfully."
    }
  };

  const T = key => translations[currentLang]?.[key] || translations.tg[key] || key;

  function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;"
    })[char]);
  }

  function money(value) {
    const amount = Number(value) || 0;

    return `${amount.toLocaleString("ru-RU")} ${T("currency")}`;
  }

  function getCart() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_CART) || "[]");
      return Array.isArray(saved) ? saved : [];
    } catch {
      return [];
    }
  }

  function saveCart() {
    localStorage.setItem(STORAGE_CART, JSON.stringify(cart));
    updateCartCount();
  }

  function updateCartCount() {
    const count = cart.reduce((sum, item) => {
      return sum + Math.max(0, Number(item.qty) || 0);
    }, 0);

    $$("[data-cart-count], .cart-count, #cartCount").forEach(element => {
      element.textContent = String(count);
      element.classList.toggle("is-empty", count === 0);
    });
  }

  function getBookImage(book) {
    return book.image_url ||
      book.image ||
      book.cover_url ||
      book.cover ||
      "./images/no-book.png";
  }

  function getBookTitle(book) {
    return book.title || book.name || "Китоб";
  }

  function getBookPrice(book) {
    return Number(book.price) || 0;
  }

  function getBookId(book) {
    return String(book.id ?? book.title ?? "");
  }

  function isRussianBook(book) {
    const language = String(
      book.language || book.lang || book.book_language || ""
    ).toLowerCase();

    return [
      "ru",
      "rus",
      "russian",
      "рус",
      "русӣ",
      "руси",
      "русский",
      "русский язык"
    ].some(value => language.includes(value));
  }

  function bookCard(book) {
    const id = escapeHTML(getBookId(book));
    const title = escapeHTML(getBookTitle(book));
    const author = escapeHTML(book.author || "");
    const image = escapeHTML(getBookImage(book));
    const price = money(getBookPrice(book));
    const oldPrice = Number(book.old_price) || 0;

    return `
      <article class="book-card" data-book-id="${id}">
        <div class="book-card-image">
          <img
            src="${image}"
            alt="${title}"
            loading="lazy"
            onerror="this.src='./images/no-book.png'"
          >
        </div>

        <div class="book-card-content">
          <h3>${title}</h3>

          ${author ? `<p class="book-author">${author}</p>` : ""}

          <div class="book-card-prices">
            <strong>${price}</strong>
            ${
              oldPrice > getBookPrice(book)
                ? `<del>${money(oldPrice)}</del>`
                : ""
            }
          </div>

          <button
            class="book-add-btn"
            type="button"
            data-add-book="${id}"
          >
            ${T("add")}
          </button>
        </div>
      </article>
    `;
  }

  function renderBooks(container, books) {
    if (!container) return;

    if (!books.length) {
      container.innerHTML = `<p class="empty-message">${T("empty")}</p>`;
      return;
    }

    container.innerHTML = books.map(bookCard).join("");
  }

  function findBook(id) {
    return BOOKS.find(book => getBookId(book) === String(id));
  }

  function addBookToCart(id) {
    const book = findBook(id);

    if (!book) return;

    const cartId = `book:${getBookId(book)}`;

    const existing = cart.find(item => item.cartId === cartId);

    if (existing) {
      existing.qty = (Number(existing.qty) || 0) + 1;
    } else {
      cart.push({
        cartId,
        id: book.id,
        type: "book",
        title: getBookTitle(book),
        price: getBookPrice(book),
        image: getBookImage(book),
        qty: 1
      });
    }

    saveCart();
    playSound("add");
    renderCart();

    const button = $(`[data-add-book="${CSS.escape(String(id))}"]`);

    if (button) {
      const original = button.textContent;
      button.textContent = T("added");
      button.classList.add("added");

      setTimeout(() => {
        button.textContent = original;
        button.classList.remove("added");
      }, 900);
    }
  }

  function bundleName(bundle) {
    return bundle.name || bundle.title || T("bundleLabel");
  }

  function bundleImage(bundle) {
    return bundle.image_url ||
      bundle.image ||
      bundle.cover_url ||
      "./images/no-book.png";
  }

  function bundlePrice(bundle) {
    return Number(bundle.price) || 0;
  }

  function bundleCard(bundle) {
    const id = escapeHTML(bundle.id);
    const name = escapeHTML(bundleName(bundle));
    const image = escapeHTML(bundleImage(bundle));

    return `
      <article class="book-card bundle-card">
        <div class="book-card-image bundle-card-image">
          <img
            src="${image}"
            alt="${name}"
            loading="lazy"
            onerror="this.src='./images/no-book.png'"
          >
        </div>

        <div class="book-card-content">
          <span class="bundle-label">${T("bundleLabel")}</span>
          <h3>${name}</h3>

          ${
            bundle.description
              ? `<p>${escapeHTML(bundle.description)}</p>`
              : ""
          }

          <div class="book-card-prices">
            <strong>${money(bundlePrice(bundle))}</strong>
          </div>

          <button
            type="button"
            class="book-add-btn"
            data-add-bundle="${id}"
          >
            ${T("add")}
          </button>
        </div>
      </article>
    `;
  }

  function renderBundles(container) {
    if (!container) return;

    if (!PUBLIC_BUNDLES.length) {
      container.innerHTML = `<p class="empty-message">${T("empty")}</p>`;
      return;
    }

    container.innerHTML = PUBLIC_BUNDLES.map(bundleCard).join("");
  }

  function addBundleToCart(id) {
    const bundle = PUBLIC_BUNDLES.find(
      item => String(item.id) === String(id)
    );

    if (!bundle) return;

    const cartId = `bundle:${bundle.id}`;

    const existing = cart.find(item => item.cartId === cartId);

    if (existing) {
      existing.qty = (Number(existing.qty) || 0) + 1;
    } else {
      cart.push({
        cartId,
        id: bundle.id,
        type: "bundle",
        title: bundleName(bundle),
        price: bundlePrice(bundle),
        image: bundleImage(bundle),
        qty: 1,
        books: Array.isArray(bundle.book_ids) ? bundle.book_ids : []
      });
    }

    saveCart();
    playSound("add");
    renderCart();
  }

  function addEbookToCart(ebook) {
    const id = String(ebook.id);
    const cartId = `ebook:${id}`;

    const existing = cart.find(item => item.cartId === cartId);

    if (existing) {
      existing.qty = (Number(existing.qty) || 0) + 1;
    } else {
      cart.push({
        cartId,
        id: ebook.id,
        type: "ebook",
        title: ebook.title || ebook.name || T("ebook"),
        price: Number(ebook.price) || 0,
        image: getBookImage(ebook),
        qty: 1
      });
    }

    saveCart();
    playSound("add");
    renderCart();
  }

  function removeCartItem(cartId) {
    cart = cart.filter(item => item.cartId !== cartId);
    saveCart();
    playSound("remove");
    renderCart();
  }

  function changeCartQuantity(cartId, change) {
    const item = cart.find(row => row.cartId === cartId);

    if (!item) return;

    item.qty = Math.max(1, (Number(item.qty) || 1) + change);

    saveCart();
    renderCart();
  }

  function cartTotal() {
    return cart.reduce((sum, item) => {
      return sum + (Number(item.price) || 0) *
        Math.max(0, Number(item.qty) || 0);
    }, 0);
  }

  function cartBookCount() {
    return cart.reduce((sum, item) => {
      if (item.type === "ebook") return sum;

      const qty = Math.max(0, Number(item.qty) || 0);

      if (item.type === "bundle") {
        const includedBooks = Array.isArray(item.books)
          ? item.books.length
          : 1;

        return sum + Math.max(1, includedBooks) * qty;
      }

      return sum + qty;
    }, 0);
  }

  function renderCart() {
    const container = $("#cartItems, [data-cart-items]");
    const totalElement = $("#cartTotal, [data-cart-total]");

    updateCartCount();

    if (!container) return;

    if (!cart.length) {
      container.innerHTML = `<p class="empty-cart">${T("emptyCart")}</p>`;

      if (totalElement) {
        totalElement.textContent = money(0);
      }

      return;
    }

    container.innerHTML = cart.map(item => {
      const id = escapeHTML(item.cartId);
      const title = escapeHTML(item.title);
      const image = escapeHTML(item.image || "./images/no-book.png");
      const qty = Math.max(1, Number(item.qty) || 1);

      return `
        <div class="cart-item">
          <img src="${image}" alt="${title}" loading="lazy">

          <div class="cart-item-info">
            <h4>${title}</h4>
            <strong>${money(item.price)}</strong>

            <div class="cart-quantity">
              <button
                type="button"
                data-cart-minus="${id}"
                aria-label="Минус"
              >−</button>

              <span>${qty}</span>

              <button
                type="button"
                data-cart-plus="${id}"
                aria-label="Плюс"
              >+</button>
            </div>
          </div>

          <button
            type="button"
            class="cart-remove"
            data-cart-remove="${id}"
            aria-label="${T("remove")}"
          >×</button>
        </div>
      `;
    }).join("");

    if (totalElement) {
      totalElement.textContent = money(cartTotal());
    }

    const deliveryInfo = $("#deliveryInfo");

    if (deliveryInfo) {
      const count = cartBookCount();

      deliveryInfo.textContent = count >= 3
        ? T("freeDelivery")
        : T("deliveryNote");
    }
  }

  function openCart() {
    const panel = $("#cartPanel, .cart-panel, [data-cart-panel]");

    if (panel) {
      panel.classList.add("active", "open");
      document.body.classList.add("cart-open");
    }

    renderCart();
  }

  function closeCart() {
    const panel = $("#cartPanel, .cart-panel, [data-cart-panel]");

    if (panel) {
      panel.classList.remove("active", "open");
      document.body.classList.remove("cart-open");
    }
  }

  function orderWhatsApp() {
    if (!cart.length) {
      alert(T("orderEmpty"));
      return;
    }

    const onlyEbooks = cart.every(item => item.type === "ebook");

    const lines = cart.map(item => {
      const subtotal = (Number(item.price) || 0) *
        (Number(item.qty) || 1);

      return `• ${item.title} — ${item.qty} × ${money(item.price)} = ${money(subtotal)}`;
    });

    const total = cartTotal();
    const count = cartBookCount();

    let deliveryText = "";

    if (!onlyEbooks) {
      deliveryText = count >= 3
        ? T("freeDelivery")
        : T("deliveryNote");
    }

    const message = [
      "Салом! Ман мехоҳам фармоиш диҳам.",
      "",
      ...lines,
      "",
      `${T("total")}: ${money(total)}`,
      deliveryText ? `\n${deliveryText}` : "",
      "",
      "KITOBPRIME"
    ].join("\n");

    const phone = String(
      C.whatsapp ||
      C.whatsappNumber ||
      "+992119910064"
    ).replace(/[^\d]/g, "");

    const url = `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;

    window.open(url, "_blank", "noopener,noreferrer");
  }

  function getSupabase() {
    return window.supabaseClient ||
      window.supabase ||
      DB.client ||
      DB.supabase ||
      null;
  }

  async function loadBooks() {
    const client = getSupabase();

    if (!client) {
      console.error("KITOBPRIME: Supabase client not found.");
      return [];
    }

    try {
      const { data, error } = await client
        .from("books")
        .select("*")
        .eq("is_active", true)
        .order("created_at", { ascending: false });

      if (error) throw error;

      return Array.isArray(data) ? data : [];
    } catch (error) {
      console.error("KITOBPRIME: books loading error:", error);
      return [];
    }
  }

  async function loadBundles() {
    const client = getSupabase();

    if (!client) return [];

    try {
      const { data, error } = await client
        .from("book_bundles")
        .select("*")
        .eq("is_active", true)
        .order("created_at", { ascending: false });

      if (error) throw error;

      return Array.isArray(data) ? data : [];
    } catch (error) {
      console.error("KITOBPRIME: bundles loading error:", error);
      return [];
    }
  }

  async function loadEbooks() {
    const client = getSupabase();

    if (!client) return [];

    try {
      const { data, error } = await client
        .from("ebook_images")
        .select("*")
        .eq("is_active", true)
        .order("created_at", { ascending: false });

      if (error) throw error;

      return Array.isArray(data) ? data : [];
    } catch (error) {
      console.error("KITOBPRIME: ebooks loading error:", error);
      return [];
    }
  }

  function applyLanguage() {
    document.documentElement.lang = currentLang;

    $$("[data-i18n]").forEach(element => {
      const key = element.dataset.i18n;
      if (key && T(key)) {
        element.textContent = T(key);
      }
    });

    $$("[data-i18n-placeholder]").forEach(element => {
      const key = element.dataset.i18nPlaceholder;
      element.placeholder = T(key);
    });

    $$("[data-lang]").forEach(button => {
      button.classList.toggle(
        "active",
        button.dataset.lang === currentLang
      );
    });

    const search = $("#bookSearch, #searchInput, [data-search-input]");

    if (search) {
      search.placeholder = T("search");
    }
  }

  function setLanguage(language) {
    if (!LANGUAGES.includes(language)) return;

    currentLang = language;
    localStorage.setItem(STORAGE_LANG, language);

    applyLanguage();
    renderCurrentPage();
  }

  function renderCurrentPage() {
    const catalogRoot = $("#booksRoot, #catalogRoot, [data-books-root]");
    const russianRoot = $("#russianRoot");
    const popularRoot = $("#popularBooks, #popularRoot");
    const newRoot = $("#newBooks, #newRoot");
    const bundlesRoot = $("#bundlesRoot, #publicBundles");
    const ebooksRoot = $("#ebooksRoot");

    if (page === "russian" && russianRoot) {
      renderBooks(russianRoot, BOOKS.filter(isRussianBook));
      return;
    }

    if (page === "bundles" && bundlesRoot) {
      renderBundles(bundlesRoot);
      return;
    }

    if (page === "ebooks" && ebooksRoot) {
      renderEbooks(ebooksRoot);
      return;
    }

    if (page === "popular" && popularRoot) {
      renderBooks(
        popularRoot,
        BOOKS.filter(book => book.is_popular)
      );
      return;
    }

    if (page === "new" && newRoot) {
      renderBooks(newRoot, BOOKS.slice(0, 20));
      return;
    }

    if (catalogRoot) {
      renderBooks(catalogRoot, BOOKS.filter(book => !isRussianBook(book)));
    }

    if (popularRoot) {
      renderBooks(
        popularRoot,
        BOOKS.filter(book => book.is_popular).slice(0, 10)
      );
    }

    if (newRoot) {
      renderBooks(newRoot, BOOKS.slice(0, 10));
    }

    if (bundlesRoot) {
      renderBundles(bundlesRoot);
    }

    if (ebooksRoot) {
      renderEbooks(ebooksRoot);
    }
  }

  function renderEbooks(container) {
    if (!container) return;

    if (!EBOOKS.length) {
      container.innerHTML = `<p class="empty-message">${T("empty")}</p>`;
      return;
    }

    container.innerHTML = EBOOKS.map(ebook => {
      const id = escapeHTML(ebook.id);
      const title = escapeHTML(ebook.title || ebook.name || T("ebook"));
      const image = escapeHTML(getBookImage(ebook));

      return `
        <article class="book-card ebook-card">
          <div class="book-card-image">
            <img src="${image}" alt="${title}" loading="lazy">
          </div>

          <div class="book-card-content">
            <span class="ebook-label">${T("ebookLabel")}</span>
            <h3>${title}</h3>
            <div class="book-card-prices">
              <strong>${money(ebook.price)}</strong>
            </div>

            <button
              type="button"
              class="book-add-btn"
              data-add-ebook="${id}"
            >
              ${T("add")}
            </button>
          </div>
        </article>
      `;
    }).join("");
  }

  function searchBooks(value) {
    const query = String(value || "").trim().toLowerCase();

    const results = BOOKS.filter(book => {
      const title = String(book.title || "").toLowerCase();
      const author = String(book.author || "").toLowerCase();

      return title.includes(query) || author.includes(query);
    });

    const root = $("#booksRoot, #catalogRoot, [data-books-root]");

    if (root) {
      if (!results.length) {
        root.innerHTML = `<p class="empty-message">${T("noResults")}</p>`;
      } else {
        renderBooks(root, results);
      }
    }
  }

  function buildHeader() {
    const header = $("header");

    if (!header || header.dataset.kitobprimeBuilt === "true") return;

    header.dataset.kitobprimeBuilt = "true";

    const logo = C.logo || "KITOBPRIME";

    if (!header.innerHTML.trim()) {
      header.innerHTML = `
        <div class="site-header-inner">
          <a class="site-logo" href="index.html">
            ${escapeHTML(logo)}
          </a>

          <nav class="main-navigation">
            <a href="index.html">${T("home")}</a>
            <a href="index.html#catalog">${T("catalog")}</a>
            <a href="bundles.html">${T("bundles")}</a>
            <a href="russian.html">${T("russian")}</a>
            <a href="ebooks.html">${T("ebooks")}</a>
            <a href="index.html#feedback">${T("feedback")}</a>
            <a href="index.html#contact">${T("contact")}</a>
          </nav>

          <div class="header-actions">
            <div class="language-switch">
              <button type="button" data-lang="tg">TJ</button>
              <button type="button" data-lang="ru">RU</button>
              <button type="button" data-lang="en">EN</button>
            </div>

            <button type="button" class="header-cart" data-open-cart>
              ${T("cart")}
              <span class="cart-count" data-cart-count>0</span>
            </button>

            <button
              type="button"
              class="mobile-menu-toggle"
              aria-label="Menu"
            >☰</button>
          </div>
        </div>
      `;
    }
  }

  function buildFooter() {
    const footer = $("footer");

    if (!footer || footer.dataset.kitobprimeBuilt === "true") return;

    footer.dataset.kitobprimeBuilt = "true";

    if (!footer.innerHTML.trim()) {
      footer.innerHTML = `
        <div class="footer-inner">
          <div class="footer-brand">
            <h2>KITOBPRIME</h2>
            <p>Баҳри дониш, барои оянда!</p>
          </div>

          <div class="footer-links">
            <a href="index.html">${T("home")}</a>
            <a href="index.html#catalog">${T("catalog")}</a>
            <a href="bundles.html">${T("bundles")}</a>
            <a href="russian.html">${T("russian")}</a>
            <a href="ebooks.html">${T("ebooks")}</a>
          </div>

          <div class="footer-contact">
            <a href="https://wa.me/992119910064" target="_blank" rel="noopener">
              WhatsApp
            </a>
            <a href="https://instagram.com/kitobprime" target="_blank" rel="noopener">
              Instagram
            </a>
            <a href="https://t.me/kitobprime" target="_blank" rel="noopener">
              Telegram
            </a>
          </div>

          <p class="footer-copy">
            © ${new Date().getFullYear()} KITOBPRIME. All rights reserved.
          </p>
        </div>
      `;
    }
  }

  function bindEvents() {
    document.addEventListener("click", event => {
      const addBook = event.target.closest("[data-add-book]");
      if (addBook) {
        addBookToCart(addBook.dataset.addBook);
        return;
      }

      const addBundle = event.target.closest("[data-add-bundle]");
      if (addBundle) {
        addBundleToCart(addBundle.dataset.addBundle);
        return;
      }

      const addEbook = event.target.closest("[data-add-ebook]");
      if (addEbook) {
        const ebook = EBOOKS.find(
          item => String(item.id) === String(addEbook.dataset.addEbook)
        );

        if (ebook) addEbookToCart(ebook);
        return;
      }

      const openButton = event.target.closest("[data-open-cart], .cart-button");
      if (openButton) {
        openCart();
        return;
      }

      const closeButton = event.target.closest("[data-close-cart]");
      if (closeButton) {
        closeCart();
        return;
      }

      const removeButton = event.target.closest("[data-cart-remove]");
      if (removeButton) {
        removeCartItem(removeButton.dataset.cartRemove);
        return;
      }

      const plusButton = event.target.closest("[data-cart-plus]");
      if (plusButton) {
        changeCartQuantity(plusButton.dataset.cartPlus, 1);
        return;
      }

      const minusButton = event.target.closest("[data-cart-minus]");
      if (minusButton) {
        changeCartQuantity(minusButton.dataset.cartMinus, -1);
        return;
      }

      const languageButton = event.target.closest("[data-lang]");
      if (languageButton) {
        setLanguage(languageButton.dataset.lang);
        return;
      }

      const orderButton = event.target.closest(
        "#orderWhatsApp, [data-order-whatsapp]"
      );

      if (orderButton) {
        orderWhatsApp();
        return;
      }

      const menuButton = event.target.closest(".mobile-menu-toggle");

      if (menuButton) {
        const navigation = $(".main-navigation");

        if (navigation) {
          navigation.classList.toggle("active");
          menuButton.classList.toggle("active");
        }
      }
    });

    const searchInput = $("#bookSearch, #searchInput, [data-search-input]");

    if (searchInput) {
      searchInput.addEventListener("input", event => {
        searchBooks(event.target.value);
      });
    }

    const searchForm = $("#searchForm");

    if (searchForm) {
      searchForm.addEventListener("submit", event => {
        event.preventDefault();
        searchBooks(searchInput?.value || "");
      });
    }

    const feedbackForm = $("#feedbackForm");

    if (feedbackForm) {
      feedbackForm.addEventListener("submit", submitFeedback);
    }

    document.addEventListener("keydown", event => {
      if (event.key === "Escape") {
        closeCart();
      }
    });
  }

  async function submitFeedback(event) {
    event.preventDefault();

    const form = event.currentTarget;
    const name = form.querySelector('[name="name"]')?.value.trim() || "";
    const message =
      form.querySelector('[name="message"]')?.value.trim() || "";

    if (!name || !message) return;

    const client = getSupabase();

    if (!client) {
      alert(T("error"));
      return;
    }

    try {
      const { error } = await client
        .from("feedback")
        .insert({
          name,
          message,
          status: "pending"
        });

      if (error) throw error;

      alert(T("thankYou"));
      form.reset();
    } catch (error) {
      console.error("Feedback error:", error);
      alert(T("error"));
    }
  }

  async function init() {
    buildHeader();
    buildFooter();
    applyLanguage();
    bindEvents();
    renderCart();

    const [books, bundles, ebooks] = await Promise.all([
      loadBooks(),
      loadBundles(),
      loadEbooks()
    ]);

    BOOKS = books;
    PUBLIC_BUNDLES = bundles;
    EBOOKS = ebooks;

    renderCurrentPage();
    updateCartCount();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }

  // KITOBPRIME — Page transition sound and control
  const KEY = "KITOBPRIME_page_sound";
  let soundOn = localStorage.getItem(KEY) !== "off";
  const Ctx = AudioContextClass ? new AudioContextClass() : null;

  function paperSound() {
    if (!Ctx || !soundOn) return;

    if (Ctx.state === "suspended") {
      Ctx.resume().catch(() => {});
    }

    const duration = 0.18;
    const sampleRate = Ctx.sampleRate;
    const buffer = Ctx.createBuffer(
      1,
      Math.floor(sampleRate * duration),
      sampleRate
    );

    const data = buffer.getChannelData(0);

    for (let i = 0; i < data.length; i++) {
      const fade = 1 - i / data.length;
      data[i] = (Math.random() * 2 - 1) * fade * 0.12;
    }

    const source = Ctx.createBufferSource();
    const filter = Ctx.createBiquadFilter();
    const gain = Ctx.createGain();

    source.buffer = buffer;
    filter.type = "bandpass";
    filter.frequency.value = 1200;
    filter.Q.value = 0.7;

    gain.gain.value = 0.25;

    source.connect(filter);
    filter.connect(gain);
    gain.connect(Ctx.destination);

    source.start();
  }

  const soundButton = document.createElement("button");

  soundButton.type = "button";
  soundButton.className = "page-sound-toggle";
  soundButton.setAttribute("aria-label", "Page sound");

  function paint() {
    soundButton.textContent = soundOn ? "🔊" : "🔇";
    soundButton.title = soundOn ? "Хомӯш кардани садо" : "Фаъол кардани садо";
    soundButton.classList.toggle("sound-off", !soundOn);
  }

  soundButton.addEventListener("click", () => {
    soundOn = !soundOn;
    localStorage.setItem(KEY, soundOn ? "on" : "off");
    paint();

    if (soundOn && Ctx) {
      paperSound();
    }
  });

  paint();
  document.body.appendChild(soundButton);

})();
