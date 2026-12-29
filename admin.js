/* KITOBPRIME — Admin Dashboard + Bundles + Russian Books */
(function () {
  "use strict";

  const C = window.KITOBPRIME_CONFIG;
  const DB = window.KITOBPRIME_DB;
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

    initEbookManager();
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

  /* BUNDLE MANAGEMENT */

  function resetBundleForm() {
    const form = $("#bundleForm");
    if (form) form.reset();

    $("#bundleId").value = "";
    $("#bundleActive").checked = true;
    $("#bundleSaveBtn").textContent = "Сабти набор";

    bundleImageFiles = [];
    bundleImageUrls = [];
    clearBundlePreviewUrls();
    renderBundleImagePreview();
    showBundle("", "");

    const cancel = $("#bundleCancelBtn");
    if (cancel) cancel.hidden = true;
    updateBundlePricePreview();
  }

  function updateBundlePricePreview() {
    const oldPrice = Number($("#bundleOldPrice")?.value || 0);
    const price = Number($("#bundlePrice")?.value || 0);
    const preview = $("#bundlePricePreview");
    if (!preview) return;

    if (oldPrice > 0 && price > 0 && oldPrice > price) {
      const discount = Math.round((1 - price / oldPrice) * 100);
      preview.textContent = `Тахфиф: ${discount}% (аз ${oldPrice} то ${price} сомонӣ)`;
    } else {
      preview.textContent = "";
    }
  }

  function updateBundleSelection() {
    // Дар шакли ҳозираи admin.html интихоби китобҳо истифода намешавад.
  }

  async function loadBundles() {
    const loader = $("#bundleLoader");
    if (loader) loader.hidden = false;

    const { data, error } = await DB
      .from("book_bundles")
      .select("*")
      .order("created_at", { ascending: false });

    if (loader) loader.hidden = true;

    if (error) {
      console.error("Bundles:", error);
      showBundle("err", "Наборҳо бор нашуданд: " + error.message);
      $("#bundleRows").innerHTML =
        '<tr><td colspan="5">Хатогӣ ҳангоми бор кардани наборҳо.</td></tr>';
      return;
    }

    bundles = data || [];
    const count = $("#bundleCount");
    if (count) count.textContent = bundles.length;

    $("#bundleRows").innerHTML = bundles.map(bundle => {
      const image = bundle.image_url ||
        (Array.isArray(bundle.gallery_images) ? bundle.gallery_images[0] : "");

      return `
        <tr>
          <td>${image
            ? `<img src="${esc(image)}" alt="">`
            : "—"}</td>
          <td>${esc(bundle.name || "Набор")}</td>
          <td>${Number(bundle.price || 0)} сомонӣ</td>
          <td>${bundle.is_active
            ? '<span class="tag-on">Фаъол</span>'
            : '<span class="tag-off">Пинҳон</span>'}</td>
          <td>
            <div class="act">
              <button class="btn btn-ghost" type="button"
                data-bundle-edit="${esc(bundle.id)}">Таҳрир</button>
              <button class="btn btn-danger" type="button"
                data-bundle-delete="${esc(bundle.id)}">Нест</button>
            </div>
          </td>
        </tr>
      `;
    }).join("") || '<tr><td colspan="5">Ҳоло наборе нест.</td></tr>';
  }

  function bundleRowClick(e) {
    const editBtn = e.target.closest("[data-bundle-edit]");
    const deleteBtn = e.target.closest("[data-bundle-delete]");

    if (editBtn) {
      const bundle = bundles.find(item =>
        String(item.id) === String(editBtn.dataset.bundleEdit)
      );
      if (!bundle) return;

      $("#bundleId").value = bundle.id;
      $("#bundleName").value = bundle.name || "";
      $("#bundleDescription").value = bundle.description || "";
      $("#bundleOldPrice").value = bundle.old_price ?? "";
      $("#bundlePrice").value = bundle.price ?? "";
      $("#bundleActive").checked = bundle.is_active !== false;

      bundleImageFiles = [];
      bundleImageUrls = Array.isArray(bundle.gallery_images)
        ? [...bundle.gallery_images]
        : (bundle.image_url ? [bundle.image_url] : []);

      $("#bundleSaveBtn").textContent = "Захира кардани тағйирот";
      $("#bundleCancelBtn").hidden = false;
      showBundle("", "");
      renderBundleImagePreview();
      updateBundlePricePreview();

      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    if (deleteBtn) deleteBundle(deleteBtn.dataset.bundleDelete);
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
      return showBundle("err", "Номи наборро дуруст ворид кун.");
    }
    if (!(price > 0)) {
      return showBundle("err", "Нархи ҳозира бояд аз 0 калон бошад.");
    }
    if (oldPrice !== null && (!(oldPrice > 0) || oldPrice <= price)) {
      return showBundle("err", "Нархи пешина бояд аз нархи ҳозира зиёд бошад.");
    }
    if (bundleImageFiles.some(file => !validImage(file))) {
      return showBundle("err", "Танҳо JPG, PNG ё WebP то 5 MB қабул мешавад.");
    }
    if (!id && !bundleImageFiles.length) {
      return showBundle("err", "Сурати наборро интихоб кун.");
    }

    const btn = $("#bundleSaveBtn");
    btn.disabled = true;
    btn.textContent = "Сабт шуда истодааст...";

    const newlyUploaded = [];

    try {
      for (const file of bundleImageFiles) {
        const url = await uploadImage(file);
        newlyUploaded.push(url);
        bundleImageUrls.push(url);
      }

      const imageUrls = [...bundleImageUrls];
      const row = {
        name,
        description: description || null,
        price,
        old_price: oldPrice,
        image_url: imageUrls[0] || null,
        gallery_images: imageUrls,
        book_ids: [],
        is_active: $("#bundleActive").checked
      };

      let result = id
        ? await DB.from("book_bundles").update(row).eq("id", id).select().single()
        : await DB.from("book_bundles").insert(row).select().single();

      // Some existing databases do not yet have the optional old_price column.
      if (result.error && /old_price|column/i.test(result.error.message)) {
        const compatibleRow = { ...row };
        delete compatibleRow.old_price;
        result = id
          ? await DB.from("book_bundles").update(compatibleRow).eq("id", id).select().single()
          : await DB.from("book_bundles").insert(compatibleRow).select().single();
      }

      if (result.error) throw new Error(result.error.message);

      const previous = id
        ? bundles.find(item => String(item.id) === String(id))
        : null;
      const previousUrls = previous
        ? (Array.isArray(previous.gallery_images)
            ? previous.gallery_images
            : (previous.image_url ? [previous.image_url] : []))
        : [];

      for (const oldUrl of previousUrls) {
        if (!imageUrls.includes(oldUrl)) {
          await deleteUploadedImage(oldUrl);
        }
      }

      showBundle("ok", id
        ? "Набор бомуваффақият навсозӣ шуд."
        : "Набор бомуваффақият илова шуд.");

      resetBundleForm();
      await loadBundles();

    } catch (err) {
      console.error("Save bundle:", err);
      for (const url of newlyUploaded) {
        await deleteUploadedImage(url);
      }
      showBundle("err", "Набор сабт нашуд: " + err.message);

    } finally {
      btn.disabled = false;
      btn.textContent = $("#bundleId").value
        ? "Захира кардани тағйирот"
        : "Сабти набор";
    }
  }

  async function deleteBundle(id) {
    const bundle = bundles.find(item => String(item.id) === String(id));
    if (!bundle) return;

    if (!confirm(`Набори «${bundle.name}» нест карда шавад?`)) return;

    const { data, error } = await DB
      .from("book_bundles")
      .delete()
      .eq("id", id)
      .select();

    if (error) {
      showBundle("err", "Набор нест карда нашуд: " + error.message);
      return;
    }
    if (!data || !data.length) {
      showBundle("err", "Иҷозати нест кардан нест.");
      return;
    }

    const urls = Array.isArray(bundle.gallery_images)
      ? bundle.gallery_images
      : (bundle.image_url ? [bundle.image_url] : []);

    for (const url of urls) await deleteUploadedImage(url);

    if (String($("#bundleId").value) === String(id)) {
      resetBundleForm();
    }

    showBundle("ok", "Набор нест карда шуд.");
    await loadBundles();
  }

  /* ELECTRONIC BOOKS IMAGE GALLERY */

  async function initEbookManager() {
    const nav = document.querySelector(".admin-nav");
    const bundlesPanel = $("#bundlesPanel");

    if (!nav || !bundlesPanel) {
      console.error("Admin navigation or bundles panel not found.");
      return;
    }

    // Add new tab
    if (!document.querySelector('[data-tab="ebooksPanel"]')) {
      const tab = document.createElement("button");
      tab.type = "button";
      tab.className = "admin-tab";
      tab.dataset.tab = "ebooksPanel";
      tab.textContent = "📖 Китобҳои электронӣ";
      nav.appendChild(tab);
    }

    // Add new panel
    if (!$("#ebooksPanel")) {
      const panel = document.createElement("section");
      panel.id = "ebooksPanel";
      panel.className = "admin-panel";

      panel.innerHTML = `
        <style>
          .ebook-admin-tools {
            display:flex;
            flex-wrap:wrap;
            align-items:center;
            gap:12px;
            margin:18px 0;
          }

          .ebook-upload-label {
            display:inline-flex;
            align-items:center;
            justify-content:center;
            padding:12px 18px;
            border-radius:10px;
            background:#151515;
            color:#fff;
            cursor:pointer;
            font-weight:600;
          }

          .ebook-upload-label input {
            display:none;
          }

          .ebook-upload-btn {
            padding:12px 20px;
            border:0;
            border-radius:10px;
            background:#F58200;
            color:#fff;
            font-weight:700;
            cursor:pointer;
          }

          .ebook-upload-btn:disabled {
            opacity:.5;
            cursor:not-allowed;
          }

          .ebook-admin-grid {
            display:grid;
            grid-template-columns:repeat(auto-fill,minmax(140px,1fr));
            gap:15px;
            margin-top:20px;
          }

          .ebook-admin-card {
            position:relative;
            overflow:hidden;
            border:1px solid #e5e5e5;
            border-radius:12px;
            background:#fff;
          }

          .ebook-admin-card img {
            display:block;
            width:100%;
            aspect-ratio:3/4;
            object-fit:cover;
          }

          .ebook-admin-delete {
            width:100%;
            padding:10px;
            border:0;
            background:#dc2626;
            color:white;
            font-weight:600;
            cursor:pointer;
          }

          .ebook-admin-empty {
            padding:25px;
            text-align:center;
            color:#888;
          }

          .ebook-admin-count {
            font-weight:700;
            margin:15px 0;
          }

          @media(max-width:500px) {
            .ebook-admin-grid {
              grid-template-columns:repeat(2,minmax(0,1fr));
            }
          }

          .admin-nav {
            grid-template-columns:repeat(4,minmax(0,1fr));
          }

          @media(max-width:650px) {
            .admin-nav {
              grid-template-columns:repeat(2,minmax(0,1fr));
            }
          }
        </style>

        <h2>📖 Китобҳои электронӣ</h2>

        <p>
          Суратҳои муқоваи китобҳои электрониро аз галерея интихоб ва боргузорӣ кун.
        </p>

        <div class="ebook-admin-tools">
          <label class="ebook-upload-label">
            ＋ Интихоби суратҳо
            <input
              type="file"
              id="ebookImageFiles"
              accept="image/jpeg,image/png,image/webp"
              multiple
            >
          </label>

          <button
            type="button"
            class="ebook-upload-btn"
            id="ebookUploadBtn"
          >
            Боргузорӣ
          </button>
        </div>

        <div id="ebookAdminMsg" class="msg"></div>

        <div class="ebook-admin-count">
          Ҳамагӣ: <span id="ebookImageCount">0</span> сурат
        </div>

        <div id="ebookImageLoader" hidden>
          Бор шуда истодааст...
        </div>

        <div id="ebookImageGrid" class="ebook-admin-grid"></div>
      `;

      bundlesPanel.insertAdjacentElement("afterend", panel);
    }

    $("#ebookUploadBtn").addEventListener("click", uploadEbookImages);
    $("#ebookImageGrid").addEventListener("click", ebookImageClick);

    await loadEbookImages();
  }

  function showEbook(type, message) {
    const el = $("#ebookAdminMsg");
    if (!el) return;

    el.className = "msg " + type;
    el.textContent = message;
  }

  async function loadEbookImages() {
    const loader = $("#ebookImageLoader");
    const grid = $("#ebookImageGrid");

    if (!grid) return;

    loader.hidden = false;

    const { data, error } = await DB
      .from("ebook_images")
      .select("*")
      .order("created_at", { ascending: false });

    loader.hidden = true;

    if (error) {
      showEbook("err", "Суратҳо бор нашуданд: " + error.message);
      return;
    }

    const images = data || [];

    $("#ebookImageCount").textContent = images.length;

    grid.innerHTML = images.map(img => `
      <div class="ebook-admin-card">
        <img
          src="${esc(img.image_url)}"
          alt="Китоби электронӣ"
          loading="lazy"
        >

        <button
          type="button"
          class="ebook-admin-delete"
          data-ebook-delete="${esc(img.id)}"
        >
          🗑 Нест кардан
        </button>
      </div>
    `).join("") || `
      <div class="ebook-admin-empty">
        Ҳоло ягон сурат илова нашудааст.
      </div>
    `;
  }

  async function uploadEbookImages() {
    const input = $("#ebookImageFiles");
    const btn = $("#ebookUploadBtn");
    const files = [...input.files];

    if (!files.length) {
      return showEbook("err", "Аввал суратҳоро интихоб кун.");
    }

    if (files.some(file => !validImage(file))) {
      return showEbook(
        "err",
        "Танҳо JPG, PNG ё WebP то 5 MB қабул мешавад."
      );
    }

    btn.disabled = true;
    btn.textContent = "Бор шуда истодааст...";

    const uploaded = [];

    try {
      for (const file of files) {
        const url = await uploadImage(file);

        uploaded.push(url);

        const { error } = await DB
          .from("ebook_images")
          .insert({
            image_url: url,
            is_active: true
          });

        if (error) {
          throw new Error(error.message);
        }
      }

      input.value = "";

      showEbook(
        "ok",
        "Суратҳо бомуваффақият илова шуданд!"
      );

      await loadEbookImages();

    } catch (err) {
      console.error(err);

      for (const url of uploaded) {
        await deleteUploadedImage(url);
      }

      showEbook("err", "Хатогӣ: " + err.message);

    } finally {
      btn.disabled = false;
      btn.textContent = "Боргузорӣ";
    }
  }

  async function ebookImageClick(e) {
    const btn = e.target.closest("[data-ebook-delete]");
    if (!btn) return;

    const id = btn.dataset.ebookDelete;

    if (!confirm("Ин сурат нест карда шавад?")) return;

    btn.disabled = true;

    const { data, error } = await DB
      .from("ebook_images")
      .delete()
      .eq("id", id)
      .select();

    if (error) {
      showEbook("err", "Сурат нест карда нашуд: " + error.message);
      btn.disabled = false;
      return;
    }

    if (!data || !data.length) {
      showEbook("err", "Иҷозати нест кардан нест.");
      btn.disabled = false;
      return;
    }

    await deleteUploadedImage(data[0].image_url);

    showEbook("ok", "Сурат нест карда шуд.");

    await loadEbookImages();
  }

  /* START */

  if (page === "admin-login") {
    initLogin();
  } else if (page === "admin") {
    initDashboard();
  }

})();
