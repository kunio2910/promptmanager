"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowDownWideNarrow, BookOpen, Check, ChevronDown, Database, Folder, Heart,
  LayoutGrid, LibraryBig, List, Menu, Moon, Pencil, Plus, Search, Settings2, Sun, X,
} from "lucide-react";
import PromptLibraryView, { PromptDetail, topicColor, type Actions } from "./PromptLibraryView";
import PromptEditor from "./PromptEditor";
import { DataTools, Modal, Settings, TopicEditor } from "./LibraryTools";
import { templates } from "./templates";
import {
  blankPrompt, matches, nextId, noTopic, timestamp, topicKey, uniqueNames, type PromptRecord,
} from "./prompts";
import {
  downloadSheet, emptyLibrary, getPreference, readLibrary, setPreference, writeLibrary, type Library,
} from "./storage";

type View = "library" | "favorites" | "templates";
type Panel =
  | { type: "edit"; prompt: PromptRecord; destination: "library" | "samples" }
  | { type: "detail"; prompt: PromptRecord; sample: boolean }
  | { type: "topic"; topic: string }
  | { type: "settings" | "data" };
const pages = [
  { key: "library", name: "Thư viện prompt", icon: LibraryBig },
  { key: "favorites", name: "Yêu thích", icon: Heart },
  { key: "templates", name: "Kho mẫu", icon: BookOpen },
] as const;

function restoreDraft(): { prompt: PromptRecord; destination: "library" | "samples" } | null {
  try {
    const draft = JSON.parse(getPreference("draft") || "null");
    if (draft && typeof draft.description === "string" && Array.isArray(draft.tags) && draft.data) {
      const { draftDestination, ...prompt } = draft;
      return { prompt: { ...prompt, negativePrompt: typeof prompt.negativePrompt === "string" ? prompt.negativePrompt : "" },
        destination: draftDestination === "samples" ? "samples" : "library" };
    }
  } catch { /* Ignore an incomplete draft. */ }
  return null;
}

export default function PromptManagerClient() {
  const [library, setLibrary] = useState(emptyLibrary);
  const [ready, setReady] = useState(false);
  const [view, setView] = useState<View>("library");
  const [topic, setTopic] = useState<string | null>(null);
  const [tag, setTag] = useState("");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState("new");
  const [list, setList] = useState(false);
  const [dark, setDark] = useState(false);
  const [menu, setMenu] = useState(false);
  const [panel, setPanel] = useState<Panel | null>(null);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [readError, setReadError] = useState(false);
  const search = useRef<HTMLInputElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);
  const toastTimer = useRef<number | undefined>(undefined);
  const bootSync = useRef(false);
  const writing = useRef(false);
  const notify = useCallback((message: string) => {
    window.clearTimeout(toastTimer.current);
    setNotice(message);
    toastTimer.current = window.setTimeout(() => setNotice(""), 2600);
  }, []);

  useEffect(() => {
    let active = true;
    async function start() {
      let saved: Library;
      try { saved = await readLibrary(); }
      catch {
        if (active) setReadError(true);
        return;
      }
      if (!active) return;
      setLibrary(saved);
      setList(getPreference("layout") === "list");
      setDark(getPreference("theme") === "dark");
      const draft = restoreDraft();
      if (draft) setPanel({ type: "edit", prompt: draft.prompt, destination: draft.destination });
      if (!saved.prompts.length && !saved.topics.length) setView("templates");
      setReady(true);
      // Previous versions stored custom image settings only on Sheets.
      if (saved.revision || draft || !getPreference("cloud-sync")) return;
      bootSync.current = true;
      setSyncing(true);
      try {
        const remote = await downloadSheet();
        if (!active || !bootSync.current) return;
        if (saved.unsynced || saved.prompts.length) {
          setLibrary({ ...saved, settings: remote.settings });
        } else {
          setLibrary({ ...saved, ...remote });
          if (remote.prompts.length) setView("library");
        }
      } catch {
        if (active && bootSync.current) setReadError(true);
      } finally {
        if (active && bootSync.current) setSyncing(false);
      }
    }
    void start();
    return () => { active = false; window.clearTimeout(toastTimer.current); };
  }, []);

  const cancelBootSync = () => {
    bootSync.current = false;
    setSyncing(false);
  };

  const showPanel = (next: Panel | null) => {
    if (next) cancelBootSync();
    setMenu(false);
    setError("");
    setPanel(next);
  };
  const close = () => {
    if (busy || syncing) return;
    if (panel?.type === "edit") setPreference("draft", null);
    showPanel(null);
  };
  const persist = async (next: Library, message: string) => {
    if (writing.current) return false;
    writing.current = true;
    cancelBootSync();
    setBusy(true);
    try {
      setLibrary(await writeLibrary(next));
      setError("");
      notify(message);
      return true;
    } catch (cause) {
      const message = cause instanceof Error && !(cause instanceof DOMException)
        ? cause.message : "Chưa lưu được trên thiết bị. Kiểm tra dung lượng và quyền lưu trữ của trình duyệt.";
      if (panel) setError(message);
      else notify(message);
      return false;
    } finally {
      writing.current = false;
      setBusy(false);
    }
  };

  const { prompts } = library;
  const favorites = prompts.filter(p => p.favorite);
  const samples = view === "templates";
  const personalTopics = uniqueNames([...library.topics, ...prompts.map(p => p.topic)]);
  const topicNames = samples
    ? uniqueNames([...templates.map(p => p.topic), ...library.sampleTopics, ...library.samplePrompts.map(p => p.topic)])
    : personalTopics;
  const topics = samples ? topicNames : personalTopics;
  const source = samples ? [...templates, ...library.samplePrompts] : view === "favorites" ? favorites : prompts;
  const builtInTopicKeys = new Set(templates.map(p => topicKey(p.topic)));
  const counts = new Map<string, number>();
  for (const item of source) {
    const key = topicKey(item.topic);
    counts.set(key, (counts.get(key) || 0) + 1);
  }
  const visible = source.filter(p => (topic === null || topicKey(p.topic) === topicKey(topic))
    && (!tag || p.tags.some(value => topicKey(value) === topicKey(tag))) && matches(p, query));
  visible.sort((a, b) => sort === "name" ? a.title.localeCompare(b.title, "vi")
    : (sort === "old" ? 1 : -1) * (timestamp(a) - timestamp(b)));
  const filtered = topic !== null || !!tag || !!query.trim();
  const navigate = (next: View, filter: string | null = null) => {
    if (next !== view) setSort("new");
    setView(next);
    setTopic(filter);
    setTag("");
    setQuery("");
    setMenu(false);
    window.scrollTo(0, 0);
  };
  const create = () => showPanel({ type: "edit", prompt: blankPrompt(topic || ""), destination: samples ? "samples" : "library" });
  const save = async (draft: PromptRecord) => {
    const now = new Date().toISOString();
    const existing = prompts.find(p => p.id === draft.id);
    const saved = { ...draft, id: existing?.id || nextId(prompts), created: existing?.created || now, updated: now };
    const next = existing ? prompts.map(p => p === existing ? saved : p) : [saved, ...prompts];
    if (await persist({ ...library, prompts: next, unsynced: true }, existing ? "Đã cập nhật prompt" : "Đã lưu vào thư viện")) {
      setPreference("draft", null);
      showPanel(null);
      if (!existing || !matches(saved, query) || (topic !== null && saved.topic !== topic) || (tag && !saved.tags.includes(tag))) {
        navigate("library");
        setSort("new");
      }
    }
  };

  const saveSample = async (draft: PromptRecord) => {
    const now = new Date().toISOString();
    const existing = library.samplePrompts.find(p => p.id === draft.id);
    const topicName = topicNames.find(value => topicKey(value) === topicKey(draft.topic)) || draft.topic.trim();
    const saved = { ...draft, topic: topicName, id: existing?.id || nextId(library.samplePrompts),
      created: existing?.created || now, updated: now };
    const samplePrompts = existing
      ? library.samplePrompts.map(p => p.id === existing.id ? saved : p)
      : [saved, ...library.samplePrompts];
    const sampleTopics = saved.topic ? uniqueNames([...library.sampleTopics, saved.topic]) : library.sampleTopics;
    if (await persist({ ...library, samplePrompts, sampleTopics }, existing ? "Đã cập nhật prompt mẫu" : "Đã thêm prompt vào kho mẫu")) {
      setPreference("draft", null);
      showPanel(null);
      navigate("templates", saved.topic || null);
    }
  };

  const actions: Actions = {
    open: prompt => showPanel({ type: "detail", prompt, sample: samples }),
    edit: prompt => showPanel({ type: "edit", prompt: prompt.id < 0 ? { ...prompt, id: 0 } : prompt, destination: "library" }),
    editSample: prompt => showPanel({ type: "edit", prompt, destination: "samples" }),
    saveToLibrary: prompt => showPanel({ type: "edit", prompt: { ...prompt, id: 0 }, destination: "library" }),
    favorite: async prompt => {
      const next = prompts.map(p => p.id === prompt.id ? { ...p, favorite: !p.favorite } : p);
      await persist({ ...library, prompts: next, unsynced: true }, prompt.favorite ? "Đã bỏ yêu thích" : "Đã thêm vào yêu thích");
    },
    duplicate: prompt => void save({ ...prompt, id: 0, title: prompt.title + " (bản sao)", favorite: false }),
    remove: async prompt => {
      const next = prompts.filter(p => p.id !== prompt.id);
      if (await persist({ ...library, prompts: next, unsynced: true }, "Đã xóa prompt")) {
        showPanel(null);
        if (!next.some(p => p.topic === topic)) setTopic(null);
      }
    },
    removeSample: async prompt => {
      const samplePrompts = library.samplePrompts.filter(p => p.id !== prompt.id);
      if (await persist({ ...library, samplePrompts }, "Đã xóa prompt mẫu")) {
        showPanel(null);
        if (![...templates, ...samplePrompts].some(p => topicKey(p.topic) === topicKey(topic || ""))) setTopic(null);
      }
    },
    filterTag: value => { showPanel(null); setTag(value); setQuery(""); },
    copy: async text => {
      try {
        await navigator.clipboard.writeText(text);
        if (!panel) notify("Đã sao chép prompt");
        return true;
      } catch {
        if (panel) setError("Trình duyệt chặn sao chép. Bạn có thể chọn và sao chép nội dung bên trên.");
        else notify("Trình duyệt chặn sao chép. Mở prompt để sao chép thủ công.");
        return false;
      }
    },
  };

  const saveTopic = async (previous: string, name: string) => {
    if (samples) {
      const sampleTopics = uniqueNames([...library.sampleTopics.filter(t => topicKey(t) !== topicKey(previous)), name]);
      const samplePrompts = previous ? library.samplePrompts.map(p =>
        topicKey(p.topic) === topicKey(previous) ? { ...p, topic: name } : p) : library.samplePrompts;
      if (await persist({ ...library, sampleTopics, samplePrompts },
        !previous ? "Đã tạo chủ đề mẫu" : name ? "Đã cập nhật chủ đề mẫu" : "Đã xóa chủ đề mẫu và giữ lại prompt")) {
        navigate("templates", name || null);
        showPanel(null);
      }
      return;
    }
    const nextTopics = uniqueNames([...topics.filter(t => t !== previous), name]);
    const moved = previous ? prompts.map(p => topicKey(p.topic) === topicKey(previous) ? { ...p, topic: name } : p) : prompts;
    if (await persist({ ...library, topics: nextTopics, prompts: moved, unsynced: true },
      !previous ? "Đã tạo chủ đề" : name ? "Đã cập nhật chủ đề" : "Đã xóa chủ đề và giữ lại prompt")) {
      navigate("library", name || null);
      showPanel(null);
    }
  };

  useEffect(() => {
    if (panel) return;
    const keydown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setMenu(false);
        search.current?.focus();
        search.current?.select();
      }
      if (event.key === "Escape") {
        if (menu) { setMenu(false); menuButton.current?.focus(); }
        else if (document.activeElement === search.current) setQuery("");
      }
    };
    window.addEventListener("keydown", keydown);
    return () => window.removeEventListener("keydown", keydown);
  }, [menu, panel]);

  const heading = pages.find(page => page.key === view)!.name;
  const title = panel?.type === "topic" ? panel.topic ? samples ? "Quản lý chủ đề mẫu" : "Quản lý chủ đề" : samples ? "Tạo chủ đề mẫu" : "Tạo chủ đề"
    : panel?.type === "data" ? "Dữ liệu và đồng bộ"
    : panel?.type === "settings" ? "Cài đặt hình ảnh"
    : panel?.type === "detail" ? panel.prompt.title : panel?.type === "edit"
      ? panel.destination === "samples" ? panel.prompt.id ? "Chỉnh sửa prompt mẫu" : "Thêm prompt mẫu"
        : panel.prompt.id ? "Chỉnh sửa prompt" : "Tạo prompt"
      : "Tạo prompt";
  const countsByView = { library: prompts.length, favorites: favorites.length, templates: source.length };
  if (!ready) return <div className="loading" role="status">{readError ?
    <>Không thể mở dữ liệu trong trình duyệt. Hãy kiểm tra quyền lưu trữ.<button className="btn" onClick={() => window.location.reload()}>Thử lại</button></> : "Đang mở thư viện…"}</div>;

  return <div className="app-shell" data-theme={dark ? "dark" : "light"}>
    {menu && <button className="menu-backdrop" aria-label="Đóng điều hướng" onClick={() => setMenu(false)} />}
    <aside className={`sidebar${menu ? " visible" : ""}`} id="sidebar">
      <div className="brand">
        <svg width="34" height="34" viewBox="0 0 34 34" aria-hidden="true">
          <path d="M2 22.5 17 30l15-7.5v5L17 35 2 27.5z" fill="#9EC8AE" transform="translate(0 -2)" />
          <path d="M2 13 17 20.5 32 13v5l-15 7.5L2 18z" fill="#ffe6b6" />
          <path d="m2 10 15-8 15 8-15 7.5z" fill="#ef936a" />
        </svg>
        <span>promptspace<span>.</span></span>
        <button className="icon-btn close-nav" aria-label="Đóng menu" onClick={() => setMenu(false)}><X /></button>
      </div>
      <nav aria-label="Thư viện">
        {pages.map(({ key, name, icon: Icon }) =>
          <button key={key} className="nav-link" aria-current={view === key && topic === null ? "page" : undefined}
            onClick={() => navigate(key)}>
            <Icon /><span>{name}</span><small>{countsByView[key]}</small>
          </button>)}
      </nav>
      <div className="side-section">
        <h2>{samples ? "Chủ đề mẫu" : "Chủ đề"}</h2>
        <button className="icon-btn" title={samples ? "Tạo chủ đề mẫu" : "Tạo chủ đề"}
          aria-label={samples ? "Tạo chủ đề mẫu" : "Tạo chủ đề"} onClick={() => showPanel({ type: "topic", topic: "" })}><Plus /></button>
      </div>
      <nav className="topics" aria-label="Chủ đề">
        {[...topicNames, ...(counts.has("") ? [""] : [])].map(name =>
          <div className="topic-row" key={name}>
            <button className="nav-link" aria-current={name === topic ? "page" : undefined} title={name || noTopic} onClick={() => navigate(view, name)}>
              <Folder style={{ color: topicColor(name || noTopic) }} fill="currentColor" fillOpacity=".2" />
              <span>{name || noTopic}</span><small>{counts.get(topicKey(name)) || 0}</small>
            </button>
            {!!name && (!samples || !builtInTopicKeys.has(topicKey(name))) && <button className="icon-btn edit-topic" title="Quản lý chủ đề" aria-label={`Quản lý chủ đề ${name}`}
              onClick={() => showPanel({ type: "topic", topic: name })}><Pencil /></button>}
          </div>)}
      </nav>
      <div className="side-bottom">
        <button className="nav-link" onClick={() => showPanel({ type: "data" })}>
          <Database /><span>Dữ liệu và đồng bộ</span>
          {library.unsynced && <span className="local-dot" title="Có thay đổi trên thiết bị" />}
        </button>
        <button className="nav-link" onClick={() => showPanel({ type: "settings" })}><Settings2 />Cài đặt hình ảnh</button>
        <button className="nav-link" aria-pressed={dark} onClick={() => { setPreference("theme", dark ? "light" : "dark"); setDark(!dark); }}>
          {dark ? <Sun /> : <Moon />}<span>{dark ? "Giao diện sáng" : "Giao diện tối"}</span>
        </button>
      </div>
    </aside>
    <main>
      <header className="page-head">
        <button ref={menuButton} className="icon-btn menu-btn" aria-label="Mở menu" aria-controls="sidebar" aria-expanded={menu} onClick={() => setMenu(true)}><Menu /></button>
        <h1>{heading}</h1>
        <button className="btn primary" onClick={create}><Plus /><span>{samples ? "Thêm prompt mẫu" : "Tạo prompt"}</span></button>
      </header>
      <div className="toolbar">
        <div className="search">
          <Search />
          <input type="search" aria-label="Tìm prompt" ref={search} value={query} onChange={event => setQuery(event.target.value)}
            placeholder="Tìm theo tên, nội dung, chủ đề, nhãn…" />
          {!query && <kbd>Ctrl K</kbd>}
        </div>
        <div className="sort">
          <ArrowDownWideNarrow />
          <select aria-label="Sắp xếp" value={sort} onChange={event => setSort(event.target.value)}>
            <option value="new">{samples ? "Đề xuất" : "Mới cập nhật"}</option>
            {!samples && <option value="old">Cũ nhất</option>}
            <option value="name">Tên A–Z</option>
          </select>
          <ChevronDown />
        </div>
        <div className="switch" role="group" aria-label="Chế độ xem">
          {[LayoutGrid, List].map((Icon, index) => <button className="icon-btn" key={index} aria-label={index ? "Danh sách" : "Lưới"}
            aria-pressed={list === !!index} onClick={() => { setList(!!index); setPreference("layout", index ? "list" : "grid"); }}><Icon /></button>)}
        </div>
      </div>
      {filtered && <div className="filter-row">
        {topic !== null && <button className="chip" onClick={() => setTopic(null)}>{topic || noTopic}<X /></button>}
        {tag && <button className="chip" onClick={() => setTag("")}>#{tag}<X /></button>}
        <span role="status">{visible.length} kết quả</span>
      </div>}
      <PromptLibraryView prompts={visible} list={list} actions={actions} favorites={view === "favorites"} sampleView={samples}
        emptyTopic={(view === "library" || samples) && !!topic && !counts.has(topicKey(topic))}
        filtered={filtered} onCreate={create} clear={() => navigate(filtered ? view : "library")} />
    </main>
    {panel && <Modal key={panel.type} title={title} small={panel.type === "topic" || panel.type === "data"} onClose={close}>
      {error && <div className="form-error" role="alert">{error}</div>}
      {panel.type === "edit" && <PromptEditor key={`${panel.destination}-${panel.prompt.id}`} initial={panel.prompt} topics={topics} settings={library.settings}
        destination={panel.destination} busy={busy} onCancel={close} onSave={panel.destination === "samples" ? saveSample : save} />}
      {panel.type === "detail" && <PromptDetail item={panel.prompt} actions={actions} sample={panel.sample} />}
      {panel.type === "topic" && <TopicEditor topics={topics} initial={panel.topic} onSave={name => saveTopic(panel.topic, name)} />}
      {panel.type === "data" && <DataTools library={library} busy={busy || syncing} onBusy={setSyncing} readError={readError}
        onApply={async (next, message) => {
          if (await persist(next, message)) { setReadError(false); showPanel(null); navigate("library"); }
        }} onEdit={actions.edit} />}
      {panel.type === "settings" && <Settings initial={library.settings} onSave={async settings => {
        if (await persist({ ...library, settings, unsynced: true }, "Đã lưu cài đặt")) showPanel(null);
      }} />}
    </Modal>}
    {notice && !panel && <div className="toast" role="status"><Check />{notice}</div>}
  </div>;
}
