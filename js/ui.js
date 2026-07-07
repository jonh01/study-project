(function (global) {
  const UI = {};
  const Utils = global.StudyApp?.Utils || {};

  UI.setStatus = function (message, type) {
    const element = document.getElementById("status-message");
    if (!element) {
      return;
    }

    element.textContent = message;
    element.className = `status-message ${type || "info"}`;
  };

  UI.populateFilters = function (questions, knowledge) {
    const categorySelect = document.getElementById("filter-category");
    const subcategorySelect = document.getElementById("filter-subcategory");
    const difficultySelect = document.getElementById("filter-difficulty");

    const categories = Array.from(new Set(questions.map((question) => question.categoria).filter(Boolean)));
    const subcategories = Array.from(new Set(questions.map((question) => question.subcategoria).filter(Boolean)));
    const difficulties = Array.from(new Set(questions.map((question) => question.dificuldade).filter(Boolean)));

    function renderOptions(select, values) {
      const options = [""].concat(values);
      select.innerHTML = options
        .map((value) => `<option value="${Utils.escapeHtml(value)}">${value ? Utils.escapeHtml(value) : "Todas"}</option>`)
        .join("");
    }

    renderOptions(categorySelect, categories);
    renderOptions(subcategorySelect, subcategories);
    renderOptions(difficultySelect, difficulties);

    if (knowledge.length) {
      UI.setStatus(`Dados carregados: ${questions.length} perguntas e ${knowledge.length} conhecimentos.`, "success");
    }
  };

  UI.renderQuestion = function (session, knowledgeById) {
    const quizArea = document.getElementById("quiz-area");
    const current = session.questions[session.currentIndex];
    const total = session.questions.length;

    if (!current) {
      document.getElementById("quiz-progress").innerHTML = `
        <span>Sem perguntas</span>
        <span>Acertos ${session.correct} • Erros ${session.wrong}</span>
      `;
      quizArea.innerHTML = `
        <div class="question-card">
          <h3>Nenhuma pergunta encontrada</h3>
          <p>Ajuste os filtros ou importe outro arquivo CSV para continuar.</p>
        </div>
      `;
      return;
    }

    const currentNumber = session.currentIndex + 1;

    document.getElementById("quiz-progress").innerHTML = `
      <span>Questão ${currentNumber} de ${total}</span>
      <span>Acertos ${session.correct} • Erros ${session.wrong}</span>
    `;

    const knowledge = knowledgeById[current.dicaId] || null;
    quizArea.innerHTML = `
      <div class="question-card">
        <div class="question-meta">${Utils.escapeHtml(current.categoria)} • ${Utils.escapeHtml(current.subcategoria)} • ${Utils.escapeHtml(current.dificuldade)}</div>
        <h3>${Utils.escapeHtml(current.pergunta)}</h3>
        <div class="options">
          ${current.alternativas
            .map((option, index) => `<button class="option" data-index="${index}" type="button">${Utils.escapeHtml(option)}</button>`)
            .join("")}
        </div>
        ${knowledge ? `<button class="hint-button" type="button" data-action="show-hint">Ver dica</button>` : ""}
        ${knowledge ? `<div class="knowledge-box hidden" data-hint-box><strong>Dica:</strong><br>${Utils.escapeHtml(knowledge.conteudo)}</div>` : ""}
      </div>
    `;
  };

  UI.renderFeedback = function (session, result, knowledgeById) {
    const current = result.current;
    const quizArea = document.getElementById("quiz-area");

    if (!current) {
      quizArea.innerHTML = `
        <div class="question-card">
          <h3>Nenhuma pergunta disponível</h3>
          <p>Volte e ajuste os filtros para continuar.</p>
        </div>
      `;
      return;
    }

    const knowledge = knowledgeById[current.dicaId] || null;

    quizArea.innerHTML = `
      <div class="question-card">
        <div class="question-meta">${Utils.escapeHtml(current.categoria)} • ${Utils.escapeHtml(current.subcategoria)} • ${Utils.escapeHtml(current.dificuldade)}</div>
        <h3>${Utils.escapeHtml(current.pergunta)}</h3>
        <div class="options">
          ${current.alternativas
            .map((option, index) => {
              const isCorrect = index === current.respostaCorreta;
              const isSelected = index === result.answerIndex;
              let classes = "option";
              if (isCorrect) {
                classes += " correct";
              }
              if (isSelected && !isCorrect) {
                classes += " wrong";
              }
              return `<button class="${classes}" type="button" disabled>${Utils.escapeHtml(option)}</button>`;
            })
            .join("")}
        </div>
        <div class="feedback ${result.isCorrect ? "correct" : "wrong"}">
          <strong>${result.isCorrect ? "Resposta correta ✔" : "Resposta incorreta ✖"}</strong>
          <p>${Utils.escapeHtml(current.explicacao || "")}</p>
        </div>
        ${knowledge ? `<div class="knowledge-box hidden" data-hint-box><strong>Dica:</strong><br>${Utils.escapeHtml(knowledge.conteudo)}</div>` : ""}
        ${knowledge ? `<button class="hint-button" type="button" data-action="show-hint">Ver dica</button>` : ""}
        <button id="next-question" type="button">Próxima</button>
      </div>
    `;
  };

  UI.renderResults = function (summary, session) {
    const resultsSection = document.getElementById("results-section");
    const quizSection = document.getElementById("quiz-section");
    const configCard = document.getElementById("config-card");
    quizSection.classList.add("hidden");
    resultsSection.classList.remove("hidden");
    configCard.classList.add("hidden");

    resultsSection.innerHTML = `
      <h2>Resumo do quiz</h2>
      <div class="results-grid">
        <div class="result-pill"><strong>${summary.correct}</strong><br>Acertos</div>
        <div class="result-pill"><strong>${summary.wrong}</strong><br>Erros</div>
        <div class="result-pill"><strong>${summary.percent}%</strong><br>Percentual</div>
      </div>
      <p><strong>Tempo gasto:</strong> ${summary.timeSpent}</p>
      <h3>Perguntas revisadas</h3>
      <ul>
        ${session.answered
          .map((item) => `<li>${Utils.escapeHtml(item.question.pergunta)} — ${item.isCorrect ? "correta" : "incorreta"}</li>`)
          .join("")}
      </ul>
      <button id="restart-quiz" type="button">Voltar à configuração</button>
    `;
  };

  UI.updateStats = function (stats) {
    document.getElementById("stats-quizzes").textContent = stats.quizzes;
    document.getElementById("stats-correct").textContent = stats.correct;
    document.getElementById("stats-wrong").textContent = stats.wrong;
  };

  global.StudyApp = global.StudyApp || {};
  global.StudyApp.UI = UI;
})(window);
