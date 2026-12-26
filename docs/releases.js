"use strict";

const repository = "https://github.com/stesre/FinPilot-Releases";
const download = document.getElementById("download");
const version = document.getElementById("version");

function renderNotes(body) {
  const fragment = document.createDocumentFragment();
  let list;
  for (const raw of body.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) {
      list = null;
      continue;
    }
    if (line.startsWith("- ")) {
      if (!list) {
        list = document.createElement("ul");
        fragment.append(list);
      }
      const item = document.createElement("li");
      const parts = line.slice(2).split(/\*\*([^*]+)\*\*/);
      parts.forEach((text, index) => {
        if (index % 2 === 0) {
          item.append(text);
        } else {
          const label = document.createElement("strong");
          label.textContent = text;
          item.append(label);
        }
      });
      list.append(item);
      continue;
    }
    list = null;
    const heading = line.match(/^#{2,6}\s+(.+)$/);
    const element = document.createElement(heading ? "h4" : "p");
    element.textContent = heading ? heading[1] : line;
    fragment.append(element);
  }
  document.getElementById("notes").replaceChildren(fragment);
}

function renderScreenshots(tag, assets) {
  const gallery = document.getElementById("release-gallery");
  const screenshots = assets.filter(asset =>
    /^screenshot-\d{2}-[a-z0-9]+(?:-[a-z0-9]+)*\.png$/.test(asset.name) &&
    asset.state === "uploaded" &&
    asset.browser_download_url === `${repository}/releases/download/${tag}/${asset.name}`
  ).sort((first, second) => first.name.localeCompare(second.name));
  if (!screenshots.length) return;
  gallery.replaceChildren();

  for (const asset of screenshots) {
    const label = asset.name.slice("screenshot-01-".length, -4).replace(/-/g, " ");
    const caption = label[0].toUpperCase() + label.slice(1);
    const figure = document.createElement("figure");
    const link = document.createElement("a");
    link.href = asset.browser_download_url;
    const image = document.createElement("img");
    image.src = link.href;
    image.alt = caption;
    image.loading = "lazy";
    const description = document.createElement("figcaption");
    description.textContent = caption;
    link.append(image);
    figure.append(link, description);
    gallery.append(figure);
  }
  document.getElementById("release-screenshots-title").textContent = `New in ${tag}`;
  document.getElementById("release-screenshots").hidden = false;
}

fetch("https://api.github.com/repos/stesre/FinPilot-Releases/releases/latest", {
  headers: { Accept: "application/vnd.github+json" }
})
  .then(response => response.ok ? response.json() : null)
  .then(release => {
    if (!release || release.draft || release.prerelease || !/^v\d+\.\d+\.\d+$/.test(release.tag_name)) return;

    const tag = release.tag_name;
    const filename = `FinPilot-Windows-${tag}-x64.zip`;
    const href = `${repository}/releases/download/${tag}/${filename}`;
    const assets = Array.isArray(release.assets) ? release.assets : [];
    const asset = assets.find(item => item.name === filename && item.state === "uploaded" && item.browser_download_url === href);
    if (!asset) return;

    const fallbackTag = version.textContent.trim();
    const parts = tag.slice(1).split(".").map(Number);
    const baseline = fallbackTag.slice(1).split(".").map(Number);
    const difference = parts.findIndex((part, index) => part !== baseline[index]);
    if (difference >= 0 && parts[difference] < baseline[difference]) return;

    const installer = document.getElementById("installer");
    const setupName = `FinPilot-Windows-${tag}-x64-Setup.exe`;
    const setupURL = `${repository}/releases/download/${tag}/${setupName}`;
    const setup = assets.find(item => item.name === setupName && item.state === "uploaded" &&
      item.size > 0 && item.browser_download_url === setupURL);
    installer.hidden = !setup;
    if (setup) installer.href = setupURL;
    if (!setup) document.getElementById("instructions").textContent = "Extract the portable ZIP and run FinPilot.exe.";
    download.href = href;
    version.textContent = tag;
    document.getElementById("release-link").href = `${repository}/releases/tag/${tag}`;
    document.getElementById("file-info").textContent = `${tag} · Windows x64 · MPV included`;
    const date = new Date(release.published_at || "");
    if (!Number.isNaN(date.getTime())) {
      const time = document.getElementById("published");
      time.dateTime = release.published_at;
      time.textContent = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeZone: "UTC" }).format(date);
    }
    const notes = String(release.body || "").trim();
    if (tag !== fallbackTag || /^## What's new\?/m.test(notes)) {
      renderNotes(notes || "See the GitHub release for details.");
    }
    renderScreenshots(tag, assets);
  })
  .catch(() => {
    // Keep the verified downloads from the static page when GitHub is unavailable.
  });
