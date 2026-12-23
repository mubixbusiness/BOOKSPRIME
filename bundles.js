  /* =========================
     GALLERY
  ========================= */

  function renderGallery(bundle, index = 0) {
    const items = getGalleryItems(bundle);
    const selected = items[index] || items[0];

    if (!selected) return "";

    return `
      <div class="bp-left">
        <h3 class="bp-left-heading">📚 Суратҳои китобҳои набор</h3>

        <div class="bp-gallery-main"
             data-main-image
             title="Барои дидани калон пахш кунед">
          ${selected.image ? `
            <img src="${esc(selected.image)}"
                 alt="${esc(selected.title)}">
          ` : `<div style="font-size:100px">🎁</div>`}
        </div>

        <div class="bp-gallery-thumbs">
          ${items.map((item, i) => `
            <button type="button"
                    class="bp-thumb ${i === index ? "active" : ""}"
                    data-gallery-index="${i}"
                    aria-label="${esc(item.title)}">
              ${item.image ? `
                <img src="${esc(item.image)}" alt="${esc(item.title)}">
              ` : `<span style="font-size:35px">🎁</span>`}

              ${item.type === "gift" ? `
                <span class="bp-thumb-gift">ТУҲФА</span>
              ` : ""}
            </button>
          `).join("")}
        </div>

        <div class="bp-gallery-name">${esc(selected.title)}</div>

        ${selected.type === "gift" ? `
          <span class="bp-gift-free">🎁 РОЙГОН</span>
        ` : `
          <div class="bp-gallery-price">${money(selected.price)}</div>
        `}
      </div>
    `;
  }