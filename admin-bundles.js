/* NABOR — панели админ барои наборҳо (ҳимоя аз тарафи Supabase RLS) */
(async function () {
  "use strict";
  const C = window.BOOKSPRIME_CONFIG, DB = window.BOOKSPRIME_DB, $ = s => document.querySelector(s);
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const say = (t, x) => { const m = $("#msg"); m.className = "msg " + t; m.textContent = x; };
  if (!DB) { location.replace("admin-login.html"); return; }
  const { data: ss } = await DB.auth.getSession();
  const { data: ad } = await DB.from("admins").select("user_id").maybeSingle();
  if (!ss.session || !ad) { location.replace("admin-login.html"); return; }
  document.body.hidden = false;

  let books = [], bundles = [];
  const pick = () => [...document.querySelectorAll("#books input:checked")].map(i => i.value);
  const total = () => pick().reduce((a, id) => a + Number((books.find(b => b.id === id) || {}).price || 0), 0);
  function recalc() {
    const s = total(), p = parseFloat($("#price").value);
    $("#sum").textContent = "Ҷамъи нархҳо: " + s + " сомонӣ";
    $("#save").textContent = p > 0 && s > p ? `Тахфиф: ${(s - p).toFixed(2)} сомонӣ (−${Math.round((s - p) / s * 100)}%)` : "";
  }
  async function load() {
    const [a, b] = await Promise.all([
      DB.from("books").select("id,title,price").eq("is_active", true).order("title"),
      DB.from("bundles").select("*").order("created_at", { ascending: false })]);
    if (a.error || b.error) return say("err", "Бор нашуд: " + (a.error || b.error).message);
    books = a.data; bundles = b.data;
    $("#books").innerHTML = books.map(x => `<label style="display:flex;gap:8px;padding:4px 0"><input type="checkbox" value="${x.id}"> ${esc(x.title)} — ${Number(x.price)}</label>`).join("") || "Аввал китоб илова кунед.";
    $("#count").textContent = bundles.length;
    $("#list").innerHTML = bundles.map(x => `<div style="border-bottom:1px solid #eaeaea;padding:10px 0"><b>${esc(x.title)}</b> — ${Number(x.bundle_price)} сомонӣ ${x.is_active ? "" : '<span class="tag-off">Пинҳон</span>'}<br><small>${x.book_ids.length} китоб${x.gift_text ? " · 🎁 " + esc(x.gift_text) : ""}</small>
      <div class="act" style="margin-top:6px"><button class="btn btn-sm btn-ghost" data-tg="${x.id}">${x.is_active ? "Пинҳон кардан" : "Намоиш додан"}</button><button class="btn btn-sm btn-danger" data-del="${x.id}">Нест</button></div></div>`).join("") || "Ҳоло набор нест.";
  }
  $("#books").addEventListener("change", recalc); $("#price").addEventListener("input", recalc);

  $("#f").addEventListener("submit", async e => {
    e.preventDefault();
    const ids = pick(), title = $("#title").value.trim(), price = parseFloat($("#price").value), file = $("#giftimg").files[0], endsTxt = $("#ends").value.trim();
    if (ids.length < 2) return say("err", "Камаш 2 китоб интихоб кунед.");
    if (title.length < 2) return say("err", "Номи набор нависед.");
    if (!(price > 0)) return say("err", "Нархи набор нодуруст аст.");
    let ends = null; if (endsTxt) { const d = new Date(endsTxt + "T23:59:59"); if (isNaN(d)) return say("err", "Сана нодуруст аст (2026-12-31)."); ends = d.toISOString(); }
    if (file && (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 5 * 1024 * 1024)) return say("err", "Расми падарка нодуруст ё калон аст.");
    const btn = $("#save-btn"); btn.disabled = true; let url = null, path = null;
    try {
      if (file) {
        path = `gift-${Date.now()}-${Math.random().toString(36).slice(2, 7)}.${(file.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "")}`;
        const up = await DB.storage.from(C.BUCKET).upload(path, file, { contentType: file.type });
        if (up.error) throw new Error("Расм боргузорӣ нашуд: " + up.error.message);
        url = DB.storage.from(C.BUCKET).getPublicUrl(path).data.publicUrl;
      }
      const { error } = await DB.from("bundles").insert({ title, book_ids: ids, bundle_price: price, gift_text: $("#gift").value.trim() || null, gift_image_url: url, ends_at: ends, is_active: true }).select().single();
      if (error) throw new Error(error.message);
      say("ok", "Набор илова шуд."); $("#f").reset(); recalc(); await load();
    } catch (err) { if (path) DB.storage.from(C.BUCKET).remove([path]); say("err", "Захира нашуд: " + err.message); }
    btn.disabled = false;
  });

  $("#list").addEventListener("click", async e => {
    const tg = e.target.closest("[data-tg]"), del = e.target.closest("[data-del]");
    if (tg) { const b = bundles.find(x => x.id === tg.dataset.tg); const { data, error } = await DB.from("bundles").update({ is_active: !b.is_active }).eq("id", b.id).select(); if (error || !data.length) return say("err", "Тағйир нашуд."); await load(); }
    if (del && confirm("Набор нест карда шавад?")) { const { data, error } = await DB.from("bundles").delete().eq("id", del.dataset.del).select(); if (error || !data.length) return say("err", "Нест нашуд."); say("ok", "Набор нест шуд."); await load(); }
  });
  await load();
})();
