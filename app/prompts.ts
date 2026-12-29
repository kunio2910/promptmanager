import type { ImageCategory } from "./ImageBuilder";

export type PromptRecord = {
  id: number;
  title: string;
  description: string;
  negativePrompt: string;
  topic: string;
  tags: string[];
  notes: string;
  favorite: boolean;
  created: string;
  updated: string;
  imageUrl: string;
  // The image builder is optional. A topic is independent of these legacy fields.
  category?: ImageCategory;
  imageUrls?: Partial<Record<ImageCategory, string>>;
  subject?: string;
  style?: string;
  ratio?: string;
  data: Record<string, string>;
};

const oldTopics: Record<ImageCategory, string> = {
  character: "Nhân vật", action: "Hành động", scenery: "Cảnh vật", animal: "Động vật",
};
const categories = Object.keys(oldTopics) as ImageCategory[];
export const noTopic = "Chưa phân loại";
export const topicKey = (value: string) => value.trim().normalize("NFC").toLocaleLowerCase("vi");
export const searchable = (value: string) => topicKey(value).normalize("NFD").replace(/\p{M}/gu, "").replaceAll("đ", "d");
export const uniqueNames = (items: string[]) => {
  const names = new Map<string, string>();
  for (const item of items) {
    const key = topicKey(item);
    if (key && !names.has(key)) names.set(key, item.trim());
  }
  return Array.from(names.values());
};
export const splitTags = (value: string) => uniqueNames(value.split(/[,;\n]/).map(tag => tag.trim().replace(/^#/, "")));

export function blankPrompt(topic = ""): PromptRecord {
  return { id: 0, title: "", topic, notes: "", tags: [], description: "", negativePrompt: "", imageUrl: "",
    favorite: false, created: "", updated: "", data: {} };
}

export function promptTitle(content: string) {
  const line = Array.from(content.trim().split(/\r?\n/, 1)[0]);
  return line.length > 65 ? line.slice(0, 62).join("") + "…" : line.join("");
}

export function isObject(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value);
}

const str = (value: unknown) => typeof value === "string" ? value : "";

export function readPrompt(raw: unknown): PromptRecord {
  if (!isObject(raw)) throw Error("Dữ liệu prompt không hợp lệ.");
  const data = Object.fromEntries(Object.entries(isObject(raw.data) ? raw.data : {})
    .filter((pair): pair is [string, string] => typeof pair[1] === "string"));
  const description = str(raw.description) || str(raw.prompt) || str(raw.content);
  const negativePrompt = str(raw.negativePrompt) || str(data.negative_prompt) || str(data.prompt_negative);
  if (!description.trim() && !(str(raw.title) && Object.keys(data).length)) {
    throw Error("Có mục thiếu nội dung prompt. Hãy kiểm tra lại dữ liệu.");
  }
  const oldTopic = str(raw.topic).trim();
  const legacy = !raw.updated || data.prompt_category
    ? categories.find(key => oldTopic === "Tạo " + oldTopics[key].toLocaleLowerCase("vi")) : undefined;
  const category = categories.find(key => key === (raw.category || data.prompt_category)) ?? legacy;
  const topic = data.prompt_topic ?? (legacy ? oldTopics[legacy] : oldTopic);
  const imageUrls: PromptRecord["imageUrls"] = {};
  const images = isObject(raw.imageUrls) ? raw.imageUrls : {};
  for (const key of categories) {
    const image = str(images[key]) || data[`image_url_${key}`];
    if (image) imageUrls[key] = image;
  }
  const imageUrl = (category && imageUrls[category]) || (typeof raw.imageUrl === "string"
    ? raw.imageUrl : data.image_url ?? Object.values(imageUrls)[0] ?? "");
  if (category) delete imageUrls[category];
  const tags = Array.isArray(raw.tags) ? raw.tags.map(str).join(",") : str(raw.tags);
  const now = new Date().toISOString();
  const id = Number(raw.id);
  const record: PromptRecord = {
    id: Number.isSafeInteger(id) && id > 0 ? id : Date.now(),
    title: str(raw.title).trim() || data.prompt_title || promptTitle(description),
    description, negativePrompt, data, category, imageUrl, imageUrls,
    topic: topic.trim(), notes: str(raw.notes) || data.prompt_notes || "",
    tags: splitTags(tags || data.prompt_tags || ""),
    favorite: raw.favorite === undefined ? data.prompt_favorite === "true" : String(raw.favorite).toLowerCase() === "true",
    created: str(raw.created) || now, updated: str(raw.updated) || data.prompt_updated || str(raw.created) || now,
    style: str(raw.style), subject: str(raw.subject), ratio: str(raw.ratio),
  };
  // Keep a single source of truth for metadata and the active image in local archives.
  for (const key of ["prompt_title", "prompt_topic", "prompt_notes", "prompt_tags", "prompt_category",
    "prompt_favorite", "prompt_updated", "image_url", "negative_prompt", "prompt_negative",
    ...categories.map(key => "image_url_" + key)]) delete data[key];
  return record;
}

// Apps Script versions that only keep the original columns still round-trip metadata in data.
export function toSheet(prompt: PromptRecord) {
  const imageUrls = { ...prompt.imageUrls };
  if (prompt.category) imageUrls[prompt.category] = prompt.imageUrl;
  return {
    ...prompt, imageUrls,
    data: { ...prompt.data, image_url: prompt.imageUrl, negative_prompt: prompt.negativePrompt,
      ...Object.fromEntries(Object.entries(imageUrls).map(([key, url]) => ["image_url_" + key, url])),
      prompt_title: prompt.title, prompt_topic: prompt.topic,
      prompt_notes: prompt.notes, prompt_tags: prompt.tags.join(", "), prompt_category: prompt.category || "",
      prompt_updated: prompt.updated, prompt_favorite: String(prompt.favorite) },
  };
}

export function timestamp(prompt: PromptRecord) {
  const date = prompt.updated || prompt.created;
  const vi = date.match(/^(?:(\d+):(\d+):(\d+)\s+)?(\d+)\/(\d+)\/(\d{4})$/);
  if (vi) return new Date(+vi[6], +vi[5] - 1, +vi[4], +vi[1] || 0, +vi[2] || 0, +vi[3] || 0).getTime();
  return Date.parse(date) || prompt.id;
}

export function nextId(prompts: PromptRecord[]) {
  let id = Date.now();
  const ids = new Set(prompts.map(prompt => prompt.id));
  while (ids.has(id)) id++;
  return id;
}

export function mergePrompts(current: PromptRecord[], incoming: PromptRecord[]) {
  const ids = new Set(current.map(prompt => prompt.id));
  const combined = [...current];
  const same = (a: Record<string, string> = {}, b: Record<string, string> = {}) =>
    Object.keys(a).length === Object.keys(b).length && Object.keys(a).every(key => a[key] === b[key]);
  const byTitle = new Map<string, PromptRecord[]>();
  for (const prompt of current) {
    if (!byTitle.has(prompt.title)) byTitle.set(prompt.title, []);
    byTitle.get(prompt.title)!.push(prompt);
  }
  for (const entry of incoming) {
    const group = byTitle.get(entry.title) || [];
    if (group.some(p => p.description === entry.description &&
      p.topic === entry.topic && p.notes === entry.notes && p.imageUrl === entry.imageUrl &&
      p.favorite === entry.favorite && p.tags.join(",") === entry.tags.join(",") &&
      p.negativePrompt === entry.negativePrompt && p.category === entry.category &&
      same(p.imageUrls, entry.imageUrls) && same(p.data, entry.data))) continue;
    let id = entry.id;
    if (ids.has(id)) id = Date.now();
    while (ids.has(id)) id++;
    group.push(entry);
    byTitle.set(entry.title, group);
    combined.push({ ...entry, id });
    ids.add(id);
  }
  return combined;
}

export function matches(prompt: PromptRecord, search: string) {
  if (!search.trim()) return true;
  const terms = searchable(search).split(/\s+/);
  const text = searchable([prompt.title, prompt.topic || noTopic, prompt.description, prompt.negativePrompt, prompt.notes,
    prompt.style, prompt.subject, ...prompt.tags].join(" "));
  return terms.every(term => text.includes(term));
}

const variablePattern = /\{\{\s*([^{}\r\n]+?)\s*\}\}/g;
export function variables(content: string) {
  return Array.from(new Set(Array.from(content.matchAll(variablePattern), match => match[1].trim()).filter(Boolean)));
}
export function substitute(content: string, values: Record<string, string>) {
  return content.replace(variablePattern, (token, name: string) =>
    Object.hasOwn(values, name.trim()) && values[name.trim()].trim() ? values[name.trim()] : token);
}

export function downloadJson(value: unknown, name: string) {
  const blob = new Blob([JSON.stringify(value, null, 2)], { type: "application/json" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = name + ".json";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}
