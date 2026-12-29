import { defaultSettings, type BuilderSettings, type FieldConfig } from "./ImageBuilder";
import { isObject, readPrompt, toSheet, uniqueNames, type PromptRecord } from "./prompts";

export type Library = {
  prompts: PromptRecord[];
  topics: string[];
  samplePrompts: PromptRecord[];
  sampleTopics: string[];
  settings: BuilderSettings;
  unsynced: boolean;
  revision: number;
};

export const emptyLibrary: Library = {
  prompts: [], topics: [], samplePrompts: [], sampleTopics: [], settings: defaultSettings, unsynced: false, revision: 0,
};

export function getPreference(key: string) {
  try { return localStorage.getItem("prompt-manager-" + key); }
  catch { return null; }
}

export function setPreference(key: string, value: string | null) {
  try {
    if (value === null) localStorage.removeItem("prompt-manager-" + key);
    else localStorage.setItem("prompt-manager-" + key, value);
    return true;
  } catch { return false; }
}

export function parseArchive(source: unknown) {
  const payload = Array.isArray(source) ? { prompts: source } : source;
  if (!isObject(payload) || !Array.isArray(payload.prompts)) throw Error("Không tìm thấy thư viện prompt trong tệp.");
  const ids = new Set<number>();
  const prompts = payload.prompts.map(item => {
    const prompt = readPrompt(item);
    while (ids.has(prompt.id)) prompt.id = prompt.id === Number.MAX_SAFE_INTEGER ? Date.now() : prompt.id + 1;
    ids.add(prompt.id);
    return prompt;
  });
  const sampleIds = new Set<number>();
  const samplePrompts = Array.isArray(payload.samplePrompts) ? payload.samplePrompts.map(item => {
    const prompt = readPrompt(item);
    while (sampleIds.has(prompt.id)) prompt.id = prompt.id === Number.MAX_SAFE_INTEGER ? Date.now() : prompt.id + 1;
    sampleIds.add(prompt.id);
    return prompt;
  }) : [];
  const topics = Array.isArray(payload.topics) ? uniqueNames(payload.topics.filter(v => typeof v === "string")) : [];
  const sampleTopics = Array.isArray(payload.sampleTopics) ? uniqueNames(payload.sampleTopics.filter(v => typeof v === "string")) : [];
  return { prompts, topics, samplePrompts, sampleTopics };
}

// Keep the previous localStorage archive intact. Subsequent writes can include many images.
let database: Promise<IDBDatabase> | undefined;
function openStore() {
  if (!database) {
    database = new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open("prompt-manager-library", 1);
      request.onupgradeneeded = () => request.result.createObjectStore("library");
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }
  return database;
}

export async function readLibrary(): Promise<Library> {
  const db = await openStore();
  const saved = await new Promise<Library | undefined>((resolve, reject) => {
    const request = db.transaction("library").objectStore("library").get("current");
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  if (saved) return {
    ...emptyLibrary,
    ...saved,
    prompts: (saved.prompts || []).map(readPrompt),
    topics: uniqueNames(saved.topics || []),
    samplePrompts: (saved.samplePrompts || []).map(readPrompt),
    sampleTopics: uniqueNames(saved.sampleTopics || []),
  };
  const legacy = getPreference("prompts");
  return { ...emptyLibrary, ...parseArchive(JSON.parse(legacy || "[]")), unsynced: getPreference("unsynced") === "true" };
}

export async function writeLibrary(library: Library) {
  const db = await openStore();
  const next = { ...library, revision: library.revision + 1 };
  await new Promise<void>((resolve, reject) => {
    const transaction = db.transaction("library", "readwrite");
    const store = transaction.objectStore("library");
    const request = store.get("current");
    request.onsuccess = () => {
      if ((request.result?.revision || 0) !== library.revision) {
        reject(Error("Thư viện vừa thay đổi ở thẻ khác. Hãy tải lại trang trước khi lưu."));
        transaction.abort();
        return;
      }
      store.put(next, "current");
    };
    transaction.oncomplete = () => resolve();
    transaction.onabort = () => reject(transaction.error);
  });
  return next;
}

const defaultUrl = "https://script.google.com/macros/s/AKfycbwTYtjLpcBuVaX_jDNMJB8NqmwffhTbsvLmaOWxngFYFyGZd9nT7BgnIuIMcJvOxsOgmQ/exec";
function sheetUrl() {
  try { return new URL(JSON.parse(getPreference("cloud-sync") || "{}").apiUrl || defaultUrl); }
  catch { return new URL(defaultUrl); }
}

async function requestSheet(library?: Library) {
  const url = sheetUrl();
  const init: RequestInit = { signal: AbortSignal.timeout(15000), cache: "no-store" };
  if (library) {
    url.search = "";
    url.hash = "";
    init.method = "POST";
    init.headers = { "Content-Type": "text/plain;charset=utf-8" };
    init.body = JSON.stringify({ action: "sync", prompts: library.prompts.map(toSheet), topics: library.topics, ...library.settings });
  } else url.searchParams.set("action", "load");
  const response = await fetch(url, init);
  const data: unknown = await response.json();
  if (!response.ok || !isObject(data) || data.ok !== true) throw Error("Không thể đồng bộ với Google Sheets.");
  return data;
}

export async function uploadSheet(library: Library) {
  await requestSheet(library);
}

function validField(field: unknown): field is FieldConfig {
  return isObject(field) && typeof field.key === "string" && typeof field.label === "string" &&
    (field.type === "select" || field.type === "text") &&
    (!field.options || (Array.isArray(field.options) && field.options.every(v => typeof v === "string")));
}
export async function downloadSheet() {
  const payload = await requestSheet();
  const { prompts, topics } = parseArchive(payload);
  const options = { ...defaultSettings.options };
  const fields = { ...defaultSettings.fields };
  if (isObject(payload.options)) {
    for (const [key, list] of Object.entries(payload.options)) {
      if (Array.isArray(list) && list.every(item => typeof item === "string")) options[key] = list;
    }
  }
  if (isObject(payload.fields)) {
    for (const [key, list] of Object.entries(payload.fields)) {
      if (Array.isArray(list) && list.every(validField)) fields[key] = list;
    }
  }
  return { prompts, topics, settings: { options, fields } };
}
