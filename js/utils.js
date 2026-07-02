(function (global) {
  const Utils = {};

  Utils.normalizeHeader = function (value) {
    return String(value || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/^_|_$/g, "");
  };

  Utils.parseCsv = function (text) {
    const rows = [];
    let row = [];
    let cell = "";
    let inQuotes = false;

    for (let i = 0; i < text.length; i += 1) {
      const char = text[i];
      const next = text[i + 1];

      if (char === '"') {
        if (inQuotes && next === '"') {
          cell += '"';
          i += 1;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (char === "," && !inQuotes) {
        row.push(cell);
        cell = "";
      } else if ((char === "\n" || char === "\r") && !inQuotes) {
        if (char === "\r" && next === "\n") {
          i += 1;
        }
        row.push(cell);
        if (row.some((value) => value !== "")) {
          rows.push(row);
        }
        row = [];
        cell = "";
      } else {
        cell += char;
      }
    }

    if (cell.length > 0 || row.length > 0) {
      row.push(cell);
      if (row.some((value) => value !== "")) {
        rows.push(row);
      }
    }

    return rows;
  };

  Utils.toObjects = function (rows, aliases) {
    if (!rows.length) {
      return [];
    }

    const headers = rows[0].map((header) => Utils.normalizeHeader(header));
    const dataRows = rows.slice(1);

    return dataRows
      .filter((row) => row.some((value) => value && String(value).trim()))
      .map((row) => {
        const record = {};
        Object.entries(aliases || {}).forEach(([fieldName, candidateHeaders]) => {
          const candidates = (Array.isArray(candidateHeaders) ? candidateHeaders : [candidateHeaders])
            .map((candidate) => Utils.normalizeHeader(candidate));
          const headerIndex = headers.findIndex((header) => candidates.includes(header));

          if (headerIndex >= 0) {
            const value = row[headerIndex] || "";
            record[fieldName] = value.trim();
          }
        });
        return record;
      });
  };

  Utils.shuffleArray = function (array) {
    const copy = [...array];
    for (let i = copy.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  };

  Utils.formatTime = function (ms) {
    const totalSeconds = Math.floor(ms / 1000);
    const minutes = String(Math.floor(totalSeconds / 60)).padStart(2, "0");
    const seconds = String(totalSeconds % 60).padStart(2, "0");
    return `${minutes}:${seconds}`;
  };

  Utils.escapeHtml = function (value) {
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/\"/g, "&quot;")
      .replace(/'/g, "&#39;");
  };

  global.StudyApp = global.StudyApp || {};
  global.StudyApp.Utils = Utils;
})(window);
