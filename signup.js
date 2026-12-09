const API = "https://tripboard-backend.onrender.com/api";
function getToken() {
  return localStorage.getItem("tripboard_token");
}
function getUserId() {
  try {
    const u = JSON.parse(localStorage.getItem("tripboard_user") || "{}");
    if (u.email) return u.email;
    if (u.id) return String(u.id);
  } catch (err) {}
  return localStorage.getItem("tripboard_token") || "guest";
}
function getCurrentUserEmail() {
  try {
    const u = JSON.parse(localStorage.getItem("tripboard_user") || "{}");
    if (u.email) return u.email;
  } catch (err) {}
  return "";
}
function getCurrentUserName() {
  return localStorage.getItem("tripboard_name") || "";
}
function scopedKey(base) {
  return base + "__" + getUserId();
}
function scopedGet(base) {
  return localStorage.getItem(scopedKey(base));
}
function scopedSet(base, value) {
  localStorage.setItem(scopedKey(base), value);
}
function scopedGetJson(base, fallback) {
  try {
    return JSON.parse(scopedGet(base) || JSON.stringify(fallback));
  } catch (err) {
    return fallback;
  }
}
function getInitials(fullName) {
  if (!fullName) return "AM";
  const parts = fullName.trim().split(" ").filter(Boolean);
  if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
  return parts[0].charAt(0).toUpperCase() + parts[parts.length - 1].charAt(0).toUpperCase();
}
function parseDateSafe(v) {
  if (!v) return null;
  if (v instanceof Date) return isNaN(v.getTime()) ? null : v;
  if (typeof v === "number") {
    const d = new Date(v);
    return isNaN(d.getTime()) ? null : d;
  }
  let s = String(v).trim();
  if (!s || s === "Invalid Date" || s === "Invalid date") return null;
  const m = s.match(/(\d{4})-(\d{2})-(\d{2})/);
  if (m) {
    const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
    return isNaN(d.getTime()) ? null : d;
  }
  const d2 = new Date(s);
  return isNaN(d2.getTime()) ? null : d2;
}
function toDateInputValue(v) {
  if (!v) return "";
  let s = String(v).trim();
  if (s === "Invalid Date" || s === "Invalid date") return "";
  const m = s.match(/(\d{4})-(\d{2})-(\d{2})/);
  if (m) return m[1] + "-" + m[2] + "-" + m[3];
  const d = parseDateSafe(v);
  if (!d) return "";
  const y = d.getFullYear();
  const mo = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return y + "-" + mo + "-" + day;
}
function fmtShort(v) {
  const d = parseDateSafe(v);
  if (!d) return "";
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}
function fmtFull(v) {
  const d = parseDateSafe(v);
  if (!d) return "";
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}
function getDaysToGo(startDate, endDate) {
  const start = parseDateSafe(startDate);
  const end = parseDateSafe(endDate);
  if (!start || !end) return 0;
  const s = new Date(start.getFullYear(), start.getMonth(), start.getDate());
  const e = new Date(end.getFullYear(), end.getMonth(), end.getDate());
  const diff = Math.round((e - s) / 86400000);
  return diff < 0 ? 0 : diff;
}
function getDaysUntil(dateValue) {
  const target = parseDateSafe(dateValue);
  if (!target) return null;
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const t = new Date(target.getFullYear(), target.getMonth(), target.getDate());
  return Math.round((t - today) / 86400000);
}
async function apiFetch(path, options = {}) {
  const token = getToken();
  const res = await fetch(API + path, {
    ...options,
    headers: {
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {})
    }
  });
  const data = await res.json().catch(() => ({}));
  if (res.status === 401) {
    localStorage.removeItem("tripboard_token");
    window.location.href = "signup.html";
    throw new Error("Session expired");
  }
  if (!res.ok) throw new Error(data.message || "Something went wrong");
  return data;
}
const isAuthPage = window.location.href.includes("signup.html") || window.location.href.includes("login.html");
if (!getToken() && !isAuthPage) {
  localStorage.setItem("tripboard_redirect_after_login", window.location.pathname.split("/").pop() + window.location.search);
  window.location.href = "signup.html";
}
const avatarBtn = document.getElementById("userAvatar");
function setAvatar() {
  if (!avatarBtn) return;
  const savedInitials = localStorage.getItem("tripboard_initials");
  if (savedInitials) {
    avatarBtn.textContent = savedInitials;
    return;
  }
  const savedName = localStorage.getItem("tripboard_name");
  if (savedName) avatarBtn.textContent = getInitials(savedName);
}
setAvatar();
if (!localStorage.getItem("tripboard_name") && getToken()) {
  fetch(API + "/users/me", { headers: { Authorization: `Bearer ${getToken()}` } })
    .then(r => r.json())
    .then(d => {
      const name = d.data?.name || d.name || "";
      if (name) {
        localStorage.setItem("tripboard_name", name);
        localStorage.setItem("tripboard_initials", getInitials(name));
        setAvatar();
      }
    })
    .catch(() => {});
}
const notifBtn = document.getElementById("notifBtn");
if (notifBtn) {
  notifBtn.addEventListener("click", function () {
    window.location.href = "Alert.html";
  });
}
function clearNewTripState() {
  localStorage.removeItem("currentTripId");
  sessionStorage.removeItem("tripDetails");
  sessionStorage.removeItem("createdTrip");
  sessionStorage.removeItem("tripCoverPhoto");
  sessionStorage.removeItem("budgetDetails");
}
window.openTrip = function (id) {
  localStorage.setItem("currentTripId", id);
  window.location.href = "Create-trips.html?id=" + encodeURIComponent(id);
};
window.goNewTrip = function () {
  clearNewTripState();
  window.location.href = "Create-trips.html";
};
const newTripBtn = document.getElementById("newTripBtn");
if (newTripBtn) {
  newTripBtn.addEventListener("click", function () {
    clearNewTripState();
    window.location.href = "Create-trips.html";
  });
}
if (avatarBtn) {
  avatarBtn.addEventListener("click", function () {
    window.location.href = "Profile.html";
  });
}
const loginTab = document.getElementById("login-tab");
const signupTab = document.getElementById("signup-tab");
const nameField = document.getElementById("name-field");
const submitBtn = document.getElementById("submit-btn");
const forgotLink = document.getElementById("forgot-link");
const authForm = document.getElementById("authForm");
const errorText = document.getElementById("auth-error");
let isLogin = false;
function showError(msg) {
  if (!errorText) return;
  errorText.textContent = msg;
  errorText.style.display = "block";
}
function hideError() {
  if (!errorText) return;
  errorText.style.display = "none";
}
if (loginTab && signupTab) {
  loginTab.addEventListener("click", function () {
    isLogin = true;
    loginTab.classList.add("active");
    signupTab.classList.remove("active");
    if (nameField) nameField.style.display = "none";
    if (submitBtn) submitBtn.textContent = "Log in";
    if (forgotLink) forgotLink.style.display = "block";
    hideError();
  });
  signupTab.addEventListener("click", function () {
    isLogin = false;
    signupTab.classList.add("active");
    loginTab.classList.remove("active");
    if (nameField) nameField.style.display = "block";
    if (submitBtn) submitBtn.textContent = "Create account";
    if (forgotLink) forgotLink.style.display = "none";
    hideError();
  });
}
if (forgotLink) {
  forgotLink.addEventListener("click", function (e) {
    e.preventDefault();
    showError("Password reset is not ready yet. Try again soon.");
  });
}
const googleBtn = document.getElementById("google-btn");
if (googleBtn) {
  googleBtn.addEventListener("click", function () {
    showError("Google sign-in is not ready yet. Email works for now.");
  });
}
if (authForm) {
  authForm.addEventListener("submit", async function (e) {
    e.preventDefault();
    hideError();
    const nameInput = document.getElementById("name").value.trim();
    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;
    if (!email || !password) {
      showError("Fill in your email and password first.");
      return;
    }
    if (!isLogin && !nameInput) {
      showError("What's your full name?");
      return;
    }
    const oldText = submitBtn.textContent;
    submitBtn.textContent = "One sec...";
    submitBtn.disabled = true;
    try {
      let url = "";
      let body = {};
      if (isLogin) {
        url = API + "/auth/login";
        body = { email: email, password: password };
      } else {
        url = API + "/auth/register";
        body = { name: nameInput, email: email, password: password };
      }
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 60000);
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        signal: controller.signal
      });
      clearTimeout(timeout);
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        showError(data.message || "Hmm, that didn't work. Try again.");
        return;
      }
      const newToken = data.data?.token || data.data?.accessToken || data.token;
      let userName = nameInput;
      if (isLogin) {
        userName = data.data?.user?.name || data.data?.name || localStorage.getItem("tripboard_name") || "";
        if (!userName && newToken) {
          try {
            const meRes = await fetch(API + "/users/me", { headers: { Authorization: `Bearer ${newToken}` } });
            const meData = await meRes.json();
            userName = meData.data?.name || meData.name || "";
          } catch (err) {}
        }
      }
      if (!newToken) {
        showError("Hmm, that didn't work. Try again.");
        return;
      }
      if (newToken) localStorage.setItem("tripboard_token", newToken);
      if (userName) {
        localStorage.setItem("tripboard_name", userName);
        localStorage.setItem("tripboard_initials", getInitials(userName));
      }
      const apiUser = data.data?.user || data.data || {};
      const storedUser = { ...apiUser, name: apiUser.name || userName, email: apiUser.email || email };
      localStorage.setItem("tripboard_user", JSON.stringify(storedUser));
      localStorage.removeItem("tripboard_trips");
      localStorage.removeItem("tripboard_alerts");
      localStorage.removeItem("tripboard_activity");
      const redirectAfterLogin = localStorage.getItem("tripboard_redirect_after_login");
      if (redirectAfterLogin) {
        localStorage.removeItem("tripboard_redirect_after_login");
        window.location.href = redirectAfterLogin;
      } else {
        window.location.href = "dashboard.html";
      }
    } catch (err) {
      if (err.name === "AbortError") {
        showError("It's taking a while. Try again.");
      } else {
        showError("No connection. Check your internet and try again.");
      }
    } finally {
      submitBtn.textContent = oldText;
      submitBtn.disabled = false;
    }
  });
}
const tripsGrid = document.getElementById("tripsGrid");
if (tripsGrid) {
  const emptyMsg = document.getElementById("emptyMsg");
  const searchInput = document.getElementById("search");
  let allTrips = [];
  let currentTab = "upcoming";
  const colors = ["#0f5b5b", "#c2410c", "#5b4b8a", "#7a8a2a", "#b45309", "#be185d"];
  function normaliseTrip(t, idx) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const retDate = parseDateSafe(t.returnDate || t.endDate) || today;
    let tab = "upcoming";
    if (retDate < today) tab = "past";
    if (t.status === "Invited") tab = "invites";
    const dep = toDateInputValue(t.departureDate || t.startDate);
    const ret = toDateInputValue(t.returnDate || t.endDate);
    return {
      id: t.id || Date.now() + idx,
      name: t.name || t.tripName || "Untitled trip",
      destination: t.destination || "",
      departureDate: dep,
      returnDate: ret,
      status: t.status || "Planning",
      members: [localStorage.getItem("tripboard_initials") || "AM"],
      tab: tab,
      dark: idx === 0
    };
  }
  function renderTrips() {
    const q = searchInput ? searchInput.value.toLowerCase() : "";
    let list = allTrips.filter(t => t.tab === currentTab);
    if (q) list = list.filter(t => (t.name + " " + t.destination).toLowerCase().includes(q));
    if (emptyMsg) emptyMsg.textContent = list.length === 0 ? "No trips here yet." : "";
    let html = list.map(t => {
      const membersHtml = t.members.map((m, i) => `<span style="background:${colors[i % colors.length]}">${m}</span>`).join("");
      const dateText = (t.departureDate && t.returnDate) ? fmtShort(t.departureDate) + " - " + fmtFull(t.returnDate) + (t.destination ? " · " + t.destination : "") : (t.destination || "");
      return `<div class="trip-card ${t.dark ? "dark" : ""}" onclick="openTrip('${t.id}')"><div class="trip-card-top"><span class="trip-pill">${t.status}</span><div class="trip-members">${membersHtml}</div></div><h3>${t.name}</h3><small>${dateText}</small></div>`;
    }).join("");
    html += `<div class="trip-card trip-add" onclick="goNewTrip()"><b>+</b><span>Start a new trip</span></div>`;
    tripsGrid.innerHTML = html;
  }
  async function loadTrips() {
    let localList = [];
    try {
      localList = scopedGetJson("tripboard_trips", []);
      const created = JSON.parse(sessionStorage.getItem("createdTrip") || "null");
      if (created && created.name) {
        const idx = localList.findIndex(t => (t.name === created.name && (t.departureDate || t.startDate) === (created.departureDate || created.startDate)));
        if (idx >= 0) {
          localList[idx] = { ...localList[idx], ...created };
          localList.unshift(localList.splice(idx, 1)[0]);
        } else {
          localList.unshift(created);
        }
        scopedSet("tripboard_trips", JSON.stringify(localList));
        sessionStorage.removeItem("createdTrip");
      }
    } catch (err) {}
    allTrips = localList.map((t, i) => normaliseTrip(t, i));
    renderTrips();
    if (!getToken()) return;
    try {
      const res = await fetch(API + "/trips", { headers: { Authorization: `Bearer ${getToken()}` } });
      const data = await res.json();
      const trips = data.data || [];
      if (trips.length > 0) {
        const localOnly = scopedGetJson("tripboard_trips", []).filter(l => !trips.some(a => String(a.id) === String(l.id) || a.name === l.name));
        allTrips = [...trips, ...localOnly].map((t, i) => normaliseTrip(t, i));
        renderTrips();
      }
    } catch (err) {}
  }
  document.querySelectorAll(".tabs button").forEach(btn => {
    btn.addEventListener("click", function () {
      document.querySelectorAll(".tabs button").forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      currentTab = btn.dataset.tab;
      renderTrips();
    });
  });
  if (searchInput) searchInput.addEventListener("input", renderTrips);
  loadTrips();
}
const tripForm = document.getElementById("tripForm");
if (tripForm) {
  const tripNameInput = document.getElementById("tripName");
  const destinationInput = document.getElementById("destination");
  const startDateInput = document.getElementById("startDate");
  const endDateInput = document.getElementById("endDate");
  const notesInput = document.getElementById("tripNotes");
  const coverInput = document.getElementById("coverPhoto");
  const coverPreview = document.getElementById("coverPreview");
  const coverPlaceholder = document.getElementById("coverPlaceholder");
  const coverUploadText = document.getElementById("coverUploadText");
  const previewName = document.getElementById("previewTripName");
  const previewDetails = document.getElementById("previewTripDetails");
  const submitTripBtn = tripForm.querySelector("button[type='submit']");
  const pageHead = document.querySelector(".new-trip-head h1");
  let editingTripId = null;
  function updatePreview() {
    const name = tripNameInput.value || "Cape Town Escape";
    const dest = destinationInput.value || "Cape Town, South Africa";
    if (previewName) previewName.textContent = name;
    if (previewDetails) {
      if (startDateInput.value && endDateInput.value) {
        const s = fmtShort(startDateInput.value);
        const e = fmtFull(endDateInput.value);
        if (s && e) {
          const sDay = s.split(" ")[0];
          const eDay = e.split(" ")[0];
          const eRest = e.split(" ").slice(1).join(" ");
          previewDetails.textContent = sDay + "-" + eDay + " " + eRest + " · " + dest;
        } else {
          previewDetails.textContent = dest;
        }
      } else {
        previewDetails.textContent = "12-17 Mar 2027 · " + dest;
      }
    }
  }
  function fillTripForm(t) {
    if (!t) return;
    editingTripId = t.id;
    if (tripNameInput) tripNameInput.value = t.name || t.tripName || "";
    if (destinationInput) destinationInput.value = t.destination || "";
    const startRaw = t.departureDate || t.startDate || t.start_date || "";
    const endRaw = t.returnDate || t.endDate || t.end_date || "";
    if (startDateInput) startDateInput.value = toDateInputValue(startRaw);
    if (endDateInput) endDateInput.value = toDateInputValue(endRaw);
    if (notesInput) notesInput.value = t.description || t.notes || "";
    if (pageHead) pageHead.textContent = "Edit trip";
    if (submitTripBtn) submitTripBtn.textContent = "Save changes";
    updatePreview();
  }
  async function loadExistingTrip() {
    const params = new URLSearchParams(window.location.search);
    const id = params.get("id");
    if (!id) {
      editingTripId = null;
      if (tripNameInput) tripNameInput.value = "";
      if (destinationInput) destinationInput.value = "";
      if (startDateInput) startDateInput.value = "";
      if (endDateInput) endDateInput.value = "";
      if (notesInput) notesInput.value = "";
      if (coverPreview) coverPreview.style.backgroundImage = "";
      if (coverPlaceholder) coverPlaceholder.style.display = "flex";
      if (coverUploadText) coverUploadText.textContent = "Upload cover photo";
      if (pageHead) pageHead.textContent = "Create a new trip";
      if (submitTripBtn) submitTripBtn.textContent = "Continue";
      updatePreview();
      return;
    }
    let found = null;
    try {
      const localList = scopedGetJson("tripboard_trips", []);
      found = localList.find(x => String(x.id) === String(id));
      if (!found) {
        const sess = JSON.parse(sessionStorage.getItem("tripDetails") || "null");
        if (sess && String(sess.id) === String(id)) found = sess;
      }
      if (!found) {
        const created = JSON.parse(sessionStorage.getItem("createdTrip") || "null");
        if (created && String(created.id) === String(id)) found = created;
      }
    } catch (err) {}
    if (found) {
      fillTripForm(found);
      return;
    }
    if (getToken()) {
      try {
        const res = await fetch(API + "/trips/" + encodeURIComponent(id), { headers: { Authorization: `Bearer ${getToken()}` } });
        const data = await res.json();
        const t = data.data || data;
        if (t && (t.name || t.tripName)) fillTripForm(t);
      } catch (err) {}
    }
  }
  if (tripNameInput) tripNameInput.addEventListener("input", updatePreview);
  if (destinationInput) destinationInput.addEventListener("input", updatePreview);
  if (startDateInput) startDateInput.addEventListener("input", updatePreview);
  if (endDateInput) endDateInput.addEventListener("input", updatePreview);
  if (startDateInput && endDateInput) {
    startDateInput.addEventListener("change", function () {
      endDateInput.removeAttribute("min");
      const errEl = document.getElementById("tripFormError");
      if (errEl) errEl.style.display = "none";
      if (endDateInput.value && startDateInput.value && endDateInput.value < startDateInput.value) {
        endDateInput.value = "";
      }
      updatePreview();
    });
    endDateInput.addEventListener("change", function () {
      const errEl = document.getElementById("tripFormError");
      if (errEl) errEl.style.display = "none";
      updatePreview();
    });
  }
  if (coverInput && coverPreview) {
    coverInput.addEventListener("change", function () {
      const file = coverInput.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = function () {
        coverPreview.style.backgroundImage = `url('${reader.result}')`;
        if (coverPlaceholder) coverPlaceholder.style.display = "none";
        if (coverUploadText) coverUploadText.textContent = file.name;
        sessionStorage.setItem("tripCoverPhoto", reader.result);
      };
      reader.readAsDataURL(file);
    });
  }
  tripForm.addEventListener("submit", async function (e) {
    e.preventDefault();
    if (!tripForm.checkValidity()) {
      tripForm.reportValidity();
      return;
    }
    const start = parseDateSafe(startDateInput.value);
    const end = parseDateSafe(endDateInput.value);
    if (!start || !end) {
      const errEl = document.getElementById("tripFormError");
      if (errEl) {
        errEl.textContent = "Please pick a valid start and end date.";
        errEl.style.display = "block";
      }
      return;
    }
    if (end < start) {
      const errEl = document.getElementById("tripFormError");
      if (errEl) {
        errEl.textContent = "End date can't be before start date.";
        errEl.style.display = "block";
      }
      return;
    }
    const tripData = {
      name: tripNameInput.value,
      destination: destinationInput.value,
      departureDate: toDateInputValue(startDateInput.value),
      returnDate: toDateInputValue(endDateInput.value),
      description: notesInput ? notesInput.value : "",
      status: "Planning",
      ownerEmail: getCurrentUserEmail(),
      ownerName: getCurrentUserName()
    };
    sessionStorage.setItem("tripDetails", JSON.stringify({
      tripName: tripData.name,
      destination: tripData.destination,
      startDate: tripData.departureDate,
      endDate: tripData.returnDate,
      notes: tripData.description,
      ownerEmail: tripData.ownerEmail,
      ownerName: tripData.ownerName
    }));
    sessionStorage.setItem("createdTrip", JSON.stringify(tripData));
    if (editingTripId) {
      const oldTrips = scopedGetJson("tripboard_trips", []);
      const idx = oldTrips.findIndex(t => String(t.id) === String(editingTripId));
      const updated = { ...(oldTrips[idx] || {}), ...tripData, id: editingTripId };
      if (idx >= 0) oldTrips[idx] = updated;
      else oldTrips.unshift(updated);
      scopedSet("tripboard_trips", JSON.stringify(oldTrips));
      sessionStorage.setItem("createdTrip", JSON.stringify(updated));
      localStorage.setItem("currentTripId", editingTripId);
      if (getToken()) {
        try {
          await apiFetch("/trips/" + encodeURIComponent(editingTripId), {
            method: "PUT",
            body: JSON.stringify({
              name: tripData.name,
              destination: tripData.destination,
              departureDate: tripData.departureDate,
              returnDate: tripData.returnDate,
              description: tripData.description
            })
          });
        } catch (err) {}
      }
      window.location.href = "dashboard.html";
      return;
    }
    if (!getToken()) {
      window.location.href = "invitelink.html";
      return;
    }
    try {
      const res = await fetch(API + "/trips", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${getToken()}` },
        body: JSON.stringify({
          name: tripData.name,
          destination: tripData.destination,
          departureDate: tripData.departureDate,
          returnDate: tripData.returnDate,
          description: tripData.description
        })
      });
      const data = await res.json();
      if (data.data && data.data.id) {
        localStorage.setItem("currentTripId", data.data.id);
        sessionStorage.setItem("tripboard_invite_trip_id", data.data.id);
      }
    } catch (err) {}
    window.location.href = "invitelink.html";
  });
  const backBtnCreate = document.getElementById("backBtn");
  if (backBtnCreate) {
    backBtnCreate.addEventListener("click", function () {
      window.location.href = "dashboard.html";
    });
  }
  loadExistingTrip();
  updatePreview();
}
const inviteLinkEl = document.getElementById("inviteLink");
if (inviteLinkEl) {
  const savedTrip = JSON.parse(sessionStorage.getItem("tripDetails") || "null");
  const savedCover = sessionStorage.getItem("tripCoverPhoto");
  const copyBtn = document.getElementById("copyLinkBtn");
  const whatsappBtn = document.getElementById("whatsappBtn");
  const approveBox = document.getElementById("approveMembers");
  const membersBox = document.getElementById("membersCanInvite");
  const membersText = document.getElementById("membersInviteText");
  const approvalText = document.getElementById("approvalText");
  if (savedTrip) {
    const nameEl = document.getElementById("invitePreviewName");
    const detEl = document.getElementById("invitePreviewDetails");
    if (nameEl) nameEl.textContent = savedTrip.tripName || "Your trip name";
    if (detEl && savedTrip.startDate && savedTrip.endDate) {
      const s = fmtShort(savedTrip.startDate);
      const e = fmtFull(savedTrip.endDate);
      if (s && e) detEl.textContent = s.split(" ")[0] + "-" + e.split(" ")[0] + " " + e.split(" ").slice(1).join(" ") + " · " + savedTrip.destination;
    }
    if (savedTrip.tripName) {
      const tripId = localStorage.getItem("currentTripId") || sessionStorage.getItem("tripboard_invite_trip_id") || "";
      const slug = savedTrip.tripName.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
      const code = slug + "-7Kx2";
      const inviteUrl = window.location.origin + "/join.html?trip=" + code + (tripId ? "&id=" + encodeURIComponent(tripId) : "");
      inviteLinkEl.textContent = inviteUrl;
      const inviteData = { ...savedTrip, ownerEmail: savedTrip.ownerEmail || getCurrentUserEmail(), ownerName: savedTrip.ownerName || getCurrentUserName(), tripId: tripId };
      localStorage.setItem("tripboard_invite_" + code, JSON.stringify(inviteData));
      sessionStorage.setItem("tripboard_invite_code", code);
      if (tripId) sessionStorage.setItem("tripboard_invite_trip_id", tripId);
    }
  }
  if (savedCover) {
    const cover = document.getElementById("inviteCoverPreview");
    const ph = document.getElementById("coverPlaceholder");
    if (cover) {
      cover.style.backgroundImage = `url('${savedCover}')`;
      if (ph) ph.style.display = "none";
    }
  }
  if (copyBtn) {
    copyBtn.addEventListener("click", async function () {
      try {
        await navigator.clipboard.writeText(inviteLinkEl.textContent.trim());
        copyBtn.textContent = "Copied!";
        setTimeout(() => copyBtn.textContent = "Copy", 2000);
      } catch (err) {
        copyBtn.textContent = "Long-press to copy";
      }
    });
  }
  if (whatsappBtn) {
    whatsappBtn.addEventListener("click", function () {
      const link = inviteLinkEl.textContent.trim();
      window.open(`https://wa.me/?text=${encodeURIComponent("Join my trip on TripBoard! " + link)}`, "_blank");
    });
  }
  function updateApproval() {
    if (approvalText) approvalText.textContent = approveBox.checked ? "Organizer approves" : "Anyone can join";
    sessionStorage.setItem("approveMembers", approveBox.checked);
  }
  function updateMembers() {
    if (membersText) membersText.textContent = membersBox.checked ? "On: members can share the link" : "Off: only organizers can share the link";
    sessionStorage.setItem("membersCanInvite", membersBox.checked);
  }
  if (approveBox) {
    approveBox.addEventListener("change", updateApproval);
    updateApproval();
  }
  if (membersBox) {
    membersBox.addEventListener("change", updateMembers);
    updateMembers();
  }
  const backBtnInvite = document.getElementById("backBtn");
  if (backBtnInvite) {
    backBtnInvite.addEventListener("click", function () {
      window.location.href = "Create-trips.html";
    });
  }
  const nextBudgetBtn = document.getElementById("nextBudgetBtn");
  if (nextBudgetBtn) {
    nextBudgetBtn.addEventListener("click", function () {
      window.location.href = "budgetsplit.html";
    });
  }
}
const budgetForm = document.getElementById("budgetForm");
if (budgetForm) {
  const tripBudgetInput = document.getElementById("tripBudget");
  const travellersInput = document.getElementById("travellers");
  const previewTotal = document.getElementById("previewTotalBudget");
  const previewPerPerson = document.getElementById("previewPerPerson");
  const splitLabel = document.getElementById("splitPreviewLabel");
  const previewName = document.getElementById("budgetPreviewName");
  const previewDetails = document.getElementById("budgetPreviewDetails");
  const coverPreview = document.getElementById("budgetCoverPreview");
  const savedTrip = JSON.parse(sessionStorage.getItem("tripDetails") || "null");
  const savedCover = sessionStorage.getItem("tripCoverPhoto");
  const savedBudget = JSON.parse(sessionStorage.getItem("budgetDetails") || "null");
  if (savedTrip) {
    if (previewName) previewName.textContent = savedTrip.tripName || "Your trip name";
    if (previewDetails && savedTrip.startDate && savedTrip.endDate) {
      const s = fmtShort(savedTrip.startDate);
      const e = fmtFull(savedTrip.endDate);
      if (s && e) previewDetails.textContent = s.split(" ")[0] + "-" + e.split(" ")[0] + " " + e.split(" ").slice(1).join(" ") + " · " + savedTrip.destination;
    }
  }
  if (savedCover && coverPreview) {
    coverPreview.style.backgroundImage = `url('${savedCover}')`;
    const sp = coverPreview.querySelector("span");
    if (sp) sp.style.display = "none";
  }
  if (savedBudget) {
    if (tripBudgetInput) tripBudgetInput.value = savedBudget.targetBudget || "";
    if (travellersInput) travellersInput.value = savedBudget.travellers || 5;
  }
  function updateBudget() {
    const budget = Number(tripBudgetInput?.value) || 0;
    const travellers = Number(travellersInput?.value) || 1;
    const selected = document.querySelector('input[name="splitType"]:checked')?.value || "equal";
    if (previewTotal) previewTotal.textContent = "₦" + budget.toLocaleString("en-NG");
    if (previewPerPerson) {
      previewPerPerson.textContent = selected === "equal" ? "₦" + Math.round(budget / travellers).toLocaleString("en-NG") : "—";
    }
  }
  document.querySelectorAll('input[name="splitType"]').forEach(r => {
    r.addEventListener("change", function () {
      document.querySelectorAll(".split-option").forEach(o => o.classList.remove("active"));
      this.closest(".split-option")?.classList.add("active");
      if (splitLabel) splitLabel.textContent = this.value === "equal" ? "Per person (equal)" : this.value === "custom" ? "Per person (custom)" : "Per person (percent)";
      updateBudget();
    });
  });
  if (tripBudgetInput) tripBudgetInput.addEventListener("input", updateBudget);
  if (travellersInput) travellersInput.addEventListener("input", updateBudget);
  updateBudget();
  budgetForm.addEventListener("submit", async function (e) {
    e.preventDefault();
    if (!budgetForm.checkValidity()) {
      budgetForm.reportValidity();
      return;
    }
    const tripId = localStorage.getItem("currentTripId");
    const selected = document.querySelector('input[name="splitType"]:checked')?.value || "equal";
    const budgetData = {
      targetBudget: Number(tripBudgetInput.value),
      travellers: Number(travellersInput.value),
      splitType: selected
    };
    const existing = scopedGetJson("tripboard_trips", []).find(t => String(t.id) === String(tripId));
    const finalTrip = {
      ...(existing || {}),
      id: tripId || Date.now(),
      name: savedTrip?.tripName || existing?.name || "New trip",
      destination: savedTrip?.destination || existing?.destination || "",
      departureDate: toDateInputValue(savedTrip?.startDate || existing?.departureDate || ""),
      returnDate: toDateInputValue(savedTrip?.endDate || existing?.returnDate || ""),
      description: savedTrip?.notes || existing?.description || "",
      status: "Planning",
      budget: budgetData.targetBudget,
      travellers: budgetData.travellers,
      splitType: budgetData.splitType,
      ownerEmail: savedTrip?.ownerEmail || existing?.ownerEmail || getCurrentUserEmail(),
      ownerName: savedTrip?.ownerName || existing?.ownerName || getCurrentUserName()
    };
    sessionStorage.setItem("budgetDetails", JSON.stringify(budgetData));
    sessionStorage.setItem("createdTrip", JSON.stringify(finalTrip));
    const oldTrips = scopedGetJson("tripboard_trips", []);
    const idx = oldTrips.findIndex(t => t.name === finalTrip.name && (t.departureDate || t.startDate) === finalTrip.departureDate);
    if (idx >= 0) oldTrips[idx] = finalTrip;
    else oldTrips.unshift(finalTrip);
    scopedSet("tripboard_trips", JSON.stringify(oldTrips));
    if (!tripId || !getToken()) {
      window.location.href = "dashboard.html";
      return;
    }
    try {
      await apiFetch("/trips/" + tripId + "/budget", {
        method: "POST",
        body: JSON.stringify({ currency: "NGN", estimatedBudget: budgetData.targetBudget, notes: `Travellers: ${budgetData.travellers}, Split: ${selected}` })
      });
    } catch (err) {}
    window.location.href = "dashboard.html";
  });
  const budgetBack = document.getElementById("budgetBackBtn");
  if (budgetBack) {
    budgetBack.addEventListener("click", function () {
      window.location.href = "invitelink.html";
    });
  }
}
function getAlertInitials(name) {
  const p = name.trim().split(" ").filter(Boolean);
  if (p.length === 1) return p[0].substring(0, 2).toUpperCase();
  return (p[0][0] + p[p.length - 1][0]).toUpperCase();
}
function randomAlertColor() {
  const colors = ["#0f5b5b", "#c2410c", "#5b4b8a", "#7a8a2a", "#b45309", "#be185d", "#2a4b8a"];
  return colors[Math.floor(Math.random() * colors.length)];
}
const JOIN_PREVIEW_KEY = "tripboard_join_preview";
function addJoinRequest(name, email) {
  const tripDetails = JSON.parse(sessionStorage.getItem(JOIN_PREVIEW_KEY) || "null");
  const tripName = tripDetails?.tripName || tripDetails?.name || "Cape Town Escape";
  const ownerEmail = tripDetails?.ownerEmail || "";
  const ownerName = tripDetails?.ownerName || "";
  const requesterEmail = email || getCurrentUserEmail();
  if (ownerEmail && requesterEmail && ownerEmail.toLowerCase() === requesterEmail.toLowerCase()) return false;
  let alerts = [];
  try { alerts = JSON.parse(localStorage.getItem("tripboard_alerts") || "[]"); } catch (err) { alerts = []; }
  const already = alerts.some(a => a.type === "request" && a.name === name && a.requesterEmail === requesterEmail && !a.decided);
  if (already) return false;
  alerts.unshift({
    id: "join-" + Date.now(),
    type: "request",
    name: name,
    initials: getAlertInitials(name),
    color: randomAlertColor(),
    title: name + " asked to join " + tripName,
    sub: "Via your trip link",
    time: "Just now",
    unread: true,
    email: email || "",
    requesterEmail: requesterEmail,
    ownerEmail: ownerEmail,
    ownerName: ownerName,
    detailTitle: name + " wants to join",
    detailSub: "Via invite link, just now"
  });
  localStorage.setItem("tripboard_alerts", JSON.stringify(alerts));
  return true;
}
function isCurrentUserOwnerOfAlert(alert) {
  if (!alert || !alert.ownerEmail) return false;
  const me = getCurrentUserEmail().toLowerCase();
  return !!me && alert.ownerEmail.toLowerCase() === me;
}
const joinForm = document.getElementById("joinTripForm");
if (joinForm) {
  const joinNote = document.getElementById("joinLoginNote");
  if (!getToken()) {
    const code = new URLSearchParams(window.location.search).get("trip") || "";
    localStorage.setItem("tripboard_redirect_after_login", "join.html?trip=" + code);
    window.location.href = "signup.html";
  }
  joinForm.addEventListener("submit", function (e) {
    e.preventDefault();
    if (!getToken()) {
      const code = new URLSearchParams(window.location.search).get("trip") || "";
      localStorage.setItem("tripboard_redirect_after_login", "join.html?trip=" + code);
      window.location.href = "signup.html";
      return;
    }
    const nameInput = document.getElementById("memberName");
    const emailInput = document.getElementById("memberEmail");
    const name = nameInput ? nameInput.value.trim() : getCurrentUserName();
    const email = emailInput ? emailInput.value.trim() : getCurrentUserEmail();
    if (!name) {
      if (nameInput) nameInput.style.borderColor = "#C2410C";
      return;
    }
    const tripDetails = JSON.parse(sessionStorage.getItem(JOIN_PREVIEW_KEY) || "null");
    if (tripDetails && tripDetails.ownerEmail && email && tripDetails.ownerEmail.toLowerCase() === email.toLowerCase()) {
      if (joinNote) {
        joinNote.textContent = "You are the creator of this trip.";
        joinNote.style.display = "block";
      }
      sessionStorage.removeItem(JOIN_PREVIEW_KEY);
      window.location.replace("dashboard.html");
      return;
    }
    const created = addJoinRequest(name, email);
    if (!created) {
      if (joinNote) {
        joinNote.textContent = "You already sent a request for this trip. Waiting for the creator to approve.";
        joinNote.style.display = "block";
      }
      return;
    }
    sessionStorage.setItem("tripboard_just_requested", name);
    localStorage.setItem("tripboard_pending_join", "1");
    sessionStorage.removeItem(JOIN_PREVIEW_KEY);
    sessionStorage.removeItem("tripDetails");
    sessionStorage.removeItem("createdTrip");
    localStorage.removeItem("tripboard_redirect_after_login");
    const waitingEl = document.getElementById("joinWaiting");
    if (waitingEl) {
      waitingEl.textContent = "Request sent. Waiting for the creator to approve.";
      waitingEl.style.display = "block";
    }
    const submitBtnJoin2 = joinForm.querySelector("button[type='submit']");
    if (submitBtnJoin2) {
      submitBtnJoin2.disabled = true;
      submitBtnJoin2.textContent = "Request Sent - Waiting for Approval";
    }
    setTimeout(() => { window.location.replace("dashboard.html"); }, 800);
  });
  const notNow = document.getElementById("notNowBtn");
  if (notNow) notNow.addEventListener("click", () => {
    sessionStorage.removeItem(JOIN_PREVIEW_KEY);
    window.location.replace("dashboard.html");
  });
}
const joinTripNameEl = document.getElementById("joinTripName");
if (joinTripNameEl) {
  (async function loadJoinTrip() {
    const params = new URLSearchParams(window.location.search);
    const code = params.get("trip");
    const tripId = params.get("id");
    let trip = null;
    if (code) {
      try { trip = JSON.parse(localStorage.getItem("tripboard_invite_" + code) || "null"); } catch (e) {}
    }
    if (!trip) {
      try { trip = JSON.parse(sessionStorage.getItem("tripDetails") || "null"); } catch (e) {}
    }
    if (!trip && tripId && getToken()) {
      try {
        const data = await apiFetch("/trips/" + encodeURIComponent(tripId));
        const t = data.data || data;
        if (t && (t.name || t.tripName)) {
          trip = {
            tripName: t.name || t.tripName,
            destination: t.destination || "",
            startDate: toDateInputValue(t.departureDate || t.startDate || ""),
            endDate: toDateInputValue(t.returnDate || t.endDate || ""),
            ownerEmail: t.ownerEmail || t.owner?.email || t.createdBy?.email || "",
            ownerName: t.ownerName || t.owner?.name || t.createdBy?.name || "",
            tripId: t.id || tripId
          };
        }
      } catch (e) {}
    }
    if (!trip && code) {
      joinTripNameEl.textContent = code.replace(/-/g, " ").replace("7Kx2", "").trim() || "Trip";
      return;
    }
    if (!trip) return;
    joinTripNameEl.textContent = trip.tripName || trip.name || "Trip";
    const d = document.getElementById("joinTripDetails");
    if (d && (trip.startDate || trip.departureDate) && (trip.endDate || trip.returnDate)) {
      const s = fmtShort(trip.startDate || trip.departureDate);
      const e = fmtFull(trip.endDate || trip.returnDate);
      if (s && e) d.textContent = s.split(" ")[0] + "-" + e.split(" ")[0] + " " + e.split(" ").slice(1).join(" ") + " · " + (trip.destination || "");
    }
    const desc = document.getElementById("joinTripDescription");
    if (desc) desc.textContent = "Ask to join " + (trip.tripName || trip.name || "this trip") + ". The organiser reviews every request.";
    const orgName = trip.ownerName || trip.organiserName || "Trip organiser";
    const orgEl = document.getElementById("organiserName");
    if (orgEl) orgEl.textContent = orgName;
    const orgAv = document.getElementById("organiserAvatar");
    if (orgAv) orgAv.textContent = getInitials(orgName);
    const countEl = document.getElementById("memberCount");
    if (countEl) countEl.textContent = "1 member so far";
    const avBox = document.getElementById("memberAvatars");
    if (avBox) avBox.innerHTML = `<span style="background:#0F5257">${getInitials(orgName)}</span>`;
    sessionStorage.setItem(JOIN_PREVIEW_KEY, JSON.stringify(trip));
    const myEmail = getCurrentUserEmail();
    if (trip.ownerEmail && myEmail && trip.ownerEmail.toLowerCase() === myEmail.toLowerCase()) {
      const note = document.getElementById("joinLoginNote");
      if (note) {
        note.textContent = "You are the creator of this trip. Requests from others will appear in your Alerts.";
        note.style.display = "block";
      }
    }
  })();
}
const notifList = document.getElementById("notifList");
if (notifList) {
  const unreadEl = document.getElementById("unreadCount");
  const detailEl = document.getElementById("alertDetail");
  let currentFilter = "all";
  let selectedId = null;
  let alerts = [];
  function seedAlerts() {
    try { return JSON.parse(localStorage.getItem("tripboard_alerts") || "[]"); } catch (e) { return []; }
  }
  function saveAlerts() {
    localStorage.setItem("tripboard_alerts", JSON.stringify(alerts));
  }
  function renderAlerts() {
    const justRequested = sessionStorage.getItem("tripboard_just_requested");
    if (justRequested) {
      const banner = document.getElementById("joinSuccessBanner");
      if (banner) {
        banner.textContent = "Request sent! " + justRequested + " is waiting for approval.";
        banner.style.display = "block";
      }
      sessionStorage.removeItem("tripboard_just_requested");
    }
    const visibleAlerts = alerts.filter(a => {
      if (a.type !== "request") return true;
      return isCurrentUserOwnerOfAlert(a);
    });
    const filtered = visibleAlerts.filter(a => currentFilter === "all" || a.type === currentFilter);
    const unread = visibleAlerts.filter(a => a.unread).length;
    if (unreadEl) unreadEl.textContent = unread + " unread";
    if (filtered.length === 0) {
      notifList.innerHTML = "<div style='background:#fff;border:1px solid #eee;border-radius:18px;padding:28px;text-align:center;color:#6b7280'><h3 style='color:#14282B;margin:0 0 6px'>No alerts yet</h3><p style='margin:0'>When someone asks to join your trip, they will show up here.</p></div>";
      if (detailEl) detailEl.innerHTML = "<p class='detail-empty'>Select an alert to see details</p>";
      return;
    }
    notifList.innerHTML = filtered.map(a => {
      const canDecide = a.type === "request" ? isCurrentUserOwnerOfAlert(a) : false;
      return `
      <div class="alert-card ${a.id === selectedId ? "selected" : ""}" data-id="${a.id}">
        <div class="alert-top">
          <div class="alert-avatar" style="background:${a.color}">${a.initials}</div>
          <div class="alert-text"><h3>${a.title}</h3><p>${a.sub}</p></div>
          <div class="alert-meta"><span>${a.time}</span>${a.unread ? `<span class="dot"></span>` : ""}</div>
        </div>
        ${a.type === "request" && !a.decided && canDecide ? `<div class="alert-actions"><button class="btn-approve" data-approve="${a.id}">Approve</button><button class="btn-decline" data-decline="${a.id}">Decline</button></div>` : ""}
        ${a.type === "request" && !a.decided && !canDecide ? `<p style="margin-top:12px;color:#6b7280">Waiting for creator to approve</p>` : ""}
        ${a.decided ? `<p style="margin-top:12px;font-weight:700;color:#0F5257">You ${a.decided} this request</p>` : ""}
      </div>
    `;
    }).join("");
    notifList.querySelectorAll(".alert-card").forEach(card => {
      card.addEventListener("click", function (e) {
        if (e.target.closest("button")) return;
        selectedId = card.dataset.id;
        const item = alerts.find(x => x.id === selectedId);
        if (item) item.unread = false;
        saveAlerts();
        renderAlerts();
        renderDetail();
      });
    });
    notifList.querySelectorAll("[data-approve]").forEach(btn => btn.addEventListener("click", function (e) { e.stopPropagation(); decide(btn.dataset.approve, "approved"); }));
    notifList.querySelectorAll("[data-decline]").forEach(btn => btn.addEventListener("click", function (e) { e.stopPropagation(); decide(btn.dataset.decline, "declined"); }));
  }
  function renderDetail() {
    if (!detailEl) return;
    const item = alerts.find(x => x.id === selectedId);
    if (!item || (item.type === "request" && !isCurrentUserOwnerOfAlert(item))) {
      detailEl.innerHTML = `<p class="detail-empty">Select an alert to see details</p>`;
      return;
    }
    if (item.type === "request") {
      const canDecide = isCurrentUserOwnerOfAlert(item);
      detailEl.innerHTML = `
        <h2 class="detail-title">${item.detailTitle}</h2>
        <p class="detail-sub">${item.detailSub}</p>
        <div class="detail-person">
          <div class="alert-avatar" style="background:${item.color}">${item.initials}</div>
          <div><h3>${item.name}</h3><p>${item.email || "Via invite link"}</p></div>
        </div>
        ${!item.decided && canDecide ? `<div class="alert-actions"><button class="btn-approve" data-approve="${item.id}">Approve</button><button class="btn-decline" data-decline="${item.id}">Decline</button></div>` : ""}
        ${!item.decided && !canDecide ? `<p style="margin-top:12px;color:#6b7280">Only the creator can approve this.</p>` : ""}
        ${item.decided ? `<div class="detail-status">You ${item.decided} ${item.name}</div>` : ""}
      `;
      detailEl.querySelectorAll("[data-approve]").forEach(b => b.addEventListener("click", () => decide(b.dataset.approve, "approved")));
      detailEl.querySelectorAll("[data-decline]").forEach(b => b.addEventListener("click", () => decide(b.dataset.decline, "declined")));
    } else {
      detailEl.innerHTML = `
        <h2 class="detail-title">${item.detailTitle}</h2>
        <p class="detail-sub">${item.detailSub}</p>
        <div class="detail-person">
          <div class="alert-avatar" style="background:${item.color}">${item.initials}</div>
          <div><h3>${item.name}</h3><p>${item.sub}</p></div>
        </div>
      `;
    }
  }
  function decide(id, action) {
    const item = alerts.find(x => x.id === id);
    if (!item) return;
    if (item.type === "request" && !isCurrentUserOwnerOfAlert(item)) return;
    item.decided = action;
    item.unread = false;
    saveAlerts();
    renderAlerts();
    renderDetail();
  }
  document.querySelectorAll("#alertTabs button").forEach(btn => {
    btn.addEventListener("click", function () {
      document.querySelectorAll("#alertTabs button").forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      currentFilter = btn.dataset.filter;
      renderAlerts();
    });
  });
  alerts = seedAlerts();
  const firstVisible = alerts.find(a => a.type !== "request" || isCurrentUserOwnerOfAlert(a));
  if (firstVisible && !selectedId) selectedId = firstVisible.id;
  renderAlerts();
  renderDetail();
}
const profileNameEl = document.getElementById("profileName");
if (profileNameEl) {
  const savedName = localStorage.getItem("tripboard_name") || "Your name";
  const savedUser = JSON.parse(localStorage.getItem("tripboard_user") || "{}");
  const savedEmail = savedUser.email || "your@email.com";
  const initials = localStorage.getItem("tripboard_initials") || getInitials(savedName);
  profileNameEl.textContent = savedName;
  const emailEl = document.getElementById("profileEmail");
  if (emailEl) emailEl.textContent = savedEmail;
  const avatarEl = document.getElementById("profileAvatar");
  if (avatarEl) avatarEl.textContent = initials;
  const accName = document.getElementById("accountName");
  if (accName) accName.textContent = savedName;
  const accEmail = document.getElementById("accountEmail");
  if (accEmail) accEmail.textContent = savedEmail;
  const trips = scopedGetJson("tripboard_trips", []);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const organising = trips.filter(t => {
    const ret = parseDateSafe(t.returnDate || t.endDate) || today;
    return ret >= today;
  }).length;
  const tripsEl = document.getElementById("tripsCount");
  if (tripsEl) tripsEl.textContent = trips.length;
  const orgEl = document.getElementById("organisingCount");
  if (orgEl) orgEl.textContent = organising;
  const votes = Number(localStorage.getItem("tripboard_votes") || 0);
  const votesEl = document.getElementById("votesCount");
  if (votesEl) votesEl.textContent = votes;
  if (getToken()) {
    fetch(API + "/users/me", { headers: { Authorization: `Bearer ${getToken()}` } })
      .then(r => r.json())
      .then(d => {
        const u = d.data || d;
        if (u.name) {
          profileNameEl.textContent = u.name;
          if (accName) accName.textContent = u.name;
          localStorage.setItem("tripboard_name", u.name);
          localStorage.setItem("tripboard_initials", getInitials(u.name));
          setAvatar();
          if (avatarEl) avatarEl.textContent = getInitials(u.name);
        }
        if (u.email) {
          if (emailEl) emailEl.textContent = u.email;
          if (accEmail) accEmail.textContent = u.email;
        }
      })
      .catch(() => {});
  }
  const editBtn = document.getElementById("editProfileBtn");
  if (editBtn) {
    editBtn.addEventListener("click", function () {
      const nameInput = document.getElementById("editNameInput");
      if (nameInput) {
        nameInput.style.display = "block";
        nameInput.focus();
        nameInput.addEventListener("change", function () {
          const clean = nameInput.value.trim();
          if (!clean) return;
          localStorage.setItem("tripboard_name", clean);
          localStorage.setItem("tripboard_initials", getInitials(clean));
          profileNameEl.textContent = clean;
          if (accName) accName.textContent = clean;
          if (avatarEl) avatarEl.textContent = getInitials(clean);
          setAvatar();
        }, { once: true });
      }
    });
  }
  ["notifJoin", "notifVotes", "notifCosts", "notifDigest"].forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;
    const saved = localStorage.getItem("tripboard_" + id);
    if (saved !== null) el.checked = saved === "true";
    el.addEventListener("change", function () {
      localStorage.setItem("tripboard_" + id, el.checked);
    });
  });
  const logoutBtn = document.getElementById("logoutBtn");
  if (logoutBtn) {
    logoutBtn.addEventListener("click", function () {
      localStorage.removeItem("tripboard_token");
      localStorage.removeItem("tripboard_user");
      localStorage.removeItem("tripboard_name");
      localStorage.removeItem("tripboard_initials");
      sessionStorage.clear();
      window.location.href = "signup.html";
    });
  }
}
const dashNameEl = document.getElementById("dashName");
if (dashNameEl) {
  const fullName = localStorage.getItem("tripboard_name") || "";
  dashNameEl.textContent = fullName ? fullName.split(" ")[0] : "";
  const subEl = document.getElementById("dashSub");
  if (subEl) {
    const hour = new Date().getHours();
    const part = hour < 12 ? "morning" : hour < 17 ? "afternoon" : "evening";
    const day = new Date().toLocaleDateString("en-GB", { weekday: "long" });
    subEl.textContent = day + " " + part;
  }
  const pendingJoin = localStorage.getItem("tripboard_pending_join");
  if (pendingJoin) {
    const greet = document.querySelector(".dash-greet");
    if (greet) {
      const p = document.createElement("p");
      p.textContent = "Request sent. Waiting for the trip creator to approve you.";
      p.style.cssText = "background:#FFF7ED;border:1px solid #FDBA74;padding:12px 16px;border-radius:12px;font-weight:700;color:#9A3412;margin-top:12px";
      greet.appendChild(p);
    }
    localStorage.removeItem("tripboard_pending_join");
  }
  const trips = scopedGetJson("tripboard_trips", []);
  const savedTrip = JSON.parse(sessionStorage.getItem("tripDetails") || "null");
  const createdTripRaw = JSON.parse(sessionStorage.getItem("createdTrip") || "null");
  const todayOnly = new Date();
  todayOnly.setHours(0, 0, 0, 0);
  const myEmailLower = getCurrentUserEmail().toLowerCase();
  function isOwnTrip(t) {
    if (!t) return false;
    const owner = (t.ownerEmail || "").toLowerCase();
    if (!owner) return true;
    return !!myEmailLower && owner === myEmailLower;
  }
  const savedTripOwn = savedTrip && savedTrip.tripName && isOwnTrip({ ownerEmail: savedTrip.ownerEmail }) ? savedTrip : null;
  const createdTripOwn = createdTripRaw && (createdTripRaw.name || createdTripRaw.tripName) && isOwnTrip(createdTripRaw) ? createdTripRaw : null;
  const sortedTrips = [...trips].sort((a, b) => {
    const da = parseDateSafe(a.departureDate || a.startDate);
    const db = parseDateSafe(b.departureDate || b.startDate);
    if (!da) return 1;
    if (!db) return -1;
    return da - db;
  });
  const upcoming = sortedTrips.find(t => {
    const d = parseDateSafe(t.departureDate || t.startDate);
    return d && d >= todayOnly;
  });
  let first = null;
  if (createdTripOwn) {
    first = {
      name: createdTripOwn.name || createdTripOwn.tripName,
      destination: createdTripOwn.destination || "",
      departureDate: toDateInputValue(createdTripOwn.departureDate || createdTripOwn.startDate || ""),
      returnDate: toDateInputValue(createdTripOwn.returnDate || createdTripOwn.endDate || ""),
      status: createdTripOwn.status || "Planning",
      ownerEmail: createdTripOwn.ownerEmail || "",
      ownerName: createdTripOwn.ownerName || ""
    };
  } else if (savedTripOwn) {
    first = {
      name: savedTripOwn.tripName,
      destination: savedTripOwn.destination || "",
      departureDate: toDateInputValue(savedTripOwn.startDate || ""),
      returnDate: toDateInputValue(savedTripOwn.endDate || ""),
      status: "Planning",
      ownerEmail: savedTripOwn.ownerEmail || "",
      ownerName: savedTripOwn.ownerName || ""
    };
  } else if (trips.length > 0) {
    const newest = trips[0];
    first = {
      name: newest.name || newest.tripName || "",
      destination: newest.destination || "",
      departureDate: toDateInputValue(newest.departureDate || newest.startDate || ""),
      returnDate: toDateInputValue(newest.returnDate || newest.endDate || ""),
      status: newest.status || "Planning",
      ownerEmail: newest.ownerEmail || "",
      ownerName: newest.ownerName || ""
    };
  } else {
    first = upcoming || sortedTrips[0] || null;
  }
  const featured = document.getElementById("featuredTrip");
  if (!first) {
    if (featured) {
      featured.style.background = "#fff";
      featured.style.color = "#14282B";
      featured.style.border = "1px dashed #e8c9b8";
      featured.innerHTML = '<h2 style="margin:0 0 8px">No trips yet</h2><p class="featured-meta" style="color:#6b7280">Create your first trip to see it here.</p><a href="Create-trips.html" style="display:inline-block;margin-top:18px;background:#C2410C;color:#fff;padding:12px 20px;border-radius:14px;font-weight:700;text-decoration:none">+ Create a trip</a>';
    }
  } else {
    const nameEl = document.getElementById("featuredName");
    if (nameEl) nameEl.textContent = first.name || first.tripName || "";
    const statusEl = document.getElementById("featuredStatus");
    if (statusEl) statusEl.textContent = first.status || "Planning";
    const metaEl = document.getElementById("featuredMeta");
    if (metaEl) {
      const dText = (first.departureDate && first.returnDate) ? fmtShort(first.departureDate) + " - " + fmtFull(first.returnDate) : "";
      if (dText) metaEl.textContent = dText + (first.destination ? " · " + first.destination : "");
      else if (first.destination) metaEl.textContent = first.destination;
      else metaEl.textContent = "";
    }
    const membersEl = document.getElementById("featuredMembers");
    if (membersEl) membersEl.innerHTML = '<span style="background:#0F5257">' + (localStorage.getItem("tripboard_initials") || "AM") + '</span>';
    const daysEl = document.getElementById("daysToGo");
    const daysLabel = document.getElementById("daysLabel");
    if (daysEl) {
      const startVal = first.departureDate || first.startDate || "";
      const endVal = first.returnDate || first.endDate || "";
      const untilStart = getDaysUntil(startVal);
      const untilEnd = getDaysUntil(endVal);
      let value = "–";
      let label = "dates not set";
      if (untilStart !== null && untilEnd !== null) {
        if (untilStart > 0) {
          value = untilStart;
          label = untilStart === 1 ? "day to go" : "days to go";
        } else if (untilStart === 0) {
          value = untilEnd;
          label = untilEnd === 1 ? "day left" : "days left";
        } else if (untilEnd >= 0) {
          value = untilEnd;
          label = "days left on trip";
        } else {
          value = "–";
          label = "trip completed";
        }
      } else if (untilEnd !== null) {
        value = untilEnd < 0 ? "–" : untilEnd;
        label = untilEnd < 0 ? "trip completed" : "days left";
      }
      daysEl.textContent = value;
      if (daysLabel) daysLabel.textContent = label;
    }
    const packingWrap = document.getElementById("packingWrap");
    if (packingWrap) packingWrap.style.display = "none";
  }
  const activityList = document.getElementById("activityList");
  const activityEmpty = document.getElementById("activityEmpty");
  const savedActivity = scopedGetJson("tripboard_activity", []);
  if (activityList) {
    if (savedActivity.length === 0) {
      activityList.innerHTML = "";
      if (activityEmpty) activityEmpty.style.display = "block";
    } else {
      if (activityEmpty) activityEmpty.style.display = "none";
      activityList.innerHTML = savedActivity.map(a => '<div class="activity-row"><span class="activity-avatar" style="background:' + (a.color || "#0F5257") + '">' + (a.initials || "AM") + '</span><div><p>' + a.text + '</p><span>' + (a.time || "") + '</span></div></div>').join("");
    }
  }
  const attentionList = document.getElementById("attentionList");
  const attentionEmpty = document.getElementById("attentionEmpty");
  const alerts = JSON.parse(localStorage.getItem("tripboard_alerts") || "[]");
  const pending = alerts.filter(a => a.type === "request" && !a.decided && isCurrentUserOwnerOfAlert(a));
  if (attentionList) {
    if (pending.length === 0) {
      attentionList.innerHTML = "";
      if (attentionEmpty) attentionEmpty.style.display = "block";
    } else {
      if (attentionEmpty) attentionEmpty.style.display = "none";
      attentionList.innerHTML = pending.map(a => '<a class="attention-row" href="Alert.html"><span class="attention-icon">👥</span><div><b>' + pending.length + ' request to join</b><p>' + a.name + ' wants to join ' + (first ? (first.name || "") : "") + '</p></div><span class="chev">›</span></a>').join("");
    }
  }
  const dot = document.getElementById("notifDot");
  if (dot) dot.style.display = pending.length > 0 ? "block" : "none";
  const miniTrips = document.getElementById("miniTrips");
  const tripsEmpty = document.getElementById("tripsEmpty");
  if (miniTrips) {
    if (trips.length === 0) {
      miniTrips.innerHTML = "";
      if (tripsEmpty) tripsEmpty.style.display = "block";
    } else {
      if (tripsEmpty) tripsEmpty.style.display = "none";
      miniTrips.innerHTML = trips.slice(0, 3).map(t => {
        const dText = (t.departureDate || t.startDate) ? fmtShort(t.departureDate || t.startDate) + " - " + fmtFull(t.returnDate || t.endDate) : "";
        return '<a class="mini-trip" href="Create-trips.html?id=' + encodeURIComponent(t.id || "") + '" onclick="localStorage.setItem(\'currentTripId\', \'' + (t.id || "") + '\')"><div class="mini-top"><span class="mini-pill">' + (t.status || "Planning") + '</span><div class="trip-members"><span style="background:#0F5257">' + (localStorage.getItem("tripboard_initials") || "AM") + '</span></div></div><h3>' + (t.name || t.tripName || "") + '</h3><p>' + dText + (t.destination ? " · " + t.destination : "") + '</p></a>';
      }).join("");
    }
  }
}