// --- 1. DEFINE DOM ELEMENTS ---
const bookmarkForm = document.getElementById("bookmark-form");
const nameInput = document.getElementById("bookmark-name");
const urlInput = document.getElementById("bookmark-url");
const bookmarksList = document.getElementById("bookmarks-list");
const createShortUrlCheckbox = document.getElementById("create-short-url");
const shortUrlContainer = document.getElementById("short-url-container");
const shortUrlCodeInput = document.getElementById("short-url-code");

// Modal Elements
const modal = document.getElementById("custom-modal");
const modalTitle = document.getElementById("modal-title");
const modalMessage = document.getElementById("modal-message");
const modalButtons = document.getElementById("modal-buttons");

// --- NEW: MODAL HELPER FUNCTIONS ---
function hideModal() {
  modal.classList.add("hidden");
}

function showModal(title, message, buttons) {
  modalTitle.textContent = title;
  modalMessage.textContent = message;
  modalButtons.innerHTML = ""; // Clear previous buttons

  buttons.forEach((buttonInfo) => {
    const button = document.createElement("button");
    button.textContent = buttonInfo.text;
    button.className = buttonInfo.class;
    button.onclick = () => {
      hideModal();
      if (buttonInfo.callback) {
        buttonInfo.callback();
      }
    };
    modalButtons.appendChild(button);
  });

  modal.classList.remove("hidden");
}

// --- 2. URL REDIRECT LOGIC (Unchanged) ---
function handleShortUrlRedirect() {
  const hash = window.location.hash.substring(1);
  if (hash) {
    const bookmarks = getBookmarks();
    const foundBookmark = bookmarks.find((b) => b.shortUrl === hash);
    if (foundBookmark) {
      window.location.href = foundBookmark.url;
    } else {
      showModal(
        "Link Not Found",
        `Sorry, the short link "#${hash}" was not found.`,
        [
          {
            text: "OK",
            class:
              "bg-blue-600 text-white font-bold py-2 px-4 rounded-md hover:bg-blue-700",
          },
        ]
      );
      window.location.hash = "";
    }
  }
}
window.addEventListener("hashchange", handleShortUrlRedirect);
handleShortUrlRedirect();

// --- NEW: EVENT LISTENER FOR THE CHECKBOX ---
createShortUrlCheckbox.addEventListener("change", () => {
  if (createShortUrlCheckbox.checked) {
    shortUrlContainer.classList.remove("hidden");
  } else {
    shortUrlContainer.classList.add("hidden");
    shortUrlCodeInput.value = ""; // Clear input if unchecked
  }
});

// --- 3. HANDLE FORM SUBMISSION (Updated) ---
bookmarkForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const name = nameInput.value.trim();
  const url = urlInput.value.trim();

  if (!name || !url) {
    showModal("Input Error", "Please fill in both the name and URL.", [
      {
        text: "OK",
        class:
          "bg-blue-600 text-white font-bold py-2 px-4 rounded-md hover:bg-blue-700",
      },
    ]);
    return;
  }

  let shortUrl = null;
  if (createShortUrlCheckbox.checked) {
    const shortCode = shortUrlCodeInput.value.trim();
    if (!shortCode) {
      showModal(
        "Input Error",
        "Please enter a short code or uncheck the box.",
        [
          {
            text: "OK",
            class:
              "bg-blue-600 text-white font-bold py-2 px-4 rounded-md hover:bg-blue-700",
          },
        ]
      );
      return;
    }
    if (isShortUrlTaken(shortCode)) {
      showModal(
        "Error",
        `The short URL "${shortCode}" is already taken. Please choose another.`,
        [
          {
            text: "OK",
            class:
              "bg-blue-600 text-white font-bold py-2 px-4 rounded-md hover:bg-blue-700",
          },
        ]
      );
      return;
    }
    shortUrl = shortCode;
  }

  const newBookmark = { name, url: ensureHttp(url), shortUrl };
  addBookmark(newBookmark);

  // Reset the form completely
  bookmarkForm.reset();
  createShortUrlCheckbox.checked = false;
  shortUrlContainer.classList.add("hidden");
});

// --- 4. BOOKMARK MANAGEMENT FUNCTIONS ---
function getBookmarks() {
  return JSON.parse(localStorage.getItem("bookmarks")) || [];
}

function addBookmark(bookmark) {
  const bookmarks = getBookmarks();
  bookmarks.push(bookmark);
  localStorage.setItem("bookmarks", JSON.stringify(bookmarks));
  renderBookmarks();
}

// Updated to use the modal for confirmation
function deleteBookmark(index) {
  showModal(
    "Confirm Deletion",
    "Are you sure you want to delete this bookmark?",
    [
      {
        text: "Yes, Delete",
        class:
          "bg-red-600 text-white font-bold py-2 px-4 rounded-md hover:bg-red-700",
        callback: () => performDeletion(index),
      },
      {
        text: "Cancel",
        class:
          "bg-slate-300 text-slate-800 font-bold py-2 px-4 rounded-md hover:bg-slate-400",
        callback: null, // Does nothing, just closes modal
      },
    ]
  );
}

// The actual deletion logic, separated from the confirmation
function performDeletion(index) {
  const bookmarks = getBookmarks();
  bookmarks.splice(index, 1);
  localStorage.setItem("bookmarks", JSON.stringify(bookmarks));
  renderBookmarks();
}

function isShortUrlTaken(shortCode) {
  return getBookmarks().some((b) => b.shortUrl === shortCode);
}
function ensureHttp(url) {
  return !/^https?:\/\//i.test(url) ? "http://" + url : url;
}

function copyToClipboard(text, buttonElement) {
  navigator.clipboard
    .writeText(text)
    .then(() => {
      const originalText = buttonElement.innerHTML;
      buttonElement.innerHTML = "Copied!";
      buttonElement.disabled = true;
      setTimeout(() => {
        buttonElement.innerHTML = originalText;
        buttonElement.disabled = false;
      }, 1500);
    })
    .catch((err) => console.error("Failed to copy: ", err));
}

// --- 5. RENDER BOOKMARKS (Unchanged) ---
function renderBookmarks() {
  const bookmarks = getBookmarks();
  bookmarksList.innerHTML = "";

  if (bookmarks.length === 0) {
    bookmarksList.innerHTML = `<p class="text-slate-500 text-center py-4">You have no bookmarks yet. Add one above!</p>`;
  } else {
    bookmarks.forEach((bookmark, index) => {
      const bookmarkElement = document.createElement("div");
      bookmarkElement.className =
        "bg-white p-4 rounded-lg shadow-sm flex items-center justify-between gap-4";

      let shortUrlHtml = "";
      if (bookmark.shortUrl) {
        const fullShortUrl = `${window.location.origin}${window.location.pathname}#${bookmark.shortUrl}`;
        shortUrlHtml = `
                            <div class="mt-2 text-xs text-slate-500 flex items-center gap-2 flex-wrap">
                                <span>Short Link: </span>
                                <a href="#${bookmark.shortUrl}" target="_blank" class="text-blue-500 hover:underline break-all">${fullShortUrl}</a>
                                <button onclick="copyToClipboard('${fullShortUrl}', this)" class="text-xs bg-slate-200 hover:bg-slate-300 text-slate-700 font-semibold py-1 px-2 rounded-md transition-colors">Copy</button>
                            </div>`;
      }

      bookmarkElement.innerHTML = `
                        <div class="flex-grow min-w-0">
                            <h3 class="font-bold text-lg text-slate-800 truncate">${bookmark.name}</h3>
                            <a href="${bookmark.url}" target="_blank" class="text-sm text-green-600 hover:underline break-all">${bookmark.url}</a>
                            ${shortUrlHtml}
                        </div>
                        <button onclick="deleteBookmark(${index})" class="flex-shrink-0 text-red-500 hover:text-red-700 font-bold ml-4 p-2 rounded-full hover:bg-red-100 transition-colors">&times;</button>
                    `;
      bookmarksList.appendChild(bookmarkElement);
    });
  }
}

// --- 6. INITIAL RENDER ---
renderBookmarks();
