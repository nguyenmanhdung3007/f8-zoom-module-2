import httpRequest from "../../utils/httpRequest.js";
import activityTracker from "../../utils/activityTracker.js";

class LibrarySort {
  constructor() {
    // lấy các phần từ trong  DOM của library
    this.sortBtn = document.querySelector(".sort-btn");
    this.sortDropdown = document.querySelector(".sort-view-dropdown");
    this.sortOptions = document.querySelector(".sort-options-list");
    this.viewOptions = document.querySelector(".view-options-list");
    this.libraryContent = document.querySelector(".library-content");
    this.sortBtnText = document.querySelector(".sort-btn-text");
    this.sortBtnIcon = document.querySelector(".sort-btn-icon");

    // các giá trị mặc định
    this.SORT_DEFAULT = "recents";
    this.VIEW_DEFAULT = "default-list";

    // đặt key lưu vào local storage
    this.SORT_KEY = "sort_by";
    this.VIEW_KEY = "view_as";

    // key lưu trữ id playlist được tạo
    this.CREATED_ID_ORDER_KEY = "created_order_key";

    // lấy mảng library được render ban đầu => để render recent added
    this.libraryOriginal = [];

    // lấy mảng tracker activity => để render recent
    this.activityTracker = [];

    // mảng lưu trữ id playlist mới được tạo => cơ sở để sort by recent added
    this.createdIdsOrder = [];
  }

  //khởi tạo lắng nghe sự kiện từ sort btn
  init() {
    if (!this.sortBtn) return;
    this._addEventListeners();
  }

  // thiết lập trạng thái ban đầu khi library render
  initialSetup() {
    // lấy thứ tứ sắp xếp trong DOM cho ban đầu gán vào mảng
    this._getDomOrder();

    //lấy dữ liệu hoạt động mới nhất từ activity tracker
    this.activityTracker = activityTracker.getActivityData();

    // lấy mảng id theo tứ tự mới tạo playlist
    this.createdIdsOrder =
      localStorage.getItem(this.CREATED_ID_ORDER_KEY) || [];

    // loadsetting type of sort, view từ localStorage
    this._loadSetting();
  }

  _getDomOrder() {
    this.libraryOriginal = Array.from(
      this.libraryContent.querySelectorAll(
        ".library-item:not(.liked-songs-item)"
      )
    );
  }

  _addEventListeners() {
    // bật tắt sortbtn dropdown
    this.sortBtn.addEventListener("click", this._toggleDropdown.bind(this));
    this.sortBtn.addEventListener(
      "keydown",
      this._closeDropdownEscKey.bind(this)
    );
    document.addEventListener("click", this._clickOutDropdown.bind(this));

    // nghe sự kiện click vào sort option
    this.sortOptions.addEventListener(
      "click",
      this._sortClickHandler.bind(this)
    );

    // nghe sự kiện click vào view option
    this.viewOptions.addEventListener(
      "click",
      this._viewClickHandler.bind(this)
    );

    // lắng nghe sự kiên render lần đầu ở library
    document.addEventListener("library:rendered", () => this.initialSetup(), {
      once: true,
    });

    // lắng nghe sự kiên library update
    document.addEventListener("library:updated", this._resort.bind(this));

    // lắng nghe sự kiện thư viện được render lại
    document.addEventListener("library:rerendered", this._resort.bind(this));
  }

  _resort() {
    // lấy thứ tứ sắp xếp trong DOM cho ban đầu gán vào mảng
    this._getDomOrder();

    //lấy data tracker cho recents
    this.getActivityData = activityTracker.getActivityData();

    // lấy mảng ID tứ tự tạo playlist mới nhất từ localStorage
    this.createdIdsOrder =
      localStorage.getItem(this.CREATED_ID_ORDER_KEY) || [];

    // lấy type of sort từ localStorage
    const newSortBy = localStorage.getItem(this.SORT_KEY) || this.SORT_DEFAULT;
    // apply new type of sort
    this._applySort(newSortBy);
  }

  // lấy cài đặt từ sort, view từ localStorage
  _loadSetting() {
    const savedSort = localStorage.getItem(this.SORT_KEY) || this.SORT_DEFAULT;
    const savedView = localStorage.getItem(this.VIEW_KEY) || this.VIEW_DEFAULT;

    this._applySort(savedSort);
    this._applyView(savedView);
  }

  _applySort(value) {
    // cập nhật thay đổi khi lựa chọn sort value trên sort btn
    this.sortBtnText.textContent = value
      .replace("-", " ")
      .replace(/\b\w/g, (c) => c.toUpperCase());

    //xóa active cho tùy chọn được chọn
    this.sortOptions.querySelectorAll(".sort-option").forEach((opt) => {
      opt.classList.remove("active");
    });

    // thêm active cho sort option được chọn
    const selectedOption = document.querySelector(`[data-sort="${value}"]`);
    if (selectedOption) {
      selectedOption.classList.add("active");
    }

    //sắp xếp lại lại item trong DOM
    this._sortLibraryItems(value);
  }

  //   apply view option
  _applyView(value) {
    // cập nhật thay đổi khi lựa chọn sort value trên sort btn
    this.sortBtnIcon.querySelector("i").className = document
      .querySelector(`[data-view=${value}]`)
      .querySelector("i").className;

    // xóa active cho view được chọn
    this.viewOptions.querySelectorAll(".view-option").forEach((opt) => {
      opt.classList.remove("active");
    });

    this.libraryContent.className = "library-content";
    this.libraryContent.classList.add(`view-${value}`);

    // thêm active cho view option được chọn
    const selectedOption = document.querySelector(`[data-view="${value}"]`);
    if (selectedOption) {
      selectedOption.classList.add("active");
    }

    // thay đổi view trong DOM
    this._viewLibraryItems(value);
  }

  // logic sort
  _sortLibraryItems(value) {
    this.activityTracker = activityTracker.getActivityData();

    this._getDomOrder();

    const compareFn = (a, b) => {
      const titleA = a
        .querySelector(".item-title")
        .textContent.trim()
        .toLowerCase();
      const titleB = b
        .querySelector(".item-title")
        .textContent.trim()
        .toLowerCase();
      const subtitleA = a
        .querySelector(".item-subtitle")
        .textContent.trim()
        .toLowerCase();
      const subtitleB = b
        .querySelector(".item-subtitle")
        .textContent.trim()
        .toLowerCase();

      switch (value) {
        case "recents":
          // sắp xếp theo vừa mới phát
          // dựa vào timestamp lấy từ track activity, không có thì bằng 0
          const timestampA = this.activityTracker[a.dataset.id] || 0;
          const timestampB = this.activityTracker[b.dataset.id] || 0;

          // nếu timestamp khác nhau xếp giảm dần vì lấy time ở hiện tại (mới nhất sẽ ở đầu tiên)
          if (timestampA !== timestampB) return timestampB - timestampA;

          // nếu tamstamp bằng nhau thì xét dựa vào tiêu chí recent added
          const indexA = this.createdIdsOrder.indexOf(a.dataset.id);
          const indexB = this.createdIdsOrder.indexOf(b.dataset.id);

          console.log(123);

          // cả 2 ở trong recent added thì xét thứ tự mới hơn ở trên
          // (so sánh theo index, index nhỏ thì là mới hơn vì push vào đầu mảng )
          if (indexA !== -1 && indexB !== -1) return indexA - indexB;

          // chỉ có a ở trong recent added
          if (indexA !== -1) return -1; // a trước b

          //chỉ có b ở trong recent added
          if (indexB !== -1) return 1; //b trước a

          return (
            this.libraryOriginal.indexOf(a) - this.libraryOriginal.indexOf(b)
          );

        case "alphabetical":
          // Sorting non-ASCII characters sử dụng localeCompare
          return titleA.localeCompare(titleB);

        case "recent-added":
          // giống case bổ sung của recents
          const indexA_added = this.createdIdsOrder.indexOf(a.dataset.id);
          const indexB_added = this.createdIdsOrder.indexOf(b.dataset.id);

          // cả 2 ở trong recent added thì xét thứ tự mới hơn ở trên
          // (so sánh theo index, index nhỏ thì là mới hơn vì push vào đầu mảng )
          if (indexA_added !== -1 && indexB_added !== -1)
            return indexA_added - indexB_added;

          // chỉ có a ở trong recent added
          if (indexA_added !== -1) return -1; // a trước b

          //chỉ có b ở trong recent added
          if (indexB_added !== -1) return 1; //b trước a

          return (
            this.libraryOriginal.indexOf(a) - this.libraryOriginal.indexOf(b)
          );

        case "creator":
          // Sắp xếp theo tên Creator.
          // Tách subtitle "Playlist • User Name" -> "User Name".
          // "zzz" là giá trị dự phòng để item không có creator bị đẩy xuống cuối.
          const creatorA = subtitleA.split("•")[1]?.trim() || "zzz";
          const creatorB = subtitleB.split("•")[1]?.trim() || "zzz";
          return creatorA.localeCompare(creatorB);
      }
    };
    //sort lại gán vào biến mới
    const newOrdinal = [...this.libraryOriginal].sort(compareFn);

    //xóa các item khỏi DOM
    this.libraryOriginal.forEach((item) => item.remove());

    // thêm lại vào DOM
    newOrdinal.forEach((item) => {
      this.libraryContent.appendChild(item);
    });
  }

  // logic view
  _viewLibraryItems() {}

  //   logic click view, sort option
  _sortClickHandler(e) {
    const target = e.target.closest(".sort-option");
    if (!target) return;

    // lấy giá trị dataset
    const sortBy = target.dataset.sort;

    console.log(sortBy);

    // lưu, thay đổi giá trị ở localStorage
    localStorage.setItem(this.SORT_KEY, sortBy);

    // áp dụng sort mới
    this._applySort(sortBy);
  }

  _viewClickHandler(e) {
    const target = e.target.closest(".view-option");
    if (!target) return;

    // lấy giá trị dataset
    const viewAs = target.dataset.view;

    console.log(viewAs);

    // lưu, thay đổi giá trị ở localStorage
    localStorage.setItem(this.VIEW_KEY, viewAs);

    // áp dụng view mới
    this._applyView(viewAs);
  }

  //   đóng mở dropdown sort, view
  _toggleDropdown() {
    console.log(this.sortDropdown);
    this.sortDropdown.classList.toggle("show");
    this.sortBtn.classList.toggle("active");
  }
  _closeDropdown() {
    this.sortDropdown.classList.remove("show");
    this.sortBtn.classList.remove("active");
  }
  _closeDropdownEscKey(e) {
    if (e.key === "Escape" && this.sortDropdown.classList.contains("show")) {
      this._closeDropdown();
    }
  }
  _clickOutDropdown(e) {
    if (
      !this.sortBtn.contains(e.target) &&
      !this.sortDropdown.contains(e.target)
    ) {
      this._closeDropdown();
    }
  }
}

export default LibrarySort;
