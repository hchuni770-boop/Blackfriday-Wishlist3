/**
 * ============================================================================
 * 蝦皮黑五願望清單與快篩卡組資料檔 (data.js)
 * ============================================================================
 * 1. `window.INITIAL_SWIPE_QUEUE`：預設「快篩模式」的待篩選蝦皮商品卡片堆（10 筆）。
 * 2. `window.INITIAL_WISHLIST`：預設已保留在「Wishlist」分頁的蝦皮商品（4 筆）。
 *
 * 【每個商品物件欄位說明】
 * - id            : (字串) 唯一識別碼，不可重複
 * - name          : (字串) 商品名稱
 * - category      : (字串) 商品分類標籤
 * - originalPrice : (數字) 平時原價（新台幣 NT$）
 * - bfPrice       : (數字) 黑五預估／優惠價（新台幣 NT$）
 * - necessity     : (字串) 購買必要性："need"（真的需要）| "want"（只是想買）
 * - inCart        : (布林) 是否已加入黑五購物袋：true | false
 * - priority      : (字串) 購買優先度："high" | "medium" | "low"
 * - url           : (字串) 蝦皮商品連結（可留空 ""）
 * - image         : (字串) 商品圖片網址（可留空 ""，將顯示預設視覺圖示）
 * - emoji         : (字串) 無圖片時的代表圖示
 * - note          : (字串) 個人備註或規格尺寸
 * ============================================================================
 */

window.DEFAULT_BUDGET_TWD = 15000;

window.INITIAL_SWIPE_QUEUE = [
  {
    id: "swipe-01",
    name: "Sony WH-1000XM5 無線主動降噪耳機",
    platform: "蝦皮購物",
    category: "3C 數位",
    originalPrice: 11900,
    bfPrice: 8290,
    necessity: "need",
    inCart: false,
    priority: "high",
    url: "https://shopee.tw/",
    image: "",
    emoji: "🎧",
    note: "通勤與讀書需要降噪，黑五蝦皮商城券折抵後史低。"
  },
  {
    id: "swipe-02",
    name: "運動機能連帽訓練外套（黑）",
    platform: "蝦皮購物",
    category: "服飾鞋包",
    originalPrice: 2450,
    bfPrice: 1470,
    necessity: "want",
    inCart: false,
    priority: "medium",
    url: "https://shopee.tw/",
    image: "",
    emoji: "🧥",
    note: "Blackout 活動 6 折，版型俐落想收一件。"
  },
  {
    id: "swipe-03",
    name: "Keychron Q1 Pro 客製化無線機械鍵盤",
    platform: "蝦皮購物",
    category: "3C 數位",
    originalPrice: 6490,
    bfPrice: 4990,
    necessity: "want",
    inCart: false,
    priority: "low",
    url: "https://shopee.tw/",
    image: "",
    emoji: "⌨️",
    note: "想換紅軸手感，可搭配蝦皮整點搶券。"
  },
  {
    id: "swipe-04",
    name: "Anker Nano II 65W GaN 三孔氮化鎵充電器",
    platform: "蝦皮購物",
    category: "3C 數位",
    originalPrice: 1490,
    bfPrice: 990,
    necessity: "need",
    inCart: false,
    priority: "high",
    url: "https://shopee.tw/",
    image: "",
    emoji: "🔌",
    note: "圖書館帶筆電必備，可取代笨重原廠變壓器。"
  },
  {
    id: "swipe-05",
    name: "Aesop 賦活芳香護手霜 500ml 家庭號",
    platform: "蝦皮購物",
    category: "美妝保養",
    originalPrice: 3150,
    bfPrice: 2520,
    necessity: "need",
    inCart: false,
    priority: "high",
    url: "https://shopee.tw/",
    image: "",
    emoji: "🧴",
    note: "固定消耗品快用完，蝦皮官方旗艦店黑五 8 折。"
  },
  {
    id: "swipe-06",
    name: "無線乾濕兩用輕量吸塵器",
    platform: "蝦皮購物",
    category: "居家生活",
    originalPrice: 16900,
    bfPrice: 11900,
    necessity: "want",
    inCart: false,
    priority: "low",
    url: "https://shopee.tw/",
    image: "",
    emoji: "🧹",
    note: "租屋處打掃升級用，但單價較高需考量總預算。"
  },
  {
    id: "swipe-07",
    name: "Optimum Nutrition 金牌乳清蛋白 5 磅裝",
    platform: "蝦皮購物",
    category: "運動健康",
    originalPrice: 2599,
    bfPrice: 1899,
    necessity: "need",
    inCart: false,
    priority: "high",
    url: "https://shopee.tw/",
    image: "",
    emoji: "💪",
    note: "每日健身補給品快見底，黑五特價必補。"
  },
  {
    id: "swipe-08",
    name: "New Balance 1906R 復古慢跑鞋（銀灰）",
    platform: "蝦皮購物",
    category: "服飾鞋包",
    originalPrice: 4680,
    bfPrice: 3280,
    necessity: "want",
    inCart: false,
    priority: "medium",
    url: "https://shopee.tw/",
    image: "",
    emoji: "👟",
    note: "日常穿搭很好配，觀察蝦皮商城折扣。"
  },
  {
    id: "swipe-09",
    name: "Logitech MX Master 3S 無線人體工學滑鼠",
    platform: "蝦皮購物",
    category: "3C 數位",
    originalPrice: 3690,
    bfPrice: 2690,
    necessity: "need",
    inCart: false,
    priority: "high",
    url: "https://shopee.tw/",
    image: "",
    emoji: "🖱️",
    note: "舊滑鼠左鍵開始連點，做報告與剪輯急需替換。"
  },
  {
    id: "swipe-10",
    name: "Kindle Paperwhite (16GB) 電子書閱讀器",
    platform: "蝦皮購物",
    category: "3C 數位",
    originalPrice: 5200,
    bfPrice: 3890,
    necessity: "want",
    inCart: false,
    priority: "low",
    url: "https://shopee.tw/",
    image: "",
    emoji: "📖",
    note: "通勤看書想入手，再評估是否真會常帶出門。"
  }
];

window.INITIAL_WISHLIST = [
  {
    id: "bf-01",
    name: "高彈力速乾運動短褲 6吋",
    platform: "蝦皮購物",
    category: "服飾鞋包",
    originalPrice: 1480,
    bfPrice: 890,
    necessity: "need",
    inCart: true,
    priority: "high",
    url: "https://shopee.tw/",
    image: "",
    emoji: "🩳",
    note: "跑步訓練主戰短褲替換，黑五限定特價。"
  },
  {
    id: "bf-02",
    name: "Philips 音波電動牙刷替換刷頭 8入組",
    platform: "蝦皮購物",
    category: "生活日用",
    originalPrice: 2190,
    bfPrice: 1390,
    necessity: "need",
    inCart: true,
    priority: "high",
    url: "https://shopee.tw/",
    image: "",
    emoji: "🪥",
    note: "年度固定屯貨消耗品，單支平均低於 $175。"
  },
  {
    id: "bf-03",
    name: "STANLEY Quencher 吸管隨行杯 880ml",
    platform: "蝦皮購物",
    category: "居家生活",
    originalPrice: 1580,
    bfPrice: 1180,
    necessity: "want",
    inCart: false,
    priority: "low",
    url: "https://shopee.tw/",
    image: "",
    emoji: "🥤",
    note: "容量很大但先放觀望，看預算剩餘再決定。"
  },
  {
    id: "bf-04",
    name: "SanDisk Extreme 1TB 外接式固態硬碟",
    platform: "蝦皮購物",
    category: "3C 數位",
    originalPrice: 3690,
    bfPrice: 2688,
    necessity: "need",
    inCart: true,
    priority: "high",
    url: "https://shopee.tw/",
    image: "",
    emoji: "💾",
    note: "期末專題與剪片備份容量已滿，剛需採購。"
  }
];
