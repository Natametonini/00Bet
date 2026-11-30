importScripts("fixed-sites.js");

const FIXED_SITES = self.BET_FIXED_SITES;

const RULESET_ID = "fixed_betting_sites";
const CUSTOM_RULE_ID_START = 1000;
let countQueue = Promise.resolve();
let rulesQueue = Promise.resolve();

async function getSettings() {
  const settings = await chrome.storage.local.get({
    enabled: true,
    customSites: [],
    blockedCounts: {}
  });
  return settings;
}

async function syncRules() {
  const { enabled, customSites } = await getSettings();
  const enabledRulesets = await chrome.declarativeNetRequest.getEnabledRulesets();
  const rulesetIsEnabled = enabledRulesets.includes(RULESET_ID);

  if (enabled && !rulesetIsEnabled) {
    await chrome.declarativeNetRequest.updateEnabledRulesets({
      enableRulesetIds: [RULESET_ID]
    });
  } else if (!enabled && rulesetIsEnabled) {
    await chrome.declarativeNetRequest.updateEnabledRulesets({
      disableRulesetIds: [RULESET_ID]
    });
  }

  function enqueueRulesSync() {
    rulesQueue = rulesQueue
      .then(syncRules)
      .catch((error) => {
        console.error("Falha ao atualizar regras:", error);
      });
  }

  const rules = enabled
    ? customSites
        .filter((site) => !FIXED_SITES.includes(site))
        .map((site, index) => ({
          id: CUSTOM_RULE_ID_START + index,
          priority: 1,
          action: {
            type: "redirect",
            redirect: { extensionPath: "/blocked.html" }
          },
          condition: {
            urlFilter: `||${site}^`,
            resourceTypes: ["main_frame"]
          }
        }))
    : [];
  const previousRules = await chrome.declarativeNetRequest.getDynamicRules();

  await chrome.declarativeNetRequest.updateDynamicRules({
    removeRuleIds: previousRules.map((rule) => rule.id),
    addRules: rules
  });
}

function isSiteMatch(hostname, site) {
  return hostname === site || hostname.endsWith(`.${site}`);
}

function recordBlockedNavigation(details) {
  if (details.frameId !== 0) {
    return;
  }

  countQueue = countQueue
    .then(async () => {
      const { enabled, customSites, blockedCounts } = await getSettings();
      if (!enabled) {
        return;
      }

      let hostname;
      try {
        hostname = new URL(details.url).hostname.toLowerCase();
      } catch {
        return;
      }

      const matchedSite = [...FIXED_SITES, ...customSites].find((site) =>
        isSiteMatch(hostname, site)
      );
      if (!matchedSite) {
        return;
      }

      await chrome.storage.local.set({
        blockedCounts: {
          ...blockedCounts,
          [matchedSite]: (blockedCounts[matchedSite] || 0) + 1
        }
      });
    })
    .catch((error) => {
      console.error("Não foi possível registrar o bloqueio:", error);
    });
}

chrome.runtime.onInstalled.addListener(() => {
  enqueueRulesSync();
});

chrome.runtime.onStartup.addListener(() => {
  enqueueRulesSync();
});

chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName === "local" && (changes.enabled || changes.customSites)) {
    enqueueRulesSync();
  }
});

chrome.webNavigation.onBeforeNavigate.addListener(recordBlockedNavigation, {
  url: [{ schemes: ["http", "https"] }]
});
