
/* BOOKSPRIME — Admin Bundles */
(async function () {
  "use strict";

  const C = window.BOOKSPRIME_CONFIG;
  const DB = window.BOOKSPRIME_DB;
  const $ = s => document.querySelector(s);

  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[c]));

  const say = (type, message) => {
    const m = $("#msg");
    m.className = "msg " + type;
    m.textContent = message;
  };

  if (!DB) {
    location.replace("admin-login.html");
    return;
  }

  const { data: ss } = await DB.auth.getSession();
  const { data: ad } = await DB.from("admins")
    .select("user_id")
    .maybeSingle();

  if (!ss.session || !ad) {
    location.replace("admin-login.html");
    return;
  }

  document.body.hidden = false;

  let books = [];
  let bundles = [];

  const pick = () =>
    [...document.querySelectorAll("#books input:checked")].map(i => i.value);

  const total = () => pick().reduce((sum, id) => {
    const book = books.find(b => b.id === id);
    return sum + Number(book?.price || 0);
  }, 0);

  function recalc() {
    const sum = total();
    const price = Number($("#price").value);

    $("#sum").textContent =
      "Ҷамъи нархҳои китобҳо: " + sum.toFixed(2) + " сомонӣ";

    $("#save").textContent =
      price > 0 && sum > price
        ? `Тахфиф: ${(sum - price).toFixed(2)} сомонӣ`
        : "";
  }

  async function uploadImage(file, prefix) {
    if (!file) return null;

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      throw new Error("Формати расм нодуруст аст.");
    }

    if (file.size > 5 * 1024 * 1024) {
      throw new Error("Ҳаҷми расм аз 5 MB зиёд аст.");
    }

    const ext = file.name.split(".").pop()
      .toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";

    const path = `${prefix}-${Date.now()}-${Math.random()
      .toString(36).slice(2, 8)}.${ext}`;

    const { error } = await DB.storage
      .from(C.BUCKET)
      .upload(path, file, { contentType: file.type });

    if (error) throw new Error("Расм бор нашуд: " + error.message);

    const url = DB.storage.from(C.BUCKET).getPublicUrl(path).data.publicUrl;

    return { url, path };
  }

  async function load() {
    const [a, b] = await Promise.all([
      DB.from("books")
        .select("id,title,price")
        .eq("is_active", true)
        .order("title"),

      DB.from("book_bundles")
        .select("*")
        .order("created_at", { ascending: false })
    ]);

    if (a.error || b.error) {
      say("err", "Хато ҳангоми боркунӣ: " +
        (a.error || b.error).message);
      return;
    }

    books = a.data || [];
    bundles = b.data || [];

    $("#books").innerHTML = books.map(book => `
      <label style="display:flex;gap:8px;padding:6px 0">
        <input type="checkbox" value="${esc(book.id)}">
        ${esc(book.title)} — ${Number(book.price || 0)} сомонӣ
      </label>
    `).join("") || "Аввал китоб илова кунед.";

    $("#count").textContent = bundles.length;

    $("#list").innerHTML = bundles.map(bundle => `
      <div style="border-bottom:1px solid #eaeaea;padding:12px 0">
        ${bundle.cover_image_url ? `
          <img src="${esc(bundle.cover_image_url)}"
            style="width:110px;height:110px;object-fit:contain;border-radius:10px;background:#eee">
        ` : ""}
        <br>
        <b>${esc(bundle.title)}</b>
        <br>
        <span>${Number(bundle.bundle_price)} сомонӣ</span>
        ${bundle.old_price ? `
          <del style="color:#888">${Number(bundle.old_price)} сомонӣ</del>
        ` : ""}
        ${bundle.is_active ? "" : '<span class="tag-off">Пинҳон</span>'}
        <br>
        <small>${(bundle.book_ids || []).length} китоб</small>
        ${bundle.description ? `<p>${esc(bundle.description)}</p>` : ""}
        <div class="act" style="margin-top:8px">
          <button class="btn btn-sm btn-ghost" data-tg="${esc(bundle.id)}">
            ${bundle.is_active ? "Пинҳон кардан" : "Намоиш додан"}
          </button>
          <button class="btn btn-sm btn-danger" data-del="${esc(bundle.id)}">
            Нест кардан
          </button>
        </div>
      </div>
    `).join("") || "Ҳоло набор нест.";
  }

  $("#books").addEventListener("change", recalc);
  $("#price").addEventListener("input", recalc);

  $("#f").addEventListener("submit", async e => {
    e.preventDefault();

    const ids = pick();
    const title = $("#title").value.trim();
    const description = $("#description").value.trim();
    const price = Number($("#price").value);
    const oldPrice = Number($("#oldprice").value) || null;
    const coverFile = $("#bundleimg").files[0];
    const giftFile = $("#giftimg").files[0];
    const giftText = $("#gift").value.trim();
    const endsText = $("#ends").value.trim();

    if (ids.length < 2) {
      return say("err", "Камаш 2 китоб интихоб кунед.");
    }

    if (title.length < 2) {
      return say("err", "Номи наборро нависед.");
    }

    if (!(price > 0)) {
      return say("err", "Нархи нав нодуруст аст.");
    }

    if (oldPrice !== null && oldPrice <= price) {
      return say("err", "Нархи пешина бояд аз нархи нав зиёд бошад.");
    }

    if (!coverFile) {
      return say("err", "Расми асосии наборро интихоб кунед.");
    }

    let ends = null;

    if (endsText) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(endsText)) {
        return say("err", "Сана бояд чунин бошад: 2026-12-31");
      }

      const d = new Date(endsText + "T23:59:59");

      if (isNaN(d.getTime())) {
        return say("err", "Сана нодуруст аст.");
      }

      ends = d.toISOString();
    }

    const btn = $("#save-btn");
    btn.disabled = true;
    btn.textContent = "Бор шуда истодааст...";

    const uploadedPaths = [];

    try {
      const cover = await uploadImage(coverFile, "bundle-cover");
      uploadedPaths.push(cover.path);

      let giftImageUrl = null;

      if (giftFile) {
        const gift = await uploadImage(giftFile, "bundle-gift");
        uploadedPaths.push(gift.path);
        giftImageUrl = gift.url;
      }

      const { error } = await DB.from("book_bundles").insert({
        title,
        description: description || null,
        book_ids: ids,
        bundle_price: price,
        old_price: oldPrice,
        cover_image_url: cover.url,
        gift_text: giftText || null,
        gift_image_url: giftImageUrl,
        ends_at: ends,
        is_active: true
      });

      if (error) throw new Error(error.message);

      say("ok", "Набор бомуваффақият нашр шуд!");

      $("#f").reset();

      const preview = $("#bundlePreview");
      if (preview) preview.style.display = "none";

      const simplePreview = $("#cover-preview");
      if (simplePreview) simplePreview.style.display = "none";

      recalc();
      await load();

    } catch (err) {
      if (uploadedPaths.length) {
        await DB.storage.from(C.BUCKET).remove(uploadedPaths);
      }

      say("err", "Захира нашуд: " + err.message);

    } finally {
      btn.disabled = false;
      btn.textContent = "Нашр кардани набор";
    }
  });

  $("#list").addEventListener("click", async e => {
    const toggle = e.target.closest("[data-tg]");
    const del = e.target.closest("[data-del]");

    if (toggle) {
      const bundle = bundles.find(x => x.id === toggle.dataset.tg);
      if (!bundle) return;

      const { data, error } = await DB.from("book_bundles")
        .update({ is_active: !bundle.is_active })
        .eq("id", bundle.id)
        .select();

      if (error || !data?.length) {
        return say("err", "Ҳолати набор тағйир наёфт.");
      }

      say("ok", "Ҳолати набор тағйир ёфт.");
      await load();
    }

    if (del && confirm("Набор нест карда шавад?")) {
      const { data, error } = await DB.from("book_bundles")
        .delete()
        .eq("id", del.dataset.del)
        .select();

      if (error || !data?.length) {
        return say("err", "Набор нест карда нашуд.");
      }

      say("ok", "Набор нест карда шуд.");
      await load();
    }
  });

  await load();
})();
