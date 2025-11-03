/* script.js — versão robusta com verificação em tempo real e migração automática */

document.addEventListener("DOMContentLoaded", () => {
  // Elementos
  const loginContainer = id("loginContainer");
  const registerContainer = id("registerContainer");
  const toRegister = id("toRegister");
  const toLogin = id("toLogin");
  const btnRegister = id("btnRegister");
  const btnLogin = id("btnLogin");
  const showRegPass = id("showRegPass");
  const showLoginPass = id("showLoginPass");

  const regUser = id("regUser");
  const regPass = id("regPass");
  const regPassConfirm = id("regPassConfirm");
  const regStatus = id("regStatus");

  const loginUser = id("loginUser");
  const loginPass = id("loginPass");
  const loginStatus = id("loginStatus");

  // Navegação entre telas
  toRegister.addEventListener("click", (e) => { e.preventDefault(); toggleRegister(); });
  toLogin.addEventListener("click", (e) => { e.preventDefault(); toggleLogin(); });

  btnRegister.addEventListener("click", register);
  btnLogin.addEventListener("click", login);

  showRegPass.addEventListener("change", () => {
    const show = showRegPass.checked;
    regPass.type = show ? "text" : "password";
    regPassConfirm.type = show ? "text" : "password";
  });
  showLoginPass.addEventListener("change", () => {
    loginPass.type = showLoginPass.checked ? "text" : "password";
  });

  // Validação em tempo real: confirmar senha no registro
  regPass.addEventListener("input", validateRegMatch);
  regPassConfirm.addEventListener("input", validateRegMatch);

  // Verificação em tempo real na tela de login: mostra se a senha digitada confere com a salva (sem revelar a salva)
  loginUser.addEventListener("input", liveLoginCheck);
  loginPass.addEventListener("input", liveLoginCheck);

  // Inicializa (garante migracao)
  getUsersSafe();

  // Funções auxiliares
  function id(i) { return document.getElementById(i); }

  function toggleRegister() {
    loginContainer.classList.add("hidden");
    registerContainer.classList.remove("hidden");
    clearInlineStatus();
  }
  function toggleLogin() {
    registerContainer.classList.add("hidden");
    loginContainer.classList.remove("hidden");
    clearInlineStatus();
  }

  function showMessage(text) {
    let m = id("message");
    if (!m) {
      m = document.createElement("div");
      m.id = "message";
      m.className = "message";
      document.body.appendChild(m);
    }
    m.textContent = text;
    m.classList.remove("hidden");
    clearTimeout(m._hide);
    m._hide = setTimeout(() => m.classList.add("hidden"), 3000);
  }

  function clearInlineStatus() {
    regStatus.className = "inline-status";
    regStatus.textContent = "";
    loginStatus.className = "inline-status";
    loginStatus.textContent = "";
  }

  /* ---------- STORAGE SAFE + MIGRATION ---------- */
  function migrateOldUsers(users) {
    let migrated = false;
    for (const u in users) {
      if (typeof users[u] === "string") {
        users[u] = { password: users[u] };
        migrated = true;
      }
    }
    if (migrated) localStorage.setItem("users", JSON.stringify(users));
    return users;
  }

  function getUsersSafe() {
    const raw = localStorage.getItem("users");
    let users = {};
    try {
      users = raw ? JSON.parse(raw) : {};
      if (typeof users !== "object" || Array.isArray(users)) users = {};
    } catch (e) {
      // se estiver corrompido, resetamos
      users = {};
    }
    users = migrateOldUsers(users);
    return users;
  }

  /* ---------- REGISTRATION ---------- */
  function validateRegMatch() {
    const a = regPass.value;
    const b = regPassConfirm.value;
    if (!a && !b) {
      regStatus.textContent = "";
      regStatus.className = "inline-status";
      return;
    }
    if (a === b) {
      regStatus.textContent = "Senhas conferem ✅";
      regStatus.className = "inline-status ok";
    } else {
      regStatus.textContent = "Senhas diferentes ❌";
      regStatus.className = "inline-status err";
    }
  }

  function register() {
    const rawUser = regUser.value;
    const pass = regPass.value;
    const passConfirm = regPassConfirm.value;

    const user = String(rawUser || "").trim().toLowerCase();

    if (!user || !pass || !passConfirm) {
      showMessage("Preencha todos os campos!");
      return;
    }
    if (pass !== passConfirm) {
      showMessage("As senhas não conferem!");
      return;
    }
    const users = getUsersSafe();
    if (users[user]) {
      showMessage("Usuário já existe!");
      return;
    }

    users[user] = { password: pass };
    localStorage.setItem("users", JSON.stringify(users));
    showMessage("Cadastro bem-sucedido ✅");
    // limpa campos
    regUser.value = "";
    regPass.value = "";
    regPassConfirm.value = "";
    toggleLogin();
  }

  /* ---------- LIVE LOGIN CHECK ---------- */
  function liveLoginCheck() {
    loginStatus.textContent = "";
    loginStatus.className = "inline-status";
    const rawUser = loginUser.value;
    const passTyped = loginPass.value;
    const user = String(rawUser || "").trim().toLowerCase();
    if (!user) return;
    const users = getUsersSafe();
    if (!users[user]) {
      loginStatus.textContent = "Usuário não encontrado";
      loginStatus.className = "inline-status err";
      return;
    }
    const stored = users[user];
    let storedPassword = null;
    if (typeof stored === "string") {
      storedPassword = stored;
    } else if (stored && typeof stored === "object" && "password" in stored) {
      storedPassword = stored.password;
    }

    // Se o usuário ainda não digitou senha, não exibir erro
    if (!passTyped) {
      loginStatus.textContent = "";
      loginStatus.className = "inline-status";
      return;
    }

    if (storedPassword === passTyped) {
      loginStatus.textContent = "Senha correta ✅";
      loginStatus.className = "inline-status ok";
    } else {
      loginStatus.textContent = "Senha incorreta ❌";
      loginStatus.className = "inline-status err";
    }
  }

  /* ---------- LOGIN ---------- */
  function login() {
    const rawUser = loginUser.value;
    const pass = loginPass.value;
    const user = String(rawUser || "").trim().toLowerCase();

    if (!user || !pass) {
      showMessage("Preencha todos os campos!");
      return;
    }

    const users = getUsersSafe();
    if (!users[user]) {
      showMessage("Usuário ou senha incorretos!");
      return;
    }

    const stored = users[user];
    let storedPassword = null;
    if (typeof stored === "string") {
      storedPassword = stored;
      users[user] = { password: stored };
      localStorage.setItem("users", JSON.stringify(users));
    } else if (stored && typeof stored === "object" && "password" in stored) {
      storedPassword = stored.password;
    }

    if (storedPassword === pass) {
      showMessage("Login bem-sucedido ✅");
      localStorage.setItem("loggedUser", user);
      // redireciona para home.html imediatamente
      window.location.href = "home.html";
    } else {
      showMessage("Usuário ou senha incorretos!");
    }
  }

  // Expor funções no escopo (útil para debug manual)
  window._debug_getUsers = getUsersSafe;
  window._debug_clearUsers = function() { localStorage.removeItem("users"); localStorage.removeItem("loggedUser"); showMessage("Dados limpos."); };

}); // DOMContentLoaded end
