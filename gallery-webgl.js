
/* =========================================================
   BOOKSPRIME — PREMIUM LIVE 3D BOOK GALLERY
   Three.js r128 + Supabase + Book Details + Shopping Cart
   ========================================================= */

(() => {
  "use strict";

  const THREE = window.THREE;
  const DB = window.BOOKSPRIME_DB;

  if (!THREE || !DB) {
    console.error("BOOKSPRIME: Three.js ё Supabase пайваст нест.");
    return;
  }

  const $ = id => document.getElementById(id);

  const canvas = $("galleryCanvas");
  const app = $("galleryApp");
  const labelsBox = $("cardLabels");
  const titleElement = $("galleryTitle");
  const tick = $("progressTick");
  const overlay = $("detailOverlay");
  const detailImage = $("detailImage");
  const detailTitle = $("detailTitle");
  const detailDescription = $("detailDescription");
  const detailNumber = $("detailNumber");
  const toast = $("labToast");

  if (!canvas) return;

  /* SETTINGS */

  const SETTINGS = {
    cardWidth: 1.78,
    cardHeight: 2.5,
    spacing: 2.05,
    animationSpeed: 0.035,
    refreshInterval: 60000
  };

  let books = [];
  let cards = [];
  let textures = [];
  let currentIndex = 0;
  let targetIndex = 0;
  let isDragging = false;
  let dragStartX = 0;
  let dragStartIndex = 0;
  let pointerMoved = false;
  let selectedBook = null;
  let loading = false;
  let refreshTimer = null;
  let realtimeChannel = null;
  let navigationAudio = null;
  let lastWheelAt = 0;

  /* CLEAN OLD INTERFACE */

  [
    "labExp",
    "gridToggle",
    "aboutBtn",
    "talkBtn",
    "sfxToggle",
    "cardLabels",
    "galleryProgress",
    "crossVideo"
  ].forEach(id => {
    const el = $(id);
    if (el) el.style.display = "none";
  });

  document.querySelector(".lab-nav")?.remove();
  document.querySelector(".lab-footer")?.remove();

  if (titleElement) titleElement.style.display = "none";

  /* BACK TO MENU */

  const backButton = document.createElement("button");
  backButton.id = "bpBackToMenu";
  backButton.type = "button";
  backButton.textContent = "←  БА МЕНЮ";

  backButton.style.cssText = `
    position: fixed;
    top: 25px;
    left: 25px;
    z-index: 500;
    padding: 13px 21px;
    border: 1px solid rgba(245,130,0,.45);
    border-radius: 30px;
    background: rgba(12,12,14,.78);
    color: #fff;
    font-size: 11px;
    font-weight: 700;
    letter-spacing: 1.5px;
    cursor: pointer;
    backdrop-filter: blur(15px);
    transition: .25s ease;
  `;

  backButton.addEventListener("mouseenter", () => {
    backButton.style.background = "#F58200";
    backButton.style.borderColor = "#F58200";
    backButton.style.transform = "translateY(-2px)";
  });

  backButton.addEventListener("mouseleave", () => {
    backButton.style.background = "rgba(12,12,14,.78)";
    backButton.style.borderColor = "rgba(245,130,0,.45)";
    backButton.style.transform = "translateY(0)";
  });

  backButton.addEventListener("click", () => {
    window.location.href = "index.html";
  });

  (app || document.body).appendChild(backButton);

  /* TOAST */

  function showToast(message) {
    if (!toast) return;

    toast.textContent = message;
    toast.classList.add("show");

    clearTimeout(showToast.timer);

    showToast.timer = setTimeout(() => {
      toast.classList.remove("show");
    }, 2500);
  }

  function safeText(value, fallback = "") {
    return String(value ?? fallback).trim();
  }

  function money(value) {
    const number = Number(value);
    if (!Number.isFinite(number)) return "";
    return number.toLocaleString("ru-RU") + " сомонӣ";
  }

  /* BOOK INFORMATION */

  const bookInfoPanel = document.createElement("div");
  bookInfoPanel.id = "bpBookInfo";

  bookInfoPanel.innerHTML = `
    <div class="bp-book-title">BOOKSPRIME</div>
    <div class="bp-book-author">МУАЛЛИФ · Номаълум</div>
  `;

  const bookInfoStyle = document.createElement("style");

  bookInfoStyle.textContent = `
    #bpBookInfo {
      position: fixed;
      z-index: 80;
      left: 50%;
      bottom: 35px;
      transform: translateX(-50%);
      width: min(90%, 680px);
      text-align: center;
      pointer-events: none;
      padding: 18px 25px;
      background: linear-gradient(
        180deg,
        transparent,
        rgba(5,5,8,.68)
      );
    }

    #bpBookInfo .bp-book-title {
      color: #fff;
      font-size: clamp(19px, 2.2vw, 29px);
      font-weight: 600;
      letter-spacing: .02em;
      line-height: 1.4;
      overflow-wrap: anywhere;
      text-shadow: 0 3px 20px rgba(0,0,0,.8);
    }

    #bpBookInfo .bp-book-author {
      margin-top: 8px;
      color: #F58200;
      font-size: 11px;
      font-weight: 600;
      letter-spacing: .16em;
      text-transform: uppercase;
    }

    @media(max-width:600px) {
      #bpBookInfo {
        bottom: 25px;
        width: 94%;
      }

      #bpBookInfo .bp-book-title {
        font-size: 19px;
      }

      #bpBookInfo .bp-book-author {
        font-size: 10px;
      }
    }
  `;

  document.head.appendChild(bookInfoStyle);
  (app || document.body).appendChild(bookInfoPanel);

  function updateBookInfo(book) {
    bookInfoPanel.querySelector(".bp-book-title").textContent =
      safeText(book?.title, "BOOKSPRIME");

    bookInfoPanel.querySelector(".bp-book-author").textContent =
      "МУАЛЛИФ  ·  " +
      safeText(book?.author, "Номаълум");
  }

  /* CART */

  function addBookToCart(book) {
    if (!book) return;

    let cart = [];

    try {
      cart = JSON.parse(
        localStorage.getItem("BOOKSPRIME_cart")
      ) || [];

      if (!Array.isArray(cart)) cart = [];
    } catch {
      cart = [];
    }

    const existing = cart.find(item =>
      String(item.id) === String(book.id)
    );

    if (existing) {
      existing.qty = Number(existing.qty || 0) + 1;
    } else {
      cart.push({
        id: book.id,
        type: "book",
        title: safeText(book.title, "Китоб"),
        price: Number(book.price || 0),
        image_url: safeText(book.image_url),
        qty: 1
      });
    }

    localStorage.setItem(
      "BOOKSPRIME_cart",
      JSON.stringify(cart)
    );

    const count = $("cartCount");

    if (count) {
      const quantity = cart.reduce(
        (sum, item) => sum + Number(item.qty || 0),
        0
      );

      count.textContent = quantity;
      count.style.display = quantity ? "flex" : "none";
    }

    showToast("Китоб ба сабад илова шуд ✓");
  }

  /* DETAIL WINDOW STYLE */

  const detailStyle = document.createElement("style");

  detailStyle.textContent = `
    #detailOverlay {
      position: fixed !important;
      inset: 0 !important;
      z-index: 9999 !important;
      display: none;
      align-items: center !important;
      justify-content: center !important;
      gap: 35px;
      padding: 55px !important;
      box-sizing: border-box;
      background: rgba(5,5,5,.94) !important;
      backdrop-filter: blur(18px);
      -webkit-backdrop-filter: blur(18px);
      opacity: 0;
      transition: opacity .35s ease;
    }

    #detailOverlay.active {
      display: flex !important;
      opacity: 1;
    }

    #detailOverlay .detail-content {
      order: 1;
      width: min(48%, 600px);
      padding: 25px;
      box-sizing: border-box;
      color: #fff;
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      justify-content: center;
      animation: bpTextAppear .45s ease both;
    }

    #detailOverlay .detail-image {
      order: 2;
      width: min(42%, 470px);
      height: min(70vh, 600px);
      display: flex;
      align-items: center;
      justify-content: center;
      overflow: hidden;
      box-sizing: border-box;
      border: 1px solid rgba(245,130,0,.25);
      border-radius: 18px;
      background: radial-gradient(
        circle,
        rgba(245,130,0,.13),
        rgba(15,15,15,.2) 70%
      );
      animation: bpBookAppear .6s cubic-bezier(.2,.8,.2,1);
    }

    #detailOverlay .detail-image img {
      width: 100%;
      height: 100%;
      object-fit: contain;
      padding: 25px;
      box-sizing: border-box;
      filter: drop-shadow(0 20px 35px rgba(0,0,0,.6));
    }

    #detailOverlay #detailNumber {
      color: #F58200;
      font-size: 11px;
      font-weight: 700;
      letter-spacing: 4px;
      margin-bottom: 20px;
    }

    #detailOverlay #detailTitle {
      color: #fff;
      font-size: clamp(27px, 4vw, 48px);
      line-height: 1.15;
      margin: 0 0 22px;
      font-weight: 700;
    }

    #detailOverlay #detailDescription {
      color: rgba(255,255,255,.72);
      font-size: 15px;
      line-height: 1.9;
      white-space: pre-line;
      max-width: 520px;
    }

    #detailOverlay #galleryAddCartButton {
      margin-top: 28px;
      padding: 16px 30px;
      border: 0;
      border-radius: 8px;
      background: #F58200;
      color: #fff;
      font-size: 13px;
      font-weight: 800;
      letter-spacing: 1px;
      cursor: pointer;
      transition: .25s ease;
    }

    #detailOverlay #galleryAddCartButton:hover {
      background: #ff9b26;
      transform: translateY(-3px);
      box-shadow: 0 10px 30px rgba(245,130,0,.25);
    }

    #detailOverlay #openBookButton {
      margin-top: 12px;
      padding: 12px 0;
      background: transparent;
      color: rgba(255,255,255,.65);
      border: 0;
      cursor: pointer;
      font-size: 13px;
    }

    #detailOverlay #openBookButton:hover {
      color: #F58200;
    }

    #detailOverlay #closeDetail {
      position: absolute !important;
      top: 25px !important;
      right: 30px !important;
      z-index: 10;
      padding: 12px 18px !important;
      border: 1px solid rgba(255,255,255,.2) !important;
      border-radius: 30px !important;
      background: rgba(255,255,255,.06) !important;
      color: #fff !important;
      cursor: pointer;
      font-size: 12px;
      letter-spacing: 1px;
      transition: .25s;
    }

    #detailOverlay #closeDetail:hover {
      border-color: #F58200 !important;
      color: #F58200 !important;
    }

    @keyframes bpBookAppear {
      from {
        opacity: 0;
        transform: translateX(35px) scale(.92);
      }
      to {
        opacity: 1;
        transform: translateX(0) scale(1);
      }
    }

    @keyframes bpTextAppear {
      from {
        opacity: 0;
        transform: translateX(-20px);
      }
      to {
        opacity: 1;
        transform: translateX(0);
      }
    }

    @media(max-width:700px) {
      #detailOverlay {
        flex-direction: column !important;
        gap: 15px;
        padding: 65px 20px 25px !important;
        overflow-y: auto !important;
        justify-content: flex-start !important;
      }

      #detailOverlay .detail-image {
        order: 1;
        width: 100%;
        height: 34vh;
        min-height: 190px;
        flex-shrink: 0;
      }

      #detailOverlay .detail-image img {
        padding: 12px;
      }

      #detailOverlay .detail-content {
        order: 2;
        width: 100%;
        padding: 10px 5px 25px;
      }

      #detailOverlay #detailTitle {
        font-size: 27px;
      }

      #detailOverlay #detailDescription {
        font-size: 13px;
      }

      #detailOverlay #closeDetail {
        top: 13px !important;
        right: 17px !important;
      }
    }
  `;

  document.head.appendChild(detailStyle);

  /* CLICK SOUND */

  function playBookClick() {
    try {
      const AudioClass =
        window.AudioContext || window.webkitAudioContext;

      if (!AudioClass) return;

      if (!navigationAudio) {
        navigationAudio = new AudioClass();
      }

      if (navigationAudio.state === "suspended") {
        navigationAudio.resume();
      }

      const oscillator = navigationAudio.createOscillator();
      const gain = navigationAudio.createGain();
      const now = navigationAudio.currentTime;

      oscillator.type = "sine";
      oscillator.frequency.setValueAtTime(1050, now);
      oscillator.frequency.exponentialRampToValueAtTime(
        650,
        now + .045
      );

      gain.gain.setValueAtTime(.055, now);
      gain.gain.exponentialRampToValueAtTime(
        .001,
        now + .055
      );

      oscillator.connect(gain);
      gain.connect(navigationAudio.destination);

      oscillator.start(now);
      oscillator.stop(now + .06);
    } catch (error) {
      console.warn("BOOKSPRIME sound:", error);
    }
  }

  /* THREE.JS */

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: "high-performance"
  });

  renderer.setPixelRatio(
    Math.min(window.devicePixelRatio || 1, 2)
  );

  renderer.setClearColor(0x080808, 0);

  if ("outputEncoding" in renderer) {
    renderer.outputEncoding = THREE.sRGBEncoding;
  }

  const scene = new THREE.Scene();
  scene.background = null;

  if (app) {
    app.style.background = `
      radial-gradient(
        ellipse at 50% 45%,
        rgba(110,52,12,.27) 0%,
        rgba(45,23,13,.13) 38%,
        transparent 70%
      ),
      linear-gradient(
        135deg,
        #09090d 0%,
        #101014 55%,
        #08080b 100%
      )
    `;
  }

  const camera = new THREE.PerspectiveCamera(
    38,
    window.innerWidth / window.innerHeight,
    .1,
    100
  );

  camera.position.set(0, 0, 10);

  scene.add(new THREE.AmbientLight(0xffffff, 1.4));

  const mainLight = new THREE.PointLight(0xffffff, 1.8);
  mainLight.position.set(-3, 5, 7);
  scene.add(mainLight);

  const orangeLight = new THREE.PointLight(0xf58200, 1.2);
  orangeLight.position.set(4, -2, 5);
  scene.add(orangeLight);

  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const loader = new THREE.TextureLoader();

  loader.setCrossOrigin("anonymous");

  /* FALLBACK COVER */

  function createFallbackTexture(book) {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 720;

    const ctx = c.getContext("2d");
    const gradient = ctx.createLinearGradient(0, 0, 512, 720);

    gradient.addColorStop(0, "#292929");
    gradient.addColorStop(1, "#080808");

    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 512, 720);

    ctx.strokeStyle = "#F58200";
    ctx.lineWidth = 5;
    ctx.strokeRect(25, 25, 462, 670);

    ctx.fillStyle = "#F58200";
    ctx.font = "bold 25px Arial";
    ctx.textAlign = "center";
    ctx.fillText("BOOKSPRIME", 256, 100);

    ctx.fillStyle = "#fff";
    ctx.font = "bold 34px Arial";

    const words = safeText(book.title, "Китоб").split(" ");
    let line = "";
    let y = 300;

    for (const word of words) {
      const test = line ? line + " " + word : word;

      if (ctx.measureText(test).width > 400) {
        ctx.fillText(line, 256, y);
        line = word;
        y += 48;
      } else {
        line = test;
      }
    }

    if (line) ctx.fillText(line, 256, y);

    const texture = new THREE.CanvasTexture(c);

    if ("encoding" in texture) {
      texture.encoding = THREE.sRGBEncoding;
    }

    return texture;
  }

  /* LOAD TEXTURE */

  function loadTexture(url, book) {
    return new Promise(resolve => {
      if (!url) {
        resolve(createFallbackTexture(book));
        return;
      }

      loader.load(
        url,
        texture => {
          texture.minFilter = THREE.LinearMipmapLinearFilter;
          texture.magFilter = THREE.LinearFilter;

          if ("encoding" in texture) {
            texture.encoding = THREE.sRGBEncoding;
          }

          resolve(texture);
        },
        undefined,
        () => resolve(createFallbackTexture(book))
      );
    });
  }

  /* RESIZE */

  function resize() {
    const width = window.innerWidth;
    const height = window.innerHeight;

    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.position.z = 10;
    camera.updateProjectionMatrix();
  }

  window.addEventListener("resize", resize);

  /* CLEAR CARDS */

  function clearCards() {
    cards.forEach(card => {
      scene.remove(card.mesh);
      card.mesh.geometry.dispose();
      card.mesh.material.dispose();
    });

    cards = [];

    textures.forEach(texture => texture.dispose());
    textures = [];
  }

  /* CREATE CARDS */

  async function createCards() {
    clearCards();

    const loadedTextures = await Promise.all(
      books.map(book => loadTexture(book.image_url, book))
    );

    textures = loadedTextures;

    books.forEach((book, index) => {
      const geometry = new THREE.PlaneGeometry(
        SETTINGS.cardWidth,
        SETTINGS.cardHeight
      );

      const material = new THREE.MeshStandardMaterial({
        map: loadedTextures[index],
        roughness: .48,
        metalness: .05,
        side: THREE.DoubleSide
      });

      const mesh = new THREE.Mesh(geometry, material);
      mesh.userData.bookIndex = index;

      scene.add(mesh);
      cards.push({ mesh, book, index });
    });

    updateCardPositions();
    updateInterface();
  }

  /* CARD POSITIONS */

  function updateCardPositions() {
    if (!cards.length) return;

    cards.forEach(card => {
      const mesh = card.mesh;
      const distance = card.index - currentIndex;
      const curve = Math.min(Math.abs(distance), 6);

      mesh.position.set(
        distance * SETTINGS.spacing,
        -.12 * curve,
        -.16 * curve
      );

      mesh.rotation.y = -distance * .13;
      mesh.rotation.z = 0;

      mesh.scale.setScalar(
        Math.max(.72, 1 - Math.abs(distance) * .035)
      );
    });
  }

  /* INTERFACE */

  function updateInterface() {
    if (!books.length) {
      updateBookInfo(null);

      if (labelsBox) {
        labelsBox.textContent = "Ҳоло китоб мавҷуд нест.";
      }

      if (tick) tick.style.width = "0%";
      return;
    }

    const index = THREE.MathUtils.clamp(
      Math.round(currentIndex),
      0,
      books.length - 1
    );

    const book = books[index];

    updateBookInfo(book);

    if (titleElement) {
      titleElement.textContent = safeText(
        book.title,
        "BOOKSPRIME"
      );
    }

    if (labelsBox) {
      labelsBox.textContent =
        `${index + 1} / ${books.length}`;
    }

    if (tick) {
      tick.style.width =
        ((index + 1) / books.length * 100) + "%";
    }
  }

  /* DETAIL BUTTONS */

  function createDetailButtons() {
    if (!overlay) return;

    const content = overlay.querySelector(".detail-content");
    if (!content) return;

    let cartButton = $("galleryAddCartButton");

    if (!cartButton) {
      cartButton = document.createElement("button");
      cartButton.id = "galleryAddCartButton";
      cartButton.type = "button";
      cartButton.textContent = "🛒  БА САБАД";

      cartButton.addEventListener("click", () => {
        if (!selectedBook) return;
        addBookToCart(selectedBook);
      });

      content.appendChild(cartButton);
    }

    let viewButton = $("openBookButton");

    if (!viewButton) {
      viewButton = document.createElement("button");
      viewButton.id = "openBookButton";
      viewButton.type = "button";
      viewButton.textContent = "Дидани маълумоти пурра →";

      viewButton.addEventListener("click", () => {
        if (!selectedBook) return;

        window.location.href =
          "book.html?id=" +
          encodeURIComponent(selectedBook.id);
      });

      content.appendChild(viewButton);
    }
  }

  /* OPEN BOOK DETAILS */

  function openDetails(index) {
    const book = books[index];

    if (!book || !overlay) return;

    selectedBook = book;

    if (detailImage) {
      detailImage.src = safeText(book.image_url);
      detailImage.alt = safeText(book.title);
    }

    if (detailTitle) {
      detailTitle.textContent =
        safeText(book.title, "Китоб");
    }

    if (detailDescription) {
      const author = safeText(book.author);
      const price = money(book.price);

      const description = safeText(
        book.description,
        "Маълумоти иловагӣ барои ин китоб ҳоло дастрас нест."
      );

      detailDescription.textContent = [
        author ? "Муаллиф: " + author : "",
        price ? "Нарх: " + price : "",
        description
      ].filter(Boolean).join("\n\n");
    }

    if (detailNumber) {
      detailNumber.textContent =
        "КИТОБ " + String(index + 1).padStart(2, "0");
    }

    createDetailButtons();

    overlay.style.display = "flex";

    requestAnimationFrame(() => {
      overlay.classList.add("active");
    });
  }

  function closeDetails() {
    if (!overlay) return;

    overlay.classList.remove("active");

    setTimeout(() => {
      if (!overlay.classList.contains("active")) {
        overlay.style.display = "";
      }
    }, 350);

    selectedBook = null;
  }

  $("closeDetail")?.addEventListener(
    "click",
    closeDetails
  );

  overlay?.addEventListener("click", event => {
    if (event.target === overlay) {
      closeDetails();
    }
  });

  /* NAVIGATION */

  function goToBook(direction) {
    if (!books.length) return;

    const baseIndex = Math.round(targetIndex);

    const nextIndex = THREE.MathUtils.clamp(
      baseIndex + direction,
      0,
      books.length - 1
    );

    if (nextIndex === baseIndex) return;

    currentIndex = nextIndex;
    targetIndex = nextIndex;

    updateCardPositions();
    updateInterface();
    playBookClick();
  }

  /* POINTER */

  function setPointer(event) {
    const rect = canvas.getBoundingClientRect();

    pointer.x =
      ((event.clientX - rect.left) / rect.width) * 2 - 1;

    pointer.y =
      -((event.clientY - rect.top) / rect.height) * 2 + 1;
  }

  canvas.addEventListener("pointerdown", event => {
    if (!books.length || overlay?.classList.contains("active")) {
      return;
    }

    isDragging = true;
    pointerMoved = false;
    dragStartX = event.clientX;
    dragStartIndex = targetIndex;

    canvas.setPointerCapture?.(event.pointerId);
  });

  canvas.addEventListener("pointermove", event => {
    if (!isDragging) return;

    const delta = event.clientX - dragStartX;

    if (Math.abs(delta) > 5) {
      pointerMoved = true;
    }

    targetIndex = THREE.MathUtils.clamp(
      dragStartIndex -
        delta / Math.max(window.innerWidth, 1) *
        books.length * 1.6,
      0,
      Math.max(0, books.length - 1)
    );
  });

  canvas.addEventListener("pointerup", event => {
    if (!isDragging) return;

    isDragging = false;

    if (pointerMoved) {
      const nextIndex = THREE.MathUtils.clamp(
        Math.round(targetIndex),
        0,
        books.length - 1
      );

      const changed =
        nextIndex !== Math.round(currentIndex);

      currentIndex = nextIndex;
      targetIndex = nextIndex;

      updateCardPositions();
      updateInterface();

      if (changed) playBookClick();
      return;
    }

    setPointer(event);
    raycaster.setFromCamera(pointer, camera);

    const intersections = raycaster.intersectObjects(
      cards.map(card => card.mesh)
    );

    if (intersections.length) {
      const index =
        intersections[0].object.userData.bookIndex;

      if (Number.isInteger(index)) {
        currentIndex = index;
        targetIndex = index;

        updateCardPositions();
        updateInterface();
        openDetails(index);
      }
    }
  });

  canvas.addEventListener("pointercancel", () => {
    isDragging = false;

    const nextIndex = THREE.MathUtils.clamp(
      Math.round(targetIndex),
      0,
      Math.max(0, books.length - 1)
    );

    currentIndex = nextIndex;
    targetIndex = nextIndex;
  });

  /* WHEEL — ONE BOOK PER ACTION */

  canvas.addEventListener("wheel", event => {
    if (!books.length ||
        overlay?.classList.contains("active")) {
      return;
    }

    event.preventDefault();

    const now = Date.now();

    if (now - lastWheelAt < 190) return;

    const direction =
      Math.sign(event.deltaY || event.deltaX);

    if (!direction) return;

    lastWheelAt = now;
    goToBook(direction);
  }, { passive: false });

  /* KEYBOARD */

  window.addEventListener("keydown", event => {
    if (overlay?.classList.contains("active")) {
      if (event.key === "Escape") closeDetails();
      return;
    }

    if (event.key === "ArrowRight") goToBook(1);
    if (event.key === "ArrowLeft") goToBook(-1);
  });

  /* SUPABASE */

  async function fetchBooks() {
    const { data, error } = await DB
      .from("books")
      .select("*")
      .eq("is_active", true)
      .order("created_at", { ascending: false });

    if (error) throw error;

    return data || [];
  }

  async function refreshBooks(showMessage = false) {
    if (loading) return;

    loading = true;

    try {
      const newBooks = await fetchBooks();

      const oldIds = books
        .map(book => String(book.id))
        .join("|");

      const newIds = newBooks
        .map(book => String(book.id))
        .join("|");

      const changed =
        oldIds !== newIds ||
        JSON.stringify(books) !==
        JSON.stringify(newBooks);

      if (!changed) return;

      const previousId = books[
        Math.max(
          0,
          Math.min(
            books.length - 1,
            Math.round(currentIndex)
          )
        )
      ]?.id;

      books = newBooks;

      if (!books.length) {
        clearCards();
        currentIndex = 0;
        targetIndex = 0;
        updateInterface();
        showToast("Ҳоло дар каталог китоб нест.");
        return;
      }

      const previousIndex = books.findIndex(
        book => String(book.id) === String(previousId)
      );

      currentIndex =
        previousIndex >= 0 ? previousIndex : 0;

      targetIndex = currentIndex;

      await createCards();

      if (showMessage) {
        showToast("Каталоги китобҳо нав шуд.");
      }

    } catch (error) {
      console.error(
        "BOOKSPRIME Supabase error:",
        error
      );

      showToast(
        "Хатогӣ ҳангоми бор кардани китобҳо."
      );

    } finally {
      loading = false;
    }
  }

  /* LIVE UPDATES */

  function startRealtime() {
    try {
      realtimeChannel = DB
        .channel("booksprime-gallery-live")
        .on(
          "postgres_changes",
          {
            event: "*",
            schema: "public",
            table: "books"
          },
          () => {
            clearTimeout(refreshBooks.timer);

            refreshBooks.timer = setTimeout(() => {
              refreshBooks(true);
            }, 700);
          }
        )
        .subscribe(status => {
          console.log(
            "BOOKSPRIME realtime:",
            status
          );
        });

    } catch (error) {
      console.warn(
        "BOOKSPRIME realtime дастрас нест:",
        error
      );
    }

    refreshTimer = setInterval(() => {
      refreshBooks(false);
    }, SETTINGS.refreshInterval);
  }

  /* ANIMATION */

  function animate() {
    requestAnimationFrame(animate);

    if (!isDragging) {
      currentIndex +=
        (targetIndex - currentIndex) *
        SETTINGS.animationSpeed;
    }

    if (
      Math.abs(targetIndex - currentIndex) < .001
    ) {
      currentIndex = targetIndex;
    }

    updateCardPositions();
    updateInterface();

    if (cards.length) {
      const centerIndex = Math.round(currentIndex);

      cards.forEach(card => {
        const distance =
          Math.abs(card.index - centerIndex);

        const material = card.mesh.material;

        if (material) {
          material.emissive.setHex(
            distance === 0 ? 0x17100a : 0x000000
          );

          material.emissiveIntensity =
            distance === 0 ? .5 : 0;
        }
      });
    }

    renderer.render(scene, camera);
  }

  /* START */

  async function init() {
    resize();
    animate();

    await refreshBooks();
    startRealtime();

    console.log(
      "BOOKSPRIME 3D Gallery фаъол шуд."
    );
  }

  init();

  /* CLEANUP */

  window.addEventListener("beforeunload", () => {
    if (refreshTimer) {
      clearInterval(refreshTimer);
    }

    if (realtimeChannel) {
      DB.removeChannel(realtimeChannel);
    }

    if (navigationAudio) {
      navigationAudio.close();
    }

    clearCards();
    renderer.dispose();
  });

})();
