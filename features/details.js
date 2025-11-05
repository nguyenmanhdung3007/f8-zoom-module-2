import httpRequest from "../utils/httpRequest.js";
import Player from "./player.js";

class Details {
  constructor(player) {
    // trạng thái của
    this.player = player;

    this.currentData = null;
    this.currentTracks = [];

    this.isFollowing = false; //mặc định là false

    this.lastPlayingId = null;

    // lấy DOM element
    this.homeContent = document.querySelector(".home-content");
    this.detailContent = document.querySelector(".detail-content");
    this.detailHeroSection = document.querySelector(".detail-hero-section");

    this.detailMainSection = document.querySelector(".detail-main-section");

    // DOM controls
    this.detailControls = document.querySelector(".detail-main-controls");

    // DOM tracks
    this.trackContainer = document.querySelector(".track-list-container");
    this.trackHeader = document.querySelector(".track-list-header");
    this.trackBody = document.querySelector(".track-list-body");
    this.trackFooter = document.querySelector(".track-list-footer");

    // render hero theo type
    this.renderHero = {
      artist: this._renderArtistHero,
      playlist: this._renderPlaylistHero,
    };
  }

  init(type, id) {
    console.log(this.player);
    this._resetData();
    this.type = type;
    this.id = id;
    this._showDetailPage();
    this._getDetailData(type, id);

    if (!this.eventListenerAttached) {
      this._addEventListeners();
      document.addEventListener("player:state-change", () => {
        if (!this.detailContent.classList.contains("hidden")) {
          this._updateTrackPlaying();
          this._updateDetailPlayBtn();
        }
      });
      this.eventListenerAttached = true;
    }
  }

  _resetData() {
    // xóa các trạng thái cũng như data cũ
    this.currentData = null;
    this.currentTracks = [];

    this.trackHeader.innerHTML = "";
    this.trackBody.innerHTML = "";
    this.trackFooter.innerHTML = "";
    this.detailControls.innerHTML = "";
    this.detailHeroSection.innerHTML = "";
  }

  _showDetailPage() {
    this.homeContent.classList.add("hidden");
    this.detailContent.classList.remove("hidden");
  }

  async _getDetailData(type, id) {
    try {
      // lấy data hero cho playlist hoặc artist phụ thuộc vào type
      const heroData = await httpRequest.get(`${type}s/${id}`);

      // lấy track của playlist hoặc artist
      const trackData = await httpRequest.get(
        `${type}s/${id}/tracks${type === "artist" ? "/popular" : ""}`
      );

      this.currentData = heroData;
      console.log(this.currentData);
      this.currentTracks = trackData.tracks || [];
      this.isFollowing = this.currentData.is_following;

      this._renderDetailPage(type);
    } catch (error) {
      console.log("có lỗi khi load data detail page: ", error);
    }
  }

  _renderDetailPage(type) {
    this._renderHero(type);
    this._renderTracks(type);
    this._renderControl(type);

    // nếu type là my playlist thì thêm sự kiện modal;
    // ....
  }

  // logic render hero
  _renderHero(type) {
    this.detailHeroSection.innerHTML = "";

    const template = document.querySelector(`.template-${type}-hero`);
    // clone lại template
    const clone = template.content.cloneNode(true);
    const renderType = this.renderHero[type];

    if (renderType) {
      renderType.call(this, clone, this.currentData);
      this.detailHeroSection.appendChild(clone);
    } else {
      console.log(`error: render ${type} not found`);
    }
  }

  // render bài hát
  _renderTracks(type) {
    // nếu không có track nào trong playlist detail hoặc artist detail
    if (!this.currentTracks || this.currentTracks.length === 0) {
      this.trackBody.innerHTML = `<p class="not-found-data">No tracks for ${type}</p>`;
      console.log("không có track");
      this.trackHeader.innerHTML = "";
      return;
    }

    this.trackHeader.innerHTML =
      type === "artist"
        ? `<div class="track-number">#</div>
                  <div class="track-title">Title</div>
                  <div class="track-album">Album</div>
                  <div class="track-duration">
                    <i class="fa-regular fa-clock"></i>
                  </div>`
        : `<div class="track-number">#</div>
                  <div class="track-title">Title</div>
                  <div class="track-album">Album</div>
                  <div class="track-date">Date added</div>
                  <div class="track-duration">
                    <i class="fa-regular fa-clock"></i>
                  </div>`;
    if (type === "playlist") {
      this.trackHeader.classList.add(`${type}-list`);
    }

    this.trackBody.innerHTML = this.currentTracks
      .map((track, index) => this._trackHtml(track, index, type))
      .join("");
  }

  // render tracj ra html
  _trackHtml(track, index, type) {
    // case 1: list track từ playlist liked Song
    // case 2: list track từ playlist
    // case 3: list track từ artist
    let trackInfo;
    let trackId;

    // chuẩn hóa lại data cho đồng nhất
    if (type === "playlist") {
      trackInfo = {
        title: track.track_title,
        duration: track.track_duration,
        image_url: track.track_image_url,
        created_at: track.added_at,
      };
      trackId = track.id;
    } else if (type === "artist") {
      trackInfo = track;
      trackId = track.id;
    }

    // Trạng thái của các btn
    const isPlaying = false;

    const dateAdd = this._formatTimeAdded(trackInfo.created_at);

    if (!track || !track.id) return;
    return `<div class="track-item ${
      type === "playlist" ? "playlist-item" : ""
    } ${isPlaying ? "playing" : ""}" data-track-id=${track.id}>
                    <div class="track-number ">
                    <span class="track-number-text">${index + 1}</span>
                      <i class="fas fa-volume-up playing-icon"></i>
                      <i class="fa-solid fa-play track-play-icon"></i>
                      <i class="fa-solid fa-pause track-pause-icon"></i>
                    </div>
                    <div class="track-info">
                      <div class="track-image">
                        <img
                          src="${
                            trackInfo.image_url ||
                            "placeholder.svg?height=40&width=40"
                          }"
                          alt="${trackInfo.title}"
                        />
                      </div>
                      <div class="track-name">${trackInfo.title}</div>
                    </div>
                    <div class="track-album">${
                      trackInfo.album_title || ""
                    }</div>

                    ${
                      type === "playlist"
                        ? `<div class="track-date-created">${dateAdd}</div>`
                        : ""
                    }

                    <div class="track-actions">
                      <button class="track-follow-btn">
                        <i class="fi fi-rr-add"></i>
                      </button>

                      <div class="track-duration">${this._formatDuration(
                        trackInfo.duration
                      )}</div>

                      <button class="track-menu-btn">
                        <i class="fa-solid fa-ellipsis"></i>
                      </button>
                    </div>
                  </div>`;
  }
  _renderControl(type) {
    const currentUser = JSON.parse(localStorage.getItem("currentUser"));
    const isOwner =
      type === "playlist" &&
      currentUser &&
      currentUser.username === this.currentData.user_username;

    let followArtistBtn = "";
    let addPlaylistBtn = "";

    // có 3 case
    // case 1: type = playlist (liked song và my playlist): không có nút follow hoặc add
    // case 2: type = playlist có 2 th: add rồi thì hiện tích xanh, nếu chưa add thì hiện add
    // case 3 type = artist có 2 trường hợp: đã follow hiển thị following chưa thì hiện follow

    if (type === "artist") {
      // nếu không sở hữu thì hiển thị

      followArtistBtn = `<button class="follow-artist-btn tooltip">
                    ${this.isFollowing ? "Following" : "Follow"}
                    <span class="follow-artist-text tooltiptext-up">${
                      this.isFollowing ? "Following" : "Follow"
                    }</span>
                  </button>`;
    } else if (type === "playlist") {
      if (!isOwner) {
        addPlaylistBtn = `<button class="follow-btn tooltip ${
          this.isFollowing ? "added" : ""
        }">
                    ${
                      this.isFollowing
                        ? `<i class="fi fi-ss-check-circle"></i>`
                        : `<i class="fi fi-rr-add"></i>`
                    }
                    <span class="tooltiptext-up">${
                      this.isFollowing
                        ? "Remove from Your Library"
                        : "Save to Your Library"
                    } </span>
                  </button>`;
      }
    }

    this.detailControls.innerHTML = `
    <section class="artist-controls">
                  <button class="play-btn-large tooltip">
                    <i class="fas fa-play"></i>
                    <span class="tooltiptext-up">Pause</span>
                  </button>
                 ${type === "artist" ? followArtistBtn : addPlaylistBtn}
                  <button class="more-btn tooltip">
                    <i class="fa-solid fa-ellipsis"></i>
                    <span class="tooltiptext-up">More </span>
                  </button>
                </section>`;

    // thêm hàm tạo context menu cho more btn dưới đây
  }

  // render cho artist detail
  _renderArtistHero(clone, artist) {
    clone.querySelector("img").src =
      artist.background_image_url || "placeholder.svg";
    clone.querySelector("img").alt = artist.name || "";
    if (artist.is_verified) {
      clone.querySelector(".verified-badge").style.display = "flex";
    }
    clone.querySelector(".artist-name").textContent = artist.name || "Unknown";
    clone.querySelector(".monthly-listeners").textContent =
      `${artist.monthly_listeners.toLocaleString(
        "en-US"
      )}  monthly listeners ` || "Unknown";
  }

  // render cho playlist detail
  _renderPlaylistHero(clone, playlist) {
    // xử lý duration chuyển về dạng (about 2hr 2min)
    let formatDuration = "";

    const totalDuration = this.currentData.total_duration;
    const hours = Math.floor(totalDuration / 3600);
    const mins = Math.floor((totalDuration % 3600) / 60);

    if (hours === 0) {
      formatDuration += `about ${mins} min`;
    } else {
      mins
        ? (formatDuration += `about ${hours} hr ${mins} min`)
        : (formatDuration += `about ${hours} hr`);
    }

    // render lại data cho clone node
    clone.querySelector(".playlist-hero-image").src =
      playlist.image_url || "placeholder.svg";
    clone.querySelector(".playlist-hero-image").alt =
      playlist.description || "";
    clone.querySelector(".playlist-title").textContent =
      playlist.name || "Unknown";
    clone.querySelector(".playlist-desc").textContent =
      playlist.description || "";
    clone.querySelector(".playlist-creator").textContent =
      playlist.user_username;

    if (playlist.total_tracks > 0) {
      clone.querySelector(".seperator").style.display = "block";
      clone.querySelector(
        ".playlist-total-song"
      ).textContent = `${playlist.total_tracks} songs, `;
      clone.querySelector(".playlist-total-duration").textContent =
        formatDuration;
    }
  }

  // gắn sự kiện cho các nút trong detail
  _addEventListeners() {
    this.detailContent.addEventListener("click", (e) => {
      // lấy track
      const trackItem = e.target.closest(".track-item");
      console.log(trackItem);
    });
  }

  _updateTrackPlaying() {
    const currentTrackId = this.player.currentTrack
      ? this.player.currentTrack.id
      : null;

    if (!currentTrackId) return;
    const playerContextName = this.player.playContextName;
    const pageContextName = this.currentData ? this.currentData.name : null;
    const isCurrentContextPlaying = pageContextName === playerContextName;

    console.log(playerContextName);
    console.log(pageContextName);

    if (this.lastPlayingId && this.lastPlayingId !== currentTrackId) {
      const lastTrackEl = this.trackBody.querySelector(
        `[data-track-id="${this.lastPlayingId}"]`
      );
      if (lastTrackEl) lastTrackEl.classList.remove("playing", "paused");
    }

    if (currentTrackId && isCurrentContextPlaying) {
      const currentTrackEl = this.trackBody.querySelector(
        `[data-track-id="${currentTrackId}"]`
      );

      console.log(currentTrackEl);
      if (currentTrackEl) {
        currentTrackEl
          .querySelector(".track-name")
          .classList.add("playing-text");
        currentTrackEl
          .querySelector(".track-artist")
          .classList.add("playing-text");
        currentTrackEl.classList.add("playing");
        currentTrackEl.classList.toggle("paused", !this.player.isPlaying);
      }
    }

    this.lastPlayingId = currentTrackId;
  }

  _updateDetailPlayBtn() {
    if (!this.currentData) return;

    const playLargeBtn = this.detailControls.querySelector(".play-btn-large");
    console.log(this.currentData.name);

    if (!playLargeBtn) return;

    const isCurrentContextPlaying =
      this.player.playerContextName === this.currentData.name;

    playLargeBtn.querySelector("i").className = `fas fa-${
      isCurrentContextPlaying && this.player.isPlaying ? "pause" : "play"
    }`;
    playLargeBtn.querySelector(".tooltiptext-up").textContent =
      isCurrentContextPlaying && this.player.isPlaying ? "Pause" : "Play";
  }

  // các hàm xử lý format về thời gian
  // chuyển sang dạng mm:ss
  _formatDuration(seconds) {
    if (typeof seconds !== "number" || seconds < 0) return "0:00";
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = Math.floor(seconds % 60);
    return `${minutes}:${remainingSeconds.toString().padStart(2, "0")}`;
  }

  // xử lý tính toán thời gian bài hát được thêm vào playlist
  _formatTimeAdded(timeString) {
    const now = Date.now();
    const time = new Date(timeString).getTime();
    if (isNaN(time)) return "Giá trị thời gian không đúng";
    let diff = now - time; // ms

    const sec = 1000,
      min = 60 * sec,
      hour = 60 * min,
      day = 24 * hour,
      week = 7 * day,
      month = 30 * day,
      year = 365 * day;

    const choose = (number, unit) => {
      const u = number > 1 ? `${unit}s` : unit;
      return `${number} ${u} ago`;
    };

    if (diff < 5 * sec) return "just now";
    if (diff < 60 * sec) return choose(Math.round(diff / sec), "second");
    if (diff < hour) return choose(Math.round(diff / min), "minute");
    if (diff < day) return choose(Math.round(diff / hour), "hour");
    if (diff < week) return choose(Math.round(diff / day), "day");
    if (diff < month) return choose(Math.round(diff / week), "week");
    if (diff < year) return choose(Math.round(diff / month), "month");
    return choose(Math.round(diff / year), "year");
  }
}

export default Details;
