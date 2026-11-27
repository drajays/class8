// ============================================================
// StudyHub — APPLICATION LOGIC
// Depends on: data-core.js, chapters3to8.js, biology.js,
// chemistry.js, geography.js, history-civics.js
// ============================================================

// ============================================================
// THEME (light / dark) — persisted
// ============================================================
function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  const btn = document.getElementById('btn-theme');
  if (btn) btn.textContent = theme === 'dark' ? '☀️' : '🌙';
  try { localStorage.setItem('studyhub_theme', theme); } catch (e) {}
}
function toggleTheme() {
  const cur = document.documentElement.getAttribute('data-theme') || 'light';
  applyTheme(cur === 'dark' ? 'light' : 'dark');
}
(function initTheme() {
  let saved = 'light';
  try { saved = localStorage.getItem('studyhub_theme') || 'light'; } catch (e) {}
  applyTheme(saved);
})();

// Tint the whole UI with the current subject's accent colour
function applyAccent() {
  let subId = selectedSubject;
  if (!subId && selectedTopic) {
    const t = appData.topics.find(t => t.id === selectedTopic);
    if (t) subId = t.subjectId;
  }
  if (subId) document.body.setAttribute('data-subject', subId);
  else document.body.removeAttribute('data-subject');
}

// ============================================================
// STATE
// ============================================================
let appData;
let currentView = 'home'; // home, subjects, topics, content
let selectedClass = null;
let selectedSubject = null;
let selectedTopic = null;
let contentTab = 'notes'; // notes, mindmap, cheatsheet, oneword, questions, qa, numerical, diagrams
let mindMapIndex = 0;
let activeWordId = null;
let wordCardOrder = [];
let questionFilter = 'all'; // all, top, true_false, fill_blank, mcq, numerical
let userAnswers = {};
let sidebarCollapsed = false;
let appReady = false;
let pendingNavigation = null;
let noteIndex = 0;
let questionIndex = 0;
let diagramIndex = 0;
let chapterViewMode = 'pager'; // pager | scroll

const DATA_VERSION = 67;
const ADMIN_SESSION_MS = 30 * 60 * 1000;
let advanceReadingEditNoteId = null;
const advanceReadingOpen = new Set();
const DAILY_MCQ_GOAL = 15;
const SRS_DAYS = [1, 3, 7, 14];

const PHYSICS_TOPIC_IDS = new Set([
  'ch1-matter', 'ch2-measurement', 'ch3-force', 'ch4-energy',
  'ch5-light', 'ch6-heat', 'ch7-sound', 'ch8-electricity',
  'ch9-modern', 'ch10-olympiad'
]);

function isPhysicsTopic(topicId) {
  return PHYSICS_TOPIC_IDS.has(topicId);
}

const BIOLOGY_TOPIC_IDS = new Set([
  'bio-ch1', 'bio-ch2', 'bio-ch3', 'bio-ch4', 'bio-ch5',
  'bio-ch6', 'bio-ch7', 'bio-ch8', 'bio-ch9'
]);

function isBiologyTopic(topicId) {
  return BIOLOGY_TOPIC_IDS.has(topicId);
}

const CHEMISTRY_TOPIC_IDS = new Set([
  'chem-ch1', 'chem-ch2', 'chem-ch3', 'chem-ch4', 'chem-ch5',
  'chem-ch6', 'chem-ch7', 'chem-ch8', 'chem-ch9'
]);

function isChemistryTopic(topicId) {
  return CHEMISTRY_TOPIC_IDS.has(topicId);
}

const GEOGRAPHY_TOPIC_IDS = new Set([
  'geo-ch1', 'geo-ch2', 'geo-ch3', 'geo-ch4', 'geo-ch5',
  'geo-ch6', 'geo-ch7', 'geo-ch8'
]);

function isGeographyTopic(topicId) {
  return GEOGRAPHY_TOPIC_IDS.has(topicId);
}

function isGeoChemQaSource(source) {
  return source === 'chem_neet_olympiad' || source === 'geo_neet_olympiad';
}

let _biologyOlympiadIdSet = null;

function getBiologyOlympiadIds() {
  if (_biologyOlympiadIdSet) return _biologyOlympiadIdSet;
  if (typeof BIOLOGY_OLYMPIAD_IDS !== 'undefined' && Array.isArray(BIOLOGY_OLYMPIAD_IDS)) {
    _biologyOlympiadIdSet = new Set(BIOLOGY_OLYMPIAD_IDS);
  }
  return _biologyOlympiadIdSet;
}

function isBiologyOlympiadQuiz(c) {
  if (!c || c.type === 'note') return false;
  if (String(c.id).startsWith('bio-ol-')) return true;
  const ids = getBiologyOlympiadIds();
  return ids ? ids.has(c.id) : false;
}

function isPhysicsPipelineItem(c) {
  return !!(c && c.id && String(c.id).startsWith('phy-s'));
}

function isBiologyRevisionNote(c) {
  return !!(c && c.id && String(c.id).startsWith('bio-rev-'));
}

function isPhysicsRevisionNote(c) {
  return !!(c && c.id && String(c.id).startsWith('phy-rev-'));
}

/** Separate curated Physics Revision Notes (phy-rev-*) for the dedicated Revision Notes tab. */
function topicRevisionNotes(topicId) {
  return appData.content
    .filter(c => (!topicId || c.topicId === topicId) && c.type === 'note' && isPhysicsRevisionNote(c))
    .sort((a, b) => {
      const ka = noteSortKey(a), kb = noteSortKey(b);
      return ka[0] - kb[0] || ka[1] - kb[1] || ka[2].localeCompare(kb[2]);
    });
}

/** Notes for a chapter — physics uses Srijan pipeline (phy-s*); biology uses expert revision (bio-rev-*). */
function topicNotes(topicId) {
  const all = appData.content.filter(c =>
    (!topicId || c.topicId === topicId) && c.type === 'note'
  );
  if (!topicId) {
    return all.filter(c => {
      if (c.source === 'ocr_supplement') return true;
      if (isPhysicsTopic(c.topicId)) return isPhysicsPipelineItem(c);
      if (isBiologyTopic(c.topicId)) return isBiologyRevisionNote(c);
      return true;
    });
  }
  if (isPhysicsTopic(topicId)) {
    const pipeline = all.filter(c => isPhysicsPipelineItem(c) || c.source === 'ocr_supplement');
    return pipeline.length ? pipeline : all;
  }
  if (isBiologyTopic(topicId)) {
    const pipeline = all.filter(c => isBiologyRevisionNote(c) || c.source === 'ocr_supplement');
    return pipeline.length ? pipeline : all;
  }
  return all;
}

/** Text questions for a chapter — physics/biology use curated Olympiad banks. */
function topicTextQuestions(topicId) {
  const all = appData.content.filter(c =>
    (!topicId || c.topicId === topicId) && c.type !== 'note' && !isDiagramMcq(c)
  );
  if (!topicId) {
    return all.filter(c => {
      if (isPhysicsTopic(c.topicId)) return isPhysicsPipelineItem(c);
      if (isBiologyTopic(c.topicId)) return isBiologyOlympiadQuiz(c);
      return true;
    });
  }
  if (isPhysicsTopic(topicId)) {
    const pipeline = all.filter(isPhysicsPipelineItem);
    return pipeline.length ? pipeline : all;
  }
  if (isBiologyTopic(topicId)) {
    const pipeline = all.filter(isBiologyOlympiadQuiz);
    return pipeline.length ? pipeline : all;
  }
  return all;
}

/** Short/long answer Q&A bank — shown in the dedicated Q&A tab (all subjects). */
function topicShortAnswerQuestions(topicId) {
  const all = appData.content.filter(c =>
    (!topicId || c.topicId === topicId) && c.type === 'short_answer'
  );
  if (topicId && isGeographyTopic(topicId)) {
    const geoQa = all.filter(q => q.source === 'geo_neet_olympiad');
    if (geoQa.length) return geoQa;
  }
  return all;
}

/** Numerical / mathematical problems — density, pressure, speed, force calculations, etc. */
function isNumericalQuestion(q) {
  if (!q || q.type === 'note') return false;
  if (q.source === 'phy_numerical' || q.category === 'numerical') return true;
  const sub = (q.subtopic || '').toLowerCase();
  if (/numerical|mathematical/.test(sub)) return true;
  if (q.type === 'short_answer' && (isPhysicsTopic(q.topicId) || isChemistryTopic(q.topicId))) {
    const stem = (q.question || '').toLowerCase();
    if (/^\d+\.\s*(calculate|find the|compute|convert|express|determine)/.test(stem)) return true;
  }
  return false;
}

function topicNumericalQuestions(topicId) {
  const all = appData.content.filter(c =>
    (!topicId || c.topicId === topicId) && c.type !== 'note' && !isDiagramMcq(c)
  );
  return all.filter(isNumericalQuestion);
}

/** Interactive practice items — excludes Q&A and match (self-study types). */
function topicPracticeQuestions(topicId) {
  return topicTextQuestions(topicId).filter(q =>
    q.type !== 'short_answer' && q.type !== 'match'
  );
}

function biologyContentStats(topicId) {
  const qs = topicTextQuestions(topicId);
  const diags = diagramQuestions(topicId);
  return {
    notes: topicNotes(topicId).length,
    total: qs.length,
    mcq: qs.filter(q => q.type === 'mcq').length,
    true_false: qs.filter(q => q.type === 'true_false').length,
    fill_blank: qs.filter(q => q.type === 'fill_blank').length,
    match: qs.filter(q => q.type === 'match').length,
    short_answer: qs.filter(q => q.type === 'short_answer').length,
    diagrams: diags.length,
    diagramFigures: new Set(diags.map(q => q.image)).size,
    companion: qs.filter(q => String(q.id).startsWith('bio-ol-')).length
  };
}

function physicsContentStats(topicId) {
  const qs = topicTextQuestions(topicId);
  const diags = diagramQuestions(topicId);
  return {
    notes: topicNotes(topicId).length,
    total: qs.length,
    mcq: qs.filter(q => q.type === 'mcq').length,
    true_false: qs.filter(q => q.type === 'true_false').length,
    fill_blank: qs.filter(q => q.type === 'fill_blank').length,
    match: qs.filter(q => q.type === 'match').length,
    short_answer: qs.filter(q => q.type === 'short_answer').length,
    diagrams: diags.length,
    diagramFigures: new Set(diags.map(q => q.image)).size
  };
}

function chemistryContentStats(topicId) {
  const qs = topicTextQuestions(topicId);
  const qa = topicShortAnswerQuestions(topicId).filter(q => q.source === 'chem_neet_olympiad');
  return {
    notes: topicNotes(topicId).length,
    total: qs.length,
    mcq: qs.filter(q => q.type === 'mcq').length,
    true_false: qs.filter(q => q.type === 'true_false').length,
    fill_blank: qs.filter(q => q.type === 'fill_blank').length,
    match: qs.filter(q => q.type === 'match').length,
    short_answer: topicShortAnswerQuestions(topicId).length,
    descriptive: qa.length,
    analytical: qa.filter(q => q.questionType && /why|how/i.test(q.questionType)).length
  };
}

function geographyContentStats(topicId) {
  const qs = topicTextQuestions(topicId);
  const qa = topicShortAnswerQuestions(topicId).filter(q => q.source === 'geo_neet_olympiad');
  return {
    notes: topicNotes(topicId).length,
    total: qs.length,
    mcq: qs.filter(q => q.type === 'mcq').length,
    true_false: qs.filter(q => q.type === 'true_false').length,
    fill_blank: qs.filter(q => q.type === 'fill_blank').length,
    match: qs.filter(q => q.type === 'match').length,
    short_answer: topicShortAnswerQuestions(topicId).length,
    descriptive: qa.length,
    analytical: qa.filter(q => q.questionType && /why|how/i.test(q.questionType)).length,
    diagrams: diagramQuestions(topicId).length
  };
}

function isNwDesktop() {
  try {
    return typeof nw !== 'undefined' ||
      (typeof process !== 'undefined' && process.versions && process.versions.nw);
  } catch (e) { return false; }
}

function isUserCreatedContentId(id) {
  return /^c-\d+$/.test(id);
}

function _isDeltaStoragePayload(parsed) {
  return !!(parsed && parsed._saveMode === 'delta');
}

/** Save only user edits to localStorage — bundled content lives in JS modules. */
function buildLocalStoragePayload() {
  const syncIds = new Set(
    appData.content.filter(c => isUserCreatedContentId(c.id)).map(c => c.id)
  );
  (appData.editedContentIds || []).forEach(id => syncIds.add(id));
  const deltaContent = appData.content.filter(c => syncIds.has(c.id));
  return {
    _studyhub: true,
    _saveMode: 'delta',
    _version: DATA_VERSION,
    _savedAt: new Date().toISOString(),
    classes: appData.classes,
    subjects: appData.subjects,
    topics: appData.topics,
    content: deltaContent,
    deletedContentIds: appData.deletedContentIds || [],
    editedContentIds: appData.editedContentIds || []
  };
}

function _rebuildAppDataFromDelta(payload) {
  const deleted = new Set(payload.deletedContentIds || []);
  const deltaById = new Map((payload.content || []).map(c => [c.id, c]));
  appData = {
    classes: Array.isArray(payload.classes) && payload.classes.length
      ? payload.classes.slice() : DEFAULT_DATA.classes.slice(),
    subjects: Array.isArray(payload.subjects) && payload.subjects.length
      ? payload.subjects.slice() : DEFAULT_DATA.subjects.slice(),
    topics: Array.isArray(payload.topics) && payload.topics.length
      ? payload.topics.slice() : DEFAULT_DATA.topics.slice(),
    content: [],
    deletedContentIds: Array.isArray(payload.deletedContentIds) ? payload.deletedContentIds.slice() : [],
    editedContentIds: Array.isArray(payload.editedContentIds) ? payload.editedContentIds.slice() : []
  };
  DEFAULT_DATA.content.forEach(item => {
    if (deleted.has(item.id)) return;
    const override = deltaById.get(item.id);
    appData.content.push(JSON.parse(JSON.stringify(override || item)));
  });
  (payload.content || []).forEach(c => {
    if (!isUserCreatedContentId(c.id)) return;
    if (!appData.content.some(x => x.id === c.id)) {
      appData.content.push(JSON.parse(JSON.stringify(c)));
    }
  });
  _mergeDefaultsIntoAppData();
}

function _writeLocalStoragePayload(json, opts) {
  const skipSync = opts && opts.skipSync;
  const quiet = opts && opts.quiet;
  try {
    localStorage.setItem('studyhub_data', json);
    localStorage.setItem('studyhub_version', String(DATA_VERSION));
    if (!skipSync) markSyncDirty();
    return true;
  } catch (err) {
    console.warn('[StudyHub] localStorage full, clearing old data blob…', err.message);
    try {
      localStorage.removeItem('studyhub_data');
      localStorage.removeItem('studyhub_db');
      localStorage.setItem('studyhub_data', json);
      localStorage.setItem('studyhub_version', String(DATA_VERSION));
      if (!skipSync) markSyncDirty();
      if (!quiet && typeof showToast === 'function') {
        showToast('success', '✅ Storage optimized — space freed. Your edits & progress are safe.');
      }
      return true;
    } catch (err2) {
      console.error('[StudyHub] Could not save to localStorage:', err2.message);
      if (!quiet && typeof showToast === 'function') {
        showToast('error', '❌ Storage full — tap Export to backup, then reload the app.');
      }
      return false;
    }
  }
}

function _mergeNewById(target, defaults) {
  const ids = new Set(target.map(x => x.id));
  defaults.forEach(d => {
    if (!ids.has(d.id)) {
      target.push(JSON.parse(JSON.stringify(d)));
      ids.add(d.id);
    }
  });
}

function _readSavedJson() {
  if (isNwDesktop()) {
    try {
      const fs = require('fs');
      const path = require('path');
      const dbFile = path.join(process.cwd(), 'data', 'studyhub_db.json');
      if (fs.existsSync(dbFile)) return fs.readFileSync(dbFile, 'utf-8');
    } catch (err) {
      console.warn('[StudyHub] Could not read DB file:', err.message);
    }
  }
  let raw = localStorage.getItem('studyhub_data');
  if (!raw) {
    const legacy = localStorage.getItem('studyhub_db');
    if (legacy) raw = legacy;
  }
  return raw;
}

function _mergeDefaultsIntoAppData() {
  if (!appData.deletedContentIds) appData.deletedContentIds = [];
  const deleted = new Set(appData.deletedContentIds);
  _mergeNewById(appData.classes, DEFAULT_DATA.classes);
  _mergeNewById(appData.subjects, DEFAULT_DATA.subjects);
  _mergeNewById(appData.topics, DEFAULT_DATA.topics);
  const contentIds = new Set(appData.content.map(c => c.id));
  DEFAULT_DATA.content.forEach(item => {
    if (!contentIds.has(item.id) && !deleted.has(item.id)) {
      appData.content.push(JSON.parse(JSON.stringify(item)));
      contentIds.add(item.id);
    }
  });
}

// Reconcile a returning user's saved taxonomy with the canonical DEFAULT_DATA:
//  1. refresh subject/topic names + icons (e.g. an old "History & Civics"),
//  2. drop bundled subjects/topics that no longer exist in DEFAULT_DATA
//     (e.g. a phantom "Mathematics" subject or the folded-away NEET chapters
//      bio-ch10..ch16) — but only when they hold no user-created (c-…) content,
//     so manual work is never lost.
function _reconcileTaxonomy() {
  const defSub = new Map(DEFAULT_DATA.subjects.map(s => [s.id, s]));
  const defTop = new Map(DEFAULT_DATA.topics.map(t => [t.id, t]));
  // 1. canonicalise labels for anything still bundled
  appData.subjects.forEach(s => { const d = defSub.get(s.id); if (d) Object.assign(s, { name: d.name, icon: d.icon, color: d.color, classId: d.classId }); });
  appData.topics.forEach(t => { const d = defTop.get(t.id); if (d) Object.assign(t, { name: d.name, icon: d.icon, subjectId: d.subjectId, classId: d.classId }); });

  const hasUserContent = id => appData.content.some(c => c.topicId === id && isUserCreatedContentId(c.id));
  // 2a. prune retired topics (+ their leftover bundled content)
  appData.topics = appData.topics.filter(t => {
    if (defTop.has(t.id) || hasUserContent(t.id)) return true;
    appData.content = appData.content.filter(c => c.topicId !== t.id);
    return false;
  });
  // 2b. prune retired subjects that no longer have any topics
  const liveSubjects = new Set(appData.topics.map(t => t.subjectId));
  appData.subjects = appData.subjects.filter(s => defSub.has(s.id) || liveSubjects.has(s.id));
}

function _mergeModuleArraysIntoDefault() {
  const modules = [
    typeof CHAPTERS_3_TO_8 !== 'undefined' ? CHAPTERS_3_TO_8 : null,
    typeof BIOLOGY_DATA !== 'undefined' ? BIOLOGY_DATA : null,
    typeof BIOLOGY_OLYMPIAD_COMPANION !== 'undefined' ? BIOLOGY_OLYMPIAD_COMPANION : null,
    typeof BIOLOGY_REVISION_NOTES !== 'undefined' ? BIOLOGY_REVISION_NOTES : null,
    typeof BIOLOGY_PRACTICE !== 'undefined' ? BIOLOGY_PRACTICE : null,
    typeof CHEMISTRY_DATA !== 'undefined' ? CHEMISTRY_DATA : null,
    typeof CHEMISTRY_NEET_DATA !== 'undefined' ? CHEMISTRY_NEET_DATA : null,
    typeof MATH_DATA !== 'undefined' ? MATH_DATA : null,
    typeof SUPPLEMENT_FINAL_DATA !== 'undefined' ? SUPPLEMENT_FINAL_DATA : null,
    typeof CHEMISTRY_PRACTICE !== 'undefined' ? CHEMISTRY_PRACTICE : null,
    typeof HISTORY_DATA !== 'undefined' ? HISTORY_DATA : null,
    typeof CIVICS_DATA !== 'undefined' ? CIVICS_DATA : null,
    typeof HISTORY_DIAGRAM_DATA !== 'undefined' ? HISTORY_DIAGRAM_DATA : null,
    typeof HISTORY_CIVICS_PRACTICE !== 'undefined' ? HISTORY_CIVICS_PRACTICE : null,
    typeof HISTORY_FIGURE_PRACTICE !== 'undefined' ? HISTORY_FIGURE_PRACTICE : null,
    typeof GEOGRAPHY_DATA !== 'undefined' ? GEOGRAPHY_DATA : null,
    typeof GEOGRAPHY_DIAGRAM_DATA !== 'undefined' ? GEOGRAPHY_DIAGRAM_DATA : null,
    typeof GEOGRAPHY_PRACTICE !== 'undefined' ? GEOGRAPHY_PRACTICE : null,
    typeof PHYSICS_QBANK !== 'undefined' ? PHYSICS_QBANK : null,
    typeof PHYSICS_PRACTICE !== 'undefined' ? PHYSICS_PRACTICE : null,
    typeof PHYSICS_NEET_DATA !== 'undefined' ? PHYSICS_NEET_DATA : null,
    typeof PHYSICS_NUMERICALS !== 'undefined' ? PHYSICS_NUMERICALS : null,
    typeof PHYSICS_REVISION_NOTES !== 'undefined' ? PHYSICS_REVISION_NOTES : null
  ];
  const existingIds = new Set(DEFAULT_DATA.content.map(c => c.id));
  // Several banks repeat the same question in a chapter; keep the first copy (modules are in priority order).
  const norm = t => String(t || '').toLowerCase().replace(/<[^>]+>/g, '').replace(/^\s*\d+[.)]\s*/, '').replace(/[^a-z0-9]+/g, ' ').trim();
  const dupKey = c => {
    if (c.type === 'note' || c.image || !c.question) return null;
    const stem = norm(c.question);
    if (stem.length < 25) return null; // generic stems ("Define the following") differ by their answers
    return c.topicId + '|' + stem + '|' + (c.options || []).map(norm).sort().join('/');
  };
  const seenQuestions = new Set(DEFAULT_DATA.content.map(dupKey).filter(Boolean));
  modules.forEach(arr => {
    if (!arr) return;
    arr.forEach(item => {
      if (existingIds.has(item.id)) return;
      const key = dupKey(item);
      if (key && seenQuestions.has(key)) return;
      DEFAULT_DATA.content.push(item);
      existingIds.add(item.id);
      if (key) seenQuestions.add(key);
    });
  });
}

function _upsertBundledContent() {
  const deleted = new Set(appData.deletedContentIds || []);
  const indexById = new Map(appData.content.map((c, i) => [c.id, i]));
  DEFAULT_DATA.content.forEach(item => {
    if (isUserCreatedContentId(item.id)) return;
    const copy = JSON.parse(JSON.stringify(item));
    const idx = indexById.get(item.id);
    if (idx !== undefined) {
      appData.content[idx] = copy;
    } else if (!deleted.has(item.id)) {
      appData.content.push(copy);
      indexById.set(item.id, appData.content.length - 1);
    }
  });
}

let _defaultDataModulesMerged = false;

function loadData() {
  if (!_defaultDataModulesMerged) {
    _mergeModuleArraysIntoDefault();
    _defaultDataModulesMerged = true;
  }
  const savedRaw = _readSavedJson();
  const savedVersion = parseInt(localStorage.getItem('studyhub_version') || '0');
  if (savedRaw) {
    const parsed = JSON.parse(savedRaw);
    const payload = parsed._studyhub ? parsed : parsed;
    if (payload.classes && payload.content) {
      if (_isDeltaStoragePayload(payload)) {
        _rebuildAppDataFromDelta(payload);
        if (savedVersion < DATA_VERSION) {
          _upsertBundledContent();
          _reconcileTaxonomy();
          localStorage.setItem('studyhub_version', String(DATA_VERSION));
          saveData({ skipSync: true });
        }
        return;
      }
      appData = {
        classes: Array.isArray(payload.classes) ? payload.classes.slice() : [],
        subjects: Array.isArray(payload.subjects) ? payload.subjects.slice() : [],
        topics: Array.isArray(payload.topics) ? payload.topics.slice() : [],
        content: Array.isArray(payload.content) ? payload.content.slice() : [],
        deletedContentIds: Array.isArray(payload.deletedContentIds) ? payload.deletedContentIds.slice() : []
      };
      if (Array.isArray(payload.editedContentIds)) appData.editedContentIds = payload.editedContentIds.slice();
      _mergeDefaultsIntoAppData();
      if (savedVersion < DATA_VERSION) {
        _upsertBundledContent();
        _reconcileTaxonomy();
        localStorage.setItem('studyhub_version', String(DATA_VERSION));
        saveData({ skipSync: true });
      } else {
        // Legacy full blob — migrate to compact delta save (frees browser storage)
        saveData({ skipSync: true, quiet: false });
      }
      return;
    }
  }
  appData = JSON.parse(JSON.stringify(DEFAULT_DATA));
  appData.deletedContentIds = [];
  localStorage.setItem('studyhub_version', String(DATA_VERSION));
  saveData({ skipSync: true });
}

function markSyncDirty() {
  if (window._suppressSyncDirty) return;
  if (typeof updateSyncStatusUI === 'function') updateSyncStatusUI();
  try {
    const meta = JSON.parse(localStorage.getItem('studyhub_sync_meta') || '{}');
    meta.dirty = true;
    meta.lastLocalSave = new Date().toISOString();
    localStorage.setItem('studyhub_sync_meta', JSON.stringify(meta));
  } catch (e) { /* non-fatal */ }
}

function clearSyncDirty(remoteMeta) {
  try {
    const meta = JSON.parse(localStorage.getItem('studyhub_sync_meta') || '{}');
    meta.dirty = false;
    if (remoteMeta) {
      if (remoteMeta.sha) meta.remoteSha = remoteMeta.sha;
      if (remoteMeta.exportedAt) meta.lastRemoteAt = remoteMeta.exportedAt;
    }
    localStorage.setItem('studyhub_sync_meta', JSON.stringify(meta));
  } catch (e) { /* non-fatal */ }
  if (typeof updateSyncStatusUI === 'function') updateSyncStatusUI();
}

function saveData(opts) {
  if (!appData) return false;
  const skipSync = opts && opts.skipSync;
  if (isNwDesktop()) {
    try {
      const fs = require('fs');
      const path = require('path');
      const dbDir = path.join(process.cwd(), 'data');
      const dbFile = path.join(dbDir, 'studyhub_db.json');
      if (!fs.existsSync(dbDir)) fs.mkdirSync(dbDir, { recursive: true });
      const payload = {
        _studyhub: true,
        _version: DATA_VERSION,
        _savedAt: new Date().toISOString(),
        classes: appData.classes,
        subjects: appData.subjects,
        topics: appData.topics,
        content: appData.content,
        deletedContentIds: appData.deletedContentIds || [],
        editedContentIds: appData.editedContentIds || []
      };
      fs.writeFileSync(dbFile, JSON.stringify(payload, null, 2), 'utf-8');
    } catch (err) {
      console.error('[StudyHub] Could not write DB file:', err.message);
    }
  }
  const json = JSON.stringify(buildLocalStoragePayload());
  return _writeLocalStoragePayload(json, opts);
}

function setupPersistenceGuards() {
  window.addEventListener('beforeunload', function () {
    if (appData) saveData();
  });
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'hidden' && appData) saveData();
  });
}

// ============================================================
// PROGRESS & LEARNING JOURNEY — persisted locally
//   studyProgress[qId] = { attempts, correct, lastResult, lastAt,
//     guessed, streak, srsNextAt, srsLevel }
//   studyBookmarks = Set of content IDs marked for revision (notes + questions)
//   studyActivity = { 'YYYY-MM-DD': { mcqs } }
// ============================================================
let studyProgress = {};
let studyBookmarks = new Set();
let studyActivity = {};
let questionRatings = {}; // qId -> { votes: { deviceId: 1-5 } }
let revisionTab = 'mistakes'; // mistakes | due | bookmarks | mynotes | cards
let studyAnnotations = {}; // noteId -> { hl: [{t, c}], my } — see MY HIGHLIGHTS + MY NOTES
let studyRevisions = {}; // topicId -> { count, last: 'YYYY-MM-DD' } — one revision per chapter per day
let studyExams = []; // see EXAM COUNTDOWN
let studyTimetable = []; // see TIMETABLE
let studyFocusLog = {}; // see FOCUS MODE
let quizSession = null;

function loadProgress() {
  window._suppressSyncDirty = true;
  try {
    const raw = localStorage.getItem('studyhub_progress');
    studyProgress = raw ? JSON.parse(raw) : {};
  } catch (e) { studyProgress = {}; }
  if (!studyProgress || typeof studyProgress !== 'object') studyProgress = {};
  try {
    const bm = localStorage.getItem('studyhub_bookmarks');
    studyBookmarks = new Set(bm ? JSON.parse(bm) : []);
  } catch (e) { studyBookmarks = new Set(); }
  try {
    const act = localStorage.getItem('studyhub_activity');
    studyActivity = act ? JSON.parse(act) : {};
  } catch (e) { studyActivity = {}; }
  try {
    studyRevisions = JSON.parse(localStorage.getItem('studyhub_revisions') || '{}') || {};
  } catch (e) { studyRevisions = {}; }
  try {
    studyExams = JSON.parse(localStorage.getItem('studyhub_exams') || '[]');
    if (!Array.isArray(studyExams)) studyExams = [];
  } catch (e) { studyExams = []; }
  try {
    studyTimetable = JSON.parse(localStorage.getItem('studyhub_timetable') || '[]');
    if (!Array.isArray(studyTimetable)) studyTimetable = [];
  } catch (e) { studyTimetable = []; }
  try {
    studyFocusLog = JSON.parse(localStorage.getItem('studyhub_focus_log') || '{}') || {};
  } catch (e) { studyFocusLog = {}; }
  try {
    studyAnnotations = JSON.parse(localStorage.getItem('studyhub_annotations') || '{}') || {};
  } catch (e) { studyAnnotations = {}; }
  window._suppressSyncDirty = false;
}

function saveRevisions() {
  try { localStorage.setItem('studyhub_revisions', JSON.stringify(studyRevisions)); } catch (e) {}
  markSyncDirty();
}

/** Count one revision of a chapter (at most once per chapter per day). Returns the new count, or 0 if already counted today. */
function logChapterRevision(topicId) {
  if (!topicId) return 0;
  const today = new Date().toISOString().slice(0, 10);
  const r = studyRevisions[topicId] || { count: 0, last: null };
  if (r.last === today) return 0;
  studyRevisions[topicId] = { count: r.count + 1, last: today };
  saveRevisions();
  return r.count + 1;
}

function chapterRevisionCount(topicId) { return (studyRevisions[topicId] || {}).count || 0; }
function totalRevisionCount() { return Object.values(studyRevisions).reduce((a, r) => a + (r.count || 0), 0); }

function markChapterRevised(topicId) {
  const n = logChapterRevision(topicId);
  showToast('success', n ? `🔁 Revision #${n} of this chapter — well done!` : '✅ Already counted today — come back tomorrow!');
  renderContent(document.getElementById('main-content'));
}

/** Printed textbook page of a note ("p. 96"), from page-refs.js. */
function notePage(n) {
  return (n && typeof NOTE_PAGES !== 'undefined' && NOTE_PAGES[n.id]) || '';
}

function _lastRevisedLabel(topicId) {
  const r = studyRevisions[topicId];
  if (!r || !r.last) return '';
  const days = Math.round((Date.parse(new Date().toISOString().slice(0, 10)) - Date.parse(r.last)) / 864e5);
  return days === 0 ? 'today' : days === 1 ? 'yesterday' : `${days} days ago`;
}

function getLearnerName() { try { return (localStorage.getItem('studyhub_name') || '').trim(); } catch (e) { return ''; } }
function saveLearnerName(name) {
  try { localStorage.setItem('studyhub_name', String(name || '').trim().slice(0, 30)); } catch (e) {}
  renderMain();
}

function saveProgress() {
  try { localStorage.setItem('studyhub_progress', JSON.stringify(studyProgress)); }
  catch (e) { /* storage full — non-fatal */ }
  markSyncDirty();
}

function saveBookmarks() {
  try { localStorage.setItem('studyhub_bookmarks', JSON.stringify([...studyBookmarks])); }
  catch (e) { /* non-fatal */ }
  markSyncDirty();
}

function saveActivity() {
  try { localStorage.setItem('studyhub_activity', JSON.stringify(studyActivity)); }
  catch (e) { /* non-fatal */ }
  markSyncDirty();
}

function getDeviceId() {
  try {
    let id = localStorage.getItem('studyhub_device_id');
    if (!id) {
      id = 'dev-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
      localStorage.setItem('studyhub_device_id', id);
    }
    return id;
  } catch (e) {
    return 'dev-anon';
  }
}

function loadQuestionRatings() {
  try {
    const raw = localStorage.getItem('studyhub_question_ratings');
    questionRatings = raw ? JSON.parse(raw) : {};
  } catch (e) { questionRatings = {}; }
  if (!questionRatings || typeof questionRatings !== 'object') questionRatings = {};
}

function saveQuestionRatings() {
  try { localStorage.setItem('studyhub_question_ratings', JSON.stringify(questionRatings)); }
  catch (e) { /* non-fatal */ }
  markSyncDirty();
}

function getQuestionRatingStats(qId) {
  const rec = questionRatings[qId];
  if (!rec || !rec.votes || typeof rec.votes !== 'object') return null;
  const vals = Object.values(rec.votes).map(Number).filter(v => v >= 1 && v <= 5);
  if (!vals.length) return null;
  const sum = vals.reduce((a, b) => a + b, 0);
  const deviceId = getDeviceId();
  return {
    avg: Math.round((sum / vals.length) * 10) / 10,
    count: vals.length,
    yours: rec.votes[deviceId] ? Number(rec.votes[deviceId]) : null
  };
}

function rateQuestion(qId, stars) {
  stars = Math.max(1, Math.min(5, parseInt(stars, 10)));
  if (!questionRatings[qId]) questionRatings[qId] = { votes: {} };
  questionRatings[qId].votes[getDeviceId()] = stars;
  saveQuestionRatings();
  updateQuestionCard(qId);
  showToast('success', '⭐ Rated ' + stars + '/5 — saved locally and will sync via GitHub.');
}

function mergeQuestionRatings(imported) {
  if (!imported || typeof imported !== 'object') return;
  window._suppressSyncDirty = true;
  Object.keys(imported).forEach(function (qId) {
    const imp = imported[qId];
    if (!imp || typeof imp !== 'object') return;
    if (!questionRatings[qId]) questionRatings[qId] = { votes: {} };
    const votes = imp.votes && typeof imp.votes === 'object' ? imp.votes : {};
    Object.keys(votes).forEach(function (dev) {
      const v = Number(votes[dev]);
      if (v >= 1 && v <= 5) questionRatings[qId].votes[dev] = v;
    });
  });
  saveQuestionRatings();
  window._suppressSyncDirty = false;
}

function _progressDefaults() {
  return { attempts: 0, correct: 0, lastResult: null, lastAt: null, guessed: false, streak: 0, srsNextAt: null, srsLevel: 0 };
}

function _scheduleSrs(p, wasWrong) {
  if (wasWrong) {
    p.streak = 0;
    p.srsLevel = 0;
    p.srsNextAt = _daysFromNow(SRS_DAYS[0]);
  } else if (p.streak >= 2) {
    p.srsNextAt = null;
  } else {
    const lvl = Math.min(p.srsLevel + 1, SRS_DAYS.length - 1);
    p.srsLevel = lvl;
    p.srsNextAt = _daysFromNow(SRS_DAYS[lvl]);
  }
}

function _daysFromNow(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString();
}

function recordDailyMcq() {
  const key = new Date().toISOString().slice(0, 10);
  if (!studyActivity[key]) studyActivity[key] = { mcqs: 0 };
  studyActivity[key].mcqs += 1;
  saveActivity();
  if (typeof snowyOnMcqRecorded === 'function') snowyOnMcqRecorded(studyActivity[key].mcqs);
  if (typeof princessOnMcqRecorded === 'function') princessOnMcqRecorded(studyActivity[key].mcqs);
}

function getDailyMcqCount() {
  const key = new Date().toISOString().slice(0, 10);
  return (studyActivity[key] && studyActivity[key].mcqs) || 0;
}

function getStreak() {
  let streak = 0;
  const d = new Date();
  for (;;) {
    const key = d.toISOString().slice(0, 10);
    if (studyActivity[key] && studyActivity[key].mcqs > 0) {
      streak++;
      d.setDate(d.getDate() - 1);
    } else break;
  }
  return streak;
}

function gradableQuestions(topicId) {
  const qs = topicTextQuestions(topicId);
  return qs.filter(c => c.type !== 'short_answer' && c.type !== 'match');
}

function isQuizType(q) {
  return q.type === 'mcq' || q.type === 'true_false' || q.type === 'fill_blank';
}

function isMistake(qId) {
  const p = studyProgress[qId];
  if (!p || !p.attempts) return false;
  if (p.lastResult === 'wrong') return true;
  if (p.guessed && p.lastResult === 'correct') return true;
  return false;
}

function isMastered(qId) {
  const p = studyProgress[qId];
  return !!(p && p.streak >= 2 && p.lastResult === 'correct');
}

function getMistakeQuestions(topicId) {
  return gradableQuestions(topicId).filter(q => isMistake(q.id));
}

function getDueForReview(topicId) {
  const now = Date.now();
  return gradableQuestions(topicId).filter(q => {
    const p = studyProgress[q.id];
    if (!p || !p.srsNextAt || isMastered(q.id)) return false;
    return new Date(p.srsNextAt).getTime() <= now;
  });
}

function getRevisionMarkedItems() {
  return [...studyBookmarks].map(id => appData.content.find(c => c.id === id)).filter(Boolean);
}

function getRevisionMarkedItemsSorted() {
  return getRevisionMarkedItems().sort((a, b) => {
    const ta = appData.topics.find(t => t.id === a.topicId);
    const tb = appData.topics.find(t => t.id === b.topicId);
    const cmp = (ta?.name || '').localeCompare(tb?.name || '');
    if (cmp) return cmp;
    if (a.type === 'note' && b.type !== 'note') return -1;
    if (a.type !== 'note' && b.type === 'note') return 1;
    return (a.subtopic || a.question || '').localeCompare(b.subtopic || b.question || '');
  });
}

function getBookmarkedQuestions() {
  return getRevisionMarkedItems().filter(c => c.type !== 'note');
}

function toggleBookmark(qId) {
  if (studyBookmarks.has(qId)) {
    studyBookmarks.delete(qId);
  } else {
    studyBookmarks.add(qId);
    if (typeof snowyOnBookmarkAdded === 'function') snowyOnBookmarkAdded();
    if (typeof princessOnBookmarkAdded === 'function') princessOnBookmarkAdded();
  }
  saveBookmarks();
}

function isBookmarked(qId) {
  return studyBookmarks.has(qId);
}

function isMarkedForRevision(id) {
  return studyBookmarks.has(id);
}

function revisionMarkBtnClass(id) {
  return isMarkedForRevision(id) ? 'btn-primary' : 'btn-outline';
}

function revisionMarkLabel(id) {
  return isMarkedForRevision(id) ? '📌 Marked for revision' : '📌 Mark for revision';
}

function toggleRevisionMark(id) {
  const wasMarked = studyBookmarks.has(id);
  toggleBookmark(id);
  showToast('success', wasMarked ? 'Removed from revision list.' : '📌 Marked for revision.');
}

// Record an answer attempt. isCorrect may be true/false, or null for
// "seen only" items. meta: { guessed, timeMs, inQuiz }
function recordAttempt(qId, isCorrect, meta) {
  meta = meta || {};
  const p = Object.assign(_progressDefaults(), studyProgress[qId] || {});
  p.attempts += 1;
  if (isCorrect === true) {
    p.correct += 1;
    p.streak = (p.lastResult === 'correct' ? p.streak : 0) + 1;
  } else if (isCorrect === false) {
    p.streak = 0;
  }
  p.lastResult = isCorrect === true ? 'correct' : (isCorrect === false ? 'wrong' : 'seen');
  p.lastAt = new Date().toISOString();
  if (meta.guessed !== undefined) p.guessed = !!meta.guessed;
  if (isCorrect === false || (meta.guessed && isCorrect === true)) {
    _scheduleSrs(p, true);
  } else if (isCorrect === true && p.srsNextAt) {
    _scheduleSrs(p, false);
  }
  studyProgress[qId] = p;
  saveProgress();
  if (meta.inQuiz && isCorrect !== null) recordDailyMcq();
  updateMasteryBadge();
  // ── Snowy token hook ──────────────────────────────────────
  if (typeof snowyEarnTokens === 'function') {
    snowyEarnTokens(qId, isCorrect, {
      wasWrongBefore: p.attempts > 1 && p.correct < p.attempts,
      questionType:   meta.questionType || null,
    });
  }
  if (isCorrect === true && typeof snowyOnMasteryCheck === 'function') {
    snowyOnMasteryCheck(selectedTopic);
  }
  if (isCorrect === true && typeof princessOnCorrectAnswer === 'function') {
    princessOnCorrectAnswer(qId);
  }
}

// Mastery summary for a chapter (topicId): attempted vs total gradable
// questions, and accuracy across attempted ones.
function chapterMastery(topicId) {
  const gradable = (isPhysicsTopic(topicId) || isBiologyTopic(topicId))
    ? gradableQuestions(topicId)
    : appData.content.filter(c => c.topicId === topicId && c.type !== 'note' && c.type !== 'short_answer');
  let attempted = 0, correct = 0;
  gradable.forEach(q => {
    const p = studyProgress[q.id];
    if (p && p.attempts > 0) { attempted++; if (p.lastResult === 'correct') correct++; }
  });
  const total = gradable.length || 1;
  const accuracy = attempted ? Math.round((correct / attempted) * 100) : 0;
  return {
    attempted,
    total: gradable.length,
    correct,
    pct: accuracy,
    coverage: Math.round((attempted / total) * 100),
    accuracy
  };
}

// Aggregate mastery across every gradable question in a subject.
function subjectMastery(subjectId) {
  const topics = appData.topics.filter(t => t.subjectId === subjectId);
  const topicIds = new Set(topics.map(t => t.id));
  const gradable = subjectId === 'physics' || subjectId === 'biology'
    ? topics.flatMap(t => gradableQuestions(t.id))
    : appData.content.filter(c => topicIds.has(c.topicId) && c.type !== 'note' && c.type !== 'short_answer');
  let attempted = 0, correct = 0;
  gradable.forEach(q => { const p = studyProgress[q.id]; if (p && p.attempts > 0) { attempted++; if (p.lastResult === 'correct') correct++; } });
  const total = gradable.length || 1;
  return {
    total: gradable.length, attempted, correct,
    coverage: Math.round((attempted / total) * 100),
    accuracy: attempted ? Math.round((correct / attempted) * 100) : 0
  };
}

// App-wide progress snapshot for the home dashboard.
function overallProgress() {
  const gradable = appData.content.filter(c => c.type !== 'note' && c.type !== 'short_answer');
  let attempted = 0, correct = 0;
  gradable.forEach(q => { const p = studyProgress[q.id]; if (p && p.attempts > 0) { attempted++; if (p.lastResult === 'correct') correct++; } });
  const total = gradable.length || 1;
  return {
    total: gradable.length, attempted, correct,
    coverage: Math.round((attempted / total) * 100),
    accuracy: attempted ? Math.round((correct / attempted) * 100) : 0
  };
}

// Colour band for an accuracy %: drives the pill/ring colour in cards.
function _accClass(acc, attempted) {
  if (!attempted) return 'none';
  if (acc >= 75) return 'good';
  if (acc >= 50) return 'mid';
  return 'low';
}

function updateMasteryBadge() {
  if (!selectedTopic) return;
  const m = chapterMastery(selectedTopic);
  const numEl = document.getElementById('mastery-num');
  const covEl = document.getElementById('coverage-num');
  const barEl = document.getElementById('mastery-bar');
  const covBarEl = document.getElementById('coverage-bar');
  if (numEl) numEl.textContent = m.attempted ? m.accuracy + '%' : '—';
  if (covEl) covEl.textContent = m.coverage + '%';
  if (barEl) barEl.style.width = Math.max(m.attempted ? m.accuracy : 0, 2) + '%';
  if (covBarEl) covBarEl.style.width = Math.max(m.coverage, 2) + '%';
}

function sectionHeatmap(topicId) {
  const notes = topicNotes(topicId);
  return notes.map(n => {
    const qs = appData.content.filter(c => c.linksTo === n.id && isQuizType(c));
    if (!qs.length) return null;
    let attempted = 0, correct = 0;
    qs.forEach(q => {
      const p = studyProgress[q.id];
      if (p && p.attempts > 0) {
        attempted++;
        if (p.lastResult === 'correct') correct++;
      }
    });
    return {
      id: n.id,
      name: n.subtopic,
      attempted,
      total: qs.length,
      accuracy: attempted ? Math.round((correct / attempted) * 100) : null
    };
  }).filter(Boolean);
}

function _shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function pickQuizPool(source, topicId) {
  let pool = [];
  if (source === 'daily') pool = buildDailyPlan().questions;
  else if (source === 'mixed') pool = mixedPracticePool();
  else if (source === 'mistakes') pool = getMistakeQuestions(topicId || null);
  else if (source === 'due') pool = getDueForReview(topicId || null);
  else if (source === 'bookmarks') pool = getBookmarkedQuestions().filter(isQuizType);
  else if (source === 'linked' && topicId) {
    const noteIds = new Set(topicNotes(topicId).map(n => n.id));
    pool = appData.content.filter(c => c.linksTo && noteIds.has(c.linksTo) && isQuizType(c) && !isDiagramMcq(c));
  } else if (source === 'diagrams') {
    pool = topicId
      ? diagramQuestions(topicId)
      : appData.content.filter(c => c.type !== 'note' && isDiagramMcq(c));
  } else {
    pool = gradableQuestions(topicId).filter(q => isQuizType(q) && !isDiagramMcq(q));
  }
  return pool;
}

// ===== TODAY'S REVISION — one tap, the app decides what to revise =====
const DAILY_PLAN_SIZE = 15;

function _todayKey() { return new Date().toISOString().slice(0, 10); }

/** Today's questions in priority order: due reviews → mistakes → new questions from the weakest chapters. */
function buildDailyPlan(size = DAILY_PLAN_SIZE) {
  const picked = new Map(); // id -> { q, tag }
  const add = (list, max, tag) => {
    for (const q of _shuffle(list)) {
      if (picked.size >= size || max <= 0) return;
      if (!picked.has(q.id) && isQuizType(q) && !isDiagramMcq(q)) { picked.set(q.id, { q, tag }); max--; }
    }
  };
  add(getDueForReview(null), 7, 'due');
  add(getMistakeQuestions(null), 4, 'mistake');

  // New questions: weakest started chapters first, then the last-opened chapter, then anything untouched.
  let lastId = null; try { lastId = localStorage.getItem('studyhub_last_topic'); } catch (e) {}
  const started = appData.topics
    .map(t => ({ t, m: chapterMastery(t.id) }))
    .filter(x => x.m.attempted && x.m.attempted < x.m.total)
    .sort((a, b) => a.m.accuracy - b.m.accuracy || a.m.coverage - b.m.coverage)
    .map(x => x.t.id);
  // An upcoming exam decides the focus: today's exam chapters come first.
  const focus = [...new Set([...examChaptersForToday(), ...started.slice(0, 2), lastId].filter(Boolean))];
  const fresh = topicId => gradableQuestions(topicId).filter(q => !studyProgress[q.id]);
  const focusTopics = [];
  for (const tid of focus) {
    const before = picked.size;
    add(fresh(tid), Math.ceil((size - picked.size) / 2), 'new');
    if (picked.size > before) focusTopics.push(tid);
  }
  if (picked.size < size) add(fresh(null), size - picked.size, 'new');

  const entries = [...picked.values()];
  const count = tag => entries.filter(e => e.tag === tag).length;
  return {
    questions: entries.map(e => e.q),
    due: count('due'), mistakes: count('mistake'), fresh: count('new'),
    focusTopics
  };
}

function dailyRevisionDoneToday() {
  try { return localStorage.getItem('studyhub_daily_done') === _todayKey(); } catch (e) { return false; }
}

function dailyRevisionCardHtml() {
  const plan = buildDailyPlan();
  if (!plan.questions.length) return '';
  const done = dailyRevisionDoneToday();
  const parts = [
    plan.due && `🔁 ${plan.due} due`,
    plan.mistakes && `📕 ${plan.mistakes} mistakes`,
    plan.fresh && `✨ ${plan.fresh} new`
  ].filter(Boolean).join(' · ');
  const focus = plan.focusTopics.map(id => appData.topics.find(t => t.id === id)).filter(Boolean)
    .map(t => `${t.icon || ''} ${escHtml(t.name)}`).join(', ');
  return `<div class="today-card${done ? ' today-done' : ''}" onclick="startQuizSession('daily', null, ${DAILY_PLAN_SIZE})">
      <div class="today-icon">${done ? '✅' : '🚀'}</div>
      <div class="today-body">
        <div class="today-label">${done ? 'Done for today — want a bonus round?' : "Today's Revision · about 10 minutes"}</div>
        <div class="today-title">${plan.questions.length} questions picked for you</div>
        <div class="today-sub">${parts}${focus ? ` — focus: ${focus}` : ''}</div>
      </div>
      <div class="today-go">${done ? 'Again →' : 'Start →'}</div>
    </div>`;
}

// ===== EXAM COUNTDOWN =====
// studyExams = [{ id, name, date: 'YYYY-MM-DD' (local), added: 'YYYY-MM-DD', topics: [topicId] }] in studyhub_exams.
// A chapter is "done" for an exam once it is revised (studyRevisions) on or after the day the exam was added.
// Each day the not-yet-revised chapters are spread over the days left, so all are covered before exam day.
function _localToday() { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); }
function _daysUntil(date) { return Math.round((Date.parse(date) - Date.parse(_localToday())) / 864e5); }
function saveExams() {
  try { localStorage.setItem('studyhub_exams', JSON.stringify(studyExams)); } catch (e) {}
  markSyncDirty();
}
function upcomingExams() {
  return studyExams.filter(x => !x.deleted && _daysUntil(x.date) >= 0).sort((a, b) => a.date.localeCompare(b.date));
}

function examStatus(x) {
  const days = _daysUntil(x.date);
  const topics = x.topics.filter(id => appData.topics.some(t => t.id === id));
  const done = topics.filter(id => (studyRevisions[id] || {}).last >= x.added);
  // Oldest-revised first (never-revised before anything), in the order the book has them.
  const left = topics.filter(id => !done.includes(id))
    .sort((a, b) => ((studyRevisions[a] || {}).last || '').localeCompare((studyRevisions[b] || {}).last || ''));
  // Revise until the day before; on exam day itself, anything still left.
  // Today's quota counts chapters already revised today, so finishing one doesn't pull in the next.
  const doneToday = done.filter(id => studyRevisions[id].last === _todayKey()).length;
  const perDay = Math.ceil((left.length + doneToday) / Math.max(days, 1));
  return { days, topics, done, left, perDay, today: left.slice(0, Math.max(perDay - doneToday, 0)) };
}

function examChaptersForToday() {
  return [...new Set(upcomingExams().flatMap(x => examStatus(x).today))];
}

function openExamForm() {
  const box = document.getElementById('exam-chapters');
  box.innerHTML = appData.subjects.map(s => {
    const ts = appData.topics.filter(t => t.subjectId === s.id);
    if (!ts.length) return '';
    return `<details><summary>${s.icon || ''} ${escHtml(s.name)}
        <button type="button" class="btn btn-sm btn-outline" onclick="event.preventDefault();this.closest('details').querySelectorAll('input').forEach(i=>i.checked=true);this.closest('details').open=true">All</button></summary>
      ${ts.map(t => `<label class="exam-ch"><input type="checkbox" name="t" value="${t.id}"> ${t.icon || ''} ${escHtml(t.name)}</label>`).join('')}
    </details>`;
  }).join('');
  const f = box.closest('form');
  f.reset();
  f.date.min = _localToday();
  openModal('modal-exam');
}

function saveExamFromForm(f) {
  const topics = [...f.querySelectorAll('input[name=t]:checked')].map(i => i.value);
  if (!topics.length) return showToast('error', 'Pick at least one chapter.');
  studyExams.push({ id: 'ex' + Date.now(), name: f.ename.value.trim(), date: f.date.value, added: _todayKey(), topics });
  saveExams();
  closeModal('modal-exam');
  showToast('success', `📅 ${f.ename.value.trim()} added — your daily plan now works towards it.`);
  renderMain();
}

function deleteExam(id) {
  const x = studyExams.find(e => e.id === id);
  if (!x || !confirm(`Remove "${x.name}"?`)) return;
  x.deleted = true; // kept as a marker so a sync merge doesn't bring it back
  saveExams();
  renderMain();
}

function _openChapter(topicId) {
  const t = appData.topics.find(x => x.id === topicId);
  const s = t && appData.subjects.find(x => x.id === t.subjectId);
  if (!s) return;
  selectedClass = s.classId; selectedSubject = s.id;
  navigateTo('content', t.id);
}

function examCountdownHtml() {
  const exams = upcomingExams();
  if (!exams.length) {
    return `<button class="exam-add-link" onclick="openExamForm()">📅 Got an exam coming? Add it and get a day-by-day plan</button>`;
  }
  return exams.map(x => {
    const st = examStatus(x);
    const pct = st.topics.length ? Math.round(st.done.length / st.topics.length * 100) : 0;
    const when = st.days === 0 ? 'Today!' : st.days === 1 ? 'Tomorrow' : `${st.days} days left`;
    const chip = id => { const t = appData.topics.find(y => y.id === id); return t ? `<button class="exam-chip" onclick="_openChapter('${id}')">${t.icon || ''} ${escHtml(t.name)}</button>` : ''; };
    const todayHtml = st.today.length
      ? `<div class="exam-today"><span>Revise today:</span> ${st.today.map(chip).join('')}</div>`
      : st.left.length
        ? `<div class="exam-today">✅ Today's chapters done! ${st.left.length} left for the coming days.</div>`
        : `<div class="exam-today">🎉 Every chapter revised — keep practising mistakes and due questions.</div>`;
    return `<div class="exam-card${st.days <= 3 ? ' exam-soon' : ''}">
      <div class="exam-top">
        <div class="exam-days"><b>${st.days}</b><span>${st.days === 1 ? 'day' : 'days'}</span></div>
        <div class="exam-body">
          <div class="exam-name">📅 ${escHtml(x.name)} · <span>${when}</span></div>
          <div class="progress-bar"><div class="progress-fill cov-good" style="width:${Math.max(pct, 2)}%"></div></div>
          <div class="exam-sub">${st.done.length}/${st.topics.length} chapters revised${st.left.length && st.days > 0 ? ` · about ${st.perDay} a day to finish in time` : ''}</div>
        </div>
        <button class="exam-del" onclick="deleteExam('${x.id}')" title="Remove exam">✕</button>
      </div>
      ${todayHtml}
      ${examPlanHtml(x)}
    </div>`;
  }).join('') + `<button class="exam-add-link" onclick="openExamForm()">＋ Add another exam</button>`;
}

function examPlanHtml(x) {
  const st = examStatus(x);
  const day = d => new Date(Date.now() + d * 864e5).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });
  const name = id => { const t = appData.topics.find(y => y.id === id); return t ? `${t.icon || ''} ${escHtml(t.name)}` : ''; };
  const rows = [[0, st.today]];
  const left = st.left.slice(st.today.length);
  for (let d = 1; d < st.days && left.length; d++) rows.push([d, left.splice(0, Math.ceil(left.length / (st.days - d)))]);
  return `<details class="exam-plan"><summary>📋 Day-by-day plan</summary><ol>
    ${rows.map(([d, ids]) => `<li><b>${d === 0 ? 'Today' : day(d)}</b> ${ids.length ? ids.map(name).join(', ') : '✅ done'}</li>`).join('')}
    ${left.length ? `<li><b>Exam day</b> ${left.map(name).join(', ')} — too many for the days left, squeeze these in</li>` : ''}
    <li class="exam-plan-day"><b>${st.days === 0 ? 'Today' : day(st.days)}</b> 📝 ${escHtml(x.name)}</li></ol></details>`;
}

// ===== FOCUS MODE =====
// One run at a time, kept in localStorage so a reload doesn't lose it:
//   focusRun = { label, slot, mins, phase: 'focus' | 'break', endAt, startedAt, distractions }
// While focusing, body.focus-on hides the games (Snowy, Princess World); leaving the app counts as a distraction.
// studyFocusLog = { 'YYYY-MM-DD': { mins, sessions, distractions, slots: [slotId] } } in studyhub_focus_log.
const FOCUS_BREAK_MINS = 5;
let focusRun = null, _focusTick = null, _wakeLock = null;
try { focusRun = JSON.parse(localStorage.getItem('studyhub_focus_run')); } catch (e) {}

function _saveFocusRun() {
  try { focusRun ? localStorage.setItem('studyhub_focus_run', JSON.stringify(focusRun)) : localStorage.removeItem('studyhub_focus_run'); } catch (e) {}
}
function saveFocusLog() {
  try { localStorage.setItem('studyhub_focus_log', JSON.stringify(studyFocusLog)); } catch (e) {}
  markSyncDirty();
}
function focusToday() { return studyFocusLog[_localToday()] || { mins: 0, sessions: 0, distractions: 0, slots: [] }; }
function _logFocus(mins, slot) {
  const d = focusToday();
  d.mins += mins;
  d.distractions += focusRun.distractions;
  if (slot !== undefined) { d.sessions++; if (slot && !d.slots.includes(slot)) d.slots.push(slot); }
  studyFocusLog[_localToday()] = d;
  saveFocusLog();
}

function openFocusForm() {
  const sel = document.getElementById('focus-what');
  sel.innerHTML = '<option value="">Anything</option>' + appData.subjects.map(s => `<option>${s.icon || ''} ${escHtml(s.name)}</option>`).join('');
  openModal('modal-focus');
}

function startFocus(label, mins, slot) {
  closeModal('modal-focus');
  focusRun = { label: label || 'Study time', slot: slot || null, mins, phase: 'focus', startedAt: Date.now(), endAt: Date.now() + mins * 6e4, distractions: 0 };
  _saveFocusRun();
  // Must run inside the tap: browsers only allow fullscreen from a user action. (iPhone has no fullscreen; that's fine.)
  if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(() => {});
  _focusResume();
  showToast('success', `🎯 ${mins} minutes of focus — games are hidden until the timer ends.`);
}

function _focusResume() {
  if (!focusRun) return;
  document.body.classList.toggle('focus-on', focusRun.phase === 'focus');
  if (navigator.wakeLock && document.visibilityState === 'visible') navigator.wakeLock.request('screen').then(l => { _wakeLock = l; }).catch(() => {});
  clearInterval(_focusTick);
  _focusTick = setInterval(_focusUpdate, 1000);
  _focusUpdate();
}

function _focusUpdate() {
  let bar = document.getElementById('focus-bar');
  if (!focusRun) { if (bar) bar.remove(); return; }
  const left = focusRun.endAt - Date.now();
  if (left <= 0) return focusRun.phase === 'focus' ? _focusFinished() : stopFocus();
  if (!bar) { bar = document.createElement('div'); bar.id = 'focus-bar'; bar.setAttribute('role', 'timer'); document.body.appendChild(bar); }
  if (bar.dataset.phase !== focusRun.phase) { // rebuild only on phase change, so the buttons stay tappable
    bar.dataset.phase = focusRun.phase;
    bar.innerHTML = focusRun.phase === 'focus'
      ? `<span class="fb-what">🎯 ${escHtml(focusRun.label)}</span><span class="fb-time"></span><span class="fb-away" title="Times you left the app"></span><button onclick="stopFocus()">Stop</button>`
      : `<span class="fb-what">☕ Break — stretch, drink water, say hi to Snowy</span><span class="fb-time"></span><button onclick="stopFocus()">Back to work</button>`;
  }
  bar.querySelector('.fb-time').textContent = `${Math.floor(left / 6e4)}:${String(Math.floor(left / 1000) % 60).padStart(2, '0')}`;
  const away = bar.querySelector('.fb-away');
  if (away) away.textContent = `📵 ${focusRun.distractions}`;
}

function _chime() {
  try {
    const c = new AudioContext(), o = c.createOscillator(), g = c.createGain();
    o.frequency.value = 880;
    g.gain.setValueAtTime(0.2, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + 1.2);
    o.connect(g).connect(c.destination);
    o.start(); o.stop(c.currentTime + 1.2);
  } catch (e) {}
  if (navigator.vibrate) navigator.vibrate(300);
}

function _focusFinished() {
  _logFocus(focusRun.mins, focusRun.slot);
  const away = focusRun.distractions;
  focusRun = { ...focusRun, phase: 'break', endAt: Date.now() + FOCUS_BREAK_MINS * 6e4 };
  _saveFocusRun();
  _chime();
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  _focusResume();
  showToast('success', `🎉 ${focusRun.mins} minutes done${away ? '' : ' without leaving once'}! ${FOCUS_BREAK_MINS}-minute break.`);
  if (currentView === 'home') renderMain();
}

function stopFocus() {
  if (!focusRun) return;
  if (focusRun.phase === 'focus') _logFocus(Math.floor((Date.now() - focusRun.startedAt) / 6e4)); // partial: minutes only
  else if (focusRun.endAt <= Date.now()) _chime(); // break over
  focusRun = null;
  _saveFocusRun();
  clearInterval(_focusTick);
  document.body.classList.remove('focus-on');
  if (_wakeLock) { _wakeLock.release().catch(() => {}); _wakeLock = null; }
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  _focusUpdate();
  if (currentView === 'home') renderMain();
}

document.addEventListener('visibilitychange', () => {
  if (!focusRun || focusRun.phase !== 'focus') return;
  if (document.hidden) { focusRun.distractions++; _saveFocusRun(); return; }
  _focusResume(); // the screen wake lock is dropped while hidden
  showToast('info', '👋 Welcome back — the timer kept going. Let\'s finish it!');
});

// ===== TIMETABLE =====
// studyTimetable = [{ id, days: [0-6, Sunday = 0], start: 'HH:MM', mins, what, deleted? }] in studyhub_timetable.
// what = a subject id, 'exam' (today's exam chapters) or 'daily' (Today's Revision).
const TT_DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
function saveTimetable() {
  try { localStorage.setItem('studyhub_timetable', JSON.stringify(studyTimetable)); } catch (e) {}
  markSyncDirty();
}
function _ttLabel(what) {
  if (what === 'exam') return '📅 Exam chapters';
  if (what === 'daily') return "🚀 Today's Revision";
  const s = appData.subjects.find(x => x.id === what);
  return s ? `${s.icon || ''} ${s.name}` : 'Study';
}
function _ttTime(hhmm, plus = 0) {
  const [h, m] = hhmm.split(':').map(Number), t = h * 60 + m + plus;
  return new Date(2000, 0, 1, Math.floor(t / 60) % 24, t % 60).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
}
const _ttSlots = () => studyTimetable.filter(s => !s.deleted).sort((a, b) => a.start.localeCompare(b.start));

function timetableCardHtml() {
  const f = focusToday();
  const focusBtn = `<button class="btn btn-sm btn-outline" onclick="openFocusForm()">🎯 Focus now</button>`;
  const slots = _ttSlots().filter(s => s.days.includes(new Date().getDay()));
  if (!_ttSlots().length) {
    return `<div class="tt-card tt-empty"><span>🗓 Plan your study time with a weekly timetable</span>
      <span><button class="btn btn-sm btn-primary" onclick="openTimetable()">Make timetable</button> ${focusBtn}</span></div>`;
  }
  const now = new Date(), nowMin = now.getHours() * 60 + now.getMinutes();
  const rows = slots.map(s => {
    const [h, m] = s.start.split(':').map(Number), st = h * 60 + m;
    const done = f.slots.includes(s.id), live = !done && nowMin >= st && nowMin < st + s.mins;
    const past = !done && nowMin >= st + s.mins;
    return `<div class="tt-row${done ? ' done' : live ? ' now' : past ? ' past' : ''}">
      <span class="tt-time">${_ttTime(s.start)}–${_ttTime(s.start, s.mins)}</span>
      <span class="tt-what">${escHtml(_ttLabel(s.what))}</span>
      ${done ? '<span class="tt-state">✅ Done</span>' : `<button class="btn btn-sm ${live ? 'btn-primary' : 'btn-outline'}" onclick="startSlot('${s.id}')">▶ ${live ? 'Start now' : 'Focus'}</button>`}
    </div>`;
  }).join('');
  return `<div class="tt-card">
    <div class="tt-head"><b>🗓 Today's timetable</b>
      <span class="tt-stat">${f.mins ? `⏱ ${f.mins} min focused today` : ''}</span>
      <span>${focusBtn} <button class="btn btn-sm btn-outline" onclick="openTimetable()">✏️ Edit</button></span></div>
    ${rows || '<div class="tt-row past">Nothing planned today — enjoy, or tap Focus now.</div>'}
  </div>`;
}

function startSlot(id) {
  const s = studyTimetable.find(x => x.id === id);
  if (!s) return;
  startFocus(_ttLabel(s.what).replace(/^\S+ /, ''), s.mins, s.id);
  if (s.what === 'exam') { const t = examChaptersForToday()[0]; if (t) _openChapter(t); }
  else if (s.what === 'daily') startQuizSession('daily', null, DAILY_PLAN_SIZE);
  else {
    const sub = appData.subjects.find(x => x.id === s.what);
    if (sub) { selectedClass = sub.classId; navigateTo('topics', sub.id); }
  }
}

function openTimetable() {
  const f = document.getElementById('tt-form');
  f.what.innerHTML = appData.subjects.map(s => `<option value="${s.id}">${s.icon || ''} ${escHtml(s.name)}</option>`).join('') +
    `<option value="exam">📅 Exam chapters (from the exam plan)</option><option value="daily">🚀 Today's Revision</option>`;
  renderTimetableList();
  openModal('modal-timetable');
}

function renderTimetableList() {
  const slots = _ttSlots();
  document.getElementById('tt-list').innerHTML = [1, 2, 3, 4, 5, 6, 0].map(d => {
    const ss = slots.filter(s => s.days.includes(d));
    return `<div class="tt-day"><b>${TT_DAYS[d]}</b><span>${ss.map(s => `<span class="tt-chip">${_ttTime(s.start)} ${escHtml(_ttLabel(s.what))} · ${s.mins}m
      <button type="button" onclick="deleteSlot('${s.id}')" title="Remove">✕</button></span>`).join('') || '<i>free</i>'}</span></div>`;
  }).join('');
}

function addSlotFromForm(f) {
  const days = [...f.querySelectorAll('input[name=d]:checked')].map(i => +i.value);
  if (!days.length) return showToast('error', 'Pick at least one day.');
  studyTimetable.push({ id: 'tt' + Date.now(), days, start: f.start.value, mins: +f.mins.value, what: f.what.value });
  saveTimetable();
  renderTimetableList();
  showToast('success', 'Added to your timetable.');
  if (currentView === 'home') renderMain();
}

function deleteSlot(id) {
  const s = studyTimetable.find(x => x.id === id);
  if (!s) return;
  s.deleted = true; // marker, so a sync merge doesn't bring it back
  saveTimetable();
  renderTimetableList();
  if (currentView === 'home') renderMain();
}

function startQuizSession(source, topicId, count) {
  const pool = pickQuizPool(source, topicId);
  if (!pool.length) {
    showToast('error', 'No questions available for this quiz.');
    return;
  }
  const ids = _shuffle(pool).slice(0, Math.min(count, pool.length)).map(q => q.id);
  quizSession = {
    source, topicId: topicId || null,
    ids, index: 0,
    answers: {},
    guessed: {},
    startedAt: Date.now(),
    qStartedAt: Date.now(),
    finished: false
  };
  currentView = 'quiz';
  render();
}

function quitQuizSession() {
  if (quizSession && !quizSession.finished && !confirm('Leave this quiz? Your answers so far are saved.')) return;
  quizSession = null;
  currentView = selectedTopic ? 'content' : 'home';
  render();
}

function currentQuizQuestion() {
  if (!quizSession || quizSession.finished) return null;
  const id = quizSession.ids[quizSession.index];
  return appData.content.find(c => c.id === id);
}

function quizMarkGuessed() {
  if (!quizSession) return;
  const q = currentQuizQuestion();
  if (!q || quizSession.answers[q.id] !== undefined) return;
  quizSession.guessed[q.id] = true;
  renderMain();
}

function quizToggleBookmark() {
  const q = currentQuizQuestion();
  if (!q) return;
  toggleRevisionMark(q.id);
  renderMain();
}

function quizSubmitAnswer(value) {
  const q = currentQuizQuestion();
  if (!q || quizSession.answers[q.id] !== undefined) return;
  const timeMs = Date.now() - quizSession.qStartedAt;
  let isCorrect = false;
  if (q.type === 'mcq') isCorrect = value === q.correctOption;
  else if (q.type === 'true_false') isCorrect = value === q.correctAnswer;
  else if (q.type === 'fill_blank') isCorrect = String(value).toLowerCase().trim() === String(q.blankAnswer || '').toLowerCase().trim();
  quizSession.answers[q.id] = { value, isCorrect, timeMs, guessed: !!quizSession.guessed[q.id] };
  recordAttempt(q.id, isCorrect, { guessed: !!quizSession.guessed[q.id], timeMs, inQuiz: true });
  renderMain();
}

function quizNext() {
  if (!quizSession) return;
  if (quizSession.index < quizSession.ids.length - 1) {
    quizSession.index++;
    quizSession.qStartedAt = Date.now();
    renderMain();
  } else {
    quizSession.finished = true;
    renderMain();
  }
}

function openQuizBuilder(prefill) {
  prefill = prefill || {};
  populateQuizBuilder(prefill);
  openModal('modal-quiz');
}

function populateQuizBuilder(prefill) {
  const topicSel = document.getElementById('quiz-topic');
  const sourceSel = document.getElementById('quiz-source');
  const countSel = document.getElementById('quiz-count');
  if (!topicSel) return;
  topicSel.innerHTML = '<option value="">All chapters</option>' +
    appData.topics.map(t => {
      const sub = appData.subjects.find(s => s.id === t.subjectId);
      return `<option value="${t.id}">${sub ? sub.icon + ' ' : ''}${escHtml(t.name)}</option>`;
    }).join('');
  if (prefill.topicId) topicSel.value = prefill.topicId;
  if (prefill.source) sourceSel.value = prefill.source;
  if (prefill.count) countSel.value = String(prefill.count);
  updateQuizBuilderHint();
}

function updateQuizBuilderHint() {
  const hint = document.getElementById('quiz-pool-hint');
  if (!hint) return;
  const source = document.getElementById('quiz-source').value;
  const topicId = document.getElementById('quiz-topic').value || null;
  const pool = pickQuizPool(source, topicId);
  hint.textContent = pool.length
    ? `${pool.length} question${pool.length > 1 ? 's' : ''} available in this pool`
    : 'No questions in this pool — try another source or chapter';
}

function retrySingleQuestion(qId) {
  const q = appData.content.find(c => c.id === qId);
  if (!q) return;
  selectedTopic = q.topicId;
  const t = appData.topics.find(x => x.id === q.topicId);
  if (t) { selectedSubject = t.subjectId; selectedClass = t.classId; }
  quizSession = {
    source: 'single', topicId: q.topicId,
    ids: [qId], index: 0, answers: {}, guessed: {},
    startedAt: Date.now(), qStartedAt: Date.now(), finished: false
  };
  currentView = 'quiz';
  render();
}

function launchQuizFromBuilder() {
  const source = document.getElementById('quiz-source').value;
  const topicId = document.getElementById('quiz-topic').value || null;
  const count = parseInt(document.getElementById('quiz-count').value, 10) || 10;
  closeModal('modal-quiz');
  if (topicId) {
    const t = appData.topics.find(x => x.id === topicId);
    if (t) {
      selectedClass = t.classId;
      selectedSubject = t.subjectId;
      selectedTopic = topicId;
    }
  }
  startQuizSession(source, topicId, count);
}

function resetAllProgress() {
  if (!confirm('Reset ALL progress across every subject? This clears every recorded attempt and score. This cannot be undone.')) return;
  studyProgress = {};
  saveProgress();
  showToast('success', '↺ All progress reset.');
  render();
}

function resetChapterProgress() {
  if (!selectedTopic) return;
  if (!confirm('Reset your progress for this chapter? This clears recorded attempts and scores for these questions.')) return;
  topicTextQuestions(selectedTopic).forEach(q => { delete studyProgress[q.id]; });
  saveProgress();
  showToast('success', '↺ Chapter progress reset.');
  renderContent(document.getElementById('main-content'));
}

// ============================================================
// TEXT FORMATTING — plain text, **markdown**, or safe HTML from editor
// ============================================================
const HTML_ALLOWED_TAGS = new Set([
  'P', 'BR', 'STRONG', 'B', 'EM', 'I', 'U', 'UL', 'OL', 'LI',
  'H3', 'H4', 'H5', 'BLOCKQUOTE', 'SUP', 'SUB', 'CODE', 'PRE',
  'SPAN', 'DIV', 'TABLE', 'THEAD', 'TBODY', 'TR', 'TH', 'TD', 'A', 'HR'
]);

function hasHtmlMarkup(str) {
  if (!str) return false;
  return /<(?:\/)?[a-z][a-z0-9]*\b[^>]*>/i.test(String(str));
}

function stripHtmlForSearch(str) {
  if (!str) return '';
  return String(str).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}

function sanitizeHtml(raw) {
  if (!raw) return '';
  const tpl = document.createElement('template');
  tpl.innerHTML = String(raw)
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/\son\w+\s*=\s*(['"])[^'"]*\1/gi, '')
    .replace(/javascript:/gi, '');

  function clean(node) {
    [...node.childNodes].forEach(child => {
      if (child.nodeType !== 1) return;
      if (!HTML_ALLOWED_TAGS.has(child.tagName)) {
        while (child.firstChild) child.parentNode.insertBefore(child.firstChild, child);
        child.remove();
        return;
      }
      [...child.attributes].forEach(attr => {
        const n = attr.name.toLowerCase();
        if (child.tagName === 'A' && n === 'href') {
          const href = attr.value.trim();
          if (!/^https?:\/\//i.test(href) && !/^mailto:/i.test(href)) child.removeAttribute('href');
        } else if (child.tagName === 'SPAN' && n === 'class' && /^chem-[-a-z0-9]+$/i.test(attr.value)) {
          /* keep chemistry math/highlight classes */
        } else if (n !== 'href') {
          child.removeAttribute(attr.name);
        }
      });
      clean(child);
    });
  }
  clean(tpl.content);
  return tpl.innerHTML;
}

// ---- real maths: $…$ / $$…$$ become KaTeX. Rich callers get a private-use token that survives escaping
// and is swapped for the rendered HTML by _mathExpand() once the final HTML string is built.
const _MATH_HTML = [], _MATH_IDX = new Map();
function _mathToken(tex, display) {
  if (typeof katex === 'undefined') return null;
  const key = (display ? 'D' : 'I') + tex;
  let i = _MATH_IDX.get(key);
  if (i === undefined) {
    try { _MATH_HTML.push(katex.renderToString(tex.trim(), { displayMode: display, throwOnError: false, strict: 'ignore' })); }
    catch (e) { return null; }
    i = _MATH_HTML.length - 1;
    _MATH_IDX.set(key, i);
  }
  return '\uE000' + String.fromCharCode(0xE100 + (i >> 6), 0xE100 + (i & 63)) + '\uE001';
}
function _mathExpand(html) {
  return typeof html === 'string' && html.indexOf('\uE000') >= 0
    ? html.replace(/\uE000([\uE100-\uF8FF])([\uE100-\uF8FF])\uE001/g, (_, a, b) => _MATH_HTML[((a.charCodeAt(0) - 0xE100) << 6) | (b.charCodeAt(0) - 0xE100)] || '')
    : html;
}

function cleanMathMarkup(str, rich) {
  if (!str) return '';
  let s = String(str);
  if (rich && typeof katex !== 'undefined') {
    const tk = (m, d) => _mathToken(m, d) || (d ? '$$' + m + '$$' : '$' + m + '$');
    s = s.replace(/\$\$([\s\S]+?)\$\$/g, (_, m) => tk(m, true)).replace(/\$([^$\n]+?)\$/g, (_, m) => tk(m, false));
  }
  // Block then inline math
  s = s.replace(/\$\$([^$]+)\$\$/g, (_, m) => cleanMathMarkup(m));
  s = s.replace(/\$([^$]+)\$/g, (_, m) => cleanMathMarkup(m));
  s = s.replace(/\\uwave\{([^}]*)\}/g, '**$1**');
  s = s.replace(/\\underline\{\\text\{([^}]*)\}\}/g, '**$1**');
  s = s.replace(/\\underline\{([^}]*)\}/g, '**$1**');
  s = s.replace(/\\text\{([^}]*)\}/g, '$1');
  s = s.replace(/\\mathrm\{([^}]*)\}/g, '$1');
  s = s.replace(/\\frac\{([^}]*)\}\{([^}]*)\}/g, '$1/$2');
  s = s.replace(/\\times/g, '×').replace(/\\,/g, ' ').replace(/\\;/g, ' ');
  s = s.replace(/\^\{([^}]*)\}/g, '^$1').replace(/_\{([^}]*)\}/g, '_$1');
  s = s.replace(/[{}\\]/g, '').replace(/\uE0FB/g, '{').replace(/\uE0FC/g, '}');
  s = s.replace(/uwave([a-z][a-z]*)/gi, '**$1**');
  s = s.replace(/underlinehspace\d+cm/gi, '____');
  // OCR spaced letters: "k i l o w a t t" → "kilowatt"
  s = s.replace(/(?:\b[a-zA-Z]\s+){2,}[a-zA-Z]\b/g, m => m.replace(/\s+/g, ''));
  // Preserve line breaks — collapsing all whitespace made notes one unreadable wall of text.
  return s.split('\n').map(line => line.replace(/[ \t]+/g, ' ').trimEnd()).join('\n').trim();
}

/** Plain text that may carry $maths$ (cheat sheets, mind maps, word cards). Only $-bearing strings take the KaTeX path. */
function mathText(t) {
  const s = String(t == null ? '' : t);
  return s.indexOf('$') >= 0 ? _mathExpand(escHtml(cleanMathMarkup(s, true))) : escHtml(s);
}

function inlineBoldHtml(str) {
  if (!str) return '';
  return String(str).split(/(\*\*[^*]+\*\*)/g).map(part => {
    const m = part.match(/^\*\*([^*]+)\*\*$/);
    return m ? '<strong>' + escHtml(m[1]) + '</strong>' : escHtml(part);
  }).join('');
}

function _isTableSeparatorRow(cells) {
  return cells.every(c => /^:?-{2,}:?$/.test(String(c).replace(/\*\*/g, '').trim()));
}

function renderMarkdownTableBlock(block) {
  const lines = block.split('\n').map(l => l.trim()).filter(l => l.includes('|'));
  if (lines.length < 2) return null;
  const rows = lines.map(line =>
    line.replace(/^\|/, '').replace(/\|$/, '').split('|').map(c => inlineBoldHtml(c.trim()))
  );
  let header = rows[0];
  let body = rows.slice(1);
  if (body.length && _isTableSeparatorRow(body[0].map(c => c.replace(/<[^>]+>/g, '')))) {
    body = body.slice(1);
  }
  let html = '<div class="note-table-wrap"><table class="note-table"><thead><tr>';
  html += header.map(c => '<th>' + c + '</th>').join('') + '</tr></thead><tbody>';
  for (const row of body) {
    html += '<tr>' + row.map(c => '<td>' + c + '</td>').join('') + '</tr>';
  }
  html += '</tbody></table></div>';
  return html;
}

function noteSectionClass(title) {
  const t = String(title).toLowerCase();
  if (t.includes('executive') || t.includes('summary')) return 'note-section-summary';
  if (t.includes('must know')) return 'note-section-mustknow';
  if (t.includes('chart') || t.includes('table')) return 'note-section-chart';
  if (t.includes('cornell') || t.includes('cue')) return 'note-section-cues';
  if (t.includes('definition') || t.includes('exam trap')) return 'note-section-traps';
  if (t.includes('linked question')) return 'note-section-mcq';
  if (t.includes('link')) return 'note-section-links';
  return 'note-section-default';
}

function renderNoteMarkdown(str) { return _mathExpand(_renderNoteMarkdown(str)); }
function _renderNoteMarkdown(str) {
  if (!str) return '';
  const raw = String(str);
  if (hasHtmlMarkup(raw)) return sanitizeHtml(raw);
  const text = cleanMathMarkup(raw, true);
  const blocks = text.split(/\n\n+/);
  const out = [];

  for (const block of blocks) {
    const b = block.trim();
    if (!b) continue;

    const fig = b.match(/^!\[[^\]]*\]\((images\/[\w\-\/.]+)\)$/);
    if (fig) { out.push('<figure class="note-fig"><img src="' + fig[1] + '" alt="Figure" loading="lazy"></figure>'); continue; }

    const nonEmptyLines = b.split('\n').filter(l => l.trim());
    if (nonEmptyLines.length >= 2 && nonEmptyLines.every(l => l.includes('|'))) {
      const table = renderMarkdownTableBlock(b);
      if (table) { out.push(table); continue; }
    }

    const nl = b.indexOf('\n');
    const firstLine = nl >= 0 ? b.slice(0, nl).trim() : b;
    const rest = nl >= 0 ? b.slice(nl + 1).trim() : '';
    const sec = firstLine.match(/^\*\*([^*]+):\*\*\s*(.*)$/);

    if (sec) {
      const title = sec[1].trim();
      const inline = sec[2].trim();
      let inner = '';
      if (inline) inner += '<p class="note-section-lead">' + inlineBoldHtml(inline) + '</p>';
      if (rest) inner += renderNoteMarkdown(rest);
      out.push(
        '<section class="note-section ' + noteSectionClass(title) + '">' +
        '<h4 class="note-section-title">' + inlineBoldHtml(title) + '</h4>' +
        (inner ? '<div class="note-section-body">' + inner + '</div>' : '') +
        '</section>'
      );
      continue;
    }

    const bareSec = firstLine.match(/^\*\*([^*]+)\*\*$/);
    if (bareSec && rest) {
      const title = bareSec[1].trim();
      const kind = noteSectionClass(title);
      if (kind !== 'note-section-default') {
        out.push(
          '<section class="note-section ' + kind + '">' +
          '<h4 class="note-section-title">' + inlineBoldHtml(title) + '</h4>' +
          '<div class="note-section-body">' + renderNoteMarkdown(rest) + '</div>' +
          '</section>'
        );
        continue;
      }
      out.push('<h4 class="note-subheading">' + inlineBoldHtml(title) + '</h4>');
      out.push(renderNoteMarkdown(rest));
      continue;
    }

    if (nonEmptyLines.length && nonEmptyLines.every(l => /^[•\-]\s/.test(l.trim()))) {
      out.push('<ul class="note-list">' + nonEmptyLines.map(l =>
        '<li>' + inlineBoldHtml(l.trim().replace(/^[•\-]\s+/, '')) + '</li>'
      ).join('') + '</ul>');
      continue;
    }

    out.push('<p>' + b.split('\n').map(l => inlineBoldHtml(l)).join('<br>') + '</p>');
  }
  return out.join('');
}

function fmtTextPlain(str) {
  if (!str) return '';
  return _mathExpand(escHtml(cleanMathMarkup(str, true))
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/!\[[^\]]*\]\((images\/[\w\-\/.]+)\)/g, '<img class="q-fig" src="$1" alt="Figure" loading="lazy">')
    .replace(/\n/g, '<br>'));
}

/** Render note/question fields: supports HTML from frontend editor or **markdown** fallback. */
function renderContentHtml(str) {
  if (!str) return '';
  const raw = String(str);
  if (hasHtmlMarkup(raw)) return sanitizeHtml(raw);
  return fmtTextPlain(raw);
}

function renderNoteHtml(str) {
  return renderNoteMarkdown(str);
}

function fmtText(str) {
  return renderContentHtml(str);
}

// ============================================================
// SHORT / LONG ANSWER — rich reading layout (tables, highlights)
// ============================================================
function _escRe(str) {
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function _qaHasCompareCue(text) {
  return /\b(vs\.?|versus|contrast|differentiate|compare|comparison|distinguish)\b/i.test(text || '');
}

function parseQaLabeledParts(text) {
  const re = /\(([a-z]|[ivx]+|\d+)\)\s*/gi;
  const matches = [...String(text).matchAll(re)];
  if (matches.length < 2) return null;
  const parts = [];
  for (let i = 0; i < matches.length; i++) {
    const label = matches[i][1].toLowerCase();
    const start = matches[i].index + matches[i][0].length;
    const end = i + 1 < matches.length ? matches[i + 1].index : text.length;
    let chunk = text.slice(start, end).trim().replace(/^[,;\s]+|[,;\s.]+$/g, '');
    let value = chunk;
    let detail = '';
    const dash = chunk.match(/^(.+?)\s*[—–-]\s*(.+)$/);
    if (dash) {
      value = dash[1].trim();
      detail = dash[2].trim().replace(/^[,;\s]+|[,;\s.]+$/g, '');
    }
    parts.push({ label: `(${label})`, value, detail });
  }
  return parts.length >= 2 ? parts : null;
}

function parseQaTwoSideComparison(answer, question) {
  if (!_qaHasCompareCue(question)) return null;
  const sentences = String(answer).match(/[^.!?]+[.!?]+/g);
  if (!sentences || sentences.length < 2) return null;
  const left = sentences[0].trim();
  const right = sentences.slice(1).join(' ').trim();
  const subject = s => {
    const m = s.match(/^(?:A|An|The)\s+([\w][\w\s/-]{0,40}?)(?:\s+(?:processes|splits|is|are|has|have|provides|yields|carries|measures|defines|occurs|violently|because|uses)\b|[,.])/i);
    if (m) return m[1].trim();
    const w = s.match(/^(\w+)/);
    return w ? w[1] : 'Item A';
  };
  return {
    left: { heading: subject(left), text: left },
    right: { heading: subject(right), text: right }
  };
}

function parseQaArrowRows(text) {
  const rows = [];
  const re = /([A-Za-z][A-Za-z\s/+-]{0,40}?)\s*(?:→|->|\u2192)\s*([A-Za-z][A-Za-z\s/+-]{0,40}?)(?=[,;.]|\s*$)/g;
  let m;
  while ((m = re.exec(text)) !== null) {
    rows.push({ from: m[1].trim(), to: m[2].trim() });
  }
  return rows.length >= 2 ? rows : null;
}

function highlightQaInline(text, keywords) {
  if (!text) return '';
  const pieces = String(text).split(/(\*\*[^*]+\*\*)/g);
  let s = pieces.map(part => {
    const m = part.match(/^\*\*([^*]+)\*\*$/);
    if (m) return '<strong class="qa-hl-strong">' + escHtml(m[1]) + '</strong>';
    return escHtml(part);
  }).join('');

  const uniqKw = [...new Set((keywords || []).map(k => String(k).trim()).filter(k => k.length > 1))]
    .sort((a, b) => b.length - a.length);
  for (const kw of uniqKw) {
    const re = new RegExp(`(${_escRe(kw)})`, 'gi');
    s = s.replace(re, '<span class="qa-hl-kw">$1</span>');
  }

  s = s.replace(/\b(\d+(?:\.\d+)?(?:\s*[×x]\s*10\^?[-+]?\d+)?)\s*(m\/s²|m\/s|km\/h|cm³|g\/cm³|kg\/m³|N|J|W|Pa|V|A|Ω|Hz|°C|K|mol|g|kg|cm|mm|km|s|min|h|m)\b/gi,
    '<span class="qa-hl-num">$1</span> <span class="qa-hl-unit">$2</span>');
  s = s.replace(/\b([A-Za-z][A-Za-z0-9]*)\s*=\s*([^,.;<\s][^,.;<]{0,80})/g,
    '<span class="qa-hl-formula"><span class="qa-hl-var">$1</span> = $2</span>');
  s = s.replace(/\b(is|are|means|refers to|defined as|called)\b/gi, '<span class="qa-hl-verb">$1</span>');
  s = s.replace(/\b(solid|liquid|gas|plasma|fusion|fission|xylem|phloem|osmosis|diffusion|velocity|acceleration|force|energy|power|density|pressure|temperature|wavelength|frequency|current|voltage|resistance)\b/gi,
    m => `<span class="qa-hl-term">${m}</span>`);
  return s;
}

function renderQaPartsTable(parts, keywords) {
  const hasDetail = parts.some(p => p.detail);
  let html = '<div class="qa-table-wrap"><table class="qa-table qa-table-parts"><thead><tr>';
  html += '<th>Part</th><th>Answer</th>';
  if (hasDetail) html += '<th>Explanation</th>';
  html += '</tr></thead><tbody>';
  for (const p of parts) {
    html += '<tr>';
    html += `<td><span class="qa-part-badge">${escHtml(p.label)}</span></td>`;
    html += `<td>${highlightQaInline(p.value, keywords)}</td>`;
    if (hasDetail) html += `<td class="qa-cell-detail">${p.detail ? highlightQaInline(p.detail, keywords) : '—'}</td>`;
    html += '</tr>';
  }
  html += '</tbody></table></div>';
  return html;
}

function renderQaCompareTable(cmp, keywords) {
  return `<div class="qa-table-wrap"><table class="qa-table qa-table-compare">
    <thead><tr><th>${highlightQaInline(cmp.left.heading, keywords)}</th><th>${highlightQaInline(cmp.right.heading, keywords)}</th></tr></thead>
    <tbody><tr>
      <td>${highlightQaInline(cmp.left.text, keywords)}</td>
      <td>${highlightQaInline(cmp.right.text, keywords)}</td>
    </tr></tbody></table></div>`;
}

function renderQaArrowTable(rows, keywords) {
  let html = '<div class="qa-table-wrap"><table class="qa-table qa-table-process"><thead><tr><th>From</th><th></th><th>To</th></tr></thead><tbody>';
  for (const r of rows) {
    html += `<tr><td>${highlightQaInline(r.from, keywords)}</td><td class="qa-arrow-cell">→</td><td>${highlightQaInline(r.to, keywords)}</td></tr>`;
  }
  html += '</tbody></table></div>';
  return html;
}

function renderQaRichParagraph(text, keywords) {
  const raw = cleanMathMarkup(text);
  const sentences = raw.match(/[^.!?]+[.!?]+|[^.!?]+$/g) || [raw];
  if (sentences.length === 1) {
    const def = raw.match(/^(.{2,80}?)\s+(is|are|means|refers to|defined as)\s+(.+)$/i);
    if (def) {
      return `<p class="qa-lead-def"><span class="qa-hl-term">${highlightQaInline(def[1], keywords)}</span> ${highlightQaInline(def[2] + ' ' + def[3], keywords)}</p>`;
    }
    return `<p class="qa-body-text">${highlightQaInline(raw, keywords)}</p>`;
  }
  return sentences.map((s, i) => {
    const t = s.trim();
    if (!t) return '';
    const cls = i === 0 ? 'qa-lead-def' : 'qa-body-text';
    return `<p class="${cls}">${highlightQaInline(t, keywords)}</p>`;
  }).join('');
}

function formatShortAnswerContent(raw, opts) { return _mathExpand(_formatShortAnswerContent(raw, opts)); }
function _formatShortAnswerContent(raw, opts) {
  opts = opts || {};
  if (!raw) return '';
  if (hasHtmlMarkup(raw)) {
    const html = sanitizeHtml(raw);
    return `<div class="qa-formatted-html">${html}</div>`;
  }

  const text = cleanMathMarkup(raw, true).trim();
  const keywords = opts.keywords || [];

  const parts = parseQaLabeledParts(text);
  if (parts) return renderQaPartsTable(parts, keywords);

  const cmp = parseQaTwoSideComparison(text, opts.question || '');
  if (cmp) return renderQaCompareTable(cmp, keywords);

  const arrows = parseQaArrowRows(text);
  if (arrows) return renderQaArrowTable(arrows, keywords);

  return renderQaRichParagraph(text, keywords);
}

function tfBtnClass(q, val, answered) {
  if (answered === undefined) return '';
  const correct = q.correctAnswer;
  if (val === correct) return 'selected-true';
  if (val === answered) return 'selected-false';
  return 'tf-muted';
}

function renderTfOptions(q, answered, onClick) {
  const disabled = answered !== undefined ? 'disabled' : '';
  const trueClick = answered === undefined ? onClick('true') : '';
  const falseClick = answered === undefined ? onClick('false') : '';
  let html = `<div class="tf-options" role="group" aria-label="True or False">`;
  html += `<button type="button" class="tf-btn ${tfBtnClass(q, 'true', answered)}" ${disabled} ${trueClick}>✅ True</button>`;
  html += `<button type="button" class="tf-btn ${tfBtnClass(q, 'false', answered)}" ${disabled} ${falseClick}>❌ False</button>`;
  html += `</div>`;
  if (answered !== undefined) {
    const ok = answered === q.correctAnswer;
    const correctLabel = q.correctAnswer === 'true' ? 'True' : 'False';
    html += `<div class="tf-verdict ${ok ? 'tf-verdict-ok' : 'tf-verdict-bad'}" role="status">`;
    html += ok
      ? '✅ <strong>Correct!</strong> Well done.'
      : `❌ <strong>Incorrect.</strong> The correct answer is <strong>${correctLabel}</strong>.`;
    html += `</div>`;
  }
  return html;
}

function tfAnswerDisplay(q) {
  let ans = (q.answer || '').trim();
  const prefix = q.correctAnswer === 'true' ? 'True' : 'False';
  if (!/^(true|false)\b/i.test(ans)) ans = `${prefix}. ${ans}`;
  else if (!/^true\.|^false\./i.test(ans)) {
    ans = ans.replace(/^(true|false)\b/i, m => m.charAt(0).toUpperCase() + m.slice(1).toLowerCase() + '.');
  }
  return ans;
}

// ============================================================
// BIDIRECTIONAL JUMP LINKS (notes <-> questions)
// ============================================================
function _flashEl(el) {
  if (!el) return;
  el.scrollIntoView({ behavior: 'smooth', block: 'center' });
  el.classList.remove('jump-flash');
  // force reflow so the animation can replay
  void el.offsetWidth;
  el.classList.add('jump-flash');
  setTimeout(() => el.classList.remove('jump-flash'), 1600);
}

function jumpToNote(noteId) {
  const revNotes = topicRevisionNotes(selectedTopic);
  const revIdx = revNotes.findIndex(n => n.id === noteId);
  if (revIdx >= 0) {
    noteIndex = revIdx;
    contentTab = 'revnotes';
  } else {
    const notes = sortedTopicNotes(selectedTopic);
    const idx = notes.findIndex(n => n.id === noteId);
    if (idx >= 0) noteIndex = idx;
    contentTab = 'notes';
  }
  userAnswers = {};
  delete notesCollapsed[noteId];
  renderContent(document.getElementById('main-content'));
  if (chapterViewMode === 'scroll') {
    setTimeout(() => _flashEl(document.getElementById('note-' + noteId)), 80);
  } else {
    setTimeout(() => _flashEl(document.getElementById('note-' + noteId)), 60);
  }
}

function jumpToQuestion(qId) {
  const q = appData.content.find(c => c.id === qId);
  if (!q) return;
  const topic = appData.topics.find(t => t.id === q.topicId);
  if (topic) {
    selectedClass = topic.classId;
    selectedSubject = topic.subjectId;
    selectedTopic = q.topicId;
  }
  currentView = 'content';
  contentTab = isDiagramMcq(q) ? 'diagrams'
    : (isNumericalQuestion(q) ? 'numerical' : (q.type === 'short_answer' ? 'qa' : 'questions'));
  questionFilter = 'all';
  userAnswers = {};
  if (isDiagramMcq(q)) {
    const diags = sortedDiagramQuestions(q.topicId);
    const dIdx = diags.findIndex(x => x.id === qId);
    if (dIdx >= 0) diagramIndex = dIdx;
  } else if (isNumericalQuestion(q)) {
    const numList = sortQuestionsByQuality(topicNumericalQuestions(q.topicId));
    const qIdx = numList.findIndex(x => x.id === qId);
    if (qIdx >= 0) questionIndex = qIdx;
  } else if (q.type === 'short_answer') {
    const qaList = sortQuestionsByQuality(topicShortAnswerQuestions(q.topicId));
    const qIdx = qaList.findIndex(x => x.id === qId);
    if (qIdx >= 0) questionIndex = qIdx;
  } else {
    const filtered = getFilteredQuestions(topicPracticeQuestions(q.topicId));
    const qIdx = filtered.findIndex(x => x.id === qId);
    if (qIdx >= 0) questionIndex = qIdx;
  }
  render();
  setTimeout(() => _flashEl(document.getElementById('qcard-' + qId)), chapterViewMode === 'scroll' ? 120 : 80);
}

function getQuestionsLinkedToNote(note) {
  if (!note) return [];
  const ids = new Set();
  const out = [];
  const pool = topicTextQuestions(note.topicId);
  for (const q of pool) {
    if (q.linksTo === note.id && isQuizType(q) && !ids.has(q.id)) {
      ids.add(q.id);
      out.push(q);
    }
  }
  if (Array.isArray(note.linkedQuestionIds)) {
    for (const qid of note.linkedQuestionIds) {
      if (ids.has(qid)) continue;
      const q = appData.content.find(c => c.id === qid && isQuizType(c));
      if (q) {
        ids.add(qid);
        out.push(q);
      }
    }
  }
  return out;
}

function practiceLinkedMcqs(noteId) {
  const note = appData.content.find(c => c.id === noteId);
  const linked = note ? getQuestionsLinkedToNote(note) : appData.content.filter(c => c.linksTo === noteId && isQuizType(c));
  if (!linked.length) return;
  if (note) selectedTopic = note.topicId;
  quizSession = {
    source: 'linked', topicId: selectedTopic,
    ids: _shuffle(linked).map(q => q.id),
    index: 0, answers: {}, guessed: {},
    startedAt: Date.now(), qStartedAt: Date.now(), finished: false
  };
  currentView = 'quiz';
  render();
}

function sourceChipHtml(source) {
  if (source === 'revision') {
    return ' <span class="src-chip" title="Expert revision note">Revision</span>';
  }
  if (source === 'icse' || source === 'neet') {
    return ' <span class="src-chip" title="ICSE textbook section — linked to practice MCQs">ICSE</span>';
  }
  if (source === 'bio_neet_olympiad') {
    return ' <span class="src-chip src-chip-bio" title="NEET/Olympiad-style keyword-rich Q&A">NEET/Oly</span>';
  }
  if (source === 'phy_neet_olympiad') {
    return ' <span class="src-chip src-chip-phy" title="Physics NEET/Olympiad elite Q&A bank">Elite Q&A</span>';
  }
  if (source === 'chem_neet_olympiad') {
    return ' <span class="src-chip src-chip-chem" title="Chemistry descriptive & analytical Q&A bank">Chem Q&A</span>';
  }
  if (source === 'geo_neet_olympiad') {
    return ' <span class="src-chip src-chip-geo" title="Geography descriptive & analytical Q&A bank">Geo Q&A</span>';
  }
  if (source === 'icse_300_practice') {
    return ' <span class="src-chip" title="ICSE practice Q&A bank">Practice</span>';
  }
  if (source === 'hist_figure') {
    return ' <span class="src-chip src-chip-hist" title="History figure identification Q&A">Figure Q&A</span>';
  }
  return '';
}

// Mind maps & cheat sheets from the generated pipelines carry cut-off fragments ("Blood → a fluid…")
// and note ids that no longer exist. Clean both once per chapter, in one place.
const _revisionAidCache = new Map();
const _isFragment = t => /…\s*$/.test(String(t || ''));

/** Keep a note link if the note exists; otherwise point it at the chapter note that best matches `hint`. */
function _resolveNoteId(topicId, noteId, hint) {
  if (noteId && appData.content.some(c => c.id === noteId && c.type === 'note')) return noteId;
  const words = new Set(String(hint || '').toLowerCase().match(/[a-z]{4,}/g) || []);
  let best = null, bestScore = 0;
  topicNotes(topicId).forEach(n => {
    const text = (n.subtopic + ' ' + String(n.content || '').slice(0, 800)).toLowerCase();
    let sc = 0;
    words.forEach(w => { if (text.includes(w)) sc++; });
    if (sc > bestScore) { bestScore = sc; best = n.id; }
  });
  return best;
}

function chapterMindmap(topicId) {
  const key = 'mm:' + topicId;
  if (!_revisionAidCache.has(key)) {
    const raw = _rawChapterMindmap(topicId);
    _revisionAidCache.set(key, raw && {
      ...raw,
      maps: raw.maps.map(m => ({
        ...m,
        branches: m.branches.map(b => {
          // Two data shapes exist: {label, concepts, noteIds, links[{id,rel}]} and the older
          // {title, bullets, noteRefs[{noteId}], links[{targetId,label}]} (geography).
          const label = b.label || b.title || '';
          let concepts = (b.concepts || b.bullets || []).filter(c => !_isFragment(c));
          const hint = label + ' ' + concepts.join(' ');
          const refs = b.noteIds || (b.noteRefs || []).map(r => r.noteId) || [];
          const ids = [...new Set((refs.length ? refs : [b.noteId || b.id]).map(id => _resolveNoteId(topicId, id, hint)).filter(Boolean))];
          const links = (b.links || []).map(l => typeof l === 'string' ? { id: l } : { id: l.id || l.targetId, rel: l.rel || l.label })
            .filter(l => l.id && !/^(relates to|leads to)/i.test(String(l.rel || '')));
          if (concepts.length < 2 && ids.length) {
            // Borrow short, complete bullet points from the linked note.
            const note = appData.content.find(c => c.id === ids[0]);
            const bullets = String(note && note.content || '').split('\n')
              .filter(l => /^\s*[•\-*]\s+/.test(l))
              .map(l => l.replace(/^\s*[•\-*]\s+/, '').replace(/\*\*/g, '').trim())
              .filter(l => l && l.length <= 80);
            concepts = [...concepts, ...bullets.filter(l => !concepts.includes(l))].slice(0, 4);
          }
          return { ...b, label, concepts, links, noteIds: ids, noteId: ids[0] };
        })
      }))
    });
  }
  return _revisionAidCache.get(key);
}

function chapterCheatsheet(topicId) {
  const key = 'cs:' + topicId;
  if (!_revisionAidCache.has(key)) {
    const rawAny = _rawChapterCheatsheet(topicId);
    const raw = rawAny && _sectionedCheatSheet(rawAny); // geography/history/civics use {topCram, sections}
    _revisionAidCache.set(key, raw && {
      ...raw,
      topTen: (raw.topTen || []).filter(t => !_isFragment(t)),
      groups: (raw.groups || []).map(g => ({
        ...g,
        items: (g.items || []).filter(it => !_isFragment(it.text))
          .map(it => it.noteId ? { ...it, noteId: _resolveNoteId(topicId, it.noteId, (it.term || '') + ' ' + it.text) } : it)
      })).filter(g => g.items.length)
    });
  }
  return _revisionAidCache.get(key);
}

function _rawChapterMindmap(topicId) {
  if (!topicId) return null;
  if (typeof MATH_MINDMAP_DATA !== 'undefined' && MATH_MINDMAP_DATA[topicId]) return MATH_MINDMAP_DATA[topicId];
  if (typeof PHYSICS_MINDMAP_DATA !== 'undefined' && PHYSICS_MINDMAP_DATA[topicId]) {
    return PHYSICS_MINDMAP_DATA[topicId];
  }
  if (typeof CHEMISTRY_MINDMAP_DATA !== 'undefined' && CHEMISTRY_MINDMAP_DATA[topicId]) {
    return CHEMISTRY_MINDMAP_DATA[topicId];
  }
  if (typeof GEOGRAPHY_MINDMAP_DATA !== 'undefined' && GEOGRAPHY_MINDMAP_DATA[topicId]) {
    return GEOGRAPHY_MINDMAP_DATA[topicId];
  }
  if (typeof HISTORY_MINDMAP_DATA !== 'undefined' && HISTORY_MINDMAP_DATA[topicId]) {
    return HISTORY_MINDMAP_DATA[topicId];
  }
  if (typeof CIVICS_MINDMAP_DATA !== 'undefined' && CIVICS_MINDMAP_DATA[topicId]) {
    return CIVICS_MINDMAP_DATA[topicId];
  }
  if (typeof BIOLOGY_MINDMAP_DATA !== 'undefined') {
    return BIOLOGY_MINDMAP_DATA[topicId] || null;
  }
  return null;
}

function _rawChapterCheatsheet(topicId) {
  if (!topicId) return null;
  if (typeof MATH_CHEATSHEET_DATA !== 'undefined' && MATH_CHEATSHEET_DATA[topicId]) return MATH_CHEATSHEET_DATA[topicId];
  if (typeof PHYSICS_CHEATSHEET_DATA !== 'undefined' && PHYSICS_CHEATSHEET_DATA[topicId]) {
    const base = PHYSICS_CHEATSHEET_DATA[topicId];
    const formulaGroup = typeof PHYSICS_FORMULA_GROUPS !== 'undefined'
      ? PHYSICS_FORMULA_GROUPS[topicId] : null;
    if (formulaGroup && !(base.groups || []).some(g => g.id === 'all-formulas')) {
      return { ...base, groups: [...(base.groups || []), formulaGroup] };
    }
    return base;
  }
  if (typeof CHEMISTRY_CHEATSHEET_DATA !== 'undefined' && CHEMISTRY_CHEATSHEET_DATA[topicId]) {
    return CHEMISTRY_CHEATSHEET_DATA[topicId];
  }
  if (typeof GEOGRAPHY_CHEATSHEET_DATA !== 'undefined' && GEOGRAPHY_CHEATSHEET_DATA[topicId]) {
    return GEOGRAPHY_CHEATSHEET_DATA[topicId];
  }
  if (typeof HISTORY_CHEATSHEET_DATA !== 'undefined' && HISTORY_CHEATSHEET_DATA[topicId]) {
    return HISTORY_CHEATSHEET_DATA[topicId];
  }
  if (typeof CIVICS_CHEATSHEET_DATA !== 'undefined' && CIVICS_CHEATSHEET_DATA[topicId]) {
    return CIVICS_CHEATSHEET_DATA[topicId];
  }
  if (typeof BIOLOGY_CHEATSHEET_DATA !== 'undefined') {
    return BIOLOGY_CHEATSHEET_DATA[topicId] || null;
  }
  return null;
}

/** History/civics generator emits {title, topCram, sections}; renderCheatSheet reads {chapterTitle, topTen, groups}. */
function _sectionedCheatSheet(cs) {
  if (cs.groups) return cs;
  return {
    ...cs,
    chapterTitle: cs.chapterTitle || String(cs.title || '').replace(/ — Cheat Sheet$/, ''),
    topTen: cs.topCram || [],
    groups: (cs.sections || []).filter(s => s.items && s.items.length)
      .map((s, i) => ({ id: 'sec' + (i + 1), title: s.title, items: s.items }))
  };
}

// ============================================================
// TIMELINE — per-chapter tab + subject-wide master timeline
// Data: HISTORY_TIMELINE_DATA[topicId] = [{year, sort, event, detail, noteId}]
// ============================================================
let timelineQuizMode = false;
let timelineChapterFilter = '';

const FIVE_W_KEYS = [['who', '👤 Who'], ['when', '📅 When'], ['where', '📍 Where'], ['what', '📌 What'], ['why', '❓ Why'], ['how', '⚙️ How']];

/** 5W1H snapshot grid shown at the top of an event note. */
function fiveWHtml(fw) {
  if (!fw) return '';
  return `<div class="five-w">${FIVE_W_KEYS.filter(([k]) => fw[k])
    .map(([k, label]) => `<div><b>${label}</b>${escHtml(fw[k])}</div>`).join('')}</div>`;
}

function historyTimelineFor(topicId) {
  return (typeof HISTORY_TIMELINE_DATA !== 'undefined' && HISTORY_TIMELINE_DATA[topicId]) || null;
}

function allTimelineEvents(subjectId) {
  if (typeof HISTORY_TIMELINE_DATA === 'undefined') return [];
  return appData.topics.filter(t => t.subjectId === subjectId)
    .flatMap(t => (HISTORY_TIMELINE_DATA[t.id] || []).map(e => ({ ...e, topicId: t.id })))
    .sort((a, b) => a.sort - b.sort);
}

function _centuryLabel(year) {
  const c = Math.floor((year - 1) / 100) + 1;
  const sfx = c % 10 === 1 && c !== 11 ? 'st' : c % 10 === 2 && c !== 12 ? 'nd' : c % 10 === 3 && c !== 13 ? 'rd' : 'th';
  return `${c}${sfx} century`;
}

function timelineHtml(events, showChapter) {
  let lastCentury = '';
  const rows = events.map(e => {
    const century = _centuryLabel(e.sort);
    const head = century !== lastCentury ? `<li class="tl-century">${century}</li>` : '';
    lastCentury = century;
    const t = showChapter ? appData.topics.find(x => x.id === e.topicId) : null;
    return `${head}<li class="tl-item" onclick="timelineClick(this,'${e.topicId}','${e.noteId || ''}')">
      <div class="tl-year">${escHtml(e.year)}</div>
      <div class="tl-card">
        <h4>${escHtml(e.event)}</h4>
        ${e.detail ? `<p>${escHtml(e.detail)}</p>` : ''}
        ${t ? `<span class="tl-chip">${t.icon || ''} ${escHtml(t.name)}</span>` : ''}
        ${notePage({ id: e.noteId }) ? `<span class="tl-chip">📖 ${escHtml(notePage({ id: e.noteId }))}</span>` : ''}
      </div>
    </li>`;
  }).join('');
  return `<ol class="tl${timelineQuizMode ? ' tl-quiz' : ''}">${rows}</ol>`;
}

function timelineToolbarHtml(count) {
  return `<div class="tl-toolbar">
    <span class="tl-count">${count} events</span>
    <label class="tl-toggle"><input type="checkbox" ${timelineQuizMode ? 'checked' : ''} onchange="timelineQuizMode=this.checked;render()"> 🙈 Self-test: hide events, tap to reveal</label>
  </div>`;
}

function timelineClick(el, topicId, noteId) {
  if (timelineQuizMode && !el.classList.contains('revealed')) { el.classList.add('revealed'); return; }
  if (!noteId) return;
  const topic = appData.topics.find(t => t.id === topicId);
  if (selectedTopic !== topicId || currentView !== 'content') {
    if (topic) { selectedClass = topic.classId; selectedSubject = topic.subjectId; }
    navigateTo('content', topicId);
  }
  jumpToNote(noteId);
}

function renderChapterTimeline(topicId) {
  const body = document.getElementById('content-body');
  const events = (historyTimelineFor(topicId) || []).map(e => ({ ...e, topicId }))
    .sort((a, b) => a.sort - b.sort);
  body.innerHTML = `<div class="fade-in tl-wrap">
    <p class="lead">Every date in this chapter, in order. Tap an event to open its notes.
      ${events.length >= 4 ? `<button class="btn btn-sm btn-primary" onclick="openSortGame('order:${topicId}')">🧩 Put them in order yourself</button>` : ''}</p>
    ${timelineToolbarHtml(events.length)}
    ${timelineHtml(events, false)}
  </div>`;
}

function renderMasterTimeline(el) {
  const sub = appData.subjects.find(s => s.id === selectedSubject);
  const all = allTimelineEvents(selectedSubject);
  const chapters = appData.topics.filter(t => t.subjectId === selectedSubject && historyTimelineFor(t.id));
  const events = timelineChapterFilter ? all.filter(e => e.topicId === timelineChapterFilter) : all;
  el.innerHTML = `<div class="fade-in tl-wrap">
    <div class="section-header"><h1>🕰️ ${escHtml(sub?.name || '')} — Master Timeline</h1></div>
    <p class="lead">The whole syllabus as one story, from the earliest date to the latest. Tap any event to jump to its notes.</p>
    <div class="tl-filter">
      <button class="tl-fchip ${!timelineChapterFilter ? 'active' : ''}" onclick="timelineChapterFilter='';render()">All chapters</button>
      ${chapters.map(t => `<button class="tl-fchip ${timelineChapterFilter === t.id ? 'active' : ''}" onclick="timelineChapterFilter='${t.id}';render()">${t.icon || ''} ${escHtml(t.name.replace(/^Ch (\d+):.*/, 'Ch $1'))}</button>`).join('')}
    </div>
    ${timelineToolbarHtml(events.length)}
    ${timelineHtml(events, true)}
  </div>`;
}

// ============================================================
// CHEMICAL INDEX — periodic table + cheat sheet of every element and compound in the book.
// Data: chemistry-elements.js (all 118), chemistry-index.js (book entries). Each side links to the other.
// ============================================================
const CI_CATS = [
  ['alkali', 'Alkali metals', 8], ['alkaline', 'Alkaline earth metals', 35], ['transition', 'Transition metals', 210],
  ['post', 'Other metals', 165], ['metalloid', 'Metalloids', 130], ['nonmetal', 'Non-metals', 50],
  ['halogen', 'Halogens', 280], ['noble', 'Noble gases', 320], ['lanthanide', 'Lanthanides', 190], ['actinide', 'Actinides', 250]
];
const CI_FILTERS = [['all', 'All'], ['elements', 'Elements'], ['oxide', 'Oxides'], ['acid', 'Acids'], ['base', 'Bases'], ['salt', 'Salts'], ['hydrate', 'Hydrates'], ['organic', 'Carbon compounds'], ['other', 'Gases & others']];
const CI_KIND = { oxide: 'Oxide', acid: 'Acid', base: 'Base', salt: 'Salt', hydrate: 'Hydrate', organic: 'Carbon compound', other: 'Gas / other', molecule: 'Element molecule' };
let ciTab = 'table', ciSel = 'H', ciFilter = 'all', ciQuery = '', ciMore = false;
let _ciItems = null;

const ciEl = sym => CHEM_ELEMENTS.find(e => e.sym === sym);
const ciAtomMass = sym => CHEM_BOOK_MASS[sym] ?? +ciEl(sym).mass;
const ciNum = n => String(+n.toFixed(1));
function ciSub(f) { return f.replace(/([A-Za-z)])(\d+)/g, (m, a, d) => a + [...d].map(c => '₀₁₂₃₄₅₆₇₈₉'[c]).join('')); }

/** Atom counts of a formula: brackets and hydrate dots (CuSO4·5H2O) included. */
function ciCounts(formula) {
  const total = {};
  formula.split('·').forEach(part => {
    const k = parseInt(part) || 1;
    const st = [{}];
    for (const m of part.replace(/^\d+/, '').matchAll(/([A-Z][a-z]?)(\d*)|\(|\)(\d*)/g)) {
      const top = st[st.length - 1];
      if (m[1]) top[m[1]] = (top[m[1]] || 0) + (+m[2] || 1);
      else if (m[0] === '(') st.push({});
      else { const inner = st.pop(), up = st[st.length - 1], n = +m[3] || 1; for (const s in inner) up[s] = (up[s] || 0) + inner[s] * n; }
    }
    for (const s in st[0]) total[s] = (total[s] || 0) + st[0][s] * k;
  });
  return total;
}

function ciItems() {
  if (!_ciItems) {
    _ciItems = [
      ...CHEM_BOOK_COMPOUNDS.map(([f, name, kind, desc, note]) => ({ f, name, kind: kind === 'gas' ? 'other' : kind, desc, note })),
      ...CHEM_BOOK_MOLECULES.map(([f, name, desc, note]) => ({ f, name, kind: 'molecule', desc, note }))
    ].map((c, i) => {
      const counts = ciCounts(c.f);
      return { ...c, i, counts, mass: Object.entries(counts).reduce((a, [s, n]) => a + n * ciAtomMass(s), 0) };
    });
  }
  return _ciItems;
}

/** Shells for the first 20 elements: 2, 8, 8, 2 (outer shell never above 8). */
function ciShells(z) {
  const out = []; let left = z;
  [2, 8, 8, 2].forEach(cap => { if (left > 0) { const n = Math.min(cap, left); out.push(n); left -= n; } });
  return out.join(', ');
}

function ciOpen() { navigateTo('chemindex', 'chemistry'); }

function renderChemIndex(el) {
  el.innerHTML = `<div class="fade-in ci-wrap">
    <div class="section-header"><h1>🧪 Chemical Index &amp; Periodic Table</h1></div>
    <p class="lead">${Object.keys(CHEM_BOOK_ELEMENTS).length} elements and ${ciItems().length} compounds and molecules from your book. Tap an element on the table to see it; every card links back to the table and to the notes.</p>
    <div class="ci-tabs" id="ci-tabs"></div>
    <div id="ci-tools"></div>
    <div id="ci-body"></div>
  </div>`;
  ciDraw();
}

function ciDraw() {
  const tabs = document.getElementById('ci-tabs');
  if (!tabs) return;
  tabs.innerHTML = [['table', '🔬 Periodic table'], ['sheet', '📋 Cheat sheet']]
    .map(([k, l]) => `<button class="tl-fchip ${ciTab === k ? 'active' : ''}" onclick="ciTab='${k}';ciDraw()">${l}</button>`).join('');
  document.getElementById('ci-tools').innerHTML = ciTab === 'sheet'
    ? `<input class="ci-search" type="search" placeholder="Search name, symbol or formula…" value="${escHtml(ciQuery)}" oninput="ciQuery=this.value;ciDrawList()">
       <div class="tl-filter">${CI_FILTERS.map(([k, l]) => `<button class="tl-fchip ${ciFilter === k ? 'active' : ''}" onclick="ciFilter='${k}';ciDraw()">${l}</button>`).join('')}</div>`
    : '';
  document.getElementById('ci-body').innerHTML = ciTab === 'table' ? ciTableHtml() : '<div id="ci-list"></div>';
  if (ciTab === 'sheet') ciDrawList();
}

function ciTableHtml() {
  const tiles = CHEM_ELEMENTS.map(e => `<button class="ci-tile ci-c-${e.cat}${CHEM_BOOK_ELEMENTS[e.sym] ? ' in-book' : ''}${e.sym === ciSel ? ' sel' : ''}" id="ci-t-${e.sym}" style="grid-row:${e.row};grid-column:${e.col}" onclick="ciPick('${e.sym}')" title="${e.name}"><i>${e.z}</i><b>${e.sym}</b><small>${e.name}</small></button>`).join('');
  return `<div class="ci-scroll"><div class="ci-table">${tiles}
      <div class="ci-mark" style="grid-row:6;grid-column:3">57–71</div><div class="ci-mark" style="grid-row:7;grid-column:3">89–103</div></div></div>
    <div class="ci-legend"><span class="ci-key">Bold outline = in your book</span>${CI_CATS.map(([k, l]) => `<span class="ci-c-${k}"><i></i>${l}</span>`).join('')}</div>
    <div class="ci-detail-wrap" id="ci-detail">${ciDetailHtml(ciSel)}</div>`;
}

function ciDetailHtml(sym) {
  const e = ciEl(sym), b = CHEM_BOOK_ELEMENTS[sym];
  const within = ciItems().filter(c => c.counts[sym]);
  const facts = ciFactsHtml(e, b);
  return `<div class="ci-detail ci-c-${e.cat}">
    <div class="ci-big"><i>${e.z}</i><b>${e.sym}</b></div>
    <div class="ci-detail-main">
      <h3>${e.name}${CHEM_LATIN[sym] ? ` <small>(${CHEM_LATIN[sym]})</small>` : ''}</h3>
      ${facts}
      <p>${b ? escHtml(b[1]) : 'Not covered in your Class 8 book — shown so you can see where it sits in the table.'}</p>
      ${within.length ? `<div class="ci-made"><span>In the book’s compounds:</span>${(ciMore ? within : within.slice(0, 8)).map(c => `<button class="ci-chip" onclick="ciOpenCard('ci-cp-${c.i}')">${ciSub(c.f)}</button>`).join('')}${!ciMore && within.length > 8 ? `<button class="ci-chip" onclick="ciMore=true;ciPick(ciSel)">+${within.length - 8} more</button>` : ''}</div>` : ''}
      ${b ? `<div class="ci-actions"><button class="btn btn-sm btn-primary" onclick="ciOpenCard('ci-el-${sym}')">📋 Cheat sheet entry</button><button class="btn btn-sm btn-outline" onclick="jumpToNoteFromMindmap('${b[2]}')">📖 Notes</button></div>` : ''}
    </div></div>`;
}

function ciFactsHtml(e, b) {
  const cat = CI_CATS.find(c => c[0] === e.cat)[1];
  const mass = ciNum(ciAtomMass(e.sym));
  const chips = [`Atomic number ${e.z}`, `Atomic mass ${mass}`];
  if (b && b[0] !== '—') chips.push(`Valency ${b[0]}`);
  chips.push(e.state, cat);
  if (e.z <= 20) {
    const a = e.sym === 'Cl' ? 35 : Math.round(ciAtomMass(e.sym));
    chips.push(`Shells ${ciShells(e.z)}`, `${e.z}p · ${a - e.z}n · ${e.z}e`);
  }
  return `<div class="ci-facts">${chips.map(c => `<span>${c}</span>`).join('')}</div>`;
}

function ciPick(sym) {
  if (sym !== ciSel) ciMore = false;
  ciSel = sym;
  document.querySelectorAll('.ci-tile.sel').forEach(t => t.classList.remove('sel'));
  document.getElementById('ci-t-' + sym)?.classList.add('sel');
  const d = document.getElementById('ci-detail');
  if (d) d.innerHTML = ciDetailHtml(sym);
}

function ciFlash(id) {
  const el = document.getElementById(id);
  if (!el) return;
  el.scrollIntoView({ behavior: 'smooth', block: 'center' });
  el.classList.remove('ci-flash'); void el.offsetWidth; el.classList.add('ci-flash');
}

/** Table → cheat sheet: switch tab, clear filters so the card is on the page, then scroll to it. */
function ciOpenCard(id) {
  ciTab = 'sheet'; ciFilter = 'all'; ciQuery = '';
  ciDraw();
  requestAnimationFrame(() => ciFlash(id));
}

/** Cheat sheet → table: switch tab, select the element, scroll to its tile. */
function ciShowOnTable(sym) {
  ciTab = 'table'; ciSel = sym;
  ciDraw();
  requestAnimationFrame(() => ciFlash('ci-t-' + sym));
}

function ciDrawList() {
  const box = document.getElementById('ci-list');
  if (!box) return;
  const q = ciQuery.trim().toLowerCase();
  const hit = (...t) => !q || t.join(' ').toLowerCase().includes(q);
  const showEl = ciFilter === 'all' || ciFilter === 'elements';
  const els = showEl ? CHEM_ELEMENTS.filter(e => CHEM_BOOK_ELEMENTS[e.sym] && hit(e.name, e.sym, CHEM_LATIN[e.sym] || '', CHEM_BOOK_ELEMENTS[e.sym][1])) : [];
  const items = ciItems().filter(c => (ciFilter === 'all' || ciFilter === c.kind || (ciFilter === 'elements' && c.kind === 'molecule')) && hit(c.name, c.f, ciSub(c.f), c.desc));
  let html = '';
  CI_CATS.forEach(([k, label]) => {
    const g = els.filter(e => e.cat === k);
    if (g.length) html += `<h3 class="ci-h ci-c-${k}"><i></i>${label} <small>${g.length}</small></h3><div class="ci-grid">${g.map(ciElementCardHtml).join('')}</div>`;
  });
  [['molecule', 'Molecules of elements & allotropes'], ['oxide', 'Oxides'], ['acid', 'Acids'], ['base', 'Bases'], ['salt', 'Salts'], ['hydrate', 'Hydrates'], ['organic', 'Carbon compounds'], ['other', 'Water, gases & others']].forEach(([k, label]) => {
    const g = items.filter(c => c.kind === k);
    if (g.length) html += `<h3 class="ci-h"><i></i>${label} <small>${g.length}</small></h3><div class="ci-grid">${g.map(ciCompoundCardHtml).join('')}</div>`;
  });
  box.innerHTML = html || '<div class="empty-state"><div class="empty-icon">🔍</div><h3>Nothing matches</h3></div>';
}

function ciElementCardHtml(e) {
  const b = CHEM_BOOK_ELEMENTS[e.sym];
  return `<article class="ci-card ci-c-${e.cat}" id="ci-el-${e.sym}">
    <div class="ci-big"><i>${e.z}</i><b>${e.sym}</b></div>
    <div class="ci-card-main">
      <h4>${e.name}${CHEM_LATIN[e.sym] ? ` <small>(${CHEM_LATIN[e.sym]})</small>` : ''}</h4>
      ${ciFactsHtml(e, b)}
      <p>${escHtml(b[1])}</p>
      <div class="ci-actions"><button class="btn btn-sm btn-outline" onclick="ciShowOnTable('${e.sym}')">📍 On periodic table</button><button class="btn btn-sm btn-outline" onclick="jumpToNoteFromMindmap('${b[2]}')">📖 Notes</button></div>
    </div></article>`;
}

function ciCompoundCardHtml(c) {
  const chips = Object.keys(c.counts).map(s => `<button class="ci-chip ci-c-${ciEl(s).cat}" onclick="ciShowOnTable('${s}')" title="Show ${ciEl(s).name} on the periodic table">${s} <small>${ciEl(s).name}</small></button>`).join('');
  return `<article class="ci-card" id="ci-cp-${c.i}">
    <div class="ci-formula">${ciSub(c.f)}</div>
    <div class="ci-card-main">
      <h4>${escHtml(c.name)}</h4>
      <div class="ci-facts"><span>${CI_KIND[c.kind]}</span><span>${c.kind === 'molecule' ? 'Molecular' : 'Formula'} mass ${ciNum(c.mass)} u</span></div>
      <p>${escHtml(c.desc)}</p>
      <div class="ci-made"><span>Made of:</span>${chips}</div>
      <div class="ci-actions"><button class="btn btn-sm btn-outline" onclick="jumpToNoteFromMindmap('${c.note}')">📖 Notes</button></div>
    </div></article>`;
}

function isDiagramMcq(q) {
  return !!(q && q.image);
}

function diagramQuestions(topicId) {
  const all = appData.content.filter(c =>
    c.topicId === topicId && c.type !== 'note' && isDiagramMcq(c)
  );
  if (isBiologyTopic(topicId)) {
    const pipeline = all.filter(isBiologyOlympiadQuiz);
    return pipeline.length ? pipeline : all;
  }
  return all;
}

function textQuestions(topicId) {
  return topicTextQuestions(topicId);
}

function mcqImageHtml(q) {
  if (!q.image) return '';
  const cap = q.caption ? `<div class="mcq-img-caption">${escHtml(q.caption)}</div>` : '';
  return `<div class="mcq-image-wrap"><img class="mcq-image" src="${escHtml(q.image)}" alt="Textbook diagram" loading="lazy">${cap}</div>`;
}

function noteSortKey(n) {
  if (n.source === 'ocr_supplement') return [2, n.order || 0, n.subtopic || ''];   // the ➕ extras come last, in book order
  const textbook = n.source === 'icse' || n.source === 'neet';
  const m = /^(\d+)\./.exec(n.subtopic || '');
  const num = m ? parseInt(m[1], 10) : 999;
  return [textbook ? 0 : 1, num, n.subtopic || ''];
}

function sortedTopicNotes(topicId) {
  return [...topicNotes(topicId)].sort((a, b) => {
    const ka = noteSortKey(a), kb = noteSortKey(b);
    return ka[0] - kb[0] || ka[1] - kb[1] || ka[2].localeCompare(kb[2]);
  });
}

function getFilteredQuestions(questions) {
  const filteredRaw = questionFilter === 'all'
    ? questions
    : questionFilter === 'top'
      ? questions.filter(q => getQuestionQuality(q).stars >= 4)
      : questionFilter === 'numerical'
        ? questions.filter(isNumericalQuestion)
        : questions.filter(q => q.type === questionFilter);
  return sortQuestionsByQuality(filteredRaw);
}

function sortedDiagramQuestions(topicId) {
  return diagramQuestions(topicId).slice().sort((a, b) =>
    (a.image || '').localeCompare(b.image || '') || (a.id || '').localeCompare(b.id || '')
  );
}

function clampCardIndex(idx, total) {
  if (total <= 0) return 0;
  return Math.max(0, Math.min(idx, total - 1));
}

function loadChapterViewMode() {
  try {
    const m = localStorage.getItem('studyhub_chapter_view');
    if (m === 'scroll' || m === 'pager') chapterViewMode = m;
  } catch (e) {}
}

function setChapterViewMode(mode) {
  if (mode !== 'pager' && mode !== 'scroll') return;
  chapterViewMode = mode;
  try { localStorage.setItem('studyhub_chapter_view', mode); } catch (e) {}
  renderContent(document.getElementById('main-content'));
}

let studyZoom = 1;
try { studyZoom = parseFloat(localStorage.getItem('studyhub_zoom')) || 1; } catch (e) {}
function setZoom(d) {
  studyZoom = d ? Math.min(2, Math.max(0.8, Math.round((studyZoom + d) * 10) / 10)) : 1;
  try { localStorage.setItem('studyhub_zoom', studyZoom); } catch (e) {}
  document.documentElement.style.setProperty('--z', studyZoom);
  const l = document.getElementById('zoom-label');
  if (l) l.textContent = Math.round(studyZoom * 100) + '%';
}
document.documentElement.style.setProperty('--z', studyZoom);

function chapterViewModeHtml() {
  if (contentTab !== 'notes' && contentTab !== 'questions' && contentTab !== 'qa' && contentTab !== 'numerical') return '';
  return `<div class="chapter-view-toggle" role="group" aria-label="View mode">
    <button type="button" class="view-mode-btn ${chapterViewMode === 'pager' ? 'active' : ''}" onclick="setChapterViewMode('pager')" title="Show one note or question at a time">📄 One at a time</button>
    <button type="button" class="view-mode-btn ${chapterViewMode === 'scroll' ? 'active' : ''}" onclick="setChapterViewMode('scroll')" title="Scroll through all items continuously">📜 Continuous scroll</button>
    <span class="zoom-ctl"><button type="button" class="view-mode-btn" onclick="setZoom(-0.1)" title="Smaller text">A−</button><button type="button" class="view-mode-btn" id="zoom-label" onclick="setZoom(0)" title="Reset zoom">${Math.round(studyZoom * 100)}%</button><button type="button" class="view-mode-btn" onclick="setZoom(0.1)" title="Bigger text">A+</button></span>
  </div>`;
}

function cardPagerHtml(current, total, prevFn, nextFn, label) {
  if (total <= 1) return '';
  return `<div class="card-pager" role="navigation" aria-label="${escHtml(label)} navigation">
    <button type="button" class="btn btn-sm btn-outline" onclick="${prevFn}()" ${current <= 0 ? 'disabled' : ''}>← Prev</button>
    <span class="card-pager-meta">${escHtml(label)} <strong>${current + 1}</strong> <span class="card-pager-of">of</span> ${total}</span>
    <button type="button" class="btn btn-sm btn-outline" onclick="${nextFn}()" ${current >= total - 1 ? 'disabled' : ''}>Next →</button>
  </div>`;
}

function scrollContentTop() {
  const main = document.getElementById('main-content');
  if (main) main.scrollTo({ top: 0, behavior: 'smooth' });
}

function prevNoteCard() {
  if (noteIndex > 0) {
    if (typeof snowyOnPrevNote === 'function') snowyOnPrevNote();
    if (typeof princessOnPrevNote === 'function') princessOnPrevNote();
    noteIndex--;
    renderContent(document.getElementById('main-content'));
    scrollContentTop();
  }
}
function nextNoteCard() {
  const notes = contentTab === 'revnotes' ? topicRevisionNotes(selectedTopic) : sortedTopicNotes(selectedTopic);
  if (noteIndex < notes.length - 1) {
    if (typeof snowyOnNextNote === 'function') snowyOnNextNote();
    if (typeof princessOnNextNote === 'function') princessOnNextNote();
    noteIndex++;
    renderContent(document.getElementById('main-content'));
    scrollContentTop();
  }
}
function prevQuestionCard() {
  if (questionIndex > 0) {
    questionIndex--;
    renderContent(document.getElementById('main-content'));
    scrollContentTop();
  }
}
function activeQuestionList() {
  if (contentTab === 'qa') {
    return sortQuestionsByQuality(topicShortAnswerQuestions(selectedTopic));
  }
  if (contentTab === 'numerical') {
    return sortQuestionsByQuality(topicNumericalQuestions(selectedTopic));
  }
  return getFilteredQuestions(topicPracticeQuestions(selectedTopic));
}

function nextQuestionCard() {
  const filtered = activeQuestionList();
  if (questionIndex < filtered.length - 1) {
    questionIndex++;
    renderContent(document.getElementById('main-content'));
    scrollContentTop();
  }
}
function prevDiagramCard() {
  if (diagramIndex > 0) {
    diagramIndex--;
    renderContent(document.getElementById('main-content'));
    scrollContentTop();
  }
}
function nextDiagramCard() {
  const diags = sortedDiagramQuestions(selectedTopic);
  if (diagramIndex < diags.length - 1) {
    diagramIndex++;
    renderContent(document.getElementById('main-content'));
    scrollContentTop();
  }
}

function handleContentPagerKeys(e) {
  if (chapterViewMode === 'scroll') return;
  if (e.target.matches('input, textarea, select, [contenteditable="true"]')) return;
  if (currentView !== 'content' || !selectedTopic) return;
  if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
  const prev = e.key === 'ArrowLeft';
  if (contentTab === 'notes' || contentTab === 'revnotes') { prev ? prevNoteCard() : nextNoteCard(); e.preventDefault(); }
  else if (contentTab === 'questions' || contentTab === 'qa' || contentTab === 'numerical') { prev ? prevQuestionCard() : nextQuestionCard(); e.preventDefault(); }
  else if (contentTab === 'diagrams') { prev ? prevDiagramCard() : nextDiagramCard(); e.preventDefault(); }
}

const Q_TYPE_SHORT = { mcq:'MCQ', true_false:'T/F', fill_blank:'Fill', short_answer:'Q&A', match:'Match' };

const QUALITY_LEVELS = { 5: 'Olympiad', 4: 'NEET UG', 3: 'ICSE Class 8', 2: 'Practice', 1: 'Draft' };

function getAutoQuestionQuality(q) {
  if (q && q.qualityStars >= 1 && q.qualityStars <= 5) {
    return {
      stars: q.qualityStars,
      level: q.qualityLevel || QUALITY_LEVELS[q.qualityStars] || 'ICSE Class 8',
      source: 'auto'
    };
  }
  const stem = (q && q.question) || '';
  const sub = ((q && q.subtopic) || '').toLowerCase();
  const id = (q && q.id) || '';
  let stars = 3;
  if ((id.startsWith('phy-s') && (id.includes('-ar') || id.includes('-up') || id.includes('-tf'))) ||
      sub.includes('upgrade mcq') || sub.includes('assertion-reason')) {
    stars = 5;
  } else if (sub.includes('single correct') || sub.includes('statement')) {
    stars = 4;
  }
  if (/Consider the following statements|How many of the above|State two important|Why is .+ important in this chapter/i.test(stem)) {
    stars = Math.min(stars, 2);
  }
  if (stem.length > 280) stars -= 2;
  else if (stem.length > 220) stars -= 1;
  if (!(q && q.answer) || String(q.answer).length < 20) stars = Math.min(stars, 2);
  stars = Math.max(1, Math.min(5, stars));
  return { stars, level: QUALITY_LEVELS[stars], source: 'auto' };
}

function getQuestionQuality(q) {
  const stats = q && q.id ? getQuestionRatingStats(q.id) : null;
  if (stats && stats.count > 0) {
    const stars = Math.max(1, Math.min(5, Math.round(stats.avg)));
    return {
      stars,
      level: 'Community avg',
      avg: stats.avg,
      count: stats.count,
      yours: stats.yours,
      source: 'community'
    };
  }
  return getAutoQuestionQuality(q);
}

function qualityBadgeHtml(q) {
  const qm = getQuestionQuality(q);
  const filled = Math.round(qm.source === 'community' ? qm.avg : qm.stars);
  const stars = '★'.repeat(filled) + '☆'.repeat(5 - filled);
  const title = qm.source === 'community'
    ? ('Community average ' + qm.avg + '/5 (' + qm.count + ' rating' + (qm.count === 1 ? '' : 's') + ')')
    : (qm.level + ' quality (auto)');
  const meta = qm.source === 'community' ? `<span class="quality-level">${qm.avg} (${qm.count})</span>` : `<span class="quality-level">${escHtml(qm.level)}</span>`;
  return `<span class="quality-badge q-quality-${filled}" title="${escHtml(title)}">${stars}${meta}</span>`;
}

function userRateRowHtml(q) {
  const stats = getQuestionRatingStats(q.id);
  const yours = stats && stats.yours ? stats.yours : 0;
  let btns = '';
  for (let s = 1; s <= 5; s++) {
    const active = yours >= s ? ' user-star-active' : '';
    btns += `<button type="button" class="user-star${active}" title="Rate ${s}/5" onclick="rateQuestion('${q.id}',${s})">★</button>`;
  }
  const avgTxt = stats
    ? `Avg ${stats.avg}/5 · ${stats.count} rating${stats.count === 1 ? '' : 's'}${stats.yours ? ' · yours: ' + stats.yours : ''}`
    : 'Tap to rate this question (syncs via GitHub)';
  return `<div class="user-rate-row"><span class="user-rate-label">Your rating:</span>${btns}<span class="user-rate-meta">${avgTxt}</span></div>`;
}

function sortQuestionsByQuality(list) {
  return list.slice().sort((a, b) => {
    const diff = getQuestionQuality(b).stars - getQuestionQuality(a).stars;
    if (diff !== 0) return diff;
    return (a.subtopic || '').localeCompare(b.subtopic || '');
  });
}

// ============================================================
// NOTE FOLDING (collapse / expand concept cards)
// ============================================================
let notesCollapsed = {}; // noteId -> true when folded

function toggleNote(id) {
  const el = document.getElementById('note-' + id);
  if (!el) return;
  const collapsed = el.classList.toggle('collapsed'); // CSS-only fold, no re-render
  if (collapsed) notesCollapsed[id] = true; else delete notesCollapsed[id];
}

function toggleAllNotes() {
  const notes = topicNotes(selectedTopic);
  const allFolded = notes.every(n => notesCollapsed[n.id]);
  if (allFolded) notesCollapsed = {};
  else notes.forEach(n => { notesCollapsed[n.id] = true; });
  renderNotes();
}

// ============================================================
// NAVIGATION
// ============================================================
function navigateTo(view, id) {
  if (!appReady || !appData) {
    pendingNavigation = { view, id };
    return;
  }
  dismissMobileSidebar();
  if (currentView === 'quiz' && quizSession && !quizSession.finished) {
    if (!confirm('Leave this quiz? Your answers so far are saved.')) return;
    quizSession = null;
  }
  if (currentView === 'exam' && examSession) {
    if (examSession.phase === 'active') {
      if (!confirm('Leave the mock test? Your progress in this session will be lost.')) return;
    }
    if (typeof stopExamTimer === 'function') stopExamTimer();
    examSession = null;
    if (typeof updateExamModeClass === 'function') updateExamModeClass();
  }
  if (view === 'home') clearQuestionSearch();
  clearLocalSearch();
  currentView = view;
  userAnswers = {};
  if (view === 'home') { selectedClass = null; selectedSubject = null; selectedTopic = null; }
  if (view === 'subjects') { selectedClass = id; selectedSubject = null; selectedTopic = null; }
  if (view === 'topics') { selectedSubject = id; selectedTopic = null; }
  if (view === 'content') {
    selectedTopic = id; contentTab = 'notes'; questionFilter = 'all'; mindMapIndex = 0; activeWordId = null; wordCardOrder = [];
    noteIndex = 0; questionIndex = 0; diagramIndex = 0;
    try { localStorage.setItem('studyhub_last_topic', id); } catch (e) {}
    if (typeof snowyOnTopicEnter === 'function') snowyOnTopicEnter(id);
    if (typeof princessOnTopicEnter === 'function') princessOnTopicEnter(id);
  }
  if (view === 'timeline' || view === 'chemindex') { selectedSubject = id; selectedTopic = null; }
  if (view === 'revision') revisionTab = id || revisionTab || 'mistakes';
  render();
}

function render() {
  applyAccent();
  renderBreadcrumb();
  renderSidebar();
  renderMain();
}

function renderBreadcrumb() {
  const bc = document.getElementById('breadcrumb');
  let html = `<span onclick="navigateTo('home')">🏠 Home</span>`;
  if (selectedClass) {
    const cls = appData.classes.find(c=>c.id===selectedClass);
    html += `<span class="sep">›</span><span onclick="navigateTo('subjects','${selectedClass}')">${cls?.name||selectedClass}</span>`;
  }
  if (selectedSubject) {
    const sub = appData.subjects.find(s=>s.id===selectedSubject);
    html += `<span class="sep">›</span><span onclick="navigateTo('topics','${selectedSubject}')">${sub?.icon||''} ${sub?.name||selectedSubject}</span>`;
  }
  if (selectedTopic && currentView !== 'revision' && currentView !== 'quiz' && currentView !== 'offline') {
    const t = appData.topics.find(t=>t.id===selectedTopic);
    html += `<span class="sep">›</span><span class="active">${t?.icon||''} ${t?.name||selectedTopic}</span>`;
  }
  if (currentView === 'chemindex') {
    html += `<span class="sep">›</span><span class="active">🧪 Chemical Index</span>`;
  }
  if (currentView === 'timeline') {
    html += `<span class="sep">›</span><span class="active">🕰️ Master Timeline</span>`;
  }
  if (currentView === 'revision') {
    html += `<span class="sep">›</span><span class="active">📕 Revision</span>`;
  }
  if (currentView === 'quiz') {
    html += `<span class="sep">›</span><span class="active">▶ Practice Quiz</span>`;
  }
  if (currentView === 'search') {
    html += `<span class="sep">›</span><span class="active">🔍 Search</span>`;
  }
  if (currentView === 'exam') {
    html += `<span class="sep">›</span><span class="active">📝 Mock Test</span>`;
  }
  if (currentView === 'offline') {
    html += `<span class="sep">›</span><span class="active">📡 Offline</span>`;
  }
  bc.innerHTML = html;
}

function renderSidebar() {
  const mistakeN = getMistakeQuestions().length;
  const revisionNav = document.querySelector('.sidebar-revision');
  if (revisionNav) {
    revisionNav.innerHTML = `
      <div class="nav-item ${currentView === 'exam' ? 'active' : ''}" onclick="openExamPanel()">
        <span class="icon">📝</span> Mock Test
        <span class="badge">CBT</span>
      </div>
      <div class="nav-item ${currentView === 'revision' ? 'active' : ''}" onclick="navigateTo('revision','mistakes')">
        <span class="icon">📕</span> Revision
        ${mistakeN ? `<span class="badge">${mistakeN}</span>` : ''}
      </div>
      <div class="nav-item ${currentView === 'offline' ? 'active' : ''}" onclick="navigateTo('offline')">
        <span class="icon">📡</span> Offline
        <span class="badge ${navigator.onLine ? 'badge-online' : 'badge-offline'}">${navigator.onLine ? 'Online' : 'Offline'}</span>
      </div>`;
  }
  // Classes
  const classNav = document.getElementById('class-nav');
  classNav.innerHTML = appData.classes.map(c => `
    <div class="nav-item ${selectedClass===c.id?'active':''}" onclick="navigateTo('subjects','${c.id}')">
      <span class="icon">${c.icon}</span> ${c.name}
    </div>
  `).join('');

  // Subjects
  const subSection = document.getElementById('subject-nav-section');
  const subNav = document.getElementById('subject-nav');
  if (selectedClass) {
    subSection.style.display = 'block';
    const subs = appData.subjects.filter(s=>s.classId===selectedClass);
    subNav.innerHTML = subs.map(s => `
      <div class="nav-item ${selectedSubject===s.id?'active':''}" onclick="navigateTo('topics','${s.id}')">
        <span class="icon">${s.icon}</span> ${s.name}
        <span class="badge">${appData.topics.filter(t=>t.subjectId===s.id).length}</span>
      </div>
    `).join('');
  } else { subSection.style.display='none'; }

  // Topics
  const topSection = document.getElementById('topic-nav-section');
  const topNav = document.getElementById('topic-nav');
  if (selectedSubject) {
    topSection.style.display = 'block';
    const tops = appData.topics.filter(t=>t.subjectId===selectedSubject);
    topNav.innerHTML = tops.map(t => `
      <div class="nav-item ${selectedTopic===t.id?'active':''}" onclick="navigateTo('content','${t.id}')">
        <span class="icon">${t.icon}</span> ${t.name}
        <span class="badge">${appData.content.filter(c=>c.topicId===t.id).length}</span>
      </div>
    `).join('');
  } else { topSection.style.display='none'; }
}

function renderMain() {
  const main = document.getElementById('main-content');
  if (!main) return;
  if (currentView === 'home') renderHome(main);
  else if (currentView === 'subjects') renderSubjects(main);
  else if (currentView === 'topics') renderTopics(main);
  else if (currentView === 'content') renderContent(main);
  else if (currentView === 'revision') renderRevisionHub(main);
  else if (currentView === 'quiz') renderQuizView(main);
  else if (currentView === 'search') renderSearchView(main);
  else if (currentView === 'exam') renderExamView(main);
  else if (currentView === 'offline') renderOfflineView(main);
  else if (currentView === 'timeline') renderMasterTimeline(main);
  else if (currentView === 'chemindex') renderChemIndex(main);
  ttsAfterRender(); // other views, other tabs: the note being read is gone, so this stops it
  requestAnimationFrame(function () {
    main.scrollTop = 0;
    const fade = main.querySelector('.fade-in');
    if (!fade) return;
    fade.style.animation = 'none';
    void fade.offsetHeight;
    fade.style.animation = '';
  });
}

// ===== REVISION HUB =====
function renderRevisionHub(el) {
  const mistakes = getMistakeQuestions();
  const due = getDueForReview();
  const marked = getRevisionMarkedItemsSorted();
  const markedQuestions = getBookmarkedQuestions();
  const tabs = [
    { key: 'mistakes', label: 'Mistakes', icon: '📕', count: mistakes.length },
    { key: 'due', label: 'Due Today', icon: '🔁', count: due.length },
    { key: 'bookmarks', label: 'Marked', icon: '📌', count: marked.length },
    { key: 'mynotes', label: 'My notes', icon: '📝', count: getAnnotatedNotes().length },
    { key: 'cards', label: 'Flashcards', icon: '🃏', count: dueFlashcards().length }
  ];
  let list = mistakes;
  if (revisionTab === 'due') list = due;
  if (revisionTab === 'bookmarks') list = marked;
  if (revisionTab === 'mynotes') list = getAnnotatedNotes();
  if (revisionTab === 'cards') list = flashDeck ? flashDeck.ids : dueFlashcards();
  const tabHtml = tabs.map(t =>
    `<div class="content-tab ${revisionTab === t.key ? 'active' : ''}" onclick="revisionTab='${t.key}';flashDeck=null;renderMain()">${t.icon} ${t.label} (${t.count})</div>`
  ).join('');
  let bodyHtml = '';
  if (!list.length) {
    const empty = {
      mistakes: ['No mistakes logged yet', 'Answer questions in Practice Quiz — wrong answers and lucky guesses land here automatically.'],
      due: ['Nothing due today', 'Complete the Mistake Book and questions will return on a spaced schedule.'],
      bookmarks: ['Nothing marked for revision', 'Tap 📌 Mark for revision on any note or question to collect them here for last-minute review.'],
      cards: ['No flashcards due', 'Highlight ⭐ key points or ❓ confusing bits, or write 📝 My notes while reading. They turn into flashcards here.'],
      mynotes: ['No highlights or notes yet', 'While reading a note, select any words to highlight them, or open 📝 My notes to write in your own words.']
    }[revisionTab];
    bodyHtml = `<div class="empty-state"><div class="empty-icon">${tabs.find(t => t.key === revisionTab).icon}</div><h3>${empty[0]}</h3><p>${empty[1]}</p></div>`;
  } else if (revisionTab === 'cards') {
    bodyHtml = `<div id="fc-host">${flashcardHtml()}</div>`;
  } else if (revisionTab === 'mynotes') {
    bodyHtml = `${clippingsButtonsHtml()}<div class="revision-list">${list.map(renderMyNotesItem).join('')}</div>`;
  } else {
    const quizActions = revisionTab === 'bookmarks'
      ? (markedQuestions.length
        ? `<div class="revision-actions">
            <button class="btn btn-primary" onclick="startQuizSession('bookmarks', null, ${Math.min(20, markedQuestions.length)})">▶ Practice ${Math.min(20, markedQuestions.length)} marked question${Math.min(20, markedQuestions.length) === 1 ? '' : 's'}</button>
            <button class="btn btn-outline" onclick="openQuizBuilder({source:'bookmarks'})">⚙️ Custom quiz</button>
          </div>`
        : '')
      : `<div class="revision-actions">
          <button class="btn btn-primary" onclick="startQuizSession('${revisionTab}', null, ${Math.min(20, list.length)})">▶ Practice ${Math.min(20, list.length)} now</button>
          <button class="btn btn-outline" onclick="openQuizBuilder({source:'${revisionTab}'})">⚙️ Custom quiz</button>
        </div>`;
    bodyHtml = `${quizActions}<div class="revision-list">${list.map(item => renderRevisionItem(item)).join('')}</div>`;
  }
  el.innerHTML = `
    <div class="fade-in">
      <div class="section-header"><h1>📕 Revision Hub</h1></div>
      <p class="lead">Revisit mistakes, scheduled reviews, and items you marked for revision — with instant explanations and links back to notes.</p>
      <div class="content-tabs">${tabHtml}</div>
      ${bodyHtml}
    </div>`;
}

function renderRevisionItem(item) {
  if (item.type === 'note') return renderRevisionNoteItem(item);
  const q = item;
  const topic = appData.topics.find(t => t.id === q.topicId);
  const p = studyProgress[q.id] || {};
  const linkedNote = q.linksTo ? appData.content.find(c => c.id === q.linksTo && c.type === 'note') : null;
  const badge = revisionTab === 'bookmarks'
    ? '<span class="rev-badge marked">Marked</span>'
    : p.guessed && p.lastResult === 'correct' ? '<span class="rev-badge guessed">Guessed</span>'
    : p.lastResult === 'wrong' ? '<span class="rev-badge wrong">Wrong</span>'
    : '<span class="rev-badge due">Review</span>';
  return `<div class="revision-item">
    <div class="rev-meta">${topic ? topic.icon + ' ' + escHtml(topic.name) : ''} ${badge}</div>
    <div class="rev-q">${escHtml((q.question || '').slice(0, 160))}${(q.question || '').length > 160 ? '…' : ''}</div>
    <div class="rev-actions">
      ${linkedNote ? `<button class="xref-btn xref-back" onclick="selectedTopic='${q.topicId}';jumpToNote('${linkedNote.id}')">↩ ${escHtml(linkedNote.subtopic)}</button>` : ''}
      <button class="btn btn-sm btn-outline" onclick="retrySingleQuestion('${q.id}')">Retry</button>
      ${revisionTab === 'bookmarks' ? `<button class="btn btn-sm btn-danger" onclick="toggleRevisionMark('${q.id}');renderMain()">Remove</button>` : ''}
    </div>
  </div>`;
}

function renderRevisionNoteItem(n) {
  const topic = appData.topics.find(t => t.id === n.topicId);
  const preview = stripHtmlForSearch(n.content || n.explanation || '');
  return `<div class="revision-item revision-item-note">
    <div class="rev-meta">${topic ? topic.icon + ' ' + escHtml(topic.name) : ''} <span class="rev-badge note">Note</span></div>
    <div class="rev-q"><strong>${escHtml(n.subtopic || 'Note')}</strong>${preview ? `<br>${escHtml(preview.slice(0, 160))}${preview.length > 160 ? '…' : ''}` : ''}</div>
    <div class="rev-actions">
      <button class="btn btn-sm btn-primary" onclick="selectedTopic='${n.topicId}';jumpToNote('${n.id}')">Open note</button>
      <button class="btn btn-sm btn-danger" onclick="toggleRevisionMark('${n.id}');renderMain()">Remove</button>
    </div>
  </div>`;
}

// ===== QUIZ SESSION =====
function renderQuizView(el) {
  if (!quizSession) { currentView = 'home'; renderHome(el); return; }
  if (quizSession.finished) {
    const results = quizSession.ids.map(id => {
      const a = quizSession.answers[id];
      return { id, ...(a || { isCorrect: false }) };
    });
    const correct = results.filter(r => r.isCorrect).length;
    const total = quizSession.ids.length;
    if (quizSession.source === 'daily' || quizSession.source === 'mixed') {
      if (quizSession.source === 'daily') try { localStorage.setItem('studyhub_daily_done', _todayKey()); } catch (e) {}
      // A chapter counts as revised when the session covered it with at least 3 answered questions.
      const perTopic = {};
      quizSession.ids.forEach(id => {
        if (!quizSession.answers[id]) return;
        const q = appData.content.find(c => c.id === id);
        if (q) perTopic[q.topicId] = (perTopic[q.topicId] || 0) + 1;
      });
      Object.entries(perTopic).forEach(([tid, n]) => { if (n >= 3) logChapterRevision(tid); });
    } else if (quizSession.topicId && Object.keys(quizSession.answers).length >= 3) {
      logChapterRevision(quizSession.topicId);
    }
    el.innerHTML = `
      <div class="fade-in quiz-results">
        <div class="section-header"><h1>✅ Quiz Complete</h1></div>
        <div class="quiz-score-ring acc-${_accClass(Math.round(correct / total * 100), total)}">
          <div class="ring-num">${correct}/${total}</div>
          <div class="ring-lbl">Correct</div>
        </div>
        <p class="lead">${correct === total ? 'Perfect! Keep this streak going.' : correct >= total * 0.7 ? 'Good work — review mistakes below.' : 'Focus on the explanations, then retry from the Mistake Book.'}</p>
        ${correct === total && total >= 3 && (() => { if (typeof snowyEarnPerfectBonus === 'function') snowyEarnPerfectBonus(total); return '<div style="text-align:center;margin:.5rem 0;font-size:.9rem;font-weight:700;color:#f0a500">🌟 +10 🪙 Perfect score bonus for Snowy!</div>'; })()}
        <div class="quiz-result-actions">
          <button class="btn btn-primary" onclick="startQuizSession('mistakes', quizSession.topicId, ${Math.min(15, getMistakeQuestions(quizSession.topicId).length)})">📕 Revise mistakes</button>
          <button class="btn btn-outline" onclick="quizSession=null;navigateTo('revision','mistakes')">Open Revision Hub</button>
          <button class="btn btn-outline" onclick="quizSession=null;currentView='${quizSession.topicId ? 'content' : 'home'}';render()">${quizSession.topicId ? 'Back to chapter' : 'Home'}</button>
        </div>
      </div>`;
    return;
  }
  const q = currentQuizQuestion();
  if (!q) { quizSession.finished = true; renderQuizView(el); return; }
  const idx = quizSession.index;
  const total = quizSession.ids.length;
  const answered = quizSession.answers[q.id];
  const linkedNote = q.linksTo ? appData.content.find(c => c.id === q.linksTo && c.type === 'note') : null;
  const typeLabels = { mcq: 'MCQ', true_false: 'True / False', fill_blank: 'Fill in the Blank' };
  let body = '';
  if (q.type === 'mcq' && q.options) {
    const letters = ['A', 'B', 'C', 'D'];
    body = `<div class="q-options quiz-options">${q.options.map((opt, oi) => {
      let cls = '';
      if (answered) {
        if (oi === q.correctOption) cls = 'correct';
        else if (answered.value === oi) cls = 'wrong';
      }
      const click = answered ? '' : `onclick="quizSubmitAnswer(${oi})"`;
      return `<div class="q-option ${cls}" ${click}><span class="opt-letter">${letters[oi]}</span> <span class="rich-html inline-rich">${renderContentHtml(opt)}</span></div>`;
    }).join('')}</div>`;
  } else if (q.type === 'true_false') {
    const tfAns = answered ? answered.value : undefined;
    body = renderTfOptions(q, tfAns, v => `onclick="quizSubmitAnswer('${v}')"`);
  } else if (q.type === 'fill_blank') {
    body = `<div class="quiz-blank">
      <input class="blank-input" id="quiz-blank-input" placeholder="Type your answer…" ${answered ? 'disabled' : ''} value="${answered ? escHtml(String(answered.value)) : ''}">
      ${answered ? '' : `<button class="btn btn-primary" onclick="quizSubmitAnswer(document.getElementById('quiz-blank-input').value)">Check</button>`}
    </div>`;
  }
  let feedback = '';
  if (answered) {
    const ok = answered.isCorrect;
    feedback = `<div class="quiz-feedback ${ok ? 'ok' : 'bad'}">
      <strong>${ok ? '✅ Correct!' : '❌ Not quite'}</strong>
      <p>${fmtText(q.type === 'true_false' ? tfAnswerDisplay(q) : (q.answer || ''))}</p>
      ${q.teacherTip ? `<div class="tip-box"><strong>💡 Teacher's Tip:</strong> ${fmtText(q.teacherTip)}</div>` : ''}
      ${q.examTip ? `<div class="tip-box exam"><strong>🎯 Exam Tip:</strong> ${fmtText(q.examTip)}</div>` : ''}
      ${linkedNote ? `<button class="xref-btn xref-back" onclick="quizSession=null;selectedTopic='${q.topicId}';jumpToNote('${linkedNote.id}')">↩ Revise: ${escHtml(linkedNote.subtopic)}${notePage(linkedNote) ? ` · 📖 ${escHtml(notePage(linkedNote))}` : ''}</button>` : ''}
    </div>`;
  }
  el.innerHTML = `
    <div class="fade-in quiz-session">
      <div class="quiz-top">
        <button class="btn btn-sm btn-outline" onclick="quitQuizSession()">✕ Exit</button>
        <div class="quiz-progress-text">Question ${idx + 1} of ${total}</div>
        <div class="quiz-tools">
          <button class="btn btn-sm ${quizSession.guessed[q.id] ? 'btn-primary' : 'btn-outline'}" ${answered ? 'disabled' : ''} onclick="quizMarkGuessed()" title="Mark if you're guessing">🎲 Guessed</button>
          <button class="btn btn-sm ${revisionMarkBtnClass(q.id)}" onclick="quizToggleBookmark()">${revisionMarkLabel(q.id)}</button>
        </div>
      </div>
      <div class="progress-bar quiz-bar"><div class="progress-fill" style="width:${((idx + (answered ? 1 : 0)) / total) * 100}%"></div></div>
      <div class="question-card quiz-card">
        <div class="q-label">${typeLabels[q.type] || q.type}${sourceChipHtml(q.source)}${qualityBadgeHtml(q)}</div>
        ${mcqImageHtml(q)}
        <div class="q-text rich-html">${renderContentHtml(q.question)}</div>
        ${body}
        ${feedback}
        ${answered ? `<div class="quiz-nav"><button class="btn btn-primary" onclick="quizNext()">${idx < total - 1 ? 'Next →' : 'See results'}</button></div>` : ''}
      </div>
    </div>`;
}

// ===== HOME =====
function renderHome(el) {
  const op = overallProgress();
  const opCls = _accClass(op.accuracy, op.attempted);
  let lastId = null; try { lastId = localStorage.getItem('studyhub_last_topic'); } catch (e) {}
  const lastTopic = lastId ? appData.topics.find(t=>t.id===lastId) : null;
  const lastSub = lastTopic ? appData.subjects.find(s=>s.id===lastTopic.subjectId) : null;
  const continueHtml = (lastTopic && lastSub) ? `
    <div class="continue-card" onclick="selectedClass='${lastSub.classId}';selectedSubject='${lastTopic.subjectId}';navigateTo('content','${lastTopic.id}')">
      <div class="cc-icon">${lastTopic.icon}</div>
      <div class="cc-body"><div class="cc-label">Continue where you left off</div><div class="cc-title">${lastTopic.name}</div></div>
      <div class="cc-go">Resume →</div>
    </div>` : '';
  const subjectBars = appData.subjects.map(s => {
    const sm = subjectMastery(s.id);
    const c = _accClass(sm.accuracy, sm.attempted);
    return `
      <div class="dsub" onclick="selectedClass='${s.classId}';navigateTo('topics','${s.id}')">
        <div class="dsub-top"><span>${s.icon} ${s.name}</span><span class="acc-pill ${c}">${sm.attempted ? sm.accuracy + '%' : '—'}</span></div>
        <div class="progress-bar"><div class="progress-fill cov-${c}" style="width:${Math.max(sm.coverage,2)}%"></div></div>
        <div class="dsub-sub">${sm.attempted}/${sm.total} practiced</div>
      </div>`;
  }).join('');
  const mistakes = getMistakeQuestions();
  const marked = getRevisionMarkedItems();
  const daily = getDailyMcqCount();
  const streak = getStreak();
  const goalPct = Math.min(100, Math.round((daily / DAILY_MCQ_GOAL) * 100));
  const journeyHtml = `
    <div class="journey-row">
      <div class="journey-card" onclick="navigateTo('revision','mistakes')">
        <div class="jc-icon">📕</div>
        <div class="jc-body"><div class="jc-title">Mistake Book</div><div class="jc-sub">${mistakes.length} to revise</div></div>
      </div>
      <div class="journey-card" onclick="openExamPanel()">
        <div class="jc-icon">📝</div>
        <div class="jc-body"><div class="jc-title">Mock Test</div><div class="jc-sub">NTA-style CBT exam</div></div>
      </div>
      <div class="journey-card" onclick="openQuizBuilder({})">
        <div class="jc-icon">▶</div>
        <div class="jc-body"><div class="jc-title">Start Quiz</div><div class="jc-sub">Custom practice</div></div>
      </div>
      <div class="journey-card" onclick="openSortGame()">
        <div class="jc-icon">🧩</div>
        <div class="jc-body"><div class="jc-title">Sort Games</div><div class="jc-sub">Dates in order, chemicals in groups</div></div>
      </div>
      <div class="journey-card" onclick="startMixedPractice()" title="Mixing chapters makes you work out which idea each question needs, which is how exams feel">
        <div class="jc-icon">🔀</div>
        <div class="jc-body"><div class="jc-title">Mixed Practice</div><div class="jc-sub">All your chapters, shuffled</div></div>
      </div>
      <div class="journey-card" onclick="flashDeck=null;navigateTo('revision','cards')">
        <div class="jc-icon">🃏</div>
        <div class="jc-body"><div class="jc-title">Flashcards</div><div class="jc-sub">${dueFlashcards().length} due</div></div>
      </div>
      <div class="journey-card" onclick="navigateTo('revision','bookmarks')">
        <div class="jc-icon">📌</div>
        <div class="jc-body"><div class="jc-title">Marked</div><div class="jc-sub">${marked.length} for revision</div></div>
      </div>
    </div>
`;
  const name = getLearnerName();
  const hour = new Date().getHours();
  const hello = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const studyDays = Object.values(studyActivity).filter(a => a && a.mcqs > 0).length;
  const greetingHtml = `
    <div class="hello">
      ${name
        ? `<h1>${hello}, ${escHtml(name)} 👋</h1>`
        : `<h1>${hello} 👋</h1>
           <form class="hello-name" onsubmit="event.preventDefault();saveLearnerName(this.n.value)">
             <label>What's your name?</label><input name="n" maxlength="30" placeholder="Type your name" required><button class="btn btn-primary btn-sm">Save</button>
           </form>`}
      <div class="hello-stats">
        <div class="hs"><b>${totalRevisionCount()}</b><span>🔁 chapter revisions</span></div>
        <div class="hs"><b>${streak}</b><span>🔥 day streak</span></div>
        <div class="hs"><b>${daily}/${DAILY_MCQ_GOAL}</b><span>🎯 today's goal</span>
          <div class="progress-bar"><div class="progress-fill cov-good" style="width:${Math.max(goalPct, 2)}%"></div></div></div>
        <div class="hs"><b>${studyDays}</b><span>📅 days studied</span></div>
      </div>
      ${name ? `<button class="hello-edit" onclick="localStorage.removeItem('studyhub_name');renderMain()" title="Change name">✏️</button>` : ''}
    </div>`;
  const dashHtml = `
    ${timetableCardHtml()}
    ${examCountdownHtml()}
    ${dailyRevisionCardHtml()}
    ${continueHtml}
    ${journeyHtml}
    <div class="dash">
      <div class="dash-head"><h2>📊 ${name ? escHtml(name) + "'s" : 'Your'} Progress</h2>${op.attempted ? `<button class="btn btn-sm btn-outline" onclick="resetAllProgress()">↺ Reset all</button>` : ''}</div>
      <div class="dash-grid">
        <div class="dash-ring acc-${opCls}" style="background:conic-gradient(var(--accent) ${op.attempted ? op.accuracy : 0}%, var(--line) 0)">
          <div class="ring-inner"><div class="ring-num">${op.attempted ? op.accuracy + '%' : '—'}</div><div class="ring-lbl">Accuracy</div></div>
        </div>
        <div class="dash-stat"><div class="ds-num">${op.coverage}%</div><div class="ds-lbl">Syllabus covered</div></div>
        <div class="dash-stat"><div class="ds-num">${op.attempted}</div><div class="ds-lbl">Questions tried</div></div>
        <div class="dash-stat"><div class="ds-num">${op.correct}</div><div class="ds-lbl">Correct</div></div>
      </div>
      <div class="dash-subjects">${subjectBars}</div>
    </div>`;
  el.innerHTML = `
    <div class="fade-in">
      ${greetingHtml}
      ${dashHtml}
    </div>
  `;
}

// ===== SUBJECTS =====
function renderSubjects(el) {
  try {
  const cls = appData.classes.find(c=>c.id===selectedClass);
  const subs = appData.subjects.filter(s=>s.classId===selectedClass);
  el.innerHTML = `
    <div class="fade-in">
      <div class="section-header">
        <h1>${cls?.icon} ${cls?.name} - Subjects</h1>
      </div>
      <div class="card-grid">
        ${subs.map(s => {
          const tops = appData.topics.filter(t=>t.subjectId===s.id);
          let metaLine;
          if (s.id === 'physics') {
            let notes = 0, qs = 0;
            tops.forEach(t => {
              const st = physicsContentStats(t.id);
              notes += st.notes;
              qs += st.total;
            });
            metaLine = `${tops.length} chapters · ${notes} notes · ${qs} questions`;
          } else {
            const contentCount = appData.content.filter(c=>tops.some(t=>t.id===c.topicId)).length;
            metaLine = `${tops.length} chapters · ${contentCount} items`;
          }
          const m = subjectMastery(s.id);
          const cls = _accClass(m.accuracy, m.attempted);
          return `
            <div class="card" onclick="navigateTo('topics','${s.id}')">
              <div class="card-icon">${s.icon}</div>
              <h3>${s.name}</h3>
              <p>${metaLine}</p>
              <div class="card-progress">
                <div class="cp-row"><span>Practiced</span><span><strong>${m.attempted}</strong>/${m.total}</span></div>
                <div class="progress-bar"><div class="progress-fill cov-${cls}" style="width:${Math.max(m.coverage,2)}%"></div></div>
                <div class="cp-row"><span>Accuracy</span><span class="acc-pill ${cls}">${m.attempted ? m.accuracy + '%' : 'not started'}</span></div>
              </div>
            </div>
          `;
        }).join('')}
      </div>
      ${subs.length===0?'<div class="empty-state"><div class="empty-icon">📭</div><h3>No subjects yet</h3><p>Click "Add New" to add subjects</p></div>':''}
    </div>
  `;
  } catch(err) {
    console.error('[renderSubjects]', err);
    el.innerHTML = '<div class="fade-in"><div class="empty-state"><div class="empty-icon">⚠️</div><h3>Couldn\'t load subjects</h3><p>Please try refreshing the page. If the issue persists, tap Update to reload the app.</p></div></div>';
  }
}

// ===== TOPICS =====
function renderTopics(el) {
  const sub = appData.subjects.find(s=>s.id===selectedSubject);
  const tops = appData.topics.filter(t=>t.subjectId===selectedSubject);
  const subjectSearchActive = localSearchQuery && localSearchScope === 'subject' && selectedSubject;
  el.innerHTML = `
    <div class="fade-in">
      <div class="section-header">
        <h1>${sub?.icon} ${sub?.name} - Chapters</h1>
        <button class="btn btn-sm btn-primary" onclick="pdfOpen('subject','${selectedSubject}')" title="Whole subject as a colour PDF">📄 Export subject PDF</button>
        ${keywordSearchBoxHtml({
          inputId: 'subject-keyword-search',
          placeholder: 'Search notes & questions in this subject…',
          value: localSearchScope === 'subject' ? localSearchQuery : '',
          handlerFn: 'subjectKeywordSearch',
          clearFn: 'clearSubjectSearch',
          extraClass: 'subject-keyword-search'
        })}
      </div>
      ${selectedSubject === 'chemistry' && typeof CHEM_ELEMENTS !== 'undefined' ? `<div class="tl-banner" onclick="ciOpen()">
        <span class="tl-banner-icon">🧪</span>
        <div><strong>Chemical Index &amp; Periodic Table</strong><span>Every element and compound in your book with a short description — tap between the periodic table and the cheat sheet</span></div>
        <span class="tl-banner-go">Open →</span>
      </div>` : ''}
      ${allTimelineEvents(selectedSubject).length ? `<div class="tl-banner" onclick="navigateTo('timeline','${selectedSubject}')">
        <span class="tl-banner-icon">🕰️</span>
        <div><strong>Master Timeline</strong><span>${allTimelineEvents(selectedSubject).length} dated events across every chapter — revise the whole syllabus in order</span></div>
        <span class="tl-banner-go">Open →</span>
      </div>` : ''}
      <div id="subject-search-results" class="scoped-search-panel"></div>
      <div id="subject-chapter-grid" class="card-grid" ${subjectSearchActive ? 'style="display:none"' : ''}>
        ${tops.map(t => {
          let notes, mcqs, qs, diagrams, cardMeta;
          const revCount = topicRevisionNotes(t.id).length;
          if (selectedSubject === 'physics' && isPhysicsTopic(t.id)) {
            const st = physicsContentStats(t.id);
            notes = st.notes;
            mcqs = st.mcq;
            qs = st.total;
            diagrams = st.diagrams;
            cardMeta = `<span>📝 ${st.notes} notes</span>${revCount ? `<span>📖 ${revCount} revision notes</span>` : ''}<span>❓ ${st.total} questions</span><span>🔘 ${st.mcq} MCQ</span><span>🖼️ ${st.diagrams} diagram</span><span>✅ ${st.true_false} T/F</span>`;
          } else if (selectedSubject === 'biology' && isBiologyTopic(t.id)) {
            const st = biologyContentStats(t.id);
            notes = st.notes;
            mcqs = st.mcq;
            qs = st.total;
            diagrams = st.diagrams;
            cardMeta = `<span>📝 ${st.notes} notes</span><span>❓ ${st.total} questions</span><span>🔘 ${st.mcq} MCQ</span>${st.diagrams ? `<span>🖼️ ${st.diagrams} diagram</span>` : ''}<span>🏆 Olympiad bank</span>`;
          } else {
            const contents = appData.content.filter(c=>c.topicId===t.id);
            notes = contents.filter(c=>c.type==='note').length;
            mcqs = contents.filter(c=>c.type==='mcq' && !isDiagramMcq(c)).length;
            diagrams = diagramQuestions(t.id).length;
            qs = contents.filter(c=>c.type!=='note' && !isDiagramMcq(c)).length;
            cardMeta = `<span>📝 ${notes} notes</span><span>🔘 ${mcqs} MCQs</span>${diagrams ? `<span>🖼️ ${diagrams} diagram</span>` : ''}<span>❓ ${qs} questions</span>`;
          }
          const m = chapterMastery(t.id);
          const cls = _accClass(m.accuracy, m.attempted);
          const revs = chapterRevisionCount(t.id);
          return `
            <div class="card" onclick="navigateTo('content','${t.id}')">
              <div class="card-icon">${t.icon}</div>
              <h3>${t.name}</h3>
              <div class="card-rev ${revs ? '' : 'card-rev-none'}">${revs ? `🔁 Revised ${revs}× · last ${_lastRevisedLabel(t.id)}` : '🔁 Not revised yet'}</div>
              <div class="card-meta">${cardMeta}</div>
              <div class="card-actions-row" style="margin:6px 0;display:flex;gap:6px;flex-wrap:wrap">
                ${revCount ? `<button class="btn btn-sm btn-rev-card" onclick="event.stopPropagation();openChapterRevisionNotes('${t.id}')">📖 Revision Notes (${revCount})</button>` : ''}
                <button class="btn btn-sm btn-outline" onclick="event.stopPropagation();pdfOpen('chapter','${t.id}')">📄 Chapter PDF</button>
              </div>
              <div class="card-progress">
                <div class="cp-row"><span>Practiced</span><span><strong>${m.attempted}</strong>/${m.total}</span></div>
                <div class="progress-bar"><div class="progress-fill cov-${cls}" style="width:${Math.max(m.coverage,2)}%"></div></div>
                <div class="cp-row"><span>Accuracy</span><span class="acc-pill ${cls}">${m.attempted ? m.accuracy + '%' : 'not started'}</span></div>
              </div>
            </div>
          `;
        }).join('')}
      </div>
      ${!subjectSearchActive && tops.length===0?'<div class="empty-state"><div class="empty-icon">📭</div><h3>No chapters yet</h3><p>Click "Add New" to add chapters and content</p></div>':''}
    </div>
  `;
  if (subjectSearchActive) {
    const panel = document.getElementById('subject-search-results');
    if (panel) {
      renderScopedSearchPanel(panel, {
        results: localSearchResults,
        terms: localSearchTerms,
        scopeTitle: sub?.name || 'this subject',
        showChapter: true
      });
    }
  }
}

// ===== CONTENT =====
function buildChapterSidebarHtml(opts) {
  const {
    notes, revNotes, questions, qaQuestions, numericalQuestions, qStats, diagrams, csData, cm, heat, questionsForFilter
  } = opts;
  const mcqCount = qStats ? qStats.mcq : questions.filter(q => q.type === 'mcq').length;
  const qaCount = qaQuestions ? qaQuestions.length : 0;
  const numCount = numericalQuestions ? numericalQuestions.length : 0;

  const statRows = [
    { label: 'Notes', num: notes.length, click: "switchContentTab('notes')" },
  ];
  if (revNotes && revNotes.length) {
    statRows.push({ label: '📖 Revision Notes', num: revNotes.length, click: "switchContentTab('revnotes')", rev: true });
  }
  statRows.push(
    { label: qStats ? 'Questions' : 'Text Qs', num: questions.length, click: "switchContentTab('questions')" },
    { label: 'MCQs', num: mcqCount, click: "switchContentTab('questions');setQuestionFilter('mcq')" },
    { label: '📋 Short/Long Answer', num: qaCount, click: "switchContentTab('qa')", qa: true },
  );
  if (numCount) {
    statRows.push({ label: '🔢 Numerical', num: numCount, click: "switchContentTab('numerical')", numTab: true });
  }
  statRows.push({ label: 'Diagram MCQs', num: diagrams.length, click: "switchContentTab('diagrams')" });
  if (csData) {
    statRows.push({ label: '⚡ Cheat Sheet', num: csData.topTen ? csData.topTen.length : '—', click: "switchContentTab('cheatsheet')", rev: true });
  }
  if (csData && csData.wordCards && csData.wordCards.length) {
    statRows.push({ label: '🔤 One Word', num: csData.wordCards.length, click: "switchContentTab('oneword')", rev: true });
  }

  const statsHtml = statRows.map(s => `
    <button type="button" class="ch-stat-row${s.rev ? ' ch-stat-rev' : ''}${s.qa ? ' ch-stat-qa' : ''}${s.numTab ? ' ch-stat-num' : ''}" onclick="${s.click}">
      <span class="ch-stat-num">${s.num}</span>
      <span class="ch-stat-lbl">${s.label}</span>
    </button>`).join('');

  const progressHtml = `
    <div class="ch-sidebar-block">
      <button type="button" class="ch-stat-row" onclick="switchContentTab('questions')">
        <span class="ch-stat-num" id="coverage-num">${cm.coverage}%</span>
        <span class="ch-stat-lbl">Coverage</span>
      </button>
      <div class="progress-bar ch-mini-bar"><div class="progress-fill cov-mid" id="coverage-bar" style="width:${Math.max(cm.coverage, 2)}%"></div></div>
      <button type="button" class="ch-stat-row" onclick="resetChapterProgress()" title="Reset chapter progress">
        <span class="ch-stat-num" id="mastery-num">${cm.attempted ? cm.accuracy + '%' : '—'}</span>
        <span class="ch-stat-lbl">Accuracy ↺</span>
      </button>
      <div class="progress-bar ch-mini-bar"><div class="progress-fill" id="mastery-bar" style="width:${Math.max(cm.attempted ? cm.accuracy : 0, 2)}%"></div></div>
      <button type="button" class="ch-stat-row ch-stat-warn" onclick="openQuizBuilder({topicId:'${selectedTopic}',source:'mistakes'})">
        <span class="ch-stat-num">${getMistakeQuestions(selectedTopic).length}</span>
        <span class="ch-stat-lbl">Mistakes</span>
      </button>
    </div>`;

  const heatHtml = heat.length ? `
    <div class="ch-sidebar-block">
      <h4 class="ch-sidebar-title">Section strength</h4>
      <div class="ch-heat-list">${heat.map(s => {
        const cls = s.accuracy === null ? 'heat-none' : s.accuracy >= 80 ? 'heat-good' : s.accuracy >= 50 ? 'heat-mid' : 'heat-low';
        const lbl = s.accuracy === null ? '—' : s.accuracy + '%';
        const short = (s.name || '').replace(/^\d+\.\s*/, '').slice(0, 32);
        return `<div class="ch-heat-row ${cls}" title="${escHtml(s.name)} — ${s.attempted}/${s.total} tried">
          <span class="ch-heat-name">${escHtml(short)}${short.length < (s.name || '').length ? '…' : ''}</span>
          <span class="ch-heat-pct">${lbl}</span>
        </div>`;
      }).join('')}</div>
    </div>` : '';

  let filtersHtml = '';
  if (contentTab === 'questions' && questionsForFilter) {
    const types = [
      { key: 'all', label: 'All', icon: '📋' },
      { key: 'top', label: 'Top ★★★★', icon: '⭐' },
      { key: 'numerical', label: 'Numerical', icon: '🔢' },
      { key: 'true_false', label: 'True/False', icon: '✅' },
      { key: 'fill_blank', label: 'Fill Blanks', icon: '✍️' },
      { key: 'mcq', label: 'MCQ', icon: '🔘' }
    ];
    filtersHtml = `
      <div class="ch-sidebar-block">
        <h4 class="ch-sidebar-title">Question type</h4>
        <div class="ch-filter-list">${types.map(t => {
          const n = t.key === 'all'
            ? questionsForFilter.length
            : t.key === 'top'
              ? questionsForFilter.filter(q => getQuestionQuality(q).stars >= 4).length
              : t.key === 'numerical'
                ? questionsForFilter.filter(isNumericalQuestion).length
                : questionsForFilter.filter(q => q.type === t.key).length;
          return `<button type="button" class="ch-filter-btn ${questionFilter === t.key ? 'active' : ''}" onclick="setQuestionFilter('${t.key}')">${t.icon} ${t.label} (${n})</button>`;
        }).join('')}</div>
      </div>`;
  }

  return `
    <aside class="chapter-sidebar" id="chapter-sidebar">
      <div class="ch-sidebar-block">
        <h4 class="ch-sidebar-title">Chapter stats</h4>
        ${statsHtml}
      </div>
      ${progressHtml}
      ${heatHtml}
      ${filtersHtml}
      <div class="ch-sidebar-block ch-sidebar-actions">
        <button type="button" class="btn btn-sm btn-primary" style="width:100%" onclick="openQuizBuilder({topicId:'${selectedTopic}',source:'chapter',count:20})">▶ Practice Quiz</button>
        <button type="button" class="btn btn-sm btn-outline" style="width:100%" onclick="openExamPanel({topicId:'${selectedTopic}',subjectId:'${topicSubjectId(selectedTopic)}'})">📝 Mock Test</button>
      </div>
    </aside>`;
}

function topicSubjectId(topicId) {
  const t = appData.topics.find(x => x.id === topicId);
  return t ? t.subjectId : '';
}

function renderContent(el) {
  const topic = appData.topics.find(t=>t.id===selectedTopic);
  const notes = topicNotes(selectedTopic);
  const revNotes = topicRevisionNotes(selectedTopic);
  const qaQuestions = topicShortAnswerQuestions(selectedTopic);
  const numericalQuestions = topicNumericalQuestions(selectedTopic);
  const questions = topicPracticeQuestions(selectedTopic);
  const qStats = isPhysicsTopic(selectedTopic) ? physicsContentStats(selectedTopic)
    : (isBiologyTopic(selectedTopic) ? biologyContentStats(selectedTopic)
    : (isChemistryTopic(selectedTopic) ? chemistryContentStats(selectedTopic)
    : (isGeographyTopic(selectedTopic) ? geographyContentStats(selectedTopic) : null)));
  const diagrams = diagramQuestions(selectedTopic);
  const diagramFigCount = new Set(diagrams.map(q => q.image)).size;
  const mmData = chapterMindmap(selectedTopic);
  const csData = chapterCheatsheet(selectedTopic);

  const cm = chapterMastery(selectedTopic);
  const heat = sectionHeatmap(selectedTopic);
  const sidebarHtml = buildChapterSidebarHtml({
    notes, revNotes, questions, qaQuestions, numericalQuestions, qStats, diagrams, csData, cm, heat, questionsForFilter: questions
  });
  const qaTabLabel = qaQuestions.length
    ? `📋 Short/Long Answer (${qaQuestions.length})`
    : '📋 Short/Long Answer';
  const numTabLabel = numericalQuestions.length
    ? `🔢 Numerical (${numericalQuestions.length})`
    : '🔢 Numerical';

  el.innerHTML = `
    <div class="fade-in chapter-page">
      <div class="chapter-top">
        <div class="chapter-title-row">
          <h1 class="chapter-title">${topic?.icon} ${topic?.name}</h1>
          <button class="rev-btn${studyRevisions[selectedTopic] && studyRevisions[selectedTopic].last === new Date().toISOString().slice(0, 10) ? ' rev-done' : ''}" onclick="markChapterRevised('${selectedTopic}')" title="Tap after you finish revising this chapter">
            ✅ I revised this <span class="rev-count">${chapterRevisionCount(selectedTopic)}×</span>
          </button>
          <button class="btn btn-sm btn-outline" onclick="pdfOpen('chapter','${selectedTopic}')" title="This chapter as a colour PDF">📄 Chapter PDF</button>
        </div>
        ${keywordSearchBoxHtml({
          inputId: 'chapter-keyword-search',
          placeholder: 'Search notes & questions in this chapter…',
          value: localSearchScope === 'chapter' ? localSearchQuery : '',
          handlerFn: 'chapterKeywordSearch',
          clearFn: 'clearChapterSearch',
          extraClass: 'chapter-keyword-search'
        })}
        <div class="chapter-tabs-row">
          <div class="content-tabs chapter-tabs-top" role="tablist" aria-label="Chapter study modes">
            <div class="content-tab ${contentTab==='notes'?'active':''}" onclick="switchContentTab('notes')">📝 Notes</div>
            ${revNotes.length ? `<div class="content-tab content-tab-rev ${contentTab==='revnotes'?'active':''}" onclick="switchContentTab('revnotes')" title="Structured revision notes with Why &amp; How, memory tricks, and comparison tables">📖 Revision Notes (${revNotes.length})</div>` : ''}
            ${mmData ? `<div class="content-tab ${contentTab==='mindmap'?'active':''}" onclick="switchContentTab('mindmap')">🧠 Mind Map</div>` : ''}
            ${mmData ? `<div class="content-tab ${contentTab==='blurt'?'active':''}" onclick="switchContentTab('blurt')" title="Write all you remember, then see what you missed">✍️ Blurt</div>` : ''}
            ${mmData ? `<div class="content-tab ${contentTab==='teach'?'active':''}" onclick="switchContentTab('teach')" title="Explain a topic to Snowy in your own words">🐶 Teach Snowy</div>` : ''}
            ${csData ? `<div class="content-tab ${contentTab==='cheatsheet'?'active':''}" onclick="switchContentTab('cheatsheet')">⚡ Cheat Sheet</div>` : ''}
            ${csData && csData.wordCards && csData.wordCards.length ? `<div class="content-tab ${contentTab==='oneword'?'active':''}" onclick="switchContentTab('oneword')">🔤 One Word</div>` : ''}
            ${historyTimelineFor(selectedTopic) ? `<div class="content-tab ${contentTab==='timeline'?'active':''}" onclick="switchContentTab('timeline')">🕰️ Timeline</div>` : ''}
            <div class="content-tab ${contentTab==='questions'?'active':''}" onclick="switchContentTab('questions')">❓ Practice</div>
            ${numericalQuestions.length ? `<div class="content-tab content-tab-num ${contentTab==='numerical'?'active':''}" onclick="switchContentTab('numerical')" title="Numerical and mathematical problems with step-by-step solutions">${numTabLabel}</div>` : ''}
            <div class="content-tab content-tab-qa ${contentTab==='qa'?'active':''}${qaQuestions.length ? ' has-content' : ''}" onclick="switchContentTab('qa')" title="Short and long answer questions with model answers">${qaTabLabel}</div>
            <div class="content-tab ${contentTab==='diagrams'?'active':''}" onclick="switchContentTab('diagrams')">🖼️ Diagrams</div>
          </div>
          ${chapterViewModeHtml()}
        </div>
        ${!cm.attempted && !studyRevisions[selectedTopic] && !_pretestSkipped(selectedTopic) && gradableQuestions(selectedTopic).length >= 5 ? `
        <div class="pretest">
          <span>🎯 <b>Try first!</b> Answer 5 quick questions <i>before</i> you read. Guessing first, even wrongly, makes the answers stick when you meet them in the notes.</span>
          <span><button class="btn btn-sm btn-primary" onclick="startQuizSession('chapter','${selectedTopic}',5)">Try 5 questions</button>
            <button class="btn btn-sm btn-outline" onclick="skipPretest('${selectedTopic}')">Skip</button></span>
        </div>` : ''}
      </div>
      <div class="chapter-layout">
        <div id="content-body" class="chapter-main"></div>
        ${sidebarHtml}
      </div>
    </div>
  `;

  const chapterSearchActive = localSearchQuery && localSearchScope === 'chapter' && selectedTopic;
  if (chapterSearchActive) {
    const body = document.getElementById('content-body');
    if (body) {
      renderScopedSearchPanel(body, {
        results: localSearchResults,
        terms: localSearchTerms,
        scopeTitle: topic?.name || 'this chapter',
        showChapter: false
      });
    }
    return;
  }

  if (contentTab === 'notes') renderNotes();
  else if (contentTab === 'revnotes') renderRevisionNotes(revNotes);
  else if (contentTab === 'mindmap') renderMindMap(mmData);
  else if (contentTab === 'blurt') renderBlurt(mmData);
  else if (contentTab === 'teach') renderTeach(mmData);
  else if (contentTab === 'cheatsheet') renderCheatSheet(csData);
  else if (contentTab === 'oneword') renderOneWordCards(csData);
  else if (contentTab === 'timeline') renderChapterTimeline(selectedTopic);
  else if (contentTab === 'diagrams') renderDiagramQuestions(diagrams);
  else if (contentTab === 'qa') renderShortAnswerQuestions(qaQuestions);
  else if (contentTab === 'numerical') renderNumericalQuestions(numericalQuestions);
  else renderQuestions(questions);
}

function switchContentTab(tab) {
  if (typeof snowyOnTabSwitch === 'function') snowyOnTabSwitch(tab, selectedTopic);
  if (typeof princessOnTabSwitch === 'function') princessOnTabSwitch(tab);
  contentTab = tab;
  stopTeachMic();
  userAnswers = {};
  if (tab === 'mindmap') mindMapIndex = 0;
  if (tab === 'oneword') { activeWordId = null; wordCardOrder = []; }
  if (tab === 'notes' || tab === 'revnotes') noteIndex = 0;
  if (tab === 'questions' || tab === 'qa' || tab === 'numerical') { questionIndex = 0; questionFilter = tab === 'questions' ? questionFilter : 'all'; }
  if (tab === 'diagrams') diagramIndex = 0;
  renderContent(document.getElementById('main-content'));
}

function openChapterRevisionNotes(topicId) {
  navigateTo('content', topicId);
  switchContentTab('revnotes');
}

function switchMindMapPart(idx) {
  mindMapIndex = idx;
  mindBuild = null;
  renderMindMap(chapterMindmap(selectedTopic));
}

function jumpToNoteFromMindmap(noteId) {
  if (!noteId) return;
  jumpToNote(noteId);
}

function mindmapNoteLabel(noteId) {
  const note = appData.content.find(c => c.id === noteId && c.type === 'note');
  if (!note) return 'Notes';
  const t = (note.subtopic || '').replace(/^\d+\.\s*/, '').trim();
  return t.length > 32 ? t.slice(0, 30) + '…' : t || 'Notes';
}

let mindMapQuizMode = false;

// ===== BLURT MODE =====
// Write everything you remember about a chapter, then check it against the mind map's key points.
// blurt = { topicId, text, result } lives in memory, so a redraw (e.g. the startup sync) keeps the draft.
// ponytail: blurt history stays on this device (not in backup/sync); add it there if she uses two devices.
let blurt = null;
let studyBlurts = {}; // topicId -> [{ d: 'YYYY-MM-DD', pct }] in studyhub_blurts
try { studyBlurts = JSON.parse(localStorage.getItem('studyhub_blurts') || '{}') || {}; } catch (e) {}

const _BLURT_STOP = new Set(('the and for are with from that this into than then they them their there what when which while have has had ' +
  'was were will been being also only more most very such each other about over under between after before because through during ' +
  'without within these those some many much your you its not but can may our out all any how why who does done make made like ' +
  'per one two use get put set too via').split(' '));

/** Key words of a text: 3+ letters (or anything with a digit), no filler words, cut to 5 letters so plurals and endings match. */
function _blurtStems(text) {
  return new Set(String(text).toLowerCase().normalize('NFKD').split(/[^a-z0-9]+/)
    .filter(w => (w.length >= 3 || /\d/.test(w)) && !_BLURT_STOP.has(w)).map(w => w.slice(0, 5)));
}

/** A key point counts as remembered when she wrote half its key words, two if that's a third, or any three. Examples in (brackets) are optional. */
function blurtCheck(text, points) {
  const mine = _blurtStems(text);
  return points.map(p => {
    const keys = [..._blurtStems(p.replace(/\([^)]*\)/g, ' '))];
    const hits = keys.filter(k => mine.has(k)).length;
    return keys.length > 0 && (hits >= 3 || (hits >= 2 && hits * 3 >= keys.length) || hits * 2 >= keys.length);
  });
}

const _blurtWords = t => String(t).trim().split(/\s+/).filter(Boolean).length;

function renderBlurt(mm) {
  const body = document.getElementById('content-body');
  if (!blurt || blurt.topicId !== selectedTopic) blurt = { topicId: selectedTopic, text: '', result: null };
  const hist = studyBlurts[selectedTopic] || [];
  const last = hist[hist.length - 1];
  if (!blurt.result) {
    const typing = document.activeElement && document.activeElement.id === 'blurt-text'; // a redraw mustn't steal the cursor
    body.innerHTML = `<div class="blurt">
      <h3>🧠 Blurt it out</h3>
      <p class="blurt-lead">Close the book. Write <b>everything</b> you remember about this chapter: facts, key words, examples, in any order.
        Spelling and neat sentences don't matter. Then check what you missed.</p>
      ${last ? `<p class="blurt-last">Last time (${escHtml(last.d)}) you remembered <b>${last.pct}%</b>. Can you beat it?</p>` : ''}
      <textarea id="blurt-text" class="blurt-text" rows="12" placeholder="Start typing everything you remember…"
        oninput="blurt.text=this.value;document.getElementById('blurt-wc').textContent=_blurtWords(this.value)">${escHtml(blurt.text)}</textarea>
      <div class="blurt-actions"><span><b id="blurt-wc">${_blurtWords(blurt.text)}</b> words</span>
        <button class="btn btn-primary" onclick="checkBlurt()">✔ Check what I remembered</button></div>
      ${_whyLine('Pulling facts out of your memory (retrieval practice) strengthens them far more than reading them again, even when you can only remember a little.')}
    </div>`;
    if (typing) { const ta = document.getElementById('blurt-text'); ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); }
    return;
  }
  const r = blurt.result;
  const got = r.branches.reduce((a, b) => a + b.ok.filter(Boolean).length, 0);
  const cheer = r.pct >= 80 ? '🌟 Brilliant memory!' : r.pct >= 50 ? '💪 Good going. Read the missed points and try again tomorrow.' : '🌱 A start! Read the red points, then blurt again. It gets easier every time.';
  body.innerHTML = `<div class="blurt">
    <div class="blurt-score"><b>${r.pct}%</b><span>You remembered ${got} of ${r.total} key points. ${cheer}</span></div>
    ${r.branches.map(b => `<div class="blurt-branch">
      <div class="blurt-bhead"><b>${escHtml(b.label)}</b> <span>${b.ok.filter(Boolean).length}/${b.ok.length}</span>
        ${b.noteId && b.ok.includes(false) ? `<button class="btn btn-sm btn-outline" onclick="jumpToNoteFromMindmap('${b.noteId}')">📖 Read</button>` : ''}</div>
      <ul>${b.points.map((p, i) => `<li class="${b.ok[i] ? 'ok' : 'miss'}">${b.ok[i] ? '✅' : '❌'} ${escHtml(p)}</li>`).join('')}</ul>
    </div>`).join('')}
    <details class="blurt-mine"><summary>What I wrote (${_blurtWords(blurt.text)} words)</summary><p>${escHtml(blurt.text)}</p></details>
    <div class="blurt-actions">
      <button class="btn btn-outline" onclick="blurt.result=null;renderBlurt(chapterMindmap(selectedTopic))">✏️ Add more to what I wrote</button>
      <button class="btn btn-primary" onclick="blurt=null;renderBlurt(chapterMindmap(selectedTopic))">🔁 Start fresh</button>
    </div>
  </div>`;
}

function checkBlurt() {
  const text = blurt.text;
  if (_blurtWords(text) < 5) return showToast('error', 'Write a bit more first. Everything you remember counts!');
  const branches = chapterMindmap(selectedTopic).maps.flatMap(m => m.branches).map(b => {
    const points = b.concepts.length ? b.concepts : [b.label];
    return { label: b.label, noteId: b.noteId, points, ok: blurtCheck(text, points) };
  });
  const total = branches.reduce((a, b) => a + b.points.length, 0);
  const pct = Math.round(branches.reduce((a, b) => a + b.ok.filter(Boolean).length, 0) / total * 100);
  blurt.result = { branches, total, pct };
  (studyBlurts[selectedTopic] = studyBlurts[selectedTopic] || []).push({ d: _localToday(), pct });
  try { localStorage.setItem('studyhub_blurts', JSON.stringify(studyBlurts)); } catch (e) {}
  if (_blurtWords(text) >= 20) logChapterRevision(selectedTopic);
  renderBlurt(chapterMindmap(selectedTopic));
  document.getElementById('content-body').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

// ===== TEACH SNOWY (the Feynman technique) =====
// Pick one mind-map topic and explain it to Snowy in simple words, typed or spoken. Snowy "understands" the key
// points her explanation covers (blurtCheck) and asks about the rest; the missed point stays hidden until she has tried.
// Simple words, an example and a reason are nudged too, because explaining how and why (elaboration) makes memories stick.
// teach = { topicId, bi (branch index), text, result }; studyTeach = { topicId: { branchLabel: pct } } in studyhub_teach.
let teach = null, _teachRec = null;
let studyTeach = {};
try { studyTeach = JSON.parse(localStorage.getItem('studyhub_teach') || '{}') || {}; } catch (e) {}

const _teachBranches = mm => mm.maps.flatMap(m => m.branches).map(b => ({ label: b.label, noteId: b.noteId, points: b.concepts.length ? b.concepts : [b.label] }));
const _whyLine = t => `<p class="why-works">🔬 <b>Why this works:</b> ${t}</p>`;

function renderTeach(mm) {
  const body = document.getElementById('content-body');
  const branches = _teachBranches(mm);
  const done = studyTeach[selectedTopic] || {};
  if (!teach || teach.topicId !== selectedTopic) {
    // Start with the first topic she hasn't taught well yet.
    const bi = Math.max(0, branches.findIndex(b => !(done[b.label] >= 70)));
    teach = { topicId: selectedTopic, bi, text: '', result: null };
  }
  const b = branches[teach.bi];
  const picker = `<div class="teach-topics">${branches.map((x, i) => `<button class="teach-topic${i === teach.bi ? ' on' : ''}" onclick="pickTeachTopic(${i})">
      ${done[x.label] >= 70 ? '⭐' : done[x.label] !== undefined ? '🔸' : '○'} ${escHtml(x.label)}</button>`).join('')}</div>`;
  const snowy = say => `<div class="teach-snowy"><img src="images/snowy.jpg" alt="Snowy"><div class="teach-bubble">${say}</div></div>`;
  if (!teach.result) {
    const typing = document.activeElement && document.activeElement.id === 'teach-text';
    const canTalk = 'webkitSpeechRecognition' in window || 'SpeechRecognition' in window;
    body.innerHTML = `<div class="teach">
      <h3>🐶 Teach Snowy</h3>
      ${picker}
      ${snowy(`Woof! ${/\?$/.test(b.label) ? `<b>${escHtml(b.label)}</b> I really want to know!` : `I don't know anything about <b>${escHtml(b.label)}</b>.`} Can you explain it to me? Use easy words, I'm only a puppy! 🐾`)}
      <p class="teach-tips">💡 Say <b>what</b> it is, give an <b>example</b>, and say <b>why</b> it happens (use "because").</p>
      <textarea id="teach-text" class="blurt-text" rows="8" placeholder="Snowy, ${escHtml(b.label)} is…"
        oninput="teach.text=this.value">${escHtml(teach.text)}</textarea>
      <div class="blurt-actions">
        ${canTalk ? `<button class="btn btn-outline" id="teach-mic" onclick="toggleTeachMic()">${_teachRec ? '⏹ Stop talking' : '🎤 Say it out loud'}</button>` : '<span></span>'}
        <button class="btn btn-primary" onclick="checkTeach()">🐶 Did Snowy understand?</button>
      </div>
      ${_whyLine('Explaining something in your own simple words (the "Feynman technique") shows you exactly which parts you don\'t really understand yet, and filling those gaps is what makes learning stick.')}
    </div>`;
    if (typing) { const ta = document.getElementById('teach-text'); ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); }
    return;
  }
  const r = teach.result;
  const ok = r.ok.filter(Boolean).length;
  const say = r.pct >= 70 ? `Woof woof! 🎉 I understand <b>${escHtml(b.label)}</b> now! You're a great teacher!`
    : r.pct >= 40 ? `I understood some of it! 🐾 But I still have questions…`
    : `Hmm, I'm a confused puppy 🥺 Can you tell me more?`;
  const badge = (on, yes, no) => `<span class="teach-badge ${on ? 'ok' : 'miss'}">${on ? '✅ ' + yes : '➕ ' + no}</span>`;
  body.innerHTML = `<div class="teach">
    <h3>🐶 Teach Snowy</h3>
    ${picker}
    ${snowy(say)}
    <div class="teach-badges">
      ${badge(r.simple, 'Simple words', 'Try shorter sentences')}
      ${badge(r.example, 'Gave an example', 'Add an example ("for example…")')}
      ${badge(r.why, 'Said why', 'Say why ("because…")')}
    </div>
    <div class="blurt-branch"><div class="blurt-bhead"><b>Snowy understood ${ok} of ${r.ok.length} key points</b><span></span>
      ${b.noteId ? `<button class="btn btn-sm btn-outline" onclick="jumpToNoteFromMindmap('${b.noteId}')">📖 Read</button>` : ''}</div>
      <ul>${b.points.map((p, i) => r.ok[i]
        ? `<li class="ok">✅ ${escHtml(p)}</li>`
        : `<li class="miss">🐶 “But what about this bit?” <button class="btn btn-sm btn-outline" onclick="this.outerHTML='<b>'+this.dataset.p+'</b>'" data-p="${escHtml(p)}">Think first, then show me</button></li>`).join('')}</ul>
    </div>
    <div class="blurt-actions">
      <button class="btn btn-outline" onclick="teach.result=null;renderTeach(chapterMindmap(selectedTopic))">✏️ Explain more</button>
      ${teach.bi + 1 < branches.length ? `<button class="btn btn-primary" onclick="pickTeachTopic(${teach.bi + 1})">Next topic →</button>` : ''}
    </div>
  </div>`;
}

function pickTeachTopic(i) {
  stopTeachMic();
  teach = { topicId: selectedTopic, bi: i, text: '', result: null };
  renderTeach(chapterMindmap(selectedTopic));
}

function checkTeach() {
  stopTeachMic();
  const text = teach.text;
  if (_blurtWords(text) < 8) return showToast('error', 'Snowy needs a bit more than that. Try a few sentences!');
  const b = _teachBranches(chapterMindmap(selectedTopic))[teach.bi];
  const ok = blurtCheck(text, b.points);
  const pct = Math.round(ok.filter(Boolean).length / ok.length * 100);
  const sentences = text.split(/[.!?]+/).filter(s => s.trim());
  teach.result = {
    ok, pct,
    simple: _blurtWords(text) / Math.max(sentences.length, 1) <= 22,
    example: /\b(example|e\.g|such as|like|for instance|eg)\b/i.test(text),
    why: /\b(because|so that|therefore|that's why|due to|since|so)\b/i.test(text)
  };
  const best = (studyTeach[selectedTopic] = studyTeach[selectedTopic] || {});
  if (!(best[b.label] >= pct)) best[b.label] = pct;
  try { localStorage.setItem('studyhub_teach', JSON.stringify(studyTeach)); } catch (e) {}
  if (pct >= 70 && typeof snowyEarnTokens === 'function') snowyEarnTokens('teach:' + selectedTopic + ':' + teach.bi, true, { questionType: 'numerical' });
  renderTeach(chapterMindmap(selectedTopic));
}

/** Dictation: speech is added to what she has typed. Chrome, Edge and Safari (iPad too) support it. */
function toggleTeachMic() {
  if (_teachRec) return stopTeachMic();
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  const rec = new SR();
  rec.lang = 'en-IN'; rec.continuous = true; rec.interimResults = false;
  rec.onresult = e => {
    for (let i = e.resultIndex; i < e.results.length; i++) {
      if (!e.results[i].isFinal) continue;
      const t = e.results[i][0].transcript.trim();
      teach.text = (teach.text.trim() + ' ' + t.charAt(0).toUpperCase() + t.slice(1) + '.').trim();
      const ta = document.getElementById('teach-text');
      if (ta) ta.value = teach.text;
    }
  };
  rec.onerror = e => { if (e.error === 'not-allowed') showToast('error', 'Allow the microphone to talk to Snowy.'); stopTeachMic(); };
  rec.onend = () => { if (_teachRec === rec) stopTeachMic(); };
  _teachRec = rec;
  rec.start();
  const btn = document.getElementById('teach-mic');
  if (btn) btn.textContent = '⏹ Stop talking';
}
function stopTeachMic() {
  const rec = _teachRec;
  _teachRec = null;
  if (rec) try { rec.stop(); } catch (e) {}
  const btn = document.getElementById('teach-mic');
  if (btn) btn.textContent = '🎤 Say it out loud';
}

/** Interleaving: an equal share of questions from every chapter she has started, shuffled together. */
function mixedPracticePool(size = 20) {
  const started = appData.topics.filter(t => chapterMastery(t.id).attempted || studyRevisions[t.id]).map(t => t.id);
  if (started.length < 2) return [];
  const per = Math.ceil(size / started.length);
  return started.flatMap(tid => _shuffle(gradableQuestions(tid).filter(q => isQuizType(q) && !isDiagramMcq(q))).slice(0, per));
}
function _pretestSkipped(tid) { try { return (localStorage.getItem('studyhub_pretest_skip') || '').split(',').includes(tid); } catch (e) { return false; } }
function skipPretest(tid) {
  try { localStorage.setItem('studyhub_pretest_skip', [...(localStorage.getItem('studyhub_pretest_skip') || '').split(',').filter(Boolean), tid].join(',')); } catch (e) {}
  renderMain();
}
function startMixedPractice() {
  if (!mixedPracticePool().length) return showToast('info', '🔀 Practise at least two chapters first. Then Mixed Practice shuffles them together.');
  startQuizSession('mixed', null, 20);
}

// ===== FULL SCREEN VIEW =====
// body.full-view hides the header, menus, chapter sidebar and games so the page gets the whole screen, plus the
// browser's own fullscreen where allowed (not on iPhone). The Exit button, Esc, or leaving browser fullscreen ends it.
function toggleFullView(on = !document.body.classList.contains('full-view')) {
  document.body.classList.toggle('full-view', on);
  if (on && document.documentElement.requestFullscreen && !document.fullscreenElement) document.documentElement.requestFullscreen().catch(() => {});
  if (!on && document.fullscreenElement) document.exitFullscreen().catch(() => {});
}
document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) document.body.classList.remove('full-view'); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && document.body.classList.contains('full-view')) toggleFullView(false); });

function renderMindMap(mmData) {
  const body = document.getElementById('content-body');
  if (!mmData || !mmData.maps || !mmData.maps.length) {
    body.innerHTML = '<div class="empty-state"><div class="empty-icon">🧠</div><h3>No mind map for this chapter</h3></div>';
    return;
  }
  const maps = mmData.maps;
  const map = maps[Math.min(mindMapIndex, maps.length - 1)];
  const building = mindBuild && mindBuild.topicId === selectedTopic && mindBuild.part === mindMapIndex;
  const mapTabs = maps.length > 1
    ? `<div class="mindmap-part-tabs">${maps.map((m, i) =>
        `<div class="q-tab ${mindMapIndex === i ? 'active' : ''}" onclick="switchMindMapPart(${i})">${escHtml(m.title)}</div>`
      ).join('')}</div>`
    : '';
  const flowHtml = (map.flow && map.flow.length > 1)
    ? `<div class="mm-flow" aria-label="How ideas connect in sequence">
        <span class="mm-flow-label">Idea flow</span>
        <div class="mm-flow-track">${map.flow.map((f, i) => {
          const hasBranch = map.branches.some(b => b.id === f.id);
          const step = hasBranch
            ? `<button type="button" class="mm-flow-step" onclick="highlightMindBranch('${f.id}')">${escHtml(f.label)}</button>`
            : `<span class="mm-flow-step mm-flow-muted">${escHtml(f.label)}</span>`;
          return (i ? '<span class="mm-flow-arrow" aria-hidden="true">→</span>' : '') + step;
        }).join('')}</div>
      </div>`
    : '';
  const branchHtml = map.branches.map((b, bi) => {
    const concepts = (b.concepts || []).slice(0, 6).map(c =>
      `<li onclick="event.stopPropagation();this.classList.add('shown')">${mathText(c)}</li>`
    ).join('');
    const linkChips = (b.links || []).map(link => {
      const lid = typeof link === 'string' ? link : link.id;
      const rel = (typeof link === 'object' && link.rel) ? link.rel : 'links to';
      const linked = map.branches.find(x => x.id === lid);
      if (!linked) return '';
      return `<button type="button" class="mm-link-chip" onclick="event.stopPropagation();highlightMindBranch('${lid}')" title="How this idea connects">
        <span class="mm-rel">${escHtml(rel)}</span><span class="mm-rel-target">${escHtml(linked.label)}</span>
      </button>`;
    }).join('');
    const noteIds = (b.noteIds || (b.noteId ? [b.noteId] : []))
      .filter(nid => appData.content.some(c => c.id === nid && c.type === 'note'));
    const noteChips = noteIds.slice(0, 3).map(nid => {
      const note = appData.content.find(c => c.id === nid);
      return `<button type="button" class="mm-note-chip" onclick="event.stopPropagation();jumpToNoteFromMindmap('${nid}')" title="Open the full note">📄 ${escHtml(mindmapNoteLabel(nid))}${notePage(note) ? ` · 📖 ${escHtml(notePage(note))}` : ''}</button>`;
    }).join('');
    return `<li class="mm-kid" id="mm-branch-${b.id}">
      <div class="mm-node ${b.color || 'mm-c' + ((bi % 7) + 1)}" onclick="highlightMindBranch('${b.id}')">
        <span class="mm-node-num">${bi + 1}</span>${mathText(b.label)}
      </div>
      ${concepts ? `<ul class="mm-leaves">${concepts}</ul>` : ''}
      ${noteChips || linkChips ? `<div class="mm-foot">${noteChips}${linkChips}</div>` : ''}
    </li>`;
  }).join('');
  body.innerHTML = `
    <div class="mindmap-wrap fade-in">
      <div class="mm-toolbar">
        <p class="lead mm-lead">The whole of <strong>${escHtml(mmData.chapterTitle)}</strong> on one page. Read it centre → branches → points.</p>
        ${building ? '' : `<label class="tl-toggle"><input type="checkbox" ${mindMapQuizMode ? 'checked' : ''} onchange="mindMapQuizMode=this.checked;renderMindMap(chapterMindmap(selectedTopic))"> 🙈 Self-test: hide points, tap to reveal</label>
        ${map.branches.filter(b => (b.concepts || []).length).length >= 2 ? '<button class="btn btn-primary" onclick="startMindBuild()">🧩 Build it yourself</button>' : ''}`}
      </div>
      ${mapTabs}
      ${building ? `<div id="mb-host" onpointerdown="_mbPointerDown(event)">${mindBuildHtml(map)}</div>` : `${flowHtml}
      <div class="mm-map${mindMapQuizMode ? ' mm-quiz' : ''}">
        <div class="mm-root"><span class="mm-root-icon">🧠</span><span>${escHtml(map.center)}</span></div>
        <ul class="mm-kids">${branchHtml}</ul>
      </div>`}
    </div>`;
}

// ===== BUILD THE MIND MAP (drag points onto their branches) =====
// Branch titles stay; their points are shuffled into a bank. A point is right on any branch that has the same text.
let mindBuild = null; // { topicId, part, items: [{ t, b }], bank: [i], placed: { i: branch }, sel, checked }

function startMindBuild() {
  const mm = chapterMindmap(selectedTopic);
  const map = mm && mm.maps[Math.min(mindMapIndex, mm.maps.length - 1)];
  if (!map) return;
  const perBranch = map.branches.length > 7 ? 3 : 4; // keep the bank to ~25 points
  const items = [];
  map.branches.forEach((b, bi) => (b.concepts || []).slice(0, perBranch).forEach(t => items.push({ t, b: bi })));
  mindBuild = { topicId: selectedTopic, part: mindMapIndex, items, bank: _shuffle(items.map((_, i) => i)), placed: {}, sel: null, checked: false };
  renderMindMap(mm);
}

function _mbRight(i) {
  const g = mindBuild;
  return g.items.some(x => x.t === g.items[i].t && x.b === g.placed[i]);
}

function _mbPlace(i, branch) {
  const g = mindBuild;
  g.bank = g.bank.filter(x => x !== i);
  delete g.placed[i];
  if (branch >= 0) g.placed[i] = branch; else g.bank.push(i);
  g.sel = null;
  g.checked = false;
  _mbRedraw();
}

function _mbChipHtml(i) {
  const g = mindBuild;
  const state = g.checked && g.placed[i] !== undefined ? (_mbRight(i) ? ' ok' : ' bad') : '';
  return `<span class="lg-chip mb-chip${g.sel === i ? ' sel' : ''}${state}" data-item="${i}">${escHtml(g.items[i].t)}</span>`;
}

function mindBuildHtml(map) {
  const g = mindBuild;
  const placedCount = Object.keys(g.placed).length;
  const nRight = Object.keys(g.placed).filter(i => _mbRight(+i)).length;
  const done = g.checked && nRight === g.items.length;
  const branches = map.branches.map((b, bi) => {
    const need = g.items.filter(x => x.b === bi).length;
    if (!need) return '';
    const here = Object.keys(g.placed).filter(i => g.placed[i] === bi).map(Number);
    return `<li class="mm-kid">
      <div class="mm-node ${b.color || 'mm-c' + ((bi % 7) + 1)}"><span class="mm-node-num">${bi + 1}</span>${escHtml(b.label)}</div>
      <div class="mb-drop" data-branch="${bi}">${here.map(_mbChipHtml).join('') || `<span class="mb-hint">Drop ${need} point${need > 1 ? 's' : ''} here</span>`}</div>
    </li>`;
  }).join('');
  return `
    <div class="mb-bar">
      <strong>🧩 Build the map:</strong> drag each point to its branch — or tap a point, then tap a branch.
      <span class="mb-count">${placedCount}/${g.items.length} placed</span>
    </div>
    <div class="mm-map">
      <div class="mm-root"><span class="mm-root-icon">🧠</span><span>${escHtml(map.center)}</span></div>
      <ul class="mm-kids">${branches}</ul>
    </div>
    <div class="mb-bank-wrap">
      <div class="lg-bank mb-bank" data-branch="-1">${g.bank.map(_mbChipHtml).join('') || (done ? '' : '<span class="lg-hint">All points placed — press Check!</span>')}</div>
      <div class="lg-foot">
        ${done ? '<span class="lg-score good">🎉 You built the whole map! Counted as a revision.</span>'
          : g.checked ? `<span class="lg-score">✅ ${nRight} of ${g.items.length} right</span>` : ''}
        ${g.checked && !done ? '<button class="btn btn-outline" onclick="_mbTakeBackWrong()">↩ Take back wrong ones</button>' : ''}
        ${done ? '<button class="btn btn-outline" onclick="startMindBuild()">🔄 Build again</button>'
          : `<button class="btn btn-primary" onclick="_mbCheck()" ${placedCount ? '' : 'disabled'}>✅ Check</button>`}
        <button class="btn btn-outline" onclick="mindBuild=null;renderMindMap(chapterMindmap(selectedTopic))">🧠 See the full map</button>
      </div>
    </div>`;
}

function _mbRedraw() {
  const host = document.getElementById('mb-host');
  const mm = chapterMindmap(selectedTopic);
  if (host && mindBuild) host.innerHTML = mindBuildHtml(mm.maps[mindBuild.part]);
  else renderMindMap(mm);
}

function _mbCheck() {
  const g = mindBuild;
  g.checked = true;
  if (g.items.every((_, i) => _mbRight(i))) {
    logChapterRevision(g.topicId);
    if (typeof princessOnCorrectAnswer === 'function') princessOnCorrectAnswer('mindbuild:' + g.topicId);
  }
  _mbRedraw();
}

function _mbTakeBackWrong() {
  const g = mindBuild;
  Object.keys(g.placed).map(Number).filter(i => !_mbRight(i)).forEach(i => { delete g.placed[i]; g.bank.push(i); });
  g.checked = false;
  _mbRedraw();
}

function _mbPointerDown(e) {
  const g = mindBuild;
  if (!g || e.button > 0) return;
  const chipEl = e.target.closest('.mb-chip');
  if (!chipEl) {
    const zone = e.target.closest('[data-branch]');
    if (g.sel !== null && zone) _mbPlace(g.sel, +zone.dataset.branch);
    return;
  }
  const i = +chipEl.dataset.item;
  _chipDrag(e, chipEl, '#mb-host [data-branch]',
    el => el ? _mbPlace(i, +el.dataset.branch) : _mbRedraw(),
    () => { g.sel = g.sel === i ? null : i; _mbRedraw(); });
}

function highlightMindBranch(branchId) {
  const el = document.getElementById('mm-branch-' + branchId);
  if (!el) return;
  el.scrollIntoView({ behavior: 'smooth', block: 'center' });
  el.classList.remove('mm-flash');
  void el.offsetWidth;
  el.classList.add('mm-flash');
  setTimeout(() => el.classList.remove('mm-flash'), 1800);
}

function cheatSheetPlainText(csData) {
  if (!csData) return '';
  const lines = [csData.chapterTitle, '—'.repeat(40)];
  if (csData.topTen && csData.topTen.length) {
    lines.push('', 'TOP 12 — LAST MINUTE');
    csData.topTen.forEach((t, i) => lines.push(`${i + 1}. ${t}`));
  }
  (csData.groups || []).forEach(g => {
    lines.push('', g.title);
    (g.items || []).forEach(item => {
      lines.push(item.term ? `• ${item.term} → ${item.text}` : `• ${item.text}`);
    });
  });
  return lines.join('\n');
}

function copyCheatSheet() {
  const cs = chapterCheatsheet(selectedTopic);
  if (!cs) return;
  const text = cheatSheetPlainText(cs);
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(() => showToast('success', 'Cheat sheet copied')).catch(() => showToast('error', 'Copy failed'));
  } else {
    showToast('error', 'Copy not supported');
  }
}

function printCheatSheet() {
  const el = document.getElementById('cheatsheet-print');
  if (!el) return;
  const w = window.open('', '_blank');
  if (!w) { showToast('error', 'Allow pop-ups to print'); return; }
  w.document.write(`<!DOCTYPE html><html><head><title>Cheat Sheet</title>
    <style>body{font-family:system-ui,sans-serif;padding:24px;max-width:800px;margin:0 auto;font-size:12px;line-height:1.45}
    h1{font-size:18px;margin:0 0 8px}h2{font-size:13px;margin:20px 0 8px;border-bottom:1px solid #ccc}
    ol,ul{margin:0;padding-left:20px}li{margin-bottom:4px}strong{color:#111}
    .top{background:#fff8e6;border:1px solid #e8c96a;padding:12px;border-radius:8px;margin-bottom:16px}</style></head><body>`);
  w.document.write(el.innerHTML);
  w.document.write('</body></html>');
  w.document.close();
  w.focus();
  setTimeout(() => { w.print(); w.close(); }, 300);
}

function shuffleWordCards() {
  const cs = chapterCheatsheet(selectedTopic);
  if (!cs || !cs.wordCards) return;
  wordCardOrder = _shuffle(cs.wordCards.map(c => c.id));
  activeWordId = null;
  renderOneWordCards(cs);
}

function toggleWordCard(cardId) {
  const wasHidden = activeWordId !== cardId;
  activeWordId = activeWordId === cardId ? null : cardId;
  const cs = chapterCheatsheet(selectedTopic);
  if (cs) renderOneWordCards(cs);
  // Snowy: earn token for flipping a card open (not closing)
  if (wasHidden && typeof snowyOnWordCardFlipped === 'function') snowyOnWordCardFlipped();
  if (wasHidden && typeof princessOnWordCardFlipped === 'function') princessOnWordCardFlipped();
}

function revealAllWordCards() {
  const panel = document.getElementById('ow-meaning-panel');
  if (!panel) return;
  const cs = chapterCheatsheet(selectedTopic);
  if (!cs || !cs.wordCards) return;
  panel.innerHTML = `<div class="ow-all-revealed">
    <h3>All ${cs.wordCards.length} definitions</h3>
    <dl class="ow-all-list">${cs.wordCards.map(c =>
      `<div class="ow-all-row"><dt>${escHtml(c.word)}</dt><dd>${escHtml(c.meaning)}</dd></div>`
    ).join('')}</dl>
  </div>`;
  panel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function renderOneWordCards(csData) {
  const body = document.getElementById('content-body');
  const cards = csData && csData.wordCards ? csData.wordCards : [];
  if (!cards.length) {
    body.innerHTML = '<div class="empty-state"><div class="empty-icon">🔤</div><h3>No one-word cards for this chapter</h3></div>';
    return;
  }
  if (!wordCardOrder.length) wordCardOrder = cards.map(c => c.id);
  const byId = Object.fromEntries(cards.map(c => [c.id, c]));
  const ordered = wordCardOrder.map(id => byId[id]).filter(Boolean);
  const active = activeWordId ? byId[activeWordId] : null;
  const activeHtml = active ? `
    <div class="ow-reveal-box fade-in" id="ow-meaning-panel">
      <div class="ow-reveal-head">
        <span class="ow-reveal-word">${mathText(active.word)}</span>
        ${active.noteId ? `<button type="button" class="btn btn-sm btn-outline" onclick="jumpToNoteFromMindmap('${active.noteId}')">📄 Full notes</button>` : ''}
      </div>
      <p class="ow-reveal-meaning">${mathText(active.meaning)}</p>
    </div>` : `<div class="ow-reveal-box ow-reveal-empty" id="ow-meaning-panel">
      <p>Tap any word below to reveal its definition</p>
    </div>`;
  const gridHtml = ordered.map(c => {
    const isActive = c.id === activeWordId;
    return `<button type="button" class="ow-card ${isActive ? 'active' : ''}" onclick="toggleWordCard('${c.id}')" aria-pressed="${isActive}">
      <span class="ow-card-word">${mathText(c.word)}</span>
      ${isActive ? '<span class="ow-card-hint">tap to hide</span>' : '<span class="ow-card-hint">tap for meaning</span>'}
    </button>`;
  }).join('');
  const revealed = activeWordId ? 1 : 0;
  body.innerHTML = `
    <div class="oneword-wrap fade-in">
      <div class="ow-toolbar">
        <p class="lead ow-lead"><strong>${cards.length} one-word questions</strong> for ${escHtml(csData.chapterTitle)} — tap a word to generate its definition. Great for last-minute vocab drill.</p>
        <div class="ow-actions">
          <button type="button" class="btn btn-sm btn-outline" onclick="shuffleWordCards()">🔀 Shuffle</button>
          <button type="button" class="btn btn-sm btn-outline" onclick="revealAllWordCards()">📋 Show all</button>
        </div>
      </div>
      ${activeHtml}
      <div class="ow-grid">${gridHtml}</div>
      <p class="ow-hint">💡 ${revealed ? 'Definition shown above' : 'Pick any term'} — use Shuffle to test yourself in random order.</p>
    </div>`;
}

function renderCheatSheet(csData) {
  const body = document.getElementById('content-body');
  if (!csData || !csData.groups || !csData.groups.length) {
    body.innerHTML = '<div class="empty-state"><div class="empty-icon">⚡</div><h3>No cheat sheet for this chapter</h3></div>';
    return;
  }
  const topHtml = (csData.topTen && csData.topTen.length)
    ? `<div class="cs-top-box" id="cheatsheet-print-top">
        <h3>🔥 Top ${csData.topTen.length} — cram these first</h3>
        <ol class="cs-top-list">${csData.topTen.map(t => `<li>${mathText(t)}</li>`).join('')}</ol>
      </div>`
    : '';
  const groupsHtml = csData.groups.map(g => {
    const items = (g.items || []).map(item => {
      const line = item.term
        ? `<strong>${escHtml(item.term)}</strong> <span class="cs-arrow">→</span> ${mathText(item.text)}`
        : mathText(item.text);
      if (item.noteId) {
        const pg = notePage(appData.content.find(c => c.id === item.noteId));
        return `<li class="cs-item cs-clickable" onclick="jumpToNoteFromMindmap('${item.noteId}')" title="Open full notes">${line}${pg ? ` <span class="cs-page">📖 ${escHtml(pg)}</span>` : ''}</li>`;
      }
      return `<li class="cs-item">${line}</li>`;
    }).join('');
    return `<section class="cs-group cs-${g.id}">
      <h3>${escHtml(g.title)}</h3>
      <ul class="cs-list">${items}</ul>
    </section>`;
  }).join('');
  body.innerHTML = `
    <div class="cheatsheet-wrap fade-in" id="cheatsheet-print">
      <div class="cs-toolbar">
        <p class="lead cs-lead">High-yield points for <strong>${escHtml(csData.chapterTitle)}</strong> — definitions, comparisons &amp; exam traps. Tap any linked line to open notes.</p>
        <div class="cs-actions">
          <button type="button" class="btn btn-sm btn-outline" onclick="copyCheatSheet()">📋 Copy all</button>
          <button type="button" class="btn btn-sm btn-outline" onclick="printCheatSheet()">🖨️ Print</button>
          ${selectedSubject === 'chemistry' && typeof CHEM_ELEMENTS !== 'undefined' ? `<button type="button" class="btn btn-sm btn-outline" onclick="ciOpen()">🧪 Periodic table</button>` : ''}
          <button type="button" class="btn btn-sm btn-primary" onclick="openQuizBuilder({topicId:'${selectedTopic}',source:'chapter',count:15})">▶ Quick quiz</button>
        </div>
      </div>
      ${topHtml}
      <div class="cs-grid">${groupsHtml}</div>
    </div>`;
}

function isAdminSessionActive() {
  try {
    return Date.now() < parseInt(sessionStorage.getItem('studyhub_admin_until') || '0', 10);
  } catch (e) {
    return false;
  }
}

function grantAdminSession() {
  try {
    sessionStorage.setItem('studyhub_admin_until', String(Date.now() + ADMIN_SESSION_MS));
  } catch (e) {}
}

function verifyAdminPassword(pw) {
  const expected = (typeof window.__STUDYHUB_ADMIN_PW === 'string' && window.__STUDYHUB_ADMIN_PW)
    ? window.__STUDYHUB_ADMIN_PW
    : '1234';
  return pw === expected;
}

function requireAdminAccess(onSuccess) {
  if (isAdminSessionActive()) {
    onSuccess();
    return;
  }
  window._adminPwCallback = onSuccess;
  const input = document.getElementById('admin-pw-input');
  if (input) input.value = '';
  openModal('modal-admin-pw');
  setTimeout(() => input && input.focus(), 80);
}

function submitAdminPassword(e) {
  if (e) e.preventDefault();
  const input = document.getElementById('admin-pw-input');
  const pw = input ? input.value : '';
  if (!verifyAdminPassword(pw)) {
    showToast('error', '❌ Incorrect admin password.');
    return;
  }
  grantAdminSession();
  closeModal('modal-admin-pw');
  if (window._adminPwCallback) {
    window._adminPwCallback();
    window._adminPwCallback = null;
  }
}

function markNoteEdited(noteId) {
  if (isUserCreatedContentId(noteId)) return;
  if (!appData.editedContentIds) appData.editedContentIds = [];
  if (!appData.editedContentIds.includes(noteId)) appData.editedContentIds.push(noteId);
}

function toggleAdvanceReading(noteId) {
  const panel = document.getElementById('adv-panel-' + noteId);
  const btn = document.getElementById('adv-toggle-' + noteId);
  if (!panel) return;
  const open = panel.hidden;
  panel.hidden = !open;
  if (open) advanceReadingOpen.add(noteId);
  else advanceReadingOpen.delete(noteId);
  if (btn) {
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    btn.classList.toggle('open', open);
  }
}

function buildAdvanceReadingHtml(n) {
  const hasContent = !!(n.advanceReading && String(n.advanceReading).trim());
  const isOpen = advanceReadingOpen.has(n.id);
  const meta = n.advanceReadingAt
    ? `<span class="adv-read-meta">Updated ${new Date(n.advanceReadingAt).toLocaleDateString()}</span>`
    : '';
  const body = hasContent
    ? `<div class="rich-html advance-reading-body">${renderNoteHtml(n.advanceReading)}</div>`
    : `<p class="adv-read-empty">No advance reading yet. Teachers or students with the admin password can add deeper material, extra examples, or Olympiad extensions here.</p>`;
  return `
    <div class="advance-reading-block" id="adv-read-${n.id}">
      <button type="button" class="advance-reading-toggle${isOpen ? ' open' : ''}" id="adv-toggle-${n.id}"
        aria-expanded="${isOpen ? 'true' : 'false'}" onclick="toggleAdvanceReading('${n.id}')">
        <span class="adv-read-label">📚 Advance Reading</span>
        ${hasContent ? '<span class="adv-read-badge">Available</span>' : '<span class="adv-read-badge empty">None yet</span>'}
        ${meta}
        <span class="note-chevron adv-chevron">▼</span>
      </button>
      <div class="advance-reading-panel" id="adv-panel-${n.id}" ${isOpen ? '' : 'hidden'}>
        ${body}
        <div class="adv-read-actions">
          <button type="button" class="btn btn-sm btn-outline" onclick="openAdvanceReadingEditor('${n.id}')">✏️ ${hasContent ? 'Edit' : 'Add'} advance reading</button>
        </div>
      </div>
    </div>`;
}

function openAdvanceReadingEditor(noteId) {
  requireAdminAccess(() => {
    const note = appData.content.find(c => c.id === noteId);
    if (!note || note.type !== 'note') return;
    advanceReadingEditNoteId = noteId;
    const sub = document.getElementById('adv-read-subtitle');
    if (sub) sub.textContent = note.subtopic || 'Note';
    const ta = document.getElementById('adv-read-text');
    if (ta) ta.value = note.advanceReading || '';
    openModal('modal-advance-reading');
    setTimeout(() => ta && ta.focus(), 80);
  });
}

function saveAdvanceReadingContent(e) {
  e.preventDefault();
  if (!advanceReadingEditNoteId) return;
  const idx = appData.content.findIndex(c => c.id === advanceReadingEditNoteId);
  if (idx < 0) return;
  const text = (document.getElementById('adv-read-text').value || '').trim();
  const item = Object.assign({}, appData.content[idx]);
  if (text) {
    item.advanceReading = text;
    item.advanceReadingAt = new Date().toISOString();
  } else {
    delete item.advanceReading;
    delete item.advanceReadingAt;
  }
  appData.content[idx] = item;
  markNoteEdited(advanceReadingEditNoteId);
  if (!saveData()) return;
  advanceReadingOpen.add(advanceReadingEditNoteId);
  closeModal('modal-advance-reading');
  advanceReadingEditNoteId = null;
  showToast('success', text ? '✅ Advance reading saved.' : '🗑️ Advance reading cleared.');
  render();
}

function clearAdvanceReading() {
  const ta = document.getElementById('adv-read-text');
  if (ta) ta.value = '';
}

// ===== MY HIGHLIGHTS + MY NOTES =====
// studyAnnotations[noteId] = { hl: [{ t, c: 'y'|'g'|'r', at }], my, myAt, pn: {key: {q, t, at}}, dead: {key: deletedAt} }
// `at` stamps + `dead` tombstones let _mergeAnnot make the newest change win across devices (deletes too).
// Highlights are painted with the CSS Custom Highlight API (no DOM changes), matched by text.
const HL_COLORS = { y: '⭐ Key', g: '✅ Got it', r: '❓ Confusing' };
const myNotesOpen = new Set();
let _hlPending = null;

function saveAnnotations() {
  try { localStorage.setItem('studyhub_annotations', JSON.stringify(studyAnnotations)); } catch (e) {}
  markSyncDirty();
}

function _annot(noteId) { return studyAnnotations[noteId] || { hl: [], my: '' }; }
// Case-insensitive: selection text follows CSS text-transform, the DOM text doesn't.
function _hlKey(s) { return String(s || '').replace(/\s+/g, '').toLowerCase(); }

function _setAnnot(noteId, a) {
  if (!a.hl.length && !(a.my || '').trim() && !Object.keys(a.pn || {}).length && !Object.keys(a.dead || {}).length && !a.myAt) delete studyAnnotations[noteId];
  else studyAnnotations[noteId] = a;
  saveAnnotations();
}

function _hlTextNodes(root) {
  const out = [];
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode: n => n.parentElement.closest('.my-notes, .para-note, button, textarea, .xref-bar') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT
  });
  while (w.nextNode()) out.push(w.currentNode);
  return out;
}

/** Repaint every highlight for note cards currently on screen. */
function applyHighlights() {
  paraNotesAfterRender();
  if (!window.CSS || !CSS.highlights || typeof Highlight === 'undefined') return;
  const sets = { y: new Highlight(), g: new Highlight(), r: new Highlight() };
  document.querySelectorAll('.note-block[id^="note-"]').forEach(card => {
    const a = studyAnnotations[card.id.slice(5)];
    const body = card.querySelector('.note-body');
    if (!a || !a.hl.length || !body) return;
    // Whitespace-free text with a map back to (node, offset), so matches survive line breaks and tags.
    let flat = '';
    const map = [];
    _hlTextNodes(body).forEach(node => {
      const s = node.nodeValue;
      for (let i = 0; i < s.length; i++) if (!/\s/.test(s[i])) { flat += s[i].toLowerCase(); map.push([node, i]); }
    });
    a.hl.forEach(h => {
      const key = _hlKey(h.t);
      const at = key ? flat.indexOf(key) : -1;
      if (at < 0 || !sets[h.c]) return;
      const r = new Range();
      const end = map[at + key.length - 1];
      r.setStart(map[at][0], map[at][1]);
      r.setEnd(end[0], end[1] + 1);
      sets[h.c].add(r);
    });
  });
  Object.entries(sets).forEach(([c, h]) => CSS.highlights.set('hl-' + c, h));
}

function _hlToolbar() {
  let bar = document.getElementById('hl-toolbar');
  if (bar) return bar;
  bar = document.createElement('div');
  bar.id = 'hl-toolbar';
  bar.innerHTML = Object.entries(HL_COLORS).map(([c, label]) =>
    `<button class="hl-btn hl-${c}" data-c="${c}">${label}</button>`).join('') +
    '<button class="hl-btn hl-x" data-c="x">🧽 Erase</button>';
  // Keep the text selection alive while tapping a button.
  bar.addEventListener('mousedown', e => e.preventDefault());
  bar.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (b && _hlPending) highlightSelection(_hlPending.noteId, _hlPending.text, b.dataset.c);
  });
  document.body.appendChild(bar);
  return bar;
}

function _onSelectionChange() {
  const sel = window.getSelection();
  const bar = document.getElementById('hl-toolbar');
  const text = sel && !sel.isCollapsed ? sel.toString().trim() : '';
  const el = n => n && (n.nodeType === 1 ? n : n.parentElement);
  const body = text.length >= 2 && el(sel.anchorNode) && el(sel.anchorNode).closest('.note-block .note-body');
  if (!body || !body.contains(sel.focusNode) || el(sel.anchorNode).closest('.my-notes, .para-note, textarea')) {
    if (bar) bar.classList.remove('show');
    return;
  }
  _hlPending = { noteId: body.closest('.note-block').id.slice(5), text: text.replace(/\s+/g, ' ').slice(0, 400) };
  if (hlMode) { if (_ptrDown) return; highlightSelection(_hlPending.noteId, _hlPending.text, hlMode); return; } // highlighter mode: no toolbar, just mark it
  const rect = sel.getRangeAt(0).getBoundingClientRect();
  const tb = _hlToolbar();
  tb.classList.add('show');
  // Below the selection: the phone's own copy menu appears above it.
  const left = Math.max(8, Math.min(rect.left + rect.width / 2 - tb.offsetWidth / 2, window.innerWidth - tb.offsetWidth - 8));
  const top = rect.bottom + 10 + tb.offsetHeight > window.innerHeight ? rect.top - tb.offsetHeight - 10 : rect.bottom + 10;
  tb.style.left = left + 'px';
  tb.style.top = Math.max(8, top) + 'px';
}
let _selTimer = null;
// Touch: wait until the finger stops dragging the selection handles. Mouse / Pencil: mark on release (not mid-drag).
let _ptrDown = false, _ptrUpAt = 0;
document.addEventListener('pointerdown', e => { if (e.pointerType !== 'touch') _ptrDown = true; });
document.addEventListener('selectionchange', () => {
  clearTimeout(_selTimer);
  _selTimer = setTimeout(_onSelectionChange, !hlMode ? 250 : Date.now() - _ptrUpAt < 200 ? 30 : 700);
});
document.addEventListener('pointerup', e => {
  if (e.pointerType === 'touch') return;
  _ptrDown = false; _ptrUpAt = Date.now();
  if (hlMode) { clearTimeout(_selTimer); _selTimer = setTimeout(_onSelectionChange, 30); }
});

// ===== HIGHLIGHTER MODE (like a PDF reader): pick a colour, then every selection is marked straight away =====
let hlMode = null; // null | 'y' | 'g' | 'r' | 'x' (x = erase)
function setHlMode(m) {
  hlMode = m || null;
  document.body.classList.toggle('hl-mode', !!hlMode);
  let pill = document.getElementById('hl-pill');
  if (!pill) {
    pill = document.createElement('div');
    pill.id = 'hl-pill';
    pill.addEventListener('mousedown', e => e.preventDefault());
    document.body.appendChild(pill);
  }
  pill.hidden = !hlMode;
  pill.innerHTML = '<span class="hl-pill-t">🖍 Highlighter</span>' +
    Object.entries(HL_COLORS).map(([c, label]) => `<button class="hl-btn hl-${c}${hlMode === c ? ' on' : ''}" onclick="setHlMode('${c}')">${label}</button>`).join('') +
    `<button class="hl-btn hl-x${hlMode === 'x' ? ' on' : ''}" onclick="setHlMode('x')">🧽 Erase</button><button class="hl-btn hl-done" onclick="setHlMode(null)">✓ Done</button>`;
  const tb = document.getElementById('hl-toolbar');
  if (tb) tb.classList.remove('show');
  const hb = document.getElementById('hl-head-btn');
  if (hb) hb.classList.toggle('on', !!hlMode);
}


const _now = () => new Date().toISOString();
function _tomb(a, key) { a.dead = a.dead || {}; a.dead[key] = _now(); }

function highlightSelection(noteId, text, c) {
  const a = _annot(noteId);
  const key = _hlKey(text);
  // Replace any highlight that overlaps this one (the old ones are tombstoned so other devices drop them too).
  a.hl = a.hl.filter(h => { const k = _hlKey(h.t); const hit = k.includes(key) || key.includes(k); if (hit) _tomb(a, k); return !hit; });
  if (c !== 'x') { a.hl.push({ t: text, c, at: _now() }); if (a.dead) delete a.dead[key]; }
  _setAnnot(noteId, a);
  const sel = window.getSelection();
  if (sel) sel.removeAllRanges();
  _hlToolbar().classList.remove('show');
  _hlPending = null;
  updateNoteCard(noteId);
  if (c !== 'x' && !window.CSS?.highlights) showToast('success', 'Saved to 📝 My notes (colour highlights need a newer browser).');
}

function removeHighlight(noteId, i) {
  const a = _annot(noteId);
  _tomb(a, _hlKey(a.hl[i].t));
  a.hl.splice(i, 1);
  _setAnnot(noteId, a);
  if (currentView === 'revision') renderMain(); else updateNoteCard(noteId);
}

// Per-paragraph notes: a.pn = { first-40-letters-of-paragraph: { q: paragraph start, t: note } }.
const _paraKey = txt => _hlKey(txt).slice(0, 40);
const PARA_SEL = '.note-content-lead p, .note-content-body p, .note-content-lead li:not(:has(li)), .note-content-body li:not(:has(li))';

function paraNotesAfterRender() {
  document.querySelectorAll('.note-block[id^="note-"] .note-body').forEach(body => {
    body.querySelectorAll('.para-note').forEach(e => e.remove());
    const id = body.closest('.note-block').id.slice(5);
    const pn = (studyAnnotations[id] || {}).pn || {};
    body.querySelectorAll(PARA_SEL).forEach(p => {
      if (p.closest('li') && p.tagName === 'P') return;
      const txt = p.textContent.trim();
      if (txt.length < 25) return;
      const k = _paraKey(txt), t = (pn[k] || {}).t || '';
      const w = document.createElement('div');
      w.className = 'para-note' + (t ? ' has-note open' : '');
      w.dataset.k = k;
      w.dataset.q = txt.slice(0, 90);
      w.innerHTML = `<button type="button" class="pn-btn" title="Write a note about this paragraph" onclick="this.parentNode.classList.toggle('open');this.parentNode.querySelector('textarea').focus()">📝 My note</button>
        <textarea rows="2" placeholder="My note on this paragraph…" oninput="saveParaNote('${id}', this.parentNode)">${escHtml(t)}</textarea>`;
      p.tagName === 'LI' ? p.appendChild(w) : p.after(w);
    });
  });
}

function saveParaNote(noteId, w) {
  const a = _annot(noteId);
  a.pn = a.pn || {};
  const t = w.querySelector('textarea').value;
  if (t.trim()) { a.pn[w.dataset.k] = { q: w.dataset.q, t, at: _now() }; if (a.dead) delete a.dead['p:' + w.dataset.k]; }
  else if (a.pn[w.dataset.k]) { delete a.pn[w.dataset.k]; _tomb(a, 'p:' + w.dataset.k); }
  w.classList.toggle('has-note', !!t.trim());
  _setAnnot(noteId, a);
}

/** Newest change wins per highlight / paragraph note / own-words note; a later tombstone beats an older copy. */
function _mergeAnnot(m, t) {
  const at = x => (x && x.at) || '';
  const laterSrs = (x, y) => (x && x.srs && (!y || !y.srs || x.srs.next >= y.srs.next)) ? x.srs : (y && y.srs);
  const mine = { hl: {}, pn: m.pn || {} }, theirs = { hl: {}, pn: t.pn || {} };
  (m.hl || []).forEach(h => (mine.hl[_hlKey(h.t)] = h));
  (t.hl || []).forEach(h => (theirs.hl[_hlKey(h.t)] = h));
  const dm = m.dead || {}, dt = t.dead || {};
  const dead = {}, res = { hl: {}, pn: {} };
  const keys = new Set([...Object.keys(mine.hl), ...Object.keys(theirs.hl), ...Object.keys(dm), ...Object.keys(dt)]);
  new Set([...Object.keys(mine.pn), ...Object.keys(theirs.pn)]).forEach(k => keys.add('p:' + k));
  keys.forEach(k => {
    const kind = k.startsWith('p:') ? 'pn' : 'hl', kk = kind === 'pn' ? k.slice(2) : k;
    const a = mine[kind][kk], b = theirs[kind][kk];
    let best = a;
    if (b && (!a || at(b) > at(a))) best = b;
    const d = [dm[k], dt[k]].filter(Boolean).sort().pop() || '';
    if (best && at(best) >= d) {
      res[kind][kk] = Object.assign({}, best);
      const srs = laterSrs(a, b);
      if (srs) res[kind][kk].srs = srs;
    } else if (d) dead[k] = d;
  });
  const out = { hl: Object.values(res.hl), pn: res.pn, dead };
  const useTheirs = (t.myAt || '') > (m.myAt || '') || (!(t.myAt || m.myAt) && !(m.my || '').trim());
  out.my = useTheirs ? (t.my || '') : (m.my || '');
  out.myAt = useTheirs ? t.myAt : m.myAt;
  const mySrs = laterSrs({ srs: m.mySrs }, { srs: t.mySrs });
  if (mySrs) out.mySrs = mySrs;
  if (!out.myAt) delete out.myAt;
  return out;
}

function saveMyNote(noteId, text) {
  const a = _annot(noteId);
  a.my = text;
  a.myAt = _now();
  _setAnnot(noteId, a);
}

function _hlChipsHtml(noteId, a) {
  return a.hl.length ? `<div class="hl-list">${a.hl.map((h, i) =>
    `<span class="hl-chip hl-${h.c}">${escHtml(h.t.length > 120 ? h.t.slice(0, 120) + '…' : h.t)}<button onclick="removeHighlight('${noteId}',${i})" title="Remove">✕</button></span>`).join('')}</div>` : '';
}

function myNotesPanelHtml(n) {
  const a = _annot(n.id);
  const count = a.hl.length + ((a.my || '').trim() ? 1 : 0);
  return `<details class="my-notes" ${myNotesOpen.has(n.id) ? 'open' : ''} ontoggle="this.open?myNotesOpen.add('${n.id}'):myNotesOpen.delete('${n.id}')">
    <summary>📝 My notes${count ? ` <span class="my-notes-count">${count}</span>` : ''}</summary>
    <p class="my-notes-hint">Select any words above to highlight them. Write it in your own words below — that's how it sticks!</p>
    ${_hlChipsHtml(n.id, a)}
    <textarea class="my-notes-text" rows="3" placeholder="In my own words…" oninput="saveMyNote('${n.id}', this.value)">${escHtml(a.my || '')}</textarea>
  </details>`;
}

/** Kindle-style "My Clippings" as Markdown. topicId = one chapter, none = every chapter with clippings. */
function clippingsMarkdown(topicId) {
  const notes = getAnnotatedNotes().filter(n => !topicId || n.topicId === topicId);
  const byTopic = {};
  notes.forEach(n => (byTopic[n.topicId] = byTopic[n.topicId] || []).push(n));
  const label = { y: 'Key', g: 'Got it', r: 'Confusing' };
  const out = [];
  wbTopics().filter(tid => !topicId || tid === topicId).forEach(tid => { byTopic[tid] = byTopic[tid] || []; });
  Object.entries(byTopic).forEach(([tid, list]) => {
    const t = appData.topics.find(x => x.id === tid) || {};
    const subj = (appData.subjects.find(x => x.id === t.subjectId) || {}).name || '';
    out.push(`# ${t.name || (tid === '_' ? 'General sketches' : tid)}`, subj ? `_${subj} · Class 8 · exported ${new Date().toISOString().slice(0, 10)}_` : '', '');
    list.forEach(n => {
      const a = _annot(n.id);
      const pg = typeof NOTE_PAGES !== 'undefined' && NOTE_PAGES[n.id];
      out.push(`## ${n.subtopic || 'Note'}${pg ? ` (${pg})` : ''}`, '');
      a.hl.forEach(h => out.push(`> ${h.t.replace(/\s*\n\s*/g, ' ')}`, `— ${label[h.c] || 'Highlight'}`, ''));
      Object.values(a.pn || {}).forEach(x => out.push(`> ${x.q}…`, '', `**My note:** ${x.t.trim()}`, ''));
      if ((a.my || '').trim()) out.push('**My note:**', '', a.my.trim(), '');
    });
    out.push(...wbMarkdown(tid));
  });
  return out.join('\n').replace(/\n{3,}/g, '\n\n');
}

function downloadClippings(topicId) {
  const md = clippingsMarkdown(topicId);
  if (!md.trim()) return showToast('info', 'No highlights or notes to export yet');
  const t = appData.topics.find(x => x.id === topicId);
  const name = t ? t.name.replace(/[^\w]+/g, '-').replace(/^-|-$/g, '') : 'My-Clippings';
  const url = URL.createObjectURL(new Blob([md], { type: 'text/markdown' }));
  const a = document.createElement('a');
  a.href = url; a.download = name + '.md';
  document.body.appendChild(a); a.click(); a.remove();
  URL.revokeObjectURL(url);
  showToast('success', '📥 ' + name + '.md downloaded');
}

function clippingsButtonsHtml() {
  const ids = [...new Set(getAnnotatedNotes().map(n => n.topicId).concat(wbTopics()))];
  return `<div class="revision-actions">
    <button class="btn btn-primary" onclick="downloadClippings()">⬇ My Clippings (.md, all chapters)</button>
    ${ids.map(id => { const t = appData.topics.find(x => x.id === id); return t ? `<button class="btn btn-sm btn-outline" onclick="downloadClippings('${id}')">⬇ ${t.icon || ''} ${escHtml(t.name)}</button>` : ''; }).join('')}
  </div>`;
}

function getAnnotatedNotes() {
  return Object.keys(studyAnnotations)
    .filter(id => { const a = studyAnnotations[id]; return a.hl.length || (a.my || '').trim() || Object.keys(a.pn || {}).length; })
    .map(id => appData.content.find(c => c.id === id && c.type === 'note'))
    .filter(Boolean);
}

function renderMyNotesItem(n) {
  const topic = appData.topics.find(t => t.id === n.topicId);
  const a = _annot(n.id);
  return `<div class="revision-item revision-item-note">
    <div class="rev-meta">${topic ? topic.icon + ' ' + escHtml(topic.name) : ''} <span class="rev-badge note">My notes</span></div>
    <div class="rev-q"><strong>${escHtml(n.subtopic || 'Note')}</strong></div>
    ${_hlChipsHtml(n.id, a)}
    ${Object.values(a.pn || {}).map(x => `<div class="my-notes-read"><em>${escHtml(x.q)}…</em><br>${escHtml(x.t)}</div>`).join('')}
    ${(a.my || '').trim() ? `<div class="my-notes-read">${escHtml(a.my)}</div>` : ''}
    <div class="rev-actions">
      <button class="btn btn-sm btn-primary" onclick="selectedTopic='${n.topicId}';jumpToNote('${n.id}')">Open note</button>
    </div>
  </div>`;
}

// ===== FLASHCARDS (from highlights + My notes) =====
// ⭐ Key highlight → fill-the-gap card; ❓ Confusing → "do you get it now?" card; 📝 My notes → explain-it card.
// Schedule lives on the annotation itself (h.srs / a.mySrs = { lvl, next }), so it syncs with it.
let flashDeck = null; // { ids, i, flipped, knew, again }

function allFlashcards() {
  const out = [];
  Object.entries(studyAnnotations).forEach(([noteId, a]) => {
    const n = appData.content.find(c => c.id === noteId && c.type === 'note');
    if (!n) return;
    a.hl.forEach(h => { if (h.c !== 'g') out.push({ id: noteId + '|' + _hlKey(h.t), n, h, srs: h.srs }); });
    if ((a.my || '').trim()) out.push({ id: noteId + '|my', n, my: a.my, srs: a.mySrs });
  });
  return out;
}

function dueFlashcards() {
  const now = Date.now();
  return allFlashcards().filter(c => !c.srs || Date.parse(c.srs.next) <= now);
}

/** Sentences of a note as plain text (block tags become breaks). */
function _noteSentences(n) {
  const html = renderNoteHtml(n.content || '') + '\n' + renderNoteHtml(n.explanation || '');
  const t = document.createElement('textarea');
  t.innerHTML = html.replace(/<\/(p|li|h[1-6]|div|section|td|th|tr)>|<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, '');
  return t.value.split(/\n+|(?<=[.!?])\s+/).map(s => s.trim()).filter(Boolean);
}

/** Front/back text for a highlight: blank it inside its sentence when there is enough sentence left. */
function _clozeFor(n, text) {
  const key = _hlKey(text);
  const sentence = _noteSentences(n).find(s => _hlKey(s).includes(key));
  if (sentence && key.length < _hlKey(sentence).length * 0.7) {
    const re = new RegExp([...text.replace(/\s+/g, '')].map(ch => ch.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('\\s*'), 'i');
    const m = sentence.match(re);
    if (m) {
      const before = escHtml(sentence.slice(0, m.index)), after = escHtml(sentence.slice(m.index + m[0].length));
      return { front: `${before}<span class="fc-blank">_____</span>${after}`, back: `${before}<mark>${escHtml(m[0])}</mark>${after}` };
    }
  }
  const words = text.split(/\s+/);
  return {
    // Short highlights would be given away by their first words, so show first letters only.
    front: `What was your ⭐ key point?<br><span class="fc-hint">Hint: “${escHtml(words.length <= 3
      ? words.map(w => w[0] + '_'.repeat(w.length - 1)).join(' ')
      : words.slice(0, 3).join(' ') + ' …')}”</span>`,
    back: escHtml(text)
  };
}

function startFlashcards() {
  const ids = dueFlashcards().map(c => c.id);
  for (let i = ids.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [ids[i], ids[j]] = [ids[j], ids[i]]; }
  flashDeck = { ids, i: 0, flipped: false, knew: 0, again: 0 };
}

// Redraw just the card, not the whole page (which replays the fade-in).
function _redrawFlashcard() {
  const host = document.getElementById('fc-host');
  if (host) host.innerHTML = flashcardHtml(); else renderMain();
}

function flipFlashcard() { if (flashDeck) { flashDeck.flipped = true; _redrawFlashcard(); } }

/** knew: true = remembered / now understood, false = again / still confusing. */
function gradeFlashcard(knew) {
  const card = allFlashcards().find(c => c.id === flashDeck.ids[flashDeck.i]);
  if (card) {
    const a = studyAnnotations[card.n.id];
    const lvl = knew ? (card.srs ? Math.min(card.srs.lvl + 1, SRS_DAYS.length - 1) : 0) : 0;
    const srs = { lvl, next: _daysFromNow(SRS_DAYS[lvl]) };
    if (card.my) a.mySrs = srs;
    else if (card.h.c === 'r' && knew) { card.h.c = 'g'; delete card.h.srs; } // confusion solved → green, no more card
    else card.h.srs = srs;
    saveAnnotations();
    // Missed cards come back once more at the end of this session.
    if (!knew && flashDeck.ids.indexOf(card.id, flashDeck.i + 1) < 0) flashDeck.ids.push(card.id);
  }
  knew ? flashDeck.knew++ : flashDeck.again++;
  flashDeck.i++;
  flashDeck.flipped = false;
  _redrawFlashcard();
}

function flashcardHtml() {
  if (!flashDeck) startFlashcards();
  const d = flashDeck;
  if (d.i >= d.ids.length) {
    return `<div class="fc-done"><div class="empty-icon">🎉</div><h3>Deck done!</h3>
      <p>✅ ${d.knew} remembered · 🔁 ${d.again} to practise again</p>
      <p class="fc-hint">Cards you knew come back in 1, 3, 7, then 14 days.</p>
      <button class="btn btn-outline" onclick="flashDeck=null;revisionTab='mynotes';renderMain()">📝 See all my notes</button></div>`;
  }
  const card = allFlashcards().find(c => c.id === d.ids[d.i]);
  if (!card) { d.i++; return flashcardHtml(); }
  const topic = appData.topics.find(t => t.id === card.n.topicId);
  let label, front, back = '', buttons;
  if (card.my) {
    label = '📝 Explain in your own words';
    front = `Explain: <strong>${escHtml(card.n.subtopic || 'this note')}</strong>`;
    back = `<div class="my-notes-read">${escHtml(card.my)}</div>`;
  } else if (card.h.c === 'r') {
    label = '❓ You found this confusing';
    front = `<mark class="fc-red">${escHtml(card.h.t)}</mark><br><span class="fc-hint">Can you explain it now? Re-read the note if not.</span>`;
  } else {
    label = '⭐ Your key point';
    ({ front, back } = _clozeFor(card.n, card.h.t));
  }
  if (card.h && card.h.c === 'r') {
    buttons = `<button class="btn btn-outline" onclick="gradeFlashcard(false)">🤔 Still confusing</button>
      <button class="btn btn-primary" onclick="gradeFlashcard(true)">💡 Now I get it</button>`;
  } else if (!d.flipped) {
    buttons = `<button class="btn btn-primary fc-flip" onclick="flipFlashcard()">👀 Show answer</button>`;
  } else {
    buttons = `<button class="btn btn-outline" onclick="gradeFlashcard(false)">🔁 Again</button>
      <button class="btn btn-primary" onclick="gradeFlashcard(true)">✅ Knew it</button>`;
  }
  return `<div class="fc-wrap">
    <div class="fc-progress">Card ${d.i + 1} of ${d.ids.length}</div>
    <div class="fc-card${d.flipped ? ' flipped' : ''}">
      <div class="rev-meta">${topic ? topic.icon + ' ' + escHtml(topic.name) : ''} · ${label}</div>
      <div class="fc-front">${front}</div>
      ${d.flipped && back ? `<div class="fc-back">${back}</div>` : ''}
    </div>
    <div class="fc-actions">${buttons}</div>
    <button class="xref-btn xref-back" onclick="selectedTopic='${card.n.topicId}';jumpToNote('${card.n.id}')">↩ Open note: ${escHtml(card.n.subtopic || '')}</button>
  </div>`;
}

// ===== READ ALOUD (browser speech, sentence by sentence) =====
// Each sentence is its own utterance: Chrome cuts long ones off, and it lets us highlight the sentence being read.
let ttsNoteId = null;
let ttsRanges = []; // one per queued sentence; swapped for fresh ranges when the card is redrawn

function ttsSupported() { return 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined'; }

// Voice choice: at most 10 of the device's own (free) voices — Indian & American English, plus Hindi.
const TTS_SPEEDS = [['Slow', 0.7], ['Easy', 0.85], ['Normal', 0.95], ['Quick', 1.1], ['Fast', 1.3]];
const _TTS_GROUPS = [['Indian English', /^en[-_]IN/i, 4], ['American English', /^en[-_]US/i, 4], ['Hindi', /^hi[-_]IN/i, 2]];
const _TTS_MALE = /\b(male|rishi|prabhat|madhur|neel|ravi|hemant|guy|davis|christopher|eric|roger|ryan|alex|daniel|fred|aaron|arthur|tom|mark|david|james|brian)\b/i;
const _TTS_FEMALE = /\b(female|neerja|swara|veena|lekha|kalpana|heera|aria|jenny|samantha|susan|zira|sonia|libby|karen|ava|allison|emma|michelle|ana|jane|nancy|sara|tessa|fiona|kate|isha)\b/i;
let ttsPref = {};
try { ttsPref = JSON.parse(localStorage.getItem('studyhub_tts')) || {}; } catch (e) {}
let _ttsChoices = [];

function _ttsSave() { try { localStorage.setItem('studyhub_tts', JSON.stringify(ttsPref)); } catch (e) {} }
function _ttsRate() { return ttsPref.rate || 0.95; }
function _ttsNatural(v) { return /natural|neural|online|enhanced|premium|siri/i.test(v.name); }
function _ttsScore(v) { return (_ttsNatural(v) ? 4 : 0) + (/google/i.test(v.name) ? 2 : 0) + (v.localService ? 1 : 0); }
function _ttsGender(v) { return _TTS_MALE.test(v.name) ? 'Male' : _TTS_FEMALE.test(v.name) ? 'Female' : ''; }

/** Best voices per accent, keeping a woman and a man when the device has both. Most natural-sounding first. */
function ttsVoiceChoices() {
  const all = speechSynthesis.getVoices().filter((v, i, a) => a.findIndex(w => w.name === v.name && w.lang === v.lang) === i);
  const out = [];
  _TTS_GROUPS.forEach(([accent, re, cap]) => {
    const vs = all.filter(v => re.test(v.lang)).sort((a, b) => _ttsScore(b) - _ttsScore(a));
    const pick = [];
    ['Female', 'Male'].forEach(g => vs.filter(v => _ttsGender(v) === g).slice(0, cap / 2).forEach(v => pick.push(v)));
    vs.forEach(v => { if (pick.length < cap && !pick.includes(v)) pick.push(v); });
    pick.forEach(v => out.push({ v, accent }));
  });
  return out.slice(0, 10);
}

function _ttsVoice() {
  const all = speechSynthesis.getVoices();
  const chosen = all.find(v => v.voiceURI === ttsPref.voice);
  if (chosen) return chosen;
  const first = ttsVoiceChoices()[0];
  if (first) return first.v;
  const en = all.filter(v => /^en/i.test(v.lang));
  return en.find(v => v.default) || en[0] || null;
}

function _ttsSpeak(text, voice) {
  const u = new SpeechSynthesisUtterance(text);
  if (voice) { u.voice = voice; u.lang = voice.lang; }
  u.rate = _ttsRate();
  speechSynthesis.speak(u);
}

function _ttsPreview() {
  stopReadAloud();
  speechSynthesis.cancel();
  const v = _ttsVoice();
  _ttsSpeak(v && /^hi/i.test(v.lang) ? 'नमस्ते! मेरी आवाज़ ऐसी सुनाई देगी।' : 'Hello! This is how I will read your notes. Photosynthesis is how plants make their food.', v);
}

function renderTtsSettings() {
  _ttsChoices = ttsVoiceChoices();
  const cur = _ttsVoice(), rate = _ttsRate();
  const rows = _ttsChoices.map(({ v, accent }, i) => {
    const name = v.name.replace(/^Microsoft /, '').replace(/ Online \(Natural\)| - .*$/g, '');
    const sub = [accent, _ttsGender(v)].filter(Boolean).join(' · ');
    return `<button class="tts-voice${cur && v.voiceURI === cur.voiceURI ? ' on' : ''}" onclick="setTtsVoice(${i})"><b>${escHtml(name)}</b>${_ttsNatural(v) ? ' <span class="tts-nat">✨ Natural</span>' : ''}<small>${sub}</small><span class="tts-play">▶</span></button>`;
  }).join('');
  document.getElementById('tts-panel').innerHTML = `
    <div class="tts-label">Speed</div>
    <div class="tts-speeds">${TTS_SPEEDS.map(([n, r]) => `<button class="btn btn-sm ${r === rate ? 'btn-primary' : 'btn-outline'}" onclick="setTtsRate(${r})">${n}</button>`).join('')}</div>
    <div class="tts-label">Voice <small>(tap to hear it)</small></div>
    <div class="tts-voices">${rows || '<p class="tts-hint">No English or Hindi voices found on this device yet — see the tip below.</p>'}</div>
    <details class="tts-hint"><summary>Want more natural voices? (free)</summary>
      <p><b>iPad / iPhone:</b> Settings → Accessibility → Spoken Content → Voices → English (India) → download an <i>Enhanced</i> or <i>Premium</i> voice.<br>
      <b>Android:</b> Settings → Text-to-speech → Google → Install voice data → English (India).<br>
      <b>Windows:</b> use Microsoft Edge — it has ✨ Natural Indian voices built in (Neerja, Prabhat).<br>
      <b>Mac:</b> System Settings → Accessibility → Spoken Content → System voice → Manage voices (Rishi, Veena, Lekha).</p></details>`;
}

function openTtsSettings() { renderTtsSettings(); openModal('modal-tts'); }
function closeTtsSettings() { speechSynthesis.cancel(); closeModal('modal-tts'); }
function setTtsVoice(i) { ttsPref.voice = _ttsChoices[i].v.voiceURI; _ttsSave(); renderTtsSettings(); _ttsPreview(); }
function setTtsRate(r) { ttsPref.rate = r; _ttsSave(); renderTtsSettings(); _ttsPreview(); }
if (typeof speechSynthesis !== 'undefined') speechSynthesis.addEventListener('voiceschanged', () => {
  if (document.getElementById('modal-tts')?.classList.contains('show')) renderTtsSettings(); // voices arrive late in Chrome
});

/** The nearest block-level ancestor: text in different blocks is never one sentence. */
function _ttsBlock(el) {
  while (el && /^inline/.test(getComputedStyle(el).display)) el = el.parentElement;
  return el;
}

/** Sentences of a note card as DOM ranges, in reading order (visible text only). */
function _ttsSentences(card) {
  const skip = '.page-chip, .src-chip, .link-count, .adv-read-empty, .adv-read-meta, .advance-reading-toggle, .tts-btn, .tts-set';
  const out = [];
  [card.querySelector('.note-head h3'), card.querySelector('.note-body')].forEach(root => {
    if (!root) return;
    let flat = '';
    const map = [];
    let lastBlock = null, lastNode = null;
    _hlTextNodes(root).forEach(node => {
      const el = node.parentElement;
      if (el.closest(skip) || !el.getClientRects().length) return; // hidden (collapsed sections) or UI chips
      const block = _ttsBlock(el);
      let brk = lastBlock && block !== lastBlock;
      if (!brk && lastNode) { // a <br> between two text nodes of the same block is a line break too
        const gap = new Range();
        gap.setStartAfter(lastNode); gap.setEndBefore(node);
        brk = !!gap.cloneContents().querySelector('br');
      }
      if (brk) { flat += '\n'; map.push(null); }
      lastBlock = block; lastNode = node;
      for (let i = 0; i < node.nodeValue.length; i++) { flat += node.nodeValue[i]; map.push([node, i]); }
    });
    // Break after . ! ? + space (not inside "1." or "e.g." style stubs) and at every block break.
    let from = 0;
    const cut = to => {
      const raw = flat.slice(from, to);
      const text = raw.trim();
      const start = from + raw.indexOf(text[0]);
      from = to;
      if (!text || !/[A-Za-z0-9]/.test(text)) return;
      const end = start + text.length - 1;
      if (!map[start] || !map[end]) return;
      const r = new Range();
      r.setStart(map[start][0], map[start][1]);
      r.setEnd(map[end][0], map[end][1] + 1);
      out.push({ text, range: r });
    };
    for (let i = 0; i < flat.length; i++) {
      if (flat[i] === '\n') cut(i);
      else if (/[.!?]/.test(flat[i]) && /\s/.test(flat[i + 1] || ' ') && flat.slice(from, i).trim().length > 4) cut(i + 1);
    }
    cut(flat.length);
  });
  return out;
}

function _ttsMark(range) {
  if (!window.CSS || !CSS.highlights || typeof Highlight === 'undefined') return;
  if (range) CSS.highlights.set('tts', new Highlight(range)); else CSS.highlights.delete('tts');
}

function stopReadAloud() {
  if (!ttsSupported()) return;
  const was = ttsNoteId;
  ttsNoteId = null;
  speechSynthesis.cancel();
  _ttsMark(null);
  if (was) _ttsButton(was);
}

function _ttsButton(noteId) {
  const b = document.querySelector(`#note-${CSS.escape(noteId)} .tts-btn`);
  if (b) b.outerHTML = ttsButtonHtml(noteId);
}

function ttsButtonHtml(noteId) {
  if (!ttsSupported()) return '';
  const on = ttsNoteId === noteId;
  return `<button class="btn btn-sm ${on ? 'btn-primary' : 'btn-outline'} tts-btn" onclick="event.stopPropagation();toggleReadAloud('${noteId}')" title="${on ? 'Stop reading' : 'Read this note aloud'}">${on ? '⏹ Stop' : '🔊 Read'}</button>`;
}

/** After any redraw: keep reading if the note is still on screen (re-point the highlight), else stop. */
function ttsAfterRender() {
  if (!ttsNoteId) return;
  const card = document.getElementById('note-' + ttsNoteId);
  if (!card) return stopReadAloud();
  ttsRanges = _ttsSentences(card).map(s => s.range);
  _ttsButton(ttsNoteId);
}

function toggleReadAloud(noteId) {
  if (ttsNoteId === noteId) return stopReadAloud();
  stopReadAloud();
  const card = document.getElementById('note-' + noteId);
  const sentences = card ? _ttsSentences(card) : [];
  if (!sentences.length) return;
  ttsNoteId = noteId;
  ttsRanges = sentences.map(s => s.range);
  _ttsButton(noteId);
  const voice = _ttsVoice();
  // Queue everything now, inside the tap: iPad only allows speech started from a user action.
  sentences.forEach((s, i) => {
    const u = new SpeechSynthesisUtterance(s.text);
    if (voice) { u.voice = voice; u.lang = voice.lang; }
    u.rate = _ttsRate();
    u.onstart = () => { if (ttsNoteId === noteId) _ttsMark(ttsRanges[i]); };
    if (i === sentences.length - 1) u.onend = () => { if (ttsNoteId === noteId) stopReadAloud(); };
    speechSynthesis.speak(u);
  });
}

function buildNoteCardHtml(n, displayNum) {
  const allQuestions = topicTextQuestions(selectedTopic);
  const XREF_TYPES = [['mcq','MCQ'], ['true_false','T/F'], ['fill_blank','Fill'], ['short_answer','Q&A']];
  const qByType = {};
  XREF_TYPES.forEach(([type]) => { qByType[type] = allQuestions.filter(q => q.type === type); });
  const linked = getQuestionsLinkedToNote(n);
  const linkedGradable = linked.filter(q => isQuizType(q));
  const practiceBtn = linkedGradable.length
    ? `<button class="xref-btn xref-practice" onclick="practiceLinkedMcqs('${n.id}')" title="Jump to linked questions for this section">▶ Practice ${linkedGradable.length} linked Q${linkedGradable.length > 1 ? 's' : ''}</button>`
    : '';
  const xrefBtns = XREF_TYPES.map(([type, label]) => {
    const pool = qByType[type];
    if (!pool.length) return '';
    const q = linked.find(l => l.type === type) || pool[(displayNum - 1) % pool.length];
    return `<button class="xref-btn" onclick="jumpToQuestion('${q.id}')" title="${escHtml(q.question)}">→ ${label}</button>`;
  }).filter(Boolean).join('');
  const linkBar = (practiceBtn || xrefBtns)
    ? `<div class="xref-bar">${practiceBtn}${xrefBtns ? `<span class="xref-label">More practice:</span>${xrefBtns}` : ''}</div>`
    : '';
  const marked = isMarkedForRevision(n.id);
  return `
    <div class="note-block fade-in${marked ? ' revision-marked' : ''}" id="note-${n.id}">
      <div class="note-head">
        <div class="note-number">${displayNum}</div>
        <h3>${escHtml(n.subtopic)}${notePage(n) ? ` <span class="page-chip" title="Page in your textbook">📖 Book ${escHtml(notePage(n))}</span>` : ''}${sourceChipHtml(n.source)}${n.linkedMcqCount ? ` <span class="link-count" title="Questions linked to this section">${n.linkedMcqCount} linked Qs</span>` : ''}</h3>
        ${ttsButtonHtml(n.id)}${ttsSupported() ? `<button class="btn btn-sm btn-outline tts-set" onclick="event.stopPropagation();openTtsSettings()" title="Choose voice and speed">🎙️</button>` : ''}
      </div>
      <div class="note-body">
        ${fiveWHtml(n.fiveW)}
        <div class="rich-html note-content-lead">${renderNoteHtml(n.content)}</div>
        <div class="rich-html note-content-body">${renderNoteHtml(n.explanation || '')}</div>
        ${n.teacherTip?`<div class="tip-box"><strong>💡 Teacher's Tip:</strong> <span class="rich-html inline-rich">${fmtText(n.teacherTip)}</span></div>`:''}
        ${n.examTip?`<div class="tip-box exam"><strong>🎯 Exam Tip:</strong> <span class="rich-html inline-rich">${fmtText(n.examTip)}</span></div>`:''}
        ${buildAdvanceReadingHtml(n)}
        ${linkBar}
        ${myNotesPanelHtml(n)}
        <div style="margin-top:10px;display:flex;gap:6px;flex-wrap:wrap">
          <button class="btn btn-sm ${revisionMarkBtnClass(n.id)}" onclick="toggleRevisionMark('${n.id}');updateNoteCard('${n.id}')">${revisionMarkLabel(n.id)}</button>
          <button class="btn btn-sm btn-outline" onclick="editContent('${n.id}')">✏️ Edit</button>
          <button class="btn btn-sm btn-danger" onclick="deleteContent('${n.id}')">🗑️</button>
        </div>
      </div>
    </div>`;
}

function renderNotes() {
  const body = document.getElementById('content-body');
  const notes = contentTab === 'revnotes' ? topicRevisionNotes(selectedTopic) : sortedTopicNotes(selectedTopic);
  if (notes.length === 0) {
    body.innerHTML = '<div class="empty-state"><div class="empty-icon">📝</div><h3>No notes yet</h3><p>Click "Add New" to create notes</p></div>';
    return;
  }
  if (chapterViewMode === 'scroll') {
    body.innerHTML = `<div class="notes-scroll-list">${notes.map((n, i) => buildNoteCardHtml(n, i + 1)).join('')}</div>`;
    applyHighlights();
    ttsAfterRender();
    return;
  }
  noteIndex = clampCardIndex(noteIndex, notes.length);
  const n = notes[noteIndex];
  const pager = cardPagerHtml(noteIndex, notes.length, 'prevNoteCard', 'nextNoteCard', 'Note');
  body.innerHTML = `${pager}<div class="notes-single">${buildNoteCardHtml(n, noteIndex + 1)}</div>${pager}
    <p class="card-pager-hint">Use ← → arrow keys to move between notes</p>`;
  applyHighlights();
  ttsAfterRender();
  // Snowy: start note-reading timer
  if (typeof snowyOnNoteRendered === 'function') snowyOnNoteRendered(n.id, selectedTopic);
  // Princess: award coin after 45s of reading
  if (typeof princessOnNoteRead === 'function') {
    const _pnId = n.id; let _pnTimer = setTimeout(() => { if (selectedTopic) princessOnNoteRead(); }, 45000);
    window._princessNoteTimer = _pnTimer;
  }
}

function renderRevisionNotes(revNotes) {
  const body = document.getElementById('content-body');
  const notes = revNotes || topicRevisionNotes(selectedTopic);
  if (!notes.length) {
    body.innerHTML = '<div class="empty-state"><div class="empty-icon">📖</div><h3>No revision notes yet</h3><p>This chapter does not have separate revision notes yet.</p></div>';
    return;
  }
  const banner = `<div class="rev-notes-banner">
    <div class="rev-notes-banner-title">📖 Physics Revision Notes</div>
    <div class="rev-notes-banner-sub">Exam-focused summaries with clear definitions, <b>Why &amp; How</b> explanations, memory tricks, and comparison tables.</div>
  </div>`;
  if (chapterViewMode === 'scroll') {
    body.innerHTML = `${banner}<div class="notes-scroll-list">${notes.map((n, i) => buildNoteCardHtml(n, i + 1)).join('')}</div>`;
    applyHighlights();
    ttsAfterRender();
    return;
  }
  noteIndex = clampCardIndex(noteIndex, notes.length);
  const n = notes[noteIndex];
  const pager = cardPagerHtml(noteIndex, notes.length, 'prevNoteCard', 'nextNoteCard', 'Revision Note');
  body.innerHTML = `${banner}${pager}<div class="notes-single">${buildNoteCardHtml(n, noteIndex + 1)}</div>${pager}
    <p class="card-pager-hint">Use ← → arrow keys to move between revision notes</p>`;
  applyHighlights();
  ttsAfterRender();
  if (typeof snowyOnNoteRendered === 'function') snowyOnNoteRendered(n.id, selectedTopic);
  if (typeof princessOnNoteRead === 'function') {
    let _pnTimer = setTimeout(() => { if (selectedTopic) princessOnNoteRead(); }, 45000);
    window._princessNoteTimer = _pnTimer;
  }
}

function renderQuestions(questions) {
  const body = document.getElementById('content-body');
  if (!body) return;

  const filtered = getFilteredQuestions(questions);

  if (filtered.length === 0) {
    body.innerHTML = '<div class="empty-state"><div class="empty-icon">❓</div><h3>No questions of this type</h3><p>Pick another filter in the sidebar →</p></div>';
    return;
  }

  renderQuestionList(body, filtered, 'Question');
}

function renderShortAnswerQuestions(questions) {
  const body = document.getElementById('content-body');
  if (!body) return;

  const list = sortQuestionsByQuality(questions || []);

  if (!list.length) {
    body.innerHTML = `<div class="empty-state">
      <div class="empty-icon">📋</div>
      <h3>No short/long answer questions yet</h3>
      <p>This chapter has no written Q&amp;A bank. Try <strong>Practice</strong> for MCQs and other types.</p>
    </div>`;
    return;
  }

  renderQuestionList(body, list, 'Q&A');
}

function renderNumericalQuestions(questions) {
  const body = document.getElementById('content-body');
  if (!body) return;

  const list = sortQuestionsByQuality(questions || []);

  if (!list.length) {
    body.innerHTML = `<div class="empty-state">
      <div class="empty-icon">🔢</div>
      <h3>No numerical problems in this chapter</h3>
      <p>Calculation-based questions appear here when available. Try <strong>Practice</strong> for MCQs.</p>
    </div>`;
    return;
  }

  renderQuestionList(body, list, 'Numerical');
}

function isRichShortAnswer(q) {
  return !!(q && q.type === 'short_answer' && (
    q.source === 'bio_neet_olympiad' ||
    q.source === 'phy_neet_olympiad' ||
    q.source === 'phy_numerical' ||
    isGeoChemQaSource(q.source) ||
    (Array.isArray(q.keywords) && q.keywords.length) ||
    q.topperTip ||
    q.difficulty ||
    q.questionType ||
    q.higherReasoning
  ));
}

function richQaCardClass(q) {
  if (!q || q.type !== 'short_answer') return '';
  const base = ' qa-formatted-card';
  if (q.source === 'phy_neet_olympiad') return base + ' qa-rich-card phy-qa-rich-card';
  if (q.source === 'phy_numerical') return base + ' qa-rich-card phy-qa-rich-card phy-num-card';
  if (q.source === 'chem_neet_olympiad') return base + ' qa-rich-card chem-qa-rich-card';
  if (q.source === 'geo_neet_olympiad') return base + ' qa-rich-card geo-qa-rich-card';
  if (isRichShortAnswer(q)) return base + ' qa-rich-card';
  return base;
}

function renderPhysicsQaMeta(q) {
  const diff = q.difficulty || 'Medium';
  const diffClass = diff === 'Easy' ? 'qa-diff-easy' : diff === 'Hard' ? 'qa-diff-hard' : 'qa-diff-med';
  const badges = [`<span class="qa-diff-chip ${diffClass}">${escHtml(diff)}</span>`];
  if (q.higherReasoning) badges.push('<span class="qa-diff-chip qa-diff-hr" title="Higher-order reasoning">HR</span>');
  return `<div class="qa-meta-row">${badges.join('')}</div>`;
}

function renderChemistryQaMeta(q) {
  const diff = q.difficulty || 'Medium';
  let diffClass = 'qa-diff-med';
  if (diff === 'Easy') diffClass = 'qa-diff-easy';
  else if (diff === 'Hard') diffClass = 'qa-diff-hard';
  else if (diff === 'Olympiad') diffClass = 'qa-diff-olympiad';
  const badges = [`<span class="qa-diff-chip ${diffClass}">${escHtml(diff)}</span>`];
  if (q.questionType) {
    const cls = /why|how/i.test(q.questionType) ? 'qa-type-whyhow' : 'qa-type-concept';
    badges.push(`<span class="qa-type-chip ${cls}">${escHtml(q.questionType)}</span>`);
  }
  return `<div class="qa-meta-row">${badges.join('')}</div>`;
}

function renderQaMetaRow(q) {
  if (q.source === 'phy_neet_olympiad' || q.source === 'phy_numerical') return renderPhysicsQaMeta(q);
  if (isGeoChemQaSource(q.source)) return renderChemistryQaMeta(q);
  if (Array.isArray(q.keywords) && q.keywords.length) return renderKeywordRow(q.keywords);
  return '';
}

function renderKeywordRow(keywords) {
  if (!keywords || !keywords.length) return '';
  const chips = keywords.map(k => `<span class="qa-kw-chip">${escHtml(k)}</span>`).join('');
  return `<div class="qa-keywords"><span class="qa-kw-title">Keywords</span><div class="qa-kw-row">${chips}</div></div>`;
}

function renderChemMathInHtml(html) {
  return String(html).replace(/\$([^$]+)\$/g, (_, expr) => {
    let s = expr
      .replace(/\\text\{([^}]*)\}/g, '$1')
      .replace(/\\mathrm\{([^}]*)\}/g, '$1')
      .replace(/\\Delta/g, 'Δ')
      .replace(/\\cdot/g, '·')
      .replace(/\\times/g, '×')
      .replace(/\\propto/g, '∝')
      .replace(/\\sqrt\{([^}]*)\}/g, '√($1)')
      .replace(/\\rightleftharpoons/g, '⇌')
      .replace(/\\to/g, '→')
      .replace(/\\downarrow/g, '↓')
      .replace(/\\_/g, '_')
      .replace(/[{}\\]/g, '');
    return '<span class="chem-math">' + escHtml(cleanMathMarkup(s)) + '</span>';
  });
}

function renderChemUpgradeAnswer(q) {
  let body = sanitizeHtml(q.answer || '');
  body = renderChemMathInHtml(body);
  const styleBadge = q.answerStyle === 'first_principles'
    ? '<div class="chem-answer-style chem-style-principles"><span class="chem-style-icon" aria-hidden="true">🧬</span> First Principles Breakdown</div>'
    : q.answerStyle === 'glassbox'
    ? '<div class="chem-answer-style chem-style-glassbox"><span class="chem-style-icon" aria-hidden="true">🔍</span> Glassbox Logic</div>'
    : '';
  return `${styleBadge}<div class="chem-answer-rich rich-html">${body}</div>`;
}

function renderShortAnswerAnswerContent(q) {
  const fmtOpts = { keywords: q.keywords, question: q.question, source: q.source };
  const isChemHtml = isGeoChemQaSource(q.source) && q.answerFormat === 'html';
  const answerHtml = isChemHtml
    ? renderChemUpgradeAnswer(q)
    : formatShortAnswerContent(q.answer || '', fmtOpts);
  if (!isRichShortAnswer(q)) {
    return `
      <div class="qa-answer-box qa-answer-box-standard">
        <div class="qa-answer-label">Answer</div>
        <div class="rich-html qa-answer-text qa-answer-formatted">${answerHtml}</div>
      </div>`;
  }
  const label = q.source === 'phy_neet_olympiad' ? 'Model answer'
    : q.source === 'phy_numerical' ? 'Solution (concept + working)'
    : isGeoChemQaSource(q.source) ? 'Model answer / solution explainer'
    : 'Advanced answer';
  const topperHtml = q.topperTip
    ? `<div class="qa-topper-note"><strong>🏆 Olympiad / Topper note</strong><div class="rich-html qa-answer-formatted qa-topper-body">${formatShortAnswerContent(q.topperTip, fmtOpts)}</div></div>`
    : '';
  const answerBoxClass = q.source === 'phy_neet_olympiad' ? ' phy-qa-answer-box'
    : q.source === 'phy_numerical' ? ' phy-qa-answer-box phy-num-answer-box'
    : q.source === 'chem_neet_olympiad' ? ' chem-qa-answer-box'
    : q.source === 'geo_neet_olympiad' ? ' geo-qa-answer-box' : '';
  return `
    <div class="qa-answer-box${answerBoxClass}">
      <div class="qa-answer-label">${label}</div>
      <div class="rich-html qa-answer-text qa-answer-formatted">${answerHtml}</div>
    </div>
    ${q.higherReasoning && q.source === 'phy_neet_olympiad' ? '<div class="qa-topper-note phy-hr-note"><strong>🧠 Higher-order reasoning</strong><div class="rich-html inline-rich qa-answer-formatted">Focus on <span class="qa-hl-kw">mechanisms</span>, <span class="qa-hl-kw">derivations</span>, and <span class="qa-hl-kw">precise scientific vocabulary</span> in your written answer.</div></div>' : ''}
    ${q.higherReasoning && isGeoChemQaSource(q.source) && /why|how/i.test(q.questionType || '') ? `<div class="qa-topper-note ${q.source === 'geo_neet_olympiad' ? 'geo-analytical-note' : 'chem-analytical-note'}"><strong>${q.source === 'geo_neet_olympiad' ? '🌍 Analytical tip' : '🔬 Analytical tip'}</strong><div class="rich-html inline-rich qa-answer-formatted">${q.source === 'geo_neet_olympiad' ? 'State the <span class="qa-hl-kw">geographical principle</span>, explain with <span class="qa-hl-kw">map or spatial evidence</span>, and link to <span class="qa-hl-kw">real-world examples</span>.' : 'State the <span class="qa-hl-kw">principle</span>, explain the <span class="qa-hl-kw">mechanism</span> step-by-step, and link to <span class="qa-hl-kw">molecular-level reasoning</span>.'}</div></div>` : ''}
    ${topperHtml}
  `;
}

function shortAnswerBannerHtml(list) {
  const items = list || [];
  const phyCount = items.filter(q => q.source === 'phy_neet_olympiad').length;
  const bioCount = items.filter(q => q.source === 'bio_neet_olympiad').length;
  const chemCount = items.filter(q => q.source === 'chem_neet_olympiad').length;
  const geoCount = items.filter(q => q.source === 'geo_neet_olympiad').length;
  const parts = [];
  if (geoCount) {
    const analytical = items.filter(q => q.source === 'geo_neet_olympiad' && /why|how/i.test(q.questionType || '')).length;
    parts.push(`<div class="qa-chapter-banner geo-qa-banner">
      <div class="qa-banner-icon" aria-hidden="true">🌏</div>
      <div class="qa-banner-body">
        <strong>Geography Descriptive &amp; Analytical Q&amp;A</strong>
        <p>${geoCount} model answers in this chapter${analytical ? ` (${analytical} why/how analytical)` : ''} — check difficulty badges, then reveal the full solution.</p>
      </div>
    </div>`);
  }
  if (chemCount) {
    const analytical = items.filter(q => q.source === 'chem_neet_olympiad' && /why|how/i.test(q.questionType || '')).length;
    parts.push(`<div class="qa-chapter-banner chem-qa-banner">
      <div class="qa-banner-icon" aria-hidden="true">🧪</div>
      <div class="qa-banner-body">
        <strong>Chemistry Descriptive &amp; Analytical Q&amp;A</strong>
        <p>${chemCount} model answers in this chapter${analytical ? ` (${analytical} why/how analytical)` : ''} — check difficulty badges, then reveal the full solution.</p>
      </div>
    </div>`);
  }
  if (phyCount) {
    const hrCount = items.filter(q => q.source === 'phy_neet_olympiad' && q.higherReasoning).length;
    parts.push(`<div class="qa-chapter-banner phy-qa-banner">
      <div class="qa-banner-icon" aria-hidden="true">⚛️</div>
      <div class="qa-banner-body">
        <strong>Physics NEET / Olympiad Elite Q&amp;A</strong>
        <p>${phyCount} model answers in this chapter${hrCount ? ` (${hrCount} higher-order reasoning)` : ''} — check difficulty badges, then reveal the full solution.</p>
      </div>
    </div>`);
  }
  if (bioCount) {
    parts.push(`<div class="qa-chapter-banner bio-qa-banner">
      <div class="qa-banner-icon" aria-hidden="true">🧬</div>
      <div class="qa-banner-body">
        <strong>Biology NEET / Olympiad Q&amp;A bank</strong>
        <p>${bioCount} keyword-rich model answers in this chapter — use the chips for quick revision, then reveal the advanced answer and topper tip.</p>
      </div>
    </div>`);
  }
  return parts.join('');
}

function numericalBannerHtml(list) {
  const items = list || [];
  const authored = items.filter(q => q.source === 'phy_numerical').length;
  const mcqNum = items.filter(q => q.type === 'mcq' && isNumericalQuestion(q)).length;
  const legacy = items.length - authored - mcqNum;
  const parts = [`<div class="qa-chapter-banner phy-qa-banner phy-num-banner">
    <div class="qa-banner-icon" aria-hidden="true">🔢</div>
    <div class="qa-banner-body">
      <strong>Numerical &amp; Mathematical Problems</strong>
      <p>${items.length} calculation problems in this chapter${authored ? ` (${authored} step-by-step solutions)` : ''}${mcqNum ? ` · ${mcqNum} numerical MCQs` : ''}${legacy > 0 ? ` · ${legacy} from textbook bank` : ''} — reveal the full solution with concept, formula, and working.</p>
    </div>
  </div>`];
  return parts.join('');
}

function renderQuestionList(body, filtered, pagerLabel) {
  const banner = pagerLabel === 'Q&A' ? shortAnswerBannerHtml(filtered)
    : pagerLabel === 'Numerical' ? numericalBannerHtml(filtered) : '';
  if (chapterViewMode === 'scroll') {
    body.innerHTML = `${banner}<div class="questions-scroll-list">${filtered.map((q, i) => renderSingleQuestion(q, i)).join('')}</div>`;
    return;
  }

  questionIndex = clampCardIndex(questionIndex, filtered.length);
  const pager = cardPagerHtml(questionIndex, filtered.length, 'prevQuestionCard', 'nextQuestionCard', pagerLabel);
  const card = renderSingleQuestion(filtered[questionIndex], questionIndex);
  body.innerHTML = `${banner}${pager}<div class="questions-single">${card}</div>${pager}
    <p class="card-pager-hint">Use ← → arrow keys to move between ${pagerLabel === 'Q&A' ? 'answers' : 'questions'}</p>`;
}

function setQuestionFilter(f) {
  questionFilter = f;
  questionIndex = 0;
  userAnswers = {};
  renderContent(document.getElementById('main-content'));
}

function renderDiagramQuestions(diagrams) {
  const body = document.getElementById('content-body');
  const list = diagrams && diagrams.length ? diagrams : sortedDiagramQuestions(selectedTopic);
  if (!list.length) {
    body.innerHTML = '<div class="empty-state"><div class="empty-icon">🖼️</div><h3>No diagram MCQs in this chapter</h3><p>Diagram-based NEET questions appear here when available for this topic.</p></div>';
    return;
  }
  diagramIndex = clampCardIndex(diagramIndex, list.length);
  const q = list[diagramIndex];
  const cap = q.caption || 'Diagram figure';
  const imgEsc = (q.image || '').replace(/'/g, "\\'");
  const pager = cardPagerHtml(diagramIndex, list.length, 'prevDiagramCard', 'nextDiagramCard', 'Diagram Q');
  const card = renderSingleQuestion(q, diagramIndex, false, true);
  body.innerHTML = `
    <div class="diagram-toolbar">
      <p class="lead" style="margin:0">NEET-style questions based on textbook figures — one at a time.</p>
      <button class="btn btn-outline" onclick="openQuizBuilder({topicId:'${selectedTopic}',source:'diagrams',count:15})">▶ Mixed diagram quiz</button>
    </div>
    ${pager}
    <section class="diagram-section diagram-single fade-in">
      <div class="diagram-section-head">
        <h3>${escHtml(cap)}</h3>
        <span>
          ${diagramLabels(q.image) ? `<button class="btn btn-sm btn-outline" onclick="openLabelGame('${imgEsc}')">🏷️ Label it</button>` : ''}
          <button class="btn btn-sm btn-primary" onclick="startDiagramQuiz('${imgEsc}')">▶ Quiz this figure</button>
        </span>
      </div>
      <div class="mcq-image-wrap diagram-hero"><img class="mcq-image" src="${escHtml(q.image)}" alt="${escHtml(cap)}" loading="lazy"></div>
      <div class="questions-single">${card}</div>
    </section>
    ${pager}
    <p class="card-pager-hint">Use ← → arrow keys to move between diagram questions</p>`;
}

// ===== LABEL THE DIAGRAM (drag and drop) =====
// Printed labels (DIAGRAM_LABELS, from diagram-labels.js) are covered; the student drags or taps the words back.
// Duplicate words are interchangeable: a slot is right when the word matches, whichever chip it came from.
let labelGame = null; // { img, labels, bank: [chip], placed: { slot: chip }, sel: chip|null, checked }

function diagramLabels(img) {
  return (typeof DIAGRAM_LABELS !== 'undefined' && DIAGRAM_LABELS[img]) || null;
}

function openLabelGame(img) {
  const labels = diagramLabels(img);
  if (!labels) return;
  labelGame = { img, labels, bank: _shuffle(labels.map((_, i) => i)), placed: {}, sel: null, checked: false };
  let el = document.getElementById('label-game');
  if (!el) {
    el = document.createElement('div');
    el.id = 'label-game';
    el.addEventListener('pointerdown', _lgPointerDown);
    el.addEventListener('click', _lgClick);
    document.body.appendChild(el);
  }
  el.classList.add('show');
  renderLabelGame();
}

function closeLabelGame() {
  labelGame = null;
  const el = document.getElementById('label-game');
  if (el) el.classList.remove('show');
}

function _lgSlotOf(chip) {
  const k = Object.keys(labelGame.placed).find(s => labelGame.placed[s] === chip);
  return k === undefined ? -1 : +k;
}

/** Put chip into slot (-1 = back to the word bank). A chip already in the slot swaps back to where this one came from. */
function _lgPlace(chip, slot) {
  const g = labelGame;
  const from = _lgSlotOf(chip);
  if (from >= 0) delete g.placed[from];
  else g.bank = g.bank.filter(c => c !== chip);
  if (slot >= 0) {
    const bumped = g.placed[slot];
    if (bumped !== undefined) {
      if (from >= 0) g.placed[from] = bumped; else g.bank.push(bumped);
    }
    g.placed[slot] = chip;
  } else {
    g.bank.push(chip);
  }
  g.sel = null;
  g.checked = false;
  renderLabelGame();
}

function _lgChipHtml(chip) {
  const g = labelGame;
  return `<span class="lg-chip${g.sel === chip ? ' sel' : ''}" data-chip="${chip}">${escHtml(g.labels[chip].t)}</span>`;
}

function renderLabelGame() {
  const g = labelGame;
  const el = document.getElementById('label-game');
  if (!g || !el) return;
  const right = s => g.labels[g.placed[s]] && g.labels[g.placed[s]].t === g.labels[s].t;
  const nRight = g.labels.filter((_, s) => right(s)).length;
  const allPlaced = Object.keys(g.placed).length === g.labels.length;
  const slots = g.labels.map((l, s) => {
    const chip = g.placed[s];
    const state = g.checked && chip !== undefined ? (right(s) ? ' ok' : ' bad') : '';
    return `<div class="lg-slot${state}${chip === undefined ? ' empty' : ''}" data-slot="${s}"
      style="left:${l.x + l.w / 2}%;top:${l.y + l.h / 2}%;min-width:${l.w + 3}%;min-height:${Math.min(l.h * 1.4, l.h + 2)}%">${chip === undefined ? '?' : _lgChipHtml(chip)}</div>`;
  }).join('');
  const done = g.checked && nRight === g.labels.length;
  el.innerHTML = `
    <div class="lg-panel" role="dialog" aria-label="Label the diagram">
      <div class="lg-head">
        <strong>🏷️ Label the diagram</strong>
        <button class="btn btn-sm btn-outline" data-act="close">✕ Close</button>
      </div>
      <p class="lg-help">Drag each word to its box — or tap a word, then tap a box.</p>
      <div class="lg-stage-wrap"><div class="lg-stage"><img src="${escHtml(g.img)}" alt="Textbook diagram" draggable="false" onload="_lgKeepSlotsInside()">${slots}</div></div>
      <div class="lg-bank" data-slot="-1">${g.bank.map(_lgChipHtml).join('') || (done ? '' : '<span class="lg-hint">All words placed — press Check!</span>')}</div>
      <div class="lg-foot">
        ${done ? `<span class="lg-score good">🎉 All ${nRight} right!</span>`
          : g.checked ? `<span class="lg-score">✅ ${nRight} of ${g.labels.length} right</span>` : ''}
        ${done ? `<button class="btn btn-primary" data-act="again">🔄 Play again</button>`
          : `${g.checked ? '<button class="btn btn-outline" data-act="retry">↩ Take back wrong ones</button><button class="btn btn-outline" data-act="reveal">👀 Show answers</button>' : ''}
             <button class="btn btn-primary" data-act="check" ${Object.keys(g.placed).length ? '' : 'disabled'}>${allPlaced ? '✅ Check' : '✅ Check so far'}</button>`}
      </div>
    </div>`;
  _lgKeepSlotsInside();
}

/** Nudge boxes that hang past the picture's edge back inside it (long words near the edge, small screens). */
function _lgKeepSlotsInside() {
  const stage = document.querySelector('#label-game .lg-stage');
  if (!stage) return;
  const st = stage.getBoundingClientRect();
  stage.querySelectorAll('.lg-slot').forEach(el => {
    el.style.transform = '';
    const r = el.getBoundingClientRect();
    const dx = r.left < st.left ? st.left - r.left : r.right > st.right ? st.right - r.right : 0;
    if (dx) el.style.transform = `translate(calc(-50% + ${Math.round(dx)}px), -50%)`;
  });
}
window.addEventListener('resize', () => { if (labelGame) _lgKeepSlotsInside(); });

function _lgClick(e) {
  const g = labelGame;
  if (!g) return;
  const act = e.target.closest('[data-act]');
  if (act) {
    const a = act.dataset.act;
    if (a === 'close') return closeLabelGame();
    if (a === 'again') return openLabelGame(g.img);
    if (a === 'check') {
      g.checked = true;
      if (g.labels.every((l, s) => g.labels[g.placed[s]] && g.labels[g.placed[s]].t === l.t) && typeof princessOnCorrectAnswer === 'function') princessOnCorrectAnswer('label:' + g.img);
    }
    if (a === 'retry') {
      Object.keys(g.placed).forEach(s => {
        if (g.labels[g.placed[s]].t !== g.labels[s].t) { g.bank.push(g.placed[s]); delete g.placed[s]; }
      });
      g.checked = false;
    }
    if (a === 'reveal') {
      g.placed = {}; g.labels.forEach((_, s) => { g.placed[s] = s; }); g.bank = []; g.checked = true;
    }
    return renderLabelGame();
  }
  if (e.target === e.currentTarget) return closeLabelGame(); // tap on the dimmed backdrop
}

/**
 * Drag-or-tap for a word chip (label game and mind-map builder). A press that barely moves is a tap.
 * onDrop(targetEl) gets the element matching dropSelector under the finger, or null.
 */
function _chipDrag(e, chipEl, dropSelector, onDrop, onTap) {
  e.preventDefault();
  const x0 = e.clientX, y0 = e.clientY;
  let ghost = null;
  const move = ev => {
    if (!ghost && Math.hypot(ev.clientX - x0, ev.clientY - y0) < 6) return;
    if (!ghost) {
      ghost = chipEl.cloneNode(true);
      ghost.classList.add('chip-ghost');
      document.body.appendChild(ghost);
      chipEl.classList.add('dragging');
    }
    ghost.style.left = ev.clientX + 'px';
    ghost.style.top = ev.clientY + 'px';
  };
  const up = ev => {
    document.removeEventListener('pointermove', move);
    document.removeEventListener('pointerup', up);
    document.removeEventListener('pointercancel', up);
    if (!ghost) return onTap();
    ghost.remove();
    chipEl.classList.remove('dragging');
    const target = ev.type === 'pointerup' && document.elementFromPoint(ev.clientX, ev.clientY);
    onDrop(target ? target.closest(dropSelector) : null);
  };
  document.addEventListener('pointermove', move);
  document.addEventListener('pointerup', up);
  document.addEventListener('pointercancel', up);
}

// ===== SORT GAMES (drag to sort) =====
// Two kinds, one engine:
//   "order:<topicId>" puts 6 timeline events in order (one per bin, the year shows after checking);
//   "chem-compounds" / "chem-elements" sort book chemicals into groups (many per bin), from the Chemical Index data.
// sortGame = { key, title, help, ordered, bins: [label], items: [{ t, bin, sub }], placed: { item: bin }, sel, checked }
let sortGame = null;
const _subscript = f => String(f).replace(/([A-Za-z)\]])(\d+)/g, (m, a, d) => a + [...d].map(c => '₀₁₂₃₄₅₆₇₈₉'[c]).join(''));

function sortGameList() {
  const games = appData.topics
    .filter(t => (historyTimelineFor(t.id) || []).length >= 4)
    .map(t => ({ key: 'order:' + t.id, label: `🕰️ ${t.name}`, group: 'Put events in order' }));
  if (typeof CHEM_BOOK_COMPOUNDS !== 'undefined') games.push({ key: 'chem-compounds', label: '⚗️ Acid, base, salt or oxide?', group: 'Sort into groups' });
  if (typeof CHEM_BOOK_ELEMENTS !== 'undefined' && typeof CHEM_ELEMENTS !== 'undefined') games.push({ key: 'chem-elements', label: '🧪 Metal, non-metal or noble gas?', group: 'Sort into groups' });
  return games;
}

function _buildSortGame(key) {
  const pick = (list, n) => _shuffle(list).slice(0, n);
  if (key.startsWith('order:')) {
    const tid = key.slice(6), seen = new Set();
    const events = _shuffle(historyTimelineFor(tid) || []).filter(e => !seen.has(e.sort) && seen.add(e.sort)).slice(0, 6).sort((a, b) => a.sort - b.sort);
    const t = appData.topics.find(x => x.id === tid);
    return { title: `🕰️ Put in order: ${t ? t.name : ''}`, help: 'Drag the events into order, earliest first. Or tap an event, then tap a place.', ordered: true,
      bins: events.map((_, i) => ['1st', '2nd', '3rd', '4th', '5th', '6th'][i]), items: events.map((e, i) => ({ t: e.event, bin: i, sub: e.year })) };
  }
  if (key === 'chem-compounds') {
    const kinds = ['acid', 'base', 'salt', 'oxide'];
    const items = kinds.flatMap((k, bin) => pick(CHEM_BOOK_COMPOUNDS.filter(c => c[2] === k), k === 'salt' || k === 'oxide' ? 3 : 2)
      .map(c => ({ t: `${_subscript(c[0])} · ${c[1]}`, bin })));
    return { title: '⚗️ Acid, base, salt or oxide?', help: 'Drag each compound into its group. Or tap a compound, then tap a group.', bins: ['Acid', 'Base', 'Salt', 'Oxide'], items };
  }
  if (key === 'chem-elements') {
    // Groups come from the periodic table's categories (chemistry-elements.js); metalloids are left out as neither.
    const bins = { noble: 2, nonmetal: 1, halogen: 1, metalloid: -1 };
    const els = CHEM_ELEMENTS.filter(e => CHEM_BOOK_ELEMENTS[e.sym]).map(e => ({ ...e, bin: bins[e.cat] ?? 0 }));
    const items = [[0, 4], [1, 4], [2, 2]].flatMap(([bin, n]) => pick(els.filter(e => e.bin === bin), n).map(e => ({ t: `${e.name} (${e.sym})`, bin })));
    return { title: '🧪 Metal, non-metal or noble gas?', help: 'Drag each element into its group. Or tap an element, then tap a group.', bins: ['Metal', 'Non-metal', 'Noble gas'], items };
  }
  return null;
}

function openSortGame(key) {
  const g = key ? _buildSortGame(key) : null;
  sortGame = g && g.items.length >= 3 ? { key, ...g, bank: _shuffle(g.items.map((_, i) => i)), placed: {}, sel: null, checked: false } : null;
  let el = document.getElementById('sort-game');
  if (!el) {
    el = document.createElement('div');
    el.id = 'sort-game';
    el.addEventListener('pointerdown', _sgPointerDown);
    el.addEventListener('click', _sgClick);
    document.body.appendChild(el);
  }
  el.classList.add('show');
  renderSortGame();
}
function closeSortGame() { sortGame = null; document.getElementById('sort-game').classList.remove('show'); }

function renderSortGame() {
  const el = document.getElementById('sort-game');
  const g = sortGame;
  if (!g) { // menu
    const games = sortGameList();
    const groups = [...new Set(games.map(x => x.group))];
    el.innerHTML = `<div class="lg-panel sg-panel" role="dialog" aria-label="Sort games">
      <div class="lg-head"><strong>🧩 Sort games</strong><button class="btn btn-sm btn-outline" data-act="close">✕ Close</button></div>
      ${groups.map(gr => `<h4 class="sg-group">${gr}</h4><div class="sg-menu">${games.filter(x => x.group === gr)
        .map(x => `<button class="btn btn-outline" data-act="play" data-key="${x.key}">${escHtml(x.label)}</button>`).join('')}</div>`).join('')}
      ${_whyLine('Sorting and ordering makes you compare ideas and decide how they fit together. Connecting facts like this helps you remember them much better than learning each one alone.')}
    </div>`;
    return;
  }
  const chip = i => `<span class="lg-chip sg-chip${g.sel === i ? ' sel' : ''}${g.checked ? (g.items[i].bin === g.placed[i] ? ' ok' : ' bad') : ''}" data-item="${i}">${escHtml(g.items[i].t)}${g.checked && g.ordered ? ` <b>${escHtml(g.items[i].sub)}</b>` : ''}</span>`;
  const inBin = b => Object.keys(g.placed).filter(i => g.placed[i] === b).map(Number);
  const nRight = g.items.filter((it, i) => g.placed[i] === it.bin).length;
  const allPlaced = !g.bank.length, done = g.checked && nRight === g.items.length;
  el.innerHTML = `<div class="lg-panel sg-panel" role="dialog" aria-label="${escHtml(g.title)}">
    <div class="lg-head"><strong>${escHtml(g.title)}</strong>
      <span><button class="btn btn-sm btn-outline" data-act="menu">🧩 Other games</button> <button class="btn btn-sm btn-outline" data-act="close">✕ Close</button></span></div>
    <p class="lg-help">${g.help}</p>
    <div class="${g.ordered ? 'sg-order' : 'sg-bins'}">${g.bins.map((label, b) => `<div class="sg-bin" data-bin="${b}">
      <div class="sg-bin-label">${escHtml(label)}${g.ordered && !b ? ' <small>(earliest)</small>' : ''}</div>
      <div class="sg-bin-items">${inBin(b).map(chip).join('') || '<span class="sg-empty">drop here</span>'}</div></div>`).join('')}</div>
    <div class="lg-bank" data-bin="-1">${g.bank.map(chip).join('') || (g.checked ? '' : '<span class="lg-hint">All placed. Press Check!</span>')}</div>
    <div class="lg-foot">
      ${done ? `<span class="lg-score good">🎉 All ${nRight} right!</span>` : g.checked ? `<span class="lg-score">✅ ${nRight} of ${g.items.length} right</span>` : ''}
      ${done ? `<button class="btn btn-primary" data-act="again">🔄 New round</button>`
        : `${g.checked ? '<button class="btn btn-outline" data-act="retry">↩ Take back wrong ones</button><button class="btn btn-outline" data-act="reveal">👀 Show answers</button>' : ''}
           <button class="btn btn-primary" data-act="check" ${Object.keys(g.placed).length ? '' : 'disabled'}>${allPlaced ? '✅ Check' : '✅ Check so far'}</button>`}
    </div>
  </div>`;
}

function _sgPlace(i, bin) {
  const g = sortGame;
  g.bank = g.bank.filter(x => x !== i);
  delete g.placed[i];
  if (bin < 0) g.bank.push(i);
  else {
    if (g.ordered) Object.keys(g.placed).forEach(o => { if (g.placed[o] === bin) { delete g.placed[o]; g.bank.push(+o); } }); // one per place
    g.placed[i] = bin;
  }
  g.sel = null; g.checked = false;
  renderSortGame();
}

function _sgPointerDown(e) {
  const g = sortGame;
  if (!g || e.button > 0) return;
  const chipEl = e.target.closest('.sg-chip');
  if (!chipEl) {
    const binEl = e.target.closest('[data-bin]');
    if (g.sel !== null && binEl) _sgPlace(g.sel, +binEl.dataset.bin);
    return;
  }
  const i = +chipEl.dataset.item;
  _chipDrag(e, chipEl, '#sort-game [data-bin]',
    el => el ? _sgPlace(i, +el.dataset.bin) : renderSortGame(),
    () => { g.sel = g.sel === i ? null : i; renderSortGame(); });
}

function _sgClick(e) {
  const act = e.target.closest('[data-act]');
  if (!act) { if (e.target === e.currentTarget) closeSortGame(); return; }
  const a = act.dataset.act, g = sortGame;
  if (a === 'close') return closeSortGame();
  if (a === 'menu') return openSortGame();
  if (a === 'play') return openSortGame(act.dataset.key);
  if (a === 'again') return openSortGame(g.key);
  if (a === 'check') {
    g.checked = true;
    if (g.items.every((it, i) => g.placed[i] === it.bin)) {
      if (typeof princessOnCorrectAnswer === 'function') princessOnCorrectAnswer('sort:' + g.key);
      if (typeof snowyEarnTokens === 'function') snowyEarnTokens('sort:' + g.key, true, {});
    }
  }
  if (a === 'retry') {
    g.items.forEach((it, i) => { if (g.placed[i] !== undefined && g.placed[i] !== it.bin) { delete g.placed[i]; g.bank.push(i); } });
    g.checked = false;
  }
  if (a === 'reveal') { g.items.forEach((it, i) => { g.placed[i] = it.bin; }); g.bank = []; g.checked = true; }
  renderSortGame();
}

function _lgPointerDown(e) {
  const g = labelGame;
  if (!g || e.button > 0) return;
  const chipEl = e.target.closest('.lg-chip');
  if (!chipEl) {
    // Tap on a box or the bank with a word selected → place it there.
    const slotEl = e.target.closest('[data-slot]');
    if (g.sel !== null && slotEl) _lgPlace(g.sel, +slotEl.dataset.slot);
    return;
  }
  const chip = +chipEl.dataset.chip;
  _chipDrag(e, chipEl, '#label-game [data-slot]',
    el => el ? _lgPlace(chip, +el.dataset.slot) : renderLabelGame(),
    () => { g.sel = g.sel === chip ? null : chip; renderLabelGame(); });
}

function startDiagramQuiz(imagePath) {
  const ids = diagramQuestions(selectedTopic).filter(q => q.image === imagePath).map(q => q.id);
  if (!ids.length) return;
  quizSession = {
    source: 'diagrams', topicId: selectedTopic,
    ids: _shuffle(ids), index: 0, answers: {}, guessed: {},
    startedAt: Date.now(), qStartedAt: Date.now(), finished: false
  };
  currentView = 'quiz';
  render();
}

function renderSingleQuestion(q, idx, targeted, hideImage) {
  const answered = userAnswers[q.id];
  // Cap the stagger so long lists never wait seconds to appear; a targeted
  // single-card re-render skips the fade entirely (updates in place).
  const delay = Math.min(idx, 10) * 0.025;
  let html = `<div class="question-card${richQaCardClass(q)}${isMarkedForRevision(q.id) ? ' revision-marked' : ''}${targeted ? '' : ' fade-in'}${q.type === 'true_false' && answered !== undefined ? (answered === q.correctAnswer ? ' tf-card-ok' : ' tf-card-bad') : ''}" id="qcard-${q.id}" data-idx="${idx}" style="${targeted ? '' : `animation-delay:${delay}s`}">`;
  const typeLabels = {true_false:'TRUE / FALSE',fill_blank:'FILL IN THE BLANK',mcq:'MULTIPLE CHOICE',match:'MATCH THE FOLLOWING',short_answer:'SHORT / LONG ANSWER'};
  const linkedNote = q.linksTo ? appData.content.find(c => c.id === q.linksTo && c.type === 'note') : null;
  const diagramBadge = isDiagramMcq(q) ? ' <span class="src-chip" title="Diagram-based NEET MCQ">🖼️ Diagram</span>' : '';
  html += `<div class="q-label">${q.subtopic || typeLabels[q.type] || q.type}${
    sourceChipHtml(q.source)
  }${qualityBadgeHtml(q)}${diagramBadge}${
    linkedNote ? `<button class="xref-btn xref-back" onclick="jumpToNote('${linkedNote.id}')" title="${escHtml(linkedNote.subtopic)}">↩ Back to Notes${notePage(linkedNote) ? ` · 📖 ${escHtml(notePage(linkedNote))}` : ''}</button>` : ''
  }</div>`;
  if (!hideImage) html += mcqImageHtml(q);
  html += `<div class="q-text rich-html">Q${idx + 1}. ${renderContentHtml(q.question)}</div>`;
  if (isRichShortAnswer(q)) html += renderQaMetaRow(q);

  if (q.type === 'true_false') {
    html += renderTfOptions(q, answered, v => `onclick="answerTF('${q.id}','${v}')"`);
  }

  if (q.type === 'mcq' && q.options) {
    html += `<div class="q-options">`;
    const letters = ['A','B','C','D'];
    q.options.forEach((opt, oi) => {
      let cls = '';
      if (answered !== undefined) {
        if (oi === q.correctOption) cls = 'correct';
        else if (answered === oi) cls = 'wrong';
      }
      html += `<div class="q-option ${cls} ${answered===oi&&oi!==q.correctOption?'selected':''}" onclick="answerMCQ('${q.id}',${oi})">
        <span class="opt-letter">${letters[oi]}</span> <span class="rich-html inline-rich">${renderContentHtml(opt)}</span>
      </div>`;
    });
    html += `</div>`;
  }

  if (q.type === 'fill_blank') {
    const isCorrect = answered && answered.toLowerCase().trim() === q.blankAnswer.toLowerCase().trim();
    html += `<div style="margin:10px 0">
      <input class="blank-input ${answered?(isCorrect?'correct':'wrong'):''}" placeholder="Type your answer..." value="${answered||''}" oninput="userAnswers['${q.id}']=this.value" id="blank-${q.id}">
      <button class="btn btn-sm btn-primary" style="margin-left:8px" onclick="checkBlank('${q.id}')">Check</button>
    </div>`;
  }

  if (q.type === 'match' && q.pairs) {
    html += `<div class="match-grid"><div><h4>Column A</h4>`;
    q.pairs.forEach((p,pi) => html += `<div class="match-item">${String.fromCharCode(97+pi)}) ${escHtml(p.left)}</div>`);
    html += `</div><div><h4>Column B</h4>`;
    const shuffled = [...q.pairs].sort(()=>Math.random()-0.5);
    shuffled.forEach((p,pi) => html += `<div class="match-item">${String.fromCharCode(105+pi)}) ${escHtml(p.right)}</div>`);
    html += `</div></div>`;
  }

  // Toggle answer
  const toggleLabel = isRichShortAnswer(q)
    ? (answered !== undefined ? '👁️ Hide solution' : (
      q.source === 'chem_neet_olympiad' && q.answerFormat === 'html'
        ? '👁️ View solution & hint'
        : isGeoChemQaSource(q.source) && q.answerFormat === 'html'
        ? '👁️ View solution & hint'
        : q.source === 'phy_neet_olympiad' || isGeoChemQaSource(q.source)
        ? '👁️ Show model answer'
        : '👁️ Show model answer & topper tip'))
    : (answered !== undefined ? '👁️ Answer & Explanation' : '👁️ Show Answer & Explanation');
  const toggleRichClass = isRichShortAnswer(q)
    ? (q.source === 'phy_neet_olympiad' ? ' toggle-answer-rich toggle-answer-phy'
      : q.source === 'chem_neet_olympiad' ? ' toggle-answer-rich toggle-answer-chem'
      : q.source === 'geo_neet_olympiad' ? ' toggle-answer-rich toggle-answer-geo'
      : ' toggle-answer-rich')
    : '';
  html += `<div class="toggle-answer${toggleRichClass}" onclick="toggleAnswer('ans-${q.id}')">${toggleLabel}</div>`;
  html += `<div class="answer-reveal ${answered !== undefined ? 'show' : ''}${isRichShortAnswer(q) ? ' answer-reveal-rich' : ''}" id="ans-${q.id}">
    ${q.type === 'short_answer' ? renderShortAnswerAnswerContent(q) : `<div class="rich-html answer-body"><strong>✅ Answer:</strong> ${fmtText(q.type === 'true_false' ? tfAnswerDisplay(q) : (q.answer || ''))}</div>`}
    ${!isRichShortAnswer(q) && q.teacherTip ? `<div class="tip-box" style="margin-top:8px"><strong>💡 Teacher's Tip:</strong> <span class="rich-html inline-rich">${fmtText(q.teacherTip)}</span></div>` : ''}
    ${!isRichShortAnswer(q) && q.examTip ? `<div class="tip-box exam" style="margin-top:6px"><strong>🎯 Exam Tip:</strong> <span class="rich-html inline-rich">${fmtText(q.examTip)}</span></div>` : ''}
    ${linkedNote ? `<div style="margin-top:8px"><button class="xref-btn xref-back" onclick="jumpToNote('${linkedNote.id}')">↩ Revise: ${escHtml(linkedNote.subtopic)}${notePage(linkedNote) ? ` · 📖 ${escHtml(notePage(linkedNote))}` : ''}</button></div>` : ''}
  </div>`;

  html += userRateRowHtml(q);
  html += `<div style="margin-top:10px;display:flex;gap:6px;flex-wrap:wrap">
    <button class="btn btn-sm ${revisionMarkBtnClass(q.id)}" onclick="toggleRevisionMark('${q.id}');updateQuestionCard('${q.id}')">${revisionMarkLabel(q.id)}</button>
    <button class="btn btn-sm btn-outline" onclick="retrySingleQuestion('${q.id}')">▶ Practice</button>
    <button class="btn btn-sm btn-outline" onclick="editContent('${q.id}')">✏️ Edit</button>
    <button class="btn btn-sm btn-danger" onclick="deleteContent('${q.id}')">🗑️</button>
  </div>`;
  html += `</div>`;
  return html;
}

// Re-render ONLY the affected question card instead of the whole list.
// This keeps answering instant even on chapters with 130+ questions.
function updateQuestionCard(id) {
  const card = document.getElementById('qcard-' + id);
  const q = appData.content.find(c => c.id === id);
  if (!card || !q) return;
  const idx = parseInt(card.getAttribute('data-idx'), 10) || 0;
  card.outerHTML = renderSingleQuestion(q, idx, true);
}

function updateNoteCard(noteId) {
  const card = document.getElementById('note-' + noteId);
  const note = appData.content.find(c => c.id === noteId);
  if (!card || !note || note.type !== 'note') return;
  const notes = contentTab === 'revnotes' ? topicRevisionNotes(selectedTopic) : sortedTopicNotes(selectedTopic);
  const idx = notes.findIndex(n => n.id === noteId);
  if (idx < 0) return;
  card.outerHTML = buildNoteCardHtml(note, idx + 1);
  applyHighlights();
  ttsAfterRender();
}

function answerTF(id, val) {
  userAnswers[id] = val;
  const q = appData.content.find(c => c.id === id);
  if (q) { recordAttempt(id, val === q.correctAnswer); recordDailyMcq(); }
  updateQuestionCard(id);
}

function answerMCQ(id, val) {
  userAnswers[id] = val;
  const q = appData.content.find(c => c.id === id);
  if (q) { recordAttempt(id, val === q.correctOption); recordDailyMcq(); }
  updateQuestionCard(id);
}

function checkBlank(id) {
  const input = document.getElementById('blank-'+id);
  userAnswers[id] = input.value;
  const q = appData.content.find(c => c.id === id);
  if (q) {
    recordAttempt(id, input.value.toLowerCase().trim() === (q.blankAnswer || '').toLowerCase().trim());
    recordDailyMcq();
  }
  updateQuestionCard(id);
}

function toggleAnswer(elId) {
  const box = document.getElementById(elId);
  box.classList.toggle('show');
  // Revealing a self-checked answer (short/long, match) counts as "seen".
  if (box.classList.contains('show')) {
    const qId = elId.replace(/^ans-/, '');
    const q = appData.content.find(c => c.id === qId);
    if (q && (q.type === 'short_answer' || q.type === 'match') && !studyProgress[qId]) {
      recordAttempt(qId, null);
    }
  }
}

// ============================================================
// ADD / EDIT CONTENT
// ============================================================
function openAddContent() {
  document.getElementById('f-edit-id').value = '';
  document.getElementById('modal-title').textContent = 'Add New Content';
  document.getElementById('content-form').reset();
  populateFormSelects();
  // Pre-fill current selection
  if (selectedClass) document.getElementById('f-class').value = selectedClass;
  onFormClassChange();
  if (selectedSubject) document.getElementById('f-subject').value = selectedSubject;
  onFormSubjectChange();
  if (selectedTopic) document.getElementById('f-topic').value = selectedTopic;
  toggleQuestionFields();
  openModal('modal-add');
}

function populateFormSelects() {
  const fClass = document.getElementById('f-class');
  fClass.innerHTML = '<option value="">Select Class</option>' + appData.classes.map(c=>`<option value="${c.id}">${c.name}</option>`).join('');
}

function onFormClassChange() {
  const cls = document.getElementById('f-class').value;
  const fSub = document.getElementById('f-subject');
  const subs = appData.subjects.filter(s=>s.classId===cls);
  fSub.innerHTML = '<option value="">Select Subject</option>' + subs.map(s=>`<option value="${s.id}">${s.icon} ${s.name}</option>`).join('');
  onFormSubjectChange();
}

function onFormSubjectChange() {
  const sub = document.getElementById('f-subject').value;
  const fTopic = document.getElementById('f-topic');
  const tops = appData.topics.filter(t=>t.subjectId===sub);
  fTopic.innerHTML = '<option value="">Select existing topic</option>' + tops.map(t=>`<option value="${t.id}">${t.name}</option>`).join('');
}

function toggleQuestionFields() {
  const type = document.getElementById('f-type').value;
  const noteFields = document.getElementById('note-fields');
  const qFields = document.getElementById('question-fields');
  const mcqOpts = document.getElementById('mcq-options');
  const tfAns = document.getElementById('tf-answer');
  const blankAns = document.getElementById('blank-answer');
  const matchF = document.getElementById('match-fields');

  if (type === 'note') {
    noteFields.style.display = 'block'; qFields.style.display = 'none';
  } else {
    noteFields.style.display = 'none'; qFields.style.display = 'block';
    mcqOpts.style.display = type==='mcq'?'block':'none';
    tfAns.style.display = type==='true_false'?'block':'none';
    blankAns.style.display = type==='fill_blank'?'block':'none';
    matchF.style.display = type==='match'?'block':'none';
  }
}

function saveContent(e) {
  e.preventDefault();
  const editId = document.getElementById('f-edit-id').value;
  const classId = document.getElementById('f-class').value;
  const subjectId = document.getElementById('f-subject').value;
  let topicId = document.getElementById('f-topic').value;
  const newTopic = document.getElementById('f-new-topic').value.trim();
  const subtopic = document.getElementById('f-subtopic').value.trim();
  const type = document.getElementById('f-type').value;

  if (!classId || !subjectId) { alert('Please select class and subject'); return; }
  if (!topicId && !newTopic) { alert('Please select or create a topic'); return; }

  // Create new topic if needed
  if (newTopic && !topicId) {
    topicId = 'topic-' + Date.now();
    appData.topics.push({ id: topicId, subjectId, classId, name: newTopic, icon: '📖' });
  }

  let item = { id: editId || ('c-' + Date.now()), topicId, type, subtopic };

  if (type === 'note') {
    item.content = document.getElementById('f-note-content').value;
    item.explanation = document.getElementById('f-note-explanation').value;
    item.teacherTip = document.getElementById('f-teacher-tip').value;
    item.examTip = document.getElementById('f-exam-tip').value;
    const advRead = (document.getElementById('f-advance-reading').value || '').trim();
    if (advRead) {
      item.advanceReading = advRead;
      item.advanceReadingAt = new Date().toISOString();
    } else {
      delete item.advanceReading;
      delete item.advanceReadingAt;
    }
  } else {
    item.question = document.getElementById('f-q-text').value;
    item.answer = document.getElementById('f-q-answer').value;
    item.teacherTip = document.getElementById('f-q-teacher-tip').value;
    item.examTip = document.getElementById('f-q-exam-tip').value;

    if (type === 'mcq') {
      item.options = [
        document.getElementById('f-opt-a').value,
        document.getElementById('f-opt-b').value,
        document.getElementById('f-opt-c').value,
        document.getElementById('f-opt-d').value
      ];
      item.correctOption = ['a','b','c','d'].indexOf(document.getElementById('f-correct-opt').value.toLowerCase());
    }
    if (type === 'true_false') {
      item.correctAnswer = document.getElementById('f-tf-answer').value;
    }
    if (type === 'fill_blank') {
      item.blankAnswer = document.getElementById('f-blank-answer').value;
    }
    if (type === 'match') {
      const pairsStr = document.getElementById('f-match-pairs').value;
      item.pairs = pairsStr.split(',').map(p => {
        const [l,r] = p.split('=');
        return { left: (l||'').trim(), right: (r||'').trim() };
      }).filter(p=>p.left&&p.right);
    }
  }

  if (editId) {
    const idx = appData.content.findIndex(c=>c.id===editId);
    if (idx>=0) appData.content[idx] = item;
    if (!isUserCreatedContentId(editId)) {
      if (!appData.editedContentIds) appData.editedContentIds = [];
      if (!appData.editedContentIds.includes(editId)) appData.editedContentIds.push(editId);
    }
  } else {
    appData.content.push(item);
  }

  saveData();
  invalidateQuestionSearchIndex();
  closeModal('modal-add');
  render();
}

function editContent(id) {
  const item = appData.content.find(c=>c.id===id);
  if (!item) return;
  const topic = appData.topics.find(t=>t.id===item.topicId);
  const subject = topic ? appData.subjects.find(s=>s.id===topic.subjectId) : null;

  document.getElementById('f-edit-id').value = id;
  document.getElementById('modal-title').textContent = 'Edit Content';
  populateFormSelects();

  if (subject) {
    document.getElementById('f-class').value = subject.classId;
    onFormClassChange();
    document.getElementById('f-subject').value = subject.id;
    onFormSubjectChange();
  }
  if (topic) document.getElementById('f-topic').value = topic.id;
  document.getElementById('f-subtopic').value = item.subtopic || '';
  document.getElementById('f-type').value = item.type;
  toggleQuestionFields();

  if (item.type === 'note') {
    document.getElementById('f-note-content').value = item.content || '';
    document.getElementById('f-note-explanation').value = item.explanation || '';
    document.getElementById('f-teacher-tip').value = item.teacherTip || '';
    document.getElementById('f-exam-tip').value = item.examTip || '';
    document.getElementById('f-advance-reading').value = item.advanceReading || '';
  } else {
    document.getElementById('f-q-text').value = item.question || '';
    document.getElementById('f-q-answer').value = item.answer || '';
    document.getElementById('f-q-teacher-tip').value = item.teacherTip || '';
    document.getElementById('f-q-exam-tip').value = item.examTip || '';
    if (item.type === 'mcq' && item.options) {
      document.getElementById('f-opt-a').value = item.options[0]||'';
      document.getElementById('f-opt-b').value = item.options[1]||'';
      document.getElementById('f-opt-c').value = item.options[2]||'';
      document.getElementById('f-opt-d').value = item.options[3]||'';
      document.getElementById('f-correct-opt').value = ['a','b','c','d'][item.correctOption]||'';
    }
    if (item.type === 'true_false') document.getElementById('f-tf-answer').value = item.correctAnswer||'true';
    if (item.type === 'fill_blank') document.getElementById('f-blank-answer').value = item.blankAnswer||'';
    if (item.type === 'match' && item.pairs) {
      document.getElementById('f-match-pairs').value = item.pairs.map(p=>`${p.left}=${p.right}`).join(', ');
    }
  }
  openModal('modal-add');
}

function deleteContent(id) {
  if (!confirm('Are you sure you want to delete this item?')) return;
  appData.content = appData.content.filter(c => c.id !== id);
  if (!isUserCreatedContentId(id)) {
    if (!appData.deletedContentIds) appData.deletedContentIds = [];
    if (!appData.deletedContentIds.includes(id)) appData.deletedContentIds.push(id);
  }
  if (!saveData()) return;
  invalidateQuestionSearchIndex();
  showToast('success', '🗑️ Item deleted.');
  render();
}

// ============================================================
// CONTENT MANAGER
// ============================================================
function openContentManager() {
  const mgrClass = document.getElementById('mgr-class');
  mgrClass.innerHTML = appData.classes.map(c=>`<option value="${c.id}">${c.name}</option>`).join('');
  const mgrSub = document.getElementById('mgr-subject');
  mgrSub.innerHTML = '<option value="">All Subjects</option>' + appData.subjects.map(s=>`<option value="${s.id}">${s.icon} ${s.name}</option>`).join('');
  filterManager();
  openModal('modal-manage');
}

function filterManager() {
  const cls = document.getElementById('mgr-class').value;
  const sub = document.getElementById('mgr-subject').value;
  const type = document.getElementById('mgr-type').value;

  let items = appData.content;
  if (sub) items = items.filter(c => { const t = appData.topics.find(t=>t.id===c.topicId); return t && t.subjectId === sub; });
  if (type) items = items.filter(c=>c.type===type);

  const list = document.getElementById('manager-list');
  if (items.length === 0) {
    list.innerHTML = '<div class="empty-state"><h3>No items found</h3></div>';
    return;
  }

  const typeIcons = {note:'📝',true_false:'✅',fill_blank:'✍️',mcq:'🔘',match:'🔗',short_answer:'📋'};
  list.innerHTML = items.map(item => {
    const topic = appData.topics.find(t=>t.id===item.topicId);
    return `<div class="mgr-row">
      <div style="flex:1;min-width:0">
        <span class="mgr-meta">${typeIcons[item.type]||''} ${item.type} • ${topic?.name||'Unknown'}</span>
        <div class="mgr-title">${escHtml(item.subtopic||item.question||'').substring(0,90)}</div>
      </div>
      <div style="display:flex;gap:7px;margin-left:12px;flex-shrink:0">
        <button class="btn btn-sm btn-outline" onclick="closeModal('modal-manage');editContent('${item.id}')">✏️</button>
        <button class="btn btn-sm btn-danger" onclick="deleteContent('${item.id}');filterManager()">🗑️</button>
      </div>
    </div>`;
  }).join('');
}

// ============================================================
// CONTENT SEARCH — notes & questions (global + subject/chapter scoped)
// ============================================================
const SEARCH_DEBOUNCE_MS = 220;
const SEARCH_CHUNK_SIZE = 500;
const SEARCH_PAGE_SIZE = 40;
const SEARCH_MIN_TERM_LEN = 2;

let _searchTimer = null;
let _searchGen = 0;
let _contentSearchIndex = null;
let searchQuery = '';
let searchResults = null; // null = loading, [] = none
let searchResultShown = 0;
let searchActiveTerms = [];

let _localSearchTimer = null;
let _localSearchGen = 0;
let localSearchQuery = '';
let localSearchResults = null;
let localSearchTerms = [];
let localSearchScope = null; // 'chapter' | 'subject'

const SEARCH_TYPE_LABELS = {
  note: 'Note',
  mcq: 'MCQ', true_false: 'True/False', fill_blank: 'Fill blank',
  match: 'Match', short_answer: 'Short answer'
};

function invalidateQuestionSearchIndex() {
  _contentSearchIndex = null;
}

function isSearchableContentItem(c) {
  if (c.type === 'note') return true;
  if (isBiologyTopic(c.topicId)) return isBiologyOlympiadQuiz(c);
  if (!isPhysicsTopic(c.topicId)) return true;
  return isPhysicsPipelineItem(c) || isDiagramMcq(c);
}

function allSearchableContent() {
  return appData.content.filter(isSearchableContentItem);
}

function contentSearchText(c) {
  const parts = [c.question, c.subtopic, c.answer, c.blankAnswer, c.explanation, c.content, c.teacherTip, c.examTip];
  if (c.options) parts.push(...c.options);
  if (c.pairs) c.pairs.forEach(p => { parts.push(p.left, p.right); });
  return parts.filter(Boolean).map(stripHtmlForSearch).join(' ').toLowerCase();
}

function contentSearchPreview(c) {
  const raw = c.type === 'note'
    ? (c.subtopic || c.content || '')
    : (c.question || c.subtopic || '');
  return stripHtmlForSearch(raw).replace(/\s+/g, ' ').trim();
}

function buildContentSearchIndex() {
  if (_contentSearchIndex) return _contentSearchIndex;
  _contentSearchIndex = allSearchableContent().map(c => ({
    id: c.id,
    topicId: c.topicId,
    type: c.type,
    isNote: c.type === 'note',
    text: contentSearchText(c),
    preview: contentSearchPreview(c)
  }));
  return _contentSearchIndex;
}

function buildQuestionSearchIndex() {
  return buildContentSearchIndex();
}

function scheduleQuestionSearchIndexBuild() {
  if (_contentSearchIndex || !appData) return;
  const run = () => { if (appData && !_contentSearchIndex) buildContentSearchIndex(); };
  if (typeof requestIdleCallback === 'function') requestIdleCallback(run, { timeout: 2500 });
  else setTimeout(run, 120);
}

function keywordSearchBoxHtml(opts) {
  const {
    inputId, placeholder, value, handlerFn, clearFn, extraClass = ''
  } = opts;
  const v = escHtml(value || '');
  const clearBtn = value
    ? `<button type="button" class="keyword-search-clear" onclick="${clearFn}()" aria-label="Clear search" title="Clear">✕</button>`
    : '';
  return `<div class="keyword-search-wrap ${extraClass}">
    <span class="search-icon" aria-hidden="true">🔍</span>
    <input type="search" class="search-input keyword-search-input" id="${inputId}"
      placeholder="${escHtml(placeholder)}" value="${v}" autocomplete="off"
      oninput="${handlerFn}(this.value)" enterkeyhint="search"
      aria-label="${escHtml(placeholder)}">
    ${clearBtn}
  </div>`;
}

function clearLocalSearch() {
  _localSearchGen += 1;
  localSearchQuery = '';
  localSearchResults = null;
  localSearchTerms = [];
  localSearchScope = null;
}

function clearChapterSearch() {
  chapterKeywordSearch('');
}

function clearSubjectSearch() {
  subjectKeywordSearch('');
}

function chapterKeywordSearch(query) {
  if (!selectedTopic) return;
  runScopedSearch(query, { type: 'chapter', topicId: selectedTopic });
}

function subjectKeywordSearch(query) {
  if (!selectedSubject) return;
  runScopedSearch(query, { type: 'subject', subjectId: selectedSubject });
}

function runScopedSearch(query, scope) {
  clearTimeout(_localSearchTimer);
  _localSearchTimer = setTimeout(() => _executeScopedSearch(query, scope), SEARCH_DEBOUNCE_MS);
}

function _executeScopedSearch(query, scope) {
  const terms = parseSearchTerms(query);
  const gen = ++_localSearchGen;

  if (!terms.length) {
    clearLocalSearch();
    renderMain();
    return;
  }

  clearQuestionSearch();
  localSearchQuery = query;
  localSearchTerms = terms;
  localSearchScope = scope.type;
  localSearchResults = null;
  renderMain();

  const topicIds = scope.type === 'chapter'
    ? new Set([scope.topicId])
    : new Set(appData.topics.filter(t => t.subjectId === scope.subjectId).map(t => t.id));

  const run = () => {
    if (gen !== _localSearchGen) return;
    const index = buildContentSearchIndex();
    const matches = [];
    let i = 0;

    function chunk() {
      if (gen !== _localSearchGen) return;
      const end = Math.min(i + SEARCH_CHUNK_SIZE, index.length);
      for (; i < end; i++) {
        if (!topicIds.has(index[i].topicId)) continue;
        if (_searchTermsMatch(index[i].text, terms)) matches.push(index[i].id);
      }
      if (i < index.length) {
        requestAnimationFrame(chunk);
      } else if (gen === _localSearchGen) {
        localSearchResults = matches;
        renderMain();
      }
    }
    requestAnimationFrame(chunk);
  };

  if (_contentSearchIndex) run();
  else setTimeout(run, 0);
}

function renderScopedSearchPanel(el, opts) {
  const { results, terms, scopeTitle, showChapter } = opts;
  if (!el) return;

  if (results === null) {
    el.innerHTML = `<p class="search-status"><span class="search-spinner"></span>Searching “${escHtml(localSearchQuery)}”…</p>`;
    return;
  }

  if (!results.length) {
    el.innerHTML = `<div class="empty-state compact">
      <div class="empty-icon">🔍</div>
      <h3>No matches in ${escHtml(scopeTitle)}</h3>
      <p>Try fewer words, check spelling, or use quotes for an exact phrase — e.g. <em>Rutherford nucleus</em> or <em>"gold foil"</em></p>
    </div>`;
    return;
  }

  const indexById = new Map(buildContentSearchIndex().map(e => [e.id, e]));
  const typeIcons = { note: '📝', mcq: '🔘', true_false: '✅', fill_blank: '✍️', match: '🔗', short_answer: '📋' };
  const rows = results.map(id => {
    const entry = indexById.get(id);
    const item = appData.content.find(c => c.id === id);
    if (!entry || !item) return '';
    const topic = appData.topics.find(t => t.id === item.topicId);
    const typeLabel = entry.isNote ? 'Note' : (SEARCH_TYPE_LABELS[item.type] || item.type);
    const diagram = !entry.isNote && isDiagramMcq(item) ? '<span class="search-type-chip">🖼️ Diagram</span>' : '';
    const chapterLine = showChapter && topic
      ? `<span>·</span><span>${escHtml(topic.name)}</span>` : '';
    const icon = typeIcons[entry.isNote ? 'note' : item.type] || '';
    let metaMain = `<span>${icon} ${escHtml(typeLabel)}</span>`;
    if (chapterLine) metaMain += chapterLine;
    else if (item.subtopic) metaMain += `<span>·</span><span>${escHtml(item.subtopic)}</span>`;
    return `<button type="button" class="search-result-item" onclick="openLocalSearchResult('${item.id}')">
      <div class="search-result-meta">
        ${metaMain}
        ${diagram}
      </div>
      <div class="search-result-text">${_searchSnippet(entry.preview, terms)}</div>
    </button>`;
  }).join('');

  el.innerHTML = `
    <p class="search-hint">${results.length} match${results.length === 1 ? '' : 'es'} in ${escHtml(scopeTitle)} · notes &amp; questions · tap to open</p>
    <div class="search-results">${rows}</div>
  `;
}

function openLocalSearchResult(id) {
  clearLocalSearch();
  const item = appData.content.find(c => c.id === id);
  if (!item) return;
  if (item.type === 'note') {
    const topic = appData.topics.find(t => t.id === item.topicId);
    if (topic) {
      selectedClass = topic.classId;
      selectedSubject = topic.subjectId;
      selectedTopic = item.topicId;
      currentView = 'content';
    }
    jumpToNote(id);
  } else {
    jumpToQuestion(id);
  }
}

function parseSearchTerms(raw) {
  const trimmed = (raw || '').trim().toLowerCase();
  if (!trimmed) return [];
  const terms = [];
  const re = /"([^"]+)"|(\S+)/g;
  let m;
  while ((m = re.exec(trimmed))) {
    const t = (m[1] || m[2]).trim();
    if (t.length >= SEARCH_MIN_TERM_LEN) terms.push(t);
  }
  return terms;
}

function syncSearchInputs(value) {
  ['header-search', 'sidebar-search'].forEach(id => {
    const inp = document.getElementById(id);
    if (inp && inp.value !== value) inp.value = value;
  });
}

function clearQuestionSearch() {
  _searchGen += 1;
  searchQuery = '';
  searchResults = [];
  searchResultShown = 0;
  searchActiveTerms = [];
  syncSearchInputs('');
}

function focusQuestionSearch() {
  const wide = window.matchMedia('(min-width:900px)').matches;
  const el = document.getElementById(wide ? 'header-search' : 'sidebar-search');
  if (!wide) {
    const sidebar = document.getElementById('sidebar');
    if (sidebar && !sidebar.classList.contains('show')) toggleSidebar();
  }
  if (el) { el.focus(); el.select(); }
}

function searchQuestions(query) {
  syncSearchInputs(query);
  clearTimeout(_searchTimer);
  _searchTimer = setTimeout(() => _runQuestionSearch(query), SEARCH_DEBOUNCE_MS);
}

function _searchTermsMatch(text, terms) {
  for (let i = 0; i < terms.length; i++) {
    if (!text.includes(terms[i])) return false;
  }
  return true;
}

function _runQuestionSearch(query) {
  const terms = parseSearchTerms(query);
  if (!terms.length) {
    if (currentView === 'search') {
      currentView = selectedTopic ? 'content' : (selectedSubject ? 'topics' : (selectedClass ? 'subjects' : 'home'));
    }
    searchQuery = '';
    searchResults = [];
    searchResultShown = 0;
    searchActiveTerms = [];
    syncSearchInputs('');
    render();
    return;
  }

  clearLocalSearch();
  const gen = ++_searchGen;
  searchQuery = query;
  searchActiveTerms = terms;
  searchResults = null;
  searchResultShown = 0;
  currentView = 'search';
  renderMain();

  const run = () => {
    if (gen !== _searchGen) return;
    const index = buildQuestionSearchIndex();
    const matches = [];
    let i = 0;

    function chunk() {
      if (gen !== _searchGen) return;
      const end = Math.min(i + SEARCH_CHUNK_SIZE, index.length);
      for (; i < end; i++) {
        if (_searchTermsMatch(index[i].text, terms)) matches.push(index[i].id);
      }
      if (i < index.length) {
        requestAnimationFrame(chunk);
      } else if (gen === _searchGen) {
        searchResults = matches;
        searchResultShown = Math.min(SEARCH_PAGE_SIZE, matches.length);
        renderMain();
      }
    }
    requestAnimationFrame(chunk);
  };

  if (_contentSearchIndex) run();
  else {
    setTimeout(run, 0);
  }
}

function _highlightSearchTerms(escaped, terms) {
  let out = escaped;
  terms.forEach(t => {
    const et = escHtml(t);
    if (!et) return;
    const re = new RegExp(et.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
    out = out.replace(re, '<mark>$&</mark>');
  });
  return out;
}

function _searchSnippet(text, terms) {
  const raw = (text || '').replace(/\s+/g, ' ').trim();
  if (!raw) return '';
  const lower = raw.toLowerCase();
  let pos = -1;
  for (let i = 0; i < terms.length; i++) {
    const p = lower.indexOf(terms[i]);
    if (p !== -1 && (pos === -1 || p < pos)) pos = p;
  }
  const start = Math.max(0, pos - 50);
  const slice = raw.slice(start, start + 170);
  const tail = start + 170 < raw.length ? '…' : '';
  if (pos === -1) return escHtml(slice) + tail;
  return _highlightSearchTerms(escHtml(slice), terms) + tail;
}

function openSearchResult(qId) {
  dismissMobileSidebar();
  clearQuestionSearch();
  const item = appData.content.find(c => c.id === qId);
  if (!item) return;
  if (item.type === 'note') {
    const topic = appData.topics.find(t => t.id === item.topicId);
    if (topic) {
      selectedClass = topic.classId;
      selectedSubject = topic.subjectId;
      selectedTopic = item.topicId;
    }
    currentView = 'content';
    jumpToNote(qId);
  } else {
    jumpToQuestion(qId);
  }
}

function loadMoreSearchResults() {
  if (!searchResults || !searchResults.length) return;
  searchResultShown = Math.min(searchResultShown + SEARCH_PAGE_SIZE, searchResults.length);
  renderMain();
}

function renderSearchView(el) {
  if (searchResults === null) {
    el.innerHTML = `<div class="fade-in">
      <div class="section-header"><h1>🔍 Search</h1></div>
      <p class="search-status"><span class="search-spinner"></span>Searching “${escHtml(searchQuery)}”…</p>
    </div>`;
    return;
  }

  if (!searchResults.length) {
    el.innerHTML = `<div class="fade-in">
      <div class="section-header"><h1>🔍 Search</h1></div>
      <div class="empty-state">
        <div class="empty-icon">🔍</div>
        <h3>No notes or questions found</h3>
        <p>Try fewer words, check spelling, or use quotes for an exact phrase — e.g. <em>latent heat</em> or <em>"boiling point"</em></p>
      </div>
    </div>`;
    return;
  }

  const indexById = new Map(buildContentSearchIndex().map(e => [e.id, e]));
  const slice = searchResults.slice(0, searchResultShown);
  const typeIcons = { note: '📝', mcq: '🔘', true_false: '✅', fill_blank: '✍️', match: '🔗', short_answer: '📋' };

  const rows = slice.map(id => {
    const entry = indexById.get(id);
    const q = appData.content.find(c => c.id === id);
    if (!entry || !q) return '';
    const topic = appData.topics.find(t => t.id === q.topicId);
    const subject = topic ? appData.subjects.find(s => s.id === topic.subjectId) : null;
    const typeLabel = entry.isNote ? 'Note' : (SEARCH_TYPE_LABELS[q.type] || q.type);
    const diagram = !entry.isNote && isDiagramMcq(q) ? '<span class="search-type-chip">🖼️ Diagram</span>' : '';
    return `<button type="button" class="search-result-item" onclick="openSearchResult('${q.id}')">
      <div class="search-result-meta">
        <span>${subject ? subject.icon + ' ' + escHtml(subject.name) : 'Content'}</span>
        <span>·</span>
        <span>${topic ? escHtml(topic.name) : ''}</span>
        <span class="search-type-chip">${typeIcons[entry.isNote ? 'note' : q.type] || ''} ${typeLabel}</span>
        ${diagram}
      </div>
      <div class="search-result-text">${_searchSnippet(entry.preview, searchActiveTerms)}</div>
    </button>`;
  }).join('');

  const more = searchResultShown < searchResults.length
    ? `<div class="search-load-more"><button class="btn btn-outline" onclick="loadMoreSearchResults()">Load more (${searchResults.length - searchResultShown} remaining)</button></div>`
    : '';

  el.innerHTML = `<div class="fade-in">
    <div class="section-header"><h1>🔍 Search</h1></div>
    <p class="search-hint">${searchResults.length} result${searchResults.length === 1 ? '' : 's'} · notes &amp; questions · all words must match · tap to open in its chapter</p>
    <div class="search-results">${rows}</div>
    ${more}
  </div>`;
}

// ============================================================
// UTILS
// ============================================================
function escHtml(str) { if(!str) return ''; return str.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/\n/g,'<br>'); }
function openModal(id) { document.getElementById(id).classList.add('show'); }
function closeModal(id) { document.getElementById(id).classList.remove('show'); }
function isMobileSidebar() {
  return window.matchMedia('(max-width: 768px)').matches;
}

function loadSidebarState() {
  try { sidebarCollapsed = localStorage.getItem('studyhub_sidebar_collapsed') === '1'; } catch (e) {}
}

function saveSidebarState() {
  try { localStorage.setItem('studyhub_sidebar_collapsed', sidebarCollapsed ? '1' : '0'); } catch (e) {}
}

function applySidebarLayout() {
  const container = document.getElementById('app-container');
  const sidebar = document.getElementById('sidebar');
  const bd = document.getElementById('sidebar-backdrop');
  const btn = document.getElementById('btn-sidebar');
  if (!container || !sidebar) return;

  if (isMobileSidebar()) {
    container.classList.remove('sidebar-collapsed');
    if (!sidebar.classList.contains('show') && bd) bd.classList.remove('show');
    if (btn) btn.title = sidebar.classList.contains('show') ? 'Close navigation' : 'Open navigation';
  } else {
    sidebar.classList.remove('show');
    if (bd) bd.classList.remove('show');
    container.classList.toggle('sidebar-collapsed', sidebarCollapsed);
    if (btn) btn.title = sidebarCollapsed ? 'Show navigation panel' : 'Hide navigation panel';
  }
}

function dismissMobileSidebar() {
  if (!isMobileSidebar()) return;
  document.getElementById('sidebar').classList.remove('show');
  const bd = document.getElementById('sidebar-backdrop');
  if (bd) bd.classList.remove('show');
  applySidebarLayout();
}

function closeSidebar() {
  if (isMobileSidebar()) {
    dismissMobileSidebar();
  } else {
    sidebarCollapsed = true;
    saveSidebarState();
    applySidebarLayout();
  }
}

function toggleSidebar() {
  const sidebar = document.getElementById('sidebar');
  const bd = document.getElementById('sidebar-backdrop');
  if (isMobileSidebar()) {
    const open = sidebar.classList.toggle('show');
    if (bd) bd.classList.toggle('show', open);
  } else {
    sidebarCollapsed = !sidebarCollapsed;
    saveSidebarState();
  }
  applySidebarLayout();
}

// ============================================================
// EXPORT / IMPORT
// ============================================================
function buildSyncPayload() {
  return {
    _studyhub: true,
    _version: DATA_VERSION,
    _exportedAt: new Date().toISOString(),
    _deviceId: getDeviceId(),
    _stats: {
      classes: appData.classes.length,
      subjects: appData.subjects.length,
      topics: appData.topics.length,
      content: appData.content.length
    },
    classes: appData.classes,
    subjects: appData.subjects,
    topics: appData.topics,
    content: appData.content,
    deletedContentIds: appData.deletedContentIds || [],
    editedContentIds: appData.editedContentIds || [],
    progress: studyProgress,
    bookmarks: [...studyBookmarks],
    activity: studyActivity,
    revisions: studyRevisions,
    exams: studyExams,
    timetable: studyTimetable,
    focusLog: studyFocusLog,
    annotations: studyAnnotations,
    boards: studyBoards,
    questionRatings: questionRatings
  };
}

/** Lightweight payload for GitHub sync (avoids 1 MB API limit). */
function buildCloudSyncPayload() {
  const syncIds = new Set(
    appData.content.filter(c => isUserCreatedContentId(c.id)).map(c => c.id)
  );
  (appData.editedContentIds || []).forEach(id => syncIds.add(id));
  const deltaContent = appData.content.filter(c => syncIds.has(c.id));
  return {
    _studyhub: true,
    _syncMode: 'delta',
    _version: DATA_VERSION,
    _exportedAt: new Date().toISOString(),
    _deviceId: getDeviceId(),
    _stats: {
      contentDelta: deltaContent.length,
      ratingCount: Object.keys(questionRatings).length
    },
    classes: appData.classes,
    subjects: appData.subjects,
    topics: appData.topics,
    content: deltaContent,
    deletedContentIds: appData.deletedContentIds || [],
    editedContentIds: appData.editedContentIds || [],
    progress: studyProgress,
    bookmarks: [...studyBookmarks],
    activity: studyActivity,
    revisions: studyRevisions,
    exams: studyExams,
    timetable: studyTimetable,
    focusLog: studyFocusLog,
    annotations: studyAnnotations,
    boards: studyBoards,
    questionRatings: questionRatings
  };
}

function exportData() {
  const exportObj = buildSyncPayload();
  const json = JSON.stringify(exportObj, null, 2);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  const date = new Date().toISOString().slice(0,10);
  a.download = `studyhub-backup-${date}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  showToast('success', '📥 Backup downloaded! (' + appData.content.length + ' items)');
}

let pendingImport = null;

function importData(event) {
  const file = event.target.files[0];
  if (!file) return;
  event.target.value = ''; // reset so same file can be re-selected
  const reader = new FileReader();
  reader.onload = function(e) {
    try {
      const data = JSON.parse(e.target.result);
      // Validate structure
      if (!data.content || !Array.isArray(data.content)) {
        showToast('error', '❌ Invalid file — missing "content" array.');
        return;
      }
      if (!data.topics || !data.subjects || !data.classes) {
        showToast('error', '❌ Invalid file — missing classes/subjects/topics.');
        return;
      }
      pendingImport = data;
      showImportPreview(file.name, data);
      openModal('modal-import');
    } catch (err) {
      showToast('error', '❌ Could not parse file: ' + err.message);
    }
  };
  reader.readAsText(file);
}

function showImportPreview(filename, data) {
  document.getElementById('import-filename').textContent = '📄 File: ' + filename;
  const cur = appData;
  const imp = data;

  // Count types in imported
  const impTypes = {};
  imp.content.forEach(c => impTypes[c.type] = (impTypes[c.type]||0)+1);
  const curTypes = {};
  cur.content.forEach(c => curTypes[c.type] = (curTypes[c.type]||0)+1);

  document.getElementById('import-preview').innerHTML = `
    <div class="import-col">
      <h4>📊 Current Data</h4>
      <div class="ip-row"><span>Classes</span><span>${cur.classes.length}</span></div>
      <div class="ip-row"><span>Subjects</span><span>${cur.subjects.length}</span></div>
      <div class="ip-row"><span>Topics</span><span>${cur.topics.length}</span></div>
      <div class="ip-row"><span>Total Items</span><span>${cur.content.length}</span></div>
      <div class="ip-row"><span>📝 Notes</span><span>${curTypes.note||0}</span></div>
      <div class="ip-row"><span>❓ Questions</span><span>${cur.content.length-(curTypes.note||0)}</span></div>
    </div>
    <div class="import-col">
      <h4>📦 Imported File</h4>
      <div class="ip-row"><span>Classes</span><span>${imp.classes.length}</span></div>
      <div class="ip-row"><span>Subjects</span><span>${imp.subjects.length}</span></div>
      <div class="ip-row"><span>Topics</span><span>${imp.topics.length}</span></div>
      <div class="ip-row"><span>Total Items</span><span>${imp.content.length}</span></div>
      <div class="ip-row"><span>📝 Notes</span><span>${impTypes.note||0}</span></div>
      <div class="ip-row"><span>❓ Questions</span><span>${imp.content.length-(impTypes.note||0)}</span></div>
    </div>
  `;
}

function applyImportedData(imp, mode, options) {
  options = options || {};
  window._suppressSyncDirty = true;
  let result;
  if (mode === 'replace') {
    appData.classes = imp.classes;
    appData.subjects = imp.subjects;
    appData.topics = imp.topics;
    appData.content = imp.content;
    appData.deletedContentIds = imp.deletedContentIds || [];
    if (imp.progress && typeof imp.progress === 'object') { studyProgress = imp.progress; saveProgress(); }
    if (Array.isArray(imp.bookmarks)) { studyBookmarks = new Set(imp.bookmarks); saveBookmarks(); }
    if (imp.activity && typeof imp.activity === 'object') { studyActivity = imp.activity; saveActivity(); }
    if (imp.revisions && typeof imp.revisions === 'object') { studyRevisions = imp.revisions; saveRevisions(); }
    if (Array.isArray(imp.exams)) { studyExams = imp.exams; saveExams(); }
    if (Array.isArray(imp.timetable)) { studyTimetable = imp.timetable; saveTimetable(); }
    if (imp.focusLog && typeof imp.focusLog === 'object') { studyFocusLog = imp.focusLog; saveFocusLog(); }
    if (imp.annotations && typeof imp.annotations === 'object') { studyAnnotations = imp.annotations; saveAnnotations(); }
    if (imp.boards) wbReplace(imp.boards);
    mergeQuestionRatings(imp.questionRatings);
    if (Array.isArray(imp.editedContentIds)) appData.editedContentIds = imp.editedContentIds.slice();
    saveData({ skipSync: true });
    if (!options.silent) showToast('success', '🔄 Data replaced! ' + appData.content.length + ' items loaded.');
    result = { added: imp.content.length, mode: 'replace' };
  } else {
  const existingClassIds = new Set(appData.classes.map(c => c.id));
  imp.classes.forEach(c => { if (!existingClassIds.has(c.id)) appData.classes.push(c); });

  const existingSubIds = new Set(appData.subjects.map(s => s.id));
  imp.subjects.forEach(s => { if (!existingSubIds.has(s.id)) appData.subjects.push(s); });

  const existingTopicIds = new Set(appData.topics.map(t => t.id));
  imp.topics.forEach(t => { if (!existingTopicIds.has(t.id)) appData.topics.push(t); });

  const existingContentIds = new Set(appData.content.map(c => c.id));
  let added = 0;
  let updated = 0;
  imp.content.forEach(c => {
    if (!existingContentIds.has(c.id)) {
      appData.content.push(c);
      existingContentIds.add(c.id);
      added++;
      return;
    }
    if (options.mergeUpdates) {
      const idx = appData.content.findIndex(x => x.id === c.id);
      if (idx >= 0) {
        appData.content[idx] = JSON.parse(JSON.stringify(c));
        updated++;
      }
    }
  });
  const del = new Set(appData.deletedContentIds || []);
  (imp.deletedContentIds || []).forEach(function (id) { del.add(id); });
  appData.deletedContentIds = Array.from(del);
  if (imp.progress && typeof imp.progress === 'object') {
    studyProgress = Object.assign({}, imp.progress, studyProgress);
    saveProgress();
  }
  if (Array.isArray(imp.bookmarks)) {
    imp.bookmarks.forEach(id => studyBookmarks.add(id));
    saveBookmarks();
  }
  if (imp.revisions && typeof imp.revisions === 'object') {
    Object.entries(imp.revisions).forEach(([id, r]) => {
      const mine = studyRevisions[id];
      if (!mine || (r.count || 0) > (mine.count || 0)) studyRevisions[id] = r;
    });
    saveRevisions();
  }
  if (Array.isArray(imp.exams)) {
    const have = new Set(studyExams.map(x => x.id));
    imp.exams.forEach(x => {
      if (x && x.id && !have.has(x.id)) studyExams.push(x);
      else if (x && x.deleted) (studyExams.find(e => e.id === x.id) || {}).deleted = true;
    });
    saveExams();
  }
  if (Array.isArray(imp.timetable)) {
    const have = new Set(studyTimetable.map(x => x.id));
    imp.timetable.forEach(x => {
      if (x && x.id && !have.has(x.id)) studyTimetable.push(x);
      else if (x && x.deleted) (studyTimetable.find(e => e.id === x.id) || {}).deleted = true;
    });
    saveTimetable();
  }
  if (imp.focusLog && typeof imp.focusLog === 'object') {
    Object.entries(imp.focusLog).forEach(([d, e]) => { if (!studyFocusLog[d] || (e.mins || 0) > (studyFocusLog[d].mins || 0)) studyFocusLog[d] = e; });
    saveFocusLog();
  }
  if (imp.boards) wbMerge(imp.boards);
  if (imp.annotations && typeof imp.annotations === 'object') {
    Object.entries(imp.annotations).forEach(([id, a]) => {
      studyAnnotations[id] = _mergeAnnot(_annot(id), a);
    });
    saveAnnotations();
  }
  if (imp.activity && typeof imp.activity === 'object') {
    studyActivity = Object.assign({}, imp.activity, studyActivity);
    saveActivity();
  }
  mergeQuestionRatings(imp.questionRatings);
  if (Array.isArray(imp.editedContentIds)) {
    const eds = new Set(appData.editedContentIds || []);
    imp.editedContentIds.forEach(id => eds.add(id));
    appData.editedContentIds = Array.from(eds);
  }
  saveData({ skipSync: true });
  if (!options.silent) {
    const msg = updated
      ? '🔀 Merged! ' + added + ' new, ' + updated + ' updated. Total: ' + appData.content.length
      : '🔀 Merged! ' + added + ' new items added. Total: ' + appData.content.length;
    showToast('success', msg);
  }
  result = { added, updated, mode: 'merge' };
  }
  invalidateQuestionSearchIndex();
  scheduleQuestionSearchIndexBuild();
  window._suppressSyncDirty = false;
  return result;
}

function confirmImport() {
  if (!pendingImport) return;
  const mode = document.querySelector('input[name="import-mode"]:checked').value;
  applyImportedData(pendingImport, mode);
  pendingImport = null;
  closeModal('modal-import');
  render();
}

// ============================================================
// TOAST
// ============================================================
function showToast(type, message) {
  const t = document.getElementById('toast');
  t.className = 'toast toast-' + type + ' show';
  t.textContent = message;
  clearTimeout(t._timer);
  t._timer = setTimeout(() => { t.classList.remove('show'); }, 3500);
}

// ============================================================
// PWA (offline on iPad / served over http)
// ============================================================
let _appUpdatePending = false;
let _appUpdateRemote = null;
let _appUpdateChecking = false;
let _appUpdateNotified = false;
let _userRequestedSwUpdate = false;

function getAppBuild() {
  return window.__STUDYHUB_BUILD || '?';
}

function parseBuildNum(v) {
  const n = parseInt(String(v || '').replace(/\D/g, ''), 10);
  return isNaN(n) ? 0 : n;
}

function isAppUpdateAvailable() {
  const current = getAppBuild();
  if (_appUpdatePending) return true;
  if (!_appUpdateRemote) return false;
  return parseBuildNum(_appUpdateRemote) > parseBuildNum(current);
}

function getUpdateNoticeText() {
  const current = getAppBuild();
  if (_appUpdateRemote && parseBuildNum(_appUpdateRemote) > parseBuildNum(current)) {
    return '🔄 v' + _appUpdateRemote + ' is available (you have v' + current + ')';
  }
  return '🔄 New version ready — tap to update';
}

function notifyAppUpdateIfNeeded() {
  if (!isAppUpdateAvailable() || _appUpdateNotified) return;
  _appUpdateNotified = true;
  showToast('info', '🔄 New version available — tap Update in the header.');
}

function updateAppBadge() {
  const btn = document.getElementById('btn-update');
  const dot = document.getElementById('update-dot');
  const notice = document.getElementById('update-notice');
  const noticeText = document.getElementById('update-notice-text');
  const pending = isAppUpdateAvailable();
  if (dot) dot.hidden = !pending;
  if (btn) btn.classList.toggle('sync-attention', pending);
  if (notice) notice.hidden = !pending;
  if (noticeText && pending) noticeText.textContent = getUpdateNoticeText();
  if (pending) notifyAppUpdateIfNeeded();
}

function populateUpdateModal() {
  const current = getAppBuild();
  const curEl = document.getElementById('update-current');
  const remoteEl = document.getElementById('update-remote');
  const statusEl = document.getElementById('update-status-line');
  const nowBtn = document.getElementById('btn-update-now');
  if (curEl) curEl.textContent = 'v' + current;
  if (remoteEl) {
    remoteEl.textContent = _appUpdateRemote ? ('v' + _appUpdateRemote) : '—';
  }
  if (statusEl) {
    if (_appUpdateChecking) statusEl.textContent = 'Checking for updates…';
    else if (isAppUpdateAvailable()) {
      statusEl.textContent = '✨ v' + _appUpdateRemote + ' is online — you have v' + current + '. Tap Update now.';
    } else if (_appUpdateRemote && _appUpdateRemote === current) {
      statusEl.textContent = '✅ You already have the latest version (v' + current + ').';
    } else if (_appUpdateRemote) {
      statusEl.textContent = '✅ Your version (v' + current + ') is newer than online (v' + _appUpdateRemote + ').';
    } else {
      statusEl.textContent = 'Could not check online — tap Refresh app to clear cache and reload.';
    }
  }
  if (nowBtn) {
    nowBtn.disabled = false;
    nowBtn.textContent = isAppUpdateAvailable() ? '🔄 Update now' : '🔄 Refresh app';
  }
}

function openUpdateModal() {
  populateUpdateModal();
  openModal('modal-update');
  checkForAppUpdate(true);
}

async function fetchRemoteAppBuild() {
  const bust = '?_=' + Date.now();
  try {
    const vRes = await fetch('./version.json' + bust, { cache: 'no-store' });
    if (vRes.ok) {
      const data = await vRes.json();
      if (data && data.build) return String(data.build);
    }
  } catch (e) { /* fall through to index.html */ }
  const res = await fetch('./index.html' + bust, { cache: 'no-store' });
  if (!res.ok) throw new Error('Could not reach server');
  const text = await res.text();
  const m = text.match(/var BUILD = ['"](\d+)['"]/);
  return m ? m[1] : null;
}

async function checkForAppUpdate(silent) {
  if (_appUpdateChecking) return;
  _appUpdateChecking = true;
  populateUpdateModal();
  try {
    _appUpdateRemote = await fetchRemoteAppBuild();
    updateAppBadge();
    populateUpdateModal();
    if (!silent && isAppUpdateAvailable()) {
      showToast('info', '🔄 New version available — tap Update now.');
    } else if (!silent && _appUpdateRemote) {
      showToast('success', '✅ You have the latest version.');
    }
  } catch (e) {
    populateUpdateModal();
    if (!silent) showToast('error', 'Could not check for updates. Try Update now to refresh.');
  } finally {
    _appUpdateChecking = false;
    populateUpdateModal();
  }
}

async function runAppUpdate() {
  const btn = document.getElementById('btn-update-now');
  if (btn) { btn.disabled = true; btn.textContent = 'Updating…'; }
  showToast('info', 'Getting the latest StudyHub…');
  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg && reg.waiting) {
        _userRequestedSwUpdate = true;
        reg.waiting.postMessage({ type: 'SKIP_WAITING' });
        return;
      }
    }
    if ('caches' in window) {
      const keys = await caches.keys();
      // keep studyhub-media-* so downloaded offline diagrams survive updates
      await Promise.all(keys.filter(k => k.indexOf('studyhub-media') !== 0).map(k => caches.delete(k)));
    }
    if ('serviceWorker' in navigator) {
      const regs = await navigator.serviceWorker.getRegistrations();
      await Promise.all(regs.map(r => r.unregister()));
    }
    location.reload();
  } catch (e) {
    showToast('error', 'Update failed: ' + e.message);
    if (btn) { btn.disabled = false; btn.textContent = '🔄 Update now'; }
  }
}

// ============================================================
// OFFLINE MANAGER
// ============================================================
// Notes, questions, mind maps and cheat sheets ship inside the JS bundles,
// which the service worker pre-caches on install — so the app shell works
// offline automatically. The only content fetched on demand is the diagram
// images; this tab lets students download them all up front and verify
// everything is ready before going offline.
const OFFLINE_MEDIA_CACHE = 'studyhub-media-v1';
let _offlineDownloading = false;
let _offlineCancelRequested = false;

function collectOfflineImageUrls() {
  let urls = [];
  try {
    const blob = JSON.stringify((appData && appData.content) || []);
    urls = blob.match(/images\/[A-Za-z0-9_.\/-]+\.(?:jpe?g|png|gif|svg|webp)/g) || [];
  } catch (e) {}
  return Array.from(new Set(urls));
}

async function getOfflineMediaStatus() {
  const all = collectOfflineImageUrls();
  let cached = 0;
  if ('caches' in window) {
    try {
      const cache = await caches.open(OFFLINE_MEDIA_CACHE);
      const keys = await cache.keys();
      const have = new Set(keys.map(r => new URL(r.url).pathname));
      cached = all.filter(u => have.has(new URL(u, location.href).pathname)).length;
    } catch (e) {}
  }
  return { total: all.length, cached };
}

async function isAppShellCached() {
  if (!('caches' in window)) return false;
  const need = ['./index.html', './app.js', './styles.css', './data-core.js'];
  for (const u of need) {
    let hit = null;
    try { hit = await caches.match(u, { ignoreSearch: true }); } catch (e) {}
    if (!hit) return false;
  }
  return true;
}

function renderOfflineView(el) {
  const online = navigator.onLine;
  el.innerHTML = `
    <div class="fade-in">
      <div class="section-header"><h1>📡 Offline Mode</h1></div>
      <p class="lead">Study without internet — notes, practice questions, mind maps, cheat sheets, quizzes and mock tests all work offline once downloaded. Your progress is always saved on this device.</p>

      <div class="offline-status-grid">
        <div class="offline-stat">
          <span class="offline-stat-label">Connection</span>
          <strong id="off-conn" class="${online ? 'off-ok' : 'off-warn'}">${online ? '🟢 Online' : '🔴 Offline'}</strong>
        </div>
        <div class="offline-stat">
          <span class="offline-stat-label">App &amp; study content</span>
          <strong id="off-shell">Checking…</strong>
        </div>
        <div class="offline-stat">
          <span class="offline-stat-label">Diagram images</span>
          <strong id="off-media">Checking…</strong>
        </div>
        <div class="offline-stat">
          <span class="offline-stat-label">Storage used</span>
          <strong id="off-storage">Checking…</strong>
        </div>
      </div>

      <div class="offline-card">
        <h3>⬇️ Download everything for offline</h3>
        <p>Notes and questions are already bundled with the app. Tap below to also save all textbook diagrams and figure-based NEET questions to this device.</p>
        <div class="offline-progress" id="off-progress-wrap" hidden>
          <div class="offline-progress-bar"><div class="offline-progress-fill" id="off-progress-fill"></div></div>
          <span class="offline-progress-text" id="off-progress-text"></span>
        </div>
        <div class="btn-group" style="margin-top:14px">
          <button class="btn btn-primary" id="off-btn-download" onclick="downloadOfflineMedia()">⬇️ Download all diagrams</button>
          <button class="btn btn-outline" id="off-btn-cancel" onclick="_offlineCancelRequested=true" hidden>✋ Stop</button>
          <button class="btn btn-outline" onclick="refreshOfflineStatus()">🔄 Re-check status</button>
          <button class="btn btn-outline" id="off-btn-clear" onclick="clearOfflineMedia()">🗑️ Remove downloads</button>
        </div>
        <p class="offline-note" id="off-persist-line"></p>
      </div>

      <div class="offline-card">
        <h3>✅ What works offline</h3>
        <ul class="offline-list">
          <li>📝 All chapter notes, advance reading, teacher &amp; exam tips</li>
          <li>❓ Practice quizzes, NEET question banks, mistakes &amp; spaced revision</li>
          <li>🧠 Mind maps, ⚡ cheat sheets and 🔤 one-word cards</li>
          <li>📝 NTA-style mock tests with timer and result analysis</li>
          <li>🖼️ Diagram questions — after downloading images above</li>
          <li>💾 Bookmarks, star ratings and progress (saved on this device)</li>
        </ul>
        <p class="offline-note">Needs internet: ☁️ GitHub cloud sync, 🔄 app updates, and the first-time download itself. Tip: install StudyHub from your browser menu (“Add to Home Screen”) for the best offline experience.</p>
      </div>
    </div>`;
  refreshOfflineStatus();
}

async function refreshOfflineStatus() {
  const connEl = document.getElementById('off-conn');
  if (connEl) {
    connEl.textContent = navigator.onLine ? '🟢 Online' : '🔴 Offline';
    connEl.className = navigator.onLine ? 'off-ok' : 'off-warn';
  }
  const shellEl = document.getElementById('off-shell');
  if (shellEl) {
    const swActive = 'serviceWorker' in navigator && !!navigator.serviceWorker.controller;
    const cached = await isAppShellCached();
    if (cached) { shellEl.textContent = '✅ Saved for offline'; shellEl.className = 'off-ok'; }
    else if (swActive) { shellEl.textContent = '⏳ Saving in background…'; shellEl.className = ''; }
    else { shellEl.textContent = '⚠️ Reload once while online'; shellEl.className = 'off-warn'; }
  }
  const mediaEl = document.getElementById('off-media');
  if (mediaEl) {
    const s = await getOfflineMediaStatus();
    if (!s.total) { mediaEl.textContent = '—'; }
    else if (s.cached >= s.total) { mediaEl.textContent = `✅ All ${s.total} saved`; mediaEl.className = 'off-ok'; }
    else { mediaEl.textContent = `${s.cached} / ${s.total} saved`; mediaEl.className = s.cached ? '' : 'off-warn'; }
    const dlBtn = document.getElementById('off-btn-download');
    if (dlBtn && !_offlineDownloading) {
      dlBtn.textContent = s.cached >= s.total && s.total ? '✅ All diagrams saved' : (s.cached ? `⬇️ Download remaining ${s.total - s.cached}` : '⬇️ Download all diagrams');
      dlBtn.disabled = s.total > 0 && s.cached >= s.total;
    }
    const clearBtn = document.getElementById('off-btn-clear');
    if (clearBtn) clearBtn.hidden = !s.cached;
  }
  const storEl = document.getElementById('off-storage');
  if (storEl) {
    try {
      const est = await navigator.storage.estimate();
      const used = est.usage || 0;
      const mb = used / (1024 * 1024);
      storEl.textContent = mb >= 1024 ? (mb / 1024).toFixed(1) + ' GB' : mb.toFixed(1) + ' MB';
    } catch (e) { storEl.textContent = '—'; }
  }
  const persistLine = document.getElementById('off-persist-line');
  if (persistLine && navigator.storage && navigator.storage.persisted) {
    try {
      const p = await navigator.storage.persisted();
      persistLine.textContent = p
        ? '🔒 Storage is protected — the browser will not auto-delete your downloads.'
        : 'ℹ️ Downloads are kept by the browser; they are protected automatically when you download.';
    } catch (e) { persistLine.textContent = ''; }
  }
}

async function downloadOfflineMedia() {
  if (_offlineDownloading) return;
  if (!('caches' in window)) { showToast('error', 'This browser does not support offline storage.'); return; }
  if (!navigator.onLine) { showToast('error', 'You are offline — connect to the internet to download.'); return; }
  _offlineDownloading = true;
  _offlineCancelRequested = false;

  // Ask the browser to protect our storage from automatic eviction.
  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) {}

  const dlBtn = document.getElementById('off-btn-download');
  const cancelBtn = document.getElementById('off-btn-cancel');
  const wrap = document.getElementById('off-progress-wrap');
  const fill = document.getElementById('off-progress-fill');
  const text = document.getElementById('off-progress-text');
  if (dlBtn) { dlBtn.disabled = true; dlBtn.textContent = 'Downloading…'; }
  if (cancelBtn) cancelBtn.hidden = false;
  if (wrap) wrap.hidden = false;

  try {
    const cache = await caches.open(OFFLINE_MEDIA_CACHE);
    const keys = await cache.keys();
    const have = new Set(keys.map(r => new URL(r.url).pathname));
    const pending = collectOfflineImageUrls().filter(u => !have.has(new URL(u, location.href).pathname));
    const total = pending.length;
    let done = 0, failed = 0;

    if (!total) {
      showToast('success', '✅ All diagrams are already saved for offline.');
      return;
    }

    const updateBar = () => {
      const pct = total ? Math.round(((done + failed) / total) * 100) : 100;
      if (fill) fill.style.width = pct + '%';
      if (text) text.textContent = `${done + failed} / ${total} images${failed ? ` (${failed} failed)` : ''}`;
    };
    updateBar();

    const queue = pending.slice();
    async function worker() {
      while (queue.length && !_offlineCancelRequested) {
        const u = queue.shift();
        try {
          const res = await fetch(u);
          if (res && res.ok) { await cache.put(u, res); done++; }
          else failed++;
        } catch (e) { failed++; }
        updateBar();
      }
    }
    await Promise.all([worker(), worker(), worker(), worker(), worker()]);

    if (_offlineCancelRequested) {
      showToast('info', `⏸️ Stopped — ${done} image${done === 1 ? '' : 's'} saved so far. Resume any time.`);
    } else if (failed) {
      showToast('error', `Saved ${done} images, ${failed} failed. Tap download again to retry.`);
    } else {
      showToast('success', `✅ ${done} diagrams saved — StudyHub is now fully offline-ready!`);
    }
  } catch (e) {
    showToast('error', 'Download failed: ' + e.message);
  } finally {
    _offlineDownloading = false;
    _offlineCancelRequested = false;
    if (cancelBtn) cancelBtn.hidden = true;
    if (dlBtn) dlBtn.disabled = false;
    refreshOfflineStatus();
  }
}

async function clearOfflineMedia() {
  if (!confirm('Remove all downloaded diagram images from this device? Notes and questions stay available; diagrams will need internet again.')) return;
  try {
    await caches.delete(OFFLINE_MEDIA_CACHE);
    showToast('success', 'Downloaded diagrams removed.');
  } catch (e) {
    showToast('error', 'Could not remove downloads: ' + e.message);
  }
  refreshOfflineStatus();
}

function handleConnectivityChange() {
  renderSidebar();
  if (currentView === 'offline') refreshOfflineStatus();
  showToast(navigator.onLine ? 'success' : 'info',
    navigator.onLine ? '🟢 Back online.' : '🔴 You are offline — StudyHub keeps working from saved content.');
}

function registerServiceWorker() {
  if (!('serviceWorker' in navigator)) return;
  if (location.protocol === 'file:') return;
  var reloaded = false;
  navigator.serviceWorker.addEventListener('controllerchange', function () {
    if (!_userRequestedSwUpdate) return;
    if (reloaded) return;
    reloaded = true;
    location.reload();
  });
  navigator.serviceWorker.register('sw.js?v=' + (window.__STUDYHUB_BUILD || '49')).then(function (reg) {
    if (reg.waiting && navigator.serviceWorker.controller) {
      _appUpdatePending = true;
      updateAppBadge();
    }
    reg.addEventListener('updatefound', function () {
      var worker = reg.installing;
      if (!worker) return;
      worker.addEventListener('statechange', function () {
        if (worker.state === 'installed' && navigator.serviceWorker.controller) {
          _appUpdatePending = true;
          updateAppBadge();
        }
      });
    });
    reg.update();
  }).catch(function (err) {
    console.warn('[StudyHub] Service worker registration failed:', err);
  });
}

// ============================================================
// INIT
// ============================================================
function initApp() {
  // The canonical dataset lives in the bundled JS modules (data-core.js +
  // the per-subject arrays), merged into DEFAULT_DATA by loadData(). We do
  // NOT seed from data/studyhub_db.json on the web any more: that file is a
  // local/desktop save artifact and a stale copy used to pin the version and
  // inject phantom subjects. Building straight from DEFAULT_DATA is correct
  // and always current.
  loadData();
  loadProgress();
  loadQuestionRatings();
  loadSidebarState();
  loadChapterViewMode();
  scheduleQuestionSearchIndexBuild();
  appReady = true;
  render();
  applySidebarLayout();
  try { document.documentElement.classList.remove('studyhub-booting'); } catch (e) {}
  if (pendingNavigation) {
    const pending = pendingNavigation;
    pendingNavigation = null;
    navigateTo(pending.view, pending.id);
  }
  _focusResume(); // a focus run survives a reload
  setupPersistenceGuards();
  registerServiceWorker();
  setTimeout(function () { checkForAppUpdate(true); }, 2500);
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState !== 'visible') return;
    checkForAppUpdate(true);
  });
  if (typeof setupGithubSync === 'function') setupGithubSync();
  window.addEventListener('online', handleConnectivityChange);
  window.addEventListener('offline', handleConnectivityChange);
  window.addEventListener('resize', applySidebarLayout);
  document.addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
      e.preventDefault();
      focusQuestionSearch();
      return;
    }
    handleContentPagerKeys(e);
  });
}
