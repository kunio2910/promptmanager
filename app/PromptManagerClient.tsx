"use client";

import { ChangeEvent, useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  Camera,
  ChevronDown,
  Cloud,
  Copy,
  Diamond,
  Download,
  Eye,
  FileJson2,
  FolderOpen,
  GripVertical,
  Image as ImageIcon,
  Library,
  Lightbulb,
  Moon,
  Palette,
  PawPrint,
  Pencil,
  Plus,
  Search,
  Settings,
  Shirt,
  Sparkles,
  Sun,
  Swords,
  Trash2,
  Upload,
  UserRound,
  Workflow,
  type LucideIcon,
} from "lucide-react";

type Screen = "create" | "library" | "json" | "settings";
type SettingsTab = "options" | "fields";
type PromptCategory = "character" | "scenery" | "action" | "animal";
type MediaType = "image" | "video";

function readStoredScreen(): Screen {
  // Read navigation state before the first client render so refresh keeps the active screen.
  if (typeof window === "undefined") return "create";
  const stored = window.localStorage.getItem("prompt-manager-screen");
  return stored === "create" || stored === "library" || stored === "json" || stored === "settings" ? stored : "create";
}

function readStoredCategory(): PromptCategory {
  if (typeof window === "undefined") return "character";
  const stored = window.localStorage.getItem("prompt-manager-category");
  return stored === "character" || stored === "scenery" || stored === "action" || stored === "animal" ? stored : "character";
}

type IconName =
  | "spark"
  | "folder"
  | "library"
  | "json"
  | "settings"
  | "plus"
  | "trash"
  | "edit"
  | "copy"
  | "eye"
  | "download"
  | "upload"
  | "search"
  | "chevron"
  | "arrow"
  | "person"
  | "image"
  | "workflow"
  | "shirt"
  | "sword"
  | "camera"
  | "sun"
  | "moon"
  | "palette"
  | "paw"
  | "diamond"
  | "grip"
  | "bulb"
  | "cloud";

type Group = {
  key: string;
  category?: PromptCategory;
  number: number;
  label: string;
  shortLabel: string;
  icon: IconName;
  fields: FieldConfig[];
};

type FieldConfig = {
  key: string;
  label: string;
  type: "text" | "select";
  options?: string[];
  optionGroup?: string;
  required?: boolean;
  placeholder?: string;
};

type PromptRecord = {
  id: number;
  title: string;
  subject: string;
  topic: string;
  category?: PromptCategory;
  mediaType?: MediaType;
  style: string;
  ratio: string;
  created: string;
  description: string;
  prompt?: string;
  negativePrompt?: string;
  parameters?: Record<string, string | number>;
  imageUrl?: string;
  imageUrls?: Partial<Record<PromptCategory, string>>;
  data: Record<string, string>;
};

type CloudSyncConfig = {
  apiUrl: string;
};

type CloudSyncState = "idle" | "saving" | "loading" | "success" | "error";

const defaultCloudSyncConfig: CloudSyncConfig = {
  apiUrl: "https://script.google.com/macros/s/AKfycbwTYtjLpcBuVaX_jDNMJB8NqmwffhTbsvLmaOWxngFYFyGZd9nT7BgnIuIMcJvOxsOgmQ/exec",
};

type PromptImageUrls = Record<PromptCategory, string>;

function promptImagesFromForm(form: Record<string, string>): PromptImageUrls {
  return {
    character: form.image_url_character || form.image_url || "",
    scenery: form.image_url_scenery || "",
    action: form.image_url_action || "",
    animal: form.image_url_animal || "",
  };
}

function promptImagesFromRecord(value: Partial<PromptRecord> & { id?: string | number; data?: Record<string, string> }): PromptImageUrls {
  const legacyImageUrl = value.imageUrl || value.data?.image_url || "";
  return {
    character: value.imageUrls?.character || value.data?.image_url_character || legacyImageUrl,
    scenery: value.imageUrls?.scenery || value.data?.image_url_scenery || "",
    action: value.imageUrls?.action || value.data?.image_url_action || "",
    animal: value.imageUrls?.animal || value.data?.image_url_animal || "",
  };
}

function formWithPromptImages(prompt: PromptRecord): Record<string, string> {
  const imageUrls = promptImagesFromRecord(prompt);
  return { ...prompt.data, image_url_character: imageUrls.character, image_url_scenery: imageUrls.scenery, image_url_action: imageUrls.action, image_url_animal: imageUrls.animal };
}

const categoryKeys = (category: PromptCategory | "all") => {
  const keys = groups.filter((group) => category === "all" || (group.category || "character") === category).flatMap((group) => group.fields.map((field) => field.key));
  return [...new Set([...keys, ...(category === "all" ? ["image_url_character", "image_url_scenery", "image_url_action", "image_url_animal"] : [`image_url_${category}`])])];
};

function categoryForm(form: Record<string, string>, category: PromptCategory): Record<string, string> {
  return Object.fromEntries(categoryKeys(category).filter((key) => form[key] !== undefined).map((key) => [key, form[key] || ""]));
}

function mediaTypeFor(form: Record<string, string>, category: PromptCategory): MediaType {
  const value = form[`${category}_media_type`] || form.media_type || "";
  return value.toLowerCase().includes("video") || value.toLowerCase().includes("clip") ? "video" : "image";
}

function ratioFor(form: Record<string, string>, category: PromptCategory): string {
  return category === "animal" ? form.animal_aspect_ratio || "" : category === "scenery" ? form.scenery_ratio || "" : form.aspect_ratio || form.action_aspect_ratio || "";
}

function negativePromptFor(form: Record<string, string>, category: PromptCategory): string {
  return category === "animal" ? form.animal_negative || "" : category === "scenery" ? form.scenery_negative || "" : category === "action" ? form.action_negative || "" : form.negative || "";
}

function normalizePromptRecord(value: Partial<PromptRecord> & { id?: string | number; data?: Record<string, string> }): PromptRecord {
  const imageUrls = promptImagesFromRecord(value);
  return {
    id: Number(value.id) || Date.now(),
    title: value.title || "Prompt mới",
    subject: value.subject || "Chưa đặt tên",
    topic: value.topic || "Nhân vật",
    category: value.category || (value.topic?.includes("động vật") ? "animal" : value.topic?.includes("cảnh") ? "scenery" : value.topic?.includes("hành") ? "action" : "character"),
    mediaType: value.mediaType || "image",
    style: value.style || "Realistic",
    ratio: value.ratio || "16:9",
    created: value.created || new Date().toLocaleString("vi-VN"),
    description: value.description || "",
    prompt: value.prompt || value.description || "",
    negativePrompt: value.negativePrompt || "",
    parameters: value.parameters || {},
    imageUrl: value.imageUrl || imageUrls.character,
    imageUrls,
    data: value.data || {},
  };
}

async function loadCloudData(config: CloudSyncConfig) {
  const url = new URL(config.apiUrl);
  url.searchParams.set("action", "load");
  const response = await fetch(url.toString(), { cache: "no-store" });
  const payload = await response.json() as { ok?: boolean; error?: string; prompts?: Partial<PromptRecord>[]; options?: Record<string, string[]>; fields?: Record<string, FieldConfig[]> };
  if (!response.ok || !payload.ok) throw new Error(payload.error || "Không thể tải dữ liệu từ Google Sheet");
  return payload;
}

async function syncCloudData(config: CloudSyncConfig, prompts: PromptRecord[], options: Record<string, string[]>, fields: Record<string, FieldConfig[]>) {
  const url = new URL(config.apiUrl);
  url.search = "";
  url.hash = "";
  const response = await fetch(url.toString(), {
    method: "POST",
    headers: { "Content-Type": "text/plain;charset=utf-8" },
    body: JSON.stringify({ action: "sync", prompts, options, fields }),
  });
  const payload = await response.json() as { ok?: boolean; error?: string; prompts?: Partial<PromptRecord>[]; options?: Record<string, string[]>; fields?: Record<string, FieldConfig[]> };
  if (!response.ok || !payload.ok) throw new Error(payload.error || "Không thể đồng bộ với Google Sheet");
  return payload;
}

const groups: Group[] = [
  {
    key: "subject",
    category: "character",
    number: 1,
    label: "Chủ thể (Subject)",
    shortLabel: "Chủ thể",
    icon: "person",
    fields: [
      { key: "name", label: "Tên nhân vật / đối tượng", type: "text" },
      { key: "age", label: "Tuổi", type: "select", options: ["Thiếu niên", "Trẻ em", "Trưởng thành", "Người cao tuổi"] },
      { key: "gender", label: "Giới tính", type: "select", options: ["Nam", "Nữ", "Không xác định"] },
      { key: "appearance", label: "Ngoại hình", type: "text" },
      { key: "expression", label: "Biểu cảm / Tư thế", type: "text" },
      { key: "pose", label: "Tư thế / hành động", type: "text" },
      { key: "ethnicity", label: "Dân tộc", type: "select", optionGroup: "subject", options: ["Dân tộc: Do Thái", "Dân tộc: La Mã", "Dân tộc: Trung Đông"] },
      { key: "profession", label: "Nghề nghiệp", type: "select", optionGroup: "subject", options: ["Nghề nghiệp: Người chăn chiên", "Nghề nghiệp: Chiến binh", "Nghề nghiệp: Vua"] },
      { key: "role", label: "Vai trò", type: "select", optionGroup: "subject", options: ["Vai trò: Nhân vật chính", "Vai trò: Nhân vật phụ", "Vai trò: Nhân vật nền"] },
      { key: "hair", label: "Kiểu tóc", type: "select", optionGroup: "subject", options: ["Tóc xoăn nâu", "Tóc dài đen", "Tóc ngắn vàng"] },
      { key: "eyes", label: "Màu mắt", type: "select", optionGroup: "subject", options: ["Mắt nâu", "Mắt xanh", "Mắt đen"] },
    ],
  },
  {
    key: "clothing",
    category: "character",
    number: 4,
    label: "Trang phục (Clothing)",
    shortLabel: "Trang phục",
    icon: "shirt",
    fields: [
      { key: "outfit", label: "Trang phục", type: "text" },
      { key: "color", label: "Màu sắc", type: "text" },
      { key: "accessories", label: "Phụ kiện", type: "text" },
      { key: "clothing_material", label: "Chất liệu", type: "select", optionGroup: "clothing", options: ["Da thuộc", "Vải thô", "Len"] },
      { key: "clothing_condition", label: "Tình trạng", type: "select", optionGroup: "clothing", options: ["Cũ, sờn", "Mới, sạch", "Trang trọng"] },
      { key: "outerwear", label: "Lớp áo ngoài", type: "text" },
      { key: "footwear", label: "Giày dép", type: "select", optionGroup: "clothing", options: ["Sandals da", "Giày da", "Chân trần"] },
      { key: "headwear", label: "Mũ / khăn trùm", type: "select", optionGroup: "clothing", options: ["Khăn trùm đầu", "Mũ vải", "Không có"] },
      { key: "gloves", label: "Găng tay", type: "select", optionGroup: "clothing", options: ["Găng tay da", "Găng tay vải", "Không có"] },
      { key: "jewelry", label: "Trang sức", type: "select", optionGroup: "clothing", options: ["Không có", "Bạc", "Vàng"] },
    ],
  },
  {
    key: "weapon_prop",
    category: "character",
    number: 5,
    label: "Vũ khí / Vật dụng (Weapon / Prop)",
    shortLabel: "Vũ khí / Vật dụng",
    icon: "sword",
    fields: [
      { key: "item", label: "Vũ khí / Vật dụng", type: "text" },
      { key: "description", label: "Mô tả thêm (tùy chọn)", type: "text" },
      { key: "secondary_item", label: "Vật dụng phụ", type: "text" },
      { key: "weapon_material", label: "Chất liệu", type: "select", optionGroup: "weapon_prop", options: ["Da thuộc", "Gỗ sồi", "Kim loại"] },
      { key: "weapon_condition", label: "Tình trạng", type: "select", optionGroup: "weapon_prop", options: ["Cũ, trầy xước", "Mới tinh", "Đã sử dụng"] },
      { key: "details", label: "Chi tiết hình dáng", type: "text" },
      { key: "count", label: "Số lượng", type: "text" },
    ],
  },
  {
    key: "environment",
    category: "scenery",
    number: 1,
    label: "Loại cảnh & Địa điểm",
    shortLabel: "Loại cảnh & Địa điểm",
    icon: "person",
    fields: [
      { key: "scene_type", label: "Loại cảnh", type: "select", optionGroup: "environment", options: ["Phong cảnh thiên nhiên", "Thành phố", "Nội thất", "Làng cổ"] },
      { key: "time", label: "Thời gian", type: "select", options: ["Hoàng hôn", "Bình minh", "Ban ngày", "Ban đêm"] },
    ],
  },
  {
    key: "scenery_location",
    category: "scenery",
    number: 2,
    label: "Địa điểm / Bối cảnh",
    shortLabel: "Địa điểm / Bối cảnh",
    icon: "image",
    fields: [
      { key: "location", label: "Địa danh / Vị trí", type: "text" },
      { key: "region", label: "Quốc gia / Khu vực (tùy chọn)", type: "text" },
      { key: "scene", label: "Mô tả tổng quát", type: "text" },
      { key: "background", label: "Phông nền", type: "text" },
      { key: "scale", label: "Quy mô cảnh", type: "select", optionGroup: "environment", options: ["Cận cảnh", "Không gian rộng", "Toàn cảnh"] },
    ],
  },
  {
    key: "camera",
    category: "character",
    number: 8,
    label: "Camera / Góc nhìn",
    shortLabel: "Camera / Góc nhìn",
    icon: "camera",
    fields: [
      { key: "shot", label: "Góc máy", type: "select", options: ["Close-up", "Medium Shot", "Full body", "Wide Shot"] },
      { key: "angle", label: "Góc nhìn", type: "select", options: ["Eye level", "Bird view", "Low angle", "Over shoulder"] },
      { key: "aspect_ratio", label: "Tỷ lệ khung hình", type: "select", options: ["16:9", "9:16", "1:1"] },
      { key: "motion", label: "Chuyển động", type: "select", options: ["Tĩnh", "Chuyển động nhẹ", "Hành động"] },
      { key: "depth_of_field", label: "Độ sâu trường ảnh", type: "select", optionGroup: "camera", options: ["Shallow DOF", "Deep DOF"] },
      { key: "focus", label: "Điểm lấy nét", type: "select", optionGroup: "camera", options: ["Nhân vật", "Đôi mắt", "Phong cảnh"] },
      { key: "composition", label: "Bố cục", type: "select", optionGroup: "camera", options: ["Centered composition", "Rule of thirds", "Leading lines"] },
    ],
  },
  {
    key: "lighting",
    category: "character",
    number: 7,
    label: "Ánh sáng (Lighting)",
    shortLabel: "Ánh sáng",
    icon: "sun",
    fields: [
      { key: "type", label: "", type: "select", options: ["Golden Hour", "Sunrise", "Sunset", "Soft Light", "Hard Light"] },
      { key: "direction", label: "Hướng sáng", type: "select", options: ["Từ phía sau & bên trái", "Từ phía trước", "Ánh sáng bên hông"] },
      { key: "intensity", label: "Cường độ", type: "select", options: ["Mạnh vừa", "Mềm", "Mạnh"] },
      { key: "source", label: "Nguồn sáng", type: "select", optionGroup: "lighting", options: ["Ánh sáng tự nhiên", "Ánh trăng", "Nến"] },
      { key: "temperature", label: "Nhiệt độ màu", type: "select", optionGroup: "lighting", options: ["Ấm", "Lạnh", "Trung tính"] },
      { key: "contrast", label: "Độ tương phản", type: "select", optionGroup: "lighting", options: ["Tương phản thấp", "Tương phản cao", "Cân bằng"] },
    ],
  },
  {
    key: "style",
    category: "character",
    number: 6,
    label: "Phong cách (Style)",
    shortLabel: "Phong cách",
    icon: "palette",
    fields: [
      { key: "style", label: "Phong cách", type: "select", options: ["Pixar / 3D Animation", "Realistic", "Photorealistic", "Fantasy", "Cinematic", "Anime"] },
      { key: "detail", label: "Độ chi tiết", type: "select", options: ["Cao", "Vừa", "Thấp"] },
      { key: "palette", label: "Bảng màu", type: "select", options: ["Ấm áp, tự nhiên", "Lạnh, tương phản", "Đơn sắc"] },
      { key: "reference", label: "Tham chiếu", type: "select", optionGroup: "style", options: ["Cinematic Realism", "Biblical Epic", "Soft Illustration"] },
      { key: "rendering", label: "Cách thể hiện", type: "select", optionGroup: "style", options: ["Detailed texture", "Matte Painting", "Clean render"] },
      { key: "texture", label: "Kết cấu", type: "select", optionGroup: "style", options: ["Da và vải chân thực", "Bề mặt mịn", "Nét vẽ thủ công"] },
      { key: "mood", label: "Tâm trạng hình ảnh", type: "text" },
    ],
  },
  {
    key: "quality",
    category: "character",
    number: 9,
    label: "Chất lượng (Quality)",
    shortLabel: "Chất lượng",
    icon: "diamond",
    fields: [
      { key: "resolution", label: "Độ phân giải", type: "select", options: ["8K", "4K", "2K"] },
      { key: "quality", label: "Chất lượng", type: "select", options: ["Ultra High Quality", "High Quality", "Masterpiece"] },
      { key: "negative", label: "Negative prompt (tùy chọn)", type: "text" },
      { key: "sharpness", label: "Độ sắc nét", type: "select", optionGroup: "quality", options: ["Sharp Focus", "Soft Focus", "Crisp details"] },
      { key: "hdr", label: "Dải tương phản", type: "select", optionGroup: "quality", options: ["High Dynamic Range", "HDR", "Natural range"] },
      { key: "render_engine", label: "Bộ máy render", type: "select", optionGroup: "quality", options: ["Global Illumination", "Ray Tracing", "Standard render"] },
      { key: "guidance", label: "Yêu cầu bổ sung", type: "text" },
    ],
  },
  {
    key: "character_details",
    category: "character",
    number: 2,
    label: "Chi tiết ngoại hình",
    shortLabel: "Chi tiết ngoại hình",
    icon: "person",
    fields: [
      { key: "hair_style", label: "Kiểu tóc", type: "text" },
      { key: "hair_color", label: "Màu tóc", type: "select", optionGroup: "character_details", options: ["Nâu", "Đen", "Vàng", "Bạc"] },
      { key: "beard", label: "Râu / Lông mặt", type: "select", optionGroup: "character_details", options: ["Không", "Râu ngắn", "Râu dài"] },
      { key: "eye_color", label: "Màu mắt", type: "text" },
      { key: "skin_tone", label: "Làn da", type: "select", optionGroup: "character_details", options: ["Rám nắng", "Sáng", "Nâu ấm", "Nhợt nhạt"] },
      { key: "distinctive_features", label: "Đặc điểm khác", type: "text" },
    ],
  },
  {
    key: "character_mood",
    category: "character",
    number: 3,
    label: "Góc nhìn & Thần thái",
    shortLabel: "Góc nhìn & Thần thái",
    icon: "person",
    fields: [
      { key: "character_pose", label: "Tư thế nhân vật", type: "text" },
      { key: "gaze", label: "Hướng nhìn", type: "select", optionGroup: "character_mood", options: ["Nhìn thẳng", "Nhìn xa xăm", "Nhìn sang trái", "Nhìn xuống"] },
      { key: "character_mood", label: "Thần thái", type: "select", optionGroup: "character_mood", options: ["Quyết tâm", "Bình tĩnh", "Buồn bã", "Hy vọng"] },
      { key: "head_direction", label: "Hướng đầu", type: "select", optionGroup: "character_mood", options: ["Chính diện", "Nghiêng trái", "Nghiêng phải", "Quay nhẹ ra sau"] },
    ],
  },
  {
    key: "scenery_weather",
    category: "scenery",
    number: 3,
    label: "Thời tiết & Bầu trời",
    shortLabel: "Thời tiết & Bầu trời",
    icon: "sun",
    fields: [
      { key: "weather", label: "Thời tiết", type: "select", optionGroup: "environment", options: ["Trời quang", "Có mây", "Mưa nhẹ", "Sương mù"] },
      { key: "season", label: "Mùa", type: "select", optionGroup: "environment", options: ["Mùa xuân", "Mùa hè", "Mùa thu", "Mùa đông"] },
      { key: "atmosphere", label: "Không khí", type: "select", optionGroup: "environment", options: ["Không khí ấm áp", "Không khí lạnh", "Không khí huyền bí"] },
      { key: "clouds", label: "Mây", type: "select", optionGroup: "scenery_weather", options: ["Ít mây", "Mây nhẹ", "Mây dày", "Mây giông"] },
      { key: "special_phenomenon", label: "Hiện tượng đặc biệt", type: "text" },
      { key: "sky_color", label: "Màu sắc bầu trời", type: "text" },
      { key: "environment_light", label: "Ánh sáng tổng thể", type: "select", optionGroup: "scenery_weather", options: ["Ánh sáng ấm", "Ánh sáng lạnh", "Ánh sáng khuếch tán"] },
    ],
  },
  {
    key: "scenery_terrain",
    category: "scenery",
    number: 4,
    label: "Địa hình & Cảnh quan",
    shortLabel: "Địa hình & Cảnh quan",
    icon: "diamond",
    fields: [
      { key: "terrain", label: "Địa hình chính", type: "text" },
      { key: "vegetation", label: "Thảm thực vật", type: "text" },
      { key: "water", label: "Nước", type: "text" },
      { key: "landmark", label: "Chi tiết nổi bật", type: "text" },
    ],
  },
  {
    key: "scenery_style",
    category: "scenery",
    number: 5,
    label: "Phong cách & Bố cục",
    shortLabel: "Phong cách & Bố cục",
    icon: "palette",
    fields: [
      { key: "scenery_style", label: "Phong cách", type: "select", optionGroup: "scenery_style", options: ["Realistic (Hiện thực)", "Cinematic", "Fantasy", "Matte Painting"] },
      { key: "scenery_composition", label: "Góc nhìn / Bố cục", type: "select", optionGroup: "scenery_style", options: ["Toàn cảnh rộng", "Góc thấp", "Góc cao", "Đường dẫn thị giác"] },
      { key: "scenery_ratio", label: "Tỷ lệ khung hình", type: "select", optionGroup: "scenery_style", options: ["16:9", "9:16", "1:1", "4:3"] },
      { key: "scenery_palette", label: "Bảng màu", type: "text" },
      { key: "scenery_detail", label: "Mức độ chi tiết", type: "select", optionGroup: "scenery_style", options: ["Cao", "Vừa", "Thấp"] },
    ],
  },
  {
    key: "scenery_other",
    category: "scenery",
    number: 6,
    label: "Khác",
    shortLabel: "Khác",
    icon: "spark",
    fields: [
      { key: "scenery_extra", label: "Yếu tố bổ sung", type: "text" },
      { key: "scenery_note", label: "Ghi chú (tùy chọn)", type: "text" },
      { key: "scenery_negative", label: "Negative prompt", type: "text" },
    ],
  },
  {
    key: "action_type",
    category: "action",
    number: 1,
    label: "Loại hành động",
    shortLabel: "Loại hành động",
    icon: "folder",
    fields: [
      { key: "action_type", label: "Chọn loại hành động", type: "select", optionGroup: "action_type", options: ["Chiến đấu", "Chạy", "Nhảy", "Tương tác", "Biểu diễn"] },
      { key: "action_intensity", label: "Cường độ hành động", type: "select", optionGroup: "action_type", options: ["Thấp", "Vừa", "Cao", "Cực cao"] },
    ],
  },
  {
    key: "action_main",
    category: "action",
    number: 2,
    label: "Mô tả hành động chính",
    shortLabel: "Mô tả hành động chính",
    icon: "json",
    fields: [
      { key: "main_action", label: "Hành động chính", type: "text" },
      { key: "action_details", label: "Chi tiết hành động", type: "text" },
      { key: "action_result", label: "Kết quả / Tác động", type: "text" },
    ],
  },
  {
    key: "action_poses",
    category: "action",
    number: 3,
    label: "Tư thế & Biểu cảm",
    shortLabel: "Tư thế & Biểu cảm",
    icon: "person",
    fields: [
      { key: "character_pose", label: "Tư thế nhân vật", type: "text" },
      { key: "character_expression", label: "Biểu cảm nhân vật", type: "text" },
      { key: "target_pose", label: "Tư thế đối tượng / Kẻ địch", type: "text" },
      { key: "target_expression", label: "Biểu cảm đối tượng / Kẻ địch", type: "text" },
    ],
  },
  {
    key: "action_direction",
    category: "action",
    number: 4,
    label: "Hướng chuyển động",
    shortLabel: "Hướng chuyển động",
    icon: "arrow",
    fields: [
      { key: "character_direction", label: "Hướng của nhân vật", type: "select", optionGroup: "action_direction", options: ["Từ trái sang phải", "Từ phải sang trái", "Tiến về phía trước"] },
      { key: "target_direction", label: "Hướng của đối tượng / Kẻ địch", type: "select", optionGroup: "action_direction", options: ["Đổ ngã về phía sau", "Tiến lại gần", "Bỏ chạy"] },
      { key: "action_camera", label: "Góc máy theo chuyển động", type: "select", optionGroup: "action_direction", options: ["Theo hướng hành động (tracking shot)", "Pan theo chủ thể", "Góc máy cố định"] },
    ],
  },
  {
    key: "action_timing",
    category: "action",
    number: 5,
    label: "Thời điểm của hành động",
    shortLabel: "Thời điểm của hành động",
    icon: "sun",
    fields: [
      { key: "action_start", label: "Thời điểm bắt đầu", type: "select", optionGroup: "action_timing", options: ["Khoảnh khắc kéo ná", "Chuẩn bị ra đòn", "Lấy đà"] },
      { key: "action_peak", label: "Thời điểm cao trào", type: "select", optionGroup: "action_timing", options: ["Viên đá rời ná", "Khoảnh khắc va chạm", "Đòn đánh mạnh nhất"] },
      { key: "action_end", label: "Thời điểm kết thúc", type: "select", optionGroup: "action_timing", options: ["Goliát ngã xuống", "Đối tượng lùi lại", "Bụi tan dần"] },
    ],
  },
  {
    key: "action_prop",
    category: "action",
    number: 6,
    label: "Vũ khí / Công cụ",
    shortLabel: "Vũ khí / Công cụ",
    icon: "sword",
    fields: [
      { key: "action_prop", label: "Vũ khí / Công cụ sử dụng", type: "text" },
      { key: "prop_hand", label: "Vị trí sử dụng", type: "select", optionGroup: "action_prop", options: ["Tay phải", "Tay trái", "Hai tay"] },
      { key: "prop_description", label: "Mô tả thêm (tùy chọn)", type: "text" },
    ],
  },
  {
    key: "action_effects",
    category: "action",
    number: 7,
    label: "Hiệu ứng bổ sung",
    shortLabel: "Hiệu ứng bổ sung",
    icon: "spark",
    fields: [
      { key: "motion_effect", label: "Hiệu ứng chuyển động", type: "select", optionGroup: "action_effects", options: ["Làm mờ chuyển động nhẹ", "Vệt chuyển động rõ", "Không hiệu ứng"] },
      { key: "impact_effect", label: "Hiệu ứng va chạm", type: "select", optionGroup: "action_effects", options: ["Bụi bay khi va chạm", "Tia sáng", "Mảnh vỡ", "Không có"] },
      { key: "sound_effect", label: "Hiệu ứng âm thanh (gợi ý)", type: "text" },
    ],
  },
  {
    key: "action_other",
    category: "action",
    number: 8,
    label: "Khác",
    shortLabel: "Khác",
    icon: "diamond",
    fields: [
      { key: "action_lighting", label: "Yếu tố bổ sung", type: "text" },
      { key: "action_note", label: "Ghi chú (tùy chọn)", type: "text" },
    ],
  },
  {
    key: "action_output",
    category: "action",
    number: 9,
    label: "Đầu ra ảnh / video",
    shortLabel: "Đầu ra",
    icon: "camera",
    fields: [
      { key: "action_subject", label: "Chủ thể chính", type: "text", required: true },
      { key: "action_scene", label: "Bối cảnh", type: "text", required: true },
      { key: "action_media_type", label: "Loại đầu ra", type: "select", options: ["Image", "Video"] },
      { key: "action_duration", label: "Thời lượng (giây)", type: "text" },
      { key: "action_fps", label: "FPS", type: "text" },
      { key: "action_resolution", label: "Độ phân giải", type: "text" },
      { key: "action_aspect_ratio", label: "Tỷ lệ khung hình", type: "select", options: ["16:9", "9:16", "1:1", "4:3"] },
      { key: "action_camera_motion", label: "Chuyển động camera", type: "text" },
      { key: "action_subject_motion", label: "Chuyển động chủ thể", type: "text" },
      { key: "action_environment_motion", label: "Chuyển động môi trường", type: "text" },
      { key: "action_start_frame", label: "Khung hình đầu", type: "text" },
      { key: "action_end_frame", label: "Khung hình cuối", type: "text" },
      { key: "action_continuity", label: "Khóa liên tục / nhận dạng", type: "text" },
      { key: "action_negative", label: "Negative prompt", type: "text" },
      { key: "action_seed", label: "Seed (tùy chọn)", type: "text" },
    ],
  },
];

groups.push(
  {
    key: "animal_subject",
    category: "animal",
    number: 1,
    label: "Loài & Chủ thể (Species)",
    shortLabel: "Loài & Chủ thể",
    icon: "paw",
    fields: [
      { key: "animal_species", label: "Loài động vật", type: "select", optionGroup: "animal_subject", options: ["Sói", "Mèo", "Chó", "Ngựa", "Hươu", "Chim", "Sư tử"] },
      { key: "animal_breed", label: "Giống / Biến thể", type: "text" },
      { key: "animal_name", label: "Tên riêng (tùy chọn)", type: "text" },
      { key: "animal_sex", label: "Giới tính", type: "select", optionGroup: "animal_subject", options: ["Đực", "Cái", "Không xác định"] },
      { key: "animal_age", label: "Độ tuổi", type: "select", optionGroup: "animal_subject", options: ["Con non", "Trưởng thành", "Già"] },
      { key: "animal_count", label: "Số lượng", type: "text" },
    ],
  },
  {
    key: "animal_appearance",
    category: "animal",
    number: 2,
    label: "Ngoại hình & Giải phẫu",
    shortLabel: "Ngoại hình & Giải phẫu",
    icon: "person",
    fields: [
      { key: "animal_size", label: "Kích thước", type: "select", optionGroup: "animal_appearance", options: ["Nhỏ", "Trung bình", "Lớn", "Khổng lồ"] },
      { key: "animal_body", label: "Dáng cơ thể", type: "text" },
      { key: "animal_coat", label: "Bộ lông / Da", type: "text" },
      { key: "animal_colors", label: "Màu sắc", type: "text" },
      { key: "animal_markings", label: "Hoa văn / Dấu hiệu", type: "text" },
      { key: "animal_eyes", label: "Mắt", type: "text" },
      { key: "animal_ears", label: "Tai / Sừng", type: "text" },
      { key: "animal_tail", label: "Đuôi", type: "text" },
      { key: "animal_features", label: "Đặc điểm nổi bật", type: "text" },
    ],
  },
  {
    key: "animal_pose",
    category: "animal",
    number: 3,
    label: "Tư thế & Biểu cảm",
    shortLabel: "Tư thế & Biểu cảm",
    icon: "person",
    fields: [
      { key: "animal_pose", label: "Tư thế", type: "text" },
      { key: "animal_expression", label: "Biểu cảm / Trạng thái", type: "text" },
      { key: "animal_gaze", label: "Hướng nhìn", type: "select", optionGroup: "animal_pose", options: ["Nhìn thẳng", "Nhìn sang trái", "Nhìn sang phải", "Nhìn lên", "Nhìn xuống"] },
      { key: "animal_stance", label: "Dáng đứng / Di chuyển", type: "select", optionGroup: "animal_pose", options: ["Đứng vững", "Nằm nghỉ", "Đang chạy", "Đang bay", "Đang nhảy"] },
      { key: "animal_action", label: "Hành động chính", type: "text" },
    ],
  },
  {
    key: "animal_habitat",
    category: "animal",
    number: 4,
    label: "Môi trường sống (Habitat)",
    shortLabel: "Môi trường sống",
    icon: "image",
    fields: [
      { key: "animal_habitat", label: "Loại môi trường", type: "select", optionGroup: "animal_habitat", options: ["Rừng", "Đồng cỏ", "Sa mạc", "Núi", "Đại dương", "Bắc cực", "Đầm lầy"] },
      { key: "animal_location", label: "Địa điểm cụ thể", type: "text" },
      { key: "animal_terrain", label: "Địa hình", type: "text" },
      { key: "animal_vegetation", label: "Thực vật xung quanh", type: "text" },
      { key: "animal_time", label: "Thời gian", type: "select", optionGroup: "animal_habitat", options: ["Bình minh", "Ban ngày", "Hoàng hôn", "Ban đêm"] },
      { key: "animal_weather", label: "Thời tiết", type: "select", optionGroup: "animal_habitat", options: ["Trời quang", "Mây nhẹ", "Mưa", "Tuyết", "Sương mù"] },
    ],
  },
  {
    key: "animal_behavior",
    category: "animal",
    number: 5,
    label: "Hành vi & Tương tác",
    shortLabel: "Hành vi & Tương tác",
    icon: "workflow",
    fields: [
      { key: "animal_behavior", label: "Hành vi", type: "text" },
      { key: "animal_interaction", label: "Tương tác với môi trường", type: "text" },
      { key: "animal_companion", label: "Con vật / Chủ thể đi cùng", type: "text" },
      { key: "animal_movement", label: "Chuyển động", type: "select", optionGroup: "animal_behavior", options: ["Tĩnh", "Chuyển động nhẹ", "Nhanh và mạnh", "Bay lượn"] },
      { key: "animal_sound", label: "Âm thanh gợi ý", type: "text" },
    ],
  },
  {
    key: "animal_camera",
    category: "animal",
    number: 6,
    label: "Camera & Bố cục",
    shortLabel: "Camera & Bố cục",
    icon: "camera",
    fields: [
      { key: "animal_shot", label: "Góc máy", type: "select", optionGroup: "animal_camera", options: ["Close-up", "Medium Shot", "Full body", "Wide Shot"] },
      { key: "animal_angle", label: "Góc nhìn", type: "select", optionGroup: "animal_camera", options: ["Eye level", "Low angle", "Bird view", "Side view"] },
      { key: "animal_aspect_ratio", label: "Tỷ lệ khung hình", type: "select", optionGroup: "animal_camera", options: ["16:9", "9:16", "1:1", "4:3"] },
      { key: "animal_focus", label: "Điểm lấy nét", type: "select", optionGroup: "animal_camera", options: ["Đôi mắt", "Toàn thân", "Chuyển động", "Môi trường"] },
      { key: "animal_depth", label: "Độ sâu trường ảnh", type: "select", optionGroup: "animal_camera", options: ["Shallow DOF", "Deep DOF"] },
      { key: "animal_composition", label: "Bố cục", type: "select", optionGroup: "animal_camera", options: ["Rule of thirds", "Centered composition", "Leading lines", "Negative space"] },
    ],
  },
  {
    key: "animal_style",
    category: "animal",
    number: 7,
    label: "Phong cách & Ánh sáng",
    shortLabel: "Phong cách & Ánh sáng",
    icon: "palette",
    fields: [
      { key: "animal_style", label: "Phong cách", type: "select", optionGroup: "animal_style", options: ["Wildlife Photography", "Documentary", "Cinematic", "Fantasy", "Watercolor", "3D Animation"] },
      { key: "animal_palette", label: "Bảng màu", type: "text" },
      { key: "animal_lighting", label: "Ánh sáng", type: "select", optionGroup: "animal_style", options: ["Golden Hour", "Ánh sáng tự nhiên", "Ánh trăng", "Ánh sáng kịch tính", "Soft Light"] },
      { key: "animal_mood", label: "Không khí / Tâm trạng", type: "text" },
      { key: "animal_texture", label: "Độ chân thực kết cấu", type: "text" },
    ],
  },
  {
    key: "animal_quality",
    category: "animal",
    number: 8,
    label: "Chất lượng & Ràng buộc",
    shortLabel: "Chất lượng & Ràng buộc",
    icon: "diamond",
    fields: [
      { key: "animal_resolution", label: "Độ phân giải", type: "select", optionGroup: "animal_quality", options: ["8K", "4K", "2K"] },
      { key: "animal_detail", label: "Mức độ chi tiết", type: "select", optionGroup: "animal_quality", options: ["Cao", "Vừa", "Thấp"] },
      { key: "animal_quality", label: "Chất lượng", type: "select", optionGroup: "animal_quality", options: ["Ultra High Quality", "High Quality", "Masterpiece"] },
      { key: "animal_negative", label: "Negative prompt", type: "text" },
      { key: "animal_background", label: "Yêu cầu nền / Bổ sung", type: "text" },
    ],
  },
);

const animalSuggestedForm: Record<string, string> = {
  animal_species: "Sói xám",
  animal_breed: "Sói Bắc Mỹ",
  animal_name: "",
  animal_sex: "Không xác định",
  animal_age: "Trưởng thành",
  animal_count: "1",
  animal_size: "Lớn",
  animal_body: "Cơ thể săn chắc, chân dài",
  animal_coat: "Lông dày, mềm",
  animal_colors: "Xám bạc, trắng",
  animal_markings: "Mặt nạ trắng, lưng sẫm",
  animal_eyes: "Vàng hổ phách",
  animal_ears: "Tai dựng",
  animal_tail: "Đuôi dài rậm",
  animal_features: "Ánh mắt cảnh giác, răng nanh rõ",
  animal_pose: "Đứng trên bốn chân",
  animal_expression: "Tò mò, cảnh giác",
  animal_gaze: "Nhìn về phía trước",
  animal_stance: "Tư thế vững vàng",
  animal_action: "Đang bước chậm",
  animal_habitat: "Rừng thông hoang dã",
  animal_location: "Bìa rừng phủ tuyết",
  animal_terrain: "Đất đá và tuyết mỏng",
  animal_vegetation: "Cây thông, bụi thấp",
  animal_time: "Hoàng hôn",
  animal_weather: "Sương mù nhẹ",
  animal_behavior: "Theo dõi môi trường xung quanh",
  animal_interaction: "Tương tác tự nhiên với môi trường",
  animal_companion: "",
  animal_movement: "Chuyển động tự nhiên",
  animal_sound: "Tiếng gầm khẽ",
  animal_shot: "Medium Shot",
  animal_angle: "Eye level",
  animal_aspect_ratio: "16:9",
  animal_focus: "Đôi mắt",
  animal_depth: "Shallow DOF",
  animal_composition: "Rule of thirds",
  animal_style: "Wildlife Photography",
  animal_palette: "Xám lạnh, xanh rừng, trắng tuyết",
  animal_lighting: "Golden Hour",
  animal_mood: "Hoang dã, hùng vĩ",
  animal_texture: "Chi tiết lông chân thực",
  animal_resolution: "8K",
  animal_detail: "Cao",
  animal_quality: "Ultra High Quality",
  animal_negative: "blur, low quality, deformed anatomy, extra limbs, watermark, text",
  animal_background: "Phông nền tự nhiên, không vật thể nhân tạo",
};

const defaultForm: Record<string, string> = {
  ...animalSuggestedForm,
  name: "David",
  age: "Thiếu niên",
  gender: "Nam",
  appearance: "Tóc xoăn nâu, mặt nâu, khuôn mặt hiền hậu, làn da rám nắng",
  expression: "Quyết tâm, nhìn xa xăm, đứng vững",
  pose: "Đứng vững, tay cầm ná, hơi nghiêng về phía trước",
  ethnicity: "Dân tộc: Do Thái",
  profession: "Nghề nghiệp: Người chăn chiên",
  role: "Vai trò: Nhân vật chính",
  hair: "Tóc xoăn nâu",
  eyes: "Mắt nâu",
  outfit: "Áo choàng chăn chiên truyền thống",
  color: "Nâu đất, be",
  accessories: "Túi da nhỏ đeo bên hông",
  clothing_material: "Da thuộc",
  clothing_condition: "Cũ, sờn",
  outerwear: "Áo choàng len",
  footwear: "Sandals da",
  headwear: "Khăn trùm đầu",
  gloves: "Không có",
  jewelry: "Không có",
  item: "Ná (sling)",
  description: "Ná da, dây thừng bện",
  secondary_item: "Túi da nhỏ",
  weapon_material: "Da thuộc",
  weapon_condition: "Cũ, trầy xước",
  details: "Dây da bện, tay cầm vừa vặn",
  count: "1",
  location: "Thung lũng đá",
  time: "Hoàng hôn",
  weather: "Trời quang",
  scene: "Đồi đá, bụi cây khô, xa xa là những ngọn đồi",
  season: "Mùa thu",
  atmosphere: "Không khí ấm áp",
  background: "Những dãy núi mờ ở đường chân trời",
  scale: "Không gian rộng",
  shot: "Medium Shot",
  angle: "Eye level",
  aspect_ratio: "16:9",
  motion: "Tĩnh",
  depth_of_field: "Shallow DOF",
  focus: "Đôi mắt",
  composition: "Rule of thirds",
  type: "Golden Hour",
  direction: "Từ phía sau & bên trái",
  intensity: "Mạnh vừa",
  source: "Ánh sáng tự nhiên",
  temperature: "Ấm",
  contrast: "Tương phản thấp",
  style: "Pixar / 3D Animation",
  detail: "Cao",
  palette: "Ấm áp, tự nhiên",
  reference: "Cinematic Realism",
  rendering: "Detailed texture",
  texture: "Da và vải chân thực",
  mood: "Hùng tráng, chân thành, giàu hy vọng",
  resolution: "8K",
  quality: "Ultra High Quality",
  negative: "blur, low quality, bad anatomy, watermark, text",
  sharpness: "Sharp Focus",
  hdr: "High Dynamic Range",
  render_engine: "Global Illumination",
  guidance: "Không chữ, không logo, giữ đúng tỷ lệ cơ thể",
  hair_style: "Tóc xoăn ngắn",
  hair_color: "Nâu",
  beard: "Không",
  eye_color: "Nâu",
  skin_tone: "Rám nắng",
  distinctive_features: "Không có sẹo, dáng người mảnh mai",
  gaze: "Nhìn xa xăm",
  character_mood: "Quyết tâm",
  head_direction: "Chính diện",
  scene_type: "Phong cảnh thiên nhiên",
  region: "Do Thái",
  clouds: "Ít mây",
  special_phenomenon: "Không có",
  sky_color: "Cam, vàng, hồng phạt",
  environment_light: "Ánh sáng ấm",
  terrain: "Vách núi đá, thung lũng",
  vegetation: "Cây bụi, cỏ khô, vài cây nhỏ",
  water: "Dòng suối nhỏ",
  landmark: "Những tảng đá lớn, con đường mòn ven suối",
  scenery_style: "Realistic (Hiện thực)",
  scenery_composition: "Toàn cảnh rộng",
  scenery_ratio: "16:9",
  scenery_palette: "Vàng cam, nâu đất, xanh olive",
  scenery_detail: "Cao",
  scenery_extra: "Không có người, không công trình",
  scenery_note: "Tạo cảm giác yên bình, hùng vĩ",
  action_type: "Chiến đấu",
  action_intensity: "Cao",
  main_action: "David dùng ná bắn đá vào trán Goliát.",
  action_details: "David xoay ná, thả viên đá với lực mạnh và chính xác.",
  action_result: "Goliát ngã xuống, David giành chiến thắng.",
  character_pose: "Đứng vững, tay giương ná",
  character_expression: "Tập trung, quyết tâm",
  target_pose: "Ngã ngửa về phía sau",
  target_expression: "Ngạc nhiên, đau đớn",
  character_direction: "Từ trái sang phải",
  target_direction: "Đổ ngã về phía sau",
  action_camera: "Theo hướng hành động (tracking shot)",
  action_start: "Khoảnh khắc kéo ná",
  action_peak: "Viên đá rời ná",
  action_end: "Goliát ngã xuống",
  action_prop: "Ná và đá",
  prop_hand: "Tay phải",
  prop_description: "Viên đá tròn, kích thước vừa tay",
  motion_effect: "Làm mờ chuyển động nhẹ",
  impact_effect: "Bụi bay khi Goliát ngã",
  sound_effect: "Âm gió xé, tiếng va đập mạnh",
  action_lighting: "Ánh sáng mạnh từ phía sau David",
  action_note: "Nhấn mạnh sự tương phản giữa yếu và mạnh",
};

const blankForm: Record<string, string> = Object.fromEntries(Object.keys(defaultForm).map((key) => [key, ""]));

const initialPrompts: PromptRecord[] = [];

const optionLists: Record<string, string[]> = {
  subject: ["David", "Moses (Môsê)", "Jesus (Chúa Giêsu)", "Noah (Nô-ê)", "Saint Joseph (Thánh Giuse)", "Angel (Thiên thần)", "Shepherd (Người chăn chiên)", "King (Vua)"],
  clothing: ["Áo choàng chăn chiên", "Giáp", "Áo sơ mi", "Váy", "Quần", "Giày", "Khăn choàng", "Mũ", "Găng tay", "Trang sức", "Phụ kiện", "Màu sắc", "Chất liệu"],
  weapon_prop: ["Kiếm", "Khiên", "Cung", "Giáo", "Ná", "Sách", "Thánh giá", "Đèn lồng", "Bản đồ", "Gậy", "Hoa", "Nhạc cụ", "Ba lô", "Bình nước"],
  environment: ["Sa mạc", "Rừng", "Biển", "Núi", "Thành phố", "Đền thờ", "Lâu đài", "Đồng cỏ", "Hang động", "Bầu trời", "Mùa", "Thời tiết", "Thời gian", "Không khí"],
  camera: ["Close-up", "Medium", "Full body", "Wide", "Bird view", "Low angle", "Eye level", "Over shoulder", "16:9", "9:16", "1:1", "DOF", "Motion"],
  lighting: ["Golden Hour", "Sunrise", "Sunset", "Soft Light", "Hard Light", "Rim Light", "Studio", "Volumetric", "Moonlight", "Candle Light", "HDR"],
  style: ["Realistic", "Photorealistic", "Pixar", "Disney", "Anime", "Fantasy", "Cinematic", "Oil Painting", "Watercolor", "3D", "Low Poly", "Concept Art"],
  quality: ["8K", "Ultra Detail", "Masterpiece", "High Quality", "Sharp Focus", "Global Illumination", "Ray Tracing", "HDR"],
};

const expandedOptionLists: Record<string, string[]> = {
  subject: [...optionLists.subject, "Dân tộc: Do Thái", "Dân tộc: La Mã", "Dân tộc: Trung Đông", "Nghề nghiệp: Người chăn chiên", "Nghề nghiệp: Chiến binh", "Nghề nghiệp: Vua", "Vai trò: Nhân vật chính", "Vai trò: Nhân vật phụ", "Vai trò: Nhân vật nền", "Tóc xoăn nâu", "Tóc dài đen", "Tóc ngắn vàng", "Mắt nâu", "Mắt xanh", "Mắt đen"],
  clothing: [...optionLists.clothing, "Áo choàng len", "Áo giáp da", "Áo vải lanh", "Quần nâu", "Sandals da", "Giày da", "Chân trần", "Khăn trùm đầu", "Mũ vải", "Găng tay da", "Găng tay vải", "Không có", "Bạc", "Vàng", "Da thuộc", "Vải thô", "Len", "Cũ, sờn", "Mới, sạch", "Trang trọng"],
  weapon_prop: [...optionLists.weapon_prop, "Ná da", "Kiếm đồng", "Khiên gỗ", "Gậy gỗ", "Đá cuội", "Dây thừng", "Da thuộc", "Gỗ sồi", "Kim loại", "Cũ, trầy xước", "Mới tinh", "Đã sử dụng"],
  environment: [...optionLists.environment, "Phong cảnh thiên nhiên", "Thành phố", "Nội thất", "Làng cổ", "Thung lũng đá", "Đồng bằng", "Con đường núi", "Mùa xuân", "Mùa hè", "Mùa thu", "Mùa đông", "Trời quang", "Nhiều mây", "Sương mù", "Không khí ấm áp", "Không khí lạnh", "Không khí huyền bí", "Cận cảnh", "Không gian rộng", "Toàn cảnh"],
  camera: [...optionLists.camera, "Extreme Close-up", "Medium Shot", "Full Shot", "Top-down", "Three-quarter view", "Shallow DOF", "Deep DOF", "Nhân vật", "Đôi mắt", "Phong cảnh", "Centered composition", "Rule of thirds", "Leading lines"],
  lighting: [...optionLists.lighting, "Warm sunlight", "Cool moonlight", "Backlight", "Side light", "Low contrast", "High contrast", "Cân bằng", "Ánh sáng tự nhiên", "Ánh trăng", "Nến", "Ấm", "Lạnh", "Trung tính"],
  style: [...optionLists.style, "Pixar / 3D Animation", "Dark Fantasy", "Biblical Epic", "Cinematic Realism", "Soft Illustration", "Matte Painting", "Detailed texture", "Clean render", "Da và vải chân thực", "Bề mặt mịn", "Nét vẽ thủ công"],
  quality: [...optionLists.quality, "Ultra High Quality", "High Dynamic Range", "Natural range", "Crisp details", "Soft Focus", "Standard render", "Không chữ", "Không logo", "Giữ đúng tỷ lệ cơ thể"],
  character_details: ["Nâu", "Đen", "Vàng", "Bạc", "Không", "Râu ngắn", "Râu dài", "Rám nắng", "Sáng", "Nâu ấm", "Nhợt nhạt"],
  character_mood: ["Nhìn thẳng", "Nhìn xa xăm", "Nhìn sang trái", "Nhìn xuống", "Quyết tâm", "Bình tĩnh", "Buồn bã", "Hy vọng", "Chính diện", "Nghiêng trái", "Nghiêng phải", "Quay nhẹ ra sau"],
  scenery_weather: ["Ít mây", "Mây nhẹ", "Mây dày", "Mây giông", "Ánh sáng ấm", "Ánh sáng lạnh", "Ánh sáng khuếch tán"],
  scenery_style: ["Realistic (Hiện thực)", "Cinematic", "Fantasy", "Matte Painting", "Toàn cảnh rộng", "Góc thấp", "Góc cao", "Đường dẫn thị giác", "16:9", "9:16", "1:1", "4:3", "Cao", "Vừa", "Thấp"],
  action_type: ["Chiến đấu", "Chạy", "Nhảy", "Tương tác", "Biểu diễn", "Thấp", "Vừa", "Cao", "Cực cao"],
  action_direction: ["Từ trái sang phải", "Từ phải sang trái", "Tiến về phía trước", "Đổ ngã về phía sau", "Tiến lại gần", "Bỏ chạy", "Theo hướng hành động (tracking shot)", "Pan theo chủ thể", "Góc máy cố định"],
  action_timing: ["Khoảnh khắc kéo ná", "Chuẩn bị ra đòn", "Lấy đà", "Viên đá rời ná", "Khoảnh khắc va chạm", "Đòn đánh mạnh nhất", "Goliát ngã xuống", "Đối tượng lùi lại", "Bụi tan dần"],
  action_prop: ["Tay phải", "Tay trái", "Hai tay"],
  action_effects: ["Làm mờ chuyển động nhẹ", "Vệt chuyển động rõ", "Không hiệu ứng", "Bụi bay khi va chạm", "Tia sáng", "Mảnh vỡ", "Không có"],
  animal_subject: ["Sói", "Mèo", "Chó", "Ngựa", "Hươu", "Chim", "Sư tử", "Đực", "Cái", "Không xác định", "Con non", "Trưởng thành", "Già"],
  animal_appearance: ["Nhỏ", "Trung bình", "Lớn", "Khổng lồ"],
  animal_pose: ["Nhìn thẳng", "Nhìn sang trái", "Nhìn sang phải", "Nhìn lên", "Nhìn xuống", "Đứng vững", "Nằm nghỉ", "Đang chạy", "Đang bay", "Đang nhảy"],
  animal_habitat: ["Rừng", "Đồng cỏ", "Sa mạc", "Núi", "Đại dương", "Bắc cực", "Đầm lầy", "Bình minh", "Ban ngày", "Hoàng hôn", "Ban đêm", "Trời quang", "Mây nhẹ", "Mưa", "Tuyết", "Sương mù"],
  animal_behavior: ["Tĩnh", "Chuyển động nhẹ", "Nhanh và mạnh", "Bay lượn"],
  animal_camera: ["Close-up", "Medium Shot", "Full body", "Wide Shot", "Eye level", "Low angle", "Bird view", "Side view", "16:9", "9:16", "1:1", "4:3", "Đôi mắt", "Toàn thân", "Chuyển động", "Môi trường", "Shallow DOF", "Deep DOF", "Rule of thirds", "Centered composition", "Leading lines", "Negative space"],
  animal_style: ["Wildlife Photography", "Documentary", "Cinematic", "Fantasy", "Watercolor", "3D Animation", "Golden Hour", "Ánh sáng tự nhiên", "Ánh trăng", "Ánh sáng kịch tính", "Soft Light"],
  animal_quality: ["8K", "4K", "2K", "Cao", "Vừa", "Thấp", "Ultra High Quality", "High Quality", "Masterpiece"],
};

const promptCategories: { key: PromptCategory; label: string; icon: IconName }[] = [
  { key: "character", label: "Tạo nhân vật", icon: "person" },
  { key: "scenery", label: "Tạo cảnh vật", icon: "image" },
  { key: "action", label: "Tạo hành động", icon: "workflow" },
  { key: "animal", label: "Tạo động vật", icon: "paw" },
];

const iconComponents: Record<IconName, LucideIcon> = {
  spark: Sparkles,
  folder: FolderOpen,
  library: Library,
  json: FileJson2,
  settings: Settings,
  plus: Plus,
  trash: Trash2,
  edit: Pencil,
  copy: Copy,
  eye: Eye,
  download: Download,
  upload: Upload,
  search: Search,
  chevron: ChevronDown,
  arrow: ArrowRight,
  person: UserRound,
  image: ImageIcon,
  workflow: Workflow,
  shirt: Shirt,
  sword: Swords,
  camera: Camera,
  sun: Sun,
  moon: Moon,
  palette: Palette,
  paw: PawPrint,
  diamond: Diamond,
  grip: GripVertical,
  bulb: Lightbulb,
  cloud: Cloud,
};

function Icon({ name, size = 18, strokeWidth = 1.8 }: { name: IconName; size?: number; strokeWidth?: number }) {
  const IconComponent = iconComponents[name];
  return <IconComponent className={`icon icon-${name}`} size={size} strokeWidth={strokeWidth} aria-hidden="true" />;
}

function Stepper({ current }: { current: number }) {
  const steps = ["Nhập thông tin", "Xuất JSON", "Sinh prompt (AI Tool)", "Lưu lại"];
  return (
    <div className="stepper">
      {steps.map((step, index) => (
        <div className="step-wrap" key={step}>
          <div className={`step ${current === index + 1 ? "active" : ""}`}>
            <span className="step-number">{index + 1}</span>
            <span>{step}</span>
          </div>
          {index < steps.length - 1 && <span className="step-arrow">→</span>}
        </div>
      ))}
    </div>
  );
}

function CloudSyncDialog({ config, syncState, onClose, onSaveAndSync }: { config: CloudSyncConfig; syncState: CloudSyncState; onClose: () => void; onSaveAndSync: (config: CloudSyncConfig) => void }) {
  const isBusy = syncState === "saving" || syncState === "loading";
  return (
    <div className="sync-backdrop" role="presentation">
      <div className="sync-dialog" role="dialog" aria-modal="true" aria-labelledby="sync-dialog-title">
        <div className="panel-heading"><h2 id="sync-dialog-title"><Icon name="cloud" size={20} /> Google Sheet</h2><button className="dialog-close" onClick={onClose} aria-label="Đóng">×</button></div>
        <p className="sync-description">Chế độ công khai đã bật. Website sẽ tự động đọc và đồng bộ dữ liệu với Google Sheet mà không cần nhập API Token.</p>
        <div className="sync-public-url"><span>Apps Script Web App</span><code>{config.apiUrl}</code></div>
        <div className="sync-dialog-actions"><button className="outline-button" onClick={onClose} disabled={isBusy}>Đóng</button><button className="primary-button" onClick={() => onSaveAndSync(config)} disabled={isBusy}><Icon name="cloud" size={18} />{isBusy ? "Đang đồng bộ..." : "Đồng bộ ngay"}</button></div>
      </div>
    </div>
  );
  /*
  const isBusy = syncState === "saving" || syncState === "loading";
  return (
    <div className="sync-backdrop" role="presentation">
      <div className="sync-dialog" role="dialog" aria-modal="true" aria-labelledby="sync-dialog-title">
        <div className="panel-heading"><h2 id="sync-dialog-title"><Icon name="cloud" size={20} /> Google Sheet</h2><button className="dialog-close" onClick={onClose} aria-label="Đóng">×</button></div>
        <p className="sync-description">Nhập URL Web App và API Token đã tạo trong Google Apps Script. Token chỉ được lưu trên trình duyệt này.</p>
        <label className="sync-field"><span>URL Apps Script Web App</span><input value={draft.apiUrl} onChange={(event) => setDraft((current) => ({ ...current, apiUrl: event.target.value }))} placeholder="https://script.google.com/macros/s/.../exec" /></label>
        <label className="sync-field"><span>API Token</span><input type="password" value={draft.token} onChange={(event) => setDraft((current) => ({ ...current, token: event.target.value }))} placeholder="Nhập API Token trong Apps Script" /></label>
        <div className="sync-dialog-actions"><button className="outline-button" onClick={onClose} disabled={isBusy}>Hủy</button><button className="primary-button" onClick={() => onSaveAndSync(draft)} disabled={isBusy || !draft.apiUrl.trim() || !draft.token.trim()}><Icon name="cloud" size={18} />{isBusy ? "Đang đồng bộ..." : "Lưu và đồng bộ"}</button></div>
      </div>
    </div>
  );
  */
}

function Sidebar({ screen, onNavigate, activeCategory, onCategoryChange }: { screen: Screen; onNavigate: (screen: Screen, resetForm?: boolean) => void; activeCategory: PromptCategory; onCategoryChange: (category: PromptCategory) => void }) {
  const nav = [
    { key: "create" as Screen, icon: "folder" as IconName, label: "Nhập & tạo prompt" },
    { key: "library" as Screen, icon: "library" as IconName, label: "Thư viện prompt" },
    { key: "json" as Screen, icon: "json" as IconName, label: "Xuất / Nhập JSON" },
    { key: "settings" as Screen, icon: "settings" as IconName, label: "Cài đặt" },
  ];
  return (
    <aside className="sidebar">
      <div className="brand">
        <div className="brand-mark"><Icon name="spark" size={40} /></div>
        <div><div className="brand-title">Prompt Manager</div><div className="brand-subtitle">Quản lý & tái sử dụng prompt</div></div>
      </div>
      <div className="sidebar-content">
        <button className="primary-button new-prompt" onClick={() => onNavigate("create", true)}><Icon name="plus" size={25} />Tạo prompt mới</button>
        <nav className="main-nav">
          {nav.map((item) => <div className="nav-group" key={item.key}>
            <button className={`nav-item ${screen === item.key ? "selected" : ""}`} onClick={() => onNavigate(item.key)}><Icon name={item.icon} size={20} /><span>{item.label}</span></button>
            {item.key === "create" && screen === "create" && <div className="category-subnav" role="tablist" aria-label="Category tạo prompt">{promptCategories.map((category) => <button key={category.key} className={activeCategory === category.key ? "active" : ""} role="tab" aria-selected={activeCategory === category.key} onClick={() => { onNavigate("create"); onCategoryChange(category.key); }}><Icon name={category.icon} size={17} /><span>{category.label}</span></button>)}</div>}
          </div>)}
        </nav>
        <div className="quick-guide">
          <div className="guide-title"><Icon name="bulb" size={20} />Hướng dẫn nhanh</div>
          <p>1. Nhập thông tin vào các mục</p>
          <p>2. Xuất file JSON</p>
          <p>3. Dán JSON vào AI Tool để sinh prompt</p>
          <p>4. Dán prompt hoàn chỉnh vào đây để lưu</p>
        </div>
      </div>
    </aside>
  );
}

function Toolbar({ onImport, onSave, onSaveToCloud, onClear, onSync, syncState }: { onImport: (event: ChangeEvent<HTMLInputElement>) => void; onSave: () => void; onSaveToCloud: () => void; onClear: () => void; onSync: () => void; syncState: CloudSyncState }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [theme, setTheme] = useState<"light" | "dark">(() => {
    if (typeof window === "undefined") return "light";
    const savedTheme = window.localStorage.getItem("prompt-manager-theme");
    return savedTheme === "dark" || savedTheme === "light" ? savedTheme : "light";
  });
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    window.localStorage.setItem("prompt-manager-theme", theme);
  }, [theme]);
  return (
    <div className="topbar no-stepper">
      <div className="top-actions">
        <button className="outline-button" onClick={() => fileRef.current?.click()}><Icon name="folder" size={19} />Mở file JSON</button>
        <input ref={fileRef} type="file" accept="application/json" hidden onChange={onImport} />
        <button className="outline-button sync-button" onClick={onSync} disabled={syncState === "saving" || syncState === "loading"}><Icon name="cloud" size={19} />{syncState === "loading" ? "Đang tải..." : "Google Sheet"}</button>
        <button className="outline-button cloud-save-button" onClick={onSaveToCloud} disabled={syncState === "saving" || syncState === "loading"}><Icon name="cloud" size={19} />{syncState === "saving" ? "Đang lưu..." : "Lưu"}</button>
        <button className="outline-button" onClick={onSave}><Icon name="library" size={19} />Lưu prompt</button>
        <button className="outline-button danger" onClick={onClear}><Icon name="trash" size={18} />Xóa tất cả</button>
        <button className="theme-toggle" onClick={() => setTheme((current) => current === "dark" ? "light" : "dark")} aria-label={theme === "dark" ? "Chuyển sang giao diện sáng" : "Chuyển sang giao diện tối"} title={theme === "dark" ? "Giao diện sáng" : "Giao diện tối"}>
          <Icon name={theme === "dark" ? "sun" : "moon"} size={18} />
        </button>
      </div>
    </div>
  );
}

function Field({ config, value, onChange, settingsOptions }: { config: FieldConfig; value: string; onChange: (value: string) => void; settingsOptions: Record<string, string[]> }) {
  const selectOptions = config.optionGroup ? settingsOptions[config.optionGroup] || config.options || [] : config.options || [];
  const selectedValue = value || "";
  const [isOpen, setIsOpen] = useState(false);
  const [showAllOptions, setShowAllOptions] = useState(false);
  const comboRef = useRef<HTMLSpanElement>(null);
  const visibleOptions = selectOptions.filter((option) => showAllOptions || !value || option.toLocaleLowerCase().includes(value.toLocaleLowerCase()));
  useEffect(() => {
    if (!isOpen) return;
    const closeOnOutsideClick = (event: MouseEvent) => {
      if (!comboRef.current?.contains(event.target as Node)) setIsOpen(false);
    };
    document.addEventListener("mousedown", closeOnOutsideClick);
    return () => document.removeEventListener("mousedown", closeOnOutsideClick);
  }, [isOpen]);
  const chooseOption = (option: string) => {
    onChange(option);
    setIsOpen(false);
    setShowAllOptions(false);
  };
  return (
    <label className="field">
      {config.label && <span className="field-label">{config.label}</span>}
      {config.type === "select" ? (
        <span ref={comboRef} className={`select-wrap editable-select ${isOpen ? "open" : ""}`}>
          <input value={selectedValue} placeholder={config.placeholder || "Chọn hoặc nhập..."} onFocus={() => { setIsOpen(true); setShowAllOptions(true); }} onClick={() => { setIsOpen(true); setShowAllOptions(true); }} onChange={(event) => { onChange(event.target.value); setIsOpen(true); setShowAllOptions(false); }} onKeyDown={(event) => { if (event.key === "Escape") setIsOpen(false); }} aria-label={config.label || "Thông tin prompt"} aria-expanded={isOpen} aria-haspopup="listbox" />
          <button type="button" className="select-trigger" aria-label="Mở danh sách tùy chọn" aria-expanded={isOpen} onMouseDown={(event) => event.preventDefault()} onClick={() => { setIsOpen((current) => !current); setShowAllOptions(true); }}><Icon name="chevron" size={15} /></button>
          {isOpen && <div className="select-menu" role="listbox"><button type="button" className={`select-option ${!value ? "active" : ""}`} role="option" aria-selected={!value} onMouseDown={(event) => event.preventDefault()} onClick={() => chooseOption("")}>Để trống</button>{visibleOptions.length ? visibleOptions.map((option) => <button type="button" className={`select-option ${option === value ? "active" : ""}`} role="option" aria-selected={option === value} key={option} onMouseDown={(event) => event.preventDefault()} onClick={() => chooseOption(option)}>{option}</button>) : <span className="select-empty">Không có tùy chọn phù hợp</span>}</div>}
        </span>
      ) : <input value={value} placeholder={config.placeholder} onChange={(event) => onChange(event.target.value)} />}
    </label>
  );
}

function GroupForm({ group, form, onUpdate, settingsOptions }: { group: Group; form: Record<string, string>; onUpdate: (key: string, value: string) => void; settingsOptions: Record<string, string[]> }) {
  return (
    <section className="form-group">
      <h3><Icon name={group.icon} size={20} /><span className="group-index">{group.number}.</span>{group.label}</h3>
      <div className={`field-grid fields-${group.fields.length}`}>
        {group.fields.map((field) => <Field key={field.key} config={field} settingsOptions={settingsOptions} value={form[field.key] || ""} onChange={(value) => onUpdate(field.key, value)} />)}
      </div>
    </section>
  );
}

const cleanText = (value: unknown) => typeof value === "string" ? value.trim() : "";
const section = (label: string, values: unknown[]) => {
  const parts = values.map(cleanText).filter(Boolean);
  return parts.length ? `${label}: ${parts.join(", ")}.` : "";
};

function makePrompt(form: Record<string, string>, category: PromptCategory | "all" = "all") {
  if (category === "all") return ["character", "scenery", "action", "animal"].map((item) => makePrompt(form, item as PromptCategory)).filter(Boolean).join(" ");

  if (category === "character") {
    return [
      section("Character", [form.name, form.age, form.gender, form.appearance, form.expression, form.pose, form.ethnicity, form.profession, form.role]),
      section("Appearance", [form.hair_style || form.hair, form.hair_color, form.eye_color || form.eyes, form.skin_tone, form.distinctive_features]),
      section("Clothing", [form.outfit, form.color, form.clothing_material, form.clothing_condition, form.outerwear, form.footwear, form.headwear, form.gloves, form.jewelry, form.accessories]),
      section("Prop", [form.item, form.description, form.secondary_item, form.weapon_material, form.weapon_condition, form.details, form.count]),
      section("Camera", [form.shot, form.angle, form.aspect_ratio, form.motion, form.depth_of_field, form.focus, form.composition]),
      section("Lighting", [form.type, form.direction, form.intensity, form.source, form.temperature, form.contrast]),
      section("Style", [form.style, form.reference, form.rendering, form.texture, form.mood]),
      section("Quality", [form.detail, form.resolution, form.quality, form.sharpness, form.hdr, form.render_engine, form.guidance]),
      form.negative ? `Negative prompt: ${form.negative}.` : "",
    ].filter(Boolean).join(" ");
  }

  if (category === "animal") {
    return [
      section("Animal", [form.animal_species, form.animal_breed, form.animal_name, form.animal_sex, form.animal_age, form.animal_count]),
      section("Appearance", [form.animal_size, form.animal_body, form.animal_coat, form.animal_colors, form.animal_markings, form.animal_eyes, form.animal_ears, form.animal_tail, form.animal_features]),
      section("Pose and behavior", [form.animal_pose, form.animal_expression, form.animal_gaze, form.animal_stance, form.animal_action, form.animal_behavior, form.animal_interaction, form.animal_companion, form.animal_movement, form.animal_sound]),
      section("Habitat", [form.animal_habitat, form.animal_location, form.animal_terrain, form.animal_vegetation, form.animal_time, form.animal_weather]),
      section("Camera", [form.animal_shot, form.animal_angle, form.animal_aspect_ratio, form.animal_focus, form.animal_depth, form.animal_composition]),
      section("Style and lighting", [form.animal_style, form.animal_palette, form.animal_lighting, form.animal_mood, form.animal_texture]),
      section("Quality", [form.animal_detail, form.animal_resolution, form.animal_quality, form.animal_background]),
      form.animal_negative ? `Negative prompt: ${form.animal_negative}.` : "",
    ].filter(Boolean).join(" ");
  }

  if (category === "scenery") {
    return [
      section("Scenery", [form.scene_type, form.location, form.region, form.time, form.scene, form.background, form.scale]),
      section("Weather and atmosphere", [form.weather, form.season, form.atmosphere, form.clouds, form.sky_color, form.special_phenomenon]),
      section("Landscape", [form.terrain, form.vegetation, form.water, form.landmark]),
      section("Style and output", [form.scenery_style, form.scenery_composition, form.scenery_ratio, form.scenery_palette, form.scenery_detail, form.environment_light]),
      section("Additional details", [form.scenery_extra, form.scenery_note]),
      form.scenery_negative ? `Negative prompt: ${form.scenery_negative}.` : "",
    ].filter(Boolean).join(" ");
  }

  const actionParts = [
    section("Subject and scene", [form.action_subject, form.action_scene]),
    section("Action", [form.action_type, form.action_intensity, form.main_action, form.action_details, form.action_result]),
    section("Poses and expressions", [form.character_pose, form.character_expression, form.target_pose, form.target_expression]),
    section("Movement", [form.character_direction, form.target_direction, form.action_camera, form.action_camera_motion, form.action_subject_motion, form.action_environment_motion]),
    section("Timing", [form.action_start, form.action_peak, form.action_end, form.action_duration ? `${form.action_duration} seconds` : "", form.action_fps ? `${form.action_fps} fps` : ""]),
    section("Output", [form.action_media_type, form.action_resolution, form.action_aspect_ratio, form.action_seed]),
    section("Start and end frames", [form.action_start_frame, form.action_end_frame]),
    section("Continuity", [form.action_continuity]),
    section("Tool and effects", [form.action_prop, form.prop_hand, form.prop_description, form.motion_effect, form.impact_effect, form.sound_effect, form.action_lighting, form.action_note]),
    form.action_negative ? `Negative prompt: ${form.action_negative}.` : "",
  ];
  return actionParts.filter(Boolean).join(" ");
}

function removeEmpty<T>(value: T): T {
  if (Array.isArray(value)) return value.map(removeEmpty).filter(Boolean) as T;
  if (value && typeof value === "object") {
    const entries = Object.entries(value as Record<string, unknown>).map(([key, item]) => [key, removeEmpty(item)] as const).filter(([, item]) => item !== "" && item !== undefined && item !== null && !(typeof item === "object" && Object.keys(item as object).length === 0));
    return Object.fromEntries(entries) as T;
  }
  return value;
}

function makeJson(form: Record<string, string>, category: PromptCategory | "all" = "all", prompt = "") {
  const data = category === "all" ? Object.fromEntries(categoryKeys("all").map((key) => [key, form[key] || ""])) : categoryForm(form, category);
  const mediaType = category === "all" ? "image" : mediaTypeFor(form, category);
  const parameters = {
    aspectRatio: category === "all" ? "" : ratioFor(form, category),
    resolution: category === "action" ? form.action_resolution : category === "animal" ? form.animal_resolution : form.resolution,
    durationSec: category === "action" ? form.action_duration : "",
    fps: category === "action" ? form.action_fps : "",
    seed: category === "action" ? form.action_seed : "",
  };
  const sections = category === "all" ? {
    character: Object.fromEntries(categoryKeys("character").map((key) => [key, form[key] || ""])),
    scenery: Object.fromEntries(categoryKeys("scenery").map((key) => [key, form[key] || ""])),
    action: Object.fromEntries(categoryKeys("action").map((key) => [key, form[key] || ""])),
    animal: Object.fromEntries(categoryKeys("animal").map((key) => [key, form[key] || ""])),
  } : { [category]: data };
  return removeEmpty({ schemaVersion: 2, category, mediaType, prompt: prompt || makePrompt(form, category), negativePrompt: category === "all" ? "" : negativePromptFor(form, category), parameters, data, sections });
}

type PromptValidation = { errors: string[]; warnings: string[]; score: number };

function validatePrompt(form: Record<string, string>, category: PromptCategory): PromptValidation {
  const requiredByCategory: Record<PromptCategory, string[]> = {
    character: ["name", "outfit", "shot", "style"],
    scenery: ["scene_type", "location", "scenery_style", "scenery_ratio"],
    action: ["action_subject", "main_action", "action_scene", "action_media_type"],
    animal: ["animal_species", "animal_habitat", "animal_shot", "animal_style"],
  };
  const labels: Record<string, string> = {
    name: "Tên chủ thể", outfit: "Trang phục", shot: "Góc máy", style: "Phong cách", scene_type: "Loại phong cảnh", location: "Địa điểm", scenery_style: "Phong cách phong cảnh", scenery_ratio: "Tỷ lệ khung hình", action_subject: "Chủ thể hành động", main_action: "Hành động chính", action_scene: "Bối cảnh hành động", action_media_type: "Loại đầu ra", animal_species: "Loài động vật", animal_habitat: "Môi trường sống", animal_shot: "Góc máy động vật", animal_style: "Phong cách động vật",
  };
  const errors = requiredByCategory[category].filter((key) => !cleanText(form[key])).map((key) => labels[key] || key);
  const warnings: string[] = [];
  const time = category === "animal" ? form.animal_time : form.time;
  const lighting = category === "animal" ? form.animal_lighting : form.type;
  if (time && lighting && /ban đêm|night/i.test(time) && /golden hour|bình minh|sunrise/i.test(lighting)) warnings.push("Thời gian ban đêm đang xung đột với ánh sáng bình minh/Golden Hour.");
  if (category === "action" && form.action_media_type?.toLowerCase().includes("video")) {
    if (!cleanText(form.action_duration)) warnings.push("Video nên có thời lượng cụ thể.");
    if (!cleanText(form.action_camera_motion)) warnings.push("Video nên mô tả chuyển động camera để tránh cảnh bị đứng hình.");
    if (!cleanText(form.action_continuity)) warnings.push("Nên thêm khóa liên tục để giữ nhận dạng chủ thể qua các khung hình.");
  }
  const total = requiredByCategory[category].length;
  return { errors, warnings, score: Math.round(((total - errors.length) / total) * 100) };
}

function JsonPreview({ form, category = "all", prompt = "", full = false }: { form: Record<string, string>; category?: PromptCategory | "all"; prompt?: string; full?: boolean }) {
  const inferredCategory = category === "all" ? form.animal_species !== undefined ? "animal" : form.main_action !== undefined ? "action" : form.scene_type !== undefined ? "scenery" : "character" : category;
  const json = JSON.stringify(makeJson(form, inferredCategory, prompt), null, 2);
  return <div className={`json-code ${full ? "full" : ""}`}><pre>{json}</pre></div>;
}

function CreateView({ form, onUpdate, prompts, onNavigate, onSelectPrompt, configuredGroups, settingsOptions, activeCategory, promptDraft, onPromptDraftChange, onCreatePrompt, onClearPrompt }: { form: Record<string, string>; onUpdate: (key: string, value: string) => void; prompts: PromptRecord[]; onNavigate: (screen: Screen) => void; onSelectPrompt: (prompt: PromptRecord) => void; configuredGroups: Group[]; settingsOptions: Record<string, string[]>; activeCategory: PromptCategory; promptDraft: string; onPromptDraftChange: (value: string) => void; onCreatePrompt: () => void; onClearPrompt: () => void }) {
  const [failedImageUrl, setFailedImageUrl] = useState("");
  const imageKey = `image_url_${activeCategory}`;
  const imageUrl = form[imageKey] || (activeCategory === "character" ? form.image_url || "" : "");
  const imageLoadError = Boolean(imageUrl && failedImageUrl === imageUrl);
  const validation = validatePrompt(form, activeCategory);
  const categoryGroups = configuredGroups.filter((group) => (group.category || "character") === activeCategory).sort((a, b) => a.number - b.number);
  return (
    <div className="create-layout">
      <div className="panel form-panel">
        <div className="panel-heading"><h2>THÔNG TIN PROMPT</h2></div>
        <div className="form-scroll">{categoryGroups.map((group) => <GroupForm key={group.key} group={group} form={form} onUpdate={onUpdate} settingsOptions={settingsOptions} />)}</div>
      </div>
      <div className="create-right">
        <div className="panel preview-prompt">
          <div className="panel-heading"><h2>PREVIEW PROMPT <small>(sau khi sinh)</small></h2></div>
          <div className="prompt-validation"><span className={`valid-pill ${validation.errors.length ? "warning-pill" : ""}`}>{validation.score}% hoàn thiện</span>{validation.errors.length ? <span>Thiếu: {validation.errors.join(", ")}</span> : validation.warnings.length ? <span>Cảnh báo: {validation.warnings[0]}</span> : <span>Có thể xuất prompt</span>}</div>
          <textarea className="prompt-text prompt-textarea" aria-label="Preview prompt có thể chỉnh sửa" value={promptDraft} onChange={(event) => onPromptDraftChange(event.target.value)} placeholder="Bấm &quot;Tạo prompt&quot; để sinh prompt từ thông tin đã nhập" />
          <div className="char-count">Số ký tự: {promptDraft.length}</div>
          <div className="prompt-actions"><button className="primary-button small-button" onClick={onCreatePrompt}><Icon name="spark" size={17} />Tạo prompt</button><button className="outline-button small-button danger" onClick={onClearPrompt} disabled={!promptDraft}><Icon name="trash" size={17} />Xóa prompt</button></div>
        </div>
        <div className="panel image-panel">
          <div className="panel-heading"><h2>PREVIEW IMAGE</h2></div>
          <div className="image-preview-body">
            <div className="image-frame">{imageUrl && !imageLoadError ? <img src={imageUrl} alt="Preview hình ảnh của prompt" onError={() => setFailedImageUrl(imageUrl)} /> : <div className="image-placeholder">{imageLoadError ? "Không thể tải hình từ URL này" : "Nhập URL hình ảnh bên dưới để xem preview"}</div>}</div>
            <label className="image-url-field"><span>URL hình ảnh — {promptCategories.find((category) => category.key === activeCategory)?.label}</span><input className="image-url-input" type="url" value={imageUrl} onChange={(event) => onUpdate(imageKey, event.target.value)} placeholder="https://example.com/image.jpg" /></label>
          </div>
        </div>
        <div className="panel mini-library">
          <div className="panel-heading"><h2>THƯ VIỆN PROMPT</h2></div>
          <div className="library-mini-toolbar"><div className="searchbox"><Icon name="search" size={17} /><input placeholder="Tìm kiếm prompt..." /></div><select><option>Tất cả</option></select></div>
          <div className="mini-list">{prompts.slice(0, 3).map((prompt) => <div className="mini-prompt" key={prompt.id}><div><strong>{prompt.title}</strong><div className="tag-row"><span>{prompt.subject}</span><span>{prompt.style}</span><span>{prompt.ratio}</span></div></div><span className="mini-date">{prompt.created}</span><div className="row-actions"><button aria-label="Xem" onClick={() => onSelectPrompt(prompt)}><Icon name="eye" size={17} /></button><button aria-label="Sửa" onClick={() => onSelectPrompt(prompt)}><Icon name="edit" size={17} /></button></div></div>)}</div>
          <button className="view-all" onClick={() => onNavigate("library")}>Xem tất cả prompt <Icon name="arrow" size={17} /></button>
        </div>
        <div className="bottom-actions"><button className="outline-button" onClick={() => downloadJson(form, activeCategory, promptDraft)}><Icon name="upload" size={18} />Xuất JSON</button><button className="outline-button" onClick={() => document.getElementById("json-import-input")?.click()}><Icon name="download" size={18} />Nhập JSON</button><input id="json-import-input" type="file" accept="application/json" hidden /></div>
      </div>
    </div>
  );
}

function downloadJson(form: Record<string, string>, category: PromptCategory | "all" = "all", prompt = "") {
  const blob = new Blob([JSON.stringify(makeJson(form, category, prompt), null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob); const anchor = document.createElement("a"); anchor.href = url; anchor.download = "prompt-manager.json"; anchor.click(); URL.revokeObjectURL(url);
}

function LibraryView({ prompts, search, setSearch, selected, onSelect, onDelete, onEdit, onCopy, syncState }: { prompts: PromptRecord[]; search: string; setSearch: (value: string) => void; selected: PromptRecord | null; onSelect: (prompt: PromptRecord) => void; onDelete: (id: number) => void; onEdit: (prompt: PromptRecord) => void; onCopy: (prompt: PromptRecord) => void; syncState: CloudSyncState }) {
  const filtered = prompts.filter((prompt) => `${prompt.title} ${prompt.subject} ${prompt.style}`.toLowerCase().includes(search.toLowerCase()));
  return (
    <div className="library-layout">
      <div className="panel library-table-panel">
        <div className="panel-heading"><h2>THƯ VIỆN PROMPT</h2></div>
        <div className="library-filter-row"><div className="searchbox wide"><Icon name="search" size={17} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Tìm kiếm prompt..." /></div><select><option>Tất cả</option><option>Nhân vật</option><option>Phong cảnh</option></select><select><option>Mới nhất</option><option>Cũ nhất</option></select></div>
        <div className="table-head"><span className="checkbox"></span><span>Tên prompt</span><span>Chủ đề</span><span>Phong cách</span><span>Tạo lúc <Icon name="arrow" size={15} /></span><span></span></div>
        <div className="prompt-rows">{filtered.length === 0 ? <div className="library-empty">{syncState === "loading" ? "Đang tải dữ liệu từ Google Sheet..." : syncState === "error" ? "Không thể tải dữ liệu từ Google Sheet. Hãy bấm lại nút Google Sheet." : "Chưa có prompt trong Google Sheet."}</div> : filtered.map((prompt) => <div className={`prompt-row ${selected?.id === prompt.id ? "selected" : ""}`} key={prompt.id} onClick={() => onSelect(prompt)}><span className="checkbox"></span><div className="prompt-name"><strong>{prompt.title}</strong><div className="tag-row"><span>{prompt.subject}</span><span>{prompt.title.includes("Hoàng hôn") ? "Hoàng hôn" : prompt.topic}</span><span>{prompt.style}</span><span>{prompt.ratio}</span></div></div><span>{prompt.topic}</span><span>{prompt.style}</span><span>{prompt.created}</span><div className="row-actions"><button onClick={(event) => { event.stopPropagation(); onSelect(prompt); }} aria-label="Xem"><Icon name="eye" size={17} /></button><button onClick={(event) => { event.stopPropagation(); onEdit(prompt); }} aria-label="Sửa"><Icon name="edit" size={17} /></button><button onClick={(event) => { event.stopPropagation(); onCopy(prompt); }} aria-label="Sao chép"><Icon name="copy" size={17} /></button><button className="red-icon" onClick={(event) => { event.stopPropagation(); onDelete(prompt.id); }} aria-label="Xóa"><Icon name="trash" size={16} /></button></div></div>)}</div>
        <div className="pagination"><span>Hiển thị <select><option>10 / trang</option></select></span><div><button>‹</button><button className="active-page">1</button><button>2</button><button>3</button><button>...</button><button>12</button><button>›</button></div></div>
      </div>
      <PromptDetail prompt={selected} />
    </div>
  );
}

function PromptDetail({ prompt }: { prompt: PromptRecord | null }) {
  if (!prompt) return <div className="detail-column"><div className="panel detail-panel detail-empty"><div className="panel-heading"><h2>CHI TIẾT PROMPT</h2></div><p>Chưa có prompt để hiển thị. Hãy tải dữ liệu từ Google Sheet hoặc lưu prompt mới.</p></div></div>;
  const imageCategories = (["character", "scenery", "action", "animal"] as PromptCategory[]).filter((category) => prompt.imageUrls?.[category]);
  return <div className="detail-column"><div className="panel detail-panel"><div className="panel-heading"><h2>CHI TIẾT PROMPT</h2></div><h3>{prompt.title} <span className="ratio-pill">{prompt.ratio}</span></h3><div className="detail-meta"><span>Chủ đề: &nbsp;{prompt.topic}</span><span>Phong cách: &nbsp;{prompt.style}</span><span>Tạo lúc: &nbsp;{prompt.created}</span></div><strong>Mô tả ngắn</strong><p>{prompt.description}</p>{imageCategories.length > 0 && <div className="saved-images">{imageCategories.map((category) => { const imageUrl = prompt.imageUrls?.[category] || ""; const categoryLabel = promptCategories.find((item) => item.key === category)?.label || category; return <div className="saved-image" key={category}><strong className="saved-image-label">{categoryLabel}</strong><img src={imageUrl} alt={`Hình ảnh ${categoryLabel} của ${prompt.title}`} /><a href={imageUrl} target="_blank" rel="noreferrer">{imageUrl}</a></div>; })}</div>}</div><div className="panel detail-json"><div className="panel-heading heading-actions"><h2>XEM TRƯỚC JSON <span className="valid-pill">✓ Hợp lệ</span></h2><button className="primary-button small-button"><Icon name="copy" size={17} />Copy JSON</button></div><JsonPreview form={prompt.data} /></div><button className="panel edit-information"><Icon name="edit" size={18} />Chỉnh sửa thông tin</button></div>;
}

function SettingsView({ tab, setTab, category, setCategory, selectedGroup, setSelectedGroup, options, setOptions, fields, setFields }: { tab: SettingsTab; setTab: (tab: SettingsTab) => void; category: PromptCategory; setCategory: (category: PromptCategory) => void; selectedGroup: string; setSelectedGroup: (key: string) => void; options: Record<string, string[]>; setOptions: React.Dispatch<React.SetStateAction<Record<string, string[]>>>; fields: Record<string, FieldConfig[]>; setFields: React.Dispatch<React.SetStateAction<Record<string, FieldConfig[]>>> }) {
  const visibleGroups = groups.filter((item) => (item.category || "character") === category).sort((a, b) => a.number - b.number);
  const group = visibleGroups.find((item) => item.key === selectedGroup) || visibleGroups[0] || groups[0];
  const activeOptions = options[group.key] || [];
  const activeFields = fields[group.key] || group.fields;
  const selectCategory = (nextCategory: PromptCategory) => { setCategory(nextCategory); const firstGroup = groups.find((item) => (item.category || "character") === nextCategory); if (firstGroup) setSelectedGroup(firstGroup.key); };
  const addOption = () => { const value = window.prompt("Tên tùy chọn mới"); if (value?.trim()) setOptions((current) => ({ ...current, [group.key]: [...(current[group.key] || []), value.trim()] })); };
  const editOption = (index: number) => { const value = window.prompt("Sửa tên tùy chọn", activeOptions[index]); if (value?.trim()) setOptions((current) => ({ ...current, [group.key]: (current[group.key] || []).map((item, itemIndex) => itemIndex === index ? value.trim() : item) })); };
  const deleteOption = (index: number) => setOptions((current) => ({ ...current, [group.key]: (current[group.key] || []).filter((_, itemIndex) => itemIndex !== index) }));
  const addField = () => { const value = window.prompt("Tên trường mới"); if (value?.trim()) setFields((current) => ({ ...current, [group.key]: [...(current[group.key] || group.fields), { key: `custom_${Date.now()}`, label: value.trim(), type: "text" }] })); };
  const editField = (index: number) => { const value = window.prompt("Sửa tên trường", activeFields[index]?.label); if (value?.trim()) setFields((current) => ({ ...current, [group.key]: activeFields.map((field, fieldIndex) => fieldIndex === index ? { ...field, label: value.trim() } : field) })); };
  return <div className="settings-view"><div className="settings-head"><div><h2>CÀI ĐẶT</h2><p>Quản lý danh sách tùy chọn và cấu trúc thông tin. Các thay đổi sẽ hiển thị trong mục &quot;Nhập &amp; tạo prompt&quot;.</p></div><div className="settings-category-tabs" role="tablist" aria-label="Category cài đặt">{promptCategories.map((item) => <button key={item.key} className={category === item.key ? "active" : ""} role="tab" aria-selected={category === item.key} onClick={() => selectCategory(item.key)}><Icon name={item.icon} size={17} />{item.label}</button>)}</div><div className="settings-tabs"><button className={tab === "options" ? "active" : ""} onClick={() => setTab("options")}>Quản lý tùy chọn</button><button className={tab === "fields" ? "active" : ""} onClick={() => setTab("fields")}>Quản lý trường thông tin</button></div></div><div className="settings-body"><div className="panel group-picker"><h3>CHỌN MỤC CẦN QUẢN LÝ</h3>{visibleGroups.map((item) => <button key={item.key} className={group.key === item.key ? "selected" : ""} onClick={() => setSelectedGroup(item.key)}><Icon name={item.icon} size={19} /><span>{item.number}. {item.label}</span></button>)}</div><div className="panel settings-table"><div className="settings-table-title"><div><h2>{tab === "options" ? "QUẢN LÝ TÙY CHỌN" : "QUẢN LÝ TRƯỜNG THÔNG TIN"}: {group.number}. {group.label.toUpperCase()}</h2><p>{tab === "options" ? "Thêm, sửa, xóa các tùy chọn của mục này." : "Thêm, sửa, xóa hoặc sắp xếp thứ tự các trường thông tin của mục này."}</p></div><button className="primary-button" onClick={tab === "options" ? addOption : addField}><Icon name="plus" size={23} />{tab === "options" ? "Thêm tùy chọn" : "Thêm trường"}</button></div>{tab === "options" ? <OptionsTable options={activeOptions} onEdit={editOption} onDelete={deleteOption} /> : <FieldsTable fields={activeFields} onEdit={editField} onDelete={(index) => setFields((current) => ({ ...current, [group.key]: activeFields.filter((_, itemIndex) => itemIndex !== index) }))} />}</div></div><p className="settings-note">* Các tùy chọn và trường thông tin bạn thêm/sửa sẽ được áp dụng ngay trong mục &quot;Nhập &amp; tạo prompt&quot;.</p></div>;
}

function OptionsTable({ options, onEdit, onDelete }: { options: string[]; onEdit: (index: number) => void; onDelete: (index: number) => void }) { return <><div className="settings-grid table-header option-grid"><span></span><span>Tên tùy chọn</span><span>Thứ tự <Icon name="arrow" size={14} /></span><span>Thao tác</span></div><div className="settings-rows">{options.map((option, index) => <div className="settings-grid settings-row option-grid" key={`${option}-${index}`}><span className="checkbox"></span><span>{option}</span><span className="order-input"><Icon name="grip" size={18} /><input value={index + 1} readOnly /></span><span className="row-actions"><button onClick={() => onEdit(index)}><Icon name="edit" size={17} /></button><button className="red-icon" onClick={() => onDelete(index)}><Icon name="trash" size={16} /></button></span></div>)}</div><div className="pagination"><span>Hiển thị <select><option>10 / trang</option></select></span><div><button>‹</button><button className="active-page">1</button><button>2</button><button>3</button><button>...</button><button>5</button><button>›</button></div></div></>; }

function FieldsTable({ fields, onEdit, onDelete }: { fields: FieldConfig[]; onEdit: (index: number) => void; onDelete: (index: number) => void }) { return <><div className="settings-grid table-header field-grid-settings"><span>Tên trường</span><span>Loại trường</span><span>Bắt buộc</span><span>Thứ tự <Icon name="arrow" size={14} /></span><span>Thao tác</span></div><div className="settings-rows">{fields.map((field, index) => <div className="settings-grid settings-row field-grid-settings" key={field.key}><span className="field-row-name"><Icon name="grip" size={18} />{field.label}</span><span>{field.type === "select" ? "Select" : "Text"}</span><span><span className={`required-pill ${index === 0 ? "yes" : ""}`}>{index === 0 ? "Có" : "Không"}</span></span><span><input className="order-number" value={index + 1} readOnly /></span><span className="row-actions"><button onClick={() => onEdit(index)}><Icon name="edit" size={17} /></button><button className="red-icon" onClick={() => onDelete(index)}><Icon name="trash" size={16} /></button></span></div>)}</div><div className="pagination"><span>Hiển thị <select><option>10 / trang</option></select></span><div><button>‹</button><button className="active-page">1</button><button>2</button><button>3</button><button>...</button><button>5</button><button>›</button></div></div></>; }

function JsonView({ form, onImport, activeCategory }: { form: Record<string, string>; onImport: (event: ChangeEvent<HTMLInputElement>) => void; activeCategory: PromptCategory }) { const [raw, setRaw] = useState(JSON.stringify(makeJson(form, activeCategory), null, 2)); return <div className="json-view"><div className="panel json-editor"><div className="panel-heading heading-actions"><div><h2>XUẤT / NHẬP JSON</h2><p>JSON chỉ chứa category đang chọn và có schema để dùng làm dữ liệu đầu vào cho AI Tool.</p></div><div className="top-actions"><button className="outline-button" onClick={() => downloadJson(form, activeCategory)}><Icon name="upload" size={18} />Xuất JSON</button><button className="primary-button small-button" onClick={() => document.getElementById("json-screen-import")?.click()}><Icon name="download" size={18} />Nhập JSON</button><input id="json-screen-import" type="file" accept="application/json" hidden onChange={onImport} /></div></div><textarea value={raw} onChange={(event) => setRaw(event.target.value)} /><div className="json-editor-actions"><span className="valid-pill">✓ JSON hợp lệ</span><button className="primary-button" onClick={() => navigator.clipboard?.writeText(raw)}><Icon name="copy" size={17} />Copy JSON</button></div></div><div className="panel json-help"><h2>HƯỚNG DẪN</h2><p>1. Xuất JSON để dùng làm dữ liệu đầu vào cho AI Tool.</p><p>2. Dán JSON đã chỉnh sửa vào khung bên trái.</p><p>3. Nhập lại file JSON để cập nhật form.</p></div></div>; }

function flattenStringFields(value: unknown, output: Record<string, string> = {}) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return output;
  Object.entries(value as Record<string, unknown>).forEach(([key, item]) => {
    if (typeof item === "string" || typeof item === "number" || typeof item === "boolean") output[key] = String(item);
    else flattenStringFields(item, output);
  });
  return output;
}

function formFromImportedJson(parsed: Record<string, unknown>, currentForm: Record<string, string>, category: PromptCategory): Record<string, string> {
  const allowed = new Set(categoryKeys(category));
  const imported = (parsed.data && typeof parsed.data === "object" ? parsed.data : parsed.sections && typeof parsed.sections === "object" ? (parsed.sections as Record<string, unknown>)[category] : parsed) as unknown;
  const flat = flattenStringFields(imported);
  const aliases: Record<string, string> = { negative_prompt: category === "animal" ? "animal_negative" : category === "scenery" ? "scenery_negative" : category === "action" ? "action_negative" : "negative", aspectRatio: category === "action" ? "action_aspect_ratio" : category === "scenery" ? "scenery_ratio" : "aspect_ratio", durationSec: "action_duration", fps: "action_fps", seed: "action_seed", type: "scene_type", description: "scene", main: "terrain", highlights: "landmark", light: "environment_light" };
  Object.entries(flat).forEach(([key, value]) => { const target = aliases[key] || key; if (allowed.has(target)) flat[target] = value; });
  const next = { ...currentForm };
  allowed.forEach((key) => { next[key] = ""; });
  allowed.forEach((key) => { if (flat[key] !== undefined) next[key] = flat[key]; });
  if (category === "action" && typeof parsed.mediaType === "string") next.action_media_type = parsed.mediaType;
  return next;
}

export default function Home() {
  const [screen, setScreen] = useState<Screen>(() => readStoredScreen());
  const [activeCategory, setActiveCategory] = useState<PromptCategory>(() => readStoredCategory());
  const [form, setForm] = useState<Record<string, string>>(blankForm);
  const [promptDraft, setPromptDraft] = useState("");
  const [prompts, setPrompts] = useState<PromptRecord[]>(initialPrompts);
  const [selectedPrompt, setSelectedPrompt] = useState<PromptRecord | null>(null);
  const [editingPromptId, setEditingPromptId] = useState<number | null>(null);
  const [search, setSearch] = useState("");
  const [settingsTab, setSettingsTab] = useState<SettingsTab>("options");
  const [settingsCategory, setSettingsCategory] = useState<PromptCategory>("character");
  const [selectedGroup, setSelectedGroup] = useState("subject");
  const [options, setOptions] = useState(expandedOptionLists);
  const [fields, setFields] = useState<Record<string, FieldConfig[]>>(() => Object.fromEntries(groups.map((group) => [group.key, group.fields])));
  const [toast, setToast] = useState("");
  const [cloudConfig, setCloudConfig] = useState<CloudSyncConfig>(() => {
    if (typeof window === "undefined") return defaultCloudSyncConfig;
    try {
      return { ...defaultCloudSyncConfig, ...JSON.parse(window.localStorage.getItem("prompt-manager-cloud-sync") || "{}") };
    } catch {
      return defaultCloudSyncConfig;
    }
  });
  const [syncState, setSyncState] = useState<CloudSyncState>("loading");
  const cloudOperationRef = useRef<"save" | "load" | null>(null);
  useEffect(() => { window.localStorage.setItem("prompt-manager-screen", screen); }, [screen]);
  useEffect(() => { window.localStorage.setItem("prompt-manager-category", activeCategory); }, [activeCategory]);
  const showToast = (message: string) => { setToast(message); window.setTimeout(() => setToast(""), 2400); };
  const updateForm = (key: string, value: string) => setForm((current) => ({ ...current, [key]: value }));
  const resetPromptForm = () => { setForm({ ...blankForm }); setPromptDraft(""); setEditingPromptId(null); setSelectedPrompt(null); };
  const navigateToScreen = (nextScreen: Screen) => { setScreen(nextScreen); try { window.localStorage.setItem("prompt-manager-screen", nextScreen); } catch { /* localStorage may be unavailable in private browsing */ } };
  const selectPromptCategory = (nextCategory: PromptCategory) => {
    setActiveCategory(nextCategory);
    if (nextCategory === "animal") {
      setForm((current) => {
        const hasAnimalInput = Object.keys(animalSuggestedForm).some((key) => current[key]?.trim());
        return hasAnimalInput ? current : { ...current, ...animalSuggestedForm };
      });
    }
  };
  const savePrompt = () => {
    const validation = validatePrompt(form, activeCategory);
    if (validation.errors.length) { showToast(`Chưa thể lưu. Thiếu: ${validation.errors.join(", ")}`); return; }
    const imageUrls = promptImagesFromForm(form);
    const existingPrompt = editingPromptId === null ? undefined : prompts.find((prompt) => prompt.id === editingPromptId);
    const scopedForm = categoryForm(form, activeCategory);
    const generatedPrompt = promptDraft.trim() || makePrompt(form, activeCategory);
    const mediaType = mediaTypeFor(form, activeCategory);
    const promptSubject = activeCategory === "animal" ? (form.animal_name || form.animal_species || "Động vật") : activeCategory === "action" ? (form.action_subject || "Chủ thể hành động") : activeCategory === "scenery" ? (form.location || form.scene_type || "Phong cảnh") : (form.name || "Chủ thể");
    const ratio = ratioFor(form, activeCategory) || "16:9";
    const style = activeCategory === "animal" ? form.animal_style : activeCategory === "scenery" ? form.scenery_style : form.style;
    const savedPrompt: PromptRecord = {
      id: existingPrompt?.id || Date.now(),
      title: `${promptSubject} - ${mediaType === "video" ? "Video" : "Hình ảnh"}`,
      subject: promptSubject,
      topic: promptCategories.find((category) => category.key === activeCategory)?.label || "Prompt",
      category: activeCategory,
      mediaType,
      style: style || "Chưa chọn",
      ratio,
      created: existingPrompt?.created || new Date().toLocaleString("vi-VN"),
      description: generatedPrompt,
      prompt: generatedPrompt,
      negativePrompt: negativePromptFor(form, activeCategory),
      parameters: { aspectRatio: ratio, resolution: activeCategory === "action" ? form.action_resolution || "" : activeCategory === "animal" ? form.animal_resolution || "" : form.resolution || "", durationSec: form.action_duration || "", fps: form.action_fps || "" },
      imageUrl: imageUrls[activeCategory],
      imageUrls: imageUrls[activeCategory] ? { [activeCategory]: imageUrls[activeCategory] } : {},
      data: { ...scopedForm, [`image_url_${activeCategory}`]: imageUrls[activeCategory] || "" },
    };
    setPrompts((current) => existingPrompt ? current.map((prompt) => prompt.id === existingPrompt.id ? savedPrompt : prompt) : [savedPrompt, ...current]);
    setSelectedPrompt(savedPrompt);
    setForm({ ...blankForm });
    setPromptDraft("");
    setEditingPromptId(null);
    showToast(existingPrompt ? "Đã ghi đè prompt trong thư viện" : "Đã lưu prompt vào thư viện");
  };
  const clearAll = () => { resetPromptForm(); showToast("Đã xóa toàn bộ thông tin prompt"); };
  const importJsonV2 = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as Record<string, unknown>;
        const requestedCategory = parsed.category;
        const importedCategory: PromptCategory = requestedCategory === "character" || requestedCategory === "scenery" || requestedCategory === "action" || requestedCategory === "animal" ? requestedCategory : activeCategory;
        setActiveCategory(importedCategory);
        setForm(formFromImportedJson(parsed, form, importedCategory));
        setPromptDraft(typeof parsed.prompt === "string" ? parsed.prompt : "");
        setEditingPromptId(null);
        showToast(`Đã nhập JSON cho category ${promptCategories.find((item) => item.key === importedCategory)?.label || importedCategory}`);
      } catch {
        showToast("File JSON không hợp lệ");
      }
    };
    reader.readAsText(file);
    event.target.value = "";
  };
  const importJson = (event: ChangeEvent<HTMLInputElement>) => { const file = event.target.files?.[0]; if (!file) return; const reader = new FileReader(); reader.onload = () => { try { const parsed = JSON.parse(String(reader.result)); const next = { ...form, ...parsed.subject, ...parsed.character_details, hair_style: parsed.character_details?.hair_style ?? form.hair_style, hair_color: parsed.character_details?.hair_color ?? form.hair_color, eye_color: parsed.character_details?.eye_color ?? form.eye_color, ...parsed.character_mood, character_pose: parsed.character_mood?.pose ?? form.character_pose, character_mood: parsed.character_mood?.mood ?? form.character_mood, ...parsed.environment, location: parsed.environment?.location ?? form.location, scene_type: parsed.environment?.type ?? form.scene_type, scene: parsed.environment?.description ?? form.scene, ...parsed.scenery_weather, environment_light: parsed.scenery_weather?.light ?? form.environment_light, ...parsed.terrain, terrain: parsed.terrain?.main ?? form.terrain, vegetation: parsed.terrain?.vegetation ?? form.vegetation, water: parsed.terrain?.water ?? form.water, landmark: parsed.terrain?.highlights ?? form.landmark, ...parsed.scenery_style, scenery_style: parsed.scenery_style?.style ?? form.scenery_style, scenery_composition: parsed.scenery_style?.composition ?? form.scenery_composition, scenery_ratio: parsed.scenery_style?.aspect_ratio ?? form.scenery_ratio, scenery_palette: parsed.scenery_style?.palette ?? form.scenery_palette, scenery_detail: parsed.scenery_style?.detail ?? form.scenery_detail, ...parsed.scenery_other, ...parsed.camera, ...parsed.lighting, ...parsed.style, clothing_material: parsed.clothing?.material ?? form.clothing_material, clothing_condition: parsed.clothing?.condition ?? form.clothing_condition, ...parsed.clothing, weapon_material: parsed.weapon_prop?.material ?? form.weapon_material, weapon_condition: parsed.weapon_prop?.condition ?? form.weapon_condition, ...parsed.weapon_prop, ...parsed.quality, negative: parsed.quality?.negative_prompt || form.negative, action_type: parsed.action?.type ?? form.action_type, action_intensity: parsed.action?.intensity ?? form.action_intensity, main_action: parsed.action?.main_action ?? form.main_action, action_details: parsed.action?.details ?? form.action_details, action_result: parsed.action?.result ?? form.action_result, character_pose: parsed.poses?.character_pose ?? form.character_pose, character_expression: parsed.poses?.character_expression ?? form.character_expression, target_pose: parsed.poses?.target_pose ?? form.target_pose, target_expression: parsed.poses?.target_expression ?? form.target_expression, character_direction: parsed.movement_direction?.character ?? form.character_direction, target_direction: parsed.movement_direction?.target ?? form.target_direction, action_camera: parsed.movement_direction?.camera_follow ?? form.action_camera, action_start: parsed.timing?.start ?? form.action_start, action_peak: parsed.timing?.climax ?? form.action_peak, action_end: parsed.timing?.end ?? form.action_end, action_prop: parsed.action_prop?.item ?? form.action_prop, prop_hand: parsed.action_prop?.hand ?? form.prop_hand, prop_description: parsed.action_prop?.description ?? form.prop_description, motion_effect: parsed.action_effects?.motion ?? form.motion_effect, impact_effect: parsed.action_effects?.impact ?? form.impact_effect, sound_effect: parsed.action_effects?.sound ?? form.sound_effect, action_lighting: parsed.action_other?.lighting ?? form.action_lighting, action_note: parsed.action_other?.note ?? form.action_note }; setForm(next); showToast("Đã nhập JSON thành công"); } catch { showToast("File JSON không hợp lệ"); } }; reader.readAsText(file); };
  void importJson;
  const filteredSelected = useMemo(() => prompts.find((prompt) => prompt.id === selectedPrompt?.id) || prompts[0] || null, [prompts, selectedPrompt?.id]);
  const configuredGroups = groups.map((group) => ({ ...group, fields: fields[group.key] || group.fields }));
  const saveToCloud = async () => {
    if (cloudOperationRef.current) return;
    const config = { apiUrl: cloudConfig.apiUrl.trim() || defaultCloudSyncConfig.apiUrl };
    if (!config.apiUrl) { showToast("Vui lòng cấu hình URL Google Sheet"); setSyncState("error"); return; }
    cloudOperationRef.current = "save";
    setCloudConfig(config);
    window.localStorage.setItem("prompt-manager-cloud-sync", JSON.stringify(config));
    setSyncState("saving");
    try {
      await syncCloudData(config, prompts, options, fields);
      setSyncState("success");
      showToast(`Đã lưu ${prompts.length} prompt lên Google Sheet`);
    } catch (error) {
      setSyncState("error");
      showToast(error instanceof Error ? error.message : "Lưu lên Google Sheet thất bại");
    } finally {
      cloudOperationRef.current = null;
    }
  };
  const loadFromCloud = useCallback(async () => {
    if (cloudOperationRef.current) return;
    const config = { apiUrl: cloudConfig.apiUrl.trim() || defaultCloudSyncConfig.apiUrl };
    if (!config.apiUrl) { showToast("Vui lòng cấu hình URL Google Sheet"); setSyncState("error"); return; }
    cloudOperationRef.current = "load";
    setCloudConfig(config);
    window.localStorage.setItem("prompt-manager-cloud-sync", JSON.stringify(config));
    setSyncState("loading");
    try {
      const remote = await loadCloudData(config);
      const nextPrompts = (remote.prompts || []).map(normalizePromptRecord);
      setPrompts(nextPrompts);
      setSelectedPrompt(nextPrompts[0] || null);
      setEditingPromptId(null);
      if (remote.options) setOptions((current) => ({ ...current, ...remote.options }));
      if (remote.fields) setFields((current) => ({ ...current, ...remote.fields }));
      setSyncState("success");
      showToast(`Đã tải ${nextPrompts.length} prompt từ Google Sheet`);
    } catch (error) {
      setSyncState("error");
      showToast(error instanceof Error ? error.message : "Tải dữ liệu từ Google Sheet thất bại");
    } finally {
      cloudOperationRef.current = null;
    }
  }, [cloudConfig.apiUrl]);
  useEffect(() => {
    const timer = window.setTimeout(() => { void loadFromCloud(); }, 0);
    return () => window.clearTimeout(timer);
  }, [loadFromCloud]);
  const openPromptForEditing = (prompt: PromptRecord) => { setSelectedPrompt(prompt); setForm(formWithPromptImages(prompt)); setPromptDraft(prompt.prompt || prompt.description || ""); setActiveCategory(prompt.category || "character"); setEditingPromptId(prompt.id); navigateToScreen("create"); };
  const openNewPrompt = (nextScreen: Screen, resetForm = false) => { if (nextScreen === "create" && resetForm) resetPromptForm(); navigateToScreen(nextScreen); };
  const content = screen === "create" ? <CreateView form={form} onUpdate={updateForm} prompts={prompts} onNavigate={openNewPrompt} configuredGroups={configuredGroups} settingsOptions={options} onSelectPrompt={openPromptForEditing} activeCategory={activeCategory} promptDraft={promptDraft} onPromptDraftChange={setPromptDraft} onCreatePrompt={() => setPromptDraft(makePrompt(form, activeCategory))} onClearPrompt={() => setPromptDraft("")} /> : screen === "library" ? <LibraryView prompts={prompts} search={search} setSearch={setSearch} selected={filteredSelected} onSelect={setSelectedPrompt} onDelete={(id) => { setPrompts((current) => current.filter((prompt) => prompt.id !== id)); if (editingPromptId === id) resetPromptForm(); showToast("Đã xóa prompt"); }} onEdit={openPromptForEditing} onCopy={(prompt) => { setPrompts((current) => [{ ...prompt, id: Date.now(), title: `${prompt.title} (bản sao)` }, ...current]); showToast("Đã sao chép prompt"); }} syncState={syncState} /> : screen === "settings" ? <SettingsView tab={settingsTab} setTab={setSettingsTab} category={settingsCategory} setCategory={setSettingsCategory} selectedGroup={selectedGroup} setSelectedGroup={setSelectedGroup} options={options} setOptions={setOptions} fields={fields} setFields={setFields} /> : <JsonView form={form} onImport={importJsonV2} activeCategory={activeCategory} />;
  return <div className="app-shell"><Sidebar screen={screen} onNavigate={openNewPrompt} activeCategory={activeCategory} onCategoryChange={selectPromptCategory} /><main className="main-area"><Toolbar onImport={importJsonV2} onSave={savePrompt} onSaveToCloud={saveToCloud} onClear={clearAll} onSync={loadFromCloud} syncState={syncState} /><div className="content-area">{content}</div><footer className="app-footer">Prompt Manager · Quản lý & tái sử dụng prompt</footer></main>{toast && <div className="toast">{toast}</div>}</div>;
}
