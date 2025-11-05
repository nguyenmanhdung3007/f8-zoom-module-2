import httpRequest from "./httpRequest.js";
import { clearEl, el } from "../main.js";

const artistSection = document.querySelector(".artists-section");

export function renderArtistHome(title, artists) {
  clearEl(artistSection);
  const sectionHeader = document.createElement("div");
  sectionHeader.classList.add("section-header");
  sectionHeader.innerHTML = `<h2 class="section-heading">${title}</h2>`;
  artistSection.appendChild(sectionHeader);

  const grid = document.createElement("div");
  grid.classList.add("artists-grid");

  artists.forEach((a) => {
    const card = document.createElement("div");
    card.className = "artist-card";
    card.dataset.id = a.id;
    card.dataset.type = a.type ?? "artist";

    card.innerHTML = `
                 <div class="artist-card-cover">
                  <img src="${a.image_url}" alt="${a.name ?? a.title}" />
                  <button class="artist-play-btn">
                    <i class="fas fa-play"></i>
                  </button>
                </div>
                <div class="artist-card-info">
                  <h3 class="artist-card-name">${a.name ?? a.title}</h3>
                  <p class="artist-card-type">Artist</p>
                </div>
              `;
    grid.appendChild(card);
  });

  artistSection.appendChild(grid);

  return artistSection;
}

export function skeletonArtist(count = 10) {
  clearEl(artistSection);
  const header = el("div", "section-header");
  header.innerHTML = `<h2 class="section-heading is-skeleton">Today's biggest hits</h2>`;
  const grid = el("div", "artists-grid");

  artistSection.appendChild(header);
  for (let i = 0; i < count; i++) {
    const card = el("div", "artist-card is-skeleton");
    card.innerHTML = `<div class="artist-card-cover">
                  <img src="placeholder.svg?height=160&width=160" alt="Đen" />
                  <button class="artist-play-btn">
                    <i class="fas fa-play"></i>
                  </button>
                </div>
                <div class="artist-card-info">
                  <h3 class="artist-card-name">Đen</h3>
                  <p class="artist-card-type">Artist</p>
                </div>`;
    grid.appendChild(card);
  }
  artistSection.appendChild(grid);
}

export async function renderArtistDetail(id) {
  try {
    const artist = await httpRequest.get(`artists/${id}`);
    const wrapper = document.querySelector(".content-wrapper");

    const countListener = artist.monthly_listeners.toLocaleString("en-US");

    console.log(countListener);
    const section = document.createElement("div");

    const sectionHero = document.createElement("section");
    sectionHero.classList.add("artist-hero");
    const sectionControls = document.createElement("section");
    sectionControls.classList.add("artist-controls");

    sectionHero.innerHTML = `<div class="hero-background" data-artist-id ="${id}">
              <img
                src="${artist.background_image_url}"
                alt=""
                class="hero-image"
              />
              <div class="hero-overlay"></div>
            </div>
            <div class="hero-content">
              <h1 class="artist-name">${artist.name}</h1>
              <p class="monthly-listeners">${countListener} monthly listeners</p>
            </div>`;
    sectionControls.innerHTML = `<button class="play-btn-large tooltip">
              <i class="fas fa-play"></i>
              <span class="tooltiptext-up">Pause </span>
            </button>`;

    section.appendChild(sectionHero);
    section.appendChild(sectionControls);

    wrapper.appendChild(section);
  } catch (error) {
    console.log(error);
  }
}
