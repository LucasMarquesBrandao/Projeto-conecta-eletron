/* Conecta Elétron — aplicação acadêmica em JavaScript puro. */
const ConectaEletron = (() => {
  let root = document.getElementById("auth-content"); const toast = document.getElementById("toast");
  const SESSION_KEY = "conecta-eletron-session";
  const areas = [
    ["Eletrônica Digital", "Lógica, sistemas numéricos e circuitos digitais."],
    ["Eletrônica Analógica", "Componentes, sinais e circuitos analógicos."],
    ["Sistemas Microprocessados", "Microcontroladores e sistemas embarcados."],
    ["Eletrônica de Potência", "Conversão e controle de energia elétrica."],
    ["Manutenção", "Diagnóstico e manutenção de equipamentos eletrônicos."]
  ];
  const labels = { student: "Estudante", teacher: "Professor", admin: "Administrador" };
  const $ = (s, scope = document) => scope.querySelector(s);
  const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  function notify(message) { toast.textContent = message; toast.classList.add("show"); clearTimeout(notify.timer); notify.timer = setTimeout(() => toast.classList.remove("show"), 2600); }
  function currentUser() { const id = localStorage.getItem(SESSION_KEY); return AppStore.users().find(u => u.id === id) || null; }
  function setSession(user) { localStorage.setItem(SESSION_KEY, user.id); }
  function logout() { localStorage.removeItem(SESSION_KEY); renderLogin(); }
  function field(label, name, type = "text", placeholder = "") { return '<div class="field"><label for="' + name + '">' + label + '</label><input id="' + name + '" name="' + name + '" type="' + type + '" placeholder="' + placeholder + '" required></div>'; }
  function showError(message, ids = []) { const error = $("#form-error"); if (error) error.textContent = message; ids.forEach(id => $("#" + id)?.setAttribute("aria-invalid", "true")); if (ids[0]) $("#" + ids[0])?.focus(); }
  function clearError(form) { form.addEventListener("input", () => { $("#form-error", form).textContent = ""; form.querySelectorAll("[aria-invalid]").forEach(el => el.removeAttribute("aria-invalid")); }); }
  function passwordToggle(id) { const input = $("#" + id); if (!input) return; const wrap = document.createElement("div"); wrap.className = "password-control"; input.parentNode.insertBefore(wrap, input); wrap.append(input); const b = document.createElement("button"); b.type = "button"; b.className = "password-toggle"; b.textContent = "Mostrar"; wrap.append(b); b.addEventListener("click", () => { input.type = input.type === "password" ? "text" : "password"; b.textContent = input.type === "password" ? "Mostrar" : "Ocultar"; }); }
  function renderLogin() {
    const app = document.getElementById("app");
    app.className = "auth-layout";
    app.innerHTML = `<section class="brand-panel">
      <div class="brand-lockup"><span class="brand-symbol">CE</span><span>Conecta <strong>Elétron</strong></span></div>
      <div class="brand-copy"><span class="eyebrow">APRENDIZAGEM • TECNOLOGIA • PRÁTICA</span><h1>Conecte o conhecimento à prática.</h1><p>Explore a Eletrônica por meio de situações-problema e desenvolva suas habilidades com orientação formativa.</p></div>
      <div class="brand-foot">Educação tecnológica para todos.</div>
    </section><section class="auth-panel"><div class="auth-card"><div class="mobile-brand brand-lockup"><span class="brand-symbol">CE</span><span>Conecta <strong>Elétron</strong></span></div><div id="auth-content"></div></div></section>`;
    root = document.getElementById("auth-content");
    root.innerHTML = `<h2>Bem-vindo ao Conecta Elétron</h2><p class="subheading">Entre na plataforma para continuar sua jornada de aprendizagem.</p>
      <form id="login-form" novalidate>${field("E-mail", "email", "email", "seuemail@exemplo.com")}${field("Senha", "password", "password", "Digite sua senha")}<div id="form-error" class="error" role="alert"></div><button class="btn btn-primary" type="submit">Entrar na plataforma</button></form>
      <p class="auth-switch">Ainda não tem cadastro? <button class="text-button" id="show-register" type="button">Criar conta de estudante</button></p>
      <div class="demo-box"><strong>Acessos para demonstração</strong><br>Administrador: admin@conectaeletron.com / admin123<br>Professor: professor@conectaeletron.com / prof123<br>Estudante: estudante@conectaeletron.com / aluno123</div>`;
    passwordToggle("password"); const form = $("#login-form"); clearError(form);
    form.addEventListener("submit", e => { e.preventDefault(); const email = $("#email").value.trim().toLowerCase(), pass = $("#password").value; if (!email || !pass) { showError("Preencha e-mail e senha.", [!email ? "email" : "password"]); return; } const user = AppStore.userByEmail(email); if (!user || user.password !== pass) { showError("E-mail ou senha inválidos.", ["email", "password"]); return; } setSession(user); renderDashboard(); notify("Acesso realizado com sucesso."); });
    $("#show-register").onclick = renderRegister;
  }
  function renderRegister() {
    root.innerHTML = `<h2>Crie sua conta</h2><p class="subheading">O cadastro aberto é destinado aos estudantes. Professores são cadastrados pelo administrador.</p>
      <form id="register-form" novalidate>${field("Nome completo", "name", "text", "Seu nome")}${field("E-mail", "email", "email", "seuemail@exemplo.com")}${field("Instituição", "institution", "text", "Sua instituição")}${field("Senha", "password", "password", "Crie uma senha")}<div class="hint">A senha deve ter pelo menos 6 caracteres.</div><div id="form-error" class="error" role="alert"></div><button class="btn btn-primary" type="submit">Criar conta</button></form>
      <p class="auth-switch">Já possui cadastro? <button class="text-button" id="show-login" type="button">Voltar ao login</button></p>`;
    passwordToggle("password"); const form = $("#register-form"); clearError(form);
    form.addEventListener("submit", e => {
      e.preventDefault(); const name = $("#name").value.trim(), email = $("#email").value.trim().toLowerCase(), institution = $("#institution").value.trim(), password = $("#password").value;
      if (name.length < 3) { showError("Informe seu nome completo.", ["name"]); return; } if (!$("#email").checkValidity()) { showError("Informe um e-mail válido.", ["email"]); return; } if (!institution) { showError("Informe a instituição.", ["institution"]); return; } if (password.length < 6) { showError("A senha deve ter pelo menos 6 caracteres.", ["password"]); return; } if (AppStore.userByEmail(email)) { showError("Este e-mail já está cadastrado.", ["email"]); return; }
      const user = { id: crypto.randomUUID(), name, email, institution, password, role: "student" }; AppStore.addUser(user); setSession(user); renderDashboard(); notify("Cadastro realizado com sucesso.");
    });
    $("#show-login").onclick = renderLogin;
  }
  const destinations = {
    student: [["Áreas", "student-areas"], ["Desempenho", "student-results"]],
    teacher: [["Painel", "teacher-home"], ["Cadastrar questão", "question-form"], ["Gerenciar questões", "teacher-question-management"], ["Correção", "pending-list"], ["Estudantes", "teacher-students"]],
    admin: [["Painel", "admin-home"], ["Professores", "user-management"], ["Cadastrar professor", "teacher-form"]]
  };

  function shell(user, content) {
    const app = document.getElementById("app"); app.className = ""; app.innerHTML = `<div class="app-shell"><header class="topbar"><div class="brand-inline"><span class="brand-symbol">CE</span><span>Conecta Elétron</span></div><nav class="main-nav" aria-label="Menu principal">${destinations[user.role].map(([label, id]) => `<button type="button" data-destination="${id}">${label}</button>`).join("")}</nav><div class="topbar-right">${avatar(user)}<span class="user-label">${esc(user.name)} · ${labels[user.role]}</span><button class="logout" id="my-account" type="button">Minha conta</button><button class="logout" id="logout" type="button">Sair</button></div></header><main class="dashboard">${content}</main></div>`; root = null;
    $("#logout").onclick = logout;
    $("#my-account").onclick = renderAccount;
    document.querySelectorAll(".table-wrap > table:not(.student-performance-table)").forEach(table => {
      table.classList.add("responsive-records");
      table.setAttribute("role", "table");
      for (const section of [table.tHead, ...table.tBodies]) {
        section.setAttribute("role", "rowgroup");
        for (const row of section.rows) {
          row.setAttribute("role", "row");
          for (const [index, cell] of Array.from(row.cells).entries()) {
            cell.setAttribute("role", cell.tagName === "TH" ? "columnheader" : "cell");
            if (cell.tagName === "TH" || cell.colSpan > 1) continue;
            const label = document.createElement("span");
            label.className = "record-label";
            label.setAttribute("aria-hidden", "true");
            label.textContent = table.tHead.rows[0].cells[index].textContent;
            cell.prepend(label);
          }
        }
      }
    });
    document.querySelectorAll("[data-destination]").forEach(button => button.onclick = () => {
      const id = button.dataset.destination;
      if (!document.getElementById(id)) renderDashboard();
      if (id === "user-management") {
        $("#user-role-filter").value = "teacher";
        $("#user-role-filter").dispatchEvent(new Event("change"));
      }
      const target = document.getElementById(id);
      target.setAttribute("tabindex", "-1");
      target.style.scrollMarginTop = ($(".topbar").offsetHeight + 16) + "px";
      target.focus({ preventScroll: true });
      target.scrollIntoView({ block: "start" });
    });
  }

  function avatar(user) {
    const initials = esc(user.name.slice(0, 2).toUpperCase());
    const photo = user.photo || "";
    return `<span class="avatar" aria-hidden="true">${/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(photo) ? `<img src="${esc(photo)}" alt="">` : initials}</span>`;
  }

  async function prepareProfilePhoto(file) {
    const image = await createImageBitmap(file);
    try {
      const scale = Math.min(1, 256 / Math.max(image.width, image.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(image.width * scale));
      canvas.height = Math.max(1, Math.round(image.height * scale));
      const context = canvas.getContext("2d", { alpha: false });
      context.fillStyle = "#ffffff";
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      return canvas.toDataURL("image/jpeg", 0.82);
    } finally { image.close(); }
  }

  function renderAccount() {
    const user = currentUser();
    if (!user) { renderLogin(); return; }
    shell(user, `
      <div class="welcome"><div><h1 id="account-title" tabindex="-1">Minha conta</h1><p>${esc(user.name)} · ${esc(user.email)}</p></div><button class="btn btn-outline" id="back-account" type="button">Voltar ao painel</button></div>
      <div class="account-grid">
        <section class="panel">
          <h2>Foto de perfil</h2>
          <div class="account-avatar">${avatar(user)}</div>
          <form id="photo-form">
            <div class="field"><label for="account-photo">Escolher foto</label><input id="account-photo" type="file" accept="image/jpeg,image/png,image/webp" aria-describedby="photo-hint"></div>
            <p class="hint" id="photo-hint">JPG, PNG ou WebP de até 5 MB.</p>
            <p class="error" id="photo-error" role="alert"></p>
            <div class="section-actions"><button class="btn btn-secondary" type="submit">Salvar foto</button>${user.photo ? '<button class="btn btn-outline" id="remove-photo" type="button">Remover foto</button>' : ""}</div>
          </form>
        </section>
        <section class="panel">
          <h2>Alterar senha</h2>
          <form id="password-form" novalidate>
            ${field("Senha atual", "account-current", "password")}
            ${field("Nova senha", "account-new", "password")}
            ${field("Confirme a nova senha", "account-confirm", "password")}
            <p class="hint">Use pelo menos 6 caracteres.</p>
            <div class="error" id="form-error" role="alert"></div>
            <button class="btn btn-secondary" type="submit">Salvar nova senha</button>
          </form>
        </section>
      </div>
    `);
    $("#account-title").focus();
    $("#back-account").onclick = renderDashboard;
    const passwordForm = $("#password-form");
    clearError(passwordForm);
    $("#account-current").autocomplete = "current-password";
    $("#account-new").autocomplete = "new-password";
    $("#account-confirm").autocomplete = "new-password";
    passwordForm.onsubmit = event => {
      event.preventDefault();
      const password = $("#account-new").value;
      if (password !== $("#account-confirm").value) {
        showError("As duas senhas precisam ser iguais.", ["account-confirm"]);
        return;
      }
      const result = AppStore.changeOwnPassword(user.id, $("#account-current").value, password);
      if (result === "password") { showError("A senha atual está incorreta.", ["account-current"]); return; }
      if (result === "invalid") { showError("Escolha uma senha diferente com pelo menos 6 caracteres.", ["account-new"]); return; }
      if (result === "session") { renderDashboard(); return; }
      if (result !== "saved") { showError("Não foi possível salvar a senha neste navegador."); return; }
      passwordForm.reset();
      notify("Senha atualizada.");
    };

    const photoForm = $("#photo-form");
    const photoInput = $("#account-photo");
    const photoError = $("#photo-error");
    const photoButtons = photoForm.querySelectorAll("button");
    photoInput.onchange = () => { photoError.textContent = ""; };
    function savePhoto(photo) {
      const result = AppStore.setOwnPhoto(user.id, photo);
      if (result === "session") { renderDashboard(); return; }
      if (result !== "saved") { photoError.textContent = "Não foi possível salvar a foto neste navegador."; return; }
      renderAccount();
      notify(photo ? "Foto atualizada." : "Foto removida.");
    }
    $("#remove-photo")?.addEventListener("click", () => savePhoto(null));
    photoForm.onsubmit = async event => {
      event.preventDefault();
      const file = photoInput.files[0];
      if (!file) { photoError.textContent = "Selecione uma foto."; photoInput.focus(); return; }
      if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 5 * 1024 * 1024) {
        photoError.textContent = "Selecione um arquivo JPG, PNG ou WebP de até 5 MB.";
        return;
      }
      photoError.textContent = "";
      photoButtons.forEach(button => { button.disabled = true; });
      photoInput.disabled = true;
      try {
        const photo = await prepareProfilePhoto(file);
        if (photoForm.isConnected) savePhoto(photo);
      } catch {
        photoError.textContent = "Não foi possível abrir a imagem selecionada.";
      } finally {
        photoButtons.forEach(button => { button.disabled = false; });
        photoInput.disabled = false;
      }
    };
  }

  function studyUrl(value) {
    if (value === "materials/guia_portas_logicas.pdf") return value;
    if (!/^https?:\/\//i.test(value)) return "";
    try { return new URL(value).href; }
    catch { return ""; }
  }

  function studyLink(value) {
    const url = studyUrl(value);
    if (!url) return "";
    const label = url === "materials/guia_portas_logicas.pdf" ? "Abrir guia de portas lógicas (PDF)" : "Abrir link de estudo";
    return `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${label}</a>`;
  }

  const documentTypes = {
    pdf: "application/pdf",
    docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
  };

  function materialLinks(question) {
    const link = studyLink(question?.material ?? "");
    const file = question?.materialDocument;
    const type = file && Object.hasOwn(documentTypes, file.extension) ? documentTypes[file.extension] : "";
    const attachment = type && typeof file.base64 === "string" && /^[A-Za-z0-9+/]+={0,2}$/.test(file.base64)
      ? `<a href="data:${type};base64,${file.base64}" download="${esc(file.name)}">Baixar ${esc(file.name)}</a>` : "";
    const contents = [link, attachment].filter(Boolean).join("");
    return contents ? `<div class="study-links">${contents}</div>` : "";
  }

  function renderDashboard() { const user = currentUser(); if (!user) { renderLogin(); return; } if (user.role === "student") renderStudent(user); else if (user.role === "teacher") renderTeacher(user); else if (user.role === "admin") renderAdmin(user); else logout(); }

  document.addEventListener("DOMContentLoaded", renderDashboard);

  return {
    $, areas, clearError, currentUser, documentTypes, esc, field, labels,
    materialLinks, notify, passwordToggle, renderDashboard, shell, showError, studyUrl
  };
})();
