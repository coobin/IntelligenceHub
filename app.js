const portalAssistant = true;
const iconMapping = {
  "邮件": "mail",
  "邮箱": "mail",
  "办公": "briefcase",
  "钉钉": "message-square",
  "微信": "message-circle",
  "代码": "code",
  "开发": "terminal",
  "文档": "file-text",
  "制度": "scroll",
  "知识": "book-open",
  "搜索": "search",
  "盘": "hard-drive",
  "云": "cloud",
  "存储": "database",
  "设计": "palette",
  "图片": "image",
  "视频": "video",
  "会议": "video",
  "财务": "credit-card",
  "审批": "check-square",
  "假": "calendar",
  "打卡": "map-pin",
  "设置": "settings",
  "工具": "tool",
  "助手": "bot",
  "问答": "message-circle-question"
};

function getIcon(name, customIcon) {
  if (customIcon) return customIcon;
  for (const key in iconMapping) {
    if (name.includes(key)) return iconMapping[key];
  }
  return "layout-grid"; // 默认图标
}

const state = {
  catalog: [],
  activeSection: "all",
  query: "",
  user: "",
  displayName: "",
  pinnedNames: [],
  localClicks: {},
  density: "compact",
  homeSummary: null,
  commandMatches: [],
  activeCommandIndex: -1
};

const catalogArea = document.querySelector("#catalogArea");
const catalogTabs = document.querySelector("#catalogTabs");
const assistantToggle = document.querySelector("#assistantToggle");
const assistantClose = document.querySelector("#assistantClose");
const assistantPanel = document.querySelector("#assistantPanel");
const assistantResizeHandle = document.querySelector("#assistantResizeHandle");
const assistantHome = document.querySelector("#assistantHome");
const assistantInlineMount = document.querySelector("#assistantInlineMount");
const commandMatchPanel = document.querySelector("#commandMatchPanel");
const accountToggle = document.querySelector("#accountToggle");
const accountMenu = document.querySelector("#accountMenu");
const workspaceDate = document.querySelector("#workspaceDate");
const commandShortcutHint = document.querySelector("#commandShortcutHint");
const summaryRefreshBtn = document.querySelector("#summaryRefreshBtn");
const homeBentoGrid = document.querySelector("#homeBentoGrid");
const bentoWorkflowCard = document.querySelector("#bentoWorkflowCard");
const bentoWorkflowBadge = document.querySelector("#bentoWorkflowBadge");
const bentoWorkflowBody = document.querySelector("#bentoWorkflowBody");
const bentoWorkflowDetailBtn = document.querySelector("#bentoWorkflowDetailBtn");
const bentoWorkflowPortalLink = document.querySelector("#bentoWorkflowPortalLink");
const bentoMeetingCard = document.querySelector("#bentoMeetingCard");
const bentoMeetingBadge = document.querySelector("#bentoMeetingBadge");
const bentoMeetingBody = document.querySelector("#bentoMeetingBody");
const bentoExpenseCard = document.querySelector("#bentoExpenseCard");
const bentoExpenseBadge = document.querySelector("#bentoExpenseBadge");
const bentoExpenseBody = document.querySelector("#bentoExpenseBody");
const bentoQuickBadge = document.querySelector("#bentoQuickBadge");
const bentoQuickBody = document.querySelector("#bentoQuickBody");
const workflowDetailModal = document.querySelector("#workflowDetailModal");
const workflowModalBody = document.querySelector("#workflowModalBody");
const workflowModalClose = document.querySelector("#workflowModalClose");
const workflowModalRefreshBtn = document.querySelector("#workflowModalRefreshBtn");
const workflowModalPortalLink = document.querySelector("#workflowModalPortalLink");
const ASSISTANT_SIZE_STORAGE_KEY = "intelligence-hub.assistant-size.v1";
const PINNED_ENTRIES_STORAGE_PREFIX = "intelligence-hub.pinned.v1";
const LOCAL_CLICKS_STORAGE_PREFIX = "intelligence-hub.local-clicks.v1";
const CATALOG_DENSITY_STORAGE_KEY = "intelligence-hub.density.v1";

const SEARCH_ALIAS_KEYWORDS = {
  jd: ["金蝶", "erp", "星空"],
  erp: ["金蝶", "erp", "财务"],
  bx: ["报销", "发票", "通讯费"],
  fp: ["发票", "报销"],
  hy: ["会议", "日程", "希会"],
  yx: ["邮箱", "邮件"],
  yp: ["云盘", "网盘", "文件"],
  kq: ["考勤", "打卡", "人事", "薪人"],
  hr: ["人事", "考勤", "薪酬", "薪人"],
  sp: ["审批", "流程", "oa"],
  oa: ["办公", "审批", "云之家"],
  wx: ["微信"],
  dd: ["钉钉"],
  mcp: ["mcp", "接入", "助手"]
};

let dispatchAssistantPrompt = null;

function userPrefSuffix() {
  return encodeURIComponent(state.user || "anonymous");
}

function loadUserWorkbenchPrefs() {
  try {
    const rawPinned = JSON.parse(localStorage.getItem(`${PINNED_ENTRIES_STORAGE_PREFIX}:${userPrefSuffix()}`) || "[]");
    state.pinnedNames = Array.isArray(rawPinned) ? rawPinned.filter((name) => typeof name === "string" && name.trim()) : [];
  } catch {
    state.pinnedNames = [];
  }

  try {
    const rawClicks = JSON.parse(localStorage.getItem(`${LOCAL_CLICKS_STORAGE_PREFIX}:${userPrefSuffix()}`) || "{}");
    state.localClicks = rawClicks && typeof rawClicks === "object" && !Array.isArray(rawClicks) ? rawClicks : {};
  } catch {
    state.localClicks = {};
  }

  try {
    const storedDensity = localStorage.getItem(CATALOG_DENSITY_STORAGE_KEY);
    state.density = storedDensity === "comfortable" ? "comfortable" : "compact";
  } catch {
    state.density = "compact";
  }
}

function savePinnedNames() {
  try {
    localStorage.setItem(`${PINNED_ENTRIES_STORAGE_PREFIX}:${userPrefSuffix()}`, JSON.stringify(state.pinnedNames));
  } catch {}
}

function saveLocalClicks() {
  try {
    localStorage.setItem(`${LOCAL_CLICKS_STORAGE_PREFIX}:${userPrefSuffix()}`, JSON.stringify(state.localClicks));
  } catch {}
}

function saveDensityPref() {
  try {
    localStorage.setItem(CATALOG_DENSITY_STORAGE_KEY, state.density);
  } catch {}
}

// Directory counts use the parent. Search, pins and usage refer to each destination.
function entryItems(item) {
  if (item.type !== "group") return [item];
  if (!Array.isArray(item.links)) return [];
  return item.links.filter((link) => typeof link?.name === "string" && link.name.trim()
    && safeHttpUrl(link.url) !== "#").map((link) => ({
    name: link.name.trim(),
    url: safeHttpUrl(link.url),
    type: "website",
    icon: item.icon,
    description: item.name,
    tags: [...(item.tags || []), item.name, item.description || ""]
  }));
}

function flattenCatalogItems() {
  const flattened = [];
  state.catalog.forEach((section, sectionIndex) => {
    (section.items || []).flatMap(entryItems).forEach((item) => {
      flattened.push({
        item,
        sectionId: section.id,
        sectionTitle: section.title || "",
        toneClass: `tone-${sectionIndex % 5}`
      });
    });
  });
  return flattened;
}

function getValidPinnedEntries() {
  const byName = new Map();
  flattenCatalogItems().forEach((entry) => {
    if (!byName.has(entry.item.name)) byName.set(entry.item.name, entry);
  });
  return state.pinnedNames
    .map((name) => byName.get(name))
    .filter(Boolean);
}

function togglePinEntry(entryName) {
  if (!entryName) return;
  const index = state.pinnedNames.indexOf(entryName);
  if (index >= 0) {
    state.pinnedNames.splice(index, 1);
  } else {
    state.pinnedNames.unshift(entryName);
    if (state.pinnedNames.length > 24) state.pinnedNames = state.pinnedNames.slice(0, 24);
  }
  savePinnedNames();
  renderCatalogToolbar();
  renderBentoQuickCard();
  renderCatalog();
}

function recordLocalClick(entryName) {
  if (!entryName) return;
  state.localClicks[entryName] = (Number(state.localClicks[entryName]) || 0) + 1;
  saveLocalClicks();
  renderBentoQuickCard();
}

function renderWorkspaceHeader() {
  const now = new Date();
  const name = state.displayName || state.user;
  document.querySelector("#accountName").textContent = name || "访客";
  if (workspaceDate) {
    const weekdays = ["周日", "周一", "周二", "周三", "周四", "周五", "周六"];
    workspaceDate.textContent = `${now.getMonth() + 1}月${now.getDate()}日 ${weekdays[now.getDay()]}`;
  }
  if (commandShortcutHint) {
    const isMac = /Mac|iPhone|iPad|iPod/i.test(navigator.platform || navigator.userAgent || "");
    commandShortcutHint.textContent = isMac ? "⌘K" : "Ctrl K";
  }
}

function formatBillingPeriodLabel(period) {
  const matched = /^(\d{4})(\d{2})$/.exec(String(period || "").trim());
  return matched ? `${matched[1]}年${Number(matched[2])}月` : String(period || "");
}

function formatCurrencyValue(value) {
  const numeric = Number(value || 0);
  return Number.isInteger(numeric) ? String(numeric) : numeric.toFixed(2).replace(/\.?0+$/, "");
}

function setBadgeState(element, text, tone = "") {
  if (!element) return;
  element.textContent = text;
  element.classList.remove("is-ok", "is-warn", "is-muted");
  if (tone) element.classList.add(tone);
}

function renderBentoQuickCard() {
  if (!bentoQuickBody) return;
  const allEntries = flattenCatalogItems();
  const byName = new Map();
  allEntries.forEach((entry) => {
    if (!byName.has(entry.item.name)) byName.set(entry.item.name, entry);
  });

  const picked = [];
  const seen = new Set();
  const addByName = (name) => {
    if (!name || seen.has(name) || picked.length >= 4) return;
    const entry = byName.get(name);
    if (!entry) return;
    seen.add(name);
    picked.push(entry);
  };

  const pinnedEntries = getValidPinnedEntries();
  pinnedEntries.forEach((entry) => addByName(entry.item.name));

  Object.entries(state.localClicks)
    .sort((left, right) => Number(right[1]) - Number(left[1]))
    .forEach(([name]) => addByName(name));

  (state.homeSummary?.popularNames || []).forEach((name) => addByName(name));
  allEntries.forEach((entry) => addByName(entry.item.name));

  if (pinnedEntries.length > 0) {
    setBadgeState(bentoQuickBadge, `已固定 ${pinnedEntries.length} 项`, "is-ok");
  } else {
    setBadgeState(bentoQuickBadge, "常点推荐", "is-muted");
  }

  if (picked.length === 0) {
    bentoQuickBody.innerHTML = `<p class="bento-placeholder">悬停卡片右上角图钉可固定常用入口</p>`;
    return;
  }

  bentoQuickBody.innerHTML = picked.map(({ item }) => {
    const isExternal = ["h5", "website", "tool"].includes(item.type);
    const target = isExternal ? 'target="_blank" rel="noopener noreferrer"' : "";
    const iconName = getIcon(item.name, item.icon);
    const isImageIcon = iconName && (iconName.includes("/") || iconName.includes("."));
    const iconHtml = isImageIcon
      ? `<img src="${escapeAttribute(safeUrl(iconName))}" alt="">`
      : `<i data-lucide="${escapeAttribute(iconName)}"></i>`;
    return `
      <a class="bento-quick-tile" href="${escapeAttribute(safeUrl(item.url))}" ${target} data-track-name="${escapeAttribute(item.name)}" title="${escapeAttribute(item.description || item.name)}">
        <span class="bento-quick-tile-icon">${iconHtml}</span>
        <span class="bento-quick-tile-name">${escapeHtml(item.name)}</span>
      </a>
    `;
  }).join("");

  if (window.lucide) window.lucide.createIcons();
}

function formatWorkflowTime(raw, { includeYear = false } = {}) {
  const text = String(raw || "").trim();
  const match = text.match(/^(\d{4})-(\d{2})-(\d{2})[T\s](\d{2}:\d{2})/);
  if (!match) return text.slice(0, 16);
  return includeYear ? `${match[1]}-${match[2]}-${match[3]} ${match[4]}` : `${match[2]}-${match[3]} ${match[4]}`;
}

function resolveWorkflowPortalUrl() {
  const config = window.IntelligenceHubConfig || {};
  const configured = safeHttpUrl(config.workflowQueryUrl);
  return configured && configured !== "#" ? configured : "";
}

function renderWorkflowModalBody() {
  if (!workflowModalBody) return;
  const workflowData = state.homeSummary?.workflows;
  if (!state.homeSummary) {
    workflowModalBody.innerHTML = `<p class="bento-placeholder">正在加载金蝶审批流程…</p>`;
    return;
  }
  if (workflowData?.status === "ok") {
    const items = Array.isArray(workflowData.items) ? workflowData.items : [];
    if (items.length === 0) {
      workflowModalBody.innerHTML = `<p class="bento-placeholder">你当前没有正在审批中的金蝶流程。</p>`;
      return;
    }
    workflowModalBody.innerHTML = `
      <div class="workflow-modal-summary">共 ${escapeHtml(String(workflowData.count ?? items.length))}${workflowData.truncated ? "+" : ""} 条本人发起且正在审批的流程</div>
      <div class="workflow-modal-list">
        ${items.map((item) => {
          const title = item.processName || item.billNumber || "未命名流程";
          const node = item.currentNode || "审批中";
          const reviewer = item.reviewer || "待分配";
          const arrived = formatWorkflowTime(item.arrivedAt, { includeYear: true });
          const created = formatWorkflowTime(item.createdAt, { includeYear: true });
          return `
            <div class="workflow-modal-item">
              <div class="workflow-modal-item-head">
                <strong class="workflow-modal-item-title">${escapeHtml(title)}</strong>
                <span class="bento-badge is-warn">${escapeHtml(item.status || "审批中")}</span>
              </div>
              ${item.billNumber ? `<div class="workflow-modal-item-bill">单据编号：${escapeHtml(item.billNumber)}</div>` : ""}
              <div class="workflow-modal-item-meta">
                <span class="bento-sub-tag">${escapeHtml(node)}</span>
                <span class="workflow-reviewer">当前审核人：<strong>${escapeHtml(reviewer)}</strong></span>
              </div>
              <div class="workflow-modal-item-times">
                ${arrived ? `<span>到达当前节点：${escapeHtml(arrived)}</span>` : ""}
                ${created ? `<span>发起时间：${escapeHtml(created)}</span>` : ""}
              </div>
            </div>
          `;
        }).join("")}
      </div>
    `;
    return;
  }
  if (workflowData?.status === "forbidden") {
    workflowModalBody.innerHTML = `<p class="bento-placeholder">当前账号暂无审批进度查询权限。</p>`;
  } else if (workflowData?.status === "unauthenticated") {
    workflowModalBody.innerHTML = `<p class="bento-placeholder">登录后可查看本人提交的金蝶流程审批进度。</p>`;
  } else {
    workflowModalBody.innerHTML = `<p class="bento-placeholder">暂时无法获取金蝶审批进度，请稍后刷新重试。</p>`;
  }
}

function openWorkflowDetailModal() {
  if (!workflowDetailModal) return;
  const portalUrl = resolveWorkflowPortalUrl();
  if (workflowModalPortalLink) {
    workflowModalPortalLink.hidden = !portalUrl;
    if (portalUrl) workflowModalPortalLink.href = portalUrl;
  }
  renderWorkflowModalBody();
  workflowDetailModal.setAttribute("aria-hidden", "false");
}

function closeWorkflowDetailModal() {
  if (!workflowDetailModal) return;
  workflowDetailModal.setAttribute("aria-hidden", "true");
}

function renderHomeBento() {
  const config = window.IntelligenceHubConfig || {};
  const enabled = config.homeSummaryEnabled !== false;
  if (homeBentoGrid) homeBentoGrid.hidden = !enabled;
  if (!enabled) return;

  if (bentoWorkflowCard) bentoWorkflowCard.hidden = config.homeWorkflowCardEnabled === false;
  if (bentoMeetingCard) bentoMeetingCard.hidden = config.homeMeetingCardEnabled === false;
  if (bentoExpenseCard) bentoExpenseCard.hidden = config.homeExpenseCardEnabled === false;

  const summary = state.homeSummary;
  const workflowData = summary?.workflows;
  if (bentoWorkflowBody && config.homeWorkflowCardEnabled !== false) {
    const portalUrl = resolveWorkflowPortalUrl();
    if (bentoWorkflowPortalLink) {
      bentoWorkflowPortalLink.hidden = !portalUrl;
      if (portalUrl) bentoWorkflowPortalLink.href = portalUrl;
    }
    if (!summary) {
      setBadgeState(bentoWorkflowBadge, "加载中", "is-muted");
      bentoWorkflowBody.innerHTML = `<p class="bento-placeholder">正在查询本人提交的审批流程…</p>`;
      if (bentoWorkflowDetailBtn) bentoWorkflowDetailBtn.textContent = "审批明细";
    } else if (workflowData?.status === "ok") {
      const items = Array.isArray(workflowData.items) ? workflowData.items : [];
      const totalCount = Number(workflowData.count ?? items.length);
      const countSuffix = workflowData.truncated ? "+" : "";
      if (items.length > 0) {
        setBadgeState(bentoWorkflowBadge, `${totalCount}${countSuffix} 条审批中`, "is-warn");
        const first = items[0];
        const title = first.processName || first.billNumber || "审批流程";
        const node = first.currentNode || "审批中";
        const reviewer = first.reviewer || "待分配";
        const shortTime = formatWorkflowTime(first.arrivedAt || first.createdAt);
        const tooltip = [title, first.billNumber, node, `审核人：${reviewer}`].filter(Boolean).join(" · ");
        const moreCount = Math.max(0, totalCount - 1);
        bentoWorkflowBody.innerHTML = `
          <button class="workflow-item" type="button" data-quick-action="workflow-detail" title="${escapeAttribute(tooltip)}">
            <span class="workflow-item-head">
              <strong class="workflow-item-name">${escapeHtml(title)}</strong>
              ${shortTime ? `<span class="workflow-item-time">${escapeHtml(shortTime)}</span>` : ""}
            </span>
            <span class="workflow-item-meta">
              <span class="bento-sub-tag workflow-node-tag">${escapeHtml(node)}</span>
              <span class="workflow-reviewer">审核人：<strong>${escapeHtml(reviewer)}</strong></span>
            </span>
          </button>
          ${moreCount > 0 ? `<p class="bento-sub-line">另有 ${escapeHtml(String(moreCount))}${countSuffix} 条审批中，点击查看全部</p>` : ""}
        `;
        if (bentoWorkflowDetailBtn) {
          bentoWorkflowDetailBtn.textContent = totalCount > 1 ? `全部 (${totalCount}${countSuffix})` : "审批明细";
        }
      } else {
        setBadgeState(bentoWorkflowBadge, "无在审", "is-ok");
        bentoWorkflowBody.innerHTML = `
          <p class="bento-primary-line">暂无正在审批的流程</p>
          <p class="bento-sub-line">本人提交的在审流程会展示当前节点与审核人</p>
        `;
        if (bentoWorkflowDetailBtn) bentoWorkflowDetailBtn.textContent = "审批明细";
      }
    } else if (workflowData?.status === "forbidden") {
      setBadgeState(bentoWorkflowBadge, "无权限", "is-muted");
      bentoWorkflowBody.innerHTML = `<p class="bento-placeholder">当前账号暂无审批进度查询权限。</p>`;
      if (bentoWorkflowDetailBtn) bentoWorkflowDetailBtn.textContent = "审批明细";
    } else if (workflowData?.status === "unauthenticated") {
      setBadgeState(bentoWorkflowBadge, "待登录", "is-muted");
      bentoWorkflowBody.innerHTML = `<p class="bento-placeholder">登录后可查看本人提交的审批进度。</p>`;
      if (bentoWorkflowDetailBtn) bentoWorkflowDetailBtn.textContent = "审批明细";
    } else {
      setBadgeState(bentoWorkflowBadge, "暂不可用", "is-muted");
      bentoWorkflowBody.innerHTML = `<p class="bento-placeholder">暂时无法获取金蝶审批进度，可稍后刷新重试。</p>`;
      if (bentoWorkflowDetailBtn) bentoWorkflowDetailBtn.textContent = "审批明细";
    }
    if (workflowDetailModal?.getAttribute("aria-hidden") === "false") {
      renderWorkflowModalBody();
    }
  }

  const meetingData = summary?.meetings;
  if (bentoMeetingBody && config.homeMeetingCardEnabled !== false) {
    if (!summary) {
      setBadgeState(bentoMeetingBadge, "加载中", "is-muted");
      bentoMeetingBody.innerHTML = `<p class="bento-placeholder">正在同步今天的会议安排…</p>`;
    } else if (meetingData?.status === "ok") {
      if (meetingData.nextMeeting) {
        const nextItem = meetingData.nextMeeting;
        const timeText = nextItem.start && nextItem.end ? `${nextItem.start}-${nextItem.end}` : nextItem.start || "今天";
        setBadgeState(bentoMeetingBadge, `${meetingData.upcomingCount} 场待开`, "is-ok");
        const moreCount = Math.max(0, Number(meetingData.upcomingCount || 0) - 1);
        bentoMeetingBody.innerHTML = `
          <p class="bento-primary-line" title="${escapeAttribute(nextItem.title)}">${escapeHtml(timeText)} · ${escapeHtml(nextItem.title)}</p>
          <p class="bento-sub-line">
            ${nextItem.roomName ? `<span class="bento-sub-tag">${escapeHtml(nextItem.roomName)}</span>` : ""}
            <span>${moreCount > 0 ? `今日后续还有 ${moreCount} 场` : `今日共 ${meetingData.totalCount} 场会议`}</span>
          </p>
        `;
      } else if (Number(meetingData.totalCount || 0) > 0) {
        setBadgeState(bentoMeetingBadge, "已结束", "is-muted");
        bentoMeetingBody.innerHTML = `
          <p class="bento-primary-line">今日 ${meetingData.totalCount} 场会议已全部结束</p>
          <p class="bento-sub-line">可随时查询空闲会议室或预约后续会议</p>
        `;
      } else {
        setBadgeState(bentoMeetingBadge, "今日空闲", "is-ok");
        bentoMeetingBody.innerHTML = `
          <p class="bento-primary-line">今天暂无会议安排</p>
          <p class="bento-sub-line">需要开会时可直接点击下方快速约会</p>
        `;
      }
    } else {
      setBadgeState(bentoMeetingBadge, "快捷入口", "is-muted");
      bentoMeetingBody.innerHTML = `
        <p class="bento-primary-line">随时查询日程与空闲会议室</p>
        <p class="bento-sub-line">支持按日期、会议室或参会人员查询</p>
      `;
    }
  }

  const expenseData = summary?.expense;
  if (bentoExpenseBody && config.homeExpenseCardEnabled !== false) {
    if (!summary) {
      setBadgeState(bentoExpenseBadge, "加载中", "is-muted");
      bentoExpenseBody.innerHTML = `<p class="bento-placeholder">正在查询前三个月的报销记录…</p>`;
    } else if (expenseData?.status === "ok" && Array.isArray(expenseData.previousMonths)) {
      setBadgeState(bentoExpenseBadge, "前三个账期");
      bentoExpenseBody.innerHTML = expenseData.previousMonths.map((month) => {
        let detail = "暂无已确认记录";
        if (month.hasSharedPeriod) {
          detail = "含跨月报销，详见历史记录";
        } else if (month.invoiceCount > 0) {
          detail = `${month.invoiceCount} 张 · 实报 ¥${formatCurrencyValue(month.reimbursedAmount)}`;
        }
        return `<p class="expense-period-row"><strong>${escapeHtml(formatBillingPeriodLabel(month.period))}</strong><span>${escapeHtml(detail)}</span></p>`;
      }).join("");
    } else {
      setBadgeState(bentoExpenseBadge, "前三个账期", "is-muted");
      bentoExpenseBody.innerHTML = `<p class="bento-placeholder">暂时无法获取报销记录。</p>`;
    }
  }

  renderBentoQuickCard();
}

async function loadHomeSummary({ forceRefresh = false } = {}) {
  const config = window.IntelligenceHubConfig || {};
  if (config.homeSummaryEnabled === false) {
    if (homeBentoGrid) homeBentoGrid.hidden = true;
    return;
  }
  if (summaryRefreshBtn) summaryRefreshBtn.classList.add("is-loading");
  try {
    const url = forceRefresh ? "/api/home-summary?refresh=1" : "/api/home-summary";
    const response = await fetch(url, { cache: "no-store" });
    if (response.ok) {
      const data = await response.json();
      state.homeSummary = data;
      if (data.displayName) {
        state.displayName = data.displayName;
        renderWorkspaceHeader();
      }
      renderHomeBento();
    } else if (!state.homeSummary) {
      state.homeSummary = { workflows: { status: "unavailable" }, meetings: { status: "unavailable" }, expense: { status: "unavailable" }, popularNames: [] };
      renderHomeBento();
    }
  } catch {
    if (!state.homeSummary) {
      state.homeSummary = { workflows: { status: "unavailable" }, meetings: { status: "unavailable" }, expense: { status: "unavailable" }, popularNames: [] };
      renderHomeBento();
    }
  } finally {
    if (summaryRefreshBtn) summaryRefreshBtn.classList.remove("is-loading");
  }
}

function findCatalogMatches(rawQuery) {
  const normalized = String(rawQuery || "").trim().toLowerCase();
  if (!normalized || normalized.length > 40) return [];
  const aliasTerms = SEARCH_ALIAS_KEYWORDS[normalized] || [];
  const matches = [];

  flattenCatalogItems().forEach((entry) => {
    const item = entry.item;
    const nameLower = String(item.name || "").toLowerCase();
    const descLower = String(item.description || "").toLowerCase();
    const sectionLower = String(entry.sectionTitle || "").toLowerCase();
    const tagsLower = Array.isArray(item.tags) ? item.tags.join(" ").toLowerCase() : "";
    const combined = `${nameLower} ${descLower} ${sectionLower} ${tagsLower}`;

    let score = 0;
    if (nameLower === normalized) score = 120;
    else if (nameLower.startsWith(normalized)) score = 95;
    else if (nameLower.includes(normalized)) score = 80;
    else if (tagsLower.includes(normalized)) score = 60;
    else if (descLower.includes(normalized) || sectionLower.includes(normalized)) score = 40;
    else if (aliasTerms.some((term) => combined.includes(term))) score = 70;

    if (score > 0) {
      score += Math.min(15, Number(state.localClicks[item.name] || 0));
      if (state.pinnedNames.includes(item.name)) score += 10;
      matches.push({ ...entry, score });
    }
  });

  return matches.sort((left, right) => right.score - left.score).slice(0, 6);
}

function hideCommandMatches() {
  state.commandMatches = [];
  state.activeCommandIndex = -1;
  if (commandMatchPanel) {
    commandMatchPanel.hidden = true;
    commandMatchPanel.innerHTML = "";
  }
}

function renderCommandMatches(rawQuery) {
  if (!commandMatchPanel) return;
  if (assistantPanel?.classList.contains("is-expanded") || assistantPanel?.classList.contains("is-floating")) {
    hideCommandMatches();
    return;
  }
  const matches = findCatalogMatches(rawQuery);
  state.commandMatches = matches;
  state.activeCommandIndex = -1;

  if (matches.length === 0) {
    hideCommandMatches();
    return;
  }

  commandMatchPanel.innerHTML = `
    <div class="command-match-list">
      ${matches.map((entry, index) => {
        const item = entry.item;
        const isExternal = ["h5", "website", "tool"].includes(item.type);
        const target = isExternal ? 'target="_blank" rel="noopener noreferrer"' : "";
        const iconName = getIcon(item.name, item.icon);
        const isImageIcon = iconName && (iconName.includes("/") || iconName.includes("."));
        const iconHtml = isImageIcon
          ? `<img src="${escapeAttribute(safeUrl(iconName))}" alt="">`
          : `<i data-lucide="${escapeAttribute(iconName)}"></i>`;
        return `
          <a class="command-match-item ${index === state.activeCommandIndex ? "is-active" : ""}" data-command-index="${index}" data-track-name="${escapeAttribute(item.name)}" href="${escapeAttribute(safeUrl(item.url))}" ${target}>
            <span class="command-match-icon">${iconHtml}</span>
            <span class="command-match-main">
              <div class="command-match-title">${escapeHtml(item.name)}</div>
              ${item.description ? `<div class="command-match-desc">${escapeHtml(item.description)}</div>` : ""}
            </span>
            <span class="command-match-section">${escapeHtml(entry.sectionTitle)}</span>
          </a>
        `;
      }).join("")}
    </div>
    <div class="command-match-foot">
      <span>找到 ${matches.length} 个匹配入口</span>
      <span>↑↓ 选择直达 · 回车问助手</span>
    </div>
  `;
  commandMatchPanel.hidden = false;
  if (window.lucide) window.lucide.createIcons();
}

function updateActiveCommandHighlight() {
  if (!commandMatchPanel) return;
  commandMatchPanel.querySelectorAll(".command-match-item").forEach((element, index) => {
    element.classList.toggle("is-active", index === state.activeCommandIndex);
  });
}

function focusCommandInput(prefillText = "") {
  if (assistantPanel?.classList.contains("is-floating")) {
    dockAssistantInline(false);
  }
  const inputEl = document.getElementById("assistantInput");
  if (!inputEl) return;
  if (prefillText) {
    inputEl.value = prefillText;
    inputEl.style.height = "auto";
    inputEl.style.height = `${inputEl.scrollHeight}px`;
  }
  assistantHome?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  inputEl.focus();
  inputEl.setSelectionRange(inputEl.value.length, inputEl.value.length);
}

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    "\"": "&quot;",
    "'": "&#39;"
  }[char]));
}

function escapeAttribute(value) {
  return escapeHtml(value).replace(/`/g, "&#96;");
}

function safeUrl(value) {
  const url = String(value || "").trim();
  if (!url) return "#";
  const schemeMatch = url.match(/^([a-z][a-z0-9+.-]*):/i);
  if (schemeMatch) {
    const scheme = schemeMatch[1].toLowerCase();
    return ["javascript", "data", "vbscript", "file", "blob"].includes(scheme) ? "#" : url;
  }
  if (/^(\/|\.\/|\.\.\/|data\/icons\/|assets\/)/.test(url)) return url;
  return "#";
}

function safeHttpUrl(value) {
  const url = String(value || "").trim();
  return /^https?:\/\//i.test(url) ? url : "#";
}

function renderActions(item) {
  const actions = Array.isArray(item.actions) ? item.actions : [];
  if (actions.length === 0) return "";

  return `
    <span class="card-actions">
      ${actions.map((action) => `
        <a class="card-action-link" href="${escapeAttribute(safeUrl(action.url))}" data-track-name="${escapeAttribute(action.trackName || action.label || item.name)}" ${action.download ? "download" : ""}>
          ${action.icon ? `<i data-lucide="${escapeAttribute(action.icon)}"></i>` : ""}
          <span>${escapeHtml(action.label)}</span>
        </a>
        ${action.note ? `
          <span class="card-action-note" title="${escapeAttribute(action.note)}" aria-label="${escapeAttribute(action.note)}" role="img">
            <i data-lucide="circle-alert"></i>
          </span>
        ` : ""}
      `).join("")}
    </span>
  `;
}

function applyBranding() {
  const c = window.IntelligenceHubConfig || {};
  const setText = (sel, val) => { const el = document.querySelector(sel); if (el && val) el.textContent = val; };
  if (c.siteTitle) document.title = c.siteTitle;
  setText(".brand-name", c.brandName);
  if (c.brandSubtitle !== c.brandName) setText(".brand-subtitle", c.brandSubtitle);
  if (c.assistantName) {
    setText(".assistant-message-system .assistant-message-content", `你好！我是${c.assistantName}，有什么我可以帮您的吗？`);
  }
  if (c.poweredBy) setText(".assistant-footer", `POWERED BY ${c.poweredBy}`);

  const photoWrap = document.querySelector(".daily-photo-display");
  const photoImg = photoWrap && photoWrap.querySelector("img");
  const photoUrl = c.dailyPhotoEnabled === true ? safeUrl(c.dailyPhotoUrl) : "#";
  if (photoImg && photoUrl !== "#") {
    photoImg.src = photoUrl;
    photoWrap.hidden = false;
  }
}

async function bootstrap() {
  await loadConfigs();
  applyBranding();
  renderWorkspaceHeader();
  dockAssistantInline(false);
  const response = await fetch("./data/catalog.json", { cache: "no-store" });
  const data = await response.json();
  state.catalog = data.sections;
  
  try {
    const authRes = await fetch("/api/check-auth", { cache: "no-store" });
    if (authRes.ok) {
      const authData = await authRes.json();
      state.user = authData.user || "";
      if (authData.authenticated === true) {
        accountToggle.disabled = false;
        accountToggle.setAttribute("aria-expanded", "false");
      }
      renderWorkspaceHeader();
    }
  } catch(e) {}

  loadUserWorkbenchPrefs();
  syncDensityButtons();
  renderCatalogToolbar();
  renderHomeBento();
  renderCatalog();
  renderAssistant();
  initAssistantResize();
  initPhotoViewer();
  registerServiceWorker();
  trackEvent("pageview");
  loadHomeSummary();
}

async function trackEvent(type, target) {
  console.log(`[App] Tracking event: ${type} - ${target}`);
  try {
    fetch("/api/track", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type, target }),
      keepalive: true
    });
  } catch (err) {
    console.error("[App] Tracking error:", err);
  }
}
window.trackEvent = trackEvent;

function initPhotoViewer() {
  const photoDisplay = document.querySelector(".daily-photo-display:not([hidden])");
  const viewer = document.querySelector("#photoViewer");
  const viewerImg = document.querySelector("#photoViewerImg");
  const viewerClose = document.querySelector("#photoViewerClose");
  const viewerOverlay = document.querySelector("#photoViewerOverlay");

  if (!photoDisplay || !viewer || !viewerImg) return;

  const openViewer = () => {
    // 使用预览图地址
    viewerImg.src = photoDisplay.querySelector("img").src;
    viewer.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden"; // 禁止滚动
  };

  const closeViewer = () => {
    viewer.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
    // 延迟清空 src 避免下次打开闪烁旧图
    setTimeout(() => {
      if (viewer.getAttribute("aria-hidden") === "true") {
        viewerImg.src = "";
      }
    }, 300);
  };

  photoDisplay.addEventListener("click", openViewer);
  viewerClose.addEventListener("click", closeViewer);
  viewerOverlay.addEventListener("click", closeViewer);

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && viewer.getAttribute("aria-hidden") === "false") {
      closeViewer();
    }
  });
}

async function loadConfigs() {
  const load = (src) => new Promise((resolve) => {
    const script = document.createElement("script");
    script.src = `${src}?t=${Date.now()}`;
    script.onload = resolve;
    script.onerror = resolve;
    document.head.append(script);
  });

  await load("./config.js");
  await load("./config.local.js");
}

function selectCatalogSection(sectionId) {
  state.activeSection = sectionId || "all";
  renderCatalogToolbar();
  renderCatalog();
}

function renderCatalogToolbar() {
  if (!catalogTabs) return;
  const total = state.catalog.reduce((sum, section) => sum + section.items.length, 0);
  const pinnedCount = getValidPinnedEntries().length;
  const tabs = [
    { id: "all", title: "全部", count: total },
    { id: "pinned", title: "我的固定", count: pinnedCount },
    ...state.catalog.map((section) => ({
      id: section.id,
      title: section.title,
      count: section.items.length
    }))
  ];

  catalogTabs.innerHTML = tabs.map((tab) => `
    <button class="catalog-tab ${tab.id === state.activeSection ? "active" : ""}" type="button" aria-pressed="${tab.id === state.activeSection}" data-section="${escapeAttribute(tab.id)}">
      <span>${escapeHtml(tab.title)}</span>
      <span class="catalog-tab-count">${tab.count}</span>
    </button>
  `).join("");

  catalogTabs.querySelectorAll(".catalog-tab").forEach((button) => {
    button.addEventListener("click", () => {
      selectCatalogSection(button.dataset.section);
      catalogTabs.querySelector(".active")?.focus({ preventScroll: true });
    });
  });
}

function syncDensityButtons() {
  document.querySelectorAll(".density-btn").forEach((button) => {
    button.classList.toggle("active", button.dataset.density === state.density);
  });
  catalogArea?.classList.toggle("is-comfortable", state.density === "comfortable");
}

function renderCatalog() {
  catalogArea.classList.toggle("is-comfortable", state.density === "comfortable");

  if (state.activeSection === "pinned") {
    const pinnedEntries = getValidPinnedEntries();
    if (pinnedEntries.length === 0) {
      catalogArea.innerHTML = `<div class="empty-state">还没有固定的入口。点击卡片或入口旁的图钉即可加入「我的固定」。</div>`;
      return;
    }
    catalogArea.innerHTML = `
      <section class="catalog-section" id="section-pinned">
        <div class="section-heading">
          <div>
            <h2>我的固定</h2>
            <p>你手动置顶的高频入口，也会同步显示在上方「我的常用」卡片中。</p>
          </div>
          <span class="status-text">${pinnedEntries.length} 项</span>
        </div>
        <div class="item-grid">
          ${pinnedEntries.map((entry) => renderCard(entry.item, entry.toneClass)).join("")}
        </div>
      </section>
    `;
    if (window.lucide) window.lucide.createIcons();
    return;
  }

  const filteredSections = state.catalog
    .map((section, index) => ({ ...section, toneClass: `tone-${index % 5}` }))
    .filter((section) => state.activeSection === "all" || section.id === state.activeSection)
    .filter((section) => section.items.length > 0);

  if (filteredSections.length === 0) {
    catalogArea.innerHTML = `<div class="empty-state">未找到匹配的入口，请调整关键词或分类。</div>`;
    return;
  }

  catalogArea.innerHTML = filteredSections.map((section) => `
    <section class="catalog-section" id="section-${escapeAttribute(section.id)}">
      <div class="section-heading">
        <div>
          <h2>${escapeHtml(section.title)}</h2>
          ${section.description ? `<p>${escapeHtml(section.description)}</p>` : ""}
        </div>
        <span class="status-text">${section.items.length} 项</span>
      </div>
      <div class="item-grid">
        ${section.items.map((item) => renderCard(item, section.toneClass)).join("")}
      </div>
    </section>
  `).join("");
  
  // 初始化 Lucide 图标
  if (window.lucide) {
    window.lucide.createIcons();
  }
}


function renderGroupCard(item, toneClass, iconHtml) {
  const links = entryItems(item).map((entry) => {
    const name = escapeAttribute(entry.name);
    const pinned = state.pinnedNames.includes(entry.name);
    const label = pinned ? "取消固定" : "固定到我的常用";
    return `
      <div class="group-choice">
        <a href="${escapeAttribute(entry.url)}" target="_blank" rel="noopener noreferrer" data-track-name="${name}">
          ${escapeHtml(entry.name)}<span aria-hidden="true">↗</span>
        </a>
        <button type="button" class="group-pin" data-pin-name="${name}" aria-pressed="${pinned}"
          title="${label}" aria-label="${label} ${name}">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m14 3 7 7-3 1-4 4-1 5-9-9 5-1 4-4zM8.5 15.5 3 21"/></svg>
        </button>
      </div>`;
  }).join("");
  return `
    <article class="hub-resource-card group-card ${escapeAttribute(toneClass)}">
      <div class="card-icon">${iconHtml}</div>
      <h3>${escapeHtml(item.name)}</h3>
      <div class="group-choices">${links || "暂无可用入口"}</div>
    </article>`;
}

function renderCard(item, toneClass = "tone-0") {
  const isExternal = ["h5", "website", "tool"].includes(item.type);
  const target = isExternal ? 'target="_blank" rel="noopener noreferrer"' : "";
  const iconName = getIcon(item.name, item.icon);
  const isPinned = state.pinnedNames.includes(item.name);
  
  // 判断是 Lucide 图标还是图片路径
  const isImageIcon = iconName && (iconName.includes("/") || iconName.includes("."));
  const iconHtml = isImageIcon 
    ? `<img src="${escapeAttribute(safeUrl(iconName))}" alt="" style="width: 24px; height: 24px; object-fit: contain;">`
    : `<i data-lucide="${escapeAttribute(iconName)}"></i>`;
  if (item.type === "group") return renderGroupCard(item, toneClass, iconHtml);
  const itemName = escapeHtml(item.name);
  const itemDescription = escapeHtml(item.description);
  const actionsHtml = renderActions(item);
  const detailHtml = item.description
    ? `<p title="${escapeAttribute(item.description)}">${itemDescription}</p>${actionsHtml}`
    : actionsHtml;
  const itemUrl = escapeAttribute(safeUrl(item.url));

  return `
    <article class="hub-resource-card ${escapeAttribute(toneClass)}">
      <a class="resource-card-link" href="${itemUrl}" ${target} data-track-name="${escapeAttribute(item.name)}" aria-label="${escapeAttribute(item.name)}" title="${escapeAttribute(item.description || item.name)}"></a>
      <button class="card-pin-btn ${isPinned ? "is-pinned" : ""}" type="button" data-pin-name="${escapeAttribute(item.name)}" aria-label="${isPinned ? "取消固定" : "固定到我的常用"}" title="${isPinned ? "取消固定" : "固定到我的常用"}">
        <i data-lucide="pin"></i>
      </button>
      <div class="card-icon">
        ${iconHtml}
      </div>
      <div class="card-content">
        <div class="card-top">
          <h3>${itemName}</h3>
        </div>
        ${detailHtml}
      </div>
    </article>
  `;
}

let chatConversationId = "";

const CHAT_HISTORY_LEGACY_STORAGE_PREFIX = "intelligence-hub.chat.v1";
const CHAT_SESSIONS_STORAGE_PREFIX = "intelligence-hub.chat.v2";
const CHAT_HISTORY_MAX_MESSAGES = 80;
const CHAT_HISTORY_MAX_CHARS = 600000;
const CHAT_SESSIONS_MAX = 30;

const MEETING_UI_START = "[CHENCY_MEETING_UI]";
const MEETING_UI_END = "[/CHENCY_MEETING_UI]";
const EXPENSE_UI_START = "[CHENCY_EXPENSE_UI]";
const EXPENSE_UI_END = "[/CHENCY_EXPENSE_UI]";
const CITATIONS_UI_START = "[CHENCY_CITATIONS_UI]";
const CITATIONS_UI_END = "[/CHENCY_CITATIONS_UI]";
const PENDING_BOOKING_UI_TYPES = new Set(["booking_needs_info", "booking_conflict"]);

function stripThinkingContent(value, complete = false) {
  let text = String(value || "");
  text = text.replace(/<think\b[^>]*>[\s\S]*?<\/think>/gi, "");

  const unfinishedThink = /<think\b[^>]*>/i.exec(text);
  if (unfinishedThink) {
    text = text.slice(0, unfinishedThink.index);
  } else {
    const possibleTag = text.trim();
    if (possibleTag && "<think>".startsWith(possibleTag.toLowerCase())) return "";
  }

  if (complete) text = text.replace(/<\/?think\b[^>]*>/gi, "");
  return text.replace(/^\s+/, "");
}

function invoiceConfirmationQuery(text, history, context = {}) {
  if (context.hasFiles || context.meetingAction) return text;
  const normalized = String(text || "").trim().replace(/[。.!！\s]+$/, "");
  if (/^(确认报销|提交报销)$/.test(normalized)) return "确认报销";
  if (!/^(确认|确定|确认无误)$/.test(normalized)) return text;
  for (let index = history.length - 1; index >= 0; index -= 1) {
    if (history[index]?.role !== "system") continue;
    const reply = stripThinkingContent(history[index].text, true);
    if (/已确认提交报销|这张发票已提交报销|已放弃本次报销/.test(reply)) return text;
    if (/初步校验通过/.test(reply) && /发票号[：:]/.test(reply)) return "确认报销";
  }
  return text;
}

function assistantStreamError(eventName, data) {
  if (eventName === "error") return data;
  if (eventName === "workflow_finished" && data.data?.status === "failed") {
    return { code: "workflow_failed", message: data.data.error || "工作流处理失败" };
  }
  return null;
}

function assistantErrorMessage(data) {
  const code = String(data?.code || "").toLowerCase();
  const rawMessage = String(data?.message || "").trim();
  if (/Invalid serial index/i.test(rawMessage)) {
    return "犇犇助手未能处理上传的附件，请联系管理员。";
  }
  if (/model\s+.+\s+not\s+exist/i.test(rawMessage)) {
    return "犇犇助手暂时无法回复：AI 模型配置异常，请联系管理员。";
  }
  if (/quota|rate\s*limit|insufficient/i.test(rawMessage)) {
    return "犇犇助手暂时无法回复：AI 服务额度或频率受限，请稍后再试。";
  }
  if (/timeout|terminated|network|connection|fetch/i.test(`${code} ${rawMessage}`)) {
    return "犇犇助手暂时无法连接服务，请稍后再试。";
  }
  if (code === "workflow_failed") {
    return "犇犇助手处理失败，请联系管理员。";
  }
  return "犇犇助手暂时无法回复，请稍后再试。";
}

function findInvoiceDecisionPayload(value, depth = 0) {
  if (value == null || depth > 6) return null;
  if (typeof value === "string") {
    try {
      return findInvoiceDecisionPayload(JSON.parse(value), depth + 1);
    } catch (error) {
      return null;
    }
  }
  if (typeof value === "object") {
    if (["ok", "error"].includes(value.status) && typeof value.message === "string"
      && (value.status !== "ok" || (Number.isInteger(value.invoice_id) && value.invoice_id > 0))) {
      return value;
    }
    for (const item of Object.values(value)) {
      const found = findInvoiceDecisionPayload(item, depth + 1);
      if (found) return found;
    }
  }
  return null;
}

function normalizeCitationResources(resources) {
  if (!Array.isArray(resources)) return [];
  const seen = new Set();
  return resources.reduce((result, resource, index) => {
    if (!resource || typeof resource !== "object" || result.length >= 8) return result;
    const documentName = String(resource.documentName || resource.document_name || "").trim();
    const datasetName = String(resource.datasetName || resource.dataset_name || "").trim();
    const content = String(resource.content || "").trim().slice(0, 1600);
    const key = String(resource.segmentId || resource.segment_id || resource.documentId || resource.document_id || `${documentName}\n${content}`);
    if (!key || seen.has(key)) return result;
    seen.add(key);
    result.push({
      position: Number(resource.position) || index + 1,
      datasetName,
      documentName: documentName || `参考资料 ${index + 1}`,
      content,
      score: Number.isFinite(Number(resource.score)) ? Number(resource.score) : null,
    });
    return result;
  }, []);
}

function parseCitationsReply(text) {
  const source = String(text || "");
  const start = source.lastIndexOf(CITATIONS_UI_START);
  if (start === -1) return { cleanText: source, resources: [] };
  const end = source.indexOf(CITATIONS_UI_END, start + CITATIONS_UI_START.length);
  if (end === -1) return { cleanText: source.slice(0, start).trim(), resources: [] };
  try {
    const raw = source.slice(start + CITATIONS_UI_START.length, end).trim();
    const payload = JSON.parse(raw);
    const cleanText = `${source.slice(0, start)}${source.slice(end + CITATIONS_UI_END.length)}`.trim();
    return payload?.schema === "chency.citations.v1"
      ? { cleanText, resources: normalizeCitationResources(payload.resources) }
      : { cleanText: source, resources: [] };
  } catch (error) {
    console.warn("[Citations UI] invalid payload", error);
    return { cleanText: source, resources: [] };
  }
}

function renderCitations(resources) {
  const items = normalizeCitationResources(resources);
  if (!items.length) return "";
  return `
    <section class="assistant-citations" aria-label="引用来源">
      <header class="assistant-citations-header">
        <span>引用来源</span>
        <small>${items.length} 份资料</small>
      </header>
      <div class="assistant-citation-list">
        ${items.map((item) => `
          <details class="assistant-citation-item">
            <summary>
              <span class="assistant-citation-icon" aria-hidden="true"><i data-lucide="file-text"></i></span>
              <span class="assistant-citation-title">
                <strong>${escapeHtml(item.documentName)}</strong>
                ${item.datasetName ? `<small>${escapeHtml(item.datasetName)}</small>` : ""}
              </span>
              <span class="assistant-citation-chevron" aria-hidden="true"></span>
            </summary>
            ${item.content ? `<div class="assistant-citation-excerpt"><p>${escapeHtml(item.content).replace(/\n/g, "<br>")}</p></div>` : ""}
          </details>
        `).join("")}
      </div>
    </section>
  `;
}

function startsNewIntentDuringPendingBooking(text) {
  const value = String(text || "").trim();
  const switchesOperation = /(查询|查一下|查看|有哪些会议|我的会议|取消会议|退订|删除会议|报销|发票)/.test(value);
  const startsSeparateBooking = /(?:另外|另行|再|重新|新建|新增|另一个|第二个|新的一场).{0,12}(?:预定|预订|预约|安排|订会议|开会|会议室)/.test(value);
  return switchesOperation || startsSeparateBooking;
}

function parseMeetingUiReply(text) {
  const source = String(text || "");
  const start = source.lastIndexOf(MEETING_UI_START);
  if (start === -1) return { cleanText: source, ui: null };
  const end = source.indexOf(MEETING_UI_END, start + MEETING_UI_START.length);
  const cleanText = source.slice(0, start).trim();
  if (end === -1) return { cleanText, ui: null };
  try {
    const raw = source.slice(start + MEETING_UI_START.length, end).trim();
    const ui = JSON.parse(raw);
    return ui && ui.schema === "chency.meeting.v1" ? { cleanText, ui } : { cleanText: source, ui: null };
  } catch (error) {
    console.warn("[Meeting UI] invalid payload", error);
    return { cleanText: source, ui: null };
  }
}

function findMeetingUiPayload(value, depth = 0) {
  if (value == null || depth > 6) return null;
  if (typeof value === "string") {
    const markedPayload = parseMeetingUiReply(value).ui;
    if (markedPayload) return markedPayload;
    try {
      return findMeetingUiPayload(JSON.parse(value), depth + 1);
    } catch (error) {
      return null;
    }
  }
  if (Array.isArray(value)) {
    for (const item of value) {
      const found = findMeetingUiPayload(item, depth + 1);
      if (found) return found;
    }
    return null;
  }
  if (typeof value === "object") {
    if (value.schema === "chency.meeting.v1") return value;
    for (const item of Object.values(value)) {
      const found = findMeetingUiPayload(item, depth + 1);
      if (found) return found;
    }
  }
  return null;
}

function parseExpenseUiReply(text) {
  const source = String(text || "");
  const start = source.lastIndexOf(EXPENSE_UI_START);
  if (start === -1) return { cleanText: source, ui: null };
  const end = source.indexOf(EXPENSE_UI_END, start + EXPENSE_UI_START.length);
  const cleanText = source.slice(0, start).trim();
  if (end === -1) return { cleanText, ui: null };
  try {
    const raw = source.slice(start + EXPENSE_UI_START.length, end).trim();
    const ui = JSON.parse(raw);
    return ui && ui.schema === "chency.expense.v1" ? { cleanText, ui } : { cleanText: source, ui: null };
  } catch (error) {
    console.warn("[Expense UI] invalid payload", error);
    return { cleanText: source, ui: null };
  }
}

function findExpenseUiPayload(value, depth = 0) {
  if (value == null || depth > 6) return null;
  if (typeof value === "string") {
    const markedPayload = parseExpenseUiReply(value).ui;
    if (markedPayload) return markedPayload;
    try {
      return findExpenseUiPayload(JSON.parse(value), depth + 1);
    } catch (error) {
      return null;
    }
  }
  if (Array.isArray(value)) {
    for (const item of value) {
      const found = findExpenseUiPayload(item, depth + 1);
      if (found) return found;
    }
    return null;
  }
  if (typeof value === "object") {
    if (value.schema === "chency.expense.v1") return value;
    for (const item of Object.values(value)) {
      const found = findExpenseUiPayload(item, depth + 1);
      if (found) return found;
    }
  }
  return null;
}

function isoLocalDate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function addLocalDays(date, days) {
  const result = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  result.setDate(result.getDate() + days);
  return result;
}

function meetingQueryDateRange(text, now = new Date()) {
  const source = String(text || "").replace(/\s+/g, "");
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  let start = null;
  let end = null;
  let label = "";

  const rollingDays = source.match(/(?:接下来|未来)(\d{1,2})天/);
  if (rollingDays) {
    const days = Math.min(31, Math.max(1, Number(rollingDays[1])));
    start = today;
    end = addLocalDays(today, days);
    label = `接下来 ${days} 天`;
  } else if (/(接下来|未来|下一个)(一个|1个)?(星期|周)|一周内|一个星期内/.test(source)) {
    start = today;
    end = addLocalDays(today, 7);
    label = "接下来一个星期";
  } else if (/下周|下个星期/.test(source)) {
    const weekday = today.getDay() || 7;
    start = addLocalDays(today, 8 - weekday);
    end = addLocalDays(start, 6);
    label = "下周";
  } else if (/本周|这周|这个星期/.test(source)) {
    const weekday = today.getDay() || 7;
    start = addLocalDays(today, 1 - weekday);
    end = addLocalDays(start, 6);
    label = "本周";
  } else if (/(接下来|未来)(一个|1个)?月/.test(source)) {
    start = today;
    end = addLocalDays(today, 30);
    label = "接下来一个月";
  } else if (/后天/.test(source)) {
    start = addLocalDays(today, 2);
    end = start;
    label = "后天";
  } else if (/明天/.test(source)) {
    start = addLocalDays(today, 1);
    end = start;
    label = "明天";
  } else if (/今天|今日/.test(source)) {
    start = today;
    end = today;
    label = "今天";
  } else if (
    !/(历史|过去|以前|已结束)/.test(source)
    && /(?:我的(?:会议|日程|行程)|(?:查询|查一下|查看|看看|有哪些|有什么).*(?:会议|日程|行程)|(?:会议|日程|行程).*(?:情况|安排|列表))/.test(source)
  ) {
    return {
      start: isoLocalDate(today),
      end: "9999-12-31",
      label: "未来会议",
      futureOnly: true,
      cutoffMinutes: now.getHours() * 60 + now.getMinutes(),
    };
  }

  return start && end ? { start: isoLocalDate(start), end: isoLocalDate(end), label } : null;
}

function meetingAvailabilityRequest(text, now = new Date(), assumeAvailability = false) {
  const source = String(text || "").trim();
  const availabilityIntent = /(?:会议室.{0,16}(?:空闲|有空|空着|空的|未占用|可用|可以用|能用|可使用|可以使用|能使用|还能?(?:预定|预订|预约)|可以(?:预定|预订|预约)|能订)|(?:空闲|有空|空着|空的|未占用|可用|可以用|能用|可使用|可以使用|能使用|还能?(?:预定|预订|预约)|可以(?:预定|预订|预约)|能订).{0,16}会议室)/.test(source);
  if (!assumeAvailability && !availabilityIntent) return null;

  const range = meetingQueryDateRange(source, now);
  let date = range && range.start === range.end ? range.start : "";
  if (!date) {
    const isoMatch = /(20\d{2})[-/.年](\d{1,2})[-/.月](\d{1,2})日?/.exec(source);
    const monthDayMatch = /(\d{1,2})月(\d{1,2})日?/.exec(source);
    if (isoMatch) {
      date = `${isoMatch[1]}-${String(Number(isoMatch[2])).padStart(2, "0")}-${String(Number(isoMatch[3])).padStart(2, "0")}`;
    } else if (monthDayMatch) {
      date = `${now.getFullYear()}-${String(Number(monthDayMatch[1])).padStart(2, "0")}-${String(Number(monthDayMatch[2])).padStart(2, "0")}`;
    } else {
      date = isoLocalDate(now);
    }
  }

  const period = /(?:下午|午后)/.test(source)
    ? { start: "13:30", end: "17:30", mode: "window" }
    : /(?:上午|早上)/.test(source)
      ? { start: "09:00", end: "12:00", mode: "window" }
      : { start: "", end: "", mode: "window" };

  const explicitRange = /(上午|早上|下午|午后)?\s*(\d{1,2})(?:[:：](\d{2})|点(半|\d{1,2}分?)?)\s*(?:到|至|[-—~～])\s*(上午|早上|下午|午后)?\s*(\d{1,2})(?:[:：](\d{2})|点(半|\d{1,2}分?)?)/.exec(source);
  if (explicitRange) {
    const toClock = (periodName, hoursText, colonMinutes, pointMinutes, inheritedPeriod = "") => {
      let hours = Number(hoursText);
      const meridiem = periodName || inheritedPeriod;
      if (/(下午|午后)/.test(meridiem) && hours < 12) hours += 12;
      const minutes = colonMinutes !== undefined
        ? Number(colonMinutes)
        : pointMinutes === "半"
          ? 30
          : Number(String(pointMinutes || "0").replace("分", ""));
      if (hours > 23 || minutes > 59) return "";
      return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
    };
    const start = toClock(explicitRange[1], explicitRange[2], explicitRange[3], explicitRange[4]);
    const end = toClock(explicitRange[5], explicitRange[6], explicitRange[7], explicitRange[8], explicitRange[1]);
    if (start && end && start < end) return { date, start, end, mode: "exact" };
  }

  return { date, ...period };
}

function shouldClassifyMeetingAvailability(text) {
  const source = String(text || "").trim();
  if (!source || source.length > 300 || /(?:发票|报销)/.test(source)) return false;
  return /(?:会议室|会议场地|会场|开会|议事|讨论室|洽谈室|空房间|空间)/.test(source);
}

function meetingMatchesRange(meeting, range) {
  if (!range || !meeting?.date || meeting.date < range.start || meeting.date > range.end) return Boolean(!range);
  if (!range.futureOnly || meeting.date > range.start) return true;
  const match = /^(\d{1,2}):(\d{2})$/.exec(String(meeting.start || ""));
  if (!match) return true;
  return Number(match[1]) * 60 + Number(match[2]) >= range.cutoffMinutes;
}

function selectMeetingUiCandidate(candidates, range) {
  const valid = candidates.filter((ui) => ui?.schema === "chency.meeting.v1");
  if (!valid.length) return null;

  const latest = valid[valid.length - 1];
  if (!["query_results", "query_empty"].includes(latest.type)) return latest;

  const queryCandidates = valid.filter((ui) => ["query_results", "query_empty"].includes(ui.type));

  const countMeetings = (ui) => (Array.isArray(ui.meetings) ? ui.meetings : [])
    .filter((meeting) => meetingMatchesRange(meeting, range))
    .length;
  let selected = queryCandidates[0];
  let selectedCount = countMeetings(selected);
  for (const candidate of queryCandidates.slice(1)) {
    const count = countMeetings(candidate);
    if (count >= selectedCount) {
      selected = candidate;
      selectedCount = count;
    }
  }
  return selected;
}

function filterMeetingUiByDateRange(ui, range) {
  if (!ui || !range || !["query_results", "query_empty"].includes(ui.type)) return ui;
  const meetings = (Array.isArray(ui.meetings) ? ui.meetings : [])
    .filter((meeting) => meetingMatchesRange(meeting, range));
  const hasMeetings = meetings.length > 0;
  const scope = range.futureOnly ? "当前时刻之后" : `${range.start} 至 ${range.end}`;
  return {
    ...ui,
    type: hasMeetings ? "query_results" : "query_empty",
    status: "info",
    title: hasMeetings ? `查询到 ${meetings.length} 场会议` : "没有查到会议",
    message: hasMeetings
      ? `已按${range.label}筛选，仅显示 ${scope} 的会议。`
      : `${scope} 没有查询到会议。`,
    meetings,
    filters: { ...(ui.filters || {}), dateFrom: range.start, dateTo: range.end, futureOnly: Boolean(range.futureOnly) },
    meta: { ...(ui.meta || {}), count: meetings.length },
  };
}

function formatMeetingDate(date) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(date || ""));
  if (!match) return String(date || "日期待定");
  const value = new Date(`${date}T12:00:00`);
  const weekday = new Intl.DateTimeFormat("zh-CN", { weekday: "short" }).format(value);
  return `${Number(match[2])}月${Number(match[3])}日 ${weekday}`;
}

function normalizeMeetingMessage(value) {
  return String(value || "")
    .replace(/\\r\\n|\\n|\\r/g, " ")
    .replace(/\r?\n/g, " ")
    .replace(/\s+/g, " ")
    .replace(/\s+([，。；：])/g, "$1")
    .trim();
}

function meetingDisplayMessage(ui) {
  const normalized = normalizeMeetingMessage(ui?.message);
  if (ui?.type !== "query_results") return normalized;
  if (/^已按/.test(normalized)) return normalized;

  const meetings = Array.isArray(ui.meetings) ? ui.meetings : [];
  const dates = [...new Set(meetings.map((meeting) => meeting?.date).filter(Boolean))];
  if (dates.length === 1) {
    return `已查询到 ${meetings.length} 场 ${formatMeetingDate(dates[0])} 的会议。`;
  }
  return `已查询到 ${meetings.length} 场会议，详情如下。`;
}

function meetingDurationLabel(meeting) {
  const toMinutes = (value) => {
    const [hours, minutes] = String(value || "").split(":").map(Number);
    return Number.isFinite(hours) && Number.isFinite(minutes) ? hours * 60 + minutes : 0;
  };
  const duration = toMinutes(meeting?.end) - toMinutes(meeting?.start);
  if (duration <= 0) return "";
  if (duration % 60 === 0) return `${duration / 60} 小时`;
  if (duration > 60) return `${Math.floor(duration / 60)} 小时 ${duration % 60} 分钟`;
  return `${duration} 分钟`;
}

function meetingStatusCopy(ui) {
  const mapping = {
    booking_preview: ["待确认", "尚未预定", "calendar-clock"],
    booking_success: ["已完成", "已写入日程", "circle-check-big"],
    booking_conflict: ["时间冲突", "本次未预定", "calendar-x-2"],
    booking_needs_info: ["需要补充", "尚未预定", "circle-help"],
    cancel_preview: ["待确认", "会议仍保留", "triangle-alert"],
    cancel_candidates: ["请选择", "会议仍保留", "list-checks"],
    cancel_success: ["已完成", "时段已释放", "circle-check-big"],
    cancel_not_found: ["未找到", "没有执行取消", "search-x"],
    confirmation_error: ["操作未执行", "请重新发起", "shield-alert"],
    query_results: ["会议日程", `${Number(ui?.meta?.count || ui?.meetings?.length || 0)} 场`, "calendar-range"],
    query_empty: ["会议日程", "暂无会议", "calendar-search"],
    availability_results: ["可用会议室", `${Number(ui?.meta?.count || ui?.rooms?.length || 0)} 间`, "door-open"],
    availability_empty: ["可用会议室", "暂无空闲", "door-closed"],
  };
  return mapping[ui?.type] || ["会议助手", "", "calendar-days"];
}

function renderMeetingTicket(meeting, options = {}) {
  if (!meeting) return "";
  const attendeeText = meeting.attendeeCount
    ? `${meeting.attendeeCount} 位参会对象`
    : "未添加参会人";
  const summary = meeting.summary
    ? `<p class="meeting-ticket-summary">${escapeHtml(meeting.summary)}</p>`
    : "";
  const cancelButton = options.cancelToken
    ? `<button class="meeting-text-action meeting-action-preview-cancel" type="button" data-token="${escapeAttribute(options.cancelToken)}" data-meeting-id="${escapeAttribute(meeting.id)}">取消这场</button>`
    : "";

  return `
    <article class="meeting-ticket">
      <div class="meeting-time-rail" aria-hidden="true"><span></span><i></i><span></span></div>
      <div class="meeting-ticket-body">
        <div class="meeting-ticket-date-row">
          <span class="meeting-ticket-date">${escapeHtml(formatMeetingDate(meeting.date))}</span>
          <span class="meeting-room-chip"><i data-lucide="map-pin"></i>${escapeHtml(meeting.roomName || "会议室待定")}</span>
        </div>
        <h4>${escapeHtml(meeting.title || "无主题会议")}</h4>
        <div class="meeting-ticket-time"><strong>${escapeHtml(meeting.start || "--:--")}</strong><span>—</span><strong>${escapeHtml(meeting.end || "--:--")}</strong></div>
        <div class="meeting-ticket-meta">
          <span><i data-lucide="user-round"></i>${escapeHtml(meeting.organizerName || "组织人待定")}</span>
          <span><i data-lucide="clock-3"></i>${escapeHtml(meetingDurationLabel(meeting))}</span>
          <span><i data-lucide="users-round"></i>${escapeHtml(attendeeText)}</span>
        </div>
        ${summary}
        ${cancelButton ? `<div class="meeting-ticket-inline-action">${cancelButton}</div>` : ""}
      </div>
    </article>
  `;
}

function renderMeetingList(ui) {
  const meetings = Array.isArray(ui.meetings) ? ui.meetings : [];
  if (!meetings.length) return "";
  const groups = meetings.reduce((result, meeting) => {
    const date = meeting.date || "日期待定";
    if (!result[date]) result[date] = [];
    result[date].push(meeting);
    return result;
  }, {});

  return Object.entries(groups).map(([date, items]) => `
    <section class="meeting-day-group">
      <div class="meeting-day-heading"><span>${escapeHtml(formatMeetingDate(date))}</span><span>${items.length} 场</span></div>
      <div class="meeting-day-list">
        ${items.map((meeting) => renderMeetingTicket(meeting, {
          cancelToken: (ui.type === "query_results" && meeting.canCancel) || ui.type === "cancel_candidates"
            ? meeting.actionToken
            : ""
        })).join("")}
      </div>
    </section>
  `).join("");
}

function renderAvailabilityRooms(ui) {
  const rooms = Array.isArray(ui.rooms) ? ui.rooms : [];
  if (!rooms.length) return "";
  const date = ui.filters?.date || rooms[0]?.freeSlots?.[0]?.date || "";
  return `
    <section class="meeting-availability">
      ${date ? `<div class="meeting-day-heading"><span>${escapeHtml(formatMeetingDate(date))}</span><span>${rooms.length} 间可用</span></div>` : ""}
      <div class="meeting-availability-list">
        ${rooms.map((room) => {
          const slots = Array.isArray(room.freeSlots) ? room.freeSlots : [];
          const roomMeta = [
            Number(room.capacity) > 0 ? `容纳 ${Number(room.capacity)} 人` : "",
            Array.isArray(room.devices) ? room.devices.filter(Boolean).join(" · ") : "",
          ].filter(Boolean).join(" · ");
          return `
            <article class="meeting-availability-room">
              <div class="meeting-availability-room-heading">
                <span class="meeting-availability-room-icon"><i data-lucide="door-open"></i></span>
                <span><strong>${escapeHtml(room.name || "未命名会议室")}</strong>${roomMeta ? `<small>${escapeHtml(roomMeta)}</small>` : ""}</span>
              </div>
              <div class="meeting-availability-slots">
                ${slots.map((slot) => `<span><i data-lucide="clock-3"></i>${escapeHtml(slot.start || "--:--")}–${escapeHtml(slot.end || "--:--")}</span>`).join("")}
              </div>
            </article>
          `;
        }).join("")}
      </div>
    </section>
  `;
}

function renderMeetingUi(ui) {
  const [eyebrow, statusNote, icon] = meetingStatusCopy(ui);
  const status = ["pending", "success", "danger", "warning", "info"].includes(ui.status) ? ui.status : "info";
  const issues = Array.isArray(ui.issues) && ui.issues.length
    ? `<ul class="meeting-issues">${ui.issues.map((issue) => `<li>${escapeHtml(issue)}</li>`).join("")}</ul>`
    : "";
  const suggestions = Array.isArray(ui.suggestions) && ui.suggestions.length
    ? `<div class="meeting-suggestions"><span>可选时间</span><div>${ui.suggestions.map((slot) => `<button class="meeting-suggestion" type="button" data-date="${escapeAttribute(ui.meeting?.date || "")}" data-start="${escapeAttribute(slot.start)}" data-end="${escapeAttribute(slot.end)}">${escapeHtml(slot.start)}–${escapeHtml(slot.end)}</button>`).join("")}</div></div>`
    : "";
  const mainMeeting = ui.meeting && ui.type !== "booking_conflict"
    ? renderMeetingTicket(ui.meeting)
    : "";
  const meetingList = renderMeetingList(ui);
  const availabilityRooms = renderAvailabilityRooms(ui);
  const isBookingPreview = ui.type === "booking_preview";
  const isCancelPreview = ui.type === "cancel_preview";
  const displayMessage = meetingDisplayMessage(ui);
  const actionToken = ui.action?.token || "";
  const actions = isBookingPreview || isCancelPreview
    ? `
      <div class="meeting-ui-actions">
        <button class="meeting-primary-action meeting-action-confirm" type="button" data-operation="${isCancelPreview ? "cancel" : "book"}" data-token="${escapeAttribute(actionToken)}">
          ${escapeHtml(ui.action?.label || (isCancelPreview ? "确认取消" : "确认预定"))}
        </button>
        <button class="meeting-secondary-action ${isCancelPreview ? "meeting-action-dismiss" : "meeting-action-modify"}" type="button">
          ${isCancelPreview ? "保留会议" : "修改信息"}
        </button>
      </div>
    `
    : "";

  return `
    <section class="meeting-ui meeting-ui--${status}" data-meeting-ui="${escapeAttribute(ui.type)}">
      <header class="meeting-ui-header">
        <span class="meeting-ui-icon"><i data-lucide="${escapeAttribute(icon)}"></i></span>
        <span class="meeting-ui-heading"><small>${escapeHtml(eyebrow)}</small><strong>${escapeHtml(ui.title || "会议助手")}</strong></span>
        ${statusNote ? `<span class="meeting-ui-status-note">${escapeHtml(statusNote)}</span>` : ""}
      </header>
      <div class="meeting-ui-body">
        ${displayMessage ? `<p class="meeting-ui-message">${escapeHtml(displayMessage)}</p>` : ""}
        ${mainMeeting}
        ${meetingList}
        ${availabilityRooms}
        ${issues}
        ${suggestions}
        ${actions}
      </div>
    </section>
  `;
}

function expenseMoney(value) {
  const amount = Number(value || 0);
  return `¥${Number.isFinite(amount) ? amount.toLocaleString("zh-CN", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : "0.00"}`;
}

function expensePeriodParts(period) {
  const match = /^(\d{4})(\d{2})$/.exec(String(period || ""));
  return match ? { year: match[1], month: match[2] } : { year: "账期", month: String(period || "未知") };
}

function renderExpenseUi(ui) {
  const records = Array.isArray(ui.records) ? ui.records : [];
  const summary = ui.summary || {};
  const invoiceList = ui.type === "invoice_list";
  const amountLabel = value => value == null ? "未提供" : expenseMoney(value);
  const isEmpty = ui.type === "history_empty" || records.length === 0;
  const recordList = records.map((record) => {
    const periods = invoiceList ? record.periods || [] : [];
    const period = invoiceList && periods.length !== 1
      ? { year: "账期", month: periods.length ? "跨月" : "待定" }
      : expensePeriodParts(invoiceList ? periods[0] : record.period);
    const details = invoiceList ? [periods.length > 1 ? periods.join(" / ") : "", record.date && `提交于 ${record.date}`].filter(Boolean).join(" · ")
      : record.phone || (record.phones || []).join(" / ") || "号码未知";
    return `
      <article class="expense-record">
        <div class="expense-period"><small>${escapeHtml(period.year)}</small><strong>${escapeHtml(period.month)}</strong></div>
        <div class="expense-record-main">
          <div class="expense-record-phone"><i data-lucide="${invoiceList ? "calendar-days" : "smartphone"}"></i><span>${escapeHtml(details)}</span></div>
          <div class="expense-record-amounts">
            <span><small>发票金额</small><strong>${escapeHtml(amountLabel(record.invoiceAmount))}</strong></span>
            <span><small>${invoiceList ? "状态" : "实报金额"}</small><strong>${escapeHtml(invoiceList ? record.status || "未提供" : amountLabel(record.reimbursedAmount))}</strong></span>
          </div>
        </div>
      </article>
    `;
  }).join("");

  return `
    <section class="expense-ui${isEmpty ? " expense-ui--empty" : ""}" data-expense-ui="${escapeAttribute(ui.type || "history_results")}">
      <header class="expense-ui-header">
        <span class="expense-ui-icon"><i data-lucide="receipt-text"></i></span>
        <span class="expense-ui-heading"><small>通讯费报销</small><strong>${escapeHtml(ui.title || "历史报销记录")}</strong></span>
        ${!invoiceList || ui.range?.label ? `<span class="expense-range">${escapeHtml(ui.range?.label || "最近一年")}</span>` : ""}
      </header>
      <div class="expense-ui-body">
        ${isEmpty ? `
          <div class="expense-empty-state">
            <i data-lucide="receipt"></i>
            <strong>暂无报销记录</strong>
            <span>${escapeHtml(ui.message || "最近一年没有已确认的通讯费报销。")}</span>
          </div>
        ` : `
          <div class="expense-summary">
            <span><small>${invoiceList ? "所列发票合计" : "发票合计"}</small><strong>${escapeHtml(amountLabel(summary.invoiceAmount))}</strong></span>
            <span><small>${invoiceList ? "所列记录" : "实报合计"}</small><strong>${invoiceList ? records.length + " 条" : escapeHtml(amountLabel(summary.reimbursedAmount))}</strong></span>
          </div>
          ${invoiceList ? "" : `<p class="expense-ui-message">${escapeHtml(ui.message || "按账期汇总已确认报销。")}</p>`}
          <div class="expense-record-list">${recordList}</div>
          ${invoiceList ? "" : `<footer class="expense-ui-footer"><span>${Number(summary.count || records.length)} 个账期</span><span>${escapeHtml(ui.range?.label || "最近一年")}</span></footer>`}
        `}
      </div>
    </section>
  `;
}

function renderAssistant() {
  const config = window.IntelligenceHubConfig || {};
  const title = config.assistantTitle || "智能问答";
  assistantToggle.setAttribute("aria-label", `在浮窗中打开${title}`);
  
  const inputEl = document.getElementById("assistantInput");
  const sendBtn = document.getElementById("assistantSendBtn");
  const messagesEl = document.getElementById("assistantMessages");
  const attachBtn = document.getElementById("difyAttachmentBtn");
  const attachInput = document.getElementById("difyAttachmentInput");
  const attachPool = document.getElementById("assistantAttachmentPool");
  const clearBtn = document.getElementById("assistantClear");
  const historyToggle = document.getElementById("assistantHistoryToggle");
  const historyLayer = document.getElementById("assistantHistoryLayer");
  const historyBackdrop = document.getElementById("assistantHistoryBackdrop");
  const historyClose = document.getElementById("assistantHistoryClose");
  const sessionListEl = document.getElementById("assistantSessionList");
  const sessionLabel = document.getElementById("assistantSessionLabel");
  const newChatBtn = document.getElementById("assistantNewChat");
  const clearAllBtn = document.getElementById("assistantClearAll");
  
  let uploadedFiles = [];
  let pendingMeetingAction = null;
  let pendingMeetingContinuation = null;
  let latestRequestText = "";
  let chatHistory = [];
  let activeSessionId = "";
  let historicalSessionSelected = false;
  let sessionStore = { version: 2, activeSessionId: "", sessions: [] };
  let requestInFlight = false;

  if (!inputEl || !sendBtn || !messagesEl) return;

  const userStorageSuffix = (portalAssistant ? "portal:" : "") + encodeURIComponent(state.user || "anonymous");
  const legacyHistoryKey = `${CHAT_HISTORY_LEGACY_STORAGE_PREFIX}:${userStorageSuffix}`;
  const sessionsKey = `${CHAT_SESSIONS_STORAGE_PREFIX}:${userStorageSuffix}`;
  const welcomeText = messagesEl.querySelector(".assistant-message-system .assistant-message-content")?.textContent?.trim()
    || `你好！我是${config.assistantName || "AI 助手"}，有什么我可以帮您的吗？`;

  const localDateKey = (timestamp = Date.now()) => {
    const date = new Date(timestamp);
    const pad = (value) => String(value).padStart(2, "0");
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  };

  const yesterdayDateKey = () => {
    const date = new Date();
    date.setDate(date.getDate() - 1);
    return localDateKey(date.getTime());
  };

  const createSession = ({ title: sessionTitle = "新对话", timestamp = Date.now(), legacy = false } = {}) => ({
    id: typeof window.crypto?.randomUUID === "function"
      ? window.crypto.randomUUID()
      : `session-${timestamp}-${Math.random().toString(36).slice(2, 10)}`,
    title: sessionTitle,
    dateKey: localDateKey(timestamp),
    createdAt: timestamp,
    updatedAt: timestamp,
    conversationId: "",
    meetingContinuation: null,
    messages: [],
    legacy,
  });

  const getActiveSession = () => sessionStore.sessions.find((session) => session.id === activeSessionId) || null;

  const sessionTitleFromMessages = (messages) => {
    const firstUserText = messages.find((item) => item.role === "user")?.text || "";
    const normalized = firstUserText.replace(/\s+/g, " ").trim();
    return normalized ? `${normalized.slice(0, 28)}${normalized.length > 28 ? "…" : ""}` : "新对话";
  };

  const sessionDayLabel = (dateKey) => {
    if (dateKey === localDateKey()) return "今天";
    if (dateKey === yesterdayDateKey()) return "昨天";
    const date = new Date(`${dateKey}T12:00:00`);
    return Number.isNaN(date.getTime()) ? dateKey : `${date.getMonth() + 1}月${date.getDate()}日`;
  };

  const updateSessionLabel = () => {
    if (!sessionLabel) return;
    const active = getActiveSession();
    if (active?.legacy) {
      sessionLabel.textContent = "原有对话 · 历史记录";
      return;
    }
    const dayLabel = sessionDayLabel(active?.dateKey || localDateKey());
    sessionLabel.textContent = active?.dateKey === localDateKey()
      ? "今天 · 自动保存"
      : `${dayLabel} · 历史对话`;
  };

  const renderSessionList = () => {
    if (!sessionListEl) return;
    const sorted = [...sessionStore.sessions].sort((a, b) => Number(b.updatedAt || 0) - Number(a.updatedAt || 0));
    const groups = [];
    sorted.forEach((session) => {
      const label = sessionDayLabel(session.dateKey);
      let group = groups.find((item) => item.label === label);
      if (!group) {
        group = { label, sessions: [] };
        groups.push(group);
      }
      group.sessions.push(session);
    });
    sessionListEl.innerHTML = groups.map((group) => `
      <section class="assistant-session-group">
        <h4>${escapeHtml(group.label)}</h4>
        ${group.sessions.map((session) => {
          const time = new Date(Number(session.updatedAt || session.createdAt || Date.now())).toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit", hour12: false });
          return `
            <button class="assistant-session-item${session.id === activeSessionId ? " active" : ""}" type="button" data-session-id="${escapeAttribute(session.id)}" aria-current="${session.id === activeSessionId ? "true" : "false"}" ${requestInFlight ? "disabled" : ""}>
              <span class="assistant-session-title">${escapeHtml(session.title || "新对话")}</span>
              <span class="assistant-session-meta"><time>${escapeHtml(time)}</time><span>${session.legacy ? "升级前记录" : "自动保存"}</span></span>
            </button>
          `;
        }).join("")}
      </section>
    `).join("");
  };

  const updateClearState = () => {
    if (clearBtn) clearBtn.disabled = requestInFlight || (sessionStore.sessions.length <= 1 && chatHistory.length === 0 && !chatConversationId);
  };

  const syncActiveSession = () => {
    const active = getActiveSession();
    if (!active) return;
    active.conversationId = chatConversationId;
    active.meetingContinuation = pendingMeetingContinuation;
    active.messages = chatHistory.slice(-CHAT_HISTORY_MAX_MESSAGES);
    if (!active.legacy && (!active.title || active.title === "新对话")) {
      active.title = sessionTitleFromMessages(active.messages);
    }
  };

  const pruneSessionStore = () => {
    const active = getActiveSession();
    const candidates = [active, ...sessionStore.sessions
      .filter((session) => session && session.id !== active?.id)
      .sort((a, b) => Number(b.updatedAt || 0) - Number(a.updatedAt || 0))]
      .filter(Boolean);
    const kept = [];
    let totalChars = 0;
    candidates.forEach((session) => {
      const messages = Array.isArray(session.messages)
        ? session.messages
          .filter((item) => item && ["user", "system"].includes(item.role) && typeof item.text === "string")
          .slice(-CHAT_HISTORY_MAX_MESSAGES)
        : [];
      while (messages.length > 1 && messages.reduce((sum, item) => sum + item.text.length, 0) > CHAT_HISTORY_MAX_CHARS) {
        messages.shift();
      }
      const charCount = messages.reduce((sum, item) => sum + item.text.length, 0);
      const isActive = session.id === activeSessionId;
      const isUseful = isActive || messages.length > 0 || session.conversationId;
      if (!isUseful || (!isActive && (kept.length >= CHAT_SESSIONS_MAX || totalChars + charCount > CHAT_HISTORY_MAX_CHARS))) return;
      session.messages = messages;
      kept.push(session);
      totalChars += charCount;
    });
    sessionStore.sessions = kept.sort((a, b) => Number(b.updatedAt || 0) - Number(a.updatedAt || 0));
  };

  const persistSessionStore = () => {
    syncActiveSession();
    pruneSessionStore();
    sessionStore.activeSessionId = activeSessionId;
    try {
      localStorage.setItem(sessionsKey, JSON.stringify(sessionStore));
    } catch (error) {
      console.warn("[Assistant Sessions] save failed", error);
    }
    updateSessionLabel();
    renderSessionList();
    updateClearState();
    if (window.lucide) window.lucide.createIcons();
  };

  const rememberMessage = (role, text) => {
    const value = String(text || "").trim();
    if (!value || !["user", "system"].includes(role)) return;
    chatHistory.push({ role, text: value, at: Date.now() });
    chatHistory = chatHistory.slice(-CHAT_HISTORY_MAX_MESSAGES);
    while (chatHistory.length > 1 && chatHistory.reduce((sum, item) => sum + item.text.length, 0) > CHAT_HISTORY_MAX_CHARS) {
      chatHistory.shift();
    }
    const active = getActiveSession();
    if (active) active.updatedAt = Date.now();
    persistSessionStore();
  };

  const resetMessages = () => {
    messagesEl.innerHTML = `
      <div class="assistant-message assistant-message-system">
        <div class="assistant-message-content">${escapeHtml(welcomeText)}</div>
      </div>
    `;
    messagesEl.scrollTop = 0;
    if (window.lucide) window.lucide.createIcons();
  };
  
  if (attachBtn && attachInput && attachPool) {
    attachBtn.addEventListener("click", () => (portalAssistant ? document.getElementById("nativeInvoiceUpload") : attachInput).click());
    
    attachInput.addEventListener("change", async (e) => {
      const files = Array.from(e.target.files);
      if (files.length === 0) return;
      attachPool.style.display = "flex";
      
      for (const file of files) {
        const chip = document.createElement("div");
        chip.className = "attachment-chip uploading";
        chip.innerHTML = `
          <i data-lucide="loader"></i>
          <span class="filename">${escapeHtml(file.name)}</span>
          <button class="remove-btn" type="button" aria-label="移除">×</button>
        `;
        attachPool.appendChild(chip);
        if (window.lucide) window.lucide.createIcons();
        
        try {
          const formData = new FormData();
          formData.append("file", file);
          const res = await fetch("/api/chat/upload", { method: "POST", body: formData });
          const result = await res.json();
          if (result.success && result.file) {
            chip.classList.remove("uploading");
            chip.innerHTML = `
              <i data-lucide="${file.type.startsWith('image/') ? 'image' : 'file-text'}"></i>
              <span class="filename">${escapeHtml(file.name)}</span>
              <button class="remove-btn" type="button" aria-label="移除">×</button>
            `;
            if (window.lucide) window.lucide.createIcons();
            
            const fileObj = {
              type: file.type.startsWith("image/") ? "image" : "document",
              transfer_method: "local_file",
              upload_file_id: result.file.id,
              name: file.name,
              chipEl: chip
            };
            uploadedFiles.push(fileObj);
            
            chip.querySelector(".remove-btn").addEventListener("click", () => {
              uploadedFiles = uploadedFiles.filter(f => f.upload_file_id !== fileObj.upload_file_id);
              chip.remove();
              if (uploadedFiles.length === 0) attachPool.style.display = "none";
            });
          } else {
            throw new Error("Upload failed");
          }
        } catch (error) {
          console.error(error);
          chip.remove();
          if (uploadedFiles.length === 0) attachPool.style.display = "none";
        }
      }
      attachInput.value = "";
    });
  }
  
  const appendMessage = (role, text, options = {}) => {
    const msgDiv = document.createElement("div");
    msgDiv.className = `assistant-message assistant-message-${role}`;
    const contentDiv = document.createElement("div");
    contentDiv.className = "assistant-message-content";
    msgDiv.appendChild(contentDiv);
    messagesEl.appendChild(msgDiv);
    
    if (role === "system") {
      contentDiv.innerHTML = window.DOMPurify ? window.DOMPurify.sanitize(window.marked.parse(text || "")) : text;
    } else {
      contentDiv.innerHTML = text; // allow HTML for user if it's our own formatting (like attachment chips)
    }
    if (!options.skipHistory) {
      rememberMessage(role, options.historyText !== undefined ? options.historyText : contentDiv.textContent);
    }
    messagesEl.scrollTop = messagesEl.scrollHeight;
    return contentDiv;
  };

  const lockMeetingCard = (root, label = "已处理") => {
    if (!root) return;
    root.classList.add("meeting-ui--resolved");
    root.querySelectorAll("button").forEach((button) => {
      button.disabled = true;
    });
    const primary = root.querySelector(".meeting-primary-action");
    if (primary) primary.textContent = label;
  };

  const bindMeetingUiActions = (contentDiv, ui) => {
    const root = contentDiv.querySelector(".meeting-ui");
    if (!root) return;

    if ((ui.type === "booking_preview" || ui.type === "cancel_preview") && ui.action?.token) {
      pendingMeetingAction = {
        operation: ui.type === "cancel_preview" ? "cancel" : "book",
        token: ui.action.token,
        root,
      };
    } else if (["booking_success", "cancel_success", "booking_conflict", "confirmation_error"].includes(ui.type)) {
      pendingMeetingAction = null;
    }

    root.querySelectorAll(".meeting-action-confirm").forEach((button) => {
      button.addEventListener("click", () => {
        if (button.disabled) return;
        const operation = button.dataset.operation === "cancel" ? "cancel" : "book";
        const token = button.dataset.token || "";
        const label = operation === "cancel" ? "确认取消" : "确认预定";
        lockMeetingCard(root, "正在确认...");
        pendingMeetingAction = null;
        sendMessage({
          queryText: label,
          displayText: label,
          meetingAction: { operation, token },
        });
      });
    });

    root.querySelectorAll(".meeting-action-dismiss").forEach((button) => {
      button.addEventListener("click", () => {
        if (button.disabled) return;
        lockMeetingCard(root, "已保留会议");
        pendingMeetingAction = null;
        appendMessage("user", "保留会议");
      });
    });

    root.querySelectorAll(".meeting-action-modify").forEach((button) => {
      button.addEventListener("click", () => {
        const title = ui.meeting?.title ? `「${ui.meeting.title}」` : "这场会议";
        inputEl.value = `请把${title}修改为：`;
        inputEl.dispatchEvent(new Event("input"));
        inputEl.focus();
      });
    });

    root.querySelectorAll(".meeting-action-preview-cancel").forEach((button) => {
      button.addEventListener("click", () => {
        if (button.disabled) return;
        const meeting = (ui.meetings || []).find((item) => item.id === button.dataset.meetingId);
        const token = button.dataset.token || meeting?.actionToken || "";
        if (!meeting || !token) return;
        appendMessage("user", "取消这场会议");
        const previewDiv = appendMessage("system", "", { skipHistory: true });
        const previewUi = {
          schema: "chency.meeting.v1",
          type: "cancel_preview",
          status: "danger",
          title: "确认取消会议",
          message: "确认后将释放该会议室。",
          meeting,
          meetings: [],
          suggestions: [],
          issues: [],
          action: { kind: "confirm_cancel", label: "确认取消", token },
          meta: {},
        };
        previewDiv.classList.add("has-meeting-ui");
        previewDiv.innerHTML = renderMeetingUi(previewUi);
        bindMeetingUiActions(previewDiv, previewUi);
        rememberMessage("system", `${previewUi.message}\n\n${MEETING_UI_START}${JSON.stringify(previewUi)}${MEETING_UI_END}`);
        if (window.lucide) window.lucide.createIcons();
        messagesEl.scrollTop = messagesEl.scrollHeight;
      });
    });

    root.querySelectorAll(".meeting-suggestion").forEach((button) => {
      button.addEventListener("click", () => {
        const title = ui.meeting?.title ? `「${ui.meeting.title}」` : "这场会议";
        const date = button.dataset.date ? `${button.dataset.date} ` : "";
        inputEl.value = `把${title}改到 ${date}${button.dataset.start}-${button.dataset.end}`;
        inputEl.dispatchEvent(new Event("input"));
        inputEl.focus();
      });
    });
  };

  const renderSystemReply = (contentDiv, text, complete = false) => {
    if (portalAssistant) {
      let reply;
      try { reply = JSON.parse(text); } catch { reply = { text }; }
      const answer = String(reply?.text || "");
      const answerHtml = window.DOMPurify && window.marked
        ? window.DOMPurify.sanitize(window.marked.parse(escapeHtml(answer)))
        : escapeHtml(answer);
      const card = reply?.card;
      const timing = Number.isFinite(reply?.durationMs) && reply.durationMs >= 0
        ? `<small class="assistant-reply-duration">耗时 ${(reply.durationMs / 1000).toFixed(1)} 秒</small>` : "";
      const kind = card?.type === "invoice_list" ? "expense" :
        ["query_results", "query_empty", "availability_results", "availability_empty"].includes(card?.type) ? "meeting" : "";
      if (kind) {
        contentDiv.parentElement?.classList.add(`assistant-message-${kind}`);
        contentDiv.classList.add(`has-${kind}-ui`);
        contentDiv.innerHTML = (reply.showAnswer ? answerHtml : "") +
          (kind === "expense" ? renderExpenseUi(card) : renderMeetingUi(card)) + renderCitations(reply.citations) + timing;
        window.lucide?.createIcons();
        return;
      }
      contentDiv.innerHTML = answerHtml + renderCitations(reply?.citations);
      if (reply?.confirm) {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "quick-prompt-chip";
        button.textContent = "确认提交";
        button.onclick = () => {
          if (requestInFlight) return;
          button.disabled = true;
          sendMessage({ queryText: "确认提交", confirm: reply.confirm });
        };
        contentDiv.append(button);
      }
      contentDiv.insertAdjacentHTML("beforeend", timing);
      return;
    }
    const citationsParsed = parseCitationsReply(text);
    const cleanReply = stripThinkingContent(citationsParsed.cleanText, complete);
    const meetingParsed = parseMeetingUiReply(cleanReply);
    const expenseParsed = parseExpenseUiReply(cleanReply);
    const citationsHtml = complete ? renderCitations(citationsParsed.resources) : "";
    if (complete && expenseParsed.ui) {
      contentDiv.parentElement?.classList.remove("assistant-message-meeting");
      contentDiv.parentElement?.classList.add("assistant-message-expense");
      contentDiv.classList.remove("has-meeting-ui");
      contentDiv.classList.add("has-expense-ui");
      contentDiv.innerHTML = renderExpenseUi(expenseParsed.ui) + citationsHtml;
      if (window.lucide) window.lucide.createIcons();
      return;
    }
    if (complete && meetingParsed.ui) {
      if (PENDING_BOOKING_UI_TYPES.has(meetingParsed.ui.type) && latestRequestText) {
        pendingMeetingContinuation = {
          operation: "book",
          query: latestRequestText,
        };
      } else if (!PENDING_BOOKING_UI_TYPES.has(meetingParsed.ui.type)) {
        pendingMeetingContinuation = null;
      }
      contentDiv.parentElement?.classList.remove("assistant-message-expense");
      contentDiv.parentElement?.classList.add("assistant-message-meeting");
      contentDiv.classList.remove("has-expense-ui");
      contentDiv.classList.add("has-meeting-ui");
      contentDiv.innerHTML = renderMeetingUi(meetingParsed.ui) + citationsHtml;
      bindMeetingUiActions(contentDiv, meetingParsed.ui);
      if (window.lucide) window.lucide.createIcons();
      return;
    }
    contentDiv.parentElement?.classList.remove("assistant-message-meeting");
    contentDiv.parentElement?.classList.remove("assistant-message-expense");
    contentDiv.classList.remove("has-meeting-ui");
    contentDiv.classList.remove("has-expense-ui");
    const visibleText = meetingParsed.cleanText || expenseParsed.cleanText || (complete ? cleanReply : "");
    const answerHtml = window.DOMPurify
      ? window.DOMPurify.sanitize(window.marked.parse(visibleText || ""))
      : escapeHtml(visibleText || "");
    contentDiv.innerHTML = answerHtml + citationsHtml;
    if (complete && window.lucide) window.lucide.createIcons();
  };

  const setHistoryOpen = (isOpen) => {
    historyLayer?.classList.toggle("open", isOpen);
    historyLayer?.setAttribute("aria-hidden", String(!isOpen));
    historyToggle?.setAttribute("aria-expanded", String(isOpen));
    if (isOpen) renderSessionList();
  };

  const clearUploadedFiles = () => {
    uploadedFiles.forEach((file) => file.chipEl?.remove());
    uploadedFiles = [];
    if (attachPool) attachPool.style.display = "none";
  };

  const renderSessionMessages = (session) => {
    const storedMessages = Array.isArray(session?.messages)
      ? session.messages
        .filter((item) => item && ["user", "system"].includes(item.role) && typeof item.text === "string")
        .slice(-CHAT_HISTORY_MAX_MESSAGES)
      : [];
    chatConversationId = typeof session?.conversationId === "string" ? session.conversationId : "";
    chatHistory = storedMessages;
    pendingMeetingAction = null;
    pendingMeetingContinuation = null;
    latestRequestText = "";

    if (!storedMessages.length) {
      resetMessages();
      return;
    }

    messagesEl.innerHTML = "";
    let lastRestoredUserText = "";
    let inferredMeetingContinuation = null;
    storedMessages.forEach((item) => {
      if (item.role === "system") {
        latestRequestText = lastRestoredUserText;
        const restoredMeetingUi = parseMeetingUiReply(item.text).ui;
        if (PENDING_BOOKING_UI_TYPES.has(restoredMeetingUi?.type) && lastRestoredUserText) {
          inferredMeetingContinuation = { operation: "book", query: lastRestoredUserText };
        } else if (restoredMeetingUi) {
          inferredMeetingContinuation = null;
        }
        const contentDiv = appendMessage("system", "", { skipHistory: true });
        renderSystemReply(contentDiv, item.text, true);
      } else {
        lastRestoredUserText = item.text.trim();
        appendMessage("user", escapeHtml(item.text).replace(/\n/g, "<br>"), { skipHistory: true });
        if (pendingMeetingAction && /^(确认|确认预定|确认取消|保留会议|不取消|算了|暂不|放弃)[。！!\s]*$/.test(item.text.trim())) {
          lockMeetingCard(pendingMeetingAction.root, /^(保留会议|不取消|算了|暂不|放弃)/.test(item.text.trim()) ? "已保留会议" : "已处理");
          pendingMeetingAction = null;
        }
      }
    });
    messagesEl.querySelectorAll('[data-meeting-ui="booking_preview"], [data-meeting-ui="cancel_preview"]').forEach((root) => {
      if (pendingMeetingAction?.root !== root) lockMeetingCard(root, "已处理");
    });
    pendingMeetingContinuation = session?.meetingContinuation?.operation === "book"
      && typeof session.meetingContinuation.query === "string"
      && session.meetingContinuation.query.trim()
      ? { operation: "book", query: session.meetingContinuation.query.trim() }
      : inferredMeetingContinuation;
    latestRequestText = lastRestoredUserText;
    if (window.lucide) window.lucide.createIcons();
    messagesEl.scrollTop = messagesEl.scrollHeight;
  };

  const activateSession = (sessionId, { expand = false, explicit = false, preserveComposer = false } = {}) => {
    const nextSession = sessionStore.sessions.find((session) => session.id === sessionId);
    if (!nextSession) return;
    if (activeSessionId && activeSessionId !== sessionId) syncActiveSession();
    activeSessionId = nextSession.id;
    sessionStore.activeSessionId = nextSession.id;
    historicalSessionSelected = explicit && nextSession.dateKey !== localDateKey();
    if (!preserveComposer) {
      clearUploadedFiles();
      inputEl.value = "";
      inputEl.style.height = "auto";
    }
    renderSessionMessages(nextSession);
    persistSessionStore();
    setHistoryOpen(false);
    if (expand) setAssistantExpanded(true);
    inputEl.focus();
  };

  const createFreshSession = ({ expand = true, preserveComposer = false } = {}) => {
    const active = getActiveSession();
    if (active && active.dateKey === localDateKey() && chatHistory.length === 0 && !chatConversationId) {
      activateSession(active.id, { expand, preserveComposer });
      return active;
    }
    syncActiveSession();
    const session = createSession();
    sessionStore.sessions.unshift(session);
    historicalSessionSelected = false;
    activateSession(session.id, { expand, preserveComposer });
    return session;
  };

  const loadSessionStore = () => {
    let stored = null;
    let migratedFromLegacy = false;
    try {
      stored = JSON.parse(localStorage.getItem(sessionsKey) || "null");
    } catch (error) {
      console.warn("[Assistant Sessions] invalid store", error);
    }

    if (stored?.version === 2 && Array.isArray(stored.sessions)) {
      sessionStore = {
        version: 2,
        activeSessionId: typeof stored.activeSessionId === "string" ? stored.activeSessionId : "",
        sessions: stored.sessions
          .filter((session) => session && typeof session.id === "string")
          .map((session) => ({
            id: session.id,
            title: typeof session.title === "string" && session.title.trim() ? session.title.trim() : "新对话",
            dateKey: typeof session.dateKey === "string" ? session.dateKey : localDateKey(Number(session.createdAt) || Date.now()),
            createdAt: Number(session.createdAt) || Date.now(),
            updatedAt: Number(session.updatedAt) || Number(session.createdAt) || Date.now(),
            conversationId: typeof session.conversationId === "string" ? session.conversationId : "",
            meetingContinuation: session.meetingContinuation || null,
            messages: Array.isArray(session.messages) ? session.messages : [],
            legacy: Boolean(session.legacy),
          })),
      };
    } else {
      let legacy = null;
      try {
        legacy = JSON.parse(localStorage.getItem(legacyHistoryKey) || "null");
      } catch (error) {
        console.warn("[Assistant Sessions] legacy history invalid", error);
      }
      sessionStore = { version: 2, activeSessionId: "", sessions: [] };
      const legacyMessages = Array.isArray(legacy?.messages)
        ? legacy.messages.filter((item) => item && ["user", "system"].includes(item.role) && typeof item.text === "string")
        : [];
      if (legacyMessages.length || legacy?.conversationId) {
        const migrated = createSession({
          title: "原有对话（升级前）",
          timestamp: Number(legacy.savedAt) || Date.now(),
          legacy: true,
        });
        migrated.conversationId = typeof legacy.conversationId === "string" ? legacy.conversationId : "";
        migrated.meetingContinuation = legacy.meetingContinuation || null;
        migrated.messages = legacyMessages;
        sessionStore.sessions.push(migrated);
        migratedFromLegacy = true;
      }
    }

    const storedActive = sessionStore.sessions.find((session) => session.id === sessionStore.activeSessionId);
    const todaySession = !migratedFromLegacy && !storedActive?.legacy && storedActive?.dateKey === localDateKey()
      ? storedActive
      : !migratedFromLegacy ? sessionStore.sessions
        .filter((session) => session.dateKey === localDateKey() && !session.legacy)
        .sort((a, b) => Number(b.updatedAt || 0) - Number(a.updatedAt || 0))[0] : null;
    const initialSession = todaySession || createSession();
    if (!sessionStore.sessions.some((session) => session.id === initialSession.id)) {
      sessionStore.sessions.unshift(initialSession);
    }
    activateSession(initialSession.id);
  };

  const setSessionControlsLocked = (locked) => {
    requestInFlight = locked;
    sendBtn.disabled = locked;
    [historyToggle, newChatBtn, clearBtn, clearAllBtn].forEach((button) => {
      if (button) button.disabled = locked;
    });
    renderSessionList();
    updateClearState();
  };

  const ensureDailySessionBeforeSend = () => {
    const active = getActiveSession();
    if (active && active.dateKey !== localDateKey() && !historicalSessionSelected) {
      createFreshSession({ expand: false, preserveComposer: true });
    }
  };

  loadSessionStore();

  historyToggle?.addEventListener("click", () => setHistoryOpen(!historyLayer?.classList.contains("open")));
  historyBackdrop?.addEventListener("click", () => setHistoryOpen(false));
  historyClose?.addEventListener("click", () => setHistoryOpen(false));
  sessionListEl?.addEventListener("click", (event) => {
    if (requestInFlight) return;
    const button = event.target.closest("[data-session-id]");
    if (!button) return;
    activateSession(button.dataset.sessionId, { expand: true, explicit: true });
  });
  newChatBtn?.addEventListener("click", () => {
    if (!requestInFlight) createFreshSession();
  });

  if (clearBtn) {
    clearBtn.addEventListener("click", () => {
      if (clearBtn.disabled || requestInFlight) return;
      if (!window.confirm("删除当前对话？此操作不会删除已经预定的会议或提交的报销。")) return;
      sessionStore.sessions = sessionStore.sessions.filter((session) => session.id !== activeSessionId);
      const nextTodaySession = sessionStore.sessions
        .filter((session) => session.dateKey === localDateKey())
        .sort((a, b) => Number(b.updatedAt || 0) - Number(a.updatedAt || 0))[0];
      const nextSession = nextTodaySession || createSession();
      if (!sessionStore.sessions.some((session) => session.id === nextSession.id)) {
        sessionStore.sessions.unshift(nextSession);
      }
      activeSessionId = "";
      activateSession(nextSession.id, { expand: true });
    });
  }

  clearAllBtn?.addEventListener("click", () => {
    if (requestInFlight) return;
    if (!window.confirm("清除当前浏览器中的全部对话记录？此操作不会删除已经预定的会议或提交的报销。")) return;
    try { localStorage.removeItem(legacyHistoryKey); } catch (storageError) {}
    const session = createSession();
    sessionStore = { version: 2, activeSessionId: session.id, sessions: [session] };
    activeSessionId = "";
    activateSession(session.id, { expand: true });
  });

  // 语音输入：录音 -> /api/chat/audio (Dify audio-to-text) -> 填入输入框
  const micBtn = document.getElementById("assistantMicBtn");
  if (micBtn && navigator.mediaDevices?.getUserMedia && window.MediaRecorder) {
    let mediaRecorder = null;
    let audioChunks = [];
    let isRecording = false;

    // 把解码后的 AudioBuffer 编码成 16bit 单声道 WAV（SenseVoice 只认 wav/mp3，
    // 而浏览器 MediaRecorder 只能录 webm/opus 或 mp4/aac，所以必须前端转码）
    const audioBufferToWavBlob = (buffer) => {
      const ch0 = buffer.getChannelData(0);
      let samples = ch0;
      if (buffer.numberOfChannels > 1) {
        const ch1 = buffer.getChannelData(1);
        samples = new Float32Array(ch0.length);
        for (let i = 0; i < ch0.length; i++) samples[i] = (ch0[i] + ch1[i]) / 2;
      }
      const sr = buffer.sampleRate;
      const dataLen = samples.length * 2;
      const view = new DataView(new ArrayBuffer(44 + dataLen));
      const wstr = (off, s) => { for (let i = 0; i < s.length; i++) view.setUint8(off + i, s.charCodeAt(i)); };
      wstr(0, "RIFF"); view.setUint32(4, 36 + dataLen, true); wstr(8, "WAVE");
      wstr(12, "fmt "); view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true);
      view.setUint32(24, sr, true); view.setUint32(28, sr * 2, true); view.setUint16(32, 2, true); view.setUint16(34, 16, true);
      wstr(36, "data"); view.setUint32(40, dataLen, true);
      let off = 44;
      for (let i = 0; i < samples.length; i++) {
        const s = Math.max(-1, Math.min(1, samples[i]));
        view.setInt16(off, s < 0 ? s * 0x8000 : s * 0x7fff, true);
        off += 2;
      }
      return new Blob([view], { type: "audio/wav" });
    };

    const setMicState = (recording, busy) => {
      isRecording = recording;
      micBtn.classList.toggle("recording", recording);
      micBtn.classList.toggle("loading", !!busy);
      micBtn.disabled = !!busy;
      micBtn.setAttribute("aria-label", recording ? "停止录音" : busy ? "识别中" : "语音输入");
      micBtn.innerHTML = `<i data-lucide="${busy ? "loader" : recording ? "square" : "mic"}"></i>`;
      if (window.lucide) window.lucide.createIcons();
    };

    const transcribe = async (blob, ext) => {
      setMicState(false, true);
      try {
        const formData = new FormData();
        formData.append("file", blob, `voice.${ext}`);
        const res = await fetch(portalAssistant ? "/api/new/audio" : "/api/chat/audio", { method: "POST", body: formData });
        const result = await res.json();
        if (result.success && result.text?.trim()) {
          inputEl.value = (inputEl.value ? inputEl.value + " " : "") + result.text.trim();
          inputEl.dispatchEvent(new Event("input")); // 触发自动高度调整
          inputEl.focus();
        } else {
          throw new Error(result.message || "未识别到内容");
        }
      } catch (err) {
        console.error("[Voice] transcription error:", err);
        appendMessage("system", portalAssistant ? escapeHtml(err.message) : "语音识别失败，请重试或改用文字输入。");
      } finally {
        setMicState(false, false);
      }
    };

    const startRecording = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        audioChunks = [];
        mediaRecorder = new MediaRecorder(stream);
        mediaRecorder.addEventListener("dataavailable", (e) => {
          if (e.data.size > 0) audioChunks.push(e.data);
        });
        mediaRecorder.addEventListener("stop", async () => {
          stream.getTracks().forEach((t) => t.stop());
          const mime = mediaRecorder.mimeType || "audio/webm";
          const recorded = new Blob(audioChunks, { type: mime });
          if (recorded.size === 0) return setMicState(false, false);
          setMicState(false, true);
          try {
            // 解码录音 -> PCM -> 重新编码为 WAV（SenseVoice 不接受 webm/aac）
            const arrayBuf = await recorded.arrayBuffer();
            const Ctx = window.AudioContext || window.webkitAudioContext;
            const ctx = new Ctx();
            const audioBuf = await ctx.decodeAudioData(arrayBuf);
            ctx.close();
            const wavBlob = audioBufferToWavBlob(audioBuf);
            await transcribe(wavBlob, "wav");
          } catch (err) {
            console.error("[Voice] decode/encode error:", err);
            appendMessage("system", "语音处理失败，请重试或改用文字输入。");
            setMicState(false, false);
          }
        });
        mediaRecorder.start();
        setMicState(true, false);
      } catch (err) {
        console.error("[Voice] mic access error:", err);
        appendMessage("system", "无法访问麦克风，请检查浏览器权限设置。");
        setMicState(false, false);
      }
    };

    micBtn.addEventListener("click", () => {
      if (isRecording && mediaRecorder) {
        mediaRecorder.stop();
      } else if (!micBtn.disabled) {
        startRecording();
      }
    });
  } else if (micBtn) {
    micBtn.style.display = "none"; // 浏览器不支持录音 API，隐藏按钮
  }

  const sendMessage = async (options = {}) => {
    if (requestInFlight) return;
    let continueCurrentSession = Boolean(options.meetingAction || pendingMeetingAction || pendingMeetingContinuation);
    const typedText = inputEl.value.trim();
    let text = options.queryText !== undefined ? options.queryText : typedText;
    let displayText = options.displayText !== undefined ? options.displayText : typedText;

    if (portalAssistant) {
      if (!text.trim()) return;
      if (!options.confirm && text.trim().split(/\r?\n/).every(line => /^[^\r\n!?？。]+\.pdf$/i.test(line.trim()))) {
        inputEl.value = "";
        inputEl.dispatchEvent(new Event("input"));
        appendMessage("system", "目前只收到了文件名，请选择 PDF 原件上传报销。");
        document.getElementById("nativeInvoiceUpload").click();
        return;
      }
      if (!options.confirm) ensureDailySessionBeforeSend();
      setAssistantExpanded(true);
      setSessionControlsLocked(true);
      const history = chatHistory.slice(-10).map(item => {
        if (item.role === "user") return { role: "user", text: item.text };
        try { return { role: "assistant", text: JSON.parse(item.text).text }; }
        catch { return { role: "assistant", text: item.text }; }
      });
      let confirm = options.confirm;
      if (!confirm && /^(确认|确认预定|确认预约|确认取消|确认提交)[。！!]?$/u.test(text)) {
        try { confirm = JSON.parse(chatHistory.at(-1)?.text).confirm; } catch {}
      }
      inputEl.value = "";
      inputEl.dispatchEvent(new Event("input"));
      appendMessage("user", escapeHtml(text));
      const output = appendMessage("system", "正在查询…", { skipHistory: true });
      const startedAt = performance.now();
      let result;
      try {
        const response = await fetch("/api/new/chat", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ query: text, session: activeSessionId, history, confirm }),
        });
        result = await response.json();
        if (!response.ok) throw new Error(result.message || "助手请求失败。");
      } catch (err) {
        result = { text: confirm ? `${err.message} 请核对本人业务记录后再操作。` : err.message };
      }
      try {
        const saved = JSON.stringify({ ...result, durationMs: Math.round(performance.now() - startedAt) });
        renderSystemReply(output, saved, true);
        rememberMessage("system", saved);
      } finally {
        setSessionControlsLocked(false);
        messagesEl.scrollTop = messagesEl.scrollHeight;
        inputEl.focus();
      }
      return;
    }

    if (options.queryText === undefined && pendingMeetingAction && /^(确认|确认预定|确认取消|确定|可以|没问题)[。！!\s]*$/.test(typedText)) {
      const label = pendingMeetingAction.operation === "cancel" ? "确认取消" : "确认预定";
      text = label;
      displayText = typedText || label;
      options.meetingAction = {
        operation: pendingMeetingAction.operation,
        token: pendingMeetingAction.token,
      };
      lockMeetingCard(pendingMeetingAction.root, "正在确认...");
      pendingMeetingAction = null;
    } else if (options.queryText === undefined && pendingMeetingAction && /^(不取消|保留|算了|暂不|放弃)[。！!\s]*$/.test(typedText)) {
      lockMeetingCard(pendingMeetingAction.root, "已保留会议");
      pendingMeetingAction = null;
      inputEl.value = "";
      appendMessage("user", escapeHtml(typedText));
      inputEl.focus();
      return;
    } else if (options.queryText === undefined && pendingMeetingAction && typedText) {
      pendingMeetingAction = null;
    }

    if (options.queryText === undefined && pendingMeetingContinuation && typedText) {
      if (/^(算了|不用了|不订了|不预定了|取消预定|放弃)[。！!\s]*$/.test(typedText)) {
        pendingMeetingContinuation = null;
        inputEl.value = "";
        appendMessage("user", escapeHtml(typedText));
        appendMessage("system", "好的，已结束本次会议预定，不会创建会议。");
        inputEl.focus();
        return;
      }

      if (startsNewIntentDuringPendingBooking(typedText)) {
        pendingMeetingContinuation = null;
      } else {
        text = `${pendingMeetingContinuation.query}\n补充信息：${typedText}`;
      }
    }

    text = invoiceConfirmationQuery(text, chatHistory, {
      hasFiles: uploadedFiles.length > 0,
      meetingAction: options.meetingAction || pendingMeetingAction || pendingMeetingContinuation,
    });
    const expectsInvoiceConfirmation = text === "确认报销" && uploadedFiles.length === 0 && !options.meetingAction;
    continueCurrentSession = continueCurrentSession || expectsInvoiceConfirmation;

    if (!text && uploadedFiles.length === 0) return;

    if (!continueCurrentSession) ensureDailySessionBeforeSend();

    if (!assistantPanel.classList.contains("is-floating")) {
      setAssistantExpanded(true);
    }

    latestRequestText = text;
    
    inputEl.value = "";
    inputEl.style.height = "auto";
    
    const sendFiles = uploadedFiles.map(f => ({
      type: f.type,
      transfer_method: f.transfer_method,
      upload_file_id: f.upload_file_id
    }));
    
    let userMessageHTML = escapeHtml(displayText);
    if (uploadedFiles.length > 0) {
      const fileNames = uploadedFiles.map(f => `<span style="display:inline-flex;align-items:center;background:#ffffff;color:#1e293b;border-radius:4px;padding:2px 6px;font-size:12px;margin:2px 4px 2px 0;"><i data-lucide="${f.type === 'image' ? 'image' : 'file-text'}" style="width:14px;height:14px;margin-right:4px;"></i>${escapeHtml(f.name)}</span>`).join("");
      userMessageHTML = `<div style="margin-bottom:6px;">${fileNames}</div>` + userMessageHTML;
      // 带附件一律强化为「通讯费发票报销」意图，避免分类器把它误判到通用问答(CLASS3)，
      // 导致附件没送到发票工具。界面气泡仍只显示文件名，不受影响。
      text = text ? `${text}（通讯费发票报销）` : "我要报销这张通讯费发票";
    }

    let holdStructuredCardStream = Boolean(options.meetingAction)
      || /(会议|会议室|日程|行程|预定|预订|预约|退订|开会|取消|\bD\d{2}\b|报销记录|历史报销|报销历史)/i.test(text);
    const queryDateRange = meetingQueryDateRange(text);
    let availabilityRequest = sendFiles.length === 0 && !options.meetingAction
      ? meetingAvailabilityRequest(text)
      : null;
    const shouldClassifyAvailability = !availabilityRequest
      && sendFiles.length === 0
      && !options.meetingAction
      && shouldClassifyMeetingAvailability(text);
    
    appendMessage("user", userMessageHTML);
    if (window.lucide) window.lucide.createIcons();
    
    uploadedFiles.forEach(f => f.chipEl.remove());
    uploadedFiles = [];
    if (attachPool) attachPool.style.display = "none";
    
    const replyContentDiv = appendMessage("system", "正在思考...", { skipHistory: true });
    setSessionControlsLocked(true);
    
    try {
      if (shouldClassifyAvailability) {
        try {
          const intentResponse = await fetch("/api/meeting-intent", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ query: text }),
          });
          if (intentResponse.ok) {
            const intentData = await intentResponse.json();
            if (intentData?.availability === true) {
              availabilityRequest = meetingAvailabilityRequest(text, new Date(), true);
            }
          }
        } catch (error) {
          console.warn("Meeting availability intent fallback failed:", error);
        }
      }

      if (availabilityRequest) {
        const availabilityResponse = await fetch("/api/meeting-availability", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(availabilityRequest),
        });
        if (!availabilityResponse.ok) throw new Error("Meeting availability request failed");
        const availabilityData = await availabilityResponse.json();
        const availabilityUi = availabilityData?.ui || findMeetingUiPayload(availabilityData?.message);
        if (!availabilityUi) throw new Error("Meeting availability response is missing UI data");
        const finalReply = `${availabilityUi.message || availabilityData.message || ""}\n\n${MEETING_UI_START}${JSON.stringify(availabilityUi)}${MEETING_UI_END}`;
        renderSystemReply(replyContentDiv, finalReply, true);
        rememberMessage("system", finalReply);
        messagesEl.scrollTop = messagesEl.scrollHeight;
        return;
      }

      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          inputs: options.meetingAction ? {
            meeting_action: options.meetingAction.operation,
            meeting_confirmation_token: options.meetingAction.token,
          } : {},
          query: text,
          response_mode: "streaming",
          conversation_id: chatConversationId || "",
          user: state.user || "anonymous",
          files: sendFiles.length > 0 ? sendFiles : undefined
        })
      });
      
      if (!response.ok) {
        const error = await response.json().catch(() => ({}));
        throw new Error(error.message || "助手请求失败，请稍后重试。");
      }
      
      const reader = response.body.getReader();
      const decoder = new TextDecoder("utf-8");
      let fullReply = "";
      const streamedMeetingUis = [];
      let streamedExpenseUi = null;
      let streamedInvoiceDecision = null;
      let streamedCitations = [];
      replyContentDiv.innerHTML = '<span class="assistant-typing" aria-label="思考中"><span class="assistant-typing-dot"></span><span class="assistant-typing-dot"></span><span class="assistant-typing-dot"></span></span>';
      let streamError = null;
      
      let buffer = "";
      let sseEventName = "";
      sseLoop: while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop(); // keep the last partial line
        
        for (const line of lines) {
          if (line.startsWith("event:")) {
            sseEventName = line.slice(6).trim();
            continue;
          }
          if (line.startsWith("data:")) {
            const dataStr = line.slice(5).trim();
            if (!dataStr || dataStr === "[DONE]") continue;
            try {
              const data = JSON.parse(dataStr);
              const eventName = data.event || sseEventName;
              sseEventName = "";
              const eventError = assistantStreamError(eventName, data);
              if (eventError) {
                streamError = eventError;
                try {
                  await reader.cancel();
                } catch (error) {}
                break sseLoop;
              }
              if (eventName === "node_finished") {
                const nodeMeetingUi = findMeetingUiPayload(data.data?.outputs);
                if (nodeMeetingUi) streamedMeetingUis.push(nodeMeetingUi);
                const nodeExpenseUi = findExpenseUiPayload(data.data?.outputs);
                if (nodeExpenseUi) streamedExpenseUi = nodeExpenseUi;
                if (data.data?.title === "confirmLatestInvoice") {
                  streamedInvoiceDecision = findInvoiceDecisionPayload(data.data.outputs);
                }
              }
              if (streamedMeetingUis.length || streamedExpenseUi || streamedInvoiceDecision) {
                holdStructuredCardStream = true;
                replyContentDiv.innerHTML = '<span class="assistant-typing" aria-label="思考中"><span class="assistant-typing-dot"></span><span class="assistant-typing-dot"></span><span class="assistant-typing-dot"></span></span>';
              }
              if (eventName === "message" || eventName === "agent_message") {
                fullReply += data.answer || "";
                if (!holdStructuredCardStream) {
                  const visibleStreamReply = stripThinkingContent(fullReply, false);
                  if (visibleStreamReply) {
                    renderSystemReply(replyContentDiv, fullReply, false);
                  } else {
                    replyContentDiv.innerHTML = '<span class="assistant-typing" aria-label="思考中"><span class="assistant-typing-dot"></span><span class="assistant-typing-dot"></span><span class="assistant-typing-dot"></span></span>';
                  }
                }
                messagesEl.scrollTop = messagesEl.scrollHeight;
              } else if (eventName === "message_end" || eventName === "agent_message_end") {
                if (data.conversation_id) {
                  chatConversationId = data.conversation_id;
                }
                streamedCitations = normalizeCitationResources(data.metadata?.retriever_resources);
              }
            } catch (e) {}
          }
        }
      }

      if (streamError) {
        const errorMessage = assistantErrorMessage(streamError);
        replyContentDiv.textContent = errorMessage;
        rememberMessage("system", errorMessage);
        messagesEl.scrollTop = messagesEl.scrollHeight;
        return;
      }

      if (expectsInvoiceConfirmation && !streamedInvoiceDecision) {
        const errorMessage = "报销确认未完成，请重试或联系管理员。";
        replyContentDiv.textContent = errorMessage;
        rememberMessage("system", errorMessage);
        messagesEl.scrollTop = messagesEl.scrollHeight;
        return;
      }

      const cleanFullReply = stripThinkingContent(fullReply, true);
      const replyMeetingUi = findMeetingUiPayload(cleanFullReply);
      const selectedMeetingUi = selectMeetingUiCandidate(
        replyMeetingUi ? [...streamedMeetingUis, replyMeetingUi] : streamedMeetingUis,
        queryDateRange,
      );
      const finalMeetingUi = filterMeetingUiByDateRange(selectedMeetingUi, queryDateRange);
      const finalExpenseUi = findExpenseUiPayload(cleanFullReply) || streamedExpenseUi;
      const baseFinalReply = streamedInvoiceDecision
        ? streamedInvoiceDecision.message
        : finalExpenseUi
        ? `${finalExpenseUi.message || ""}\n\n${EXPENSE_UI_START}${JSON.stringify(finalExpenseUi)}${EXPENSE_UI_END}`
        : finalMeetingUi
        ? `${finalMeetingUi.message || ""}\n\n${MEETING_UI_START}${JSON.stringify(finalMeetingUi)}${MEETING_UI_END}`
        : cleanFullReply;
      const finalReply = streamedCitations.length
        ? `${baseFinalReply}\n\n${CITATIONS_UI_START}${JSON.stringify({ schema: "chency.citations.v1", resources: streamedCitations })}${CITATIONS_UI_END}`
        : baseFinalReply;
      if (!finalReply.trim()) {
        const emptyMessage = "犇犇助手没有返回有效内容，请稍后重试。";
        replyContentDiv.textContent = emptyMessage;
        rememberMessage("system", emptyMessage);
        messagesEl.scrollTop = messagesEl.scrollHeight;
        return;
      }
      renderSystemReply(replyContentDiv, finalReply, true);
      rememberMessage("system", finalReply);
      messagesEl.scrollTop = messagesEl.scrollHeight;

      // 合规回执后追加「确认报销 / 放弃」按钮
      if (!streamedInvoiceDecision && /初步校验通过/.test(cleanFullReply)) {
        const bar = document.createElement("div");
        bar.style.cssText = "margin-top:10px;display:flex;gap:8px;";
        const cbtn = document.createElement("button");
        cbtn.type = "button";
        cbtn.textContent = "✅ 确认报销";
        cbtn.style.cssText = "background:#2563eb;color:#fff;border:none;border-radius:8px;padding:8px 16px;font-size:14px;font-weight:600;cursor:pointer;";
        const rbtn = document.createElement("button");
        rbtn.type = "button";
        rbtn.textContent = "放弃";
        rbtn.style.cssText = "background:#f1f5f9;color:#475569;border:1px solid #e2e8f0;border-radius:8px;padding:8px 16px;font-size:14px;font-weight:600;cursor:pointer;";
        const lockBoth = () => {
          cbtn.disabled = true; rbtn.disabled = true;
          cbtn.style.opacity = "0.6"; rbtn.style.opacity = "0.6";
          cbtn.style.cursor = "default"; rbtn.style.cursor = "default";
        };
        cbtn.addEventListener("click", async () => {
          if (cbtn.disabled || requestInFlight) return;
          lockBoth();
          cbtn.textContent = "正在确认...";
          const result = await sendMessage({ queryText: "确认报销", displayText: "确认报销" });
          if (result?.invoiceConfirmed) {
            cbtn.textContent = "已确认报销";
          } else {
            cbtn.disabled = false; rbtn.disabled = false;
            cbtn.style.opacity = "1"; rbtn.style.opacity = "1";
            cbtn.style.cursor = "pointer"; rbtn.style.cursor = "pointer";
            cbtn.textContent = "重试确认";
          }
        });
        rbtn.addEventListener("click", async () => {
          if (rbtn.disabled) return;
          lockBoth();
          rbtn.textContent = "已放弃";
          appendMessage("user", "放弃");
          const sysDiv = appendMessage("system", "正在处理...", { skipHistory: true });
          try {
            const r = await fetch("/invoice-proxy/api/invoices/dify/reject-latest", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ user_id: state.user || "" })
            });
            const d = await r.json();
            sysDiv.textContent = d.message || "已放弃本次报销。";
            rememberMessage("system", sysDiv.textContent);
          } catch (e) {
            sysDiv.textContent = "操作失败，请稍后再试。";
            rememberMessage("system", sysDiv.textContent);
          }
          messagesEl.scrollTop = messagesEl.scrollHeight;
        });
        bar.appendChild(cbtn);
        bar.appendChild(rbtn);
        replyContentDiv.appendChild(bar);
        messagesEl.scrollTop = messagesEl.scrollHeight;
      }
      return { invoiceConfirmed: streamedInvoiceDecision?.status === "ok" };
    } catch (err) {
      replyContentDiv.textContent = "抱歉，请求出错，请稍后再试。";
      rememberMessage("system", replyContentDiv.textContent);
    } finally {
      setSessionControlsLocked(false);
      inputEl.focus();
    }
  };

  sendBtn.addEventListener("click", sendMessage);
  dispatchAssistantPrompt = (text, { send = true } = {}) => {
    hideCommandMatches();
    if (send) {
      sendMessage({ queryText: text, displayText: text });
    } else {
      focusCommandInput(text);
    }
  };
  inputEl.addEventListener("keydown", (e) => {
    if (state.commandMatches.length > 0 && !commandMatchPanel?.hidden) {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        state.activeCommandIndex = (state.activeCommandIndex + 1) % state.commandMatches.length;
        updateActiveCommandHighlight();
        return;
      }
      if (e.key === "ArrowUp") {
        e.preventDefault();
        state.activeCommandIndex = state.activeCommandIndex <= 0
          ? state.commandMatches.length - 1
          : state.activeCommandIndex - 1;
        updateActiveCommandHighlight();
        return;
      }
      if (e.key === "Enter" && !e.shiftKey && state.activeCommandIndex >= 0) {
        e.preventDefault();
        const activeLink = commandMatchPanel.querySelector(`.command-match-item[data-command-index="${state.activeCommandIndex}"]`);
        if (activeLink) {
          activeLink.click();
          inputEl.value = "";
          inputEl.style.height = "auto";
          hideCommandMatches();
        }
        return;
      }
      if (e.key === "Escape") {
        e.preventDefault();
        hideCommandMatches();
        return;
      }
    }
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      hideCommandMatches();
      sendMessage();
    }
  });
  inputEl.addEventListener("input", function() {
    this.style.height = "auto";
    this.style.height = (this.scrollHeight) + "px";
    renderCommandMatches(this.value);
  });
}

function setAssistantExpanded(isExpanded) {
  if (!assistantPanel || assistantPanel.classList.contains("is-floating")) return;
  assistantPanel.classList.toggle("is-expanded", isExpanded);
  assistantHome?.classList.toggle("has-conversation", isExpanded);
  if (isExpanded) hideCommandMatches();
  if (assistantClose) {
    assistantClose.setAttribute("aria-label", "收起首页对话");
    assistantClose.setAttribute("title", "收起首页对话");
  }
}

function dockAssistantInline(expand = true) {
  if (!assistantPanel || !assistantInlineMount) return;
  document.getElementById("assistantHistoryLayer")?.classList.remove("open");
  document.getElementById("assistantHistoryLayer")?.setAttribute("aria-hidden", "true");
  document.getElementById("assistantHistoryToggle")?.setAttribute("aria-expanded", "false");
  assistantInlineMount.appendChild(assistantPanel);
  assistantPanel.classList.remove("is-floating");
  assistantHome?.classList.remove("assistant-is-floating");
  assistantToggle?.parentElement?.classList.remove("has-floating-panel");
  assistantPanel.classList.add("open");
  assistantPanel.setAttribute("aria-hidden", "false");
  setAssistantExpanded(expand);
  assistantToggle?.setAttribute("aria-expanded", "false");
  const assistantTitle = (window.IntelligenceHubConfig || {}).assistantTitle || "智能问答";
  assistantToggle?.setAttribute("aria-label", `在浮窗中打开${assistantTitle}`);
  assistantToggle?.setAttribute("title", "在浮窗中打开");
}

function floatAssistant() {
  if (!assistantPanel) return;
  document.getElementById("assistantHistoryLayer")?.classList.remove("open");
  document.getElementById("assistantHistoryLayer")?.setAttribute("aria-hidden", "true");
  document.getElementById("assistantHistoryToggle")?.setAttribute("aria-expanded", "false");
  document.body.appendChild(assistantPanel);
  assistantPanel.classList.add("open", "is-floating", "is-expanded");
  assistantPanel.setAttribute("aria-hidden", "false");
  assistantHome?.classList.add("has-conversation");
  assistantHome?.classList.add("assistant-is-floating");
  assistantToggle?.parentElement?.classList.add("has-floating-panel");
  assistantToggle?.setAttribute("aria-expanded", "true");
  const assistantTitle = (window.IntelligenceHubConfig || {}).assistantTitle || "智能问答";
  assistantToggle?.setAttribute("aria-label", `将${assistantTitle}放回首页`);
  assistantToggle?.setAttribute("title", "放回首页");
  if (assistantClose) {
    assistantClose.setAttribute("aria-label", "关闭浮窗并放回首页");
    assistantClose.setAttribute("title", "放回首页");
  }
  document.getElementById("assistantInput")?.focus();
}

function initAssistantResize() {
  if (!assistantPanel || !assistantResizeHandle) return;

  const desktopLayout = window.matchMedia("(min-width: 861px)");
  const minWidth = 360;
  const minHeight = 480;
  let dragState = null;

  const getLimits = () => ({
    maxWidth: Math.max(minWidth, window.innerWidth - 48),
    maxHeight: Math.max(minHeight, window.innerHeight - 120),
  });

  const clamp = (value, min, max) => Math.min(max, Math.max(min, Math.round(value)));

  const applySize = (width, height, persist = false) => {
    if (!desktopLayout.matches) return;
    const { maxWidth, maxHeight } = getLimits();
    const nextWidth = clamp(width, minWidth, maxWidth);
    const nextHeight = clamp(height, minHeight, maxHeight);
    assistantPanel.style.width = `${nextWidth}px`;
    assistantPanel.style.height = `${nextHeight}px`;
    assistantResizeHandle.setAttribute("aria-label", `当前窗口宽 ${nextWidth} 像素、高 ${nextHeight} 像素；拖动或使用方向键调整`);
    if (persist) {
      try {
        localStorage.setItem(ASSISTANT_SIZE_STORAGE_KEY, JSON.stringify({ width: nextWidth, height: nextHeight }));
      } catch (error) {
        console.warn("[Assistant] window size save failed", error);
      }
    }
  };

  const restoreSize = () => {
    if (!desktopLayout.matches) return;
    try {
      const stored = JSON.parse(localStorage.getItem(ASSISTANT_SIZE_STORAGE_KEY) || "null");
      if (Number.isFinite(stored?.width) && Number.isFinite(stored?.height)) {
        applySize(stored.width, stored.height);
      }
    } catch (error) {
      console.warn("[Assistant] window size restore failed", error);
    }
  };

  const finishDrag = (event) => {
    if (!dragState || event.pointerId !== dragState.pointerId) return;
    const rect = assistantPanel.getBoundingClientRect();
    dragState = null;
    assistantPanel.classList.remove("is-resizing");
    if (assistantResizeHandle.hasPointerCapture(event.pointerId)) {
      assistantResizeHandle.releasePointerCapture(event.pointerId);
    }
    applySize(rect.width, rect.height, true);
  };

  assistantResizeHandle.addEventListener("pointerdown", (event) => {
    if (!desktopLayout.matches || event.button !== 0 || !event.isPrimary) return;
    const rect = assistantPanel.getBoundingClientRect();
    dragState = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      width: rect.width,
      height: rect.height,
    };
    assistantPanel.classList.add("is-resizing");
    assistantResizeHandle.setPointerCapture(event.pointerId);
    event.preventDefault();
  });

  assistantResizeHandle.addEventListener("pointermove", (event) => {
    if (!dragState || event.pointerId !== dragState.pointerId) return;
    applySize(
      dragState.width - (event.clientX - dragState.startX),
      dragState.height - (event.clientY - dragState.startY),
    );
  });
  assistantResizeHandle.addEventListener("pointerup", finishDrag);
  assistantResizeHandle.addEventListener("pointercancel", finishDrag);

  assistantResizeHandle.addEventListener("keydown", (event) => {
    const direction = {
      ArrowLeft: [1, 0],
      ArrowRight: [-1, 0],
      ArrowUp: [0, 1],
      ArrowDown: [0, -1],
    }[event.key];
    if (!direction || !desktopLayout.matches) return;
    const step = event.shiftKey ? 64 : 24;
    const rect = assistantPanel.getBoundingClientRect();
    applySize(rect.width + direction[0] * step, rect.height + direction[1] * step, true);
    event.preventDefault();
  });

  window.addEventListener("resize", () => {
    if (!desktopLayout.matches) return;
    const rect = assistantPanel.getBoundingClientRect();
    applySize(rect.width, rect.height);
  });
  desktopLayout.addEventListener("change", (event) => {
    if (event.matches) restoreSize();
  });

  restoreSize();
}

function registerServiceWorker() {
  if (!("serviceWorker" in navigator)) return;

  navigator.serviceWorker.register("./sw.js").catch((error) => {
    console.warn("Service worker registration failed:", error);
  });
}

function setAccountMenu(open) {
  accountMenu.hidden = !open;
  accountToggle.setAttribute("aria-expanded", String(open));
}

assistantToggle.addEventListener("click", () => {
  if (assistantPanel.classList.contains("is-floating")) {
    dockAssistantInline(true);
    assistantHome?.scrollIntoView({ behavior: "smooth", block: "start" });
  } else {
    floatAssistant();
  }
});

assistantClose.addEventListener("click", () => {
  if (assistantPanel.classList.contains("is-floating")) {
    dockAssistantInline(true);
    assistantHome?.scrollIntoView({ behavior: "smooth", block: "start" });
  } else {
    setAssistantExpanded(false);
  }
});

catalogArea.addEventListener("click", (event) => {
  const pinBtn = event.target.closest("[data-pin-name]");
  if (pinBtn) {
    event.preventDefault();
    event.stopPropagation();
    togglePinEntry(pinBtn.dataset.pinName);
    return;
  }
  const link = event.target.closest("[data-track-name]");
  if (!link) return;
  trackEvent("click", link.dataset.trackName);
  recordLocalClick(link.dataset.trackName);
});

homeBentoGrid?.addEventListener("click", (event) => {
  const link = event.target.closest("[data-track-name]");
  if (!link) return;
  trackEvent("click", link.dataset.trackName);
  recordLocalClick(link.dataset.trackName);
});

commandMatchPanel?.addEventListener("click", (event) => {
  const link = event.target.closest("[data-track-name]");
  if (!link) return;
  trackEvent("click", link.dataset.trackName);
  recordLocalClick(link.dataset.trackName);
  const inputEl = document.getElementById("assistantInput");
  if (inputEl) {
    inputEl.value = "";
    inputEl.style.height = "auto";
  }
  hideCommandMatches();
});

document.addEventListener("click", (event) => {
  const promptTrigger = event.target.closest("[data-quick-prompt]");
  if (promptTrigger) {
    dispatchAssistantPrompt?.(promptTrigger.dataset.quickPrompt, { send: true });
    return;
  }
  const prefillTrigger = event.target.closest("[data-quick-prefill]");
  if (prefillTrigger) {
    dispatchAssistantPrompt?.(prefillTrigger.dataset.quickPrefill, { send: false });
    return;
  }
  const actionTrigger = event.target.closest("[data-quick-action]");
  if (actionTrigger?.dataset.quickAction === "upload-invoice") {
    document.querySelector("#nativeUploadBtn")?.click();
    return;
  }
  if (actionTrigger?.dataset.quickAction === "workflow-detail") {
    openWorkflowDetailModal();
    return;
  }
  const densityBtn = event.target.closest(".density-btn");
  if (densityBtn && densityBtn.dataset.density) {
    state.density = densityBtn.dataset.density === "comfortable" ? "comfortable" : "compact";
    saveDensityPref();
    syncDensityButtons();
    return;
  }
  if (commandMatchPanel && !commandMatchPanel.hidden && !event.target.closest("#assistantHome")) {
    hideCommandMatches();
  }
});

summaryRefreshBtn?.addEventListener("click", () => loadHomeSummary({ forceRefresh: true }));
workflowModalClose?.addEventListener("click", closeWorkflowDetailModal);
workflowModalRefreshBtn?.addEventListener("click", () => loadHomeSummary({ forceRefresh: true }));
workflowDetailModal?.addEventListener("click", (event) => {
  if (event.target === workflowDetailModal) closeWorkflowDetailModal();
});

accountToggle.addEventListener("click", () => setAccountMenu(accountMenu.hidden));
document.addEventListener("click", (event) => {
  if (!accountMenu.hidden && !event.target.closest(".account-profile")) setAccountMenu(false);
});
document.addEventListener("focusin", (event) => {
  if (!accountMenu.hidden && !event.target.closest(".account-profile")) setAccountMenu(false);
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !accountMenu.hidden) {
    setAccountMenu(false);
    accountToggle.focus();
    return;
  }
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
    event.preventDefault();
    focusCommandInput();
    return;
  }
  if (event.key === "/" && !event.metaKey && !event.ctrlKey && !event.altKey) {
    const activeTag = document.activeElement?.tagName;
    const isEditable = activeTag === "INPUT" || activeTag === "TEXTAREA" || document.activeElement?.isContentEditable;
    if (!isEditable) {
      event.preventDefault();
      focusCommandInput();
      return;
    }
  }
  if (event.key === "Escape") {
    if (workflowDetailModal?.getAttribute("aria-hidden") === "false") {
      closeWorkflowDetailModal();
      return;
    }
    if (commandMatchPanel && !commandMatchPanel.hidden) {
      hideCommandMatches();
      return;
    }
    const historyLayer = document.getElementById("assistantHistoryLayer");
    if (historyLayer?.classList.contains("open")) {
      document.getElementById("assistantHistoryClose")?.click();
      return;
    }
    if (assistantPanel.classList.contains("is-floating")) {
      dockAssistantInline(true);
    } else {
      setAssistantExpanded(false);
    }
  }
});

bootstrap().catch((error) => {
  catalogArea.innerHTML = `<div class="empty-state">资源数据加载失败：${escapeHtml(error.message)}</div>`;
});

const nativeUploadBtn = document.querySelector("#nativeUploadBtn");
const nativeInvoiceUpload = document.querySelector("#nativeInvoiceUpload");

if (nativeUploadBtn && nativeInvoiceUpload) {
  nativeUploadBtn.addEventListener("click", () => {
    nativeInvoiceUpload.click();
  });

  const uploadInvoices = async (files) => {
    if (files.length === 0) return;
    
    nativeInvoiceUpload.value = "";
    if (nativeInvoiceUpload.disabled) return;
    nativeInvoiceUpload.disabled = true;
    const modal = document.getElementById('invoiceResultModal');
    const modalBody = document.getElementById('invoiceModalBody');
    const modalFooter = document.getElementById('invoiceModalFooter');
    const modalTitle = document.getElementById('invoiceModalTitle');
    const closeButton = document.getElementById('invoiceModalClose');
    modalTitle.textContent = "正在上传并识别发票";
    modalFooter.replaceChildren();
    closeButton.disabled = true;
    const status = document.createElement("p");
    status.setAttribute("role", "status");
    modalBody.replaceChildren(status);
    modal.setAttribute('aria-hidden', 'false');
    const originalText = nativeUploadBtn.innerHTML;
    nativeUploadBtn.innerHTML = `<i data-lucide="loader"></i> 识别中(${files.length}张)...`;
    nativeUploadBtn.style.pointerEvents = "none";
    if (window.lucide) window.lucide.createIcons();

    const showToast = (msg, isError) => {
      let toast = document.querySelector('.toast-notification');
      if (!toast) {
        toast = document.createElement('div');
        toast.className = 'toast-notification';
        document.body.appendChild(toast);
      }
      toast.innerHTML = `<i data-lucide="${isError ? 'x-circle' : 'check-circle-2'}" style="color: ${isError ? '#dc2626' : '#16a34a'}"></i> ${msg}`;
      toast.style.borderLeftColor = isError ? '#dc2626' : '#16a34a';
      if (window.lucide) window.lucide.createIcons();
      toast.classList.add('show');
      setTimeout(() => toast.classList.remove('show'), 4000);
    };

    try {
      const results = [];
      for (const file of files) {
        status.textContent = `正在处理第 ${results.length + 1} / ${files.length} 张：${file.name}`;
        try {
          const formData = new FormData();
          formData.append("file", file);
          const res = await fetch(portalAssistant ? "/api/new/invoice" : "/invoice-proxy/api/invoices/chat-submit", {
            method: "POST",
            body: formData
          });
          const data = await res.json();
          if (!res.ok) throw new Error(data.message || data.detail || "识别失败");
          results.push({ file, success: true, invoice: data.invoice, confirm: data.confirm });
        } catch (err) {
          results.push({ file, success: false, error: err.message });
        }
      }

      modalBody.innerHTML = results.map(r => {
        if (!r.success) {
          return `
            <div style="margin-bottom: 16px; padding: 12px; border: 1px solid var(--border); border-radius: 8px;">
              <h4 style="margin: 0 0 8px 0; font-size: 14px; word-break: break-all;">${escapeHtml(r.file.name)}</h4>
              <div class="invoice-status-badge status-invalid">❌ 识别失败</div>
              <div style="color: #ef4444; margin-top: 8px; font-size: 13px;">${escapeHtml(r.error)}</div>
            </div>
          `;
        }
        
        const invoice = r.invoice;
        const amount = invoice?.amount || "未知";
        const no = invoice?.invoice_no || "未知";
        const isCompliant = invoice?.is_compliant;

        return `
          <div style="margin-bottom: 16px; padding: 12px; border: 1px solid var(--border); border-radius: 8px;">
            <h4 style="margin: 0 0 12px 0; font-size: 14px; border-bottom: 1px solid var(--border); padding-bottom: 8px; word-break: break-all;">
              ${escapeHtml(r.file.name)}
            </h4>
            <div class="invoice-detail-row">
              <div class="invoice-detail-label">发票号码</div>
              <div class="invoice-detail-value">${escapeHtml(String(no))}</div>
            </div>
            <div class="invoice-detail-row">
              <div class="invoice-detail-label">发票金额</div>
              <div class="invoice-detail-value">¥ ${escapeHtml(String(amount))}</div>
            </div>
            <div class="invoice-detail-row">
              <div class="invoice-detail-label">审核状态</div>
              <div class="invoice-detail-value">
                <span class="invoice-status-badge ${isCompliant ? 'status-compliant' : 'status-invalid'}">
                  ${isCompliant ? '✅ 合规可用' : '❌ 不合规'}
                </span>
              </div>
            </div>
            ${!isCompliant && (invoice?.non_compliance_reasons?.length > 0) ? `
              <div class="invoice-reasons" style="margin-top: 8px; padding: 8px; font-size: 13px;">
                <strong style="display: block; margin-bottom: 4px;">不合规原因：</strong>
                <ul style="margin: 0 0 0 16px;">
                  ${invoice.non_compliance_reasons.map(reason => `<li>${escapeHtml(reason)}</li>`).join('')}
                </ul>
              </div>
            ` : ''}
          </div>
        `;
      }).join('');

      const compliantInvoices = results.filter(r => r.success && r.invoice.is_compliant);
      
      if (compliantInvoices.length > 0) {
        modalFooter.innerHTML = `
          <button class="invoice-btn invoice-btn-cancel" id="invoiceBtnCancel">放弃</button>
          <button class="invoice-btn invoice-btn-confirm" id="invoiceBtnConfirm">确认提交报销 (${compliantInvoices.length}张)</button>
        `;
        
        document.getElementById('invoiceBtnCancel').onclick = () => {
          modal.setAttribute('aria-hidden', 'true');
        };
        
        document.getElementById('invoiceBtnConfirm').onclick = async () => {
          const btn = document.getElementById('invoiceBtnConfirm');
          btn.disabled = true;
          btn.innerHTML = `<i data-lucide="loader"></i> 提交中...`;
          if (window.lucide) window.lucide.createIcons();
          
          try {
            const confirmPromises = compliantInvoices.map(r => 
              portalAssistant ? fetch("/api/new/invoice/confirm", { method: "POST",
                headers: { "Content-Type": "application/json" }, body: JSON.stringify({ confirm: r.confirm }) }) :
                fetch(`/invoice-proxy/api/invoices/${r.invoice.id}/confirm`, { method: 'POST' })
            );
            const responses = await Promise.all(confirmPromises);
            if (responses.some(response => !response.ok)) throw new Error("confirmation failed");
            showToast(`✅ 已成功提交 ${compliantInvoices.length} 张发票进入报销池`);
            modal.setAttribute('aria-hidden', 'true');
            loadHomeSummary({ forceRefresh: true });
          } catch(e) {
            showToast("暂时无法确认全部结果，请核对报销记录。", true);
            btn.textContent = "请核对报销记录";
          }
        };
      } else {
        modalFooter.innerHTML = `
          <button class="invoice-btn invoice-btn-confirm" id="invoiceBtnOk">我知道了</button>
        `;
        document.getElementById('invoiceBtnOk').onclick = () => {
          modal.setAttribute('aria-hidden', 'true');
        };
      }

      document.getElementById('invoiceModalClose').onclick = () => {
        modal.setAttribute('aria-hidden', 'true');
      };

      modal.setAttribute('aria-hidden', 'false');

    } catch (err) {
      modal.setAttribute('aria-hidden', 'true');
      showToast(`❌ 内部错误：${err.message}`, true);
    } finally {
      modalTitle.textContent = "发票识别结果";
      closeButton.disabled = false;
      nativeInvoiceUpload.disabled = false;
      nativeUploadBtn.innerHTML = originalText;
      nativeUploadBtn.style.pointerEvents = "auto";
      if (window.lucide) window.lucide.createIcons();
    }
  };
  nativeInvoiceUpload.addEventListener("change", event => uploadInvoices(Array.from(event.target.files)));
  const panel = document.getElementById("assistantPanel");
  panel.addEventListener("dragover", event => {
    if (event.dataTransfer.types.includes("Files")) event.preventDefault();
  });
  for (const type of ["drop", "paste"]) {
    panel.addEventListener(type, event => {
      const transfer = event.dataTransfer || event.clipboardData;
      const files = Array.from(transfer?.files || []);
      if (!files.length) return;
      event.preventDefault();
      const pdfs = files.filter(file => file.type === "application/pdf" || /\.pdf$/i.test(file.name));
      if (pdfs.length !== files.length || nativeInvoiceUpload.disabled) {
        window.alert(nativeInvoiceUpload.disabled ? "正在处理上一批发票，请稍后再上传。" : "拖入或粘贴报销附件时，请选择 PDF 文件。");
        return;
      }
      uploadInvoices(pdfs);
    });
  }
}
