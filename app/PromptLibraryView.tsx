"use client";

import { useState } from "react";
import { ArrowRight, BookmarkPlus, Check, Copy, Download, Heart, Pencil, Trash2, Files, X } from "lucide-react";
import { Cover } from "./PromptEditor";
import { downloadJson, noTopic, promptTitle, substitute, variables, type PromptRecord } from "./prompts";

export type Actions = {
  open: (prompt: PromptRecord) => void;
  edit: (prompt: PromptRecord) => void;
  favorite: (prompt: PromptRecord) => void;
  duplicate: (prompt: PromptRecord) => void;
  remove: (prompt: PromptRecord) => void;
  removeSample: (prompt: PromptRecord) => void;
  editSample: (prompt: PromptRecord) => void;
  saveToLibrary: (prompt: PromptRecord) => void;
  filterTag: (tag: string) => void;
  copy: (text: string) => Promise<boolean>;
};

type Props = {
  prompts: PromptRecord[];
  list: boolean;
  filtered: boolean;
  clear: () => void;
  onCreate: () => void;
  actions: Actions;
  favorites: boolean;
  emptyTopic: boolean;
  sampleView: boolean;
};

export function topicColor(topic: string) {
  const colors = ["#da7d57", "#72aa96", "#958ad5", "#cf94ab", "#629cc9", "#d2a14d"];
  let hash = 0;
  for (const c of topic) hash = (hash * 31 + c.charCodeAt(0)) >>> 0;
  return colors[hash % colors.length];
}

function TagList({ tags, filterTag, limit }: { tags: string[]; filterTag: Actions["filterTag"]; limit?: number }) {
  return <div className="tags">{tags.slice(0, limit).map(tag =>
    <button key={tag} title={tag} onClick={() => filterTag(tag)}>{tag}</button>
  )}</div>;
}

function PromptCard({ item, actions, sampleView }: { item: PromptRecord; actions: Actions; sampleView: boolean }) {
  const builtInSample = item.id < 0;
  const heart = item.favorite;
  const topic = item.topic || noTopic;
  const body = item.description.trim();
  const preview = item.notes || (item.title === promptTitle(body) && !item.title.endsWith("…")
    ? body.slice(item.title.length).trimStart() : body);
  const saveLabel = sampleView ? "Lưu vào thư viện" : heart ? "Bỏ yêu thích" : "Yêu thích";
  return <article className={`prompt-card${item.imageUrl ? " with-cover" : ""}`}>
    {item.imageUrl && <div className="card-cover"><Cover src={item.imageUrl} title={item.title} /></div>}
    <div className="card-main">
      <div className="card-topic"><span className="dot" style={{ background: topicColor(topic) }} />{topic}</div>
      <h2><button onClick={() => actions.open(item)}>{item.title}</button></h2>
      {preview && <p>{preview}</p>}
    </div>
    <button className={`icon-btn card-mark${heart && !sampleView ? " favorite" : ""}`} title={saveLabel}
      aria-label={`${saveLabel} · ${item.title}`} aria-pressed={sampleView ? undefined : heart}
      onClick={() => sampleView ? actions.saveToLibrary(item) : actions.favorite(item)}>
      {sampleView ? <BookmarkPlus /> : <Heart fill={heart ? "currentColor" : "none"} />}
    </button>
    <div className="card-bottom">
      <TagList tags={item.tags} filterTag={actions.filterTag} limit={2} />
      <div className="card-actions">
        {sampleView && !builtInSample && <button className="icon-btn" title="Chỉnh sửa prompt mẫu" aria-label={`Chỉnh sửa prompt mẫu ${item.title}`} onClick={() => actions.editSample(item)}><Pencil /></button>}
        {!sampleView && <button className="icon-btn" title="Chỉnh sửa" aria-label={`Chỉnh sửa ${item.title}`} onClick={() => actions.edit(item)}><Pencil /></button>}
        <button className="icon-btn" title="Sao chép nguyên văn" aria-label={`Sao chép ${item.title}`} disabled={!item.description} onClick={() => actions.copy(item.description)}><Copy /></button>
        {(!sampleView || !builtInSample) && <button className="icon-btn delete-prompt" title={sampleView ? "Xóa prompt mẫu" : "Xóa prompt"} aria-label={`${sampleView ? "Xóa prompt mẫu" : "Xóa"} ${item.title}`}
          onClick={() => {
            if (window.confirm(`Xóa prompt “${item.title}” khỏi ${sampleView ? "kho mẫu" : "thư viện"}?`)) {
              (sampleView ? actions.removeSample : actions.remove)(item);
            }
          }}><Trash2 /></button>}
      </div>
    </div>
  </article>;
}

export default function PromptLibraryView({ prompts, list, filtered, clear, onCreate, actions, favorites, emptyTopic, sampleView }: Props) {
  if (emptyTopic) return <div className="empty">
    <BookmarkPlus />
    <h2>Chủ đề này chưa có prompt</h2>
    <button className="btn" onClick={onCreate}>Thêm prompt vào chủ đề <ArrowRight /></button>
  </div>;
  if (!prompts.length) return <div className="empty">
    {filtered ? <X /> : favorites ? <Heart /> : <BookmarkPlus />}
    <h2>{filtered ? "Không tìm thấy prompt" : favorites ? "Chưa có prompt yêu thích" : "Chưa có prompt nào"}</h2>
    <p>{filtered ? "Thử từ khóa khác hoặc xóa bộ lọc." : favorites ? "Nhấn vào trái tim trên thẻ để lưu vào đây." : "Dán nội dung vào một prompt mới hoặc chọn từ kho mẫu."}</p>
    {filtered ? <button className="btn" onClick={clear}>Xóa bộ lọc</button> : favorites ?
      <button className="btn" onClick={clear}>Mở thư viện</button> :
      <button className="btn" onClick={onCreate}>Tạo prompt <ArrowRight /></button>}
  </div>;
  return <section className={list ? "results list" : "results grid"} aria-label="Danh sách prompt">
    {prompts.map(item => <PromptCard item={item} key={`${sampleView ? "sample" : "prompt"}-${item.id}`} actions={actions} sampleView={sampleView} />)}
  </section>;
}

export function PromptDetail({ item, actions, sample = false }: { item: PromptRecord; actions: Actions; sample?: boolean }) {
  const [values, setValues] = useState<Record<string, string>>({});
  const [confirmDelete, setConfirmDelete] = useState(false);
  const keys = variables(item.description);
  const text = substitute(item.description, values);
  const builtInSample = item.id < 0;
  const [copied, setCopied] = useState(false);
  const [negativeCopied, setNegativeCopied] = useState(false);
  return <>
    <div className="modal-body stack">
      {item.imageUrl && <div className="detail-cover"><Cover src={item.imageUrl} title={item.title} /></div>}
      <div className="info-row">
        <span className="card-topic"><span className="dot" style={{ background: topicColor(item.topic || noTopic) }} />{item.topic || noTopic}</span>
        <TagList tags={item.tags} filterTag={actions.filterTag} />
      </div>
      {item.notes && <p className="notes">{item.notes}</p>}
      {keys.length > 0 && <fieldset className="variables">
        <legend>Điền thông tin để dùng ngay</legend>
        {keys.map(key => <label key={key} className="input-field">{key}
          <textarea rows={1} value={values[key] && Object.hasOwn(values, key) ? values[key] : ""} placeholder={`Nhập ${key}…`}
            onChange={event => { setValues({ ...values, [key]: event.target.value }); setCopied(false); }} />
        </label>)}
      </fieldset>}
      <div className="prompt-text">{text || "Prompt này chưa có nội dung."}</div>
      {item.negativePrompt && <section className="negative-prompt">
        <div className="negative-prompt-head"><h3>Negative Prompt</h3>
          <button className="inline-action" onClick={async () => setNegativeCopied(await actions.copy(item.negativePrompt))}>
            {negativeCopied ? <Check /> : <Copy />}{negativeCopied ? "Đã sao chép" : "Sao chép"}
          </button>
        </div>
        <div className="prompt-text">{item.negativePrompt}</div>
      </section>}
      {(!sample || !builtInSample) && <div className="extra-actions">
        {!sample && <button className="inline-action" onClick={() => actions.duplicate(item)}><Files />Nhân bản</button>}
        <button className="inline-action" onClick={() => downloadJson(item, "prompt")}><Download />Xuất JSON</button>
        <button className="inline-action danger" onClick={() => setConfirmDelete(true)}><Trash2 />Xóa</button>
      </div>}
    </div>
    <footer className="modal-footer">
      {confirmDelete ? <>
        <span>Xóa prompt này?</span>
        <button className="btn" onClick={() => setConfirmDelete(false)}>Hủy</button>
        <button className="btn destructive" onClick={() => sample ? actions.removeSample(item) : actions.remove(item)}>Xóa prompt</button>
      </> : <>
        {sample && !builtInSample && <button className="btn" onClick={() => actions.editSample(item)}><Pencil />Chỉnh sửa mẫu</button>}
        <button className="btn" onClick={() => sample ? actions.saveToLibrary({ ...item, description: text }) : actions.edit(item)}>
          {sample ? <BookmarkPlus /> : <Pencil />}{sample ? "Lưu vào thư viện" : "Chỉnh sửa"}
        </button>
        <button className="btn primary" disabled={!text} onClick={async () => setCopied(await actions.copy(text))}>
          {copied ? <Check /> : <Copy />}{copied ? "Đã sao chép" : "Sao chép"}
        </button>
      </>}
    </footer>
  </>;
}
