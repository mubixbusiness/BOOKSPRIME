
/* BOOKSPRIME — Admin Dashboard */
(function () {
  "use strict";

  const C = window.BOOKSPRIME_CONFIG;
  const DB = window.BOOKSPRIME_DB;
  const $ = s => document.querySelector(s);
  const page = document.body.dataset.page;

  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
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
          email,
          password
        });

        if (error) {
          throw new Error("Email ё парол нодуруст аст.");
        }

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

  /* DASHBOARD STATE */

  let books = [];
  let feedbacks = [];

  /* ADMIN TABS */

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

    await Promise.all([
      loadList(),
      loadFeedback()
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
      {
        contentType: file.type,
        upsert: false
      }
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
        <td>
          <img src="${esc(b.image_url)}" alt="">
        </td>

        <td>${esc(b.title)}</td>

        <td>${Number(b.price)}</td>

        <td>
          ${b.is_active
            ? "Фаъол"
            : '<span class="tag-off">Пинҳон</span>'}
        </td>

        <td>
          <div class="act">
            <button
              class="btn btn-sm btn-ghost"
              data-edit="${esc(b.id)}">
              Таҳрир
            </button>

            <button
              class="btn btn-sm btn-danger"
              data-del="${esc(b.id)}">
              Нест
            </button>
          </div>
        </td>
      </tr>
    `).join("") || `
      <tr>
        <td colspan="5">Ҳоло китобе нест.</td>
      </tr>
    `;
  }

  function resetForm() {
    $("#bookForm").reset();

    $("#bookId").value = "";
    $("#preview").hidden = true;

    $("#formTitle").textContent = "Китоби нав илова кардан";
    $("#saveBtn").textContent = "Add Book";

    $("#cancelBtn").hidden = true;
    $("#is_active").checked = true;
  }

  function rowClick(e) {
    const ed = e.target.closest("[data-edit]");
    const del = e.target.closest("[data-del]");

    if (ed) {
      const b = books.find(
        x => String(x.id) === ed.dataset.edit
      );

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

      $("#preview").src = b.image_url;
      $("#preview").hidden = false;

      $("#image").value = "";

      $("#formTitle").textContent = "Таҳрири китоб";
      $("#saveBtn").textContent = "Захира кардан";
      $("#cancelBtn").hidden = false;

      const more = document.querySelector(".more");
      if (more) more.open = true;

      window.scrollTo({
        top: 0,
        behavior: "smooth"
      });
    }

    if (del) {
      remove(del.dataset.del);
    }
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

    if (title.length < 2) {
      return show("err", "Номи китобро ворид кунед.");
    }

    if (!(price > 0)) {
      return show("err", "Нарх бояд аз 0 калон бошад.");
    }

    if (oldPrice !== null && !(oldPrice > 0)) {
      return show("err", "Нархи пештара нодуруст аст.");
    }

    if (description.length < 10) {
      return show("err", "Маълумоти китобро пурратар нависед.");
    }

    const btn = $("#saveBtn");

    btn.disabled = true;
    btn.textContent = "Лутфан интизор шавед...";

    let newUrl = null;

    try {
      const row = {
        title,
        price,
        description,
        old_price: oldPrice,
        author: $("#author").value.trim() || null,
        category: $("#category").value.trim() || null,
        is_popular: $("#is_popular").checked,
        is_active: $("#is_active").checked
      };

      if (file) {
        newUrl = await uploadImage(file);
        row.image_url = newUrl;
      }

      const res = id
        ? await DB.from("books")
            .update(row)
            .eq("id", id)
            .select()
            .single()
        : await DB.from("books")
            .insert(row)
            .select()
            .single();

      if (res.error) {
        throw new Error("Захира нашуд: " + res.error.message);
      }

      if (id && file) {
        const old = books.find(
          b => String(b.id) === String(id)
        );

        if (old) {
          await deleteUploadedImage(old.image_url);
        }
      }

      show(
        "ok",
        id ? "Китоб навсозӣ шуд." : "Китоб илова шуд."
      );

      resetForm();
      await loadList();

    } catch (err) {
      console.error(err);

      if (newUrl) {
        await deleteUploadedImage(newUrl);
      }

      show("err", err.message);

    } finally {
      btn.disabled = false;

      btn.textContent = $("#bookId").value
        ? "Захира кардан"
        : "Add Book";
    }
  }

  async function remove(id) {
    const b = books.find(
      x => String(x.id) === String(id)
    );

    if (!b) return;

    if (!confirm(
      `«${b.title}» нест карда шавад? Ин амалро бозгардонида намешавад.`
    )) return;

    const { data, error } = await DB
      .from("books")
      .delete()
      .eq("id", id)
      .select();

    if (error) {
      return show("err", "Нест нашуд: " + error.message);
    }

    if (!data || !data.length) {
      return show(
        "err",
        "Иҷозат нест ё китоб аллакай нест шудааст."
      );
    }

    await deleteUploadedImage(b.image_url);

    if (String($("#bookId").value) === String(id)) {
      resetForm();
    }

    show("ok", "Китоб нест карда шуд.");

    await loadList();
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

      showFeedback(
        "err",
        "Фикрҳо бор нашуданд: " + error.message
      );

      $("#feedbackRows").innerHTML = `
        <tr>
          <td colspan="5">
            Хатогӣ ҳангоми бор кардани фикрҳо.
          </td>
        </tr>
      `;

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

      let statusText = "Интизорӣ";
      let statusClass = "tag-off";

      if (f.status === "approved") {
        statusText = "Нашршуда";
        statusClass = "tag-on";
      }

      if (f.status === "rejected") {
        statusText = "Радшуда";
      }

      let actions = "";

      if (f.status === "pending") {
        actions = `
          <button
            class="btn btn-sm"
            data-feedback-action="approve"
            data-id="${esc(f.id)}">
            Нашр кардан
          </button>

          <button
            class="btn btn-sm btn-ghost"
            data-feedback-action="reject"
            data-id="${esc(f.id)}">
            Рад кардан
          </button>
        `;
      } else if (f.status === "approved") {
        actions = `
          <button
            class="btn btn-sm btn-ghost"
            data-feedback-action="reject"
            data-id="${esc(f.id)}">
            Пинҳон кардан
          </button>
        `;
      } else {
        actions = `
          <button
            class="btn btn-sm"
            data-feedback-action="approve"
            data-id="${esc(f.id)}">
            Нашр кардан
          </button>
        `;
      }

      actions += `
        <button
          class="btn btn-sm btn-danger"
          data-feedback-action="delete"
          data-id="${esc(f.id)}">
          Нест кардан
        </button>
      `;

      return `
        <tr>
          <td>
            <b>${esc(f.name)}</b>
          </td>

          <td style="min-width:220px;white-space:normal">
            ${esc(f.message)}
          </td>

          <td>${esc(date)}</td>

          <td>
            <span class="${statusClass}">
              ${statusText}
            </span>
          </td>

          <td>
            <div class="act" style="flex-wrap:wrap">
              ${actions}
            </div>
          </td>
        </tr>
      `;
    }).join("") || `
      <tr>
        <td colspan="5">
          Ҳоло ягон фикру мулоҳиза нест.
        </td>
      </tr>
    `;
  }

  async function feedbackClick(e) {
    const btn = e.target.closest("[data-feedback-action]");
    if (!btn) return;

    const id = btn.dataset.id;
    const action = btn.dataset.feedbackAction;

    const feedback = feedbacks.find(
      f => String(f.id) === String(id)
    );

    if (!feedback) return;

    if (action === "delete") {
      if (!confirm("Ин фикр пурра нест карда шавад?")) {
        return;
      }

      btn.disabled = true;

      const { error } = await DB
        .from("feedbacks")
        .delete()
        .eq("id", id);

      if (error) {
        showFeedback(
          "err",
          "Фикр нест карда нашуд: " + error.message
        );

        btn.disabled = false;
        return;
      }

      showFeedback("ok", "Фикр нест карда шуд.");

      await loadFeedback();
      return;
    }

    const newStatus = action === "approve"
      ? "approved"
      : action === "reject"
        ? "rejected"
        : null;

    if (!newStatus) return;

    btn.disabled = true;

    const { error } = await DB
      .from("feedbacks")
      .update({ status: newStatus })
      .eq("id", id);

    if (error) {
      showFeedback(
        "err",
        "Ҳолати фикр тағйир дода нашуд: " + error.message
      );

      btn.disabled = false;
      return;
    }

    showFeedback(
      "ok",
      newStatus === "approved"
        ? "Фикр дар сайт нашр шуд."
        : "Фикр рад ё пинҳон карда шуд."
    );

    await loadFeedback();
  }

  /* START */

  if (page === "admin-login") {
    initLogin();
  } else if (page === "admin") {
    initDashboard();
  }

})();
