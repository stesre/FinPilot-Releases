"use strict";

const repository = "https://github.com/stesre/FinPilot-Releases";
const download = document.getElementById("download");
const version = document.getElementById("version");

fetch("https://api.github.com/repos/stesre/FinPilot-Releases/releases/latest", {
  headers: { Accept: "application/vnd.github+json" }
})
  .then(response => response.ok ? response.json() : null)
  .then(release => {
    if (!release || release.draft || release.prerelease || !/^v\d+\.\d+\.\d+$/.test(release.tag_name)) return;

    const tag = release.tag_name;
    const filename = `FinPilot-Windows-${tag}-x64.zip`;
    const href = `${repository}/releases/download/${tag}/${filename}`;
    const asset = release.assets?.find(item => item.name === filename && item.browser_download_url === href);
    if (!asset) return;

    const fallbackTag = version.textContent.trim();
    const parts = tag.slice(1).split(".").map(Number);
    const baseline = fallbackTag.slice(1).split(".").map(Number);
    const difference = parts.findIndex((part, index) => part !== baseline[index]);
    if (difference >= 0 && parts[difference] < baseline[difference]) return;

    download.href = href;
    version.textContent = tag;
    document.getElementById("release-link").href = `${repository}/releases/tag/${tag}`;
    const size = asset.size > 0 ? ` · ${Math.round(asset.size / 1000000)} MB` : "";
    document.getElementById("file-info").textContent = `${tag} · Windows x64 · ZIP${size}`;
    const date = new Date(release.published_at || "");
    if (!Number.isNaN(date.getTime())) {
      const time = document.getElementById("published");
      time.dateTime = release.published_at;
      time.textContent = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeZone: "UTC" }).format(date);
    }
    if (tag !== fallbackTag) {
      const summary = document.createElement("p");
      summary.className = "release-body";
      summary.textContent = String(release.body || "").trim() || "See the GitHub release for details.";
      document.getElementById("notes").replaceChildren(summary);
    }
  })
  .catch(() => {
    // The HTML links to the latest release if the API is unavailable.
  });
