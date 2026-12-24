/* =========================
   PREMIUM BOOK GALLERY
========================= */

function renderGallery(bundle, index = 0) {
  const items = getGalleryItems(bundle);

  if (!items.length) return "";

  return `
    <div class="bp-left">
      <h3 class="bp-left-heading">
        📚 Китобҳои дохили набор
        <span class="bp-gallery-count">${items.length}</span>
      </h3>

      <div class="bp-gallery-grid">
        ${items.map((item, i) => `
          <button
            type="button"
            class="bp-gallery-card ${i === index ? "active" : ""}"
            data-gallery-index="${i}"
            aria-label="${esc(item.title)}"
          >
            <div class="bp-gallery-image">
              ${item.image
                ? `<img src="${esc(item.image)}" alt="${esc(item.title)}">`
                : `<span class="bp-gallery-placeholder">📚</span>`
              }

              ${item.type === "gift"
                ? `<span class="bp-gallery-gift">🎁 ТУҲФА</span>`
                : ""
              }
            </div>

            <div class="bp-gallery-card-title">
              ${esc(item.title)}
            </div>

            ${item.type === "gift"
              ? `<span class="bp-gift-free">РОЙГОН</span>`
              : `<div class="bp-gallery-price">${money(item.price)}</div>`
            }
          </button>
        `).join("")}
      </div>
    </div>
  `;
}
