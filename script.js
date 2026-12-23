/**
 * ============================================================================
 * 黑五購物車你需要什麼 — Gymshark 3 格底部導覽 + Tinder 快篩主程式 (script.js)
 * ============================================================================
 */
(() => {
  "use strict";

  const STORAGE_KEYS = {
    items: "bf_wishlist_items_v1",
    swipeQueue: "bf_swipe_queue_v1",
    swipeStats: "bf_swipe_stats_v1",
    budget: "bf_wishlist_budget_v1",
    checklist: "bf_wishlist_checklist_v1",
    activeTab: "bf_active_tab_v2",
    homeSubTab: "bf_home_subtab_v1",
  };

  const TAB_ORDER = ["home", "bag", "wishlist"];
  const PRIORITY_WEIGHT = { high: 3, medium: 2, low: 1 };
  const PRIORITY_LABELS = { high: "高優先", medium: "中優先", low: "低優先" };
  const PRICE_CHECK_ORDER = ["checked", "tracking", "unchecked"];
  const PRICE_CHECK_META = {
    checked: { label: "已比價", tone: "ok", title: "點擊切換比價狀態" },
    tracking: { label: "觀察中", tone: "neutral", title: "點擊切換比價狀態" },
    unchecked: { label: "未比價", tone: "warn", title: "點擊切換比價狀態" },
  };

  const currencyFormatter = new Intl.NumberFormat("zh-TW", {
    style: "currency",
    currency: "TWD",
    maximumFractionDigits: 0,
  });

  const DEFAULT_ITEMS = Array.isArray(window.INITIAL_WISHLIST)
    ? window.INITIAL_WISHLIST
    : [];
  const DEFAULT_SWIPE_QUEUE = Array.isArray(window.INITIAL_SWIPE_QUEUE)
    ? window.INITIAL_SWIPE_QUEUE
    : [];
  const DEFAULT_BUDGET =
    typeof window.DEFAULT_BUDGET_TWD === "number" && window.DEFAULT_BUDGET_TWD >= 0
      ? window.DEFAULT_BUDGET_TWD
      : 15000;

  const state = {
    activeTab: "home", // "home" | "bag" | "wishlist"
    homeSubTab: "swipe", // "swipe" | "overview"
    items: [],
    swipeQueue: [],
    swipeHistory: [],
    swipeStats: { kept: 0, dropped: 0 },
    budget: DEFAULT_BUDGET,
    checklist: {},
    filters: {
      search: "",
      platform: "all",
      necessity: "all",
      status: "all",
      quickRadar: null,
    },
    sortBy: "default",
    editingId: null,
  };

  let lastDeletedSnapshot = null;
  let toastTimerId = null;
  let isSwipingAnimating = false;

  const el = {
    appMain: document.getElementById("main-content"),
    viewHome: document.getElementById("view-home"),
    viewBag: document.getElementById("view-bag"),
    viewWishlist: document.getElementById("view-wishlist"),

    tabHome: document.getElementById("tab-home"),
    tabBag: document.getElementById("tab-bag"),
    tabWishlist: document.getElementById("tab-wishlist"),
    navBagCount: document.getElementById("nav-bag-count"),
    navWishlistCount: document.getElementById("nav-wishlist-count"),

    subtabHomeSwipe: document.getElementById("subtab-home-swipe"),
    subtabHomeOverview: document.getElementById("subtab-home-overview"),
    homeSwipePanel: document.getElementById("home-swipe-panel"),
    homeOverviewPanel: document.getElementById("home-overview-panel"),
    homeSwipePill: document.getElementById("home-swipe-pill"),

    swipeRemainingText: document.getElementById("swipe-remaining-text"),
    swipeSessionStats: document.getElementById("swipe-session-stats"),
    swipeDeck: document.getElementById("swipe-deck"),
    swipeDoneState: document.getElementById("swipe-done-state"),
    swipeDoneSummary: document.getElementById("swipe-done-summary"),
    swipeControls: document.getElementById("swipe-controls"),
    btnSwipeDrop: document.getElementById("btn-swipe-drop"),
    btnSwipeWish: document.getElementById("btn-swipe-wish"),
    btnSwipeUndo: document.getElementById("btn-swipe-undo"),
    btnGotoWishlist: document.getElementById("btn-goto-wishlist"),
    btnRefillSwipe: document.getElementById("btn-refill-swipe"),
    btnSwipeOpenShopee: document.getElementById("btn-swipe-open-shopee"),

    budgetInput: document.getElementById("budget-input"),
    budgetPresets: document.getElementById("budget-presets"),
    statCartCount: document.getElementById("stat-cart-count"),
    statCartBreakdown: document.getElementById("stat-cart-breakdown"),
    statTotalPrice: document.getElementById("stat-total-price"),
    budgetMeterFill: document.getElementById("budget-meter-fill"),
    budgetStatusText: document.getElementById("budget-status-text"),
    statTotalSavings: document.getElementById("stat-total-savings"),
    statDiscountRate: document.getElementById("stat-discount-rate"),
    statRationalRate: document.getElementById("stat-rational-rate"),
    statRiskSummary: document.getElementById("stat-risk-summary"),

    btnExportJson: document.getElementById("btn-export-json"),
    importJsonInput: document.getElementById("import-json-input"),

    bagHeroCount: document.getElementById("bag-hero-count"),
    bagTotalDisplay: document.getElementById("bag-total-display"),
    bagSavedDisplay: document.getElementById("bag-saved-display"),
    bagBudgetInput: document.getElementById("bag-budget-input"),
    bagBudgetPresets: document.getElementById("bag-budget-presets"),
    bagBudgetMeterFill: document.getElementById("bag-budget-meter-fill"),
    bagBudgetStatusText: document.getElementById("bag-budget-status-text"),
    bagAuditStrip: document.getElementById("bag-audit-strip"),
    bagListContainer: document.getElementById("bag-list-container"),
    btnCopyCart: document.getElementById("btn-copy-cart"),
    btnBagGotoWishlist: document.getElementById("btn-bag-goto-wishlist"),

    countUnchecked: document.getElementById("count-unchecked"),
    countAlternative: document.getElementById("count-alternative"),
    countWantCart: document.getElementById("count-want-cart"),
    decisionAlerts: document.getElementById("decision-alerts"),
    decisionQuickActions: document.getElementById("decision-quick-actions"),
    prebuyChecklist: document.getElementById("prebuy-checklist"),
    checklistProgress: document.getElementById("checklist-progress"),

    btnWishlistGotoSwipe: document.getElementById("btn-wishlist-goto-swipe"),
    searchInput: document.getElementById("search-input"),
    sortSelect: document.getElementById("sort-select"),
    platformFilters: document.getElementById("platform-filters"),
    necessityFilters: document.getElementById("necessity-filters"),
    statusFilters: document.getElementById("status-filters"),
    resultsSummary: document.getElementById("results-summary"),
    btnClearFilters: document.getElementById("btn-clear-filters"),

    wishlistGrid: document.getElementById("wishlist-grid"),
    emptyState: document.getElementById("empty-state"),
    emptyStateTitle: document.getElementById("empty-state-title"),
    emptyStateDesc: document.getElementById("empty-state-desc"),
    btnEmptyClear: document.getElementById("btn-empty-clear"),
    btnEmptyAdd: document.getElementById("btn-empty-add"),

    btnOpenAdd: document.getElementById("btn-open-add"),
    btnReset: document.getElementById("btn-reset"),

    itemDialog: document.getElementById("item-dialog"),
    itemForm: document.getElementById("item-form"),
    itemDialogEyebrow: document.getElementById("item-dialog-eyebrow"),
    itemDialogTitle: document.getElementById("item-dialog-title"),
    btnCloseItemDialog: document.getElementById("btn-close-item-dialog"),
    btnCancelItemDialog: document.getElementById("btn-cancel-item-dialog"),

    fieldId: document.getElementById("field-id"),
    fieldTargetWrap: document.getElementById("field-target-wrap"),
    fieldTargetMode: document.getElementById("field-target-mode"),
    fieldIncartWrap: document.getElementById("field-incart-wrap"),
    fieldName: document.getElementById("field-name"),
    fieldPlatform: document.getElementById("field-platform"),
    fieldCategory: document.getElementById("field-category"),
    fieldOriginalPrice: document.getElementById("field-original-price"),
    fieldBfPrice: document.getElementById("field-bf-price"),
    fieldNecessity: document.getElementById("field-necessity"),
    fieldPriority: document.getElementById("field-priority"),
    fieldPriceCheck: document.getElementById("field-price-check"),
    fieldEmoji: document.getElementById("field-emoji"),
    fieldUrl: document.getElementById("field-url"),
    fieldImage: document.getElementById("field-image"),
    fieldImageFile: document.getElementById("field-image-file"),
    fieldNote: document.getElementById("field-note"),
    fieldInCart: document.getElementById("field-in-cart"),
    fieldHasAlternative: document.getElementById("field-has-alternative"),

    errName: document.getElementById("err-name"),
    errPlatform: document.getElementById("err-platform"),
    errOriginalPrice: document.getElementById("err-original-price"),
    errBfPrice: document.getElementById("err-bf-price"),
    errUrl: document.getElementById("err-url"),
    errImage: document.getElementById("err-image"),
    urlDetectHint: document.getElementById("url-detect-hint"),

    btnOpenShopeeImport: document.getElementById("btn-open-shopee-import"),
    btnBannerShopeeImport: document.getElementById("btn-banner-shopee-import"),
    shopeeImportDialog: document.getElementById("shopee-import-dialog"),
    shopeeImportForm: document.getElementById("shopee-import-form"),
    btnCloseShopeeDialog: document.getElementById("btn-close-shopee-dialog"),
    btnCancelShopeeDialog: document.getElementById("btn-cancel-shopee-dialog"),
    btnFillShopeeDemo: document.getElementById("btn-fill-shopee-demo"),
    shopeeDropzone: document.getElementById("shopee-dropzone"),
    shopeeScreenshotInput: document.getElementById("shopee-screenshot-input"),
    shopeeShotPreviewWrap: document.getElementById("shopee-shot-preview-wrap"),
    shopeeShotPreview: document.getElementById("shopee-shot-preview"),
    btnClearShot: document.getElementById("btn-clear-shot"),
    shopeeOcrProgressWrap: document.getElementById("shopee-ocr-progress-wrap"),
    shopeeOcrStatus: document.getElementById("shopee-ocr-status"),
    shopeeOcrPercent: document.getElementById("shopee-ocr-percent"),
    shopeeOcrProgressFill: document.getElementById("shopee-ocr-progress-fill"),
    errShopeeOcr: document.getElementById("err-shopee-ocr"),
    shopeeTargetMode: document.getElementById("shopee-target-mode"),
    shopeeDefaultNecessity: document.getElementById("shopee-default-necessity"),
    shopeeIncartWrap: document.getElementById("shopee-incart-wrap"),
    shopeeDefaultIncart: document.getElementById("shopee-default-incart"),
    shopeePreviewCount: document.getElementById("shopee-preview-count"),
    btnAddOcrRow: document.getElementById("btn-add-ocr-row"),
    shopeePreviewList: document.getElementById("shopee-preview-list"),
    shopeeOcrRawDetails: document.getElementById("shopee-ocr-raw-details"),
    shopeeOcrRawText: document.getElementById("shopee-ocr-raw-text"),
    btnConfirmShopeeImport: document.getElementById("btn-confirm-shopee-import"),

    resetDialog: document.getElementById("reset-dialog"),
    btnCloseResetDialog: document.getElementById("btn-close-reset-dialog"),
    btnCancelReset: document.getElementById("btn-cancel-reset"),
    btnConfirmReset: document.getElementById("btn-confirm-reset"),

    toastRegion: document.getElementById("toast-region"),
  };

  /* --------------------------------------------------------------------------
     工具函式
     -------------------------------------------------------------------------- */
  function cloneData(value) {
    if (typeof structuredClone === "function") {
      return structuredClone(value);
    }
    return JSON.parse(JSON.stringify(value));
  }

  function formatTWD(amount) {
    return currencyFormatter.format(Math.round(Number(amount) || 0));
  }

  function sanitizeHttpUrl(raw) {
    const trimmed = String(raw || "").trim();
    if (!trimmed) return "";
    try {
      const parsed = new URL(trimmed);
      return parsed.protocol === "http:" || parsed.protocol === "https:"
        ? parsed.href
        : "";
    } catch {
      return "";
    }
  }

  function sanitizeImageSrc(raw) {
    const trimmed = String(raw || "").trim();
    if (!trimmed) return "";
    if (/^data:image\/(?:jpeg|png|webp);base64,[a-zA-Z0-9+/=]+$/.test(trimmed)) {
      return trimmed;
    }
    return sanitizeHttpUrl(trimmed);
  }

  function normalizeItem(raw, index = 0) {
    const originalPrice = Math.max(0, Number(raw?.originalPrice) || 0);
    const bfPrice = Math.max(0, Number(raw?.bfPrice) || 0);
    return {
      id: String(raw?.id || `item-${Date.now()}-${index}`),
      name: String(raw?.name || "未命名商品").trim(),
      platform: String(raw?.platform || "其他平台").trim(),
      category: String(raw?.category || "未分類").trim(),
      originalPrice,
      bfPrice,
      necessity: raw?.necessity === "want" ? "want" : "need",
      inCart: Boolean(raw?.inCart),
      priceCheckStatus: PRICE_CHECK_ORDER.includes(raw?.priceCheckStatus)
        ? raw.priceCheckStatus
        : "unchecked",
      hasAlternative: Boolean(raw?.hasAlternative),
      priority: PRIORITY_WEIGHT[raw?.priority] ? raw.priority : "medium",
      url: sanitizeHttpUrl(raw?.url),
      image: sanitizeImageSrc(raw?.image),
      emoji: String(raw?.emoji || "🛍️").trim() || "🛍️",
      note: String(raw?.note || "").trim(),
    };
  }

  function getDiscountInfo(item) {
    if (item.originalPrice <= 0 || item.bfPrice >= item.originalPrice) {
      return { savings: 0, percentOff: 0 };
    }
    const savings = item.originalPrice - item.bfPrice;
    const percentOff = Math.round((savings / item.originalPrice) * 100);
    return { savings, percentOff };
  }

  function needsDecisionReview(item) {
    return (
      item.priceCheckStatus !== "checked" ||
      item.hasAlternative ||
      (item.inCart && item.necessity === "want")
    );
  }

  /* --------------------------------------------------------------------------
     localStorage 存取
     -------------------------------------------------------------------------- */
  function loadState() {
    let hasSavedItems = false;
    try {
      const savedItems = localStorage.getItem(STORAGE_KEYS.items);
      if (savedItems !== null) {
        const parsed = JSON.parse(savedItems);
        if (Array.isArray(parsed)) {
          hasSavedItems = true;
          state.items = parsed.map((item, idx) => normalizeItem(item, idx));
        }
      }
    } catch {
      // 忽略錯誤
    }

    if (!hasSavedItems) {
      state.items = cloneData(DEFAULT_ITEMS).map((item, idx) =>
        normalizeItem(item, idx)
      );
    }

    let hasSavedQueue = false;
    try {
      const savedQueue = localStorage.getItem(STORAGE_KEYS.swipeQueue);
      if (savedQueue !== null) {
        const parsed = JSON.parse(savedQueue);
        if (Array.isArray(parsed)) {
          hasSavedQueue = true;
          state.swipeQueue = parsed.map((item, idx) => normalizeItem(item, idx));
        }
      }
    } catch {
      // 忽略錯誤
    }

    if (!hasSavedQueue) {
      state.swipeQueue = cloneData(DEFAULT_SWIPE_QUEUE).map((item, idx) =>
        normalizeItem(item, idx)
      );
    }

    try {
      const savedStats = localStorage.getItem(STORAGE_KEYS.swipeStats);
      if (savedStats) {
        const parsed = JSON.parse(savedStats);
        if (parsed && typeof parsed === "object") {
          state.swipeStats = {
            kept: Math.max(0, Number(parsed.kept) || 0),
            dropped: Math.max(0, Number(parsed.dropped) || 0),
          };
        }
      }
    } catch {
      state.swipeStats = { kept: 0, dropped: 0 };
    }

    try {
      const savedBudget = localStorage.getItem(STORAGE_KEYS.budget);
      if (savedBudget !== null && !Number.isNaN(Number(savedBudget))) {
        state.budget = Math.max(0, Number(savedBudget));
      }
    } catch {
      state.budget = DEFAULT_BUDGET;
    }

    try {
      const savedChecklist = localStorage.getItem(STORAGE_KEYS.checklist);
      if (savedChecklist) {
        const parsed = JSON.parse(savedChecklist);
        if (parsed && typeof parsed === "object") {
          state.checklist = parsed;
        }
      }
    } catch {
      state.checklist = {};
    }

    try {
      const savedTab = localStorage.getItem(STORAGE_KEYS.activeTab);
      if (TAB_ORDER.includes(savedTab)) {
        state.activeTab = savedTab;
      }
      const savedSub = localStorage.getItem(STORAGE_KEYS.homeSubTab);
      if (savedSub === "swipe" || savedSub === "overview") {
        state.homeSubTab = savedSub;
      }
    } catch {
      state.activeTab = "home";
      state.homeSubTab = "swipe";
    }
  }

  function saveItems() {
    try {
      localStorage.setItem(STORAGE_KEYS.items, JSON.stringify(state.items));
    } catch {
      showToast("儲存空間不足，建議刪除部分圖片或匯出備份");
    }
  }

  function saveSwipeState() {
    try {
      localStorage.setItem(
        STORAGE_KEYS.swipeQueue,
        JSON.stringify(state.swipeQueue)
      );
      localStorage.setItem(
        STORAGE_KEYS.swipeStats,
        JSON.stringify(state.swipeStats)
      );
    } catch {
      showToast("儲存空間不足，建議匯出備份後清理部分項目");
    }
  }

  function saveBudget() {
    try {
      localStorage.setItem(STORAGE_KEYS.budget, String(state.budget));
    } catch {
      // 忽略
    }
  }

  function saveChecklist() {
    try {
      localStorage.setItem(
        STORAGE_KEYS.checklist,
        JSON.stringify(state.checklist)
      );
    } catch {
      // 忽略
    }
  }

  function saveNavState() {
    try {
      localStorage.setItem(STORAGE_KEYS.activeTab, state.activeTab);
      localStorage.setItem(STORAGE_KEYS.homeSubTab, state.homeSubTab);
    } catch {
      // 忽略
    }
  }

  /* --------------------------------------------------------------------------
     Gymshark 3 格底部導覽列切換、圖示彈性縮放 & 橫向滑動轉場
     -------------------------------------------------------------------------- */
  function triggerTabBounce(btn) {
    if (!btn) return;
    btn.classList.remove("is-bouncing");
    void btn.offsetWidth;
    btn.classList.add("is-bouncing");
  }

  function getViewEl(tab) {
    if (tab === "home") return el.viewHome;
    if (tab === "bag") return el.viewBag;
    return el.viewWishlist;
  }

  function getTabButtonEl(tab) {
    if (tab === "home") return el.tabHome;
    if (tab === "bag") return el.tabBag;
    return el.tabWishlist;
  }

  function switchTab(tab, options = {}) {
    if (!TAB_ORDER.includes(tab)) return;
    const prevTab = state.activeTab;
    const oldIdx = TAB_ORDER.indexOf(prevTab);
    const newIdx = TAB_ORDER.indexOf(tab);

    triggerTabBounce(getTabButtonEl(tab));

    if (prevTab === tab) return;

    state.activeTab = tab;
    saveNavState();
    renderTabVisibility();

    const targetView = getViewEl(tab);
    targetView.classList.remove("is-entering-left", "is-entering-right");
    void targetView.offsetWidth;
    targetView.classList.add(
      newIdx > oldIdx ? "is-entering-right" : "is-entering-left"
    );

    if (!options.preserveScroll) {
      window.scrollTo({ top: 0, behavior: "auto" });
    }
  }

  function switchHomeSubTab(subtab) {
    if (subtab !== "swipe" && subtab !== "overview") return;
    state.homeSubTab = subtab;
    saveNavState();
    renderHomeSubTabVisibility();
  }

  function renderHomeSubTabVisibility() {
    const isSwipe = state.homeSubTab === "swipe";
    el.homeSwipePanel.hidden = !isSwipe;
    el.homeOverviewPanel.hidden = isSwipe;

    el.subtabHomeSwipe.classList.toggle("is-active", isSwipe);
    el.subtabHomeSwipe.setAttribute("aria-selected", String(isSwipe));

    el.subtabHomeOverview.classList.toggle("is-active", !isSwipe);
    el.subtabHomeOverview.setAttribute("aria-selected", String(!isSwipe));
  }

  function renderTabVisibility() {
    const tab = state.activeTab;
    el.viewHome.hidden = tab !== "home";
    el.viewBag.hidden = tab !== "bag";
    el.viewWishlist.hidden = tab !== "wishlist";

    [
      ["home", el.tabHome],
      ["bag", el.tabBag],
      ["wishlist", el.tabWishlist],
    ].forEach(([key, btn]) => {
      const active = key === tab;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", String(active));
    });

    const bagCount = state.items.filter((i) => i.inCart).length;
    el.navBagCount.textContent = String(bagCount);
    el.navWishlistCount.textContent = String(state.items.length);
    el.homeSwipePill.textContent = String(state.swipeQueue.length);

    renderHomeSubTabVisibility();
  }

  /* --------------------------------------------------------------------------
     左右滑動切換分頁（Swipeable Tabs，避開 Tinder 卡片堆手勢衝突）
     -------------------------------------------------------------------------- */
  function initSwipeableTabs() {
    let tracking = false;
    let startX = 0;
    let startY = 0;

    el.appMain.addEventListener("pointerdown", (e) => {
      if (e.button > 0) return;
      if (document.querySelector("dialog[open]")) return;
      // 若在 Tinder 快篩卡片區內，手勢優先保留給卡片左滑刪除／右滑保留
      if (e.target.closest("#swipe-deck, .swipe-stage, .swipe-controls")) return;
      // 避開互動表單元件與可橫向捲動的平台 Tabs
      if (
        e.target.closest(
          "input, textarea, select, button, a, label, .pill-row, summary"
        )
      ) {
        return;
      }

      tracking = true;
      startX = e.clientX;
      startY = e.clientY;
    });

    const handlePointerEnd = (e) => {
      if (!tracking) return;
      tracking = false;

      const dx = e.clientX - startX;
      const dy = e.clientY - startY;

      if (Math.abs(dx) >= 65 && Math.abs(dx) > Math.abs(dy) * 1.35) {
        const idx = TAB_ORDER.indexOf(state.activeTab);
        if (dx < 0 && idx < TAB_ORDER.length - 1) {
          switchTab(TAB_ORDER[idx + 1]);
        } else if (dx > 0 && idx > 0) {
          switchTab(TAB_ORDER[idx - 1]);
        }
      }
    };

    el.appMain.addEventListener("pointerup", handlePointerEnd);
    el.appMain.addEventListener("pointercancel", () => {
      tracking = false;
    });
  }

  /* --------------------------------------------------------------------------
     Tinder 滑卡快篩渲染與拖曳邏輯
     -------------------------------------------------------------------------- */
  function createSwipeCardElement(item, stackPos) {
    const card = document.createElement("article");
    card.className = "swipe-card";
    card.dataset.stackPos = String(stackPos);
    card.dataset.itemId = item.id;

    const media = document.createElement("div");
    media.className = "swipe-card-media";

    if (item.image) {
      const img = document.createElement("img");
      img.className = "swipe-card-img";
      img.src = item.image;
      img.alt = item.name;
      img.addEventListener("error", () => {
        img.remove();
        const fallback = document.createElement("span");
        fallback.className = "swipe-card-emoji";
        fallback.setAttribute("aria-hidden", "true");
        fallback.textContent = item.emoji;
        media.prepend(fallback);
      });
      media.append(img);
    } else {
      const emoji = document.createElement("span");
      emoji.className = "swipe-card-emoji";
      emoji.setAttribute("aria-hidden", "true");
      emoji.textContent = item.emoji;
      media.append(emoji);
    }

    const badges = document.createElement("div");
    badges.className = "card-badges-top";

    const { savings, percentOff } = getDiscountInfo(item);
    const discountTag = document.createElement("span");
    discountTag.className = `discount-tag${percentOff > 0 ? "" : " is-none"}`;
    discountTag.textContent = percentOff > 0 ? `-${percentOff}%` : "BLACKOUT";

    const platformTag = document.createElement("span");
    platformTag.className = "platform-tag";
    platformTag.textContent = item.platform;

    badges.append(platformTag, discountTag);
    media.append(badges);

    const dropStamp = document.createElement("span");
    dropStamp.className = "swipe-stamp swipe-stamp--drop";
    dropStamp.textContent = "DROP / 淘汰";

    const wishStamp = document.createElement("span");
    wishStamp.className = "swipe-stamp swipe-stamp--wish";
    wishStamp.textContent = "WISH / 保留";

    media.append(dropStamp, wishStamp);

    if (item.url) {
      const link = document.createElement("a");
      link.className = "swipe-card-link";
      link.href = item.url;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.textContent = "查看原品 ↗";
      link.addEventListener("pointerdown", (e) => e.stopPropagation());
      media.append(link);
    }

    const body = document.createElement("div");
    body.className = "swipe-card-body";

    const meta = document.createElement("div");
    meta.className = "swipe-card-meta";

    const necBadge = document.createElement("span");
    necBadge.className = `badge ${
      item.necessity === "need" ? "badge-need" : "badge-want"
    }`;
    necBadge.textContent = item.necessity === "need" ? "真的需要" : "只是想買";

    const catBadge = document.createElement("span");
    catBadge.className = "badge";
    catBadge.textContent = item.category;

    meta.append(necBadge, catBadge);
    if (item.hasAlternative) {
      const altBadge = document.createElement("span");
      altBadge.className = "badge badge-priority-high";
      altBadge.textContent = "已有替代品";
      meta.append(altBadge);
    }

    const title = document.createElement("h2");
    title.className = "swipe-card-title";
    title.textContent = item.name;

    const prices = document.createElement("div");
    prices.className = "swipe-card-prices";

    const bfPriceEl = document.createElement("strong");
    bfPriceEl.className = "price-bf";
    bfPriceEl.textContent = formatTWD(item.bfPrice);
    prices.append(bfPriceEl);

    if (item.originalPrice > item.bfPrice) {
      const origEl = document.createElement("span");
      origEl.className = "price-orig";
      origEl.textContent = formatTWD(item.originalPrice);

      const savedEl = document.createElement("span");
      savedEl.className = "price-saved";
      savedEl.textContent = `省 ${formatTWD(savings)}`;
      prices.append(origEl, savedEl);
    }

    body.append(meta, title, prices);

    if (item.note) {
      const note = document.createElement("p");
      note.className = "swipe-card-note";
      note.textContent = item.note;
      body.append(note);
    }

    card.append(media, body);

    if (stackPos === 0) {
      attachCardDragHandlers(card);
    }

    return card;
  }

  function attachCardDragHandlers(card) {
    let isDragging = false;
    let startX = 0;
    let startY = 0;
    let currentDx = 0;

    card.addEventListener("pointerdown", (e) => {
      if (isSwipingAnimating || e.button > 0) return;
      isDragging = true;
      startX = e.clientX;
      startY = e.clientY;
      currentDx = 0;
      card.classList.add("is-dragging");
      try {
        card.setPointerCapture(e.pointerId);
      } catch {
        // 忽略
      }
    });

    card.addEventListener("pointermove", (e) => {
      if (!isDragging) return;
      currentDx = e.clientX - startX;
      const dy = (e.clientY - startY) * 0.25;
      const rotateDeg = currentDx * 0.055;

      card.style.transform = `translate(${currentDx}px, ${dy}px) rotate(${rotateDeg}deg)`;
      const dropAlpha = currentDx < 0 ? Math.min(1, Math.abs(currentDx) / 80) : 0;
      const wishAlpha = currentDx > 0 ? Math.min(1, currentDx / 80) : 0;
      card.style.setProperty("--drop-opacity", dropAlpha.toFixed(2));
      card.style.setProperty("--wish-opacity", wishAlpha.toFixed(2));
    });

    const endDrag = () => {
      if (!isDragging) return;
      isDragging = false;
      card.classList.remove("is-dragging");

      if (Math.abs(currentDx) >= 85) {
        commitSwipe(currentDx > 0 ? "wish" : "drop", card);
      } else {
        card.style.transform = "";
        card.style.setProperty("--drop-opacity", "0");
        card.style.setProperty("--wish-opacity", "0");
      }
    };

    card.addEventListener("pointerup", endDrag);
    card.addEventListener("pointercancel", endDrag);
  }

  function renderSwipeView() {
    const remaining = state.swipeQueue.length;
    el.swipeRemainingText.textContent = `剩餘 ${remaining} 張`;
    el.swipeSessionStats.textContent = `保留 ${state.swipeStats.kept} · 淘汰 ${state.swipeStats.dropped}`;

    el.btnSwipeDrop.disabled = remaining === 0;
    el.btnSwipeWish.disabled = remaining === 0;
    el.btnSwipeUndo.disabled = state.swipeHistory.length === 0;

    if (remaining === 0) {
      el.swipeDeck.hidden = true;
      el.swipeDeck.replaceChildren();
      el.swipeDoneState.hidden = false;
      el.swipeDoneSummary.textContent = `本輪共保留 ${state.swipeStats.kept} 件商品進入願望清單、淘汰 ${state.swipeStats.dropped} 件品項。現在前往 Wishlist 挑選要結帳的黑五購物袋！`;
      return;
    }

    el.swipeDoneState.hidden = true;
    el.swipeDeck.hidden = false;

    const visibleSlice = state.swipeQueue.slice(0, 3);
    const nodes = [];
    for (let i = visibleSlice.length - 1; i >= 0; i--) {
      nodes.push(createSwipeCardElement(visibleSlice[i], i));
    }
    el.swipeDeck.replaceChildren(...nodes);
  }

  function commitSwipe(direction, targetCardEl = null) {
    if (isSwipingAnimating || state.swipeQueue.length === 0) return;

    const topCard =
      targetCardEl || el.swipeDeck.querySelector('.swipe-card[data-stack-pos="0"]');
    isSwipingAnimating = true;

    if (topCard) {
      topCard.classList.add(
        direction === "wish" ? "is-flying-right" : "is-flying-left"
      );
    }

    const prefersReducedMotion =
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    setTimeout(() => {
      const swipedItem = state.swipeQueue.shift();
      if (!swipedItem) {
        isSwipingAnimating = false;
        return;
      }

      if (direction === "wish") {
        const wishlistEntry = normalizeItem({
          ...swipedItem,
          id: `wish-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
          inCart: false,
        });
        state.items.unshift(wishlistEntry);
        state.swipeStats.kept += 1;
        state.swipeHistory.push({
          item: swipedItem,
          action: "wish",
          wishlistItemId: wishlistEntry.id,
        });
        saveItems();
        showToast(`WISH｜已保留「${swipedItem.name}」至 Wishlist`);
      } else {
        state.swipeStats.dropped += 1;
        state.swipeHistory.push({
          item: swipedItem,
          action: "drop",
        });
        showToast(`DROP｜已淘汰「${swipedItem.name}」`);
      }

      saveSwipeState();
      isSwipingAnimating = false;
      renderAll();
    }, prefersReducedMotion ? 20 : 230);
  }

  function undoLastSwipe() {
    if (isSwipingAnimating || state.swipeHistory.length === 0) return;
    const last = state.swipeHistory.pop();
    state.swipeQueue.unshift(last.item);

    if (last.action === "wish") {
      if (last.wishlistItemId) {
        const idx = state.items.findIndex((i) => i.id === last.wishlistItemId);
        if (idx !== -1) state.items.splice(idx, 1);
        saveItems();
      }
      state.swipeStats.kept = Math.max(0, state.swipeStats.kept - 1);
    } else {
      state.swipeStats.dropped = Math.max(0, state.swipeStats.dropped - 1);
    }

    saveSwipeState();
    renderAll();
    showToast(`已復原「${last.item.name}」到快篩卡片堆`);
  }

  function refillDefaultSwipeQueue() {
    state.swipeQueue = cloneData(DEFAULT_SWIPE_QUEUE).map((item, idx) =>
      normalizeItem(item, idx)
    );
    state.swipeHistory = [];
    state.swipeStats = { kept: 0, dropped: 0 };
    saveSwipeState();
    renderAll();
    showToast(`已重新載入 ${state.swipeQueue.length} 張待快篩卡片`);
  }

  /* --------------------------------------------------------------------------
     篩選與排序
     -------------------------------------------------------------------------- */
  function getFilteredItems() {
    const query = state.filters.search.trim().toLowerCase();

    const filtered = state.items.filter((item) => {
      if (
        state.filters.platform !== "all" &&
        item.platform !== state.filters.platform
      ) {
        return false;
      }

      if (
        state.filters.necessity !== "all" &&
        item.necessity !== state.filters.necessity
      ) {
        return false;
      }

      if (state.filters.status === "in-cart" && !item.inCart) return false;
      if (state.filters.status === "not-in-cart" && item.inCart) return false;
      if (
        state.filters.status === "needs-review" &&
        !needsDecisionReview(item)
      ) {
        return false;
      }

      if (
        state.filters.quickRadar === "unchecked" &&
        item.priceCheckStatus !== "unchecked"
      ) {
        return false;
      }
      if (
        state.filters.quickRadar === "hasAlternative" &&
        !item.hasAlternative
      ) {
        return false;
      }
      if (
        state.filters.quickRadar === "wantInCart" &&
        !(item.inCart && item.necessity === "want")
      ) {
        return false;
      }

      if (query) {
        const haystack = `${item.name} ${item.platform} ${item.category} ${item.note}`.toLowerCase();
        if (!haystack.includes(query)) return false;
      }

      return true;
    });

    if (state.sortBy === "default") return filtered;

    return [...filtered].sort((a, b) => {
      const discA = getDiscountInfo(a);
      const discB = getDiscountInfo(b);
      switch (state.sortBy) {
        case "discount-desc":
          return discB.percentOff - discA.percentOff;
        case "savings-desc":
          return discB.savings - discA.savings;
        case "price-asc":
          return a.bfPrice - b.bfPrice;
        case "price-desc":
          return b.bfPrice - a.bfPrice;
        case "priority-desc":
          return PRIORITY_WEIGHT[b.priority] - PRIORITY_WEIGHT[a.priority];
        default:
          return 0;
      }
    });
  }

  /* --------------------------------------------------------------------------
     渲染：Home 預算儀表板、決策總覽 & Bag 頁面
     -------------------------------------------------------------------------- */
  function updateBudgetMeterUI(meterEl, textEl, cartTotal) {
    meterEl.classList.remove("is-warn", "is-over");
    if (state.budget <= 0) {
      meterEl.style.width = "0%";
      textEl.textContent = "設定預算上限即可追蹤花費比例";
      return;
    }

    const ratio = (cartTotal / state.budget) * 100;
    meterEl.style.width = `${Math.min(100, ratio)}%`;
    if (cartTotal > state.budget) {
      meterEl.classList.add("is-over");
      textEl.textContent = `超出預算 ${formatTWD(cartTotal - state.budget)}（${Math.round(ratio)}%）`;
    } else {
      if (ratio >= 85) meterEl.classList.add("is-warn");
      textEl.textContent = `尚餘 ${formatTWD(state.budget - cartTotal)}（已用 ${Math.round(ratio)}%）`;
    }
  }

  function renderDashboardAndDecision() {
    const cartItems = state.items.filter((i) => i.inCart);
    const needInCart = cartItems.filter((i) => i.necessity === "need");
    const wantInCart = cartItems.filter((i) => i.necessity === "want");

    const cartTotal = cartItems.reduce((sum, i) => sum + i.bfPrice, 0);
    const origTotal = cartItems.reduce((sum, i) => sum + i.originalPrice, 0);
    const totalSavings = cartItems.reduce(
      (sum, i) => sum + getDiscountInfo(i).savings,
      0
    );
    const avgDiscount =
      origTotal > 0 ? Math.round((totalSavings / origTotal) * 100) : 0;

    el.statCartCount.textContent = `${cartItems.length} 件`;
    el.statCartBreakdown.textContent = `共 ${state.items.length} 件｜需要 ${needInCart.length} · 想買 ${wantInCart.length}`;

    el.statTotalPrice.textContent = formatTWD(cartTotal);
    el.budgetInput.value = String(state.budget);
    updateBudgetMeterUI(el.budgetMeterFill, el.budgetStatusText, cartTotal);
    syncBudgetPresetsUI();

    el.statTotalSavings.textContent = formatTWD(totalSavings);
    el.statDiscountRate.textContent = `平均折扣 ${avgDiscount}%`;

    const uncheckedInCart = cartItems.filter(
      (i) => i.priceCheckStatus === "unchecked"
    );
    const altInCart = cartItems.filter((i) => i.hasAlternative);
    const rationalRate =
      cartItems.length > 0
        ? Math.round((needInCart.length / cartItems.length) * 100)
        : 100;
    el.statRationalRate.textContent = `${rationalRate}%`;

    const riskCount =
      wantInCart.length + uncheckedInCart.length + altInCart.length;
    el.statRiskSummary.textContent =
      cartItems.length === 0
        ? "尚未挑選結帳品項"
        : riskCount === 0
        ? "皆為剛需且已比價"
        : `${riskCount} 項待確認提醒`;

    el.countUnchecked.textContent = String(
      state.items.filter((i) => i.priceCheckStatus === "unchecked").length
    );
    el.countAlternative.textContent = String(
      state.items.filter((i) => i.hasAlternative).length
    );
    el.countWantCart.textContent = String(wantInCart.length);

    renderDecisionAlerts({
      cartItems,
      cartTotal,
      wantInCart,
      uncheckedInCart,
      altInCart,
    });
    renderChecklist();
  }

  function syncBudgetPresetsUI() {
    [el.budgetPresets, el.bagBudgetPresets].forEach((group) => {
      if (!group) return;
      group.querySelectorAll("[data-budget]").forEach((btn) => {
        const active = Number(btn.dataset.budget) === state.budget;
        btn.classList.toggle("is-active", active);
      });
    });
  }

  function renderBagAudit(cartItems) {
    const wantInBag = cartItems.filter((i) => i.necessity === "want");
    const uncheckedInBag = cartItems.filter(
      (i) => i.priceCheckStatus === "unchecked"
    );

    if (wantInBag.length > 0) {
      const wantSum = wantInBag.reduce((sum, i) => sum + i.bfPrice, 0);
      const msg = document.createElement("span");
      msg.textContent = `提醒：袋內有 ${wantInBag.length} 件「只是想買」（${formatTWD(wantSum)}）`;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "btn btn-outline btn-xs";
      btn.textContent = "一鍵移出想買";
      btn.addEventListener("click", removeWantItemsFromBag);
      el.bagAuditStrip.replaceChildren(msg, btn);
      el.bagAuditStrip.hidden = false;
      return;
    }

    if (uncheckedInBag.length > 0) {
      const msg = document.createElement("span");
      msg.textContent = `提醒：袋內仍有 ${uncheckedInBag.length} 件尚未比價，結帳前請先確認歷史價格。`;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "btn btn-outline btn-xs";
      btn.textContent = "查看待覆核";
      btn.addEventListener("click", () => applyQuickRadar("unchecked"));
      el.bagAuditStrip.replaceChildren(msg, btn);
      el.bagAuditStrip.hidden = false;
      return;
    }

    el.bagAuditStrip.hidden = true;
    el.bagAuditStrip.replaceChildren();
  }

  function renderBagView() {
    const cartItems = state.items.filter((i) => i.inCart);
    const cartTotal = cartItems.reduce((sum, i) => sum + i.bfPrice, 0);
    const totalSaved = cartItems.reduce(
      (sum, i) => sum + getDiscountInfo(i).savings,
      0
    );

    el.bagHeroCount.textContent = `${cartItems.length} ITEMS`;
    el.bagTotalDisplay.textContent = formatTWD(cartTotal);
    el.bagSavedDisplay.textContent = formatTWD(totalSaved);
    el.bagBudgetInput.value = String(state.budget);
    updateBudgetMeterUI(
      el.bagBudgetMeterFill,
      el.bagBudgetStatusText,
      cartTotal
    );
    syncBudgetPresetsUI();
    renderBagAudit(cartItems);

    if (cartItems.length === 0) {
      const empty = document.createElement("div");
      empty.className = "bag-empty-box";
      empty.textContent =
        "黑五購物袋目前是空的。請前往「Wishlist」點擊「＋ 加入購物袋」即可依平台彙整結算金額！";
      el.bagListContainer.replaceChildren(empty);
      el.btnCopyCart.disabled = true;
      return;
    }

    el.btnCopyCart.disabled = false;

    const grouped = new Map();
    cartItems.forEach((item) => {
      if (!grouped.has(item.platform)) grouped.set(item.platform, []);
      grouped.get(item.platform).push(item);
    });

    const groupsWrap = document.createElement("div");
    groupsWrap.className = "cart-groups";

    grouped.forEach((items, platform) => {
      const group = document.createElement("section");
      group.className = "cart-group";

      const subtotal = items.reduce((sum, i) => sum + i.bfPrice, 0);
      const head = document.createElement("div");
      head.className = "cart-group-head";

      const title = document.createElement("span");
      title.className = "cart-group-title";
      title.textContent = `${platform}（${items.length} 件）`;

      const sub = document.createElement("span");
      sub.className = "cart-group-sub";
      sub.textContent = `小計 ${formatTWD(subtotal)}`;

      head.append(title, sub);

      const list = document.createElement("ul");
      list.className = "cart-group-list";

      items.forEach((item) => {
        const li = document.createElement("li");
        li.className = "cart-item-row";

        const main = document.createElement("div");
        main.className = "cart-item-main";

        const emoji = document.createElement("span");
        emoji.className = "cart-item-emoji";
        emoji.setAttribute("aria-hidden", "true");
        emoji.textContent = item.emoji;

        const info = document.createElement("div");
        const name = document.createElement("p");
        name.className = "cart-item-name";
        name.textContent = item.name;
        if (item.url) {
          const link = document.createElement("a");
          link.className = "card-ext-link";
          link.href = item.url;
          link.target = "_blank";
          link.rel = "noopener noreferrer";
          link.textContent = " ↗";
          link.setAttribute("aria-label", `前往購買 ${item.name}`);
          name.append(link);
        }

        const flags = document.createElement("div");
        flags.className = "cart-item-flags";
        const flagParts = [
          item.necessity === "need" ? "需要" : "想買",
          PRICE_CHECK_META[item.priceCheckStatus].label,
        ];
        if (item.hasAlternative) flagParts.push("有替代品");
        flags.textContent = flagParts.join(" · ");

        info.append(name, flags);
        main.append(emoji, info);

        const right = document.createElement("div");
        right.className = "cart-item-right";

        const price = document.createElement("span");
        price.className = "cart-item-price";
        price.textContent = formatTWD(item.bfPrice);

        const removeBtn = document.createElement("button");
        removeBtn.type = "button";
        removeBtn.className = "btn btn-outline btn-xs";
        removeBtn.textContent = "移出";
        removeBtn.addEventListener("click", () => toggleInCart(item.id));

        right.append(price, removeBtn);
        li.append(main, right);
        list.append(li);
      });

      group.append(head, list);
      groupsWrap.append(group);
    });

    el.bagListContainer.replaceChildren(groupsWrap);
  }

  function renderDecisionAlerts({
    cartItems,
    cartTotal,
    wantInCart,
    uncheckedInCart,
    altInCart,
  }) {
    const alerts = [];

    if (state.budget > 0 && cartTotal > state.budget) {
      alerts.push({
        tone: "danger",
        emoji: "!",
        title: `購物袋已超支 ${formatTWD(cartTotal - state.budget)}`,
        desc: "建議先將「只是想買」商品移出黑五購物袋。",
        quickFilter: wantInCart.length > 0 ? "wantInCart" : null,
        actionLabel: "去 Wishlist 調整",
      });
    }

    if (uncheckedInCart.length > 0) {
      alerts.push({
        tone: "warn",
        emoji: "?",
        title: `購物袋內有 ${uncheckedInCart.length} 件「尚未比價」`,
        desc: "下單前建議先查歷史價格，避開先漲後降陷阱。",
        quickFilter: "unchecked",
        actionLabel: "查看",
      });
    }

    if (altInCart.length > 0) {
      alerts.push({
        tone: "warn",
        emoji: "!",
        title: `購物袋內有 ${altInCart.length} 件「已有替代品」`,
        desc: "確認是否會與手邊現有物品重複閒置。",
        quickFilter: "hasAlternative",
        actionLabel: "查看",
      });
    }

    if (wantInCart.length > 0) {
      const wantSum = wantInCart.reduce((sum, i) => sum + i.bfPrice, 0);
      alerts.push({
        tone: "neutral",
        emoji: "*",
        title: `有 ${wantInCart.length} 件「只是想買」（${formatTWD(wantSum)}）`,
        desc: "若非剛需，建議先取消入袋冷靜 24 小時。",
        quickFilter: "wantInCart",
        actionLabel: "檢視",
      });
    }

    if (alerts.length === 0) {
      alerts.push({
        tone: "ok",
        emoji: "✓",
        title:
          cartItems.length > 0
            ? "理性購物狀態極佳！購物袋品項皆通過檢查"
            : "尚未加入任何商品到黑五購物袋",
        desc:
          cartItems.length > 0
            ? "皆標記為真的需要、已比價、無替代品且在預算內。"
            : "前往 Wishlist 點擊「＋ 加入購物袋」即可試算。",
        quickFilter: null,
      });
    }

    el.decisionAlerts.replaceChildren(
      ...alerts.map((alert) => {
        const card = document.createElement("div");
        card.className = `alert-card alert-card--${alert.tone}`;

        const content = document.createElement("div");
        content.className = "alert-card-content";

        const emoji = document.createElement("span");
        emoji.className = "alert-emoji";
        emoji.setAttribute("aria-hidden", "true");
        emoji.textContent = alert.emoji;

        const textWrap = document.createElement("div");
        const title = document.createElement("p");
        title.className = "alert-title";
        title.textContent = alert.title;

        const desc = document.createElement("p");
        desc.className = "alert-desc";
        desc.textContent = alert.desc;

        textWrap.append(title, desc);
        content.append(emoji, textWrap);
        card.append(content);

        if (alert.quickFilter) {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "alert-action";
          btn.textContent = alert.actionLabel;
          btn.addEventListener("click", () => applyQuickRadar(alert.quickFilter));
          card.append(btn);
        }

        return card;
      })
    );
  }

  function renderChecklist() {
    const checkboxes = el.prebuyChecklist.querySelectorAll(
      'input[type="checkbox"][data-check-id]'
    );
    let checkedCount = 0;
    checkboxes.forEach((box) => {
      const id = box.dataset.checkId;
      const isChecked = Boolean(state.checklist[id]);
      box.checked = isChecked;
      if (isChecked) checkedCount += 1;
    });
    el.checklistProgress.textContent = `${checkedCount} / ${checkboxes.length}`;
  }

  /* --------------------------------------------------------------------------
     渲染：平台底線分頁與篩選狀態
     -------------------------------------------------------------------------- */
  function renderPlatformPills() {
    const counts = new Map();
    state.items.forEach((item) => {
      counts.set(item.platform, (counts.get(item.platform) || 0) + 1);
    });

    if (
      state.filters.platform !== "all" &&
      !counts.has(state.filters.platform)
    ) {
      state.filters.platform = "all";
    }

    const entries = [["all", state.items.length], ...counts.entries()];

    el.platformFilters.replaceChildren(
      ...entries.map(([platform, count]) => {
        const btn = document.createElement("button");
        btn.type = "button";
        const isActive = state.filters.platform === platform;
        btn.className = `filter-pill${isActive ? " is-active" : ""}`;
        btn.setAttribute("aria-pressed", String(isActive));

        const label = document.createElement("span");
        label.textContent = platform === "all" ? "全部平台" : platform;

        const countSpan = document.createElement("span");
        countSpan.className = "filter-pill-count";
        countSpan.textContent = `(${count})`;

        btn.append(label, countSpan);
        btn.addEventListener("click", () => {
          state.filters.platform = platform;
          renderAll();
        });
        return btn;
      })
    );
  }

  function syncSegmentedControls() {
    el.necessityFilters.querySelectorAll("[data-necessity]").forEach((btn) => {
      const active = btn.dataset.necessity === state.filters.necessity;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", String(active));
    });

    el.statusFilters.querySelectorAll("[data-status]").forEach((btn) => {
      const active = btn.dataset.status === state.filters.status;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", String(active));
    });

    el.decisionQuickActions
      .querySelectorAll("[data-quick-filter]")
      .forEach((chip) => {
        const active = chip.dataset.quickFilter === state.filters.quickRadar;
        chip.classList.toggle("is-active", active);
        chip.setAttribute("aria-pressed", String(active));
      });
  }

  function hasActiveFilters() {
    return (
      state.filters.search.trim() !== "" ||
      state.filters.platform !== "all" ||
      state.filters.necessity !== "all" ||
      state.filters.status !== "all" ||
      state.filters.quickRadar !== null ||
      state.sortBy !== "default"
    );
  }

  /* --------------------------------------------------------------------------
     渲染：Gymshark 兩欄式願望清單卡片
     -------------------------------------------------------------------------- */
  function createProductCard(item) {
    const slot = document.createElement("div");
    slot.className = "card-slot";

    const card = document.createElement("article");
    card.className = `product-card${item.inCart ? " is-in-cart" : ""}`;

    const media = document.createElement("div");
    media.className = "card-media";

    if (item.image) {
      const img = document.createElement("img");
      img.className = "card-media-img";
      img.src = item.image;
      img.alt = item.name;
      img.loading = "lazy";
      img.addEventListener("error", () => {
        img.remove();
        const fallbackEmoji = document.createElement("span");
        fallbackEmoji.className = "card-emoji";
        fallbackEmoji.setAttribute("aria-hidden", "true");
        fallbackEmoji.textContent = item.emoji;
        media.prepend(fallbackEmoji);
      });
      media.append(img);
    } else {
      const emoji = document.createElement("span");
      emoji.className = "card-emoji";
      emoji.setAttribute("aria-hidden", "true");
      emoji.textContent = item.emoji;
      media.append(emoji);
    }

    const topBadges = document.createElement("div");
    topBadges.className = "card-badges-top";

    const platformTag = document.createElement("span");
    platformTag.className = "platform-tag";
    platformTag.textContent = item.platform;

    const { savings, percentOff } = getDiscountInfo(item);
    const discountTag = document.createElement("span");
    discountTag.className = `discount-tag${percentOff > 0 ? "" : " is-none"}`;
    discountTag.textContent = percentOff > 0 ? `-${percentOff}%` : "原價";

    topBadges.append(platformTag, discountTag);
    media.append(topBadges);

    if (item.inCart) {
      const ribbon = document.createElement("span");
      ribbon.className = "card-cart-ribbon";
      ribbon.textContent = "IN BAG";
      media.append(ribbon);
    }

    const body = document.createElement("div");
    body.className = "card-body";

    const metaRow = document.createElement("div");
    metaRow.className = "card-meta-row";

    const necessityBadge = document.createElement("button");
    necessityBadge.type = "button";
    necessityBadge.className = `badge badge-toggle ${
      item.necessity === "need" ? "badge-need" : "badge-want"
    }`;
    necessityBadge.title = "點擊切換「需要／想買」";
    necessityBadge.textContent = item.necessity === "need" ? "需要" : "想買";
    necessityBadge.addEventListener("click", () => toggleNecessity(item.id));

    const priorityBadge = document.createElement("span");
    priorityBadge.className = `badge badge-priority-${item.priority}`;
    priorityBadge.textContent = PRIORITY_LABELS[item.priority];

    metaRow.append(necessityBadge, priorityBadge);

    const titleRow = document.createElement("div");
    titleRow.className = "card-title-row";

    const title = document.createElement("h3");
    title.className = "card-title";
    title.textContent = item.name;
    titleRow.append(title);

    if (item.url) {
      const extLink = document.createElement("a");
      extLink.className = "card-ext-link";
      extLink.href = item.url;
      extLink.target = "_blank";
      extLink.rel = "noopener noreferrer";
      extLink.title = `前往 ${item.platform} 查看商品`;
      extLink.setAttribute("aria-label", `開啟 ${item.name} 頁面`);
      extLink.textContent = "↗";
      titleRow.append(extLink);
    }

    const priceRow = document.createElement("div");
    priceRow.className = "card-price-row";

    const bfPriceEl = document.createElement("strong");
    bfPriceEl.className = "price-bf";
    bfPriceEl.textContent = formatTWD(item.bfPrice);
    priceRow.append(bfPriceEl);

    if (item.originalPrice > item.bfPrice) {
      const origEl = document.createElement("span");
      origEl.className = "price-orig";
      origEl.textContent = formatTWD(item.originalPrice);

      const savedEl = document.createElement("span");
      savedEl.className = "price-saved";
      savedEl.textContent = `省 ${formatTWD(savings)}`;
      priceRow.append(origEl, savedEl);
    }

    body.append(metaRow, titleRow, priceRow);

    if (item.note) {
      const note = document.createElement("p");
      note.className = "card-note";
      note.title = item.note;
      note.textContent = item.note;
      body.append(note);
    }

    const decisionStrip = document.createElement("div");
    decisionStrip.className = "card-decision-strip";

    const checkMeta = PRICE_CHECK_META[item.priceCheckStatus];
    const priceCheckBtn = document.createElement("button");
    priceCheckBtn.type = "button";
    priceCheckBtn.className = `mini-toggle${
      checkMeta.tone === "ok"
        ? " mini-toggle--ok"
        : checkMeta.tone === "warn"
        ? " mini-toggle--warn"
        : ""
    }`;
    priceCheckBtn.title = checkMeta.title;
    priceCheckBtn.textContent = checkMeta.label;
    priceCheckBtn.addEventListener("click", () => cyclePriceCheck(item.id));

    const altBtn = document.createElement("button");
    altBtn.type = "button";
    altBtn.className = `mini-toggle${
      item.hasAlternative ? " mini-toggle--warn" : " mini-toggle--ok"
    }`;
    altBtn.title = "點擊切換是否已有替代品";
    altBtn.textContent = item.hasAlternative ? "有替代品" : "無替代品";
    altBtn.addEventListener("click", () => toggleAlternative(item.id));

    decisionStrip.append(priceCheckBtn, altBtn);
    body.append(decisionStrip);

    const actions = document.createElement("div");
    actions.className = "card-actions";

    const cartBtn = document.createElement("button");
    cartBtn.type = "button";
    cartBtn.className = `btn-cart-toggle${item.inCart ? " is-added" : ""}`;
    cartBtn.setAttribute("aria-pressed", String(item.inCart));
    cartBtn.textContent = item.inCart ? "✓ 已在購物袋" : "＋ 加入購物袋";
    cartBtn.addEventListener("click", () => toggleInCart(item.id));

    const iconActions = document.createElement("div");
    iconActions.className = "card-icon-actions";

    const editBtn = document.createElement("button");
    editBtn.type = "button";
    editBtn.className = "card-action-btn";
    editBtn.title = "編輯商品";
    editBtn.setAttribute("aria-label", `編輯 ${item.name}`);
    editBtn.textContent = "✎";
    editBtn.addEventListener("click", () => openEditModal(item.id));

    const deleteBtn = document.createElement("button");
    deleteBtn.type = "button";
    deleteBtn.className = "card-action-btn card-action-btn--delete";
    deleteBtn.title = "刪除商品";
    deleteBtn.setAttribute("aria-label", `刪除 ${item.name}`);
    deleteBtn.textContent = "✕";
    deleteBtn.addEventListener("click", () => deleteItem(item.id));

    iconActions.append(editBtn, deleteBtn);
    actions.append(cartBtn, iconActions);
    body.append(actions);

    card.append(media, body);
    slot.append(card);
    return slot;
  }

  function renderWishlist() {
    const filtered = getFilteredItems();
    const total = state.items.length;

    let radarTag = "";
    if (state.filters.quickRadar === "unchecked") radarTag = "（未比價）";
    if (state.filters.quickRadar === "hasAlternative") radarTag = "（已有替代品）";
    if (state.filters.quickRadar === "wantInCart") radarTag = "（購物袋內想買）";

    el.resultsSummary.textContent = `顯示 ${filtered.length} / ${total} 項商品${radarTag}`;
    el.btnClearFilters.hidden = !hasActiveFilters();

    if (filtered.length === 0) {
      el.wishlistGrid.replaceChildren();
      el.emptyState.hidden = false;
      if (total === 0) {
        el.emptyStateTitle.textContent = "願望清單目前是空的";
        el.emptyStateDesc.textContent =
          "回到 Home「快篩模式」右滑保留商品，或點擊「＋ 新增」自行輸入。";
        el.btnEmptyClear.hidden = true;
      } else {
        el.emptyStateTitle.textContent = "沒有符合條件的商品";
        el.emptyStateDesc.textContent = "試著清除篩選條件或更換關鍵字。";
        el.btnEmptyClear.hidden = false;
      }
      return;
    }

    el.emptyState.hidden = true;
    el.wishlistGrid.replaceChildren(...filtered.map(createProductCard));
  }

  function renderAll() {
    renderTabVisibility();
    renderSwipeView();
    renderDashboardAndDecision();
    renderBagView();
    renderPlatformPills();
    syncSegmentedControls();
    renderWishlist();
  }

  /* --------------------------------------------------------------------------
     商品狀態異動與 CRUD
     -------------------------------------------------------------------------- */
  function toggleInCart(id) {
    const target = state.items.find((i) => i.id === id);
    if (!target) return;
    target.inCart = !target.inCart;
    saveItems();
    renderAll();
    showToast(
      target.inCart
        ? `已將「${target.name}」加入黑五購物袋`
        : `已將「${target.name}」移出黑五購物袋`
    );
  }

  function cyclePriceCheck(id) {
    const target = state.items.find((i) => i.id === id);
    if (!target) return;
    const nextIdx =
      (PRICE_CHECK_ORDER.indexOf(target.priceCheckStatus) + 1) %
      PRICE_CHECK_ORDER.length;
    target.priceCheckStatus = PRICE_CHECK_ORDER[nextIdx];
    saveItems();
    renderAll();
  }

  function toggleAlternative(id) {
    const target = state.items.find((i) => i.id === id);
    if (!target) return;
    target.hasAlternative = !target.hasAlternative;
    saveItems();
    renderAll();
  }

  function toggleNecessity(id) {
    const target = state.items.find((i) => i.id === id);
    if (!target) return;
    target.necessity = target.necessity === "need" ? "want" : "need";
    saveItems();
    renderAll();
  }

  function removeWantItemsFromBag() {
    let removedCount = 0;
    state.items.forEach((item) => {
      if (item.inCart && item.necessity === "want") {
        item.inCart = false;
        removedCount += 1;
      }
    });
    if (removedCount === 0) return;
    saveItems();
    renderAll();
    showToast(`已從黑五購物袋移出 ${removedCount} 件「只是想買」品項`);
  }

  function deleteItem(id) {
    const idx = state.items.findIndex((i) => i.id === id);
    if (idx === -1) return;
    const [removed] = state.items.splice(idx, 1);
    lastDeletedSnapshot = { item: removed, index: idx };
    saveItems();
    renderAll();
    showToast(`已刪除「${removed.name}」`, {
      undoLabel: "復原刪除",
      onUndo: () => {
        if (!lastDeletedSnapshot) return;
        const insertAt = Math.min(
          lastDeletedSnapshot.index,
          state.items.length
        );
        state.items.splice(insertAt, 0, lastDeletedSnapshot.item);
        lastDeletedSnapshot = null;
        saveItems();
        renderAll();
      },
    });
  }

  function resetAllFilters() {
    state.filters.search = "";
    state.filters.platform = "all";
    state.filters.necessity = "all";
    state.filters.status = "all";
    state.filters.quickRadar = null;
    state.sortBy = "default";
    el.searchInput.value = "";
    el.sortSelect.value = "default";
    renderAll();
  }

  function applyQuickRadar(type) {
    state.filters.platform = "all";
    state.filters.necessity = "all";
    state.filters.status = "all";
    state.filters.quickRadar =
      state.filters.quickRadar === type ? null : type;
    renderAll();
    switchTab("wishlist");
  }

  async function copyCartSummary() {
    const cartItems = state.items.filter((i) => i.inCart);
    if (cartItems.length === 0) return;

    const lines = ["【我的黑五購物袋下單清單】"];
    const grouped = new Map();
    cartItems.forEach((item) => {
      if (!grouped.has(item.platform)) grouped.set(item.platform, []);
      grouped.get(item.platform).push(item);
    });

    grouped.forEach((items, platform) => {
      const sub = items.reduce((s, i) => s + i.bfPrice, 0);
      lines.push(`\n■ ${platform}（小計 ${formatTWD(sub)}）`);
      items.forEach((i) => {
        const tag = i.necessity === "need" ? "需要" : "想買";
        lines.push(`  - [${tag}] ${i.name}：${formatTWD(i.bfPrice)}`);
      });
    });

    const total = cartItems.reduce((s, i) => s + i.bfPrice, 0);
    const saved = cartItems.reduce((s, i) => s + getDiscountInfo(i).savings, 0);
    lines.push(`\n預估總金額：${formatTWD(total)}（預估省下 ${formatTWD(saved)}）`);

    try {
      await navigator.clipboard.writeText(lines.join("\n"));
      showToast("已複製黑五下單清單到剪貼簿");
    } catch {
      showToast("瀏覽器不支援自動複製，請手動檢視清單");
    }
  }

  /* --------------------------------------------------------------------------
     Modal 控制：新增／編輯商品
     -------------------------------------------------------------------------- */
  function clearFormErrors() {
    const pairs = [
      [el.fieldName, el.errName],
      [el.fieldPlatform, el.errPlatform],
      [el.fieldOriginalPrice, el.errOriginalPrice],
      [el.fieldBfPrice, el.errBfPrice],
      [el.fieldUrl, el.errUrl],
      [el.fieldImage, el.errImage],
    ];
    pairs.forEach(([input, errEl]) => {
      input.removeAttribute("aria-invalid");
      errEl.textContent = "";
    });
  }

  function validateForm() {
    clearFormErrors();
    let firstInvalid = null;

    const setErr = (input, errEl, msg) => {
      input.setAttribute("aria-invalid", "true");
      errEl.textContent = msg;
      if (!firstInvalid) firstInvalid = input;
    };

    if (!el.fieldName.value.trim()) {
      setErr(el.fieldName, el.errName, "請輸入商品名稱");
    }
    if (!el.fieldPlatform.value.trim()) {
      setErr(el.fieldPlatform, el.errPlatform, "請選擇或輸入來源平台");
    }

    const orig = Number(el.fieldOriginalPrice.value);
    if (el.fieldOriginalPrice.value === "" || Number.isNaN(orig) || orig < 0) {
      setErr(el.fieldOriginalPrice, el.errOriginalPrice, "請輸入有效原價");
    }

    const bf = Number(el.fieldBfPrice.value);
    if (el.fieldBfPrice.value === "" || Number.isNaN(bf) || bf < 0) {
      setErr(el.fieldBfPrice, el.errBfPrice, "請輸入有效黑五價格");
    }

    if (el.fieldUrl.value.trim() && !sanitizeHttpUrl(el.fieldUrl.value)) {
      setErr(el.fieldUrl, el.errUrl, "請輸入有效的 http:// 或 https:// 網址");
    }

    if (el.fieldImage.value.trim() && !sanitizeImageSrc(el.fieldImage.value)) {
      setErr(el.fieldImage, el.errImage, "請輸入有效的圖片網址或使用「從相簿選圖」");
    }

    if (firstInvalid) {
      firstInvalid.focus();
      return false;
    }
    return true;
  }

  function syncItemTargetModeUI() {
    const isSwipeTarget =
      !state.editingId && el.fieldTargetMode.value === "swipe";
    el.fieldIncartWrap.hidden = isSwipeTarget;
  }

  function openAddModal() {
    state.editingId = null;
    el.itemForm.reset();
    clearFormErrors();
    resetUrlDetectHint();
    delete el.fieldName.dataset.autoFilled;
    el.fieldId.value = "";
    el.fieldTargetWrap.hidden = false;
    el.fieldTargetMode.value =
      state.activeTab === "home" && state.homeSubTab === "swipe"
        ? "swipe"
        : "wishlist";
    el.fieldPriority.value = "medium";
    el.fieldNecessity.value = "need";
    el.fieldPriceCheck.value = "unchecked";
    el.fieldInCart.checked = true;
    el.fieldHasAlternative.checked = false;
    syncItemTargetModeUI();

    el.itemDialogEyebrow.textContent = "ADD ITEM";
    el.itemDialogTitle.textContent = "新增黑五商品";
    el.itemDialog.showModal();
    el.fieldName.focus();
  }

  function openEditModal(id) {
    const item = state.items.find((i) => i.id === id);
    if (!item) return;

    state.editingId = id;
    clearFormErrors();
    resetUrlDetectHint();
    delete el.fieldName.dataset.autoFilled;
    el.fieldTargetWrap.hidden = true;
    el.fieldIncartWrap.hidden = false;

    el.fieldId.value = item.id;
    el.fieldName.value = item.name;
    el.fieldPlatform.value = item.platform;
    el.fieldCategory.value = item.category;
    el.fieldOriginalPrice.value = String(item.originalPrice);
    el.fieldBfPrice.value = String(item.bfPrice);
    el.fieldNecessity.value = item.necessity;
    el.fieldPriority.value = item.priority;
    el.fieldPriceCheck.value = item.priceCheckStatus;
    el.fieldEmoji.value = item.emoji;
    el.fieldUrl.value = item.url;
    el.fieldImage.value = item.image;
    el.fieldNote.value = item.note;
    el.fieldInCart.checked = item.inCart;
    el.fieldHasAlternative.checked = item.hasAlternative;

    el.itemDialogEyebrow.textContent = "EDIT ITEM";
    el.itemDialogTitle.textContent = "編輯願望清單商品";
    el.itemDialog.showModal();
    el.fieldName.focus();
  }

  function handleItemSubmit(event) {
    event.preventDefault();
    if (!validateForm()) return;

    const targetMode = state.editingId ? "wishlist" : el.fieldTargetMode.value;
    const payload = normalizeItem({
      id: state.editingId || `bf-${Date.now()}`,
      name: el.fieldName.value,
      platform: el.fieldPlatform.value,
      category: el.fieldCategory.value || "未分類",
      originalPrice: Number(el.fieldOriginalPrice.value),
      bfPrice: Number(el.fieldBfPrice.value),
      necessity: el.fieldNecessity.value,
      priority: el.fieldPriority.value,
      priceCheckStatus: el.fieldPriceCheck.value,
      emoji: el.fieldEmoji.value || "🛍️",
      url: el.fieldUrl.value,
      image: el.fieldImage.value,
      note: el.fieldNote.value,
      inCart: targetMode === "swipe" ? false : el.fieldInCart.checked,
      hasAlternative: el.fieldHasAlternative.checked,
    });

    if (state.editingId) {
      const idx = state.items.findIndex((i) => i.id === state.editingId);
      if (idx !== -1) state.items[idx] = payload;
      saveItems();
      showToast(`已更新「${payload.name}」`);
    } else if (targetMode === "swipe") {
      state.swipeQueue.unshift(payload);
      saveSwipeState();
      showToast(`已將「${payload.name}」加入快篩卡片堆`);
    } else {
      state.items.unshift(payload);
      saveItems();
      showToast(`已新增「${payload.name}」至 Wishlist`);
    }

    el.itemDialog.close();
    renderAll();
  }

  /* --------------------------------------------------------------------------
     Toast 通知
     -------------------------------------------------------------------------- */
  function showToast(message, options = {}) {
    clearTimeout(toastTimerId);
    const toast = document.createElement("div");
    toast.className = "toast";

    const msg = document.createElement("span");
    msg.textContent = message;
    toast.append(msg);

    if (options.undoLabel && typeof options.onUndo === "function") {
      const undoBtn = document.createElement("button");
      undoBtn.type = "button";
      undoBtn.className = "toast-undo";
      undoBtn.textContent = options.undoLabel;
      undoBtn.addEventListener("click", () => {
        options.onUndo();
        toast.remove();
      });
      toast.append(undoBtn);
    }

    el.toastRegion.replaceChildren(toast);
    toastTimerId = setTimeout(() => {
      toast.remove();
    }, 4500);
  }

  /* --------------------------------------------------------------------------
     蝦皮半自動匯入：截圖 OCR 辨識 & shopee.tw 連結自動識別
     -------------------------------------------------------------------------- */
  let ocrRecognizedItems = [];
  let ocrPreviewObjectUrl = null;
  let isOcrRunning = false;

  const DEFAULT_URL_HINT =
    "貼上包含 shopee.tw 的網址，將自動切換平台為「蝦皮購物」並嘗試擷取商品名稱";

  const SHOPEE_NOISE_EXACT = new Set([
    "全選",
    "刪除",
    "找相似",
    "移至我的最愛",
    "移入我的最愛",
    "去買單",
    "結帳",
    "賣場優惠券",
    "優惠券",
    "折價券",
    "查看賣場",
    "聊聊",
    "蝦皮商城",
    "蝦皮優選",
    "優選",
    "優選+",
    "商城",
    "免運",
    "免運費",
    "較長備貨",
    "24h出貨",
    "單價",
    "數量",
    "總計",
    "小計",
    "商品",
    "運費",
    "現折",
    "折抵",
    "蝦幣",
    "購物車",
    "+",
    "-",
  ]);

  const SHOPEE_SUMMARY_LINE_RE =
    /^(?:總金額|結帳金額|實付金額|總計|小計|運費|折抵|優惠折抵|賣場折價券|平台優惠券|共\s*\d+\s*件)/;

  function resetUrlDetectHint() {
    el.urlDetectHint.textContent = DEFAULT_URL_HINT;
    el.urlDetectHint.classList.remove("is-detected");
  }

  function extractShopeeProductFromUrl(rawUrl) {
    const trimmed = String(rawUrl || "").trim();
    if (!trimmed) return null;

    let parsed;
    try {
      parsed = new URL(trimmed);
    } catch {
      return null;
    }

    const host = parsed.hostname.toLowerCase();
    const isShopee = host === "shopee.tw" || host.endsWith(".shopee.tw");
    if (!isShopee) return null;

    let decodedPath = "";
    try {
      decodedPath = decodeURIComponent(parsed.pathname);
    } catch {
      decodedPath = parsed.pathname;
    }

    const cleanPath = decodedPath.replace(/^\/+|\/+$/g, "");
    if (
      !cleanPath ||
      /^(?:cart|search|user|mall|flash_sale|daily_discover|product\/\d+\/\d+)$/i.test(
        cleanPath
      )
    ) {
      return { isShopee: true, productName: "" };
    }

    const firstSegment = cleanPath.split("/")[0];
    const withoutIds = firstSegment.replace(/-i\.\d+\.\d+$/i, "");
    const candidate = withoutIds
      .replace(/[-_]+/g, " ")
      .replace(/\s{2,}/g, " ")
      .trim();

    if (candidate.length < 2 || /^\d+$/.test(candidate)) {
      return { isShopee: true, productName: "" };
    }

    return { isShopee: true, productName: candidate.slice(0, 80) };
  }

  function handleUrlAutoDetect() {
    const result = extractShopeeProductFromUrl(el.fieldUrl.value);
    if (!result) {
      resetUrlDetectHint();
      return;
    }

    el.fieldPlatform.value = "蝦皮購物";

    if (result.productName) {
      const canAutofillName =
        !el.fieldName.value.trim() ||
        el.fieldName.dataset.autoFilled === "true";

      if (canAutofillName) {
        el.fieldName.value = result.productName;
        el.fieldName.dataset.autoFilled = "true";
        el.urlDetectHint.textContent =
          "已識別 shopee.tw 連結：自動設定平台為「蝦皮購物」並帶入品名";
      } else {
        el.urlDetectHint.textContent =
          "已識別 shopee.tw 連結：自動切換平台為「蝦皮購物」（保留自訂品名）";
      }
    } else {
      el.urlDetectHint.textContent =
        "已識別 shopee.tw 連結：自動切換平台為「蝦皮購物」（請手動填寫品名）";
    }

    el.urlDetectHint.classList.add("is-detected");
  }

  function guessCategoryAndEmoji(name) {
    const text = name.toLowerCase();
    if (/耳機|airpods|喇叭|音響/.test(text)) return { category: "3C 數位", emoji: "🎧" };
    if (/鍵盤/.test(text)) return { category: "3C 數位", emoji: "⌨️" };
    if (/滑鼠/.test(text)) return { category: "3C 數位", emoji: "🖱️" };
    if (/充|快充|行動電源|線|gan|usb|pd/.test(text)) return { category: "3C 數位", emoji: "🔌" };
    if (/螢幕|筆電|平板|手機|switch|ps5|鏡頭|記憶卡/.test(text)) return { category: "3C 數位", emoji: "💻" };
    if (/鞋|球鞋|慢跑|靴|拖鞋/.test(text)) return { category: "服飾鞋包", emoji: "👟" };
    if (/包|背包|側背|皮夾|帽|衣|褲|外套|洋裝/.test(text)) return { category: "服飾鞋包", emoji: "🧥" };
    if (/乳|霜|精華|防曬|洗髮|護手|化妝|面膜|香水|唇/.test(text)) return { category: "美妝保養", emoji: "🧴" };
    if (/吸塵|掃地|鍋|杯|枕|被|燈|香氛|牙刷|吹風機|收納/.test(text)) return { category: "居家生活", emoji: "🏠" };
    if (/蛋白|乳清|健身|瑜珈|啞鈴|跳繩/.test(text)) return { category: "運動健康", emoji: "💪" };
    if (/書|閱讀器|kindle|小說|筆記本/.test(text)) return { category: "生活日用", emoji: "📖" };
    return { category: "生活日用", emoji: "🛍️" };
  }

  function extractLinePrices(line) {
    const trimmed = line.trim();
    if (/^-/.test(trimmed) || SHOPEE_SUMMARY_LINE_RE.test(trimmed)) return [];

    const prices = [];
    const regex = /(?:NT\s*)?[$＄]\s*([\d,]+(?:\.\d+)?)/gi;
    let match;
    while ((match = regex.exec(trimmed)) !== null) {
      const prevChar = match.index > 0 ? trimmed[match.index - 1] : "";
      if (prevChar === "-") continue;
      const numeric = Math.round(Number(match[1].replace(/,/g, "")));
      if (Number.isFinite(numeric) && numeric > 0) {
        prices.push(numeric);
      }
    }
    return prices;
  }

  function isShopeeNoiseLine(line) {
    if (!line) return true;
    if (SHOPEE_NOISE_EXACT.has(line)) return true;
    if (/^\d+$/.test(line)) return true;
    if (/^[x×]\s*\d+$/i.test(line)) return true;
    if (SHOPEE_SUMMARY_LINE_RE.test(line)) return true;
    if (/^(?:蝦皮優選|蝦皮商城|優選賣家|免運|滿\d+折\d+)/.test(line) && line.length <= 16) {
      return true;
    }
    return false;
  }

  function parseShopeeOcrText(rawText) {
    const lines = String(rawText || "")
      .split(/\r?\n/)
      .map((l) => l.replace(/\s+/g, " ").trim())
      .filter(Boolean);

    const parsed = [];
    let pendingTitle = "";
    let pendingNote = "";
    let lastCreated = null;

    for (const line of lines) {
      if (isShopeeNoiseLine(line)) continue;

      if (/^(?:規格|款式|顏色|尺寸|選項)\s*[:：]/.test(line)) {
        pendingNote = line;
        continue;
      }

      const prices = extractLinePrices(line);
      if (prices.length === 0) {
        if (!/[$＄]/.test(line) && line.length >= 2) {
          pendingTitle = line;
          pendingNote = "";
          lastCreated = null;
        }
        continue;
      }

      const strippedText = line
        .replace(/(?:NT\s*)?[$＄]\s*[\d,]+(?:\.\d+)?/gi, " ")
        .replace(/[|｜/·:：\-]+$/g, "")
        .replace(/^[|｜/·:：\-]+/g, "")
        .replace(/\s+/g, " ")
        .trim();

      if (strippedText.length >= 2 && !isShopeeNoiseLine(strippedText)) {
        const entry = {
          name: strippedText,
          prices: [...prices],
          note: pendingNote,
        };
        parsed.push(entry);
        pendingTitle = "";
        pendingNote = "";
        lastCreated = entry;
      } else if (pendingTitle) {
        const entry = {
          name: pendingTitle,
          prices: [...prices],
          note: pendingNote,
        };
        parsed.push(entry);
        pendingTitle = "";
        pendingNote = "";
        lastCreated = entry;
      } else if (lastCreated && lastCreated.prices.length < 2) {
        lastCreated.prices.push(...prices);
      }
    }

    return parsed.map((entry) => {
      const originalPrice = Math.max(...entry.prices);
      const bfPrice = Math.min(...entry.prices);
      const { category, emoji } = guessCategoryAndEmoji(entry.name);
      const noteParts = [];
      if (entry.note) noteParts.push(entry.note);
      noteParts.push("由蝦皮購物車截圖 OCR 辨識匯入");

      return {
        name: entry.name.slice(0, 80),
        originalPrice,
        bfPrice,
        category,
        emoji,
        note: noteParts.join("｜"),
      };
    });
  }

  function translateOcrStatus(status) {
    switch (status) {
      case "loading tesseract core":
        return "載入 OCR 核心引擎中...";
      case "initializing tesseract":
        return "初始化辨識器中...";
      case "loading language traineddata":
        return "下載繁體中文與英文辨識字庫（首次約數秒）...";
      case "initializing api":
        return "準備辨識截圖文字...";
      case "recognizing text":
        return "辨識截圖品名與 $ 價格中...";
      default:
        return "處理截圖中...";
    }
  }

  function renderOcrPreviewList() {
    el.errShopeeOcr.textContent = "";

    if (ocrRecognizedItems.length === 0) {
      el.shopeePreviewCount.textContent = "尚未辨識商品";
      el.shopeePreviewList.replaceChildren();
      return;
    }

    el.shopeePreviewCount.textContent = `已辨識 ${ocrRecognizedItems.length} 件（可微調）`;
    el.shopeePreviewList.replaceChildren(
      ...ocrRecognizedItems.map((item, idx) => {
        const li = document.createElement("li");
        li.className = "ocr-row";

        const fields = document.createElement("div");
        fields.className = "ocr-row-fields";

        const nameInput = document.createElement("input");
        nameInput.type = "text";
        nameInput.value = item.name;
        nameInput.placeholder = "商品名稱";
        nameInput.setAttribute("aria-label", `第 ${idx + 1} 項商品名稱`);
        nameInput.addEventListener("input", () => {
          item.name = nameInput.value;
        });

        const pricesRow = document.createElement("div");
        pricesRow.className = "ocr-row-prices";

        const bfLabel = document.createElement("label");
        bfLabel.className = "ocr-price-cell";
        const bfText = document.createElement("span");
        bfText.textContent = "特價";
        const bfInput = document.createElement("input");
        bfInput.type = "number";
        bfInput.min = "0";
        bfInput.value = String(item.bfPrice);
        bfInput.setAttribute("aria-label", `第 ${idx + 1} 項優惠價`);
        bfInput.addEventListener("input", () => {
          item.bfPrice = Math.max(0, Number(bfInput.value) || 0);
        });
        bfLabel.append(bfText, bfInput);

        const origLabel = document.createElement("label");
        origLabel.className = "ocr-price-cell";
        const origText = document.createElement("span");
        origText.textContent = "原價";
        const origInput = document.createElement("input");
        origInput.type = "number";
        origInput.min = "0";
        origInput.value = String(item.originalPrice);
        origInput.setAttribute("aria-label", `第 ${idx + 1} 項原價`);
        origInput.addEventListener("input", () => {
          item.originalPrice = Math.max(0, Number(origInput.value) || 0);
        });
        origLabel.append(origText, origInput);

        pricesRow.append(bfLabel, origLabel);
        fields.append(nameInput, pricesRow);

        const removeBtn = document.createElement("button");
        removeBtn.type = "button";
        removeBtn.className = "ocr-row-remove";
        removeBtn.textContent = "✕";
        removeBtn.setAttribute("aria-label", `移除第 ${idx + 1} 項`);
        removeBtn.addEventListener("click", () => {
          ocrRecognizedItems.splice(idx, 1);
          renderOcrPreviewList();
        });

        li.append(fields, removeBtn);
        return li;
      })
    );
  }

  function clearShotPreview() {
    if (ocrPreviewObjectUrl) {
      URL.revokeObjectURL(ocrPreviewObjectUrl);
      ocrPreviewObjectUrl = null;
    }
    el.shopeeScreenshotInput.value = "";
    el.shopeeShotPreview.removeAttribute("src");
    el.shopeeShotPreviewWrap.hidden = true;
    el.shopeeDropzone.hidden = false;
    el.shopeeOcrProgressWrap.hidden = true;
    el.shopeeOcrRawDetails.hidden = true;
    el.shopeeOcrRawText.textContent = "";
    el.errShopeeOcr.textContent = "";
  }

  function loadImageElement(srcUrl) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error("無法讀取此圖片檔案"));
      img.src = srcUrl;
    });
  }

  function buildPreprocessedCanvas(img) {
    const naturalW = img.naturalWidth || img.width || 800;
    const naturalH = img.naturalHeight || img.height || 600;
    let targetW = Math.min(1400, Math.max(900, naturalW));
    let scale = targetW / naturalW;
    let targetH = Math.round(naturalH * scale);
    if (targetH > 2600) {
      scale = 2600 / naturalH;
      targetH = 2600;
      targetW = Math.round(naturalW * scale);
    }

    const canvas = document.createElement("canvas");
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, targetW, targetH);
    if ("filter" in ctx) {
      ctx.filter = "grayscale(1) contrast(1.3)";
    }
    ctx.drawImage(img, 0, 0, targetW, targetH);
    return canvas;
  }

  async function processScreenshotSource(blobOrFile, isDemoFallbackEligible = false) {
    if (isOcrRunning) return;
    clearShotPreview();

    ocrPreviewObjectUrl = URL.createObjectURL(blobOrFile);
    el.shopeeShotPreview.src = ocrPreviewObjectUrl;
    el.shopeeShotPreviewWrap.hidden = false;
    el.shopeeDropzone.hidden = true;
    el.errShopeeOcr.textContent = "";

    el.shopeeOcrProgressWrap.hidden = false;
    el.shopeeOcrStatus.textContent = "準備辨識截圖中...";
    el.shopeeOcrPercent.textContent = "0%";
    el.shopeeOcrProgressFill.style.width = "5%";

    const applyDemoFallback = () => {
      ocrRecognizedItems = [
        {
          name: "Keychron K2 Pro 無線機械鍵盤",
          originalPrice: 3690,
          bfPrice: 2990,
          category: "3C 數位",
          emoji: "⌨️",
          note: "示範截圖離線辨識結果",
        },
        {
          name: "Anker 65W GaN 三孔快充頭",
          originalPrice: 1490,
          bfPrice: 990,
          category: "3C 數位",
          emoji: "🔌",
          note: "示範截圖離線辨識結果",
        },
        {
          name: "New Balance 327 復古慢跑鞋",
          originalPrice: 2980,
          bfPrice: 2190,
          category: "服飾鞋包",
          emoji: "👟",
          note: "示範截圖離線辨識結果",
        },
      ];
      renderOcrPreviewList();
      el.shopeeOcrPercent.textContent = "100%";
      el.shopeeOcrProgressFill.style.width = "100%";
      el.shopeeOcrStatus.textContent = "離線備援：已載入示範截圖辨識結果（3 件）";
    };

    if (!window.Tesseract || typeof window.Tesseract.recognize !== "function") {
      if (isDemoFallbackEligible) {
        applyDemoFallback();
        return;
      }
      el.shopeeOcrProgressWrap.hidden = true;
      el.errShopeeOcr.textContent =
        "無法載入瀏覽器端 OCR 辨識引擎（請確認網路連線），你仍可點右側「＋ 手動補一筆」直接輸入。";
      return;
    }

    isOcrRunning = true;
    el.btnConfirmShopeeImport.disabled = true;
    try {
      const img = await loadImageElement(ocrPreviewObjectUrl);
      const processedCanvas = buildPreprocessedCanvas(img);

      const result = await window.Tesseract.recognize(
        processedCanvas,
        "chi_tra+eng",
        {
          logger: (m) => {
            if (!m) return;
            el.shopeeOcrStatus.textContent = translateOcrStatus(m.status);
            if (typeof m.progress === "number") {
              const pct = Math.round(m.progress * 100);
              el.shopeeOcrPercent.textContent = `${pct}%`;
              el.shopeeOcrProgressFill.style.width = `${Math.max(8, pct)}%`;
            }
          },
        }
      );

      const recognizedText = result?.data?.text || "";
      if (recognizedText.trim()) {
        el.shopeeOcrRawText.textContent = recognizedText.trim();
        el.shopeeOcrRawDetails.hidden = false;
      }

      const parsed = parseShopeeOcrText(recognizedText);
      ocrRecognizedItems = parsed;
      renderOcrPreviewList();

      el.shopeeOcrPercent.textContent = "100%";
      el.shopeeOcrProgressFill.style.width = "100%";
      el.shopeeOcrStatus.textContent =
        parsed.length > 0
          ? `辨識完成：共偵測到 ${parsed.length} 件商品`
          : "辨識完成，但未找到明確的品名與 $ 價格";

      if (parsed.length === 0) {
        el.errShopeeOcr.textContent =
          "未偵測到完整品名與 $ 金額，可展開下方原始文字對照，或點「＋ 手動補一筆」。";
      }
    } catch {
      if (isDemoFallbackEligible) {
        applyDemoFallback();
        return;
      }
      el.shopeeOcrProgressWrap.hidden = true;
      el.errShopeeOcr.textContent =
        "截圖 OCR 辨識失敗（可能因離線或字庫載入逾時），請檢查網路或點「＋ 手動補一筆」。";
    } finally {
      isOcrRunning = false;
      el.btnConfirmShopeeImport.disabled = false;
    }
  }

  function handleDemoScreenshotTest() {
    if (isOcrRunning) return;
    const canvas = document.createElement("canvas");
    canvas.width = 760;
    canvas.height = 560;
    const ctx = canvas.getContext("2d");

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = "#ee4d2d";
    ctx.fillRect(0, 0, canvas.width, 64);
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 28px sans-serif";
    ctx.fillText("Shopee Cart (3)", 28, 42);

    const demoRows = [
      { title: "Keychron K2 Pro Mechanical Keyboard", orig: "$3,690", sale: "$2,990" },
      { title: "Anker 65W GaN Fast Charger", orig: "$1,490", sale: "$990" },
      { title: "New Balance 327 Sneakers", orig: "$2,980", sale: "$2,190" },
    ];

    demoRows.forEach((row, index) => {
      const y = 96 + index * 142;
      ctx.strokeStyle = "#e5e5e5";
      ctx.lineWidth = 2;
      ctx.strokeRect(24, y, canvas.width - 48, 122);

      ctx.fillStyle = "#f5f5f5";
      ctx.fillRect(40, y + 18, 86, 86);

      ctx.fillStyle = "#111111";
      ctx.font = "bold 24px sans-serif";
      ctx.fillText(row.title, 146, y + 48);

      ctx.fillStyle = "#737373";
      ctx.font = "22px sans-serif";
      ctx.fillText(row.orig, 146, y + 92);

      ctx.fillStyle = "#ee4d2d";
      ctx.font = "bold 26px sans-serif";
      ctx.fillText(row.sale, 265, y + 92);
    });

    canvas.toBlob((blob) => {
      if (blob) {
        processScreenshotSource(blob, true);
      }
    }, "image/png");
  }

  /* --------------------------------------------------------------------------
     本機照片壓縮上傳 & JSON 備份匯出／還原
     -------------------------------------------------------------------------- */
  async function compressImageToDataUrl(file) {
    const objUrl = URL.createObjectURL(file);
    try {
      const img = await loadImageElement(objUrl);
      const maxDim = 420;
      const ratio = Math.min(
        1,
        maxDim / Math.max(img.naturalWidth || 1, img.naturalHeight || 1)
      );
      const w = Math.max(1, Math.round((img.naturalWidth || maxDim) * ratio));
      const h = Math.max(1, Math.round((img.naturalHeight || maxDim) * ratio));

      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d");
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, w, h);
      ctx.drawImage(img, 0, 0, w, h);
      return canvas.toDataURL("image/jpeg", 0.72);
    } finally {
      URL.revokeObjectURL(objUrl);
    }
  }

  function exportJsonBackup() {
    const payload = {
      version: 1,
      exportedAt: new Date().toISOString(),
      budget: state.budget,
      items: state.items,
      swipeQueue: state.swipeQueue,
      swipeStats: state.swipeStats,
      checklist: state.checklist,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `blackout-wishlist-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast("已匯出願望清單 JSON 備份檔");
  }

  async function importJsonBackup(file) {
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (!parsed || !Array.isArray(parsed.items)) {
        showToast("備份檔格式不正確，無法還原");
        return;
      }
      state.items = parsed.items.map((item, idx) => normalizeItem(item, idx));
      if (Array.isArray(parsed.swipeQueue)) {
        state.swipeQueue = parsed.swipeQueue.map((item, idx) =>
          normalizeItem(item, idx)
        );
      }
      if (typeof parsed.budget === "number" && parsed.budget >= 0) {
        state.budget = parsed.budget;
      }
      if (parsed.swipeStats && typeof parsed.swipeStats === "object") {
        state.swipeStats = {
          kept: Math.max(0, Number(parsed.swipeStats.kept) || 0),
          dropped: Math.max(0, Number(parsed.swipeStats.dropped) || 0),
        };
      }
      if (parsed.checklist && typeof parsed.checklist === "object") {
        state.checklist = parsed.checklist;
      }
      saveItems();
      saveSwipeState();
      saveBudget();
      saveChecklist();
      resetAllFilters();
      showToast(`已成功還原 ${state.items.length} 筆願望清單資料`);
    } catch {
      showToast("讀取備份檔案失敗，請確認為有效的 JSON 備份");
    } finally {
      el.importJsonInput.value = "";
    }
  }

  function syncShopeeTargetUI() {
    const isSwipeTarget = el.shopeeTargetMode.value === "swipe";
    el.shopeeIncartWrap.hidden = isSwipeTarget;
  }

  function openShopeeImportModal() {
    clearShotPreview();
    ocrRecognizedItems = [];
    syncShopeeTargetUI();
    renderOcrPreviewList();
    el.shopeeImportDialog.showModal();
  }

  function handleShopeeImportSubmit(event) {
    event.preventDefault();
    const validItems = ocrRecognizedItems
      .map((item) => ({
        ...item,
        name: String(item.name || "").trim(),
        originalPrice: Math.max(0, Number(item.originalPrice) || 0),
        bfPrice: Math.max(0, Number(item.bfPrice) || 0),
      }))
      .filter((item) => item.name.length > 0);

    if (validItems.length === 0) {
      el.errShopeeOcr.textContent =
        "尚未有可匯入的商品，請上傳蝦皮購物車截圖進行辨識，或點「＋ 手動補一筆」。";
      return;
    }

    const targetMode = el.shopeeTargetMode.value;
    const necessity =
      el.shopeeDefaultNecessity.value === "need" ? "need" : "want";
    const inCart = targetMode === "wishlist" && el.shopeeDefaultIncart.checked;
    const timestamp = Date.now();

    const newItems = validItems.map((entry, idx) => {
      const guessed = guessCategoryAndEmoji(entry.name);
      return normalizeItem({
        id: `shopee-${timestamp}-${idx}`,
        name: entry.name,
        platform: "蝦皮購物",
        category: entry.category || guessed.category,
        originalPrice:
          entry.originalPrice > 0 ? entry.originalPrice : entry.bfPrice,
        bfPrice: entry.bfPrice,
        necessity,
        inCart,
        priceCheckStatus: "unchecked",
        hasAlternative: false,
        priority: necessity === "need" ? "high" : "medium",
        url: "https://shopee.tw/",
        image: "",
        emoji: entry.emoji || guessed.emoji,
        note: entry.note || "由蝦皮購物車截圖辨識匯入",
      });
    });

    if (targetMode === "swipe") {
      state.swipeQueue.unshift(...newItems);
      saveSwipeState();
      state.homeSubTab = "swipe";
      saveNavState();
      switchTab("home");
      showToast(`已將 ${newItems.length} 件截圖辨識商品送入快篩卡片堆`);
    } else {
      state.items.unshift(...newItems);
      saveItems();
      switchTab("wishlist");
      showToast(`已從截圖匯入 ${newItems.length} 件商品到 Wishlist`);
    }

    ocrRecognizedItems = [];
    clearShotPreview();
    renderOcrPreviewList();
    el.shopeeImportDialog.close();
    renderAll();
  }

  /* --------------------------------------------------------------------------
     Light-Dismiss Backdrop Fallback for <dialog>
     -------------------------------------------------------------------------- */
  function bindDialogBackdropDismiss(dialogEl) {
    dialogEl.addEventListener("click", (event) => {
      if (event.target === dialogEl) {
        dialogEl.close();
      }
    });
  }

  /* --------------------------------------------------------------------------
     事件綁定與初始化
     -------------------------------------------------------------------------- */
  function bindEvents() {
    el.tabHome.addEventListener("click", () => switchTab("home"));
    el.tabBag.addEventListener("click", () => switchTab("bag"));
    el.tabWishlist.addEventListener("click", () => switchTab("wishlist"));

    el.subtabHomeSwipe.addEventListener("click", () =>
      switchHomeSubTab("swipe")
    );
    el.subtabHomeOverview.addEventListener("click", () =>
      switchHomeSubTab("overview")
    );

    el.btnGotoWishlist.addEventListener("click", () => switchTab("wishlist"));
    el.btnBagGotoWishlist.addEventListener("click", () => switchTab("wishlist"));
    el.btnWishlistGotoSwipe.addEventListener("click", () => {
      state.homeSubTab = "swipe";
      saveNavState();
      switchTab("home");
      renderHomeSubTabVisibility();
    });

    el.btnRefillSwipe.addEventListener("click", refillDefaultSwipeQueue);
    el.btnSwipeOpenShopee.addEventListener("click", openShopeeImportModal);

    el.btnSwipeDrop.addEventListener("click", () => commitSwipe("drop"));
    el.btnSwipeWish.addEventListener("click", () => commitSwipe("wish"));
    el.btnSwipeUndo.addEventListener("click", undoLastSwipe);

    document.addEventListener("keydown", (e) => {
      if (state.activeTab !== "home" || state.homeSubTab !== "swipe") return;
      if (document.querySelector("dialog[open]")) return;
      const tag = e.target?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        commitSwipe("drop");
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        commitSwipe("wish");
      }
    });

    const handleBudgetInput = (inputEl) => {
      const val = Math.max(0, Number(inputEl.value) || 0);
      state.budget = val;
      saveBudget();
      renderDashboardAndDecision();
      renderBagView();
    };
    el.budgetInput.addEventListener("input", () =>
      handleBudgetInput(el.budgetInput)
    );
    el.bagBudgetInput.addEventListener("input", () =>
      handleBudgetInput(el.bagBudgetInput)
    );
    [el.budgetPresets, el.bagBudgetPresets].forEach((group) => {
      group.addEventListener("click", (e) => {
        const btn = e.target.closest("[data-budget]");
        if (!btn) return;
        state.budget = Math.max(0, Number(btn.dataset.budget) || 0);
        saveBudget();
        renderDashboardAndDecision();
        renderBagView();
      });
    });

    el.btnExportJson.addEventListener("click", exportJsonBackup);
    el.importJsonInput.addEventListener("change", (e) => {
      const file = e.target.files?.[0];
      if (file) importJsonBackup(file);
    });

    el.fieldImageFile.addEventListener("change", async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        const dataUrl = await compressImageToDataUrl(file);
        el.fieldImage.value = dataUrl;
        el.errImage.textContent = "";
        showToast("已壓縮並帶入商品圖片");
      } catch {
        el.errImage.textContent = "無法讀取此圖片，請改選其他照片";
      } finally {
        el.fieldImageFile.value = "";
      }
    });

    el.searchInput.addEventListener("input", () => {
      state.filters.search = el.searchInput.value;
      renderWishlist();
    });

    el.sortSelect.addEventListener("change", () => {
      state.sortBy = el.sortSelect.value;
      renderWishlist();
    });

    el.necessityFilters.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-necessity]");
      if (!btn) return;
      state.filters.necessity = btn.dataset.necessity;
      renderAll();
    });

    el.statusFilters.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-status]");
      if (!btn) return;
      state.filters.status = btn.dataset.status;
      state.filters.quickRadar = null;
      renderAll();
    });

    el.decisionQuickActions.addEventListener("click", (e) => {
      const chip = e.target.closest("[data-quick-filter]");
      if (!chip) return;
      applyQuickRadar(chip.dataset.quickFilter);
    });

    el.prebuyChecklist.addEventListener("change", (e) => {
      const box = e.target.closest('input[type="checkbox"][data-check-id]');
      if (!box) return;
      state.checklist[box.dataset.checkId] = box.checked;
      saveChecklist();
      renderChecklist();
    });

    el.btnClearFilters.addEventListener("click", resetAllFilters);
    el.btnEmptyClear.addEventListener("click", resetAllFilters);
    el.btnEmptyAdd.addEventListener("click", openAddModal);

    el.btnOpenAdd.addEventListener("click", openAddModal);
    el.fieldTargetMode.addEventListener("change", syncItemTargetModeUI);
    el.btnCloseItemDialog.addEventListener("click", () => el.itemDialog.close());
    el.btnCancelItemDialog.addEventListener("click", () => el.itemDialog.close());
    el.itemForm.addEventListener("submit", handleItemSubmit);
    el.fieldUrl.addEventListener("input", handleUrlAutoDetect);
    el.fieldName.addEventListener("input", () => {
      delete el.fieldName.dataset.autoFilled;
    });

    el.btnOpenShopeeImport.addEventListener("click", openShopeeImportModal);
    el.btnBannerShopeeImport.addEventListener("click", openShopeeImportModal);
    el.shopeeTargetMode.addEventListener("change", syncShopeeTargetUI);
    el.btnCloseShopeeDialog.addEventListener("click", () =>
      el.shopeeImportDialog.close()
    );
    el.btnCancelShopeeDialog.addEventListener("click", () =>
      el.shopeeImportDialog.close()
    );
    el.btnClearShot.addEventListener("click", clearShotPreview);
    el.btnFillShopeeDemo.addEventListener("click", handleDemoScreenshotTest);
    el.shopeeScreenshotInput.addEventListener("change", (e) => {
      const file = e.target.files?.[0];
      if (file) processScreenshotSource(file);
    });
    el.shopeeDropzone.addEventListener("dragover", (e) => {
      e.preventDefault();
      el.shopeeDropzone.classList.add("is-dragover");
    });
    el.shopeeDropzone.addEventListener("dragleave", () => {
      el.shopeeDropzone.classList.remove("is-dragover");
    });
    el.shopeeDropzone.addEventListener("drop", (e) => {
      e.preventDefault();
      el.shopeeDropzone.classList.remove("is-dragover");
      const file = e.dataTransfer?.files?.[0];
      if (file && file.type.startsWith("image/")) {
        processScreenshotSource(file);
      } else {
        el.errShopeeOcr.textContent = "請拖放圖片檔案（PNG、JPG、WebP）";
      }
    });
    el.btnAddOcrRow.addEventListener("click", () => {
      ocrRecognizedItems.push({
        name: "",
        originalPrice: 0,
        bfPrice: 0,
        category: "生活日用",
        emoji: "🛍️",
        note: "截圖匯入手動補充項目",
      });
      renderOcrPreviewList();
    });
    el.shopeeImportForm.addEventListener("submit", handleShopeeImportSubmit);

    el.btnCopyCart.addEventListener("click", copyCartSummary);

    el.btnReset.addEventListener("click", () => el.resetDialog.showModal());
    el.btnCloseResetDialog.addEventListener("click", () =>
      el.resetDialog.close()
    );
    el.btnCancelReset.addEventListener("click", () => el.resetDialog.close());
    el.btnConfirmReset.addEventListener("click", () => {
      state.items = cloneData(DEFAULT_ITEMS).map((item, idx) =>
        normalizeItem(item, idx)
      );
      state.swipeQueue = cloneData(DEFAULT_SWIPE_QUEUE).map((item, idx) =>
        normalizeItem(item, idx)
      );
      state.swipeHistory = [];
      state.swipeStats = { kept: 0, dropped: 0 };
      state.budget = DEFAULT_BUDGET;
      state.checklist = {};
      saveItems();
      saveSwipeState();
      saveBudget();
      saveChecklist();
      resetAllFilters();
      el.resetDialog.close();
      showToast("已重置快篩卡片堆與預設願望清單");
    });

    bindDialogBackdropDismiss(el.itemDialog);
    bindDialogBackdropDismiss(el.shopeeImportDialog);
    bindDialogBackdropDismiss(el.resetDialog);

    initSwipeableTabs();
  }

  function init() {
    loadState();
    bindEvents();
    renderAll();
  }

  init();
})();
