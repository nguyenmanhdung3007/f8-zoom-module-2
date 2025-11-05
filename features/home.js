import { createNode } from "../main.js";
import { skeletonArtist } from "../utils/artists.js";
import httpRequest from "../utils/httpRequest.js";

class Home {
  constructor() {
    // lấy DOM của biggest hits và popular artist
    this.homeHits = document.querySelector(".hits-section");
    this.homeArtists = document.querySelector(".artists-section");

    // lấy trang detail
    this.homeContent = document.querySelector(".home-content");
    this.detailContent = document.querySelector(".detail-content");

    this.homeCache = null;

    this.handleClickContentHandler = this._handleClickContent.bind(this);
  }

  init() {
    this._showHome();
    this._getHomeData();

    this._addEventListener();
  }

  _showHome() {
    this.homeContent.classList.remove("hidden");
    this.detailContent.classList.add("hidden");
  }

  async _getHomeData() {
    try {
      await Promise.all([
        // render tracks thịnh hành
        // this._renderHomeTracks(),

        // render playlist để tiện làm các thứ khác
        this._renderHomePlaylist(),

        //render popular artist
        this._renderHomeArtists(),
      ]);
    } catch (error) {
      console.log("Lỗi khi render trang Home: ", error);
    }
  }

  //render skeleton khi loading
  _renderSkeleton(count, type, container, hasHeading) {
    if (!container) return;
    const skeletonHtml = this._generateSkeletonHtml(count, type, hasHeading);
    container.innerHTML = skeletonHtml;
  }

  // khởi tạo skeleton
  _generateSkeletonHtml(count, type, hasHeading) {
    let skeleton = "";
    let html = "";
    for (let i = 1; i < count; i++) {
      html += `<div class="skeleton-card">
                  <div class="skeleton-card-cover">
                    <img src="placeholder.svg?height=160&width=160" />
                  </div>
                  <div class="skeleton-info">
                    <h3 class="skeleton-card-title"></h3>
                    <p class="skeleton-card-subtitle"></p>
                  </div>
                </div>`;
    }

    // nếu có heading thêm heading
    if (hasHeading) {
      html = `<div class="hits-grid">${html}</div>`;
      const header = `<div class="section-header">
                <h2 class="section-heading is-skeleton">${hasHeading}</h2>
              </div>`;
      skeleton += header;
    }

    skeleton += html;

    return skeleton;
  }

  async _renderHomeTracks() {
    this._renderSkeleton(6, "track", this.homeHits, "Today's biggest hits");
    try {
      const trackData = await httpRequest.get("tracks/trending?limit=20");
      this._renderTrack(trackData.tracks, "Today's biggest hits");
    } catch (error) {
      console.log("Lỗi khi render tracks: ", error);
    }
  }

  _renderTrack(tracks, title) {
    this.homeHits.innerHTML = "";
    const sectionHeader = createNode(
      "div",
      "section-header",
      `<h2 class="section-heading">${title}</h2>`
    );
    this.homeHits.appendChild(sectionHeader);

    const grid = createNode("div", "hits-grid");

    tracks.forEach((t) => {
      const card = createNode("div", "hit-card allow-context");
      console.log(card);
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

    this.homeHits.appendChild(grid);
  }

  async _renderHomeArtists() {
    this._renderSkeleton(6, "artists", this.homeArtists, "Popular artists");

    try {
      const artistData = await httpRequest.get("artists/trending?limit=20");
      this._renderArtists(artistData.artists, "Popular artists");
    } catch (error) {
      console.log(error);
    }
  }

  _renderArtists(artists, title) {
    this.homeArtists.innerHTML = "";
    const sectionHeader = createNode(
      "div",
      "section-header",
      `<h2 class="section-heading">${title}</h2>`
    );
    this.homeArtists.appendChild(sectionHeader);

    const grid = createNode("div", "artists-grid");

    artists.forEach((a) => {
      const card = createNode("div", "artist-card");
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

    this.homeArtists.appendChild(grid);
  }

  async _renderHomePlaylist() {
    this._renderSkeleton(
      6,
      "playlists",
      this.homeHits,
      "Today's biggest playlists"
    );
    try {
      const playlistData = await httpRequest.get("playlists?limit=20&offset=0");
      this._renderPlaylists(
        playlistData.playlists,
        "Today's biggest playlists"
      );
    } catch (error) {
      console.log("Lỗi khi render tracks: ", error);
    }
  }

  _renderPlaylists(playlists, title) {
    this.homeHits.innerHTML = "";
    const sectionHeader = createNode(
      "div",
      "section-header",
      `<h2 class="section-heading">${title}</h2>`
    );
    this.homeHits.appendChild(sectionHeader);

    const grid = createNode("div", "hits-grid");

    playlists.forEach((p) => {
      const card = createNode("div", "hit-card");
      card.dataset.id = p.id;
      card.dataset.type = p.type ?? "playlist";

      card.innerHTML = `
                <div class="hit-card-cover">
                  <img
                    src="${
                      p.image_url ?? "placeholder.svg?height=160&width=160"
                    }"
                    alt="${p.name ?? "img description"}"
                  />
                  <button class="hit-play-btn">
                    <i class="fas fa-play"></i>
                  </button>
                </div>
                <div class="hit-card-info">
                  <h3 class="hit-card-title">${p.name ?? "Unknown"}</h3>
                  <p class="hit-card-artist">${
                    p.user_username ?? p.user_display_name ?? "Unknown"
                  }</p>
                </div>
              `;
      grid.appendChild(card);
    });

    this.homeHits.appendChild(grid);
  }

  // thêm hàm lắng nghe sự kiện trên home
  _addEventListener() {
    if (this.homeHits) {
      this.homeHits.addEventListener("click", this.handleClickContentHandler);
    }
    if (this.homeArtists) {
      this.homeArtists.addEventListener(
        "click",
        this.handleClickContentHandler
      );
    }
  }

  _handleClickContent(event) {
    const card = event.target.closest(".artist-card, .hit-card");
    if (!card) return;
    const playBtn = event.target.closest(".artist-play-btn, .hit-play-btn");

    if (playBtn) {
      this._handleClickPlay();
    } else {
      this._handleNavDetail(card);
    }
  }

  _handleClickPlay() {
    // logic xử lý play bài hát ở đây
    console.log("play track");
  }

  _handleNavDetail(card) {
    const { id, type } = card.dataset;
    window.location.hash = `/${type}s/${id}`;
    window.scrollTo({ top: 0 });
  }

  _renderError() {
    // logic xử lý lỗi ở đây
  }
}

export default Home;
