const renderTeacher = (() => {
  const { $, clearError, currentUser, esc, field, notify, renderDashboard, shell, showError, studyUrl, documentTypes } = ConectaEletron;

  function documentField(prefix, attachment) {
    return `<div class="field">
      <label for="${prefix}-document">Anexar documento (opcional)</label>
      <input id="${prefix}-document" name="document" type="file" accept=".pdf,.docx" aria-describedby="${prefix}-document-hint">
      <small id="${prefix}-document-hint">PDF ou Word (.docx), até 1 MB por arquivo.</small>
    </div>${attachment ? `<label class="document-removal"><input type="checkbox" name="remove-document"> Remover anexo atual (${esc(attachment.name)})</label>` : ""}`;
  }

  async function readStudyDocument(file) {
    const extension = file.name.split(".").pop().toLowerCase();
    if (!Object.hasOwn(documentTypes, extension) || !file.size || file.size > 1024 * 1024) {
      throw new Error("Selecione um documento PDF ou DOCX de até 1 MB.");
    }
    const bytes = new Uint8Array(await file.arrayBuffer());
    const signature = extension === "pdf" ? [37, 80, 68, 70, 45] : [80, 75, 3, 4];
    if (!signature.every((byte, index) => bytes[index] === byte)) {
      throw new Error("O conteúdo do arquivo não corresponde ao formato informado.");
    }
    if (extension === "docx") {
      const entries = new TextDecoder().decode(bytes);
      if (!entries.includes("[Content_Types].xml") || !entries.includes("word/document.xml")) {
        throw new Error("Selecione um documento do Word no formato DOCX.");
      }
    }
    let binary = "";
    for (let offset = 0; offset < bytes.length; offset += 8192) {
      binary += String.fromCharCode(...bytes.subarray(offset, offset + 8192));
    }
    return { name: file.name, extension, base64: btoa(binary) };
  }

  function renderStudentResults(teacher, studentId) {
    const student = AppStore.users().find(u => u.id === studentId && u.role === "student");
    if (!student) { notify("Estudante não encontrado."); renderTeacher(teacher); return; }
    const answers = AppStore.answers().filter(a => a.studentId === studentId);
    const graded = answers.filter(a => a.status === "graded");
    const correct = graded.filter(a => a.correct).length;
    const errors = graded.length - correct;
    const rows = answers.map(a => { const q = AppStore.questions().find(x => x.id === a.questionId); const response = (a.questionType || q?.type) === "objective" ? ((a.questionOptions || q?.options)?.[Number(a.response)] || "Alternativa indisponível") : a.response; return `<tr><td>${esc(a.area)}</td><td>${esc(a.questionPrompt || q?.prompt || "Questão indisponível")}</td><td>${esc(response)}</td><td>${a.status === "pending" ? "Aguardando correção" : a.correct ? "Correta" : "Incorreta"}</td><td>${a.createdAt ? new Date(a.createdAt).toLocaleString("pt-BR") : "—"}</td><td>${a.gradedAt ? new Date(a.gradedAt).toLocaleString("pt-BR") : "—"}</td><td>${esc(a.teacherFeedback || "—")}</td></tr>`; }).join("");
    shell(teacher, `<div class="welcome"><div><h1>Desempenho do estudante</h1><p>${esc(student.name)} · ${esc(student.institution)} · ${esc(student.email)}</p></div><div class="role-actions"><button class="btn btn-outline" id="back-teacher" type="button">Voltar ao painel</button></div></div>
      <div class="grid-cards"><div class="stat-card"><small>Questões realizadas</small><strong>${answers.length}</strong></div><div class="stat-card"><small>Acertos</small><strong>${correct}</strong></div><div class="stat-card"><small>Erros</small><strong>${errors}</strong></div></div>
      
      <section class="panel"><h2>Respostas do estudante</h2><div class="table-wrap"><table><thead><tr><th>Área</th><th>Questão</th><th>Resposta</th><th>Resultado</th><th>Enviada em</th><th>Corrigida em</th><th>Devolutiva</th></tr></thead><tbody>${rows || '<tr><td colspan="7">Este estudante ainda não respondeu questões.</td></tr>'}</tbody></table></div></section>`);
    $("#back-teacher").onclick = () => renderTeacher(teacher);
  }
  function openQuestionEditor(user, q, trigger) {
    const fixedMaterial = AppStore.hasFixedMaterial(q.id);
    const dialog = document.createElement("dialog");
    dialog.className = "profile-dialog question-dialog";
    dialog.setAttribute("aria-labelledby", "question-editor-title");
    const objective = q.type === "objective";
    dialog.innerHTML = `
      <form>
        <div class="question-dialog-body">
        <h2 id="question-editor-title">Editar questão</h2>
        <p>${esc(q.area)} · ${objective ? "Objetiva" : "Dissertativa"}</p>
        <div class="field"><label for="edit-prompt">Enunciado</label><textarea id="edit-prompt" name="prompt" rows="4" required autofocus>${esc(q.prompt)}</textarea></div>
        ${objective ? `<div class="form-row">${[0, 1, 2, 3].map(index => `
          <div class="field"><label for="edit-option-${index}">Alternativa ${"ABCD"[index]}</label><input id="edit-option-${index}" name="option-${index}" value="${esc(q.options?.[index])}" required></div>
        `).join("")}</div>
        <div class="field"><label for="edit-correct">Alternativa correta</label><select id="edit-correct" name="correct">${[0, 1, 2, 3].map(index => `<option value="${index}" ${index === Number(q.correctIndex) ? "selected" : ""}>${"ABCD"[index]}</option>`).join("")}</select></div>`
        : `<div class="field"><label for="edit-model">Resposta esperada</label><textarea id="edit-model" name="model" rows="3" required>${esc(q.answerModel)}</textarea></div>`}
        <div class="field">
          <label for="edit-material">${fixedMaterial ? "Link de estudo fixo" : "Link de estudo (opcional)"}</label>
          <input id="edit-material" name="material" value="${esc(q.material)}" ${fixedMaterial ? 'readonly aria-describedby="fixed-material-hint"' : ""}>
          ${fixedMaterial ? '<small id="fixed-material-hint">Este material faz parte da questão e permanece vinculado a ela.</small>' : ""}
        </div>
        ${documentField("edit", q.materialDocument)}
        <div class="error" id="question-editor-error" role="alert"></div>
        </div>
        <div class="profile-dialog-actions">
          <button class="btn btn-outline" id="cancel-question-edit" type="button">Cancelar</button>
          <button class="btn profile-dialog-confirm" type="submit">Salvar alterações</button>
        </div>
      </form>`;
    $(".dashboard").append(dialog);
    const form = $("form", dialog);
    const error = $("#question-editor-error", dialog);
    function showEditorError(input, message) {
      error.textContent = message;
      input.setAttribute("aria-invalid", "true");
      input.focus();
    }
    form.oninput = event => {
      event.target.removeAttribute("aria-invalid");
      error.textContent = "";
    };
    $("#cancel-question-edit", dialog).onclick = () => dialog.close();
    dialog.onclose = () => {
      dialog.remove();
      if (trigger.isConnected) trigger.focus({ preventScroll: true });
    };
    form.onsubmit = async event => {
      event.preventDefault();
      const fields = form.elements;
      const prompt = fields.namedItem("prompt");
      const material = fields.namedItem("material");
      const patch = { prompt: prompt.value.trim(), material: material.value.trim(), updatedAt: new Date().toISOString() };
      if (!patch.prompt) { showEditorError(prompt, "Informe o enunciado."); return; }
      if (patch.material && patch.material !== q.material && !studyUrl(patch.material)) {
        showEditorError(material, "Informe um link de estudo válido (HTTP ou HTTPS).");
        return;
      }
      if (objective) {
        const options = [0, 1, 2, 3].map(index => fields.namedItem("option-" + index));
        const empty = options.find(input => !input.value.trim());
        if (empty) { showEditorError(empty, "Preencha as quatro alternativas."); return; }
        patch.options = options.map(input => input.value.trim());
        patch.correctIndex = Number(fields.namedItem("correct").value);
      } else {
        const model = fields.namedItem("model");
        patch.answerModel = model.value.trim();
        if (!patch.answerModel) { showEditorError(model, "Informe a resposta esperada."); return; }
      }
      const fileInput = fields.namedItem("document");
      const file = fileInput.files[0];
      if (file) {
        const submit = $('button[type="submit"]', form);
        submit.disabled = true;
        try { patch.materialDocument = await readStudyDocument(file); }
        catch (error) { showEditorError(fileInput, error.message); return; }
        finally { submit.disabled = false; }
      } else if (fields.namedItem("remove-document")?.checked) {
        patch.materialDocument = null;
      }
      if (!dialog.open) return;
      const account = currentUser();
      if (account?.id !== user.id || account.role !== "teacher") { renderDashboard(); return; }
      if (!AppStore.updateQuestion(q.id, patch)) {
        error.textContent = "Não foi possível salvar. Verifique o espaço de armazenamento do navegador.";
        return;
      }
      dialog.close();
      renderTeacher(account);
      $(`[data-edit-question="${CSS.escape(q.id)}"]`)?.focus();
      notify("Questão atualizada.");
    };
    dialog.showModal();
  }

  function renderTeacher(user) {
    const students = AppStore.users().filter(u => u.role === "student"), questions = AppStore.questions(), answers = AppStore.answers();
    const areaOptions = AppStore.areas().map(([name]) => `<option value="${esc(name)}">${esc(name)}</option>`).join("");
    const pending = answers.filter(a => a.status === "pending").sort((a, b) => String(a.createdAt || "").localeCompare(String(b.createdAt || "")));
    shell(user, `<div class="welcome"><div><h1 id="teacher-home">Painel do Professor</h1><p>Cadastre questões, acompanhe estudantes e corrija respostas dissertativas.</p></div></div>
      <div class="grid-cards"><div class="stat-card"><small>Estudantes</small><strong>${students.length}</strong></div><div class="stat-card"><small>Questões ativas</small><strong>${questions.filter(q => q.active !== false).length}</strong></div><div class="stat-card"><small>Aguardando correção</small><strong>${pending.length}</strong></div></div>
      <section class="panel" id="teacher-areas"><h2>Cadastrar área</h2>
        <form id="area-form">
          <div class="field"><label for="area-name">Nome da área</label><input id="area-name" maxlength="80" required></div>
          <div class="field"><label for="area-description">Descrição para o estudante</label><textarea id="area-description" rows="2" maxlength="500" required></textarea></div>
          <div id="area-error" class="error" role="alert"></div>
          <button class="btn btn-primary" type="submit" style="width:auto">Salvar área</button>
        </form>
      </section>
      <section class="panel"><h2>Cadastrar questão</h2><form id="question-form" novalidate>
        <div class="form-row"><div class="field"><label for="question-area">Área</label><select id="question-area" required><option value="">Selecione</option>${areaOptions}</select></div><div class="field"><label for="question-type">Tipo</label><select id="question-type"><option value="objective">Objetiva</option><option value="written">Dissertativa</option></select></div></div>
        <div class="field"><label for="question-prompt">Enunciado</label><textarea id="question-prompt" rows="3" required></textarea></div>
        <div id="objective-fields"><div class="field"><label for="option-0">Alternativa A</label><input id="option-0"></div><div class="field"><label for="option-1">Alternativa B</label><input id="option-1"></div><div class="field"><label for="option-2">Alternativa C</label><input id="option-2"></div><div class="field"><label for="option-3">Alternativa D</label><input id="option-3"></div><div class="field"><label for="question-correct">Alternativa correta</label><select id="question-correct"><option value="0">A</option><option value="1">B</option><option value="2">C</option><option value="3">D</option></select></div></div>
        <div class="field"><label for="question-material">Link de estudo (opcional)</label><input id="question-material" placeholder="https://…"></div>
        ${documentField("question")}
        <div id="model-field" hidden><div class="field"><label for="question-model">Resposta esperada (somente professor)</label><textarea id="question-model" rows="3"></textarea></div></div>
        <div id="form-error" class="error" role="alert"></div><button class="btn btn-primary" type="submit" style="width:auto">Salvar questão</button></form></section>
      <section class="panel" id="teacher-question-management"><h2>Gerenciar questões</h2><p class="muted-note">Questões desativadas deixam de aparecer para novos estudantes. O histórico de respostas é preservado.</p><div id="question-management">${questions.slice().sort((a, b) => a.area.localeCompare(b.area, "pt-BR")).map(q => `<article class="review-card"><div class="welcome"><div><strong>${esc(q.area)} · ${q.type === "objective" ? "Objetiva" : "Dissertativa"}</strong><p>${esc(q.prompt)}</p><span class="muted-note">${q.active === false ? "Desativada" : "Ativa"}</span></div><div class="review-actions"><button class="btn btn-outline" type="button" data-edit-question="${q.id}">Editar</button>${q.active === false ? `<button class="btn btn-secondary" type="button" data-reactivate-question="${q.id}">Reativar</button>` : `<button class="btn btn-outline" type="button" data-deactivate-question="${q.id}">Desativar</button>`}</div></div></article>`).join("") || '<p class="empty">Nenhuma questão cadastrada.</p>'}</div></section>
      <section class="panel"><div class="welcome"><h2>Respostas dissertativas pendentes</h2></div><div id="pending-list">${pending.map(a => { const q = questions.find(x => x.id === a.questionId); return `<article class="review-card" ><strong>${esc(a.studentName)} · ${esc(a.area)}</strong><p><small>Enviada em: ${a.createdAt ? new Date(a.createdAt).toLocaleString("pt-BR") : "Data não registrada"}</small></p><p>${esc(a.questionPrompt || q?.prompt || "Questão")}</p><blockquote>${esc(a.response)}</blockquote><details><summary>Consultar resposta esperada</summary><p>${esc(a.questionAnswerModel || q?.answerModel || "Não informada")}</p></details><div class="field"><label for="teacher-feedback-${a.id}">Devolutiva ao estudante (opcional)</label><textarea id="teacher-feedback-${a.id}" rows="2" placeholder="Oriente o estudante sobre a resposta..."></textarea></div><div class="review-actions"><button class="btn btn-secondary" data-grade="${a.id}" data-correct="true" type="button">Marcar correta</button><button class="btn btn-outline" data-grade="${a.id}" data-correct="false" type="button">Marcar incorreta</button></div></article>`; }).join("") || '<p class="empty">Nenhuma resposta aguardando correção.</p>'}</div></section>
      <section class="panel" id="teacher-students"><h2>Estudantes cadastrados</h2><div class="field"><label for="student-search">Buscar estudante por nome ou e-mail</label><input id="student-search" type="search" placeholder="Digite para filtrar"></div><div class="table-wrap"><table><thead><tr><th>Nome</th><th>Instituição</th><th>E-mail</th><th>Desempenho</th></tr></thead><tbody id="student-table-body">${students.map(s => `<tr data-student-row><td>${esc(s.name)}</td><td>${esc(s.institution)}</td><td>${esc(s.email)}</td><td><button class="text-button" type="button" data-student-results="${s.id}">Ver resultados</button></td></tr>`).join("") || '<tr><td colspan="4">Nenhum estudante cadastrado.</td></tr>'}</tbody></table></div></section>
      `);
    const areaForm = $("#area-form");
    const areaError = $("#area-error");
    const questionArea = $("#question-area");
    areaForm.oninput = () => { areaError.textContent = ""; };
    areaForm.onsubmit = event => {
      event.preventDefault();
      const account = currentUser();
      if (account?.id !== user.id || account.role !== "teacher") { renderDashboard(); return; }

      const name = $("#area-name").value;
      const description = $("#area-description").value;
      const result = AppStore.addArea(name, description);
      if (result !== "saved") {
        const errors = {
          invalid: "Informe o nome e a descrição da área.",
          duplicate: "Já existe uma área com esse nome.",
          storage: "Não foi possível salvar a área neste navegador."
        };
        areaError.textContent = errors[result];
        return;
      }
      const [savedName] = AppStore.areas().at(-1);
      questionArea.add(new Option(savedName, savedName, false, !questionArea.value));
      areaForm.reset();
      areaError.textContent = "";
      notify("Área cadastrada.");
    };

    const type = $("#question-type"), objective = $("#objective-fields"), model = $("#model-field");
    function updateType() { const isObj = type.value === "objective"; objective.hidden = !isObj; model.hidden = isObj;[0, 1, 2, 3].forEach(i => $("#option-" + i).required = isObj); $("#question-model").required = !isObj; }
    type.onchange = updateType; updateType(); const form = $("#question-form"); clearError(form);
    form.onsubmit = async e => {
      e.preventDefault(); const area = $("#question-area").value, prompt = $("#question-prompt").value.trim(), kind = type.value; if (!area) { showError("Selecione uma área.", ["question-area"]); return; } if (!prompt) { showError("Digite o enunciado.", ["question-prompt"]); return; }
      const q = { id: crypto.randomUUID(), area, prompt, type: kind, material: $("#question-material").value.trim(), createdBy: user.id };
      if (q.material && !studyUrl(q.material)) { showError("Informe um link de estudo válido (HTTP ou HTTPS).", ["question-material"]); return; }
      if (kind === "objective") { const opts = [0, 1, 2, 3].map(i => $("#option-" + i).value.trim()); if (opts.some(x => !x)) { showError("Preencha as quatro alternativas.", ["option-0"]); return; } q.options = opts; q.correctIndex = Number($("#question-correct").value); q.answerModel = null; }
      else { q.answerModel = $("#question-model").value.trim(); if (!q.answerModel) { showError("Informe a resposta esperada.", ["question-model"]); return; } q.options = null; q.correctIndex = null; }
      const fileInput = $("#question-document");
      const file = fileInput.files[0];
      if (file) {
        const submit = $('button[type="submit"]', form);
        submit.disabled = true;
        try { q.materialDocument = await readStudyDocument(file); }
        catch (error) {
          if (form.isConnected) showError(error.message, ["question-document"]);
          return;
        } finally { submit.disabled = false; }
      }
      if (!form.isConnected) return;
      const account = currentUser();
      if (account?.id !== user.id || account.role !== "teacher") { renderDashboard(); return; }
      q.createdAt = new Date().toISOString();
      if (!AppStore.addQuestion(q)) {
        showError("Não foi possível salvar. Verifique o espaço de armazenamento do navegador.");
        return;
      }
      notify("Questão cadastrada.");
      renderTeacher(account);
    };
    document.querySelectorAll("[data-edit-question]").forEach(button => button.onclick = () => {
      const question = AppStore.questions().find(item => item.id === button.dataset.editQuestion);
      if (question) openQuestionEditor(user, question, button);
    });
    document.querySelectorAll("[data-deactivate-question]").forEach(button => button.onclick = () => { const q = AppStore.questions().find(item => item.id === button.dataset.deactivateQuestion); if (!q || !window.confirm("Desativar esta questão? O histórico dos estudantes será preservado.")) return; AppStore.deactivateQuestion(q.id); renderTeacher(currentUser()); notify("Questão desativada."); });
    document.querySelectorAll("[data-reactivate-question]").forEach(button => button.onclick = () => { const q = AppStore.questions().find(item => item.id === button.dataset.reactivateQuestion); if (!q) return; if (!AppStore.updateQuestion(q.id, { active: true })) { notify("Não foi possível reativar a questão."); return; } renderTeacher(currentUser()); notify("Questão reativada."); });
    $("#student-search").oninput = e => { const term = e.target.value.trim().toLocaleLowerCase("pt-BR"); document.querySelectorAll("[data-student-row]").forEach(row => { row.hidden = !row.textContent.toLocaleLowerCase("pt-BR").includes(term); }); };
    document.querySelectorAll("[data-grade]").forEach(button => button.onclick = () => { const correct = button.dataset.correct === "true"; const feedback = $("#teacher-feedback-" + button.dataset.grade)?.value.trim() || ""; AppStore.updateAnswer(button.dataset.grade, { status: "graded", correct, teacherFeedback: feedback, gradedBy: user.id, gradedAt: new Date().toISOString() }); renderTeacher(currentUser()); notify("Resposta corrigida e devolutiva registrada."); });
    document.querySelectorAll("[data-student-results]").forEach(button => button.onclick = () => renderStudentResults(user, button.dataset.studentResults));
  }

  return renderTeacher;
})();
