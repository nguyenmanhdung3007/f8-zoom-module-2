import httpRequest from "../../utils/httpRequest.js";

class PlaylistService {
  #cachePlaylists = null;

  async createPlaylist() {}
  async getUserPlaylists() {
    try {
      const res = await httpRequest.get("me/playlists");
      this.#cachePlaylists = res.playlists;
      return this.#cachePlaylists;
    } catch (error) {
      console.log("Lỗi khi lấy danh sách của user: ", error);
    }
  }
}

const playlistService = new PlaylistService();

export default playlistService;
