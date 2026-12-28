
/* BOOKSPRIME — Admin Dashboard + Bundles + Russian Books */
(function () {
  "use strict";

  const C = window.BOOKSPRIME_CONFIG;
  const DB = window.BOOKSPRIME_DB;
  const $ = s => document.querySelector(s);
  const page = document.body.dataset.page;

  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;",
    '"': "&quot;", "'": "&#39;"
  }[c]));

  function show(type, text) {
    const m = $("#msg");
    if (!m) return;
    m.className = "msg " + type;
    m.textContent = text;
  }

  function showFeedback(type, text) {
    const m = $("#feedbackMsg");
    if (!m) return;
    m.className = "msg " + type;
    m.textContent = text;
  }

  function showBundle(type, text) {
    const m = $("#bundleMsg");
    if (!m) return;
    m.className = "msg " + type;
    m.textContent = text;
  }

  async function isAdmin() {
    const { data, error } = await DB
      .from("admins")
      .select("user_id")
      .maybeSingle();

    return !error && !!data;
  }

  /* LOGIN */

  async function initLogin() {
    if (!DB) {
      show("err", "Supabase танзим нашудааст. config.js-ро санҷед.");
      return;
    }

    const { data } = await DB.auth.getSession();

    if (data.session && await isAdmin()) {
      location.replace("admin.html");
      return;
    }

    $("#loginForm").addEventListener("submit", async e => {
      e.preventDefault();

      const email = $("#email").value.trim();
      const password = $("#password").value;

      if (!email || !password) {
        return show("err", "Email ва паролро ворид кунед.");
      }

      const btn = $("#loginBtn");
      btn.disabled = true;
      btn.textContent = "Лутфан интизор шавед...";

      try {
        const { error } = await DB.auth.signInWithPassword({
          email, password
        });

        if (error) throw new Error("Email ё парол нодуруст аст.");

        if (!(await isAdmin())) {
          await DB.auth.signOut();
          throw new Error("Ин ҳисоб иҷозати админро надорад.");
        }

        location.replace("admin.html");

      } catch (err) {
        show("err", err.message);
        btn.disabled = false;
        btn.textContent = "Ворид шудан";
      }
    });
  }

  /* STATE */

  let books = [];
  let feedbacks = [];
  let bundles = [];

  let bundleImageFiles = [];
  let bundleImageUrls = [];
  let bundlePreviewUrls = [];

  /* TABS */

  function initAdminTabs() {
    const tabs = document.querySelectorAll(".admin-tab");
    const panels = document.querySelectorAll(".admin-panel");

    function activateTab(target) {
      tabs.forEach(tab => {
        tab.classList.toggle("active", tab.dataset.tab === target);
      });

      panels.forEach(panel => {
        panel.classList.toggle("active", panel.id === target);
      });
    }

    tabs.forEach(tab => {
      tab.addEventListener("click", () => {
        activateTab(tab.dataset.tab);
      });
    });

    activateTab("booksPanel");
  }

  /* DASHBOARD INIT */

  async function initDashboard() {
    if (!DB) {
      location.replace("admin-login.html");
      return;
    }

    const { data } = await DB.auth.getSession();

    if (!data.session || !(await isAdmin())) {
      await DB.auth.signOut();
      location.replace("admin-login.html");
      return;
    }

    document.body.hidden = false;

    initAdminTabs();

    $("#logoutBtn").onclick = async () => {
      await DB.auth.signOut();
      location.replace("admin-login.html");
    };

    $("#image").addEventListener("change", onPick);
    $("#bookForm").addEventListener("submit", save);
    $("#cancelBtn").onclick = resetForm;
    $("#rows").addEventListener("click", rowClick);
    $("#feedbackRows").addEventListener("click", feedbackClick);

    // Bundle image picker is created automatically.
    initBundleImagePicker();

    $("#bundleForm").addEventListener("submit", saveBundle);
    $("#bundleCancelBtn").addEventListener("click", resetBundleForm);
    $("#bundleRows").addEventListener("click", bundleRowClick);

    if ($("#bundleBooksList")) {
      $("#bundleBooksList").addEventListener("change", updateBundleSelection);
    }

    if ($("#bundleOldPrice")) {
      $("#bundleOldPrice").addEventListener("input", updateBundlePricePreview);
    }

    if ($("#bundlePrice")) {
      $("#bundlePrice").addEventListener("input", updateBundlePricePreview);
    }

    await Promise.all([
      loadList(),
      loadFeedback(),
      loadBundleBooks(),
      loadBundles()
    ]);
  }

  /* IMAGE HELPERS */

  function onPick() {
    const f = $("#image").files[0];
    const p = $("#preview");

    if (!f) {
      p.hidden = true;
      return;
    }

    p.src = URL.createObjectURL(f);
    p.hidden = false;
  }

  const pathFromUrl = url => {
    if (!C || !C.BUCKET) return null;

    const i = (url || "").indexOf("/" + C.BUCKET + "/");

    return i < 0 ? null : decodeURIComponent(
      url.slice(i + C.BUCKET.length + 2).split("?")[0]
    );
  };

  async function uploadImage(file) {
    const ext = (file.name.split(".").pop() || "jpg")
      .toLowerCase()
      .replace(/[^a-z0-9]/g, "");

    const path = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;

    const { error } = await DB.storage.from(C.BUCKET).upload(
      path,
      file,
      { contentType: file.type, upsert: false }
    );

    if (error) {
      throw new Error("Расм боргузорӣ нашуд: " + error.message);
    }

    return DB.storage.from(C.BUCKET).getPublicUrl(path).data.publicUrl;
  }

  async function deleteUploadedImage(url) {
    const path = pathFromUrl(url);
    if (!path) return;

    const { error } = await DB.storage.from(C.BUCKET).remove([path]);

    if (error) console.warn(error.message);
  }

  function validImage(file, maxMB = 5) {
    if (!file) return true;

    return [
      "image/jpeg",
      "image/png",
      "image/webp"
    ].includes(file.type) &&
      file.size <= maxMB * 1024 * 1024;
  }

  /* BOOK MANAGEMENT */

  async function loadList() {
    $("#listLoader").hidden = false;

    const { data, error } = await DB
      .from("books")
      .select("*")
      .order("created_at", { ascending: false });

    $("#listLoader").hidden = true;

    if (error) {
      show("err", "Рӯйхати китобҳо бор нашуд: " + error.message);
      return;
    }

    books = data || [];

    $("#count").textContent = books.length;

    $("#rows").innerHTML = books.map(b => `
      <tr>
        <td><img src="${esc(b.image_url)}" alt=""></td>
        <td>
          ${esc(b.title)}
          ${b.is_russian
            ? '<small class="tag-on">Русӣ</small>'
            : ''}
        </td>
        <td>${Number(b.price)}</td>
        <td>
          ${b.is_active
            ? '<span class="tag-on">Фаъол</span>'
            : '<span class="tag-off">Пинҳон</span>'}
        </td>
        <td>
          <div class="act">
            <button class="btn btn-ghost" data-edit="${esc(b.id)}">Таҳрир</button>
            <button class="btn btn-danger" data-del="${esc(b.id)}">Нест</button>
          </div>
        </td>
      </tr>
    `).join("") || `
      <tr><td colspan="5">Ҳоло китобе нест.</td></tr>
    `;
  }

  function resetForm() {
    $("#bookForm").reset();
    $("#bookId").value = "";
    $("#preview").hidden = true;
    $("#formTitle").textContent = "➕ Иловаи китоби нав";
    $("#saveBtn").textContent = "💾 Сабт кардан";
    $("#cancelBtn").hidden = true;
    $("#is_active").checked = true;

    const russianCheckbox = $("#is_russian");
    if (russianCheckbox) russianCheckbox.checked = false;
  }

  function rowClick(e) {
    const ed = e.target.closest("[data-edit]");
    const del = e.target.closest("[data-del]");

    if (ed) {
      const b = books.find(x => String(x.id) === ed.dataset.edit);
      if (!b) return;

      $("#bookId").value = b.id;
      $("#title").value = b.title;
      $("#price").value = b.price;
      $("#description").value = b.description || "";
      $("#author").value = b.author || "";
      $("#category").value = b.category || "";
      $("#old_price").value = b.old_price || "";

      $("#is_popular").checked = !!b.is_popular;
      $("#is_active").checked = !!b.is_active;

      const russianCheckbox = $("#is_russian");
      if (russianCheckbox) {
        russianCheckbox.checked = !!b.is_russian;
      }

      $("#preview").src = b.image_url;
      $("#preview").hidden = false;
      $("#image").value = "";

      $("#formTitle").textContent = "Таҳрири китоб";
      $("#saveBtn").textContent = "Захира кардан";
      $("#cancelBtn").hidden = false;

      window.scrollTo({ top: 0, behavior: "smooth" });
    }

    if (del) remove(del.dataset.del);
  }

  async function save(e) {
    e.preventDefault();

    const id = $("#bookId").value;
    const file = $("#image").files[0];
    const title = $("#title").value.trim();
    const price = parseFloat($("#price").value);
    const description = $("#description").value.trim();

    const oldPrice = $("#old_price").value
      ? parseFloat($("#old_price").value)
      : null;

    if (!id && !file) {
      return show("err", "Расми муқоваро интихоб кунед.");
    }

    if (!validImage(file)) {
      return show("err", "Танҳо JPG, PNG ё WebP то 5 MB қабул мешавад.");
    }

    if (title.length < 2) return show("err", "Номи китобро ворид кунед.");
    if (!(price > 0)) return show("err", "Нарх бояд аз 0 калон бошад.");

    if (oldPrice !== null && !(oldPrice > 0)) {
      return show("err", "Нархи пешина нодуруст аст.");
    }

    if (description.length < 10) {
      return show("err", "Маълумоти китобро пурратар нависед.");
    }

    const btn = $("#saveBtn");
    btn.disabled = true;
    btn.textContent = "Лутфан интизор шавед...";

    let newUrl = null;

    try {
      const russianCheckbox = $("#is_russian");

      const row = {
        title,
        price,
        description,
        old_price: oldPrice,
        author: $("#author").value.trim() || null,
        category: $("#category").value.trim() || null,
        is_popular: $("#is_popular").checked,
        is_active: $("#is_active").checked,
        is_russian: russianCheckbox ? russianCheckbox.checked : false
      };

      if (file) {
        newUrl = await uploadImage(file);
        row.image_url = newUrl;
      }

      const res = id
        ? await DB.from("books").update(row).eq("id", id).select().single()
        : await DB.from("books").insert(row).select().single();

      if (res.error) {
        throw new Error("Захира нашуд: " + res.error.message);
      }

      if (id && file) {
        const old = books.find(b => String(b.id) === String(id));
        if (old) await deleteUploadedImage(old.image_url);
      }

      show("ok", id ? "Китоб навсозӣ шуд." : "Китоб илова шуд.");
      resetForm();
      await loadList();
      await loadBundleBooks();

    } catch (err) {
      console.error(err);
      if (newUrl) await deleteUploadedImage(newUrl);
      show("err", err.message);

    } finally {
      btn.disabled = false;
      btn.textContent = $("#bookId").value
        ? "Захира кардан"
        : "💾 Сабт кардан";
    }
  }

  async function remove(id) {
    const b = books.find(x => String(x.id) === String(id));
    if (!b) return;

    if (!confirm(`«${b.title}» нест карда шавад?`)) return;

    const { data, error } = await DB
      .from("books")
      .delete()
      .eq("id", id)
      .select();

    if (error) return show("err", "Нест нашуд: " + error.message);

    if (!data || !data.length) {
      return show("err", "Иҷозат нест ё китоб аллакай нест шудааст.");
    }

    await deleteUploadedImage(b.image_url);

    if (String($("#bookId").value) === String(id)) resetForm();

    show("ok", "Китоб нест карда шуд.");
    await loadList();
    await loadBundleBooks();
  }

  /* FEEDBACK MANAGEMENT */

  async function loadFeedback() {
    $("#feedbackLoader").hidden = false;

    const { data, error } = await DB
      .from("feedbacks")
      .select("*")
      .order("created_at", { ascending: false });

    $("#feedbackLoader").hidden = true;

    if (error) {
      console.error(error);
      showFeedback("err", "Фикрҳо бор нашуданд: " + error.message);
      $("#feedbackRows").innerHTML =
        '<tr><td colspan="5">Хатогӣ ҳангоми бор кардани фикрҳо.</td></tr>';
      return;
    }

    feedbacks = data || [];

    $("#feedbackTotal").textContent = feedbacks.length;
    $("#feedbackPending").textContent =
      feedbacks.filter(x => x.status === "pending").length;
    $("#feedbackApproved").textContent =
      feedbacks.filter(x => x.status === "approved").length;
    $("#feedbackRejected").textContent =
      feedbacks.filter(x => x.status === "rejected").length;

    $("#feedbackRows").innerHTML = feedbacks.map(f => {
      const date = f.created_at
        ? new Date(f.created_at).toLocaleString("tg-TJ")
        : "—";

      const statusText = {
        pending: "Интизорӣ",
        approved: "Нашршуда",
        rejected: "Радшуда"
      }[f.status] || f.status;

      const statusClass = f.status === "approved" ? "tag-on" : "tag-off";

      let actions = "";

      if (f.status === "pending") {
        actions = `
          <button class="btn" data-feedback-action="approve" data-id="${esc(f.id)}">Нашр кардан</button>
          <button class="btn btn-ghost" data-feedback-action="reject" data-id="${esc(f.id)}">Рад кардан</button>
        `;
      } else if (f.status === "approved") {
        actions = `
          <button class="btn btn-ghost" data-feedback-action="reject" data-id="${esc(f.id)}">Пинҳон кардан</button>
        `;
      } else {
        actions = `
          <button class="btn" data-feedback-action="approve" data-id="${esc(f.id)}">Нашр кардан</button>
        `;
      }

      actions += `
        <button class="btn btn-danger" data-feedback-action="delete" data-id="${esc(f.id)}">Нест кардан</button>
      `;

      return `
        <tr>
          <td><b>${esc(f.name)}</b></td>
          <td style="min-width:220px;white-space:normal">${esc(f.message)}</td>
          <td>${esc(date)}</td>
          <td><span class="${statusClass}">${esc(statusText)}</span></td>
          <td><div class="act">${actions}</div></td>
        </tr>
      `;
    }).join("") || '<tr><td colspan="5">Ҳоло ягон фикру мулоҳиза нест.</td></tr>';
  }

  async function feedbackClick(e) {
    const btn = e.target.closest("[data-feedback-action]");
    if (!btn) return;

    const id = btn.dataset.id;
    const action = btn.dataset.feedbackAction;
    const feedback = feedbacks.find(f => String(f.id) === String(id));

    if (!feedback) return;

    if (action === "delete") {
      if (!confirm("Ин фикр пурра нест карда шавад?")) return;

      btn.disabled = true;

      const { error } = await DB.from("feedbacks").delete().eq("id", id);

      if (error) {
        showFeedback("err", "Фикр нест карда нашуд: " + error.message);
        btn.disabled = false;
        return;
      }

      showFeedback("ok", "Фикр нест карда шуд.");
      await loadFeedback();
      return;
    }

    const newStatus = action === "approve" ? "approved" : "rejected";
    btn.disabled = true;

    const { error } = await DB
      .from("feedbacks")
      .update({ status: newStatus })
      .eq("id", id);

    if (error) {
      showFeedback("err", "Ҳолати фикр тағйир дода нашуд: " + error.message);
      btn.disabled = false;
      return;
    }

    showFeedback("ok", newStatus === "approved"
      ? "Фикр дар сайт нашр шуд."
      : "Фикр рад ё пинҳон карда шуд.");

    await loadFeedback();
  }

  /* BUNDLE IMAGE PICKER */

  function initBundleImagePicker() {
    const form = $("#bundleForm");
    if (!form) return;

    let wrap = $("#bundleImagePicker");

    if (!wrap) {
      wrap = document.createElement("div");
      wrap.id = "bundleImagePicker";
      wrap.className = "bundle-image-picker";

      wrap.innerHTML = `
        <h3>🖼️ Суратҳои набор</h3>
        <p>Суратҳои тайёри наборро аз компютер интихоб кун.</p>

        <label class="bundle-image-select">
          <span>＋ Интихоби суратҳо</span>
          <input
            type="file"
            id="bundleImages"
            accept="image/jpeg,image/png,image/webp"
            multiple
          >
        </label>

        <div id="bundleImagesPreview"></div>
      `;

      const description = $("#bundleDescription");

      if (description) {
        const parent = description.closest(".form-group") ||
          description.parentElement;

        parent.insertAdjacentElement("afterend", wrap);
      } else {
        form.appendChild(wrap);
      }
    }

    $("#bundleImages").addEventListener("change", onBundleImagesPick);

    // Hide old catalogue selection: bundles use their own pictures.
    const bookList = $("#bundleBooksList");
    if (bookList) {
      const section = bookList.closest(".form-group") ||
        bookList.parentElement;
      if (section) section.hidden = true;
    }

    const giftSelect = $("#bundleGiftBook");
    if (giftSelect) {
      const section = giftSelect.closest(".form-group") ||
        giftSelect.parentElement;
      if (section) section.hidden = true;
    }

    renderBundleImagePreview();
  }

  function onBundleImagesPick() {
    const files = [...$("#bundleImages").files];

    if (files.some(file => !validImage(file))) {
      showBundle("err", "Танҳо JPG, PNG ё WebP то 5 MB қабул мешавад.");
      $("#bundleImages").value = "";
      return;
    }

    bundleImageFiles = [...bundleImageFiles, ...files];

    $("#bundleImages").value = "";
    renderBundleImagePreview();
    showBundle("", "");
  }

  function clearBundlePreviewUrls() {
    bundlePreviewUrls.forEach(url => URL.revokeObjectURL(url));
    bundlePreviewUrls = [];
  }

  function renderBundleImagePreview() {
    const preview = $("#bundleImagesPreview");
    if (!preview) return;

    clearBundlePreviewUrls();

    const existing = bundleImageUrls.map((url, i) => `
      <div class="bundle-image-item">
        <img src="${esc(url)}" alt="Сурати набор">
        <button type="button"
          data-remove-existing-image="${i}"
          title="Нест кардани сурат">×</button>
      </div>
    `).join("");

    const fresh = bundleImageFiles.map((file, i) => {
      const url = URL.createObjectURL(file);
      bundlePreviewUrls.push(url);

      return `
        <div class="bundle-image-item">
          <img src="${url}" alt="Сурати нав">
          <button type="button"
            data-remove-new-image="${i}"
            title="Нест кардани сурат">×</button>
        </div>
      `;
    }).join("");

    preview.innerHTML = existing + fresh;

    preview.onclick = e => {
      const oldBtn = e.target.closest("[data-remove-existing-image]");
      const newBtn = e.target.closest("[data-remove-new-image]");

      if (oldBtn) {
        bundleImageUrls.splice(
          Number(oldBtn.dataset.removeExistingImage), 1
        );
        renderBundleImagePreview();
      }

      if (newBtn) {
        bundleImageFiles.splice(
          Number(newBtn.dataset.removeNewImage), 1
        );
        renderBundleImagePreview();
      }
    };
  }

  /* BUNDLE MANAGEMENT */

  async function loadBundleBooks() {
    const loader = $("#bundleBooksLoader");
    if (loader) loader.hidden = true;

    // Keep books loaded for the rest of the admin dashboard.
    const { data, error } = await DB
      .from("books")
      .select("id,title,author,price,image_url,is_active")
      .order("created_at", { ascending: false });

    if (error) {
      console.warn("Bundle books:", error.message);
      return;
    }

    books = data || books;
  }

  function renderBundleBooks() {
    // Bundles now use uploaded gallery images, not catalogue selections.
    updateBundleSelection();
  }

  function updateBundleSelection() {
    const count = document.querySelectorAll(
      '#bundleBooksList input[name="bundleBook"]:checked'
    ).length;

    const counter = $("#bundleSelectionCount");
    if (counter) counter.textContent = count + " китоб интихоб шудааст";
  }

  function updateBundlePricePreview() {
    const oldInput = $("#bundleOldPrice");
    const priceInput = $("#bundlePrice");
    const preview = $("#bundlePricePreview");

    if (!oldInput || !priceInput || !preview) return;

    const oldPrice = Number(oldInput.value);
    const price = Number(priceInput.value);

    if (!(price > 0)) {
      preview.textContent = "Нархи наборро ворид кун.";
      return;
    }

    if (oldPrice > price) {
      const discount = Math.round((1 - price / oldPrice) * 100);

      preview.innerHTML = `
        <div>
          <strong>${price.toFixed(2)} сомонӣ</strong>
          <span style="text-decoration:line-through;margin-left:8px">
            ${oldPrice.toFixed(2)} сомонӣ
          </span>
        </div>
        <span class="tag-on">−${discount}% тахфиф</span>
      `;
    } else {
      preview.innerHTML = `<strong>${price.toFixed(2)} сомонӣ</strong>`;
    }
  }

  function selectedBundleBookIds() {
    return [];
  }

  function resetBundleForm() {
    $("#bundleForm").reset();
    $("#bundleId").value = "";

    if ($("#bundleActive")) {
      $("#bundleActive").checked = true;
    }

    bundleImageFiles = [];
    bundleImageUrls = [];

    clearBundlePreviewUrls();
    renderBundleImagePreview();
    updateBundlePricePreview();

    $("#bundleSaveBtn").textContent = "💾 Сабти набор";
    showBundle("", "");
  }

  async function saveBundle(e) {
    e.preventDefault();

    const id = $("#bundleId").value;
    const name = $("#bundleName").value.trim();
    const description = $("#bundleDescription").value.trim();
    const price = Number($("#bundlePrice").value);

    const oldPrice = $("#bundleOldPrice").value
      ? Number($("#bundleOldPrice").value)
      : null;

    if (name.length < 2) {
      return showBundle("err", "Номи наборро ворид кун.");
    }

    if (!(price > 0)) {
      return showBundle("err", "Нархи ҳозира бояд аз 0 калон бошад.");
    }

    if (oldPrice !== null && (!(oldPrice > 0) || oldPrice <= price)) {
      return showBundle("err", "Нархи пешина бояд аз нархи ҳозира калон бошад.");
    }

    if (!bundleImageUrls.length && !bundleImageFiles.length) {
      return showBundle("err", "Ақаллан як сурати набор интихоб кун.");
    }

    const btn = $("#bundleSaveBtn");
    btn.disabled = true;
    btn.textContent = "Сабт шуда истодааст...";

    const uploaded = [];

    try {
      for (const file of bundleImageFiles) {
        uploaded.push(await uploadImage(file));
      }

      const allImages = [...bundleImageUrls, ...uploaded];

      const row = {
        name,
        description,
        price,
        old_price: oldPrice,
        book_ids: [],
        gift_book_id: null,
        is_active: $("#bundleActive").checked,
        image_url: allImages[0],
        gallery_images: allImages
      };

      const result = id
        ? await DB.from("book_bundles")
            .update(row)
            .eq("id", id)
            .select()
            .single()
        : await DB.from("book_bundles")
            .insert(row)
            .select()
            .single();

      if (result.error) throw result.error;

      showBundle("ok", id
        ? "Набор навсозӣ шуд!"
        : "Набор бомуваффақият сохта шуд!");

      bundleImageFiles = [];
      bundleImageUrls = [];
      clearBundlePreviewUrls();

      resetBundleForm();
      await loadBundles();

    } catch (err) {
      console.error(err);

      for (const url of uploaded) {
        await deleteUploadedImage(url);
      }

      showBundle("err", "Набор сабт нашуд: " + err.message);

    } finally {
      btn.disabled = false;
      btn.textContent = $("#bundleId").value
        ? "Захира кардан"
        : "💾 Сабти набор";
    }
  }

  async function loadBundles() {
    $("#bundleLoader").hidden = false;

    const { data, error } = await DB
      .from("book_bundles")
      .select("*")
      .order("created_at", { ascending: false });

    $("#bundleLoader").hidden = true;

    if (error) {
      $("#bundleLoader").textContent =
        "Наборҳо бор нашуданд: " + error.message;
      return;
    }

    bundles = data || [];
    $("#bundleCount").textContent = bundles.length;

    $("#bundleRows").innerHTML = bundles.map(bundle => {
      const images = Array.isArray(bundle.gallery_images)
        ? bundle.gallery_images
        : (bundle.image_url ? [bundle.image_url] : []);

      const cover = images[0] || "";

      return `
        <tr>
          <td><b>${esc(bundle.name)}</b></td>

          <td>
            ${cover ? `
              <img
                src="${esc(cover)}"
                alt="${esc(bundle.name)}"
                style="width:65px;height:85px;object-fit:cover;border-radius:8px"
              >
            ` : "—"}
            <small>${images.length} сурат</small>
          </td>

          <td>
            <b>${Number(bundle.price).toFixed(2)}</b>
            ${bundle.old_price
              ? `<br><small style="text-decoration:line-through;color:#a5b0c2">${Number(bundle.old_price).toFixed(2)}</small>`
              : ""}
          </td>

          <td>
            ${bundle.is_active
              ? '<span class="tag-on">Фаъол</span>'
              : '<span class="tag-off">Пинҳон</span>'}
          </td>

          <td>
            <div class="act">
              <button class="btn btn-ghost"
                data-bundle-edit="${esc(bundle.id)}">Таҳрир</button>

              <button class="btn btn-danger"
                data-bundle-del="${esc(bundle.id)}">Нест</button>
            </div>
          </td>
        </tr>
      `;
    }).join("") || '<tr><td colspan="5">Ҳоло наборе сохта нашудааст.</td></tr>';
  }

  function bundleRowClick(e) {
    const edit = e.target.closest("[data-bundle-edit]");
    const del = e.target.closest("[data-bundle-del]");

    if (edit) {
      const bundle = bundles.find(
        b => String(b.id) === edit.dataset.bundleEdit
      );

      if (!bundle) return;

      $("#bundleId").value = bundle.id;
      $("#bundleName").value = bundle.name || "";
      $("#bundleDescription").value = bundle.description || "";
      $("#bundleOldPrice").value = bundle.old_price ?? "";
      $("#bundlePrice").value = bundle.price ?? "";

      if ($("#bundleActive")) {
        $("#bundleActive").checked = !!bundle.is_active;
      }

      bundleImageFiles = [];

      bundleImageUrls = Array.isArray(bundle.gallery_images)
        ? [...bundle.gallery_images]
        : (bundle.image_url ? [bundle.image_url] : []);

      $("#bundleImages").value = "";

      clearBundlePreviewUrls();
      renderBundleImagePreview();

      $("#bundleSaveBtn").textContent = "Захира кардани тағйирот";
      updateBundlePricePreview();

      document.querySelector('[data-tab="bundlesPanel"]').click();

      window.scrollTo({ top: 0, behavior: "smooth" });
    }

    if (del) {
      deleteBundle(del.dataset.bundleDel);
    }
  }

  async function deleteBundle(id) {
    const bundle = bundles.find(b => String(b.id) === String(id));
    if (!bundle) return;

    if (!confirm(`Набори «${bundle.name}» нест карда шавад?`)) return;

    const { error } = await DB
      .from("book_bundles")
      .delete()
      .eq("id", id);

    if (error) {
      return showBundle("err", "Набор нест карда нашуд: " + error.message);
    }

    if (String($("#bundleId").value) === String(id)) {
      resetBundleForm();
    }

    showBundle("ok", "Набор нест карда шуд.");
    await loadBundles();
  }

  /* START */

  if (page === "admin-login") {
    initLogin();
  } else if (page === "admin") {
    initDashboard();
  }

})();
