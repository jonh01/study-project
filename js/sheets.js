(function (global) {
  const Sheets = {};
  const Utils = global.StudyApp?.Utils || {};

  const sampleQuestionsCsv = `id,categoria,subcategoria,dificuldade,pergunta,alternativa_a,alternativa_b,alternativa_c,alternativa_d,alternativa_e,resposta_correta,explicacao,dica_id,status
1,Programação,JavaScript,Facil,O que é o comando console.log?,Exibe mensagens no console,Cria uma função,Define uma variável,Apaga um elemento,Inicia um loop,1,"console.log() é usado para exibir mensagens no console do navegador ou do Node.js.",1,ativo
2,Programação,HTML,Media,O que significa a tag <img>?,Insere uma imagem na página,Inicia um vídeo,Cria um botão,Define um formulário,Cria um link,1,"A tag <img> é usada para adicionar imagens ao conteúdo HTML.",2,ativo
3,Estudos,Memorização,Facil,Qual é o principal objetivo de fazer resumos?,Organizar e reforçar o conhecimento,Esconder informações,Substituir aulas,Gerar arquivos,Imprimir páginas,1,"Resumos ajudam a consolidar informações e revisar rapidamente.",3,ativo
4,Programação,CSS,Media,Qual propriedade altera a cor do texto?,color,background,font-size,margin,padding,1,"A propriedade color define a cor do texto em CSS.",4,ativo
5,Design,UX,Media,Qual é uma boa prática de usabilidade?,Manter navegação clara e intuitiva,Adicionar muitos pop-ups,Esconder opções,Usar cores aleatórias,Ignorar acessibilidade,1,"Interfaces claras e previsíveis melhoram a experiência do usuário.",5,ativo`;

  const sampleKnowledgeCsv = `id,categoria,subcategoria,titulo,conteudo,fonte,tags
1,Programação,JavaScript,console.log,"console.log() é usado para imprimir valores no console durante o desenvolvimento e depuração.",MDN Web Docs,dev,javascript
2,Programação,HTML,Tag img,"A tag <img> é utilizada para incorporar imagens em páginas HTML, geralmente com o atributo src.",MDN Web Docs,html,imagem
3,Estudos,Memorização,Resumo eficiente,"Resumir com palavras-chave e revisar frequentemente ajuda a fixar o aprendizado.",,estudo,memorização
4,Programação,CSS,Propriedade color,"A propriedade color altera a cor do texto e pode receber valores como nomes, hexadecimais ou rgb.",MDN Web Docs,css,estilo
5,Design,UX,Usabilidade,"Uma navegação consistente, textos claros e feedback visual melhoram a usabilidade.",Nielsen Norman Group,ux,design`;

  async function fetchCsv(source, fallback) {
    if (!source) {
      return fallback;
    }

    if (typeof source === "string" && /^https?:\/\//i.test(source)) {
      try {
        const response = await fetch(source);
        if (!response.ok) {
          throw new Error(`Falha ao carregar CSV (${response.status})`);
        }
        const text = await response.text();
        return text && text.trim() ? text : fallback;
      } catch (error) {
        console.warn("Não foi possível carregar o CSV remoto. Usando dados de exemplo.", error);
        return fallback;
      }
    }

    return typeof source === "string" && source.trim() ? source : fallback;
  }

  function normalizeCorrectAnswer(value) {
    if (value === null || value === undefined || value === "") {
      return 0;
    }

    const normalized = String(value).trim().toUpperCase();
    const map = {
      A: 0,
      B: 1,
      C: 2,
      D: 3,
      E: 4,
    };

    if (map[normalized] !== undefined) {
      return map[normalized];
    }

    const numericValue = Number(normalized);
    return Number.isNaN(numericValue) ? 0 : Math.max(0, numericValue - 1);
  }

  function buildQuestions(rows) {
    return rows
      .filter((row) => {
        const status = String(row.status || "").trim().toLowerCase();
        return !status || status === "ativo" || status === "true" || status === "1" || status === "yes";
      })
      .map((row, index) => ({
        id: row.id || String(index + 1),
        categoria: row.categoria || "Geral",
        subcategoria: row.subcategoria || "Geral",
        dificuldade: row.dificuldade || "Média",
        pergunta: row.pergunta || "Sem pergunta",
        alternativas: [
          row.alternativa_a || "",
          row.alternativa_b || "",
          row.alternativa_c || "",
          row.alternativa_d || "",
          row.alternativa_e || "",
        ].filter(Boolean),
        respostaCorreta: normalizeCorrectAnswer(row.resposta_correta || row.resposta || row.resposta_correta_letter || row.correct_answer),
        explicacao: row.explicacao || "",
        dicaId: row.dica_id || row.dicaid || "",
        tags: row.tags || "",
        status: row.status || "ativo",
      }));
  }

  function buildKnowledge(rows) {
    return rows.map((row) => ({
      id: row.id || "",
      categoria: row.categoria || "Geral",
      subcategoria: row.subcategoria || "Geral",
      titulo: row.titulo || "Sem título",
      conteudo: row.conteudo || "",
      fonte: row.fonte || "",
      tags: row.tags || "",
    }));
  }

  Sheets.loadSpreadsheetData = async function (questionCsvUrl, knowledgeCsvUrl) {
    const questionsText = await fetchCsv(questionCsvUrl, sampleQuestionsCsv);
    const knowledgeText = await fetchCsv(knowledgeCsvUrl, sampleKnowledgeCsv);

    const questionRows = Utils.parseCsv(questionsText);
    const knowledgeRows = Utils.parseCsv(knowledgeText);

    const questionHeaders = {
      id: ["id"],
      categoria: ["categoria", "category", "tema"],
      subcategoria: ["subcategoria", "subcategory", "subtema"],
      dificuldade: ["dificuldade", "difficulty", "nivel"],
      pergunta: ["pergunta", "question", "enunciado"],
      alternativa_a: ["alternativa_a", "alternativa a", "alternativa1", "opcao_a", "opcao a", "a"],
      alternativa_b: ["alternativa_b", "alternativa b", "alternativa2", "opcao_b", "b"],
      alternativa_c: ["alternativa_c", "alternativa c", "alternativa3", "opcao_c", "c"],
      alternativa_d: ["alternativa_d", "alternativa d", "alternativa4", "opcao_d", "d"],
      alternativa_e: ["alternativa_e", "alternativa e", "alternativa5", "opcao_e", "e"],
      resposta_correta: ["resposta_correta", "resposta correta", "resposta", "correct_answer", "answer", "gabarito"],
      explicacao: ["explicacao", "explicação", "feedback"],
      dica_id: ["dica_id", "dica id", "dicaid"],
      tags: ["tags", "etiquetas"],
      status: ["status", "situacao", "ativo", "active", "is_active", "enabled"],
    };

    const knowledgeHeaders = {
      id: ["id"],
      categoria: ["categoria", "category", "tema"],
      subcategoria: ["subcategoria", "subcategory", "subtema"],
      titulo: ["titulo", "title"],
      conteudo: ["conteudo", "content", "resumo"],
      fonte: ["fonte", "source"],
      tags: ["tags", "etiquetas"],
    };

    const questions = Utils.toObjects(questionRows, questionHeaders).map((row) => ({
      ...row,
      respostaCorreta: normalizeCorrectAnswer(row.resposta_correta || row.resposta || row.resposta_correta_letter || row.correct_answer),
      alternativas: [
        row.alternativa_a || "",
        row.alternativa_b || "",
        row.alternativa_c || "",
        row.alternativa_d || "",
        row.alternativa_e || "",
      ].filter(Boolean),
    }));

    const knowledge = Utils.toObjects(knowledgeRows, knowledgeHeaders);

    return { questions: buildQuestions(questions), knowledge: buildKnowledge(knowledge) };
  };

  global.StudyApp = global.StudyApp || {};
  global.StudyApp.Sheets = Sheets;
})(window);
