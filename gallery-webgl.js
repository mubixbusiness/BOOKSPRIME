
/* =========================================
   BOOKSPRIME — 3D GALLERY
   ========================================= */

(() => {
  "use strict";

  const grid = document.getElementById("gGrid");
  if (!grid) return;

  const DB = window.BOOKSPRIME_DB;

  const esc = value =>
    String(value ?? "").replace(/[&<>"']/g, char => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    })[char]);

  const money = value =>
    new Intl.NumberFormat("tg-TJ").format(Number(value || 0)) + " сомонӣ";

  function showMessage(message, className = "g-empty") {
    grid.innerHTML = `<div class="${className}">${esc(message)}</div>`;
  }

  function getImage(book) {
    return book.image_url ||
      book.cover_url ||
      book.image ||
      "";
  }

  function createCard(book, index) {
    const image = getImage(book);
    const title = book.title || book.name || "Китоб";
    const author = book.author || "BOOKSPRIME";
    const price = book.price || 0;

    return `
      <article class="g-card" style="--card-index:${index}">
        <div class="g-card-media">
          ${
            image
              ? `<img src="${esc(image)}" alt="${esc(title)}" loading="lazy">`
              : `<div class="g-empty">Сурат дастрас нест</div>`
          }
        </div>
        <div class="g-card-info">
          <h3>${esc(title)}</h3>
          <p>${esc(author)}</p>
          <div class="price">${money(price)}</div>
        </div>
      </article>
    `;
  }

  function enable3DEffect() {
    const cards = grid.querySelectorAll(".g-card");

    cards.forEach(card => {
      card.addEventListener("mousemove", event => {
        if (window.matchMedia("(max-width: 700px)").matches) return;

        const rect = card.getBoundingClientRect();
        const x = (event.clientX - rect.left) / rect.width;
        const y = (event.clientY - rect.top) / rect.height;

        const rotateY = (x - 0.5) * 10;
        const rotateX = (0.5 - y) * 8;

        card.style.transform =
          `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) translateY(-5px)`;
      });

      card.addEventListener("mouseleave", () => {
        card.style.transform = "";
      });
    });
  }

  async function loadGallery() {
    if (!DB) {
      showMessage("Пайвастшавӣ ба Supabase ёфт нашуд.", "g-error");
      return;
    }

    showMessage("Китобҳо бор шуда истодаанд...", "g-loading");

    try {
      const { data, error } = await DB
        .from("books")
        .select("*")
        .eq("is_active", true)
        .order("created_at", { ascending: false });

      if (error) throw error;

      if (!data || data.length === 0) {
        showMessage("Ҳоло китобе дар галерея нест.");
        return;
      }

      grid.innerHTML = data
        .map((book, index) => createCard(book, index))
        .join("");

      enable3DEffect();

    } catch (error) {
      console.error("BOOKSPRIME Gallery:", error);
      showMessage("Хатогӣ ҳангоми бор кардани китобҳо. Console-ро санҷед.", "g-error");
    }
  }

  loadGallery();
})();
