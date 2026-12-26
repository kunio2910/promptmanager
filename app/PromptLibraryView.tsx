"use client";

import { useMemo, useState } from "react";
import { ArrowRight, ArrowUpRight, Check, Clock3, Copy, Heart, FileJson2, Library, Pencil, Plus, Search, SlidersHorizontal, Sparkles, Trash2 } from "lucide-react";

type PromptCategory = "character" | "scenery" | "action" | "animal";
type PromptRecord = {
  id: number;
  title: string;
  subject: string;
  topic: string;
  style: string;
  ratio: string;
  created: string;
  description: string;
  category?: PromptCategory;
  notes?: string;
  tags?: string[];
  favorite?: boolean;
  updated?: string;
  imageUrl?: string;
  imageUrls?: Partial<Record<PromptCategory, string>>;
  data: Record<string, string>;
};
type StarterTemplate = { category: PromptCategory; title: string; subtitle: string; tags: string[]; note: string; data: Record<string, string> };

type LibraryProps = {
  prompts: PromptRecord[];
  search: string;
  setSearch: (value: string) => void;
  selected: PromptRecord | null;
  onSelect: (prompt: PromptRecord) => void;
  onDelete: (id: number) => void;
  onEdit: (prompt: PromptRecord) => void;
  onCopy: (prompt: PromptRecord) => void;
  onFavorite: (id: number) => void;
  onCreate: () => void;
  onUseTemplate: (template: StarterTemplate) => void;
  onToast: (message: string) => void;
  jsonForPrompt: (data: Record<string, string>) => unknown;
  starterTemplates: StarterTemplate[];
  syncState: "idle" | "saving" | "loading" | "success" | "error";
};

const categories: { key: "all" | PromptCategory; label: string }[] = [
  { key: "all", label: "Tất cả" },
  { key: "character", label: "Nhân vật" },
  { key: "scenery", label: "Cảnh vật" },
  { key: "action", label: "Hành động" },
  { key: "animal", label: "Động vật" },
];

function promptCategory(prompt: PromptRecord): PromptCategory {
  if (prompt.category) return prompt.category;
  const topic = prompt.topic.toLowerCase();
  if (topic.includes("cảnh") || topic.includes("scener")) return "scenery";
  if (topic.includes("hành động") || topic.includes("action")) return "action";
  if (topic.includes("động vật") || topic.includes("animal")) return "animal";
  return "character";
}

function coverFor(prompt: PromptRecord): string {
  const preferred = prompt.imageUrls?.[promptCategory(prompt)];
  return preferred || Object.values(prompt.imageUrls || {}).find(Boolean) || prompt.imageUrl || `illustrations/${promptCategory(prompt)}.svg`;
}

function categoryLabel(category: PromptCategory) {
  return categories.find((item) => item.key === category)?.label || "Prompt";
}

function Cover({ src, category, alt }: { src: string; category: PromptCategory; alt: string }) {
  return <img src={src} alt={alt} onError={(event) => { event.currentTarget.onerror = null; event.currentTarget.src = `illustrations/${category}.svg`; }} />;
}

function copyText(value: string, onToast: (message: string) => void, message: string) {
  if (!navigator.clipboard) { onToast("Trình duyệt không hỗ trợ sao chép"); return; }
  void navigator.clipboard.writeText(value).then(() => onToast(message)).catch(() => onToast("Không thể sao chép. Vui lòng thử lại."));
}

export default function PromptLibraryView({ prompts, search, setSearch, selected, onSelect, onDelete, onEdit, onCopy, onFavorite, onCreate, onUseTemplate, onToast, jsonForPrompt, starterTemplates, syncState }: LibraryProps) {
  const [category, setCategory] = useState<"all" | PromptCategory>("all");
  const [favoriteOnly, setFavoriteOnly] = useState(false);
  const [sortBy, setSortBy] = useState<"newest" | "oldest" | "name">("newest");
  const [activeTemplate, setActiveTemplate] = useState<PromptCategory>("character");
  const isStarterMode = prompts.length === 0;
  const filtered = useMemo(() => prompts.filter((prompt) => {
    if (category !== "all" && promptCategory(prompt) !== category) return false;
    if (favoriteOnly && !prompt.favorite) return false;
    const query = search.trim().toLocaleLowerCase("vi-VN");
    return !query || [prompt.title, prompt.subject, prompt.style, prompt.topic, prompt.description, prompt.notes || "", ...(prompt.tags || [])].join(" ").toLocaleLowerCase("vi-VN").includes(query);
  }).sort((a, b) => sortBy === "name" ? a.title.localeCompare(b.title, "vi") : sortBy === "oldest" ? a.id - b.id : b.id - a.id), [prompts, search, category, favoriteOnly, sortBy]);
  const current = filtered.find((prompt) => prompt.id === selected?.id) || filtered[0] || null;
  const starterResults = starterTemplates.filter((item) => (category === "all" || item.category === category) && [item.title, item.subtitle, item.note, ...item.tags].join(" ").toLocaleLowerCase("vi-VN").includes(search.trim().toLocaleLowerCase("vi-VN")));
  const template = starterResults.find((item) => item.category === activeTemplate) || starterResults[0];
  const showTemplates = isStarterMode && !favoriteOnly && starterResults.length > 0;

  return <div className="library-page">
    <div className="library-hero">
      <div><div className="hero-eyebrow"><span className="hero-sparkle">✳</span> PROMPT COLLECTION <span className="hero-line" /></div><h1>Ý tưởng hay, <em>luôn trong tầm tay.</em></h1><p>Lưu mọi prompt cùng hình minh hoạ và ghi chú. Tìm đúng ý tưởng chỉ trong vài giây.</p></div>
      <div className="hero-stat"><span className="hero-stat-icon"><Library size={21} /></span><div><strong>{prompts.length.toString().padStart(2, "0")}</strong><small>prompt đã lưu</small></div></div>
    </div>

    <div className="library-workspace">
      <div className="library-workspace-head"><div><span className="section-kicker">BỘ SƯU TẬP CỦA BẠN</span><h2>Thư viện prompt <span>{prompts.length}</span></h2></div><button className="primary-button library-create-button" onClick={onCreate}><Plus size={18} /> Tạo prompt mới <ArrowUpRight size={16} /></button></div>
      <div className="library-controls"><label className="gallery-search"><Search size={19} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Tìm theo tên, chú thích, phong cách, nhãn..." aria-label="Tìm prompt" /><span>⌘ K</span></label><div className="sort-control"><SlidersHorizontal size={18} /><select aria-label="Sắp xếp prompt" value={sortBy} onChange={(event) => setSortBy(event.target.value as "newest" | "oldest" | "name")}><option value="newest">Mới nhất</option><option value="oldest">Cũ nhất</option><option value="name">Tên A–Z</option></select></div></div>
      <div className="gallery-tabs" role="tablist" aria-label="Lọc theo nhóm prompt">{categories.map((item) => <button key={item.key} role="tab" aria-selected={category === item.key} className={category === item.key ? "active" : ""} onClick={() => setCategory(item.key)}>{item.label}{item.key === "all" && <span>{prompts.length}</span>}</button>)}<button className={`favorite-filter ${favoriteOnly ? "active" : ""}`} aria-pressed={favoriteOnly} onClick={() => setFavoriteOnly((value) => !value)}><Heart size={16} fill={favoriteOnly ? "currentColor" : "none"} /> Yêu thích</button></div>

      <div className="gallery-layout"><section className="gallery-main">
        <div className="gallery-subhead"><span>{showTemplates ? "KHÁM PHÁ ĐIỂM KHỞI ĐẦU" : `${filtered.length} PROMPT`}</span><span>{showTemplates ? `${starterResults.length} mẫu để bắt đầu` : "Chọn một thẻ để xem chi tiết"}</span></div>
        {showTemplates && <div className="starter-notice"><span className="starter-notice-icon"><Sparkles size={18} /></span><div><strong>Bắt đầu với một ý tưởng</strong><p>{syncState === "loading" ? "Đang tải thư viện từ Google Sheet. Trong lúc chờ, bạn có thể khám phá các mẫu bên dưới." : syncState === "error" ? "Chưa kết nối được Google Sheet. Bạn vẫn có thể tạo prompt và lưu bản nháp trong trình duyệt." : "Thư viện chưa có prompt. Chọn một mẫu để mở trình tạo, hoặc tạo từ trang trắng."}</p></div></div>}
        {showTemplates ? <div className="prompt-grid">{starterResults.map((item) => <article className={`prompt-card starter-card ${template?.category === item.category ? "selected" : ""}`} key={item.category} tabIndex={0} role="button" onClick={() => setActiveTemplate(item.category)} onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); setActiveTemplate(item.category); } }}><div className="card-cover"><Cover src={`illustrations/${item.category}.svg`} category={item.category} alt={`Minh hoạ ${item.title}`} /><span className="card-category">{categoryLabel(item.category)}</span></div><div className="card-body"><div className="card-type">MẪU GỢI Ý <span>·</span> {categoryLabel(item.category).toUpperCase()}</div><h3>{item.title}</h3><p>{item.subtitle}</p><div className="card-footer"><span className="card-tags">{item.tags.slice(0, 2).map((tag) => <small key={tag}>{tag}</small>)}</span><ArrowUpRight size={17} /></div></div></article>)}</div> : filtered.length ? <div className="prompt-grid">{filtered.map((prompt) => { const promptGroup = promptCategory(prompt); return <article className={`prompt-card ${current?.id === prompt.id ? "selected" : ""}`} key={prompt.id} tabIndex={0} role="button" onClick={() => onSelect(prompt)} onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); onSelect(prompt); } }}><div className="card-cover"><Cover src={coverFor(prompt)} category={promptGroup} alt={`Ảnh minh hoạ ${prompt.title}`} /><span className="card-category">{categoryLabel(promptGroup)}</span><button className={`card-favorite ${prompt.favorite ? "is-favorite" : ""}`} aria-label={prompt.favorite ? `Bỏ yêu thích ${prompt.title}` : `Yêu thích ${prompt.title}`} onClick={(event) => { event.stopPropagation(); onFavorite(prompt.id); }}><Heart size={18} fill={prompt.favorite ? "currentColor" : "none"} /></button></div><div className="card-body"><div className="card-type">{prompt.style || "PROMPT"} <span>·</span> {prompt.ratio || "Tự do"}</div><h3>{prompt.title}</h3><p>{prompt.notes || prompt.description || "Chưa có chú thích. Mở prompt để xem nội dung."}</p><div className="card-footer"><span className="card-tags">{(prompt.tags?.length ? prompt.tags : [prompt.subject]).slice(0, 2).map((tag) => <small key={tag}>{tag}</small>)}</span><ArrowUpRight size={17} /></div></div></article>; })}</div> : <div className="gallery-empty"><Search size={27} /><h3>Chưa tìm thấy prompt phù hợp</h3><p>Thử từ khoá khác hoặc đổi bộ lọc để xem thêm ý tưởng.</p><button onClick={() => { setSearch(""); setCategory("all"); setFavoriteOnly(false); }}>Xoá bộ lọc <ArrowRight size={16} /></button></div>}
      </section><aside className="prompt-inspector">
        {showTemplates && template ? <><div className="inspector-topline"><span>KHÁM PHÁ MẪU</span><span className="inspector-number">{String(starterTemplates.findIndex((item) => item.category === template.category) + 1).padStart(2, "0")} / 04</span></div><div className="inspector-cover"><Cover src={`illustrations/${template.category}.svg`} category={template.category} alt={`Minh hoạ ${template.title}`} /></div><div className="inspector-content"><span className="inspector-label"><Sparkles size={15} /> {categoryLabel(template.category)}</span><h2>{template.title}</h2><p className="inspector-summary">{template.subtitle}</p><div className="inspector-divider" /><div className="inspector-block"><h4>GHI CHÚ Ý TƯỞNG</h4><p>{template.note}</p></div><div className="inspector-block"><h4>NHÃN</h4><div className="inspector-tags">{template.tags.map((tag) => <span key={tag}>{tag}</span>)}</div></div><button className="primary-button inspector-primary" onClick={() => onUseTemplate(template)}>Dùng mẫu này <ArrowUpRight size={17} /></button><small className="inspector-footnote">Mẫu chỉ là gợi ý và chưa được lưu vào thư viện.</small></div></> : current ? <><div className="inspector-topline"><span>CHI TIẾT PROMPT</span><button className={`inspector-heart ${current.favorite ? "is-favorite" : ""}`} onClick={() => onFavorite(current.id)} aria-label={current.favorite ? "Bỏ yêu thích" : "Yêu thích"}><Heart size={18} fill={current.favorite ? "currentColor" : "none"} /></button></div><div className="inspector-cover"><Cover src={coverFor(current)} category={promptCategory(current)} alt={`Ảnh minh hoạ ${current.title}`} /></div><div className="inspector-content"><span className="inspector-label"><Check size={15} /> {categoryLabel(promptCategory(current))}</span><h2>{current.title}</h2><div className="inspector-meta"><span><Clock3 size={14} /> {current.created}</span><span>{current.style}</span></div><div className="inspector-divider" /><div className="inspector-block"><h4>CHÚ THÍCH</h4><p>{current.notes || "Chưa có chú thích cho prompt này."}</p></div><div className="inspector-block"><h4>NỘI DUNG PROMPT</h4><div className="inspector-prompt-text">{current.description || "Chưa có nội dung prompt."}</div><button className="inspector-copy" onClick={() => copyText(current.description, onToast, "Đã sao chép nội dung prompt")}><Copy size={15} /> Sao chép prompt</button></div><div className="inspector-block"><h4>NHÃN</h4><div className="inspector-tags">{(current.tags || []).length ? current.tags?.map((tag) => <span key={tag}>{tag}</span>) : <span>Chưa có nhãn</span>}</div></div><button className="primary-button inspector-primary" onClick={() => onEdit(current)}><Pencil size={16} /> Chỉnh sửa prompt <ArrowUpRight size={16} /></button><div className="inspector-actions"><button onClick={() => onCopy(current)}><Copy size={15} /> Nhân bản</button><button onClick={() => copyText(JSON.stringify(jsonForPrompt(current.data), null, 2), onToast, "Đã sao chép JSON")}><FileJson2 size={15} /> Copy JSON</button><button className="delete-action" onClick={() => onDelete(current.id)}><Trash2 size={15} /> Xoá</button></div></div></> : <div className="inspector-empty"><Sparkles size={26} /><h3>Chưa có prompt nào</h3><p>Chọn một thẻ hoặc tạo prompt mới để xem chi tiết tại đây.</p></div>}
      </aside></div>
    </div>
  </div>;
}
