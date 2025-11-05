import httpRequest from "../../utils/httpRequest.js";
import playlistService from "../playlist/playlists.js";

class LibraryService {
  #saveTrackIdsCache = null;
  async getLibraryItems() {
    if (!localStorage.getItem("accessToken")) {
      return { playlists: [], artists: [] };
    }
    try {
      // lấy data

      // 3 data cần lấy: followedPlaylistData, FollowArtistData, CreatedPlaylistData

      const [followedPlaylistData, FollowArtistData, CreatedPlaylistData] =
        await Promise.all([
          httpRequest.get("me/playlists/followed"),
          httpRequest.get("me/following"),
          playlistService.getUserPlaylists(),
        ]);

      const allPlaylist = [
        ...followedPlaylistData.playlists,
        ...CreatedPlaylistData,
      ];

      const allArtist = FollowArtistData.artists;

      return { artists: allArtist, playlists: allPlaylist };
    } catch (error) {
      console.log("không lấy được data của playlist và artist: ", error);
    }
  }

  // lấy danh sách và id trong liked song
  async getLikedSongs() {
    try {
      return await httpRequest.get("me/tracks/liked");
    } catch (error) {
      console.log("không thể lấy dữ liệu liked songs: ", error);
    }
  }

  async getLikedTrackIds() {
    try {
      const data = await this.getLikedSongs();
      const ids = data.tracks.map((track) => track.id);
    } catch (error) {
      console.log("không thể lấy id track từ liked songs: ", error);
    }
  }

  // lấy id của tất cả bài hát được được lưu
  async getSavedTrackIds() {
    try {
      const [likedTrackIds, myPlaylists] = await Promise.all([
        this.getLikedTrackIds(),
        playlistService.getUserPlaylists(),
      ]);

      // lấy toàn bộ library item ngoại trừ liked song
      const libraryItems = await Promise.all(
        myPlaylists
          .filter((item) => item.name !== "Liked Songs")
          .map((playlist) => httpRequest.get(`playlists/${playlist.id}/tracks`))
      );

    

      const allTrackIds = new Set(likedTrackIds);

      libraryItems.forEach((playlist) => {
        playlist.tracks.forEach((track) => {
          allTrackIds.add(track.track_id);
        });
      });

      this.#saveTrackIdsCache = allTrackIds;
      return this.#saveTrackIdsCache;
    } catch (error) {
      console.log("Lỗi khi lấy dữ liệu track ID: ", error);
    }
  }

  _clearCache() {
    this.#saveTrackIdsCache = null;
  }
}

const libraryService = new LibraryService();

export default libraryService;
