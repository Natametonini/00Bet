const FIXED_SITES = window.BET_FIXED_SITES;

const enabledToggle = document.querySelector("#enabledToggle");
const statusText = document.querySelector("#statusText");
const totalCount = document.querySelector("#totalCount");
const siteForm = document.querySelector("#siteForm");
const siteInput = document.querySelector("#siteInput");
const formMessage = document.querySelector("#formMessage");
const customSitesList = document.querySelector("#customSites");
const emptyMessage = document.querySelector("#emptyMessage");
const fixedSitesList = document.querySelector("#fixedSites");

let state = {
  enabled: true,
  customSites: [],
  blockedCounts: {}
};

function renderSite(site, count, removable) {
  const item = document.createElement("li");
  item.className = "site-item";

  const label = document.createElement("span");
  label.className = "site-name";
  label.textContent = site;

  const actions = document.createElement("div");
  actions.className = "site-actions";

  const siteCount = document.createElement("span");
  siteCount.className = "site-count";
  siteCount.textContent = String(count || 0);
  siteCount.setAttribute("aria-label", `${count || 0} bloqueios`);
  actions.append(siteCount);

  if (removable) {
    const removeButton = document.createElement("button");
    removeButton.className = "remove-button";
    removeButton.type = "button";
    removeButton.textContent = "Remover";
    removeButton.setAttribute("aria-label", `Remover ${site}`);
    removeButton.addEventListener("click", () => removeSite(site));
    actions.append(removeButton);
  }

  item.append(label, actions);
  return item;
}

function render() {
  enabledToggle.checked = state.enabled;
  statusText.textContent = state.enabled ? "Ativo" : "Desativado";
  statusText.classList.toggle("inactive", !state.enabled);

  const total = Object.values(state.blockedCounts).reduce(
    (sum, count) => sum + (Number(count) || 0),
    0
  );
  totalCount.textContent = String(total);

  customSitesList.replaceChildren();
  state.customSites.forEach((site) => {
    customSitesList.append(
      renderSite(site, state.blockedCounts[site] || 0, true)
    );
  });
  emptyMessage.hidden = state.customSites.length > 0;

  fixedSitesList.replaceChildren();
  FIXED_SITES.forEach((site) => {
    fixedSitesList.append(
      renderSite(site, state.blockedCounts[site] || 0, false)
    );
  });
}

async function loadState() {
  state = await chrome.storage.local.get({
    enabled: true,
    customSites: [],
    blockedCounts: {}
  });
  render();
}

function normalizeSite(value) {
  const trimmed = value.trim();
  const candidate = /^[a-zA-Z][a-zA-Z\d+.-]*:/.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;
  const url = new URL(candidate);

  if (!["http:", "https:"].includes(url.protocol) || url.username || url.password) {
    throw new Error("Informe um endereço web válido.");
  }

  const hostname = url.hostname.toLowerCase().replace(/^www\./, "");
  if (!hostname || !hostname.includes(".")) {
    throw new Error("Informe um domínio válido, como exemplo.com.");
  }
  return hostname;
}

async function removeSite(site) {
  try {
    const customSites = state.customSites.filter((item) => item !== site);
    await chrome.storage.local.set({ customSites });
    formMessage.textContent = "";
  } catch (error) {
    formMessage.textContent = "Não foi possível remover o site. Tente novamente.";
    console.error("Falha ao remover site:", error);
  }
}

enabledToggle.addEventListener("change", async () => {
  enabledToggle.disabled = true;
  try {
    await chrome.storage.local.set({ enabled: enabledToggle.checked });
  } catch (error) {
    formMessage.textContent = "Não foi possível alterar o bloqueador.";
    console.error("Falha ao alterar status:", error);
    await loadState();
  } finally {
    enabledToggle.disabled = false;
  }
});

siteForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  formMessage.textContent = "";

  let site;
  try {
    site = normalizeSite(siteInput.value);
  } catch (error) {
    formMessage.textContent = error.message;
    return;
  }

  if (FIXED_SITES.includes(site) || state.customSites.includes(site)) {
    formMessage.textContent = "Esse domínio já está na lista.";
    return;
  }

  try {
    await chrome.storage.local.set({
      customSites: [...state.customSites, site]
    });
    siteInput.value = "";
    formMessage.textContent = "Site adicionado à lista de bloqueio.";
  } catch (error) {
    formMessage.textContent = "Não foi possível salvar o site. Tente novamente.";
    console.error("Falha ao salvar site:", error);
  }
});

chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName !== "local") {
    return;
  }
  for (const key of ["enabled", "customSites", "blockedCounts"]) {
    if (changes[key]) {
      state[key] = changes[key].newValue;
    }
  }
  render();
});

loadState().catch((error) => {
  formMessage.textContent = "Não foi possível carregar as configurações.";
  console.error("Falha ao carregar configurações:", error);
});