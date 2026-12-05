const renderAdmin = (() => {
  const { $, clearError, currentUser, esc, field, labels, notify, passwordToggle, shell, showError } = ConectaEletron;

  function renderAdmin(user) {
    const users = AppStore.users();
    shell(user, `<div class="welcome"><div><h1 id="admin-home">Painel Administrativo</h1><p>Gerencie os usuários e cadastre professores.</p></div></div>
      <div class="grid-cards"><div class="stat-card"><small>Total de usuários</small><strong>${users.length}</strong></div><div class="stat-card"><small>Estudantes</small><strong>${users.filter(u => u.role === "student").length}</strong></div><div class="stat-card"><small>Professores</small><strong>${users.filter(u => u.role === "teacher").length}</strong></div><div class="stat-card"><small>Administradores</small><strong>${users.filter(u => u.role === "admin").length}</strong></div></div>
      <section class="panel"><h2>Cadastrar professor</h2><form id="teacher-form" novalidate><div class="form-row">${field("Nome completo", "teacher-name")}${field("E-mail", "teacher-email", "email")}</div><div class="form-row">${field("Instituição", "teacher-institution")}${field("Senha provisória", "teacher-password", "password")}</div><div id="form-error" class="error" role="alert"></div><button class="btn btn-primary" type="submit" style="width:auto">Cadastrar professor</button></form></section>
      <section class="panel" id="user-management"><div class="welcome"><h2>Usuários cadastrados</h2></div><div class="field"><label for="user-role-filter">Filtrar por perfil</label><select id="user-role-filter"><option value="">Todos</option><option value="teacher">Professores</option><option value="student">Estudantes</option><option value="admin">Administradores</option></select></div><div class="field"><label for="user-search">Buscar usuário por nome ou e-mail</label><input id="user-search" type="search" placeholder="Digite para filtrar"></div><div class="table-wrap"><table><thead><tr><th>Nome</th><th>E-mail</th><th>Instituição</th><th>Perfil</th><th>Gerenciar</th></tr></thead><tbody>${users.map(u => `<tr data-user-row data-role="${u.role}"><td>${esc(u.name)}</td><td>${esc(u.email)}</td><td>${esc(u.institution)}</td><td>${labels[u.role]}</td><td>${u.role === "admin" ? "Conta protegida" : `<select data-user-role="${u.id}" aria-label="Perfil de ${esc(u.name)}"><option value="student" ${u.role === "student" ? "selected" : ""}>Estudante</option><option value="teacher" ${u.role === "teacher" ? "selected" : ""}>Professor</option></select>`}</td></tr>`).join("")}</tbody></table></div></section>`);
    passwordToggle("teacher-password"); const form = $("#teacher-form"); clearError(form);
    function filterUsers() {
      const term = $("#user-search").value.trim().toLocaleLowerCase("pt-BR");
      const role = $("#user-role-filter").value;
      document.querySelectorAll("[data-user-row]").forEach(row => {
        row.hidden = Boolean(role && row.dataset.role !== role) || !row.textContent.toLocaleLowerCase("pt-BR").includes(term);
      });
    }
    $("#user-search").oninput = filterUsers;
    $("#user-role-filter").onchange = filterUsers;
    $(".dashboard").insertAdjacentHTML("beforeend", `
      <dialog class="profile-dialog" id="profile-dialog" aria-labelledby="profile-dialog-title" aria-describedby="profile-dialog-summary">
        <form method="dialog">
          <h2 id="profile-dialog-title">Alterar perfil</h2>
          <p id="profile-dialog-summary"><strong id="profile-dialog-name"></strong> passará de <strong id="profile-dialog-current"></strong> para <strong id="profile-dialog-next"></strong>.</p>
          <div class="profile-dialog-actions">
            <button class="btn btn-outline" type="submit" value="cancel" autofocus>Cancelar</button>
            <button class="btn profile-dialog-confirm" type="submit" value="confirm">Confirmar alteração</button>
          </div>
        </form>
      </dialog>
    `);
    const profileDialog = $("#profile-dialog");
    document.querySelectorAll("[data-user-role]").forEach(select => select.onchange = () => {
      const target = AppStore.users().find(item => item.id === select.dataset.userRole);
      if (!target || target.role === "admin") { renderAdmin(currentUser()); return; }
      const nextRole = select.value;
      select.value = target.role;
      if (nextRole === target.role) return;

      $("#profile-dialog-name").textContent = target.name;
      $("#profile-dialog-current").textContent = labels[target.role];
      $("#profile-dialog-next").textContent = labels[nextRole];
      profileDialog.returnValue = "";
      profileDialog.onclose = () => {
        if (profileDialog.returnValue !== "confirm") { select.focus({ preventScroll: true }); return; }
        const search = $("#user-search").value;
        const role = $("#user-role-filter").value;
        AppStore.updateUser(target.id, { role: nextRole });
        renderAdmin(currentUser());
        $("#user-search").value = search;
        const roleFilter = $("#user-role-filter");
        roleFilter.value = role;
        roleFilter.dispatchEvent(new Event("change"));
        const updatedSelect = $(`[data-user-role="${CSS.escape(target.id)}"]`);
        const focusTarget = updatedSelect && !updatedSelect.closest("tr").hidden ? updatedSelect : roleFilter;
        focusTarget.focus();
        notify("Perfil atualizado.");
      };
      profileDialog.showModal();
    });
    form.onsubmit = e => { e.preventDefault(); const name = $("#teacher-name").value.trim(), email = $("#teacher-email").value.trim().toLowerCase(), institution = $("#teacher-institution").value.trim(), password = $("#teacher-password").value; if (name.length < 3) { showError("Informe o nome completo.", ["teacher-name"]); return; } if (!$("#teacher-email").checkValidity()) { showError("Informe um e-mail válido.", ["teacher-email"]); return; } if (!institution) { showError("Informe a instituição.", ["teacher-institution"]); return; } if (password.length < 6) { showError("A senha deve ter pelo menos 6 caracteres.", ["teacher-password"]); return; } if (AppStore.userByEmail(email)) { showError("Este e-mail já está cadastrado.", ["teacher-email"]); return; } AppStore.addUser({ id: crypto.randomUUID(), name, email, institution, password, role: "teacher" }); renderAdmin(currentUser()); notify("Professor cadastrado."); };
  }

  return renderAdmin;
})();
