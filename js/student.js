const renderStudent = (() => {
  const { $, esc, field, materialLinks, notify, shell, showError } = ConectaEletron;

  function studentAnswers(user) { return AppStore.answers().filter(a => a.studentId === user.id); }

  function summarizePerformance(answers) {
    const summary = { correct: 0, incorrect: 0, pending: 0 };
    for (const answer of answers) {
      if (answer.status === "pending") summary.pending++;
      if (answer.status === "graded" && answer.correct === true) summary.correct++;
      if (answer.status === "graded" && answer.correct === false) summary.incorrect++;
    }
    const graded = summary.correct + summary.incorrect;
    return { ...summary, rate: graded ? Math.round(100 * summary.correct / graded) + "%" : "—" };
  }

  function studentPerformance(answers, areas) {
    const total = summarizePerformance(answers);
    const cards = [
      ["Aproveitamento geral", total.rate],
      ["Acertos", total.correct],
      ["Erros", total.incorrect],
      ["Aguardando correção", total.pending]
    ];
    const areaRows = areas.map(([area]) => {
      const results = summarizePerformance(answers.filter(answer => answer.area === area));
      return `<tr><th scope="row">${esc(area)}</th><td>${results.correct}</td><td>${results.incorrect}</td><td>${results.pending}</td><td>${results.rate}</td></tr>`;
    }).join("");
    return `
      <h2>Meu desempenho</h2>
      <div class="grid-cards student-stats">${cards.map(([label, value]) => `<div class="stat-card"><small>${label}</small><strong>${value}</strong></div>`).join("")}</div>
      <p class="muted-note">O aproveitamento é calculado sobre as respostas corrigidas. O traço indica que ainda não há correções.</p>
      <h3>Desempenho por área</h3>
      <div class="table-wrap"><table class="student-performance-table">
        <thead><tr><th scope="col">Área</th><th scope="col">Acertos</th><th scope="col">Erros</th><th scope="col">Pendentes</th><th scope="col">Aproveitamento</th></tr></thead>
        <tbody>${areaRows}</tbody>
      </table></div>`;
  }

  function renderStudent(user) {
    const areas = AppStore.areas();
    const answers = studentAnswers(user);
    const cards = areas.map((a, i) => { const qs = AppStore.questions().filter(q => q.area === a[0] && q.active !== false), done = answers.filter(x => x.area === a[0] && qs.some(q => q.id === x.questionId)).length, pct = qs.length ? Math.round(done / qs.length * 100) : 0; return `<button class="area-card" type="button" data-area="${i}"><span>ÁREA ${String(i + 1).padStart(2, "0")}</span><strong>${a[0]}</strong><span>${a[1]}</span><span class="muted-note">${done} de ${qs.length} questões respondidas · ${pct}%</span><span class="progress-track" role="progressbar" aria-label="Progresso em ${esc(a[0])}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}"><span style="width:${pct}%"></span></span></button>`; }).join("");
    const activeQuestions = AppStore.questions().filter(q => q.active !== false).length, completed = answers.length, pending = answers.filter(a => a.status === "pending").length, graded = answers.filter(a => a.status === "graded").length;
    const resultRows = answers.map(a => { const q = AppStore.questions().find(x => x.id === a.questionId); const material = a.status === "graded" && a.correct === false ? materialLinks(q) || esc(q?.material) : ""; return `<tr><td>${esc(a.area)}</td><td>${esc(a.questionPrompt || q?.prompt || "Questão indisponível")}</td><td>${a.status === "pending" ? "Aguardando correção" : a.correct ? "Correta" : "Incorreta"}</td><td>${a.status === "pending" ? "—" : esc(a.teacherFeedback || "Sem comentário do professor")}</td><td>${material || "—"}</td></tr>`; }).join("");
    shell(user, `<div class="welcome"><div><h1>Olá, ${esc(user.name.split(" ")[0])}!</h1><p>A Eletrônica está presente na comunicação, na indústria e em equipamentos do cotidiano. Praticar situações reais ajuda a desenvolver habilidades de diagnóstico e projeto.</p></div></div>
      <div class="grid-cards student-stats"><div class="stat-card"><small>Questões respondidas</small><strong>${completed}</strong></div><div class="stat-card"><small>Questões disponíveis</small><strong>${activeQuestions}</strong></div><div class="stat-card"><small>Aguardando correção</small><strong>${pending}</strong></div><div class="stat-card"><small>Corrigidas</small><strong>${graded}</strong></div></div>
      <div class="notice">Responda às questões em sequência. Depois de enviar uma resposta, não será possível retornar à questão anterior.</div>
      <section class="panel" id="student-areas"><h2>Áreas de conhecimento e progresso</h2><div class="area-grid">${cards}</div></section>
      <section class="panel" id="student-results">${studentPerformance(answers, areas)}<h3>Histórico de respostas</h3><div class="table-wrap"><table><thead><tr><th>Área</th><th>Questão</th><th>Resultado</th><th>Devolutiva</th><th>Material formativo</th></tr></thead><tbody>${resultRows || '<tr><td colspan="5">Você ainda não respondeu questões.</td></tr>'}</tbody></table></div></section>`);
    document.querySelectorAll("[data-area]").forEach(b => b.onclick = () => renderAreaIntro(user, areas[Number(b.dataset.area)]));
  }
  function renderAreaIntro(user, [area, description]) {
    shell(user, `<section class="panel"><h1>${esc(area)}</h1><p>${esc(description)}</p><div class="section-actions"><button class="btn btn-secondary" id="start-questions" type="button">Iniciar questões</button><button class="btn btn-outline" id="areas" type="button">Voltar às áreas</button></div></section>`);
    $("#start-questions").onclick = () => startArea(user, area);
    $("#areas").onclick = () => renderStudent(user);
  }
  function startArea(user, area) {
    const qs = AppStore.questions().filter(q => q.area === area && q.active !== false);
    const done = studentAnswers(user).map(a => a.questionId);
    const next = qs.find(q => !done.includes(q.id));
    if (!next) {
      shell(user, `<section class="panel"><h1>${qs.length ? "Área concluída" : "Nenhuma questão disponível"}</h1><p>${esc(area)}</p><div class="section-actions"><button class="btn btn-secondary" id="areas" type="button">Voltar às áreas</button><button class="btn btn-outline" data-destination="student-results" type="button">Ver resultados</button></div></section>`);
      $("#areas").onclick = () => renderStudent(user);
      return;
    }
    renderQuestion(user, area, qs, next);
  }
  function renderQuestion(user, area, questions, q) {
    const count = studentAnswers(user).filter(a => a.area === area && questions.some(item => item.id === a.questionId)).length + 1;
    const options = q.type === "objective" ? (q.options || []).map((o, i) => `<label class="option-row"><input type="radio" name="answer" value="${i}" required><span>${String.fromCharCode(65 + i)}. ${esc(o)}</span></label>`).join("") : `<div class="field"><label for="written-answer">Sua resposta</label><textarea id="written-answer" rows="6" required placeholder="Escreva sua resposta..."></textarea></div>`;
    shell(user, `<div class="welcome"><div><h1>${esc(area)}</h1><p>Questão ${count} de ${questions.length}</p></div><button class="btn btn-outline" id="back-area" type="button">Voltar às áreas</button></div>
      <section class="panel"><div class="notice">Atenção: ao enviar, sua resposta será registrada e esta questão não poderá ser respondida novamente.</div><h2>${esc(q.prompt)}</h2><form id="answer-form">${options}<div id="form-error" class="error" role="alert"></div><button class="btn btn-primary" type="submit">Enviar resposta</button></form></section>`);
    $("#back-area").onclick = () => renderStudent(user);
    $("#answer-form").onsubmit = e => {
      e.preventDefault(); let response; if (q.type === "objective") { const selected = $('input[name="answer"]:checked'); if (!selected) { showError("Selecione uma alternativa."); return; } response = Number(selected.value); } else { response = $("#written-answer").value.trim(); if (!response) { showError("Escreva sua resposta antes de enviar.", ["written-answer"]); return; } }
      if (studentAnswers(user).some(a => a.questionId === q.id)) { notify("Esta questão já foi respondida."); renderStudent(user); return; }
      const answer = { id: crypto.randomUUID(), questionId: q.id, questionPrompt: q.prompt, questionType: q.type, questionOptions: q.options ? [...q.options] : null, questionAnswerModel: q.answerModel || null, studentId: user.id, studentName: user.name, area, response, status: q.type === "objective" ? "graded" : "pending", correct: q.type === "objective" ? response === Number(q.correctIndex) : null, createdAt: new Date().toISOString() };
      AppStore.addAnswer(answer);
      if (q.type === "objective") renderObjectiveFeedback(user, area, questions, q, answer); else renderWrittenFeedback(user, area);
    };
  }
  function renderObjectiveFeedback(user, area, questions, q, answer) {
    const feedback = q.feedback || "Revise o conteúdo desta questão e tente aplicar o conceito em outros exemplos.";
    const chosen = q.options?.[Number(answer.response)] || "Alternativa não encontrada";
    const correct = q.options?.[Number(q.correctIndex)] || "Alternativa não encontrada";
    const support = materialLinks(q) || esc(q.material);
    const material = !answer.correct && support ? `<div class="notice"><strong>Material para estudar</strong>${support}</div>` : "";
    shell(user, `<section class="panel"><h1>${answer.correct ? "Resposta correta!" : "Resposta incorreta"}</h1><p><strong>Sua resposta:</strong> ${esc(chosen)}</p>${answer.correct ? "" : `<p><strong>Alternativa correta:</strong> ${esc(correct)}</p>`}<p>${esc(feedback)}</p>${material}<button class="btn btn-primary" id="continue" type="button">Continuar</button></section>`);
    $("#continue").onclick = () => startArea(user, area);
  }
  function renderWrittenFeedback(user, area) {
    shell(user, `<section class="panel"><h1>Resposta enviada</h1><p>Sua resposta dissertativa foi encaminhada ao professor para correção. O resultado aparecerá no seu histórico.</p><button class="btn btn-primary" id="continue" type="button">Continuar nesta área</button><button class="btn btn-outline" id="areas" type="button">Voltar às áreas</button></section>`);
    $("#continue").onclick = () => startArea(user, area); $("#areas").onclick = () => renderStudent(user);
  }

  return renderStudent;
})();
