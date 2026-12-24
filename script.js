```javascript
        <div class="cols">
          <div>
            <a href="index.html" class="logo">
              ${ICON.logo}
              <div><b>BOOKSPRIME</b><small>${t("slogan")}</small></div>
            </a>
            <p>${t("hero_text")}</p>
          </div>
          <div>
            <h3>${t("links")}</h3>
            <a href="index.html">${t("nav_home")}</a>
            <a href="catalog.html">${t("nav_catalog")}</a>
            <a href="index.html#bundlesPanel">${t("nav_bundles")}</a>
            <a href="index.html#russianBooksPanel">${t("nav_russian")}</a>
            <a href="index.html#feedbackPanel">${t("nav_fb")}</a>
          </div>
          <div>
            <h3>${t("contact_us")}</h3>
            <p>Instagram: @kitobprime</p>
            <p>Telegram: @kitobprime</p>
            <p>kitobprime.ru</p>
          </div>
        </div>
        <div class="copy">© ${new Date().getFullYear()} BOOKSPRIME. ${t("rights")}</div>
      </footer>
    `;
  }

  function applyI18n() {
    $$("[data-i18n]").forEach(el => {
      const key = el.dataset.i18n;
      if (t(key)) el.innerHTML = t(key);
    });
    $$("[data-i18n-placeholder]").forEach(el => {
      el.placeholder = t(el.dataset.i18nPlaceholder);
    });
  }

  /* ---------- Book Cards ---------- */

  function card(book) {
    const old = Number(book.old_price || 0);
    const price = Number(book.price || 0);
    const discount = old > price && old > 0
      ? Math.round((1 - price / old) * 100)
      : 0;

    return `
      <article class="book-card">
        <a class="book-cover" href="book.html?id=${encodeURIComponent(book.id)}">
          <img src="${esc(book.image_url || "")}" alt="${esc(book.title)}" loading="lazy">
          ${discount ? `<span class="discount">-${discount}%</span>` : ""}
        </a>
        <div class="book-info">
          <h3><a href="book.html?id=${encodeURIComponent(book.id)}">${esc(book.title)}</a></h3>
          <p>${esc(book.author || "")}</p>
          <div class="book-bottom">
            <strong>${money(price)}</strong>
            ${old > price ? `<s>${money(old)}</s>` : ""}
          </div>
          <button class="add-btn" data-add="${esc(book.id)}">
            ${ICON.cart}${t("add")}
          </button>
        </div>
      </article>
    `;
  }

  function showError(root, message) {
    if (root) root.innerHTML = `<div class="error">${esc(message)}</div>`;
  }

  async function loadBooks() {
    if (!DB) throw new Error("Supabase client missing");

    const { data, error } = await DB
      .from("books")
      .select("*")
      .eq("is_active", true)
      .order("created_at", { ascending: false });

    if (error) throw error;

    BOOKS = data || [];
    return BOOKS;
  }

  /* ---------- Home ---------- */

  async function pageHome() {
    try {
      await loadBooks();

      const newRoot = $("#newGrid");
      const popRoot = $("#popGrid");

      if (newRoot) {
        const newest = BOOKS.slice(0, 8);
        newRoot.innerHTML = newest.length
          ? newest.map(card).join("")
          : `<p class="empty">${t("empty_catalog")}</p>`;
      }

      if (popRoot) {
        const popular = BOOKS.filter(book => book.is_popular).slice(0, 8);
        popRoot.innerHTML = popular.length
          ? popular.map(card).join("")
          : `<p class="empty">${t("empty_catalog")}</p>`;
      }

      await renderHomeExtraPanels();
    } catch (error) {
      console.error("BOOKSPRIME:", error);
      showError($("#newGrid"), t("err_load"));
    }
  }

  /* ---------- Catalog ---------- */

  let catalogBooks = [];

  async function pageCatalog() {
    const root = $("#catalogGrid");
    if (!root) return;

    root.innerHTML = `<p>${t("empty_catalog")}</p>`;

    try {
      await loadBooks();
      catalogBooks = [...BOOKS];
      renderCatalog();
    } catch (error) {
      console.error(error);
      showError(root, t("err_load"));
    }
  }

  function renderCatalog() {
    const root = $("#catalogGrid");
    if (!root) return;

    const filter = params.get("filter");
    const sort = params.get("sort");
    const q = (params.get("q") || "").toLowerCase();

    let list = [...catalogBooks];

    if (filter === "popular") {
      list = list.filter(book => book.is_popular);
    }

    if (q) {
      list = list.filter(book =>
        `${book.title} ${book.author} ${book.category}`.toLowerCase().includes(q)
      );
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

    root.innerHTML = list.length
      ? list.map(card).join("")
      : `<p class="empty">${t("nothing")}</p>`;
  }

  /* ---------- Single Book ---------- */

  async function pageBook() {
    const root = $("#bookDetails");
    if (!root) return;

    try {
      await loadBooks();

      const id = params.get("id");
      const book = BOOKS.find(item => String(item.id) === String(id));

      if (!book) {
        root.innerHTML = `<p>${t("not_found")}</p>`;
        return;
      }

      const old = Number(book.old_price || 0);
      const price = Number(book.price || 0);

      root.innerHTML = `
        <div class="book-detail">
          <img src="${esc(book.image_url || "")}" alt="${esc(book.title)}">
          <div class="book-detail-info">
            <h1>${esc(book.title)}</h1>
            <p><b>${t("author")}:</b> ${esc(book.author || "—")}</p>
            <p><b>${t("category")}:</b> ${esc(book.category || "—")}</p>
            <p>${esc(book.description || "")}</p>
            <div class="detail-price">
              <strong>${money(price)}</strong>
              ${old > price ? `<s>${money(old)}</s>` : ""}
            </div>
            <button class="add-btn" data-add="${esc(book.id)}">
              ${ICON.cart}${t("add")}
            </button>
            <a class="back-link" href="catalog.html">${ICON.back}${t("back")}</a>
          </div>
        </div>
      `;
    } catch (error) {
      console.error(error);
      showError(root, t("err_load"));
    }
  }

  /* ---------- Bundles + Russian Books ---------- */

  let PUBLIC_BUNDLES = [];

  const bundleBookList = bundle => {
    const ids = Array.isArray(bundle.book_ids) ? bundle.book_ids.map(String) : [];
    return ids
      .map(id => BOOKS.find(book => String(book.id) === id))
      .filter(Boolean);
  };

  const bundleGift = bundle =>
    BOOKS.find(book => String(book.id) === String(bundle.gift_book_id)) || null;

  function bundleOriginalPrice(bundle, books) {
    const stored = Number(bundle.old_price || 0);
    if (stored > Number(bundle.price || 0)) return stored;

    const booksTotal = books.reduce((sum, book) => sum + Number(book.price || 0), 0);
    return booksTotal > Number(bundle.price || 0) ? booksTotal : 0;
  }

  async function loadPublicBundles() {
    if (!DB) throw new Error("Supabase client missing");

    const { data, error } = await DB
      .from("book_bundles")
      .select("*")
      .eq("is_active", true)
      .order("created_at", { ascending: false });

    if (error) throw error;
    PUBLIC_BUNDLES = data || [];
    return PUBLIC_BUNDLES;
  }

  function isRussianBook(book) {
    const text = [
      book.language,
      book.lang,
      book.book_language,
      book.category,
      book.title
    ].filter(Boolean).join(" ").toLowerCase();

    return /русск|russian|на русском|^ru$/.test(text);
  }

  function createHomeExtraPanels() {
    let bundlesPanel = $("#bundlesPanel");
    let russianPanel = $("#russianBooksPanel");

    if (!bundlesPanel || !russianPanel) {
      const host = $("#popSec")?.parentElement ||
        $("#popGrid")?.parentElement ||
        $("#newGrid")?.parentElement?.parentElement;

      if (!host) return null;

      if (!bundlesPanel) {
        bundlesPanel = document.createElement("section");
        bundlesPanel.id = "bundlesPanel";
        bundlesPanel.className = "bp-extra-section";
        bundlesPanel.innerHTML = `
          <div class="bp-extra-heading">
            <span>BOOKSPRIME COLLECTION</span>
            <h2>${lang === "ru" ? "Премиальные наборы" : lang === "en" ? "Premium bundles" : "Наборҳои махсус"}</h2>
            <p>${lang === "ru" ? "Подборки книг и подарки в одном наборе" : lang === "en" ? "Book collections and gifts in one bundle" : "Маҷмӯаи китобҳо ва туҳфа дар як набор"}</p>
          </div>
          <div id="homeBundlesRoot" class="bp-bundles-grid"></div>
        `;
        host.insertAdjacentElement("afterend", bundlesPanel);
      }

      if (!russianPanel) {
        russianPanel = document.createElement("section");
        russianPanel.id = "russianBooksPanel";
        russianPanel.className = "bp-extra-section bp-russian-section";
        russianPanel.innerHTML = `
          <div class="bp-extra-heading">
            <span>RUSSIAN COLLECTION</span>
            <h2>${lang === "ru" ? "Книги на русском" : lang === "en" ? "Russian books" : "Китобҳои русӣ"}</h2>
            <p>${lang === "ru" ? "Книги на русском языке" : lang === "en" ? "Books in Russian language" : "Китобҳо бо забони русӣ"}</p>
          </div>
          <div id="homeRussianRoot" class="book-grid"></div>
        `;
        bundlesPanel.insertAdjacentElement("afterend", russianPanel);
      }
    }

    return {
      bundles: $("#homeBundlesRoot") || $("#bundlesRoot"),
      russian: $("#homeRussianRoot") || $("#russianBooksRoot")
    };
  }

  async function renderHomeExtraPanels() {
    const roots = createHomeExtraPanels();
    if (!roots) return;

    try {
      await loadPublicBundles();
      if (roots.bundles) {
        roots.bundles.innerHTML = PUBLIC_BUNDLES.length
          ? PUBLIC_BUNDLES.map(bundleCard).join("")
          : `<p class="bp-empty">${lang === "ru" ? "Наборов пока нет" : lang === "en" ? "No bundles yet" : "Ҳоло набор нест"}</p>`;
      }
    } catch (error) {
      console.error("BOOKSPRIME BUNDLES:", error);
      if (roots.bundles) {
        roots.bundles.innerHTML = `<p class="bp-error">Наборҳо бор нашуданд. Дастрасии SELECT-и public барои book_bundles-ро санҷед.</p>`;
      }
    }

    const russianBooks = BOOKS.filter(isRussianBook);
    if (roots.russian) {
      roots.russian.innerHTML = russianBooks.length
        ? russianBooks.map(card).join("")
        : `<p class="bp-empty">${lang === "ru" ? "Русские книги пока не добавлены" : lang === "en" ? "No Russian books yet" : "Ҳоло китоби русӣ нест"}</p>`;
    }
  }

  function bundleCard(bundle) {
    const books = bundleBookList(bundle);
    const gift = bundleGift(bundle);
    const oldPrice = bundleOriginalPrice(bundle, books);

    const covers = books.map((book, index) => `
      <div class="bp-bundle-book" style="--book-index:${index}">
        <img src="${esc(book.image_url || "")}" alt="${esc(book.title)}" loading="lazy">
        <span>${esc(book.title)}</span>
      </div>
    `).join("");

    const giftHtml = gift ? `
      <div class="bp-bundle-gift">
        <span class="bp-gift-label">🎁 ${lang === "ru" ? "ПОДАРОК" : lang === "en" ? "GIFT" : "ТУҲФА"}</span>
        <img src="${esc(gift.image_url || "")}" alt="${esc(gift.title)}" loading="lazy">
        <b>${esc(gift.title)}</b>
      </div>
    ` : "";

    return `
      <article class="bp-bundle-card">
        <div class="bp-bundle-top"><span>BOOKSPRIME</span><span>${ICON.gift}</span></div>
        <h3 class="bp-bundle-title">${esc(bundle.name || "Набор")}</h3>
        <p class="bp-bundle-desc">${esc(bundle.description || "")}</p>
        <div class="bp-bundle-stage"><div class="bp-bundle-covers">${covers || `<span class="bp-bundle-empty">${lang === "ru" ? "Книги не найдены" : "Китобҳо ёфт нашуданд"}</span>`}</div>${giftHtml}</div>
        <div class="bp-bundle-foot"><div class="bp-bundle-price"><strong>${money(bundle.price)}</strong>${oldPrice ? `<s>${money(oldPrice)}</s>` : ""}</div><button class="bp-bundle-buy" type="button" data-bundle-add="${esc(bundle.id)}">${ICON.cart}<span>${lang === "ru" ? "В корзину" : lang === "en" ? "Add to cart" : "Ба сабад"}</span></button></div>
      </article>
    `;
  }    grid.innerHTML = `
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
          <img src="${esc(data.image_url)}" alt="${esc(data.title)}">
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

  /* ---------- PREMIUM BUNDLES PAGE ---------- */

  let PUBLIC_BUNDLES = [];

  function bundleBookList(bundle) {
    return Array.isArray(bundle._books) ? bundle._books : [];
  }

  function bundleGift(bundle) {
    return bundle._gift || null;
  }

  function bundleOriginalPrice(bundle, books) {
    const savedOld = Number(bundle.old_price || 0);
    if (savedOld > Number(bundle.price || 0)) return savedOld;
    const total = books.reduce((sum, book) => sum + Number(book.price || 0), 0);
    return total > Number(bundle.price || 0) ? total : 0;
  }

  function bundleCard(bundle) {
    const books = bundleBookList(bundle);
    const gift = bundleGift(bundle);
    const oldPrice = Number(bundle.old_price || 0) > Number(bundle.price || 0)
      ? Number(bundle.old_price)
      : bundleOriginalPrice(bundle, books);
    const covers = books.map(book => `
      <div class="bp-bundle-cover"><img src="${esc(book.image_url || "")}" alt="${esc(book.title || "Китоб")}" loading="lazy"></div>
    `).join("");
    const giftHtml = gift ? `<div class="bp-bundle-gift"><img src="${esc(gift.image_url || "")}" alt="${esc(gift.title || "Туҳфа")}" loading="lazy"><b>🎁</b></div>` : "";
    return `
      <article class="bp-home-bundle">
        <div class="bp-bundle-top"><span class="bp-bundle-tag">${ICON.gift}<span>${lang === "ru" ? "ПОДАРОЧНЫЙ НАБОР" : lang === "en" ? "SPECIAL BUNDLE" : "НАБОРИ МАХСУС"}</span></span><span class="bp-bundle-count">${books.length} ${lang === "ru" ? "книг" : lang === "en" ? "books" : "китоб"}${gift ? " + 🎁" : ""}</span></div>
        <h3 class="bp-bundle-title">${esc(bundle.name || "Набор")}</h3>
        <p class="bp-bundle-desc">${esc(bundle.description || "")}</p>
        <div class="bp-bundle-stage"><div class="bp-bundle-covers">${covers || `<span class="bp-bundle-empty">${lang === "ru" ? "Книги не найдены" : "Китобҳо ёфт нашуданд"}</span>`}</div>${giftHtml}</div>
        <div class="bp-bundle-foot"><div class="bp-bundle-price"><strong>${money(bundle.price)}</strong>${oldPrice ? `<s>${money(oldPrice)}</s>` : ""}</div><button class="bp-bundle-buy" type="button" data-bundle-add="${esc(bundle.id)}">${ICON.cart}<span>${lang === "ru" ? "В корзину" : lang === "en" ? "Add to cart" : "Ба сабад"}</span></button></div>
      </article>`;
  }

  async function pageBundles() {
    const root = $("#bundlesRoot");
    if (!root) return;
    root.innerHTML = '<div class="bp-loading">Наборҳо бор шуда истодаанд...</div>';
    try {
      await loadPublicBundles();
      root.innerHTML = PUBLIC_BUNDLES.length
        ? PUBLIC_BUNDLES.map(bundleCard).join("")
        : '<div class="bp-empty"><span>🎁</span><h2>Ҳоло набор нест</h2></div>';
    } catch (error) {
      console.error("BOOKSPRIME BUNDLES:", error);
      root.innerHTML = '<div class="bp-error">Наборҳо бор нашуданд. Дастрасии SELECT-и public барои book_bundles ва books-ро санҷед.</div>';
    }
  }

  function addBundleToCart(id) {
    const bundle = PUBLIC_BUNDLES.find(item => String(item.id) === String(id));
    if (!bundle) return;

    const books = bundleBookList(bundle);
    const gift = bundleGift(bundle);
    const cartId = `bundle:${bundle.id}`;
    const cart = getCart();
    const existing = cart.find(item => item.type === "bundle" && item.id === cartId);

    if (existing) existing.qty = Number(existing.qty || 0) + 1;
    else cart.push({
      id: cartId,
      type: "bundle",
      bundle_id: bundle.id,
      title: bundle.name,
      price: Number(bundle.price || 0),
      old_price: bundleOriginalPrice(bundle, books),
      image_url: books[0]?.image_url || bundle.image_url || "",
      books: books.map(book => ({ id: book.id, title: book.title, image_url: book.image_url })),
      gift: gift ? { id: gift.id, title: gift.title, image_url: gift.image_url } : null,
      book_titles: books.map(book => book.title),
      gift_title: gift ? gift.title : null,
      qty: 1
    });

    setCart(cart);
    playCartSound("add");
    toast("Набор ба сабад илова шуд!");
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
      (sum, item) => sum + (item.type === "bundle"
        ? (Array.isArray(item.books) ? item.books.length : 1) * Math.max(0, Number(item.qty) || 0)
        : Math.max(0, Number(item.qty) || 0)),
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
      ? (lang === "ru"
          ? "🎉 Поздравляем! Доставка бесплатная!"
          : lang === "en"
            ? "🎉 Congratulations! Your delivery is free!"
            : "🎉 Табрик! Шумо доставкаи ройгон гирифтед!")
      : (lang === "ru"
          ? `Добавьте ещё ${remaining} ${remaining === 1 ? "книгу" : "книги"} — и доставка будет бесплатной!`
          : lang === "en"
            ? `Add ${remaining} more book${remaining === 1 ? "" : "s"} to get free delivery!`
            : `Боз ${remaining} китоб илова кунед — доставка ройгон мешавад!`);

    const countLabel = lang === "ru"
      ? "книг"
      : lang === "en"
        ? "books"
        : "китоб";

    const total = cart.reduce(
      (sum, item) => sum + Number(item.price || 0) * Number(item.qty || 0),
      0
    );

    box.innerHTML = `
      <div class="cart-wrap">
        <div>
          ${cart.map(item => `
            <div class="cart-item">
              <img src="${esc(item.image_url || "")}" alt="${esc(item.title || "")}">

              <div>
                <h3>${esc(item.title || "")}</h3>
                <div>${money(item.price)} ${item.type === "bundle" ? '<span class="cart-bundle-tag">НАБОР</span>' : ""}</div>
                ${item.type === "bundle" ? `<small class="cart-bundle-details">${(item.books || []).map(book => esc(book.title || book.name || "Китоб")).join(" · ")}${item.gift ? ` · 🎁 ${esc(item.gift.title || item.gift.name || "Туҳфа")}` : ""}</small>` : ""}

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
                ✓ ${lang === "ru" ? "Доставка бесплатная" : lang === "en" ? "Free delivery unlocked" : "Доставка ройгон шуд!"}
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
      const lines = cart.map(item => {
        if (item.type === "bundle") {
          const included = (item.books || []).map(book => book.title || book.name).filter(Boolean).join(", ");
          const giftText = item.gift ? `; туҳфа: ${item.gift.title || item.gift.name || "китоб"}` : "";
          return `• НАБОР: ${item.title} × ${item.qty}
  Китобҳо: ${included}${giftText}
  Нарх: ${Number(item.price || 0) * Number(item.qty || 0)} TJS`;
        }
        return `• ${item.title} × ${item.qty} = ${Number(item.price || 0) * Number(item.qty || 0)} TJS`;
      });

      const deliveryLine = freeDelivery
        ? (lang === "ru" ? "🚚 Доставка: БЕСПЛАТНО" : lang === "en" ? "🚚 Delivery: FREE" : "🚚 Доставка: РОЙГОН")
        : (lang === "ru"
            ? `🚚 До бесплатной доставки осталось ${remaining} книг.`
            : lang === "en"
              ? `🚚 Add ${remaining} more book(s) for free delivery.`
              : `🚚 Барои доставкаи ройгон боз ${remaining} китоб илова кардан лозим аст.`);

      const orderText =
        `${t("order_hello")}\n${lines.join("\n")}\n${t("total")}: ${total} TJS\n${deliveryLine}`;

      const url =
        `https://wa.me/${encodeURIComponent(C.WHATSAPP)}?text=${encodeURIComponent(orderText)}`;

      window.open(url, "_blank", "noopener");
    };

    $("#clearBtn").onclick = () => {
      setCart([]);
      pageCart();
    };
  }

  /* ---------- Global Clicks ---------- */

  document.addEventListener("click", event => {
    const bundleAdd = event.target.closest("[data-bundle-add]");
    if (bundleAdd) {
      addBundleToCart(bundleAdd.dataset.bundleAdd);
      return;
    }

    const add = event.target.closest("[data-add]");

    if (add) {
      addToCart(add.dataset.add);
      return;
    }

    const inc = event.target.closest("[data-inc]");
    const dec = event.target.closest("[data-dec]");
    const remove = event.target.closest("[data-rm]");

    if (inc || dec || remove) {
      let cart = getCart();

      const id =
        (inc && inc.dataset.inc) ||
        (dec && dec.dataset.dec) ||
        (remove && remove.dataset.rm);

      const item = cart.find(x => x.id === id);
      if (!item) return;

      if (inc) item.qty++;
      if (dec) item.qty--;

      if (remove || item.qty < 1) {
        cart = cart.filter(x => x.id !== id);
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
  }

})();
