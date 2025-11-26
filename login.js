// --- Shared utilities ---
async function hashPassword(password) {
  const enc = new TextEncoder();
  const buf = enc.encode(password);
  const hashBuf = await crypto.subtle.digest("SHA-256", buf);
  return Array.from(new Uint8Array(hashBuf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}
function getUsers() {
  const raw = localStorage.getItem("users");
  return raw ? JSON.parse(raw) : [];
}
function saveUsers(users) {
  localStorage.setItem("users", JSON.stringify(users));
}
function setSession(user) {
  sessionStorage.setItem("authUser", JSON.stringify(user));
  document.getElementById("topbar").classList.remove("hidden");
}
function clearSession() {
  sessionStorage.removeItem("authUser");
  document.getElementById("topbar").classList.add("hidden");
}
function getSession() {
  const raw = sessionStorage.getItem("authUser");
  return raw ? JSON.parse(raw) : null;
}

// --- Routing ---
const app = document.getElementById("app");
function render(templateId) {
  const tpl = document.getElementById(templateId);
  app.innerHTML = "";
  app.appendChild(tpl.content.cloneNode(true));
  if (templateId === "registerTpl") initRegister();
  if (templateId === "loginTpl") initLogin();
  if (templateId === "dashboardTpl") initDashboard();
}
function route() {
  const hash = location.hash.replace("#", "") || "home";
  if (hash === "home") render("homeTpl");
  else if (hash === "register") render("registerTpl");
  else if (hash === "login") render("loginTpl");
  else if (hash === "dashboard") render("dashboardTpl");
  else render("homeTpl");
}
window.addEventListener("hashchange", route);

// --- Register ---
function initRegister() {
  const form = document.getElementById("registerForm");
  const loader = document.getElementById("registerLoader");
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    loader.classList.remove("hidden");
    const firstName = document.getElementById("firstName");
    const userName = document.getElementById("userName");
    const email = document.getElementById("email");
    const password = document.getElementById("password");
    [firstName, userName, email, password].forEach((x) =>
      x.classList.remove("input-error")
    );
    const errors = [];
    if (!firstName.value.trim()) errors.push(firstName);
    if (!userName.value.trim()) errors.push(userName);
    if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(email.value)) errors.push(email);
    if (
      !/^(?=.[A-Z])(?=.\d)(?=.[@$!%?&])[A-Za-z\d@$!%*?&]{8,}$/.test(
        password.value
      )
    )
      errors.push(password);
    if (errors.length) {
      errors.forEach((i) => i.classList.add("input-error"));
      loader.classList.add("hidden");
      return;
    }
    const users = getUsers();
    if (users.some((u) => u.email === email.value.trim().toLowerCase())) {
      email.classList.add("input-error");
      alert("This email is already registered.");
      loader.classList.add("hidden");
      return;
    }
    const pwdHash = await hashPassword(password.value);
    const newUser = {
      id: "u_" + Date.now(),
      firstName: firstName.value.trim(),
      userName: userName.value.trim(),
      email: email.value.trim().toLowerCase(),
      passwordHash: pwdHash,
      createdAt: new Date().toISOString(),
    };
    users.push(newUser);
    saveUsers(users);
    setTimeout(() => {
      loader.classList.add("hidden");
      setSession({
        id: newUser.id,
        firstName: newUser.firstName,
        userName: newUser.userName,
        email: newUser.email,
      });
      alert("✅ Account created. Redirecting to dashboard...");
      location.hash = "dashboard";
    }, 700);
  });
}

// --- Login ---
function initLogin() {
  const form = document.getElementById("loginForm");
  const loader = document.getElementById("loginLoader");
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    loader.classList.remove("hidden");
    const email = document.getElementById("loginEmail");
    const password = document.getElementById("loginPassword");
    const remember = document.getElementById("remember");
    [email, password].forEach((x) => x.classList.remove("input-error"));
    if (!email.value || !password.value) {
      if (!email.value) email.classList.add("input-error");
      if (!password.value) password.classList.add("input-error");
      loader.classList.add("hidden");
      return;
    }
    const users = getUsers();
    const pwdHash = await hashPassword(password.value);
    const match = users.find(
      (u) =>
        u.email === email.value.trim().toLowerCase() &&
        u.passwordHash === pwdHash
    );
    setTimeout(() => {
      loader.classList.add("hidden");
      if (match) {
        if (remember && remember.checked) {
          localStorage.setItem("rememberUser", match.id);
        } else {
          localStorage.removeItem("rememberUser");
        }
        setSession({
          id: match.id,
          firstName: match.firstName,
          userName: match.userName,
          email: match.email,
        });
        alert("✅ Login successful!");
        location.hash = "dashboard";
      } else {
        email.classList.add("input-error");
        password.classList.add("input-error");
        alert("❌ Invalid email or password");
      }
    }, 700);
  });
}

// --- Dashboard ---
function initDashboard() {
  const user = getSession();
  if (!user) {
    const rem = localStorage.getItem("rememberUser");
    if (rem) {
      const users = getUsers();
      const found = users.find((u) => u.id === rem);
      if (found) {
        setSession({
          id: found.id,
          firstName: found.firstName,
          userName: found.userName,
          email: found.email,
        });
        location.reload();
        return;
      }
    }
    location.hash = "login";
    return;
  }
  document.getElementById("topbar").classList.remove("hidden");
  document.getElementById("dashName").textContent =
    user.firstName || user.userName || "User";
  document.getElementById("dashEmail").textContent = user.email || "";
  document.getElementById("dashUsername").textContent = user.userName || "";
  document.getElementById("dashJoined").textContent = (function () {
    const users = getUsers();
    const u = users.find((x) => x.id === user.id);
    return u ? new Date(u.createdAt).toLocaleString() : "Unknown";
  })();
  document.getElementById("logoutBtn").addEventListener("click", () => {
    clearSession();
    localStorage.removeItem("rememberUser");
    location.hash = "login";
  });
}

// --- Init app ---
if (location.hash === "") location.hash = "home";
route();
// show/hide topbar based on session
if (getSession()) document.getElementById("topbar").classList.remove("hidden");
else document.getElementById("topbar").classList.add("hidden");
