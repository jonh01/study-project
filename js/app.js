(function (global) {
  const App = {};
  const Sheets = global.StudyApp.Sheets;
  const Quiz = global.StudyApp.Quiz;
  const UI = global.StudyApp.UI;
  const Storage = global.StudyApp.Storage;

  let state = {
    questions: [],
    knowledge: [],
    session: null,
    knowledgeById: {},
  };

  function buildKnowledgeIndex(knowledge) {
    return knowledge.reduce((acc, item) => {
      if (item.id) {
        acc[item.id] = item;
      }
      return acc;
    }, {});
  }

  function readCsvFile(file) {
    if (!file) {
      return Promise.resolve("");
    }

    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result || "");
      reader.onerror = () => reject(new Error("Não foi possível ler o arquivo CSV."));
      reader.readAsText(file);
    });
  }

  async function initialize() {
    const stats = Storage.loadStats();
    UI.updateStats(stats);

    const data = await Sheets.loadSpreadsheetData("", "");
    state.questions = data.questions || [];
    state.knowledge = data.knowledge || [];
    state.knowledgeById = buildKnowledgeIndex(state.knowledge);

    UI.populateFilters(state.questions, state.knowledge);
    UI.setStatus("Pronto para começar. Selecione os arquivos CSV e inicie o quiz.", "info");
  }

  async function startSession(event) {
    event.preventDefault();
    const form = document.getElementById("setup-form");
    const formData = new FormData(form);

    const filters = {
      category: formData.get("category") || "",
      subcategory: formData.get("subcategory") || "",
      difficulty: formData.get("difficulty") || "",
      quantity: formData.get("quantity") || 5,
      random: formData.get("random") === "on",
    };

    const questionFile = document.getElementById("csv-questions").files[0];
    const knowledgeFile = document.getElementById("csv-knowledge").files[0];

    UI.setStatus("Importando os arquivos CSV...", "info");

    try {
      const [questionCsvText, knowledgeCsvText] = await Promise.all([
        readCsvFile(questionFile),
        readCsvFile(knowledgeFile),
      ]);

      const data = await Sheets.loadSpreadsheetData(questionCsvText, knowledgeCsvText);
      state.questions = data.questions || [];
      state.knowledge = data.knowledge || [];
      state.knowledgeById = buildKnowledgeIndex(state.knowledge);
      UI.populateFilters(state.questions, state.knowledge);

      state.session = Quiz.createSession(state.questions, filters);
      document.getElementById("config-card").classList.add("hidden");
      document.getElementById("quiz-section").classList.remove("hidden");
      document.getElementById("results-section").classList.add("hidden");
      UI.renderQuestion(state.session, state.knowledgeById);

      if (!state.session.questions.length) {
        UI.setStatus("Nenhuma pergunta encontrada com os filtros selecionados.", "error");
      } else {
        UI.setStatus("Quiz iniciado. Responda cada questão para ver o feedback e o resumo.", "success");
      }
    } catch (error) {
      console.error(error);
      UI.setStatus("Não foi possível importar os arquivos. Tente novamente ou use os dados de exemplo.", "error");
    }
  }

  function handleRestart(event) {
    const button = event.target.closest("#restart-quiz");
    if (!button) {
      return;
    }

    state.session = null;
    document.getElementById("config-card").classList.remove("hidden");
    document.getElementById("quiz-section").classList.add("hidden");
    document.getElementById("results-section").classList.add("hidden");
    UI.setStatus("Pronto para começar. Selecione os arquivos CSV e inicie o quiz.", "info");
  }

  function handleAnswer(event) {
    const button = event.target.closest(".option");
    if (!button || !state.session || state.session.finished) {
      return;
    }

    if (!state.session.questions.length || state.session.currentIndex >= state.session.questions.length) {
      return;
    }

    const answerIndex = Number(button.dataset.index);
    const result = Quiz.answerCurrent(state.session, answerIndex);
    result.answerIndex = answerIndex;
    UI.renderFeedback(state.session, result, state.knowledgeById);
  }

  function handleHint(event) {
    const button = event.target.closest("[data-action='show-hint']");
    if (!button) {
      return;
    }

    const hintBox = button.parentElement.querySelector("[data-hint-box]");
    if (hintBox) {
      hintBox.classList.remove("hidden");
      button.remove();
    }
  }

  function handleNext(event) {
    const button = event.target.closest("#next-question");
    if (!button || !state.session || state.session.finished) {
      return;
    }

    if (!state.session.questions.length) {
      return;
    }

    const hasNext = Quiz.nextQuestion(state.session);
    if (hasNext) {
      UI.renderQuestion(state.session, state.knowledgeById);
      UI.setStatus("Próxima pergunta carregada.", "info");
    } else {
      const summary = Quiz.getSummary(state.session);
      const stats = Storage.loadStats();
      stats.quizzes += 1;
      stats.correct += summary.correct;
      stats.wrong += summary.wrong;
      Storage.saveStats(stats);
      UI.updateStats(stats);
      UI.renderResults(summary, state.session);
      UI.setStatus(`Quiz finalizado com ${summary.correct} acertos e ${summary.wrong} erros.`, "success");
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    document.getElementById("setup-form").addEventListener("submit", (event) => {
      startSession(event).catch((error) => {
        console.error(error);
        UI.setStatus("Erro ao carregar os dados. Tente novamente ou continue com os exemplos locais.", "error");
      });
    });
    document.getElementById("quiz-area").addEventListener("click", handleAnswer);
    document.getElementById("quiz-area").addEventListener("click", handleNext);
    document.getElementById("quiz-area").addEventListener("click", handleHint);
    document.getElementById("results-section").addEventListener("click", handleRestart);
    initialize().catch((error) => {
      console.error(error);
      UI.setStatus("Erro ao carregar os dados. Tente novamente ou continue com os exemplos locais.", "error");
    });
  });

  global.StudyApp = global.StudyApp || {};
  global.StudyApp.App = App;
})(window);
