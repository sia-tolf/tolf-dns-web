const checkCard = document.getElementById("checkCard");
const domainInput = document.getElementById("domain");
const checkButton = document.getElementById("checkButton");
const message = document.getElementById("message");
const result = document.getElementById("result");
const resultTitle = document.getElementById("resultTitle");
const resultDescription = document.getElementById("resultDescription");
const routeExplanation = document.getElementById("routeExplanation");
const routeStatus = document.getElementById("routeStatus");
const answerIpv4 = document.getElementById("answerIpv4");
const answerIpv6 = document.getElementById("answerIpv6");
const answerDnsTime = document.getElementById("answerDnsTime");
const answerResolver = document.getElementById("answerResolver");
const answerProtocol = document.getElementById("answerProtocol");
const answerNode = document.getElementById("answerNode");
const analysisBlock = document.getElementById("analysisBlock");
const analysisText = document.getElementById("analysisText");
const measurementsBlock = document.getElementById("measurementsBlock");
const measurements = document.getElementById("measurements");
const technicalDetails = document.getElementById("technicalDetails");
const deviceCard = document.getElementById("deviceCard");
const addDeviceButton = document.getElementById("addDeviceButton");
const deviceForm = document.getElementById("deviceForm");
const deviceName = document.getElementById("deviceName");
const createDeviceButton = document.getElementById("createDeviceButton");
const cancelDeviceButton = document.getElementById("cancelDeviceButton");
const deviceMessage = document.getElementById("deviceMessage");
const setupBox = document.getElementById("setupBox");
const deviceList = document.getElementById("deviceList");
const platformOptions = document.getElementById("platformOptions");
const windowsRestoreButton = document.getElementById("windowsRestoreButton");
const otherDeviceButton = document.getElementById("otherDeviceButton");
const otherDeviceHelp = document.getElementById("otherDeviceHelp");
let selectedPlatform = "ios";

function routeLabel(route) {
  if (route === "local") return t("routeLocal");
  if (route === "russia") return t("routeRussia");
  if (route === "quad9_ecs") return t("routeGlobal");
  return route || "—";
}

function diagnosticRouteLabel(route) {
  if (route === "local") return "Quad9";
  if (route === "russia") return "Yandex DNS";
  if (route === "quad9_ecs") return "Quad9 ECS";
  return route || "—";
}

let lastRouteData = null;
let lastDevicesData = null;

function showMessage(text, error = false) {
  message.textContent = text;
  message.classList.toggle("error", error);
  message.classList.remove("hidden");
}

function hideMessage() {
  message.classList.add("hidden");
}

function formatMs(value) {
  if (typeof value !== "number") return "—";

  const locale =
    currentLanguage === "ru" ? "ru-RU" :
    currentLanguage === "lv" ? "lv-LV" :
    "en-GB";

  const number = new Intl.NumberFormat(locale, {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1
  }).format(value);

  return `${number} ${currentLanguage === "en" ? "ms" : "мс"}`;
}

 function measurementForRoute(data, route) {
  const items = Array.isArray(data.measurements) ? data.measurements : [];
  return items.find(item => item.route === route) || null;
}

function render(data) {
  lastRouteData = data;
  hideMessage();

  routeExplanation.classList.add("hidden");
  resultTitle.textContent = "";
  resultDescription.textContent = "";

  const live = data.lookup || null;

  if (live?.fallbackUsed && live?.resolver) {
    resultTitle.textContent = t("fallbackTitle");
    resultDescription.textContent = t("fallbackText")
      .replace("{resolver}", live.resolver)
      .replace("{preferred}", live.preferredResolver || "основной резолвер");
    routeExplanation.classList.remove("hidden");
  }

  const activeMeasurement = measurementForRoute(data, data.effectiveRoute);

  const addresses = Array.isArray(live?.addresses)
    ? live.addresses
    : (activeMeasurement?.bestIp ? [activeMeasurement.bestIp] : []);

  const ipv4 = addresses.filter(value => !String(value).includes(":"));
  const ipv6 = addresses.filter(value => String(value).includes(":"));
  answerIpv4.textContent = ipv4.length ? ipv4.join(", ") : "—";
  answerIpv6.textContent = ipv6.length ? ipv6.join(", ") : "—";
  answerDnsTime.textContent = formatMs(
    typeof live?.dnsLatencyMs === "number"
      ? live.dnsLatencyMs
      : activeMeasurement?.dnsLatencyMs
  );
  answerResolver.textContent = live?.resolver || "—";
  answerProtocol.textContent = live?.protocol || "—";
  const nodeName = live?.node || data.node || "—";
  answerNode.textContent =
    currentLanguage === "ru" && nodeName.toLowerCase() === "riga"
      ? "Рига"
      : nodeName;

  if (data.fallbackActive) {
    routeStatus.textContent = t("fallback");
  } else if (data.healthStatus === "available") {
    routeStatus.textContent = t("normal");
  } else if (data.healthStatus === "unavailable") {
    routeStatus.textContent = t("unavailable");
  } else {
    routeStatus.textContent = t("unknown");
  }

  if (data.analysis) {
    const a = data.analysis;

    const locale =
      currentLanguage === "ru" ? "ru-RU" :
      currentLanguage === "lv" ? "lv-LV" : "en-GB";
    const gain = typeof a.gainVsSecondPercent === "number"
      ? new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(a.gainVsSecondPercent)
      : "—";
    const currentResolver = live?.resolver || diagnosticRouteLabel(data.effectiveRoute);

    analysisText.textContent =
      a.recommendedRoute === "no-override"
        ? t("detailsNoSwitch")
            .replace("{samples}", a.samples ?? "—")
            .replace("{gain}", gain)
            .replace("{resolver}", currentResolver)
        : t("detailsSelected")
            .replace("{samples}", a.samples ?? "—")
            .replace("{gain}", gain)
            .replace("{resolver}", diagnosticRouteLabel(a.recommendedRoute));

    analysisBlock.classList.remove("hidden");
  } else {
    analysisBlock.classList.add("hidden");
  }

  measurements.innerHTML = "";

  if (Array.isArray(data.measurements) && data.measurements.length) {
    for (const item of data.measurements) {
      const row = document.createElement("div");
      row.className = "measurement";

      const name = document.createElement("div");
      name.className = "measurement-route";
      name.textContent = diagnosticRouteLabel(item.route);

      const detail = document.createElement("div");
      detail.className = "measurement-detail";
      detail.textContent =
        `${item.bestIp || t("noAddress")} · DNS ${formatMs(item.dnsLatencyMs)}`;

      const total = document.createElement("div");
      total.className = "measurement-total";
      total.textContent = formatMs(item.totalMs);

      row.append(name, detail, total);
      measurements.appendChild(row);
    }

    measurementsBlock.classList.remove("hidden");
  } else {
    measurementsBlock.classList.add("hidden");
  }

  const hasDetails =
    Boolean(data.analysis) ||
    (Array.isArray(data.measurements) && data.measurements.length > 0);

  technicalDetails.classList.toggle("hidden", !hasDetails);
  if (!hasDetails) technicalDetails.open = false;

  result.classList.remove("hidden");
}

async function checkDomain() {
  const domain = domainInput.value.trim();

  if (!domain) {
    result.classList.add("hidden");
    showMessage(t("enterDomain"), true);
    return;
  }

  checkButton.disabled = true;
  result.classList.add("hidden");
  showMessage(t("checking"));

  try {
    const data = await apiRequest(
      `/dns/route-check?domain=${encodeURIComponent(domain)}`
    );

    render(data);
  } catch (error) {
    result.classList.add("hidden");

    if (error.status === 401) {
      returnToTolf();
    } else {
      showMessage(error.message || t("checkFailed"), true);
    }
  } finally {
    checkButton.disabled = false;
  }
}

function showSignedIn() {
  deviceCard.classList.remove("hidden");
  checkCard.classList.remove("hidden");
  loadDevices();
}

function deviceMessageShow(text, error = false) {
  deviceMessage.textContent = text;
  deviceMessage.classList.toggle("error", error);
  deviceMessage.classList.remove("hidden");
}

function renderDevices(data) {
  lastDevicesData = data;
  const items = Array.isArray(data?.devices)
    ? data.devices.filter(item => item.state !== "revoked")
    : [];
  deviceList.textContent = "";

  if (!items.length) {
    const empty = document.createElement("p");
    empty.className = "empty-state";
    empty.textContent = t("noDevices");
    deviceList.appendChild(empty);
    return;
  }

  for (const item of items) {
    const row = document.createElement("div");
    row.className = "device-row";

    const info = document.createElement("div");
    const name = document.createElement("strong");
    name.textContent = item.name || t("device");
    const meta = document.createElement("span");
    const seen = item.lastSeenAt ? new Date(item.lastSeenAt) : null;
    const lastSeen = seen && !Number.isNaN(seen.getTime())
      ? new Intl.DateTimeFormat(
          { en: "en-GB", ru: "ru-RU", lv: "lv-LV" }[currentLanguage] || "en-GB",
          { dateStyle: "medium", timeStyle: "short" }
        ).format(seen)
      : null;
    meta.textContent = lastSeen
      ? t("lastDnsQuery").replace("{time}", lastSeen)
      : t("accessIssued");
    info.append(name, meta);
    row.appendChild(info);

    {
      const revoke = document.createElement("button");
      revoke.type = "button";
      revoke.className = "danger";
      revoke.textContent = t("revoke");
      revoke.onclick = async () => {
        revoke.disabled = true;
        try {
          await apiRequest(`/dns/devices/${encodeURIComponent(item.id)}/revoke`, {
            method: "POST", body: "{}"
          });
          if (setupBox.dataset.deviceId === item.id) {
            setupBox.classList.add("hidden");
            setupBox.textContent = "";
            delete setupBox.dataset.deviceId;
          }
          await loadDevices();
          deviceMessageShow(t("revokeNotice"), true);
        } catch (error) {
          deviceMessageShow(error.message || t("revokeFailed"), true);
          revoke.disabled = false;
        }
      };
      row.appendChild(revoke);
    }

    deviceList.appendChild(row);
  }
}

async function loadDevices() {
  try {
    renderDevices(await apiRequest("/dns/devices", { method: "GET" }));
  } catch (error) {
    if (error.status === 401) returnToTolf();
    else deviceMessageShow(error.message || t("loadDevicesFailed"), true);
  }
}

function selectDevicePlatform(platform) {
  selectedPlatform = platform;
  platformOptions.querySelectorAll("[data-platform]").forEach(item => {
    const active = item.dataset.platform === platform;
    item.classList.toggle("active", active);
    item.setAttribute("aria-pressed", String(active));
  });
  otherDeviceButton?.classList.toggle("active", platform === "other");
  otherDeviceButton?.setAttribute("aria-pressed", String(platform === "other"));
  otherDeviceButton?.setAttribute("aria-expanded", String(platform === "other"));
  otherDeviceHelp?.classList.toggle("hidden", platform !== "other");
  windowsRestoreButton.classList.toggle("hidden", platform !== "windows");
  if (!deviceName.value.trim()) {
    deviceName.placeholder = platform === "ios" ? "iPad" :
      platform === "android" ? "Android" :
      platform === "windows" ? "Windows 11 PC" : t("device");
  }
}

platformOptions.addEventListener("click", event => {
  const button = event.target.closest("[data-platform]");
  if (button) selectDevicePlatform(button.dataset.platform);
});
otherDeviceButton?.addEventListener("click", () => {
  selectDevicePlatform("other");
  deviceName.focus();
});

windowsRestoreButton.addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(buildWindowsSmartDnsRestore());
    deviceMessageShow(t("windowsRestoreCopied"));
  } catch (_) {
    deviceMessageShow(t("windowsCopyFailed"), true);
  }
});

function closeDeviceSetup() {
  deviceForm.classList.add("hidden");
  addDeviceButton.classList.remove("hidden");
  deviceMessage.classList.add("hidden");
}

addDeviceButton.addEventListener("click", () => {
  setupBox.classList.add("hidden");
  deviceForm.classList.remove("hidden");
  addDeviceButton.classList.add("hidden");
  deviceName.focus();
});

cancelDeviceButton.addEventListener("click", closeDeviceSetup);

createDeviceButton.addEventListener("click", async () => {
  const name = deviceName.value.trim();
  if (!name) {
    deviceMessageShow(t("enterDevice"), true);
    return;
  }

  createDeviceButton.disabled = true;
  setupBox.classList.add("hidden");

  try {
    const data = await apiRequest("/dns/devices", {
      method: "POST",
      body: JSON.stringify({ name })
    });

    deviceName.value = "";
    deviceForm.classList.add("hidden");
    addDeviceButton.classList.remove("hidden");
    setupBox.textContent = "";
    setupBox.dataset.deviceId = data.device?.id || "";

    const title = document.createElement("strong");
    title.className = "setup-ready-title";
    title.textContent =
      (selectedPlatform === "ios" ? t("profileReady") :
       selectedPlatform === "windows" ? t("windowsReady") : t("manualReady"))
        .replace("{name}", data.device?.name || name);
    setupBox.appendChild(title);

    if (selectedPlatform === "ios" && data.iosProfileUrl) {
      const link = document.createElement("a");
      link.className = "profile-link primary-link";
      const installUrl = new URL(String(data.iosProfileUrl || ""), window.location.href);
      installUrl.hostname = "config.tolf.is";
      installUrl.search = "";
      installUrl.pathname = installUrl.pathname.replace(/\/download\/?$/, "").replace(/\/$/, "") + "/download";
      link.href = installUrl.toString();
      link.textContent = t("installNow");
      setupBox.appendChild(link);

      const details = document.createElement("details");
      details.className = "manual-details";
      const summary = document.createElement("summary");
      summary.textContent = t("manualSetup");
      const manualText = document.createElement("p");
      manualText.textContent = t("manualSetupText");
      const endpointRow = document.createElement("div");
      endpointRow.className = "endpoint-copy-row";
      const endpoint = document.createElement("code");
      endpoint.textContent = data.dohUrl || "";
      const copy = document.createElement("button");
      copy.type = "button";
      copy.className = "copy-endpoint";
      copy.setAttribute("aria-label", t("copyLink"));
      copy.title = t("copyLink");
      copy.innerHTML = '<span aria-hidden="true"></span>';
      copy.addEventListener("click", async () => {
        try {
          await navigator.clipboard.writeText(data.dohUrl || "");
          copy.classList.add("copied");
          copy.title = t("linkCopied");
          setTimeout(() => { copy.classList.remove("copied"); copy.title = t("copyLink"); }, 1600);
        } catch (_) {}
      });
      endpointRow.append(endpoint, copy);
      const note = document.createElement("p");
      note.textContent = t("privateEndpoint");
      const expiry = document.createElement("p");
      expiry.className = "profile-expiry";
      expiry.textContent = t("profileLinkExpires");
      details.append(summary, manualText, endpointRow, note, expiry);
      setupBox.appendChild(details);
    } else if (selectedPlatform === "windows") {
      const script = buildWindowsSmartDnsSetup(data.dohUrl || "");
      const instructions = document.createElement("p");
      instructions.textContent = t("windowsSetupInstructions");
      const copy = document.createElement("button");
      copy.type = "button";
      copy.className = "primary windows-setup-copy";
      copy.textContent = t("windowsSetupCopy");
      copy.addEventListener("click", async () => {
        try {
          await navigator.clipboard.writeText(script);
          copy.textContent = t("windowsSetupCopied");
          setTimeout(() => { copy.textContent = t("windowsSetupCopy"); }, 2000);
        } catch (_) {
          deviceMessageShow(t("windowsCopyFailed"), true);
        }
      });
      const windows10 = document.createElement("p");
      windows10.textContent = t("windows10Notice");
      const details = document.createElement("details");
      details.className = "windows-setup-preview";
      const summary = document.createElement("summary");
      summary.textContent = t("windowsViewScript");
      const preview = document.createElement("pre");
      preview.textContent = script;
      details.append(summary, preview);
      setupBox.append(instructions, copy, windows10, details);
    } else {
      const manualText = document.createElement("p");
      manualText.textContent = t("manualSetupText");
      const endpoint = document.createElement("code");
      endpoint.textContent = data.dohUrl || "";
      const note = document.createElement("p");
      note.textContent = t("privateEndpoint");
      setupBox.append(manualText, endpoint, note);
    }

    setupBox.classList.remove("hidden");
    deviceMessage.classList.add("hidden");
    await loadDevices();
  } catch (error) {
    deviceMessageShow(error.message || t("createFailed"), true);
  } finally {
    createDeviceButton.disabled = false;
  }
});

function refreshDynamicContent() {
  applyLanguage();
  if (lastRouteData) render(lastRouteData);
  if (lastDevicesData) renderDevices(lastDevicesData);
}

applyLanguage();

function returnToTolf() {
  window.location.replace("https://tolf.is/");
}

async function loadSession() {
  try {
    await apiRequest("/me", { method: "GET" });
    showSignedIn();
  } catch {
    returnToTolf();
  }
}

checkButton.addEventListener("click", checkDomain);

domainInput.addEventListener("keydown", event => {
  if (event.key === "Enter") {
    checkDomain();
  }
});

loadSession();
