import httpRequest from "../../utils/httpRequest.js";
import libraryService from "./service.js";
import activityTracker from "../../utils/activityTracker.js";

class Library {
  constructor(player) {
    // lấy ra DOM
    this.libraryContent = document.querySelector(".library-content");
    this.libraryLoginContent = document.querySelector(".library-login-content");
    this.libraryLogoutContent = document.querySelector(
      ".library-logout-content"
    );

    // mảng chứa danh sách playlist hiện tại
    this.libraryItems = [];

    // key lưu trữ item đang active
    this.CURRENT_ITEM_KEY = "libraryItemActive";
    this.CREATED_ID_ORDER_KEY = "created_order_key";

    // cờ để kiểm tra render lần đầu tiên
    this.isLibraryRendered = false;

    this.player = player;

    this.playerState = { playerContext: null, isPlaying: false };

    this.createdIdsOrder =
      localStorage.getItem(this.CREATED_ID_ORDER_KEY) || [];

    this.currentUser = JSON.parse(localStorage.getItem("currentUser")) || "";
  }

  init() {
    // this._reset();
    this._showLibrary();

    document.addEventListener("auth:changed", (e) => {
      if (e.detail.isLogin) {
        // load và render library
        console.log(e.detail.isLogin);
        console.log("đăng nhập");
        this.libraryLoginContent.classList.remove("hidden");
        this.libraryLogoutContent.classList.add("hidden");
        this._getLibraryData();
      } else {
        console.log(e.detail.isLogin);
        // xóa thư viện
        console.log("đăng xuất");
        console.log(this.currentUser);
        this._clearLibrary();
        this.libraryLoginContent.classList.add("hidden");
        this.libraryLogoutContent.classList.remove("hidden");
      }
    });

    document.addEventListener("likedSongs:updated", () => {
      this._updateLikedSong();
    });

    this._getLibraryData();

    // lắng nghe sự kiện khi click vào library-item
    // sử dụng delegation khi bấm vào icon play
    this.libraryContent.addEventListener("click", (e) => {
      const playBtn = e.target.closest(".library-play-btn");
      const libItem = e.target.closest(".library-item");

      if (playBtn) {
        e.stopPropagation();
        this._clickPlayBtnHandler(playBtn);
      } else if (libItem && libItem.dataset.id) {
        const { id, type } = libItem.dataset;
        window.location.hash = `/${type}s/${id}`;
        window.scrollTo({ top: 0 });
      }
    });
  }

  //   xóa thư viện khi log out
  _clearLibrary() {
    this.libraryItems = [];

    // khởi tạo liked song

    const likedSongHtml = `
              <div class="library-item liked-songs-item"
                data-type="playlist"
                data-id="liked"
                data-pinned="true">
                <div class="library-item-img-wrapper">
                <div class="item-icon liked-songs">
                  <i class="fas fa-heart"></i>
                </div>
                <button
                  class="library-play-btn"
                  data-tooltip="Play Liked Songs"
                  data-context-name="Liked Songs"
                >
                  <i class="fas fa-play"></i>
                </button>
                </div>
                <div class="item-info">
                  <div class="item-title">Liked Songs</div>
                  <div class="item-subtitle">
                    <i class="fas fa-thumbtack"></i>
                    Playlist 
                  </div>
                </div>`;
    this.libraryContent.innerHTML = likedSongHtml;

    this.isLibraryRendered = false;
  }

  _showLibrary() {
    if (this.currentUser) {
      console.log("giao diện login");
      this.libraryLoginContent.classList.remove("hidden");
      this.libraryLogoutContent.classList.add("hidden");
    } else {
      console.log("giao diện logout");
      this.libraryLoginContent.classList.add("hidden");
      this.libraryLogoutContent.classList.remove("hidden");
    }
  }

  async _getLibraryData() {
    // gọi API lấy danh sách library bên service
    // lấy data artist và playlist
    try {
      const { artists, playlists } = await libraryService.getLibraryItems();

      // loại liked song khỏi danh sách playlists
      const filteredPlaylist = playlists.filter(
        (p) => p.name !== "Liked Songs"
      );

      // thêm item_type vào để sắp xếp sau còn sort
      const artistItems = artists.map((a) => ({ ...a, item_type: "artist" }));
      const playlistItems = filteredPlaylist.map((p) => ({
        ...p,
        item_type: "playlist",
      }));

      // gộp chung vào 1 mảng libraryItems
      this.libraryItems = [...artistItems, ...playlistItems];

      // render library
      this._renderLibrary();

      // đặt cờ đã render xong: true
      this.isLibraryRendered = true;

      // dispatch event đã render
      document.dispatchEvent(new CustomEvent("library:rendered"));
    } catch (error) {
      console.log(error);
    }
  }

  _renderLibrary() {
    const likedSongItem = document.querySelector(".liked-songs-item");
    const likedSongHtml = likedSongItem ? likedSongItem.outerHTML : "";
    // render ra giao diện phần liked song và libraryItems
    this.libraryContent.innerHTML = likedSongHtml;

    const contentLibrary = this.libraryItems
      .map((i) => this._createLibraryItemHtml(i))
      .join("");

    this.libraryContent.insertAdjacentHTML("beforeend", contentLibrary);

    // lấy trạng thái của player hiện tại
    if (this.player) {
      this.playerState = {
        playerContextName: this.player.playerContextName,
        isPlaying: this.player.isPlaying,
      };
    }

    // đătk trọng thái active nếu đang xem chi tiết
    this._applyActiveState();

    // dispatch event đã render
    document.dispatchEvent(new CustomEvent("library:rerendered"));
  }

  _createLibraryItemHtml(item) {
    const isArtist = item.item_type === "artist";
    const subtitle = isArtist
      ? "Artist"
      : `Playlist • ${item.user_display_name}`;
    const detail = isArtist ? "• Artist" : "• Playlist";

    return `<div class="library-item" data-type="${item.item_type}" data-id="${
      item.id
    }" data-context-name="${item.name}">
                <div class="library-item-img-wrapper">
                  <img
                    src="${
                      item.image_url || "placeholder.svg?height=48&width=48"
                    }"
                    alt="${item.name}"
                    class="item-image"
                    onerror="this.onerror=null;this.src='placeholder.svg'"
                  />
                  <button class="library-play-btn" data-context-name="${
                    item.name
                  }">
                  <i class="fas fa-play"></i>
                </button>
                </div>
                <div class="item-info">
                  <div class="item-title">${item.name}</div>
                  <div class="item-subtitle">${subtitle}</div>
                  <div class="item-subtitle-detail">${detail}</div>
                </div>
              </div>`;
  }

  // logic active khi mở chi tiết
  _applyActiveState() {
    const currentActive = this.libraryContent.querySelector(
      ".library-item.active"
    );
    if (currentActive) {
      currentActive.classList.remove("active");
    }

    // Lấy thông tin item active từ storage
    const activeItem = JSON.parse(localStorage.getItem(this.CURRENT_ITEM_KEY));

    if (activeItem && activeItem.type && activeItem.id) {
      const itemElement = this.libraryContent.querySelector(
        `[data-type="${activeItem.type}"][data-id="${activeItem.id}"]`
      );
      if (itemElement) {
        itemElement.classList.add("active");
      }
    }
  }

  //xử lý logic khi click vào play btn
  _clickPlayBtnHandler(btnEl) {
    const libItem = btnEl.closest(".library-item");

    const { id, type } = libItem.dataset;
    const contextName = btnEl.dataset.contextName;

    console.log(this.player.playContextName);

    console.log(contextName);

    if (!id || !type || !contextName) return;

    // ghi lại hoạt động play
    activityTracker.trackActivityItem(id);

    if (contextName === this.player.playContextName) {
      this.player._togglePlayPause();
      return;
    }

    let getTracksFunction;

    if (id === "liked") {
      // lấy liked songs
      getTracksFunction = async () => {
        const data = await libraryService.getLikedSongs();
        return this._normalizeTracks(data.tracks || [], "liked");
      };
    } else {
      getTracksFunction = async () => {
        const path =
          type === "artist"
            ? `artists/${id}/tracks/popular`
            : `playlists/${id}/tracks`;
        const data = await httpRequest.get(path);

        return this._normalizeTracks(data || [], type);
      };
    }

    console.log(contextName);
    this.player.requestContextPlay(contextName, getTracksFunction);
  }

  /* Lưu item active vào storage */
  setActiveItem(type, id) {
    localStorage.setItem(this.CURRENT_ITEM_KEY, { type, id });
    this._applyActiveState();
  }

  /* Xóa trạng thái active */
  clearActiveItem() {
    localStorage.removeItem(this.CURRENT_ITEM_KEY);
    const currentActive = this.libraryContent.querySelector(
      ".library-item.active"
    );
    if (currentActive) {
      currentActive.classList.remove("active");
    }
  }

  // normalizeTrack
  _normalizeTracks(data, type = "track") {
    if (!data) return;
    if (type === "playlist") {
      return data.tracks.map((raw) => {
        return {
          id: raw.track_id,
          name: raw.track_title,
          artist: raw.artist_name,
          image_url: raw.track_image_url,
          audio_url: raw.track_audio_url,
          duration: raw.track_duration,
        };
      });
    } else if (type === "artist") {
      const artistName = data.artist.name;
      return data.tracks.map((raw) => {
        return {
          id: raw.id,
          name: raw.title,
          artist: artistName,
          image_url: raw.image_url,
          audio_url: raw.audio_url,
          duration: raw.duration,
        };
      });
    } else {
      // Cấu trúc track phẳng (từ artist, liked songs, trending)
      return {
        id: raw.id,
        name: raw.title,
        artist: raw.artist_name,
        image_url: raw.image_url,
        audio_url: raw.audio_url,
        duration: raw.duration,
      };
    }
  }
}

export default Library;
