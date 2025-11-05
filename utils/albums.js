import httpRequest from "./httpRequest.js";
import { clearEl, el } from "../main.js";

const albumSection = document.querySelector(".albums-section");

export function renderAlbum(title, albums) {
  clearEl(albumSection);
  const sectionHeader = document.createElement("div");
  sectionHeader.classList.add("section-header");
  sectionHeader.innerHTML = `<h2 class="section-heading">${title}</h2>`;
  albumSection.appendChild(sectionHeader);

  const grid = document.createElement("div");
  grid.classList.add("artists-grid");

  albums.forEach((a) => {
    const card = document.createElement("div");
    card.className = "hit-card";
    card.dataset.id = a.id;
    card.dataset.type = a.type ?? "album";

    card.innerHTML = `
                 <div class="artist-card-cover">
                  <img src="${a.cover_image_url ?? a.image_url}" alt="${
      a.title
    }" />
                  <button class="artist-play-btn">
                    <i class="fas fa-play"></i>
                  </button>
                </div>
                <div class="artist-card-info">
                  <h3 class="artist-card-name">${a.title}</h3>
                  <p class="artist-card-type">${
                    a.artist_name ?? a.additional_info.artist_name
                  }</p>
                </div>
              `;
    grid.appendChild(card);
  });

  albumSection.appendChild(grid);

  return albumSection;
}
