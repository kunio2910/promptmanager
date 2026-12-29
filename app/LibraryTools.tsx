import { useEffect, useRef, useState, type ReactNode } from "react";
import { CloudDownload, CloudUpload, Download, FileUp, Trash2, X } from "lucide-react";
import { BuilderSettingsEditor, makePrompt, parseBuilderJson, type BuilderSettings } from "./ImageBuilder";
import { blankPrompt, downloadJson, isObject, mergePrompts, topicKey, uniqueNames, type PromptRecord } from "./prompts";
import { downloadSheet, parseArchive, uploadSheet, type Library } from "./storage";

export function Modal({ title, children, onClose, small = false }: {
  title: string; children: ReactNode; onClose: () => void; small?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    dialog.querySelector<HTMLElement>("form .input-field :is(textarea, input)")?.focus({ preventScroll: true });
    return () => dialog.close();
  }, []);
  return <dialog className={small ? "small" : ""} ref={ref} aria-labelledby="dialog-title"
    onCancel={event => { event.preventDefault(); onClose(); }}>
    <header className="modal-title"><h2 id="dialog-title">{title}</h2>
      <button className="icon-btn" aria-label="Đóng" onClick={onClose}><X /></button>
    </header>
    {children}
  </dialog>;
}

export function TopicEditor({ topics, initial, onSave }: {
  topics: string[]; initial: string; onSave: (topic: string) => void;
}) {
  const [value, setValue] = useState(initial);
  const duplicate = topics.find(t => topicKey(t) === topicKey(value) && t !== initial);
  return <form onSubmit={event => {
    event.preventDefault();
    if (value.trim() && (initial || !duplicate)) onSave(duplicate || value.trim());
  }}>
    <div className="modal-body stack">
      <label className="input-field">Tên chủ đề
        <input autoFocus placeholder="Ví dụ: Nghiên cứu thị trường" value={value} onChange={event => setValue(event.target.value)} />
      </label>
      {duplicate && <p>{initial ? `Các prompt trong “${initial}” sẽ được gộp vào “${duplicate}”.` : "Chủ đề này đã có trong thư viện."}</p>}
    </div>
    <footer className="modal-footer">
      {initial && <button className="inline-action danger" type="button" onClick={() => {
        if (window.confirm("Xóa chủ đề và chuyển các prompt sang Chưa phân loại?")) onSave("");
      }}><Trash2 />Xóa chủ đề</button>}
      <button type="submit" className="btn primary" disabled={!value.trim() || (!initial && !!duplicate)}>{!initial ? "Tạo chủ đề" : duplicate ? "Gộp chủ đề" : "Đổi tên"}</button>
    </footer>
  </form>;
}

export function Settings({ initial, onSave }: { initial: BuilderSettings; onSave: (settings: BuilderSettings) => void }) {
  const [settings, setSettings] = useState(initial);
  return <>
    <div className="modal-body"><BuilderSettingsEditor settings={settings} onChange={setSettings} /></div>
    <footer className="modal-footer"><button className="btn primary" onClick={() => onSave(settings)}>Lưu cài đặt</button></footer>
  </>;
}

type DataProps = {
  library: Library;
  onApply: (library: Library, message: string) => void;
  onEdit: (draft: PromptRecord) => void;
  onBusy: (busy: boolean) => void;
  busy: boolean;
  readError: boolean;
};

export function DataTools({ library, onApply, onEdit, onBusy, busy, readError }: DataProps) {
  const [error, setError] = useState("");
  const picker = useRef<HTMLInputElement>(null);
  const { prompts, topics } = library;

  const importJson = async (file: File) => {
    setError("");
    onBusy(true);
    try {
      const data: unknown = JSON.parse(await file.text());
      if (isObject(data) && !Array.isArray(data.prompts)) {
        if (typeof data.description === "string" || typeof data.content === "string" || typeof data.prompt === "string") {
          onEdit({ ...parseArchive([data]).prompts[0], id: 0 });
          return;
        }
        const fields = parseBuilderJson(data);
        if (!fields) throw Error();
        const filled = (prefix: string) => Object.keys(fields).some(key => key.startsWith(prefix) && fields[key]);
        const category = fields.name ? "character" : fields.main_action ? "action" : fields.location || filled("scenery_") ? "scenery" : filled("animal_") ? "animal" : "character";
        onEdit({ ...blankPrompt(), data: fields, category, description: makePrompt(fields, category) });
        return;
      }
      const archive = parseArchive(data);
      const merged = mergePrompts(prompts, archive.prompts);
      const mergedSamples = mergePrompts(library.samplePrompts, archive.samplePrompts);
      onApply({ ...library, prompts: merged, topics: uniqueNames([...topics, ...archive.topics]),
        samplePrompts: mergedSamples, sampleTopics: uniqueNames([...library.sampleTopics, ...archive.sampleTopics]),
        unsynced: merged.length > prompts.length ? true : library.unsynced },
        `Đã thêm ${merged.length - prompts.length} prompt vào thư viện và ${mergedSamples.length - library.samplePrompts.length} prompt mẫu.`);
    } catch { setError("Tệp không hợp lệ. Hãy chọn tệp JSON của prompt, thư viện hoặc trình tạo ảnh."); }
    finally { onBusy(false); }
  };

  const sync = async (direction: "up" | "down") => {
    const up = direction === "up";
    const message = up ? `Gửi ${prompts.length} prompt, gồm cả ảnh, ghi chú và cài đặt hình ảnh, để thay thế dữ liệu trên Google Sheets dùng chung?`
      : "Thay thế thư viện và cài đặt trên thiết bị bằng dữ liệu từ Google Sheets? Bạn có thể xuất JSON để sao lưu trước.";
    if (!window.confirm(message)) return;
    setError("");
    onBusy(true);
    try {
      if (up) {
        await uploadSheet(library);
        onApply({ ...library, unsynced: false }, "Đã lưu lên Google Sheets.");
      } else {
        const incoming = await downloadSheet();
        onApply({ ...library, ...incoming, topics: uniqueNames([...topics, ...incoming.topics]), unsynced: false },
          `Đã tải ${incoming.prompts.length} prompt từ Google Sheets.`);
      }
    } catch {
      setError("Chưa thể đồng bộ. Dữ liệu trên thiết bị vẫn được giữ lại.");
    } finally { onBusy(false); }
  };

  return <div className="modal-body stack data-tools">
    <section>
      <h3>Thư viện trên thiết bị</h3>
      <p>Xuất prompt, ảnh, chủ đề và kho mẫu để sao lưu. Nhập tệp sẽ thêm các mục mới và giữ lại prompt hiện có.</p>
      <div className="action-row">
      <button className="btn" disabled={busy} onClick={() => downloadJson({ prompts, topics,
        samplePrompts: library.samplePrompts, sampleTopics: library.sampleTopics }, "thu-vien-prompt")}><Download />Xuất thư viện</button>
        <button className="btn" disabled={busy} onClick={() => picker.current?.click()}><FileUp />Nhập JSON</button>
        <input type="file" ref={picker} accept=".json,application/json" hidden onChange={event => {
          const file = event.target.files?.[0];
          if (file) void importJson(file);
          event.target.value = "";
        }} />
      </div>
    </section>
    <section>
      <h3>Google Sheets</h3>
      <p>{busy ? "Đang đồng bộ…" : readError ? "Chưa kết nối được với bảng tính dùng chung." : library.unsynced ? "Bạn có thay đổi chỉ lưu trên thiết bị." : "Đồng bộ với bảng tính dùng chung."} Mỗi lần đồng bộ sẽ thay thế dữ liệu ở nơi nhận.</p>
      <div className="action-row">
        <button className="btn" disabled={busy} onClick={() => sync("down")}><CloudDownload />Tải từ Sheet</button>
        <button className="btn" disabled={busy} onClick={() => sync("up")}><CloudUpload />Lưu lên Sheet</button>
      </div>
    </section>
    {error && <p role="alert" className="danger">{error}</p>}
  </div>;
}
