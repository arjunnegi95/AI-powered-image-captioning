/* ─── State ──────────────────────────────────────────────────────────────── */
let selectedFile = null;

/* ─── Elements ───────────────────────────────────────────────────────────── */
const appShell     = document.querySelector(".app-shell");
const dropZone     = document.getElementById("dropZone");
const fileInput    = document.getElementById("fileInput");
const browseBtn    = document.getElementById("browseBtn");
const uploadIdle   = document.getElementById("uploadIdle");
const uploadPreview= document.getElementById("uploadPreview");
const previewImg   = document.getElementById("previewImg");
const removeBtn    = document.getElementById("removeBtn");
const generateBtn  = document.getElementById("generateBtn");
const rightPanel   = document.getElementById("rightPanel");
const closePanelBtn= document.getElementById("closePanelBtn");
const resultBox    = document.getElementById("resultBox");
const copyBtn      = document.getElementById("copyBtn");
const copyToast    = document.getElementById("copyToast");
const errorBanner  = document.getElementById("errorBanner");
const errorText    = document.getElementById("errorText");
const wordCount    = document.getElementById("wordCount");
const statusDot    = document.getElementById("statusDot");
const statusLabel  = document.getElementById("statusLabel");

/* ─── Health check ───────────────────────────────────────────────────────── */
async function checkHealth() {
  try {
    const res  = await fetch("/api/health");
    const data = await res.json();
    if (data.status === "ok" && data.tokenConfigured) {
      statusDot.classList.add("online");
      statusLabel.textContent = "API ready";
    } else {
      statusDot.classList.add("offline");
      statusLabel.textContent = data.tokenConfigured ? "Server error" : "Token missing";
    }
  } catch {
    statusDot.classList.add("offline");
    statusLabel.textContent = "Offline";
  }
}
checkHealth();

/* ─── Right panel open / close ───────────────────────────────────────────── */
function openPanel() {
  rightPanel.classList.add("open");
  appShell.classList.add("panel-open");
}

function closePanel() {
  rightPanel.classList.remove("open");
  appShell.classList.remove("panel-open");
}

closePanelBtn.addEventListener("click", closePanel);

/* ─── Drag & drop ────────────────────────────────────────────────────────── */
dropZone.addEventListener("dragover", (e) => {
  e.preventDefault();
  dropZone.classList.add("drag-over");
});
dropZone.addEventListener("dragleave", () => dropZone.classList.remove("drag-over"));
dropZone.addEventListener("drop", (e) => {
  e.preventDefault();
  dropZone.classList.remove("drag-over");
  const file = e.dataTransfer.files[0];
  if (file) handleFileSelect(file);
});

/* ─── Click to browse ────────────────────────────────────────────────────── */
dropZone.addEventListener("click", (e) => {
  if (e.target === removeBtn || removeBtn.contains(e.target)) return;
  if (!selectedFile) fileInput.click();
});
browseBtn.addEventListener("click", (e) => {
  e.stopPropagation();
  fileInput.click();
});
fileInput.addEventListener("change", () => {
  if (fileInput.files[0]) handleFileSelect(fileInput.files[0]);
});

/* ─── File handling ──────────────────────────────────────────────────────── */
function handleFileSelect(file) {
  const allowed = ["image/jpeg", "image/png", "image/gif", "image/webp"];
  if (!allowed.includes(file.type)) {
    showError("Unsupported file type. Please upload a JPEG, PNG, GIF, or WebP image.");
    return;
  }
  if (file.size > 10 * 1024 * 1024) {
    showError("File is too large. Maximum size is 10 MB.");
    return;
  }

  selectedFile = file;
  hideError();
  closePanel();

  const reader = new FileReader();
  reader.onload = (e) => {
    previewImg.src = e.target.result;
    uploadIdle.hidden = true;
    uploadPreview.hidden = false;
    generateBtn.disabled = false;
  };
  reader.readAsDataURL(file);
}

/* ─── Remove image ───────────────────────────────────────────────────────── */
removeBtn.addEventListener("click", (e) => {
  e.stopPropagation();
  resetUpload();
});

function resetUpload() {
  selectedFile = null;
  previewImg.src = "";
  fileInput.value = "";
  uploadIdle.hidden = false;
  uploadPreview.hidden = true;
  generateBtn.disabled = true;
  closePanel();
  hideError();
}

/* ─── Generate ───────────────────────────────────────────────────────────── */
generateBtn.addEventListener("click", async () => {
  if (!selectedFile) return;

  const style = document.querySelector('input[name="style"]:checked')?.value || "descriptive";

  setLoading(true);
  hideError();

  const formData = new FormData();
  formData.append("image", selectedFile);
  formData.append("style", style);

  try {
    let res;
    try {
      res = await fetch("/api/caption", { method: "POST", body: formData });
    } catch {
      throw new Error(
        'Cannot reach the server. Run "npm start" and open http://localhost:3000'
      );
    }

    let data;
    try {
      data = await res.json();
    } catch {
      throw new Error(
        `Server returned an unexpected response (HTTP ${res.status}). ` +
        "Make sure you're visiting http://localhost:3000."
      );
    }

    if (!res.ok || data.error) {
      throw new Error(data.error || "Something went wrong.");
    }

    showResult(data.caption);
  } catch (err) {
    showError(err.message || "Failed to generate caption. Please try again.");
  } finally {
    setLoading(false);
  }
});

/* ─── Copy ───────────────────────────────────────────────────────────────── */
copyBtn.addEventListener("click", async () => {
  const text = resultBox.textContent;
  if (!text) return;
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const range = document.createRange();
    range.selectNodeContents(resultBox);
    window.getSelection().removeAllRanges();
    window.getSelection().addRange(range);
    document.execCommand("copy");
  }
  copyBtn.classList.add("copied");
  copyBtn.querySelector("span").textContent = "Copied!";
  copyToast.classList.add("show");
  setTimeout(() => {
    copyBtn.classList.remove("copied");
    copyBtn.querySelector("span").textContent = "Copy all";
    copyToast.classList.remove("show");
  }, 2000);
});

/* ─── UI helpers ─────────────────────────────────────────────────────────── */
function setLoading(on) {
  generateBtn.classList.toggle("loading", on);
  generateBtn.disabled = on;
  generateBtn.querySelector(".btn-loading").hidden = !on;
  generateBtn.querySelector(".btn-inner").hidden = on;
  if (!on) generateBtn.disabled = !selectedFile;
}

function showResult(caption) {
  // Update text
  resultBox.textContent = caption;

  // Re-trigger the fade-up animation
  resultBox.style.animation = "none";
  void resultBox.offsetHeight; // force reflow so animation restarts
  resultBox.style.animation = "";

  const words = caption.trim().split(/\s+/).length;
  wordCount.textContent = `${words} word${words !== 1 ? "s" : ""}`;

  openPanel();

  // Scroll output to top (helpful when switching between long and short captions)
  setTimeout(() => {
    document.querySelector(".panel-scroll").scrollTop = 0;
  }, 50);
}

function showError(msg) {
  errorText.textContent = msg;
  errorBanner.hidden = false;
}

function hideError() {
  errorBanner.hidden = true;
  errorText.textContent = "";
}