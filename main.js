import httpRequest from "./utils/httpRequest.js";
import { renderAlbum } from "./utils/albums.js";
import Home from "./features/home.js";
import Details from "./features/details.js";
import Library from "./features/library/library.js";
import LibrarySort from "./features/library/librarySort.js";
import Player from "./features/player.js";

export function clearEl(el) {
  while (el.firstChild) el.removeChild(el.firstChild);
}

export function el(tag, className, html) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (html != null) node.innerHTML = html;
  return node;
}

export function createNode(tag, className, html) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (html != null) node.innerHTML = html;
  return node;
}

const hitSection = document.querySelector(".hits-section");
const hitGrid = document.querySelector(".hits-grid");

const artistSection = document.querySelector(".artists-section");
const artistGrid = document.querySelector(".artists-grid");

const artistHero = document.querySelector(".artist-hero");
const artistControl = document.querySelector(".artist-controls");

const trackPopular = document.querySelector(".popular-section");

// Auth Modal Functionality
document.addEventListener("DOMContentLoaded", function () {
  renderUser();
  const player = new Player();
  player.init();

  const home = new Home(player);
  home.init();

  const detail = new Details(player);

  const library = new Library(player);
  library.init();

  const sort = new LibrarySort();
  sort.init();

  // Get DOM elements
  const signupBtn = document.querySelector(".signup-btn");
  const loginBtn = document.querySelectorAll(".login-btn");
  const authModal = document.getElementById("authModal");
  const modalClose = document.getElementById("modalClose");
  const signupForm = document.getElementById("signupForm");
  const loginForm = document.getElementById("loginForm");
  const showLoginBtn = document.getElementById("showLogin");
  const showSignupBtn = document.getElementById("showSignup");

  // Function to show signup form
  function showSignupForm() {
    signupForm.style.display = "block";
    loginForm.style.display = "none";
  }

  // Function to show login form
  function showLoginForm() {
    signupForm.style.display = "none";
    loginForm.style.display = "block";
  }

  // Function to open modal
  function openModal() {
    authModal.classList.add("show");
    document.body.style.overflow = "hidden"; // Prevent background scrolling
  }

  // Open modal with Sign Up form when clicking Sign Up button
  signupBtn.addEventListener("click", function () {
    showSignupForm();
    openModal();
  });

  // Open modal with Login form when clicking Login button
  loginBtn.forEach((btn) => {
    btn.addEventListener("click", function () {
      showLoginForm();
      openModal();
    });
  });

  // Close modal function
  function closeModal() {
    authModal.classList.remove("show");
    document.body.style.overflow = "auto"; // Restore scrolling
  }

  // Close modal when clicking close button
  modalClose.addEventListener("click", closeModal);

  // Close modal when clicking overlay (outside modal container)
  authModal.addEventListener("click", function (e) {
    if (e.target === authModal) {
      closeModal();
    }
  });

  // Close modal with Escape key
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && authModal.classList.contains("show")) {
      closeModal();
    }
  });

  // Switch to Login form
  showLoginBtn.addEventListener("click", function () {
    showLoginForm();
  });

  // Switch to Signup form
  showSignupBtn.addEventListener("click", function () {
    showSignupForm();
  });

  // Xử lý sign up
  signupForm
    .querySelector(".auth-form-content")
    .addEventListener("submit", async (e) => {
      e.preventDefault();
      const signUpBtn = signupForm.querySelector(".signup-btn");
      btnSpinnerLoading(signUpBtn, true);

      const emailInput = document.querySelector("#signupEmail");
      const passwordInput = document.querySelector("#signupPassword");
      const emailGroup = emailInput.closest(".form-group");
      const passWordGroup = passwordInput.closest(".form-group");

      const email = emailInput.value;
      const password = passwordInput.value;

      const credentials = { email, password };
      try {
        const { user, access_token } = await httpRequest.post(
          "auth/register",
          credentials
        );
        localStorage.setItem("accessToken", access_token);
        // localStorage.setItem("refreshToken", refresh_token);
        localStorage.setItem("currentUser", JSON.stringify(user));

        updateCurrentUser(user);
        await renderUser(user);
        closeModal();
        handleToastMessage("Signup successfully");
      } catch (error) {
        const errorType = error?.response?.error;
        switch (errorType.code) {
          case "EMAIL_EXISTS":
            emailGroup.classList.add("invalid");
            emailGroup
              .querySelector(".error-message")
              .querySelector("span").textContent = errorType.message;

            break;
          case "VALIDATION_ERROR":
            if (errorType.details[0].field === "email") {
              emailGroup.classList.add("invalid");
              emailGroup
                .querySelector(".error-message")
                .querySelector("span").textContent =
                errorType.details[0].message;
            } else {
              passWordGroup.classList.add("invalid");
              passWordGroup
                .querySelector(".error-message")
                .querySelector("span").textContent =
                error?.response?.error?.details[0].message;
            }

            break;
        }
      } finally {
        btnSpinnerLoading(signUpBtn, false);
      }
    });

  // Xử lý login
  loginForm
    .querySelector(".auth-form-content")
    .addEventListener("submit", async (e) => {
      e.preventDefault();
      const loginBtn = loginForm.querySelector(".login-btn");
      btnSpinnerLoading(loginBtn, true);

      const emailInput = loginForm.querySelector("#loginEmail");
      const passwordInput = loginForm.querySelector("#loginPassword");
      const emailGroup = emailInput.closest(".form-group");
      const passWordGroup = passwordInput.closest(".form-group");

      const email = emailInput.value;
      const password = passwordInput.value;

      const credentials = { email, password };
      try {
        const { user, access_token } = await httpRequest.post(
          "auth/login",
          credentials
        );

        localStorage.setItem("accessToken", access_token);
        // localStorage.setItem("refreshToken", refresh_token);
        localStorage.setItem("currentUser", JSON.stringify(user));

        updateCurrentUser(user);
        await renderUser(user);
        closeModal();
        handleToastMessage("Login successfully");
      } catch (error) {
        const errorType = error?.response?.error;
        console.log(error);
        switch (errorType.code) {
          case "INVALID_CREDENTIALS":
            passWordGroup.classList.add("invalid");
            passWordGroup
              .querySelector(".error-message")
              .querySelector("span").textContent = errorType.message;

            break;
          case "VALIDATION_ERROR":
            errorType.details.map((err) => {
              const field = err.field;
              if (err.field === "email") {
                emailGroup.classList.add("invalid");
                emailGroup
                  .querySelector(".error-message")
                  .querySelector("span").textContent = err.message;
              } else if (err.field === "password") {
                passWordGroup.classList.add("invalid");
                passWordGroup
                  .querySelector(".error-message")
                  .querySelector("span").textContent = err.message;
              }
            });
        }
      } finally {
        btnSpinnerLoading(loginBtn, false);
      }
    });

  // xử lý focus in form ẩn/hiện invalid form

  signupForm.addEventListener("focusin", handleInvalidForm);
  loginForm.addEventListener("focusin", handleInvalidForm);

  function handleInvalidForm(e) {
    const form = e.target.closest(".form-group");
    if (form?.classList?.contains("invalid")) {
      form.classList.remove("invalid");
    }
  }

  // Hàm xử lý spinner loading cho signup btn & login btn
  function btnSpinnerLoading(btn, loading) {
    btn.classList.toggle("is-loading", loading);
    btn.toggleAttribute("disabled", loading);
  }

  const userAvatar = document.getElementById("userAvatar");
  const userDropdown = document.getElementById("userDropdown");
  const logoutBtn = document.getElementById("logoutBtn");

  // Toggle dropdown when clicking avatar
  userAvatar.addEventListener("click", function (e) {
    e.stopPropagation();
    userDropdown.classList.toggle("show");
  });

  // Close dropdown when clicking outside
  document.addEventListener("click", function (e) {
    if (!userAvatar.contains(e.target) && !userDropdown.contains(e.target)) {
      userDropdown.classList.remove("show");
    }
  });

  // Close dropdown when pressing Escape
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && userDropdown.classList.contains("show")) {
      userDropdown.classList.remove("show");
    }
  });

  // Handle logout button click
  logoutBtn.addEventListener("click", async function () {
    // Close dropdown first
    userDropdown.classList.remove("show");

    console.log("Logout clicked");
    try {
      const accessToken = localStorage.getItem("accessToken");
      const currentUser = localStorage.getItem("currentUser");
      const res = await httpRequest.post("auth/logout", null);
      if (accessToken) localStorage.removeItem("accessToken");
      if (currentUser) localStorage.removeItem("currentUser");

      if (res.message !== "Logout successfully")
        console.log("logout successfully");
    } catch (error) {
      console.log(error);
    } finally {
      renderUser(null);
      handleToastMessage("Logout successfully");
    }
  });

  // hàm render user
  function renderUser(user) {
    const authBtns = document.querySelector(".auth-buttons");
    const userInfo = document.querySelector(".user-info");

    const userExist = JSON.parse(localStorage.getItem("currentUser"));

    if (user || userExist) {
      updateCurrentUser(userExist);
      authBtns.classList.remove("show");
      userInfo.classList.add("show");
    } else {
      authBtns.classList.add("show");
      userInfo.classList.remove("show");
    }
    document.dispatchEvent(
      new CustomEvent("auth:changed", { detail: { isLogin: !!user } })
    );
  }

  // update current user
  async function updateCurrentUser(user) {
    const userAvatar = document.querySelector("#userAvatar");
    const userName = document.querySelector(".user-name");
    console.log();
    if (user.avatar_url) {
      userAvatar.src = user.avatar_url;
    }
    if (user.email) {
      userName.textContent = user.email;
    }
  }

  // xử lý ngăn chặn nổi bọt khi bấm chuột phải
  document.addEventListener("contextmenu", function (e) {
    e.preventDefault();
  });
  document.querySelectorAll(".allow-context").forEach((item) => {
    item.addEventListener("contextmenu", (e) => e.stopPropagation(), {
      capture: true,
    });
  });

  // hàm xử lý ẩn/ hiện toast message
  function handleToastMessage(data) {
    const toastMessage = document.getElementById("toast-message");
    toastMessage.classList.add("show");
    toastMessage.textContent = data;
    setTimeout(function () {
      toastMessage.classList.remove("show");
    }, 3000);
  }

  const qEl = document.getElementById("q");
  const searchClose = document.querySelector(".search-close");

  //xử lý khi click vào logo quay trở lại home
  const homeBtn = document.querySelector(".home-btn");
  const logoBtn = document.querySelector(".logo");

  homeBtn.addEventListener("click", () => {
    console.log("clicked");
    qEl.value = "";
    searchClose.classList.remove("show");
    window.location.hash = "";
  });
  logoBtn.addEventListener("click", () => {
    qEl.value = "";
    searchClose.classList.remove("show");
    window.location.hash = "";
  });

  searchClose.addEventListener("click", () => {
    qEl.value = "";
    searchClose.classList.remove("show");
    home.init();
    qEl.focus();
  });

  qEl.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      qEl.value = "";
      searchClose.classList.remove("show");
      home.init();
    }
  });

  // xử lý search sử dụng debounce

  function debounce(fn, delay) {
    let timer;
    return function (...args) {
      clearTimeout(timer);
      timer = setTimeout(() => {
        fn.apply(this, args);
      }, delay);
    };
  }

  const wrapper = document.querySelector(".content-wrapper");

  const onType = debounce(async () => {
    const term = qEl.value.trim();
    searchClose.classList.add("show");
    if (!term.length) {
      home.init();
      return;
    }

    try {
      wrapper.innerHTML = "";
      const res = await httpRequest.get(
        `search?q=${term}&type=all&limit=20&offset=0`
      );

      const { tracks, artists, playlists, albums } = res?.results;

      if (res?.total_results === 0) {
        const empty = document.createElement("div");
        empty.className = "search-empty-section";
        const h2 = document.createElement("h2");

        h2.textContent = `No results found for "${term}"`;

        const p = document.createElement("p");
        p.textContent =
          "Please make sure your words are spelled correctly, or use fewer or different keywords.";

        empty.appendChild(h2);
        empty.appendChild(p);

        wrapper.replaceChildren(empty);

        return;
      }

      if (tracks.length > 0) {
        const trackList = renderTrack("Track", tracks);
        wrapper.appendChild(trackList);
      }
      if (artists.length > 0) {
        const artistList = renderArtistHome("Artist", artists);
        wrapper.appendChild(artistList);
      }
      if (albums.length > 0) {
        // logic renderAlbum here
      }
      if (playlists.length > 0) {
        // logic renderPlaylist here
      }
    } catch (error) {
      console.log(error);
    }
  });

  qEl.addEventListener("input", onType);

  // window lắng nghe sự kiện thay đổi url

  window.addEventListener("hashchange", handleRoute);
  window.addEventListener("DOMContentLoaded", handleRoute);

  // hàm xử lý thay đổi bởi hash trên url
  function handleRoute() {
    const currentPath = window.location.hash.slice(1) || "/";
    let isNotFound = false;

    const parts = currentPath.split("/");

    if (currentPath === "/") {
      home.init();
      return;
    }
    if (parts[1] === "artists" && parts[2]) {
      console.log("chuyển hướng sang artist detail");
      const artistId = parts[2];
      detail.init("artist", artistId);
      return;
    }
    if (parts[1] === "playlists" && parts[2]) {
      console.log("chuyển hướng sang playlist detail");
      const artistId = parts[2];
      detail.init("playlist", artistId);
      return;
    }
    renderNotFoundPage();
  }

  function renderNotFoundPage() {
    console.log(document.querySelector("body"));
    document.querySelector("body").innerHTML = `<div class="not-found-wrapper">
      <div class="logo"><i class="fab fa-spotify"></i></div>
      <h1>Page not found</h1>
      <p>We can’t seem to find the page you are looking for.</p>
      <button class="back-home-btn"><span class="text">Home</span></button>
      <a href="">Help</a>

    </div>`;
  }

  // TODO: Implement other functionality here
  // home
});

// User Menu Dropdown Functionality
document.addEventListener("DOMContentLoaded", function () {});

// Other functionality
document.addEventListener("DOMContentLoaded", function () {});

// Kiểm tra đăng nhập
// document.addEventListener("DOMContentLoaded", renderUser());
