(function (global) {
  const Storage = {};
  const STORAGE_KEY = "study-app-state";

  function readState() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
    } catch (error) {
      return {};
    }
  }

  function saveState(state) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }

  Storage.loadSettings = function () {
    const state = readState();
    return state.settings || {};
  };

  Storage.saveSettings = function (settings) {
    const state = readState();
    state.settings = settings;
    saveState(state);
  };

  Storage.loadStats = function () {
    const state = readState();
    return state.stats || { quizzes: 0, correct: 0, wrong: 0 };
  };

  Storage.saveStats = function (stats) {
    const state = readState();
    state.stats = stats;
    saveState(state);
  };

  global.StudyApp = global.StudyApp || {};
  global.StudyApp.Storage = Storage;
})(window);
