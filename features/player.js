import { el } from "../main.js";
import httpRequest from "../utils/httpRequest.js";
import libraryService from "./library/service.js";

class Player {
  constructor() {
    // các trạng thái của playing
    this.isPlaying = false;
    this.currentTrack = null;
    this.tracksList = []; //danh sách bài hát gốc được phát
    this.queue = []; // danh sách bài hát chờ được phát

    this.currentIndex = -1; //vị trí bài hát hiện tại

    // tạo 1 audio element
    this.audioElement = new Audio();

    this.playContextName = null;

    // trạng thái tua
    this.isSeeking = false;
    this.isCurrentTrackSaved = false;

    // shuffle & repeat
    this.isShuffle = false;
    this.repeatMode = "off"; // các giá trị: "off", "on", "one"

    // trạng thái của volume
    this.volume = 1;
    this.previousVolume = 0;

    // key trạng thái lưu trong localStorage
    this.PLAYER_STATE_KEY = "player_state";

    // DOM play/pause btn
    this.playBtn = document.querySelector(".control-btn.play-btn");
    this.playIcon = this.playBtn.querySelector("i");

    // DOM left player
    this.playerLeft = document.querySelector(".player-left");
    this.playerImg = document.querySelector(".player-image");
    this.playerTitle = document.querySelector(".player-title");
    this.playerArtist = document.querySelector(".player-artist");
    this.playerLikeBtn = document.querySelector(".add-btn");
    this.playerLikeIcon = this.playerLikeBtn.querySelector("i");
    this.playerLikeTooltip =
      this.playerLikeBtn.querySelector(".tooltiptext-up");

    // DOM controls btn
    this.shuffleBtn = document.querySelector(`[data-name="shuffle"]`);
    this.previousBtn = document.querySelector(`[data-name="previous"]`);
    this.nextBtn = document.querySelector(`[data-name="next"]`);
    this.repeatBtn = document.querySelector(`[data-name="repeat"]`);

    // DOM progress
    this.progressCont = document.querySelector(".progress-container");
    this.currentTimeEl = this.progressCont.querySelector(".time-first");
    this.totalTimeEl = this.progressCont.querySelector(".time-last");
    this.progressFill = this.progressCont.querySelector(".progress-fill");
    this.progressHandle = this.progressCont.querySelector(".progress-handle");
    this.progressBar = this.progressCont.querySelector(".progress-bar");

    // DOM Volume
    this.volumeCont = document.querySelector(".volume-container");
    this.volumeFill = this.volumeCont.querySelector(".volume-fill");
    this.volumeHandle = this.volumeCont.querySelector(".volume-handle");
    this.volumeBar = this.volumeCont.querySelector(".volume-bar");
    this.muteBtn = this.volumeCont.querySelector(".control-btn");
    this.muteIcon = this.muteBtn.querySelector("i");

    this.progressMoveHandler = this._progressMouseMoveHandler.bind(this);
    this.progressUpHandler = this._progressMouseUpHandler.bind(this);
  }

  init() {
    //gán sự kiện click cho nút play
    this.playBtn.addEventListener("click", () => this._togglePlayPause());

    // gán sự kiện click cho controls btn
    this.shuffleBtn.addEventListener("click", () => this._shuffleHandler());
    this.previousBtn.addEventListener("click", () => this._previousHandler());
    this.nextBtn.addEventListener("click", () => this._nextHandler());
    this.repeatBtn.addEventListener("click", () => this._repeatHandler());

    //gán sự kiện chuyển bài cho audioEl
    this.audioElement.addEventListener("ended", () => this._nextHandler());

    //lấy duration time
    this.audioElement.addEventListener("loadedmetadata", () => {
      this.totalTimeEl.textContent = this._formatTime(
        this.audioElement.duration
      );
    });

    //cập nhật thời gian và thanh tiến trình
    this.audioElement.addEventListener("timeupdate", () => {
      // nếu đang tua return
      if (this.isSeeking) return;

      //kiểm tra xem bài hát đã được tải chưa
      const { currentTime, duration } = this.audioElement;
      if (isNaN(duration)) return;

      //cập nhật thanh tiến trình
      const percentage = (currentTime / duration) * 100;
      this._updateProgressBar(percentage, currentTime);
      this._saveState();
    });

    // xử lý mute
    this.muteBtn.addEventListener("click", () => this._toggleMute());

    // lắng nghe thanh tiến trình và volume
    this.progressBar.addEventListener(
      "mousedown",
      this._progressMouseDownHandler.bind(this)
    );
    this.volumeBar.addEventListener(
      "mousedown",
      this._volumeMouseDownHandler.bind(this)
    );

    // lắng nghe sự kiện ấn nút like
    this.playerLikeBtn.addEventListener("click", () => {
      this._clickLikeHandler();
    });

    // lắng nghe sự kiện save track được thay đổi
    document.addEventListener("savedTracks:state-changed", () => {
      this._savedTracksChangeHandler();
    });

    // lấy state từ localStorage
    this._getState();
  }

  _volumeMouseDownHandler() {}

  _getState() {
    const savedState = localStorage.getItem(this.PLAYER_STATE_KEY);
    if (!savedState || !savedState.currentTrack) return;
    console.log(savedState);

    this.currentTrack = savedState.currentTrack;
    this.playContextName = savedState.playContextName || null;
    this.isShuffle = savedState.isShuffle || false;
    this.repeatMode = savedState.repeatMode || "off";
    this.currentIndex = this.tracksList.findIndex(
      (track) => track.id === this.currentTrack.id
    );

    this._updateTrackInfo(this.currentTrack);
    this._updateShuffleBtn();
    this._updateRepeatBtn();
    this._updateLikeStatus();

    this.audioElement.src = this.currentTrack.audio_url;
    this.audioElement.addEventListener(
      "loadedmetadata",
      () => {
        const savedTime = savedState.currentTime || 0;
        this.audioElement.currentTime = savedTime;
        if (!isNaN(this.audioElement.duration)) {
          const percentage = (savedTime / this.audioElement.duration) * 100;
          this._updateProgressBar(percentage, savedTime);
        }
      },
      { once: true }
    );

    this._setVolume(savedState.volume !== undefined ? savedState.volume : 1);

    console.log(this.playContextName);

    document.dispatchEvent(
      new CustomEvent("player:state-change", {
        detail: {
          isPlaying: this.isPlaying,
          playContextName: this.playContextName,
          currentTrackId: this.currentTrack ? this.currentTrack.id : null,
        },
      })
    );
  }

  async requestContextPlay(contextName, getTracksFunction) {
    console.log(contextName);
    if (contextName === this.playContextName) {
      this._togglePlayPause();
      return;
    }

    try {
      const tracks = await getTracksFunction();

      if (!tracks || tracks.length === 0) {
        console.log("không có bài hát nào");
        return;
      }

      // lấy bài hát đầu tiên
      const firstTrack = tracks[0];

      this._startPlayTrack(firstTrack, tracks, contextName);
    } catch (error) {
      console.log("lỗi khi tải bài hát", error);
    }
  }

  _startPlayTrack(track, tracksList, contextName = "queue") {
    // lưu vào state
    this.tracksList = [...tracksList];
    this.queue = [...this.tracksList];
    this.playContextName = contextName;
    

    this.currentIndex = this.queue.findIndex((item) => item.id === track.id);

    if (this.currentIndex === -1) return;

    // chế độ shuffle
    if (this.isShuffle) {
      const nextTrack = this.queue.slice(this.currentIndex + 1);
      this._generateShuffleArray(nextTrack);
      this.queue = [
        ...this.queue.slice(0, this.currentIndex + 1),
        ...nextTrack,
      ];
    }

    this._loadAndPlayCurrentTrack();
  }

  _loadAndPlayCurrentTrack() {
    if (this.currentIndex < 0 || this.currentIndex >= this.queue.length) return;

    this.currentTrack = this.queue[this.currentIndex];

    this.audioElement.src = this.currentTrack.audio_url;

    this._updateTrackInfo(this.currentTrack);

    this._play();

    this._updateLikeStatus();

    // phát sự kiện hàng đợi đã được cập nhật
    document.dispatchEvent(new CustomEvent("player:queue-updated"));
  }

  // lưu state vào localStorage
  _saveState() {
    const state = {
      currentTrack: this.currentTrack,
      playContextName: this.playContextName,
      isShuffle: this.isShuffle,
      repeatMode: this.repeatMode,
      volume: this.volume,
      currentTime: this.audioElement.currentTime,
    };

    localStorage.setItem(this.PLAYER_STATE_KEY, JSON.stringify(state));
  }

  // logic pause
  _pause() {
    this.isPlaying = false; // chuyển trạng thái
    this.audioElement.pause();
    this._updatePlayBtn();
    this._saveState();

    // phát đi sự kiện dừng
    document.dispatchEvent(
      new CustomEvent("player:state-change", {
        detail: {
          isPlaying: this.isPlaying,
          playContextName: this.playContextName,
          currentTrackId: this.currentTrack ? this.currentTrack.id : null,
        },
      })
    );
  }

  //logic play
  _play() {
    this.isPlaying = true; // chuyển trạng thái
    this.audioElement.play();
    this._updatePlayBtn();
    this._saveState();

    // phát đi sự kiện play
    document.dispatchEvent(
      new CustomEvent("player:state-change", {
        detail: {
          isPlaying: this.isPlaying,
          playContextName: this.playContextName,
          currentTrackId: this.currentTrack ? this.currentTrack.id : null,
        },
      })
    );
  }

  _toggleMute() {
    console.log("đang bấm mute");
    if (this.audioElement.muted) {
      this.audioElement.muted = false;
      this._setVolume(this.previousVolume || 1);
    } else {
      // gán lại volumne cho
      this.previousVolume = this.audioElement.volume;
      this.audioElement.muted = true;

      this._setVolume(0);
    }
  }

  _setVolume(percentage) {
    //lưu lại giá trị volume
    this.volume = percentage;
    this.audioElement.volume = percentage;

    this.volumeFill.style.width = `${percentage * 100}%`;

    // khi mà có tiếng và mute
    if (percentage > 0 && this.audioElement.muted) {
      this.audioElement.muted = false;
    }

    this._updateMuteBtn();
    this._saveState();
  }

  // cập nhật giao diện bên trái player
  _updateTrackInfo(track) {
    if (!track) return;
    this.playerImg.src = track.image_url || "placeholder.svg";
    this.playerImg.alt = track.name;
    this.playerTitle.textContent = track.name;
    this.playerArtist.textContent = track.artist;
  }

  // bật tắt play btn UI và tooltip
  _togglePlayPause() {
    if (!this.currentTrack) return;
    this.isPlaying ? this._pause() : this._play();
  }
  _updatePlayBtn() {
    this.playIcon.className = `fas ${this.isPlaying ? "fa-pause" : "fa-play"}`;
    this.playBtn.querySelector(".tooltiptext-up").textContent = this.isPlaying
      ? "Pause"
      : "Play";
  }

  // bật tắt muteBtn UI và tooltip
  _updateMuteBtn() {
    if (this.audioElement.volume === 0 || this.audioElement.muted) {
      this.muteIcon.className = `fas fa-volume-mute`;
      this.muteBtn.querySelector(".tooltiptext-up").textContent = "Unmute";
    } else {
      this.muteIcon.className = `fas fa-volume-${
        this.audioElement.volume > 0.5 ? "up" : "down"
      }`;
      this.muteBtn.querySelector(".tooltiptext-up").textContent = "Mute";
    }
  }

  // bật tắt shuffle btn UI và tooltip
  _updateShuffleBtn() {
    this.shuffleBtn.classList.toggle("active", this.isShuffle);
    this.shuffleBtn.querySelector(".tooltiptext-up").textContent = `${
      this.isShuffle ? "Disable shuffle" : "Enable shuffle"
    }`;
  }

  // bật tắt repeat btn UI và tooltip
  _updateRepeatBtn() {
    const tooltipText = {
      off: "Enable repeat",
      on: "Enable repeat one",
      one: "Disable repeat",
    };
    this.repeatBtn.classList.toggle("active", this.repeatBtn !== "off");
    this.repeatBtn.classList.toggle("repeat-one", this.repeatMode === "one");
    this.repeatBtn.querySelector(".tooltiptext-up").textContent = `${
      tooltipText[this.repeatMode]
    }`;
  }

  // check status like
  async _updateLikeStatus() {
    if (!this.currentTrack) {
      this.isCurrentTrackSaved = false;
      this._updateLikeBtn();
      return;
    }

    // kiểm tra xem track hiện tại có trong danh sách được like hay không
    const saveIds = await libraryService.getSavedTrackIds();

    this.isCurrentTrackSaved = saveIds.has(this.currentTrack.id);
    this._updateLikeBtn();
  }

  // bật tắt like btn UI và tooltip
  _updateLikeBtn() {
    this.playerLikeBtn.classList.toggle("liked", this.isCurrentTrackSaved);
    this.playerLikeIcon.className = this.isCurrentTrackSaved
      ? "fa-solid fa-check"
      : "fa-solid fa-plus";
    this.playerLikeTooltip.textContent = this.isCurrentTrackSaved
      ? "Add to Playlist"
      : "Add to Liked Song";
  }

  _clickLikeHandler() {}

  _savedTracksChangeHandler() {
    if (this.currentTrack) {
      this._updateLikeStatus();
    }
  }

  // shuffle ngẫu nhiên mảng mới
  _generateShuffleArray(array) {
    for (let i = array.length - 1; i > 0; i--) {
      const j = (Math.floor(Math.random() * (i + 1))[(array[i], array[j])] = [
        array[j],
        array[i],
      ]);
    }
    return array;
  }

  // Next
  _nextHandler() {
    if (!this.queue.length) return;
    if (this.repeatMode === "one") {
      this.audioElement.currentTime = 0;
      this._play();
      return;
    }
    // chuyển sang bài mới
    let newIndex = this.currentIndex + 1;
    console.log(newIndex);

    // xử lý khi chạy hết bài
    if (newIndex > this.queue.length) {
      if ((this.repeatMode = "on")) {
        newIndex = 0;
      } else {
        // dừng nếu không lặp
        this._pause();
        this.audioElement.currentTime = 0;
        this._updateProgressBar(0, 0);
        return;
      }
    }

    this.currentIndex = newIndex;
    this._loadAndPlayCurrentTrack();
  }

  // Previous
  _previousHandler() {
    if (!this.queue.length) return;
    if (this.audioElement.currentTime > 2) {
      this.audioElement.currentTime = 0;
      return;
    }
    let newIndex = this.currentIndex - 1;

    // nếu đang ở bài đầu tiên thì sẽ nhảy về bài cuối cùng
    if (newIndex < 0) {
      newIndex = this.queue.length - 1;
    }

    this.currentIndex = this.currentIndex;
    this._loadAndPlayCurrentTrack();
  }

  // handle nhấn chuột xuống progress bar
  _progressMouseDownHandler(event) {
    this.isSeeking = true;
    this.progressCont.classList.add("seeking");
    this._progressMouseMoveHandler(event);
    document.addEventListener("mousemove", this.progressMoveHandler);
    document.addEventListener("mouseup", this.progressUpHandler);
  }
  _progressMouseMoveHandler(event) {
    if (!this.isSeeking && isNaN(this.audioElement.duration)) return;

    const rect = this.progressBar.getBoundingClientRect();
    const offsetX = event.clientX - rect.left;
    const width = this.progressBar.clientWidth;
    let percentage = Math.max(0, Math.min(1, offsetX / width));

    const currentTime = percentage * this.audioElement.duration;
    console.log(currentTime);
    this._updateProgressBar(percentage * 100, currentTime);
  }

  _progressMouseUpHandler(event) {
    if (!this.isSeeking) return;

    this.isSeeking = false;

    this.progressCont.classList.remove("seeking");

    document.removeEventListener("mousemove", this.progressMoveHandler);
    document.removeEventListener("mouseup", this.progressUpHandler);

    const rect = this.progressBar.getBoundingClientRect();
    const offsetX = event.clientX - rect.left;
    const width = this.progressBar.clientWidth;
    let percentage = Math.max(0, Math.min(1, offsetX / width));

    this.audioElement.currentTime = percentage * this.audioElement.duration;

    this._saveState();
  }

  // cập nhật thanh tiến trình
  _updateProgressBar(percentage, currentTime) {
    this.progressFill.style.width = `${percentage}%`;
    this.currentTimeEl.textContent = this._formatTime(currentTime);
  }

  // định dạng lại thời gian
  _formatTime(seconds) {
    if (isNaN(seconds) || seconds < 0) return "0:00";
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = Math.floor(seconds % 60);
    return `${minutes}:${remainingSeconds.toString().padStart(2, "0")}`;
  }

  _toggleRepeat() {
    const modes = ["off", "on", "one"];
    const currentModeIndex = modes.indexOf(this.repeatMode);
    this.repeatMode = modes[(currentModeIndex + 1) % modes.length];
    this._updateRepeatBtn();
    this._saveState();
  }
}
export default Player;
