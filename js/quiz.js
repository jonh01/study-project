(function (global) {
  const Quiz = {};

  Quiz.createSession = function (questions, filters) {
    let selected = [...questions];

    if (filters.category) {
      selected = selected.filter((question) => question.categoria === filters.category);
    }

    if (filters.subcategory) {
      selected = selected.filter((question) => question.subcategoria === filters.subcategory);
    }

    if (filters.difficulty) {
      selected = selected.filter((question) => question.dificuldade === filters.difficulty);
    }

    if (filters.random) {
      selected = global.StudyApp.Utils.shuffleArray(selected);
    } else {
      selected = global.StudyApp.Utils.shuffleArray(selected);
    }

    const limit = Number(filters.quantity || 5);
    selected = selected.slice(0, limit);

    return {
      questions: selected,
      currentIndex: 0,
      score: 0,
      correct: 0,
      wrong: 0,
      startedAt: Date.now(),
      answered: [],
      finished: false,
    };
  };

  Quiz.answerCurrent = function (session, answerIndex) {
    const current = session.questions[session.currentIndex];
    const isCorrect = answerIndex === current.respostaCorreta;

    session.answered.push({
      question: current,
      answerIndex,
      isCorrect,
    });

    if (isCorrect) {
      session.correct += 1;
      session.score += 1;
    } else {
      session.wrong += 1;
    }

    return { current, isCorrect };
  };

  Quiz.nextQuestion = function (session) {
    if (session.currentIndex < session.questions.length - 1) {
      session.currentIndex += 1;
      return true;
    }

    session.finished = true;
    return false;
  };

  Quiz.getSummary = function (session) {
    const total = session.questions.length;
    const percent = total ? Math.round((session.correct / total) * 100) : 0;
    return {
      total,
      correct: session.correct,
      wrong: session.wrong,
      percent,
      timeSpent: global.StudyApp.Utils.formatTime(Date.now() - session.startedAt),
    };
  };

  global.StudyApp = global.StudyApp || {};
  global.StudyApp.Quiz = Quiz;
})(window);
