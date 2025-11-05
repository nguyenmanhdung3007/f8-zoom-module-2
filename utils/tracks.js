import httpRequest from "./httpRequest.js";
import { clearEl, el } from "../main.js";

const hitSection = document.querySelector(".hits-section");

export function renderTrack(title, tracks) {
  try {
    clearEl(hitSection);
    const sectionHeader = document.createElement("div");
    sectionHeader.classList.add("section-header");
    sectionHeader.innerHTML = `<h2 class="section-heading">${title}</h2>`;
    hitSection.appendChild(sectionHeader);

    const grid = document.createElement("div");
    grid.classList.add("hits-grid");

    tracks.forEach((t) => {
      const card = document.createElement("div");
      card.className = "hit-card";
      card.dataset.id = t.id;
      card.dataset.type = t.type ?? "track";

      card.innerHTML = `
                <div class="hit-card-cover">
                  <img
                    src="${t.image_url}"
                    alt="${t.title}"
                  />
                  <button class="hit-play-btn">
                    <i class="fas fa-play"></i>
                  </button>
                </div>
                <div class="hit-card-info">
                  <h3 class="hit-card-title">${t.title ?? "Unknown"}</h3>
                  <p class="hit-card-artist">${
                    t.artist_name ?? t.additional_info.artist_name
                  }</p>
                </div>
              `;
      grid.appendChild(card);
    });

    hitSection.appendChild(grid);

    return hitSection;
    console.log(123);
  } catch (error) {
    console.log(error);
  }
}
