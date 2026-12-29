"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown, Download, ImagePlus, Plus, Sparkles, Upload, X } from "lucide-react";
import { ImageBuilder, makeJson, makePrompt, missingRequired, type BuilderSettings, type ImageCategory } from "./ImageBuilder";
import { downloadJson, promptTitle, splitTags, topicKey, type PromptRecord } from "./prompts";
import { setPreference } from "./storage";

export function Cover({ src, title }: { src: string; title: string }) {
  const [broken, setBroken] = useState("");
  if (broken === src) return <span className="failed-cover">Không tải được ảnh</span>;
  // eslint-disable-next-line @next/next/no-img-element -- Pages serves local previews without an image optimizer.
  return <img src={src} alt={title} referrerPolicy="no-referrer" loading="lazy" onError={() => setBroken(src)} />;
}

async function prepareImage(file: File) {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) throw Error("Chọn ảnh JPG, PNG hoặc WebP.");
  const original = await createImageBitmap(file);
  const canvas = document.createElement("canvas");
  const scale = Math.min(1, 1440 / Math.max(original.width, original.height));
  canvas.width = Math.max(1, Math.round(original.width * scale));
  canvas.height = Math.max(1, Math.round(original.height * scale));
  const ctx = canvas.getContext("2d");
  if (!ctx) throw Error("Không đọc được ảnh.");
  ctx.drawImage(original, 0, 0, canvas.width, canvas.height);
  original.close();
  return canvas.toDataURL("image/webp", 0.83);
}

type Props = {
  initial: PromptRecord;
  topics: string[];
  settings: BuilderSettings;
  destination: "library" | "samples";
  busy: boolean;
  onSave: (prompt: PromptRecord) => void;
  onCancel: () => void;
};

export default function PromptEditor({ initial, topics, settings, destination, busy, onSave, onCancel }: Props) {
  const [draft, setDraft] = useState(initial);
  const [tagText, setTagText] = useState(initial.tags.join(", "));
  const [category, setCategory] = useState<ImageCategory>(initial.category || "character");
  const [error, setError] = useState("");
  const [uploading, setUploading] = useState(false);
  const [showMedia, setShowMedia] = useState(!!draft.imageUrl);
  const content = useRef<HTMLTextAreaElement>(null);
  const picker = useRef<HTMLInputElement>(null);
  const titleFallback = promptTitle(draft.description);
  const update = (patch: Partial<PromptRecord>) => {
    setDraft(previous => ({ ...previous, ...patch }));
    setError("");
  };

  useEffect(() => {
    if (draft === initial) return;
    const storeDraft = () => {
      if (!setPreference("draft", JSON.stringify({ ...draft, draftDestination: destination }))) {
        setError("Không thể lưu nháp. Hãy lưu prompt trước khi rời trang.");
      }
    };
    const handle = window.setTimeout(storeDraft, 250);
    window.addEventListener("pagehide", storeDraft);
    return () => {
      window.clearTimeout(handle);
      window.removeEventListener("pagehide", storeDraft);
    };
  }, [draft, destination, initial]);

  const upload = async (file: File) => {
    setUploading(true);
    setShowMedia(true);
    try { update({ imageUrl: await prepareImage(file) }); }
    catch { setError("Không đọc được ảnh. Hãy chọn tệp JPG, PNG hoặc WebP hợp lệ."); }
    finally { setUploading(false); }
  };

  const generate = () => {
    const required = missingRequired(draft.data, category, settings);
    if (required) { setError(`Hãy điền “${required}” để tạo nội dung.`); return; }
    if (draft.description.trim() && !window.confirm("Thay nội dung hiện tại bằng mô tả tạo từ các trường hình ảnh?")) return;
    update({ description: makePrompt(draft.data, category), category });
    content.current?.focus();
  };

  const save = () => {
    if (busy || uploading) return;
    if (!draft.description.trim()) {
      setError("Hãy nhập nội dung prompt.");
      content.current?.focus();
      return;
    }
    const topic = topics.find(value => topicKey(value) === topicKey(draft.topic)) || draft.topic.trim();
    onSave({ ...draft, title: draft.title.trim() || titleFallback, topic, notes: draft.notes.trim(),
      imageUrl: draft.imageUrl.trim() });
  };

  return <form className="prompt-form" onSubmit={event => { event.preventDefault(); save(); }}
    onPaste={event => {
      const file = Array.from(event.clipboardData.files).find(file => file.type.startsWith("image/"));
      if (!file || uploading || busy) return;
      event.preventDefault();
      void upload(file);
    }}
    onKeyDown={event => {
      if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) { event.preventDefault(); save(); }
    }}>
    <div className="modal-body stack">
      <label className="input-field">Nội dung prompt
        <textarea ref={content} autoFocus rows={6} placeholder="Viết hoặc dán prompt của bạn…" value={draft.description}
          onChange={event => update({ description: event.target.value })} />
        <small>Dùng <code>{"{{tên biến}}"}</code> cho phần cần điền mỗi lần sử dụng.</small>
      </label>
      <label className="input-field">Negative Prompt
        <textarea rows={3} placeholder="Nhập chi tiết cần loại trừ khỏi kết quả…" value={draft.negativePrompt}
          onChange={event => update({ negativePrompt: event.target.value })} />
      </label>
      <label className="input-field">Tên prompt
        <input placeholder={titleFallback || "Để trống để lấy tên từ dòng đầu"} value={draft.title} onChange={event => update({ title: event.target.value })} />
      </label>
      <div className="input-pair">
        <label className="input-field">Chủ đề
          <input list="topics" value={draft.topic} onChange={event => update({ topic: event.target.value })}
            placeholder="Nhập mới hoặc chọn chủ đề" autoComplete="off" />
          <datalist id="topics">{topics.map(topic => <option key={topic} value={topic} />)}</datalist>
        </label>
        <label className="input-field">Nhãn
          <input value={tagText} onChange={event => {
            setTagText(event.target.value);
            update({ tags: splitTags(event.target.value) });
          }} placeholder="Cách nhau bằng dấu phẩy" />
        </label>
      </div>
      <label className="input-field">Ghi chú
        <textarea rows={2} placeholder="Mẹo sử dụng, ngữ cảnh, kết quả…" value={draft.notes} onChange={event => update({ notes: event.target.value })} />
      </label>
      {showMedia ? <div className="media-tools">
        {draft.imageUrl && <div className="media-preview"><Cover src={draft.imageUrl} title="Ảnh minh họa" /></div>}
        <div className="url-row">
          <button type="button" className="btn" disabled={uploading} onClick={() => picker.current?.click()}><Upload />{uploading ? "Đang đọc…" : "Tải ảnh"}</button>
          <input aria-label="Đường dẫn ảnh" placeholder={draft.imageUrl.startsWith("data:") ? "Ảnh từ thiết bị" : "Hoặc dán đường dẫn ảnh"}
            value={draft.imageUrl.startsWith("data:") ? "" : draft.imageUrl} disabled={uploading} onChange={event => update({ imageUrl: event.target.value })} />
          <button type="button" aria-label="Bỏ ảnh" className="icon-btn" disabled={uploading} onClick={() => { update({ imageUrl: "" }); setShowMedia(false); }}><X /></button>
        </div>
        <input ref={picker} type="file" hidden accept="image/png,image/jpeg,image/webp" onChange={event => {
          const file = event.target.files?.[0];
          if (file) void upload(file);
          event.target.value = "";
        }} />
      </div> : <button type="button" className="inline-action" title="Bạn cũng có thể dán ảnh bằng Ctrl + V hoặc ⌘ + V" onClick={() => setShowMedia(true)}><ImagePlus />Thêm ảnh minh họa</button>}
      <details className="builder">
        <summary><Sparkles />Trình tạo prompt hình ảnh <ChevronDown /></summary>
        <ImageBuilder form={draft.data} category={category} settings={settings}
          onChange={(key, value) => update({ data: { ...draft.data, [key]: value }, category })}
          onCategory={next => {
            if (uploading || next === category) return;
            setCategory(next);
            const imageUrls = { ...draft.imageUrls };
            if (draft.category && draft.imageUrl) imageUrls[draft.category] = draft.imageUrl;
            const imageUrl = draft.category ? imageUrls[next] || "" : draft.imageUrl;
            delete imageUrls[next];
            update({ category: next, imageUrls, imageUrl });
            setShowMedia(!!imageUrl);
          }} />
        <div className="action-row">
          <button type="button" className="btn" onClick={() => downloadJson(makeJson(draft.data), "cau-truc-anh")}><Download />Xuất JSON</button>
          <button type="button" className="btn" onClick={generate}><Plus />Tạo nội dung</button>
        </div>
      </details>
    </div>
    {error && <div role="alert" className="form-error">{error}</div>}
    <footer className="modal-footer">
      <button type="button" className="btn bare" onClick={onCancel}>Hủy</button>
      <button type="submit" className="btn primary" title="Ctrl + Enter / ⌘ + Enter" disabled={busy || uploading}>{initial.id ? "Lưu thay đổi" : "Lưu prompt"}</button>
    </footer>
  </form>;
}
