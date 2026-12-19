(function () {
  window.MRUGame = window.MRUGame || {};

  /**
   * Envio silencioso direto para o /formResponse do Google Forms
   * (sem abrir o formulário para o aluno) + Código Verificador antifraude.
   *
   * Como configurar em 1 minuto:
   * 1. Crie um Google Forms com 6 perguntas de Resposta Curta na ordem:
   *    1) Nome do Aluno
   *    2) Turma
   *    3) Pontuação
   *    4) Desafios Concluídos
   *    5) Detalhes da Exploração
   *    6) Código Verificador
   *    (Em Configurações -> Respostas, deixe "Limitar a 1 resposta" DESATIVADO.)
   * 2. Clique nos 3 pontinhos (⋮) -> "Preencher formulário automaticamente",
   *    preencha os 6 campos com qualquer texto e copie o link gerado.
   * 3. Abra configurar-professor.html, cole o link e clique em "Extrair IDs Automaticamente".
   * 4. Substitua o objeto GOOGLE_FORMS_CONFIG abaixo pelo bloco gerado!
   */
  const GOOGLE_FORMS_CONFIG = {
    // Opcional: URL de Web App do Google Apps Script (se preenchido, grava direto no Sheets)
    sheetsWebAppUrl: '',

    // Modo Ativo: Envio silencioso para /formResponse -> grava direto na planilha vinculada ao Forms
    formBaseUrl: 'https://docs.google.com/forms/d/e/1FAIpQLScYdoEwOp4ZVdyh4S3-x996-DhqlOT7gESj6VT1jc2bD53TgQ/viewform',

    // Códigos entry.XXXXXXX mapeados para cada uma das 6 perguntas do formulário
    entries: {
      name: 'entry.1281003955',
      turma: 'entry.1934163727',
      score: 'entry.962082160',
      challenges: 'entry.1820542400',
      details: 'entry.237507335',
      verificationCode: 'entry.1995871397'
    }
  };

  // Chave exclusiva deste jogo para gerar o código verificador antifraude (MRU-XXXX-XXXX)
  const VERIFY_SALT = 'FISICA-MRU-ESPACIAL-2026';

  function isDirectSheetsConfigured() {
    return (
      Boolean(GOOGLE_FORMS_CONFIG.sheetsWebAppUrl) &&
      GOOGLE_FORMS_CONFIG.sheetsWebAppUrl.startsWith('https://script.google.com/')
    );
  }

  function isGoogleFormsConfigured() {
    return (
      Boolean(GOOGLE_FORMS_CONFIG.formBaseUrl) &&
      !GOOGLE_FORMS_CONFIG.formBaseUrl.includes('SEU_FORM_ID_AQUI') &&
      GOOGLE_FORMS_CONFIG.formBaseUrl.includes('docs.google.com/forms')
    );
  }

  function isSubmissionConfigured() {
    return isDirectSheetsConfigured() || isGoogleFormsConfigured();
  }

  function normalizeText(str) {
    return String(str || '')
      .trim()
      .toUpperCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/\s+/g, ' ');
  }

  /**
   * Gera um código verificador determinístico (formato MRU-XXXX-XXXX) vinculado a:
   * Nome + Turma + Pontuação + Desafios Concluídos.
   */
  function generateVerificationCode({ name, turma, score, challengesText }) {
    const payload = [
      VERIFY_SALT,
      normalizeText(name),
      normalizeText(turma),
      String(Math.round(Number(score) || 0)),
      normalizeText(challengesText)
    ].join('|');

    let h1 = 0x811c9dc5;
    let h2 = 0x9e3779b1;
    for (let i = 0; i < payload.length; i++) {
      const c = payload.charCodeAt(i);
      h1 ^= c;
      h1 = Math.imul(h1, 0x01000193) >>> 0;
      h2 ^= c + i * 31;
      h2 = Math.imul(h2, 0x85ebca6b) >>> 0;
    }

    const part1 = ((h1 >>> 16) ^ (h1 & 0xffff)).toString(16).toUpperCase().padStart(4, '0');
    const part2 = ((h2 >>> 16) ^ (h2 & 0xffff)).toString(16).toUpperCase().padStart(4, '0');
    return `MRU-${part1}-${part2}`;
  }

  function formatDuration(seconds) {
    const s = Math.max(0, Math.floor(seconds || 0));
    const hrs = Math.floor(s / 3600);
    const mins = Math.floor((s % 3600) / 60);
    const rem = s % 60;
    if (hrs > 0) {
      return `${hrs}h ${String(mins).padStart(2, '0')}min ${String(rem).padStart(2, '0')}s`;
    }
    return `${mins}min ${String(rem).padStart(2, '0')}s`;
  }

  function formatTimerClock(seconds) {
    const s = Math.max(0, Math.floor(seconds || 0));
    const hrs = Math.floor(s / 3600);
    const mins = Math.floor((s % 3600) / 60);
    const rem = s % 60;
    if (hrs > 0) {
      return `${hrs}:${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
    }
    return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  }

  function formatTimeOfDay(date) {
    if (!(date instanceof Date)) return '';
    return date.toLocaleTimeString('pt-BR', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
  }

  /**
   * Cronômetro real da atividade (inicia na inclusão de Nome + Turma e congela
   * automaticamente no instante em que todos os desafios são finalizados).
   * Usa relógio monotônico (performance.now) + horário real (Date), garantindo
   * precisão mesmo que o aluno alterne abas ou abra o Caderno/Laboratório.
   */
  class ActivityTimer {
    constructor() {
      this.reset();
    }

    reset() {
      this.startedPerf = null;
      this.finishedPerf = null;
      this.startedAt = null;
      this.finishedAt = null;
      this.startedClock = '';
      this.finishedClock = '';
      this.frozenSeconds = null;
      this.running = false;
    }

    start() {
      this.startedAt = new Date();
      this.startedPerf = typeof performance !== 'undefined' ? performance.now() : Date.now();
      this.startedClock = formatTimeOfDay(this.startedAt);
      this.finishedAt = null;
      this.finishedPerf = null;
      this.finishedClock = '';
      this.frozenSeconds = null;
      this.running = true;
      return this.getSnapshot();
    }

    finish() {
      if (this.frozenSeconds !== null) {
        return this.getSnapshot();
      }
      this.finishedAt = new Date();
      this.finishedPerf = typeof performance !== 'undefined' ? performance.now() : Date.now();
      this.finishedClock = formatTimeOfDay(this.finishedAt);
      this.frozenSeconds = this.startedPerf !== null
        ? Math.max(1, (this.finishedPerf - this.startedPerf) / 1000)
        : 0;
      this.running = false;
      return this.getSnapshot();
    }

    getElapsedSeconds() {
      if (this.frozenSeconds !== null) {
        return this.frozenSeconds;
      }
      if (this.startedPerf === null) {
        return 0;
      }
      const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
      return Math.max(0, (now - this.startedPerf) / 1000);
    }

    getSnapshot() {
      const elapsedSeconds = this.getElapsedSeconds();
      const finished = this.frozenSeconds !== null;
      return {
        elapsedSeconds,
        formattedClock: formatTimerClock(elapsedSeconds),
        formattedDuration: formatDuration(elapsedSeconds),
        startedClock: this.startedClock,
        finishedClock: this.finishedClock,
        windowText: this.startedClock && this.finishedClock
          ? `${this.startedClock} → ${this.finishedClock}`
          : this.startedClock
            ? `Início: ${this.startedClock}`
            : '',
        running: this.running,
        finished
      };
    }
  }

  function buildSubmissionPayload({
    studentName,
    studentClass,
    score,
    completedCount,
    totalChallenges,
    readPlaquesCount,
    totalPlaques,
    labRunsCount,
    wrongAttempts,
    elapsedSeconds,
    startedClock,
    finishedClock
  }) {
    const challengesText = `${completedCount}/${totalChallenges}`;
    const totalSecInt = Math.max(0, Math.round(elapsedSeconds || 0));
    const durationText = formatDuration(totalSecInt);
    const windowText =
      startedClock && finishedClock
        ? `${startedClock} → ${finishedClock}`
        : startedClock
          ? `Início: ${startedClock}`
          : '';
    const durationDetail = windowText
      ? `${durationText} (${totalSecInt}s | ${windowText})`
      : `${durationText} (${totalSecInt}s)`;

    const detailsText = `Duração: ${durationDetail} | Placas: ${readPlaquesCount}/${totalPlaques} | Experimentos no Lab: ${labRunsCount} | Tentativas extras: ${wrongAttempts}`;

    const verificationCode = generateVerificationCode({
      name: studentName,
      turma: studentClass,
      score,
      challengesText
    });

    const plainSummary = [
      `🛸 Expedição Espacial – Movimento Retilíneo Uniforme (MRU)`,
      `Aluno: ${studentName}`,
      `Turma: ${studentClass}`,
      `Pontuação: ${score} pontos`,
      `Desafios concluídos: ${challengesText}`,
      `Duração da atividade: ${durationDetail}`,
      `Detalhes: ${detailsText}`,
      `Código Verificador: ${verificationCode}`
    ].join('\n');

    return {
      studentName,
      studentClass,
      score,
      challengesText,
      detailsText,
      durationText,
      durationWindowText: windowText,
      totalSeconds: totalSecInt,
      verificationCode,
      plainSummary,
      isConfigured: isSubmissionConfigured()
    };
  }

  /**
   * Envia os dados silenciosamente em segundo plano direto para o /formResponse
   * do Google Forms (sem abrir o formulário nem redirecionar o aluno).
   */
  async function submitResultDirectly(payload) {
    // Modo 1 (opcional): Google Apps Script direto no Google Sheets
    if (isDirectSheetsConfigured()) {
      const res = await fetch(GOOGLE_FORMS_CONFIG.sheetsWebAppUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({
          studentName: payload.studentName,
          studentClass: payload.studentClass,
          score: payload.score,
          challengesText: payload.challengesText,
          detailsText: payload.detailsText,
          verificationCode: payload.verificationCode
        })
      });

      if (!res.ok) {
        throw new Error(`Falha ao gravar na planilha (HTTP ${res.status}).`);
      }

      try {
        const json = await res.json();
        if (json && json.ok === false) {
          throw new Error(json.error || 'Erro retornado pelo Apps Script.');
        }
      } catch (err) {
        if (err instanceof Error && err.message.includes('Apps Script')) throw err;
      }

      return { mode: 'sheets-script', ok: true };
    }

    // Modo 2 (padrão): POST silencioso em segundo plano para /formResponse do Google Forms
    if (isGoogleFormsConfigured()) {
      const endpoint = GOOGLE_FORMS_CONFIG.formBaseUrl.replace(
        /\/viewform(\?.*)?$/,
        '/formResponse'
      );
      const body = new URLSearchParams();
      const e = GOOGLE_FORMS_CONFIG.entries;
      if (e.name) body.append(e.name, payload.studentName);
      if (e.turma) body.append(e.turma, payload.studentClass);
      if (e.score) body.append(e.score, String(payload.score));
      if (e.challenges) body.append(e.challenges, payload.challengesText);
      if (e.details) body.append(e.details, payload.detailsText);
      if (e.verificationCode) body.append(e.verificationCode, payload.verificationCode);
      body.append('submit', 'Submit');

      await fetch(endpoint, {
        method: 'POST',
        mode: 'no-cors',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8'
        },
        body: body.toString()
      });

      return { mode: 'forms-background', ok: true };
    }

    throw new Error('Google Forms ainda não configurado em js/forms.js.');
  }

  window.MRUGame.FORMS = {
    GOOGLE_FORMS_CONFIG,
    ActivityTimer,
    isDirectSheetsConfigured,
    isGoogleFormsConfigured,
    isSubmissionConfigured,
    generateVerificationCode,
    formatDuration,
    formatTimerClock,
    formatTimeOfDay,
    buildSubmissionPayload,
    submitResultDirectly
  };
})();
