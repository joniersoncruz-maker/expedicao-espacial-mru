/**
 * Envio silencioso direto para o /formResponse do Google Forms (sem abrir o formulário para o aluno)
 * + Cronômetro Real de Atividade (ActivityTimer) + Código Verificador Antifraude (MRU-XXXX-XXXX).
 */

export const GOOGLE_FORMS_CONFIG = {
  // MODO 1 (Opcional): URL de Web App do Google Apps Script (se preenchido, grava direto no Sheets)
  sheetsWebAppUrl: '',

  // MODO 2 (Ativo): Envio silencioso para /formResponse -> grava direto na planilha vinculada ao Forms
  formBaseUrl:
    'https://docs.google.com/forms/d/e/1FAIpQLScYdoEwOp4ZVdyh4S3-x996-DhqlOT7gESj6VT1jc2bD53TgQ/viewform',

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

// Chave usada para gerar o código verificador exclusivo deste jogo (MRU-XXXX-XXXX)
const VERIFY_SALT = 'FISICA-MRU-ESPACIAL-2026';

export function isDirectSheetsConfigured() {
  return (
    Boolean(GOOGLE_FORMS_CONFIG.sheetsWebAppUrl) &&
    GOOGLE_FORMS_CONFIG.sheetsWebAppUrl.startsWith('https://script.google.com/')
  );
}

export function isGoogleFormsConfigured() {
  return (
    Boolean(GOOGLE_FORMS_CONFIG.formBaseUrl) &&
    !GOOGLE_FORMS_CONFIG.formBaseUrl.includes('SEU_FORM_ID_AQUI') &&
    GOOGLE_FORMS_CONFIG.formBaseUrl.includes('docs.google.com/forms')
  );
}

export function isSubmissionConfigured() {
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
export function generateVerificationCode({ name, turma, score, challengesText }) {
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

export function formatDuration(seconds) {
  const s = Math.max(0, Math.floor(seconds || 0));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const rem = s % 60;
  if (hrs > 0) {
    return `${hrs}h ${String(mins).padStart(2, '0')}min ${String(rem).padStart(2, '0')}s`;
  }
  return `${mins}min ${String(rem).padStart(2, '0')}s`;
}

export function formatTimerClock(seconds) {
  const s = Math.max(0, Math.floor(seconds || 0));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const rem = s % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

export function formatTimeOfDay(date) {
  if (!(date instanceof Date)) return '';
  return date.toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  });
}

/**
 * Cronômetro real da atividade (inicia na inclusão de Nome + Turma e congela
 * automaticamente no instante em que todos os 9/9 desafios são finalizados).
 */
export class ActivityTimer {
  constructor() {
    this.reset();
  }

  reset() {
    this.startedPerf = null;
    this.finishedPerf = null;
    this.startedClock = '';
    this.finishedClock = '';
    this.frozenSeconds = null;
    this.running = false;
  }

  start() {
    this.startedPerf = performance.now();
    this.startedClock = formatTimeOfDay(new Date());
    this.finishedPerf = null;
    this.finishedClock = '';
    this.frozenSeconds = null;
    this.running = true;
    return this.getSnapshot();
  }

  finish() {
    if (this.frozenSeconds !== null) return this.getSnapshot();
    this.finishedPerf = performance.now();
    this.finishedClock = formatTimeOfDay(new Date());
    this.frozenSeconds = this.startedPerf !== null
      ? Math.max(1, (this.finishedPerf - this.startedPerf) / 1000)
      : 0;
    this.running = false;
    return this.getSnapshot();
  }

  getElapsedSeconds() {
    if (this.frozenSeconds !== null) return this.frozenSeconds;
    if (this.startedPerf === null) return 0;
    return Math.max(0, (performance.now() - this.startedPerf) / 1000);
  }

  getSnapshot() {
    const elapsedSeconds = this.getElapsedSeconds();
    return {
      elapsedSeconds,
      formattedClock: formatTimerClock(elapsedSeconds),
      formattedDuration: formatDuration(elapsedSeconds),
      startedClock: this.startedClock,
      finishedClock: this.finishedClock,
      finished: this.frozenSeconds !== null
    };
  }
}

export function buildSubmissionPayload({
  studentName,
  studentClass,
  score,
  completedCount,
  totalChallenges,
  readSignsCount,
  totalSigns,
  completedStationsCount,
  totalStations,
  stationAttemptsCount,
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

  const stDone = completedStationsCount || 0;
  const stTotal = totalStations || 3;
  const stTries = stationAttemptsCount || 0;
  const detailsText = `Duração: ${durationDetail} | Placas: ${readSignsCount}/${totalSigns} | Esteiras: ${stDone}/${stTotal} (${stTries} teste(s)) | Tentativas extras: ${wrongAttempts}`;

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
export async function submitResultDirectly(payload) {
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
    return { mode: 'sheets-script', ok: true };
  }

  if (isGoogleFormsConfigured()) {
    const endpoint = GOOGLE_FORMS_CONFIG.formBaseUrl.replace(/\/viewform(\?.*)?$/, '/formResponse');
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

  throw new Error('Destino de envio não configurado em src/config/forms.js.');
}
