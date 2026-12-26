"use client";

import { useMemo, useState } from "react";
import { ChevronDown, Plus, Trash2 } from "lucide-react";

export type ImageCategory = "character" | "action" | "scenery" | "animal";
export type FieldConfig = { key: string; label: string; type: "text" | "select"; options?: string[]; optionGroup?: string; required?: boolean; placeholder?: string };
type Group = { key: string; category?: ImageCategory; number: number; label: string; shortLabel: string; icon: string; fields: FieldConfig[] };
export type BuilderSettings = { options: Record<string, string[]>; fields: Record<string, FieldConfig[]> };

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


export const defaultSettings: BuilderSettings = {
  options: expandedOptionLists,
  fields: Object.fromEntries(groups.map((group) => [group.key, group.fields])),
};

const categoryNames: Record<ImageCategory, string> = {
  character: "Nhân vật",
  scenery: "Cảnh vật",
  action: "Hành động",
  animal: "Động vật",
};
const categoryOrder: ImageCategory[] = ["character", "scenery", "action", "animal"];

export function makePrompt(form: Record<string, string>, category: ImageCategory): string {
  if (category === "character") {
    const character = `Character: ${form.name || "a character"}, ${form.age || "young"}, ${form.gender || "unspecified"}; ${form.appearance || "distinctive appearance"}, ${form.expression || "expressive mood"}, ${form.pose || "natural pose"}. ${form.hair_style || form.hair || "distinctive hair"}, ${form.eye_color || form.eyes || "expressive eyes"}, ${form.skin_tone || "natural skin"}.`;
    const clothing = `Clothing: ${form.outfit || "detailed clothing"} in ${form.color || "natural colors"}, ${form.clothing_material || "authentic materials"}, ${form.clothing_condition || "well cared for"}; ${form.outerwear || "layered outerwear"}, ${form.footwear || "practical footwear"}, ${form.accessories || "subtle accessories"}.`;
    const prop = form.item || form.description || form.secondary_item ? `Prop: ${form.item || "a meaningful prop"}${form.secondary_item ? `, with ${form.secondary_item}` : ""}. ${form.description || form.details || "Visible handcrafted details"}.` : "";
    const camera = `Camera: ${form.shot || "Medium shot"}, ${form.angle || "eye level"}, ${form.aspect_ratio || "16:9"}, ${form.motion || "static"}, ${form.depth_of_field || "shallow depth of field"}, ${form.focus || "clear subject focus"}, ${form.composition || "balanced composition"}.`;
    const lighting = `Lighting: ${form.type || "soft light"}, ${form.direction || "directional lighting"}, ${form.intensity || "moderate intensity"}, ${form.source || "natural source"}, ${form.temperature || "warm color temperature"}, ${form.contrast || "balanced contrast"}.`;
    const style = `Style: ${form.style || "cinematic style"}, ${form.reference || "cinematic reference"}, ${form.rendering || "detailed rendering"}, ${form.texture || "rich textures"}, ${form.mood || "evocative mood"}.`;
    const quality = `Quality: ${form.detail || "high detail"}, ${form.resolution || "8K"}, ${form.quality || "high quality"}, ${form.sharpness || "sharp focus"}, ${form.hdr || "high dynamic range"}, ${form.render_engine || "advanced rendering"}.${form.negative ? ` Avoid ${form.negative}.` : ""} ${form.guidance || ""}`;
    return `${character} ${clothing} ${prop} ${camera} ${lighting} ${style} ${quality}`.trim();
  }

  if (category === "animal") {
    const subject = `Animal: ${form.animal_species || "a wild animal"}, ${form.animal_breed || "distinctive breed"}, ${form.animal_age || "adult"}, ${form.animal_sex || "unspecified"}${form.animal_name ? `, named ${form.animal_name}` : ""}.`;
    const appearance = `Appearance: ${form.animal_size || "natural size"}, ${form.animal_body || "well-proportioned body"}, ${form.animal_coat || "detailed coat or skin"}, ${form.animal_colors || "natural colors"}, ${form.animal_markings || "distinctive markings"}, ${form.animal_eyes || "expressive eyes"}, ${form.animal_ears || "natural ears or horns"}, ${form.animal_tail || "natural tail"}, ${form.animal_features || "recognizable features"}.`;
    const pose = `Pose and expression: ${form.animal_pose || "a natural pose"}, ${form.animal_expression || "alert expression"}, ${form.animal_gaze || "looking forward"}, ${form.animal_stance || "stable stance"}, ${form.animal_action || "moving naturally"}.`;
    const habitat = `Habitat: ${form.animal_habitat || "a natural habitat"}, ${form.animal_location || "a cinematic location"}, ${form.animal_terrain || "layered terrain"}, ${form.animal_vegetation || "surrounding vegetation"}, ${form.animal_time || "golden hour"}, ${form.animal_weather || "atmospheric weather"}.`;
    const behavior = `Behavior: ${form.animal_behavior || "natural animal behavior"}, ${form.animal_interaction || "interacting with the environment"}, ${form.animal_movement || "natural movement"}${form.animal_companion ? `, accompanied by ${form.animal_companion}` : ""}${form.animal_sound ? `. Sound suggestion: ${form.animal_sound}.` : ""}`;
    const camera = `Camera: ${form.animal_shot || "Medium Shot"}, ${form.animal_angle || "eye level"}, ${form.animal_aspect_ratio || "16:9"}, focus on ${form.animal_focus || "the eyes"}, ${form.animal_depth || "shallow depth of field"}, ${form.animal_composition || "balanced composition"}.`;
    const style = `Style and lighting: ${form.animal_style || "wildlife photography"}, ${form.animal_palette || "natural colors"}, ${form.animal_lighting || "natural light"}, ${form.animal_mood || "wild and majestic mood"}, ${form.animal_texture || "realistic texture"}.`;
    const quality = `Quality: ${form.animal_detail || "high detail"}, ${form.animal_resolution || "8K"}, ${form.animal_quality || "high quality"}${form.animal_negative ? `. Avoid ${form.animal_negative}.` : ""}${form.animal_background ? ` ${form.animal_background}.` : ""}`;
    return `${subject} ${appearance} ${pose} ${habitat} ${behavior}. ${camera} ${style} ${quality}`.trim();
  }

  if (category === "scenery") {
    const scenery = `Scenery: ${form.scene_type || "a natural landscape"} at ${form.location || "a cinematic environment"}${form.region ? `, ${form.region}` : ""}, during ${form.time || "golden hour"}. ${form.scene || "Layered environmental details"}, ${form.background || "distant background"}, ${form.scale || "wide space"}.`;
    const weather = `Weather: ${form.weather || "atmospheric weather"}, ${form.season || "a beautiful season"}, ${form.atmosphere || "rich atmosphere"}, ${form.clouds || "soft clouds"}, ${form.sky_color || "a colorful sky"}${form.special_phenomenon ? `, ${form.special_phenomenon}` : ""}.`;
    const terrain = `Landscape: ${form.terrain || "layered terrain"}, ${form.vegetation || "natural vegetation"}, ${form.water || "subtle water details"}, ${form.landmark || "distinctive landmarks"}.`;
    const style = `Style: ${form.scenery_style || "cinematic scenery"}, ${form.scenery_composition || "balanced composition"}, ${form.scenery_ratio || "16:9"}, ${form.scenery_palette || "natural colors"}, ${form.scenery_detail || "high detail"}, ${form.environment_light || "soft ambient light"}.`;
    const extra = [form.scenery_extra, form.scenery_note].filter(Boolean).join(". ");
    return `${scenery} ${weather} ${terrain} ${style}${extra ? ` Additional details: ${extra}.` : ""}`.trim();
  }

  const action = `Action: ${form.main_action || "a dynamic movement"}${form.action_details ? `, ${form.action_details}` : ""}${form.action_result ? `, resulting in ${form.action_result}` : ""}. ${form.action_type || "subtle movement"}, ${form.action_intensity || "moderate intensity"}.`;
  const poses = `Poses and expressions: ${form.character_pose || "a clear character pose"}, ${form.character_expression || "focused expression"}; ${form.target_pose || "responsive target pose"}, ${form.target_expression || "visible target reaction"}.`;
  const direction = `Movement: ${form.character_direction || "natural direction"}, ${form.target_direction || "responsive movement"}, ${form.action_camera || "cinematic tracking shot"}.`;
  const timing = `Timing: from ${form.action_start || "the beginning"} to ${form.action_peak || "the climax"}, ending with ${form.action_end || "a clear resolution"}.`;
  const prop = form.action_prop || form.prop_description ? `Tool: ${form.action_prop || "a supporting tool"}, ${form.prop_hand || "used naturally"}. ${form.prop_description || ""}` : "";
  const effects = `Effects: ${form.motion_effect || "natural motion"}, ${form.impact_effect || "subtle impact"}${form.sound_effect ? `, ${form.sound_effect}` : ""}.`;
  const extra = [form.action_lighting, form.action_note].filter(Boolean).join(". ");
  return `${action} ${poses} ${direction} ${timing} ${prop} ${effects}${extra ? ` Additional details: ${extra}.` : ""}`.trim();
}

export function makeJson(form: Record<string, string>) {
  return {
    subject: { name: form.name, age: form.age, gender: form.gender, appearance: form.appearance, expression: form.expression, pose: form.pose, ethnicity: form.ethnicity, profession: form.profession, role: form.role, hair: form.hair, eyes: form.eyes },
    character_details: { hair_style: form.hair_style, hair_color: form.hair_color, beard: form.beard, eye_color: form.eye_color, skin_tone: form.skin_tone, distinctive_features: form.distinctive_features },
    character_mood: { pose: form.character_pose, gaze: form.gaze, mood: form.character_mood, head_direction: form.head_direction },
    clothing: { outfit: form.outfit, color: form.color, accessories: form.accessories, material: form.clothing_material, condition: form.clothing_condition, outerwear: form.outerwear, footwear: form.footwear, headwear: form.headwear, gloves: form.gloves, jewelry: form.jewelry },
    weapon_prop: { item: form.item, description: form.description, secondary_item: form.secondary_item, material: form.weapon_material, condition: form.weapon_condition, details: form.details, count: form.count },
    environment: { location: form.location, region: form.region, type: form.scene_type, time: form.time, weather: form.weather, description: form.scene, season: form.season, atmosphere: form.atmosphere, background: form.background, scale: form.scale },
    scenery_weather: { weather: form.weather, clouds: form.clouds, sky_color: form.sky_color, special_phenomenon: form.special_phenomenon, light: form.environment_light },
    terrain: { main: form.terrain, vegetation: form.vegetation, water: form.water, highlights: form.landmark },
    scenery_style: { style: form.scenery_style, composition: form.scenery_composition, aspect_ratio: form.scenery_ratio, palette: form.scenery_palette, detail: form.scenery_detail },
    scenery_other: { extra: form.scenery_extra, note: form.scenery_note },
    camera: { shot: form.shot, angle: form.angle, aspect_ratio: form.aspect_ratio, motion: form.motion, depth_of_field: form.depth_of_field, focus: form.focus, composition: form.composition },
    lighting: { type: form.type, direction: form.direction, intensity: form.intensity, source: form.source, temperature: form.temperature, contrast: form.contrast },
    style: { style: form.style, detail: form.detail, palette: form.palette, reference: form.reference, rendering: form.rendering, texture: form.texture, mood: form.mood },
    quality: { resolution: form.resolution, quality: form.quality, negative_prompt: form.negative, sharpness: form.sharpness, hdr: form.hdr, render_engine: form.render_engine, guidance: form.guidance },
    animal_subject: { species: form.animal_species, breed: form.animal_breed, name: form.animal_name, sex: form.animal_sex, age: form.animal_age, count: form.animal_count },
    animal_appearance: { size: form.animal_size, body: form.animal_body, coat: form.animal_coat, colors: form.animal_colors, markings: form.animal_markings, eyes: form.animal_eyes, ears: form.animal_ears, tail: form.animal_tail, features: form.animal_features },
    animal_pose: { pose: form.animal_pose, expression: form.animal_expression, gaze: form.animal_gaze, stance: form.animal_stance, action: form.animal_action },
    animal_habitat: { habitat: form.animal_habitat, location: form.animal_location, terrain: form.animal_terrain, vegetation: form.animal_vegetation, time: form.animal_time, weather: form.animal_weather },
    animal_behavior: { behavior: form.animal_behavior, interaction: form.animal_interaction, companion: form.animal_companion, movement: form.animal_movement, sound: form.animal_sound },
    animal_camera: { shot: form.animal_shot, angle: form.animal_angle, aspect_ratio: form.animal_aspect_ratio, focus: form.animal_focus, depth: form.animal_depth, composition: form.animal_composition },
    animal_style: { style: form.animal_style, palette: form.animal_palette, lighting: form.animal_lighting, mood: form.animal_mood, texture: form.animal_texture },
    animal_quality: { resolution: form.animal_resolution, detail: form.animal_detail, quality: form.animal_quality, negative_prompt: form.animal_negative, background: form.animal_background },
    action: { type: form.action_type, intensity: form.action_intensity, main_action: form.main_action, details: form.action_details, result: form.action_result },
    poses: { character_pose: form.character_pose, character_expression: form.character_expression, target_pose: form.target_pose, target_expression: form.target_expression },
    movement_direction: { character: form.character_direction, target: form.target_direction, camera_follow: form.action_camera },
    timing: { start: form.action_start, climax: form.action_peak, end: form.action_end },
    action_prop: { item: form.action_prop, hand: form.prop_hand, description: form.prop_description },
    action_effects: { motion: form.motion_effect, impact: form.impact_effect, sound: form.sound_effect },
    action_other: { lighting: form.action_lighting, note: form.action_note },
  };
}

const legacySections: Record<string, Record<string, string>> = {
  subject: Object.fromEntries(["name", "age", "gender", "appearance", "expression", "pose", "ethnicity", "profession", "role", "hair", "eyes"].map((key) => [key, key])),
  character_details: Object.fromEntries(["hair_style", "hair_color", "beard", "eye_color", "skin_tone", "distinctive_features"].map((key) => [key, key])),
  character_mood: { pose: "character_pose", gaze: "gaze", mood: "character_mood", head_direction: "head_direction" },
  clothing: { outfit: "outfit", color: "color", accessories: "accessories", material: "clothing_material", condition: "clothing_condition", outerwear: "outerwear", footwear: "footwear", headwear: "headwear", gloves: "gloves", jewelry: "jewelry" },
  weapon_prop: { item: "item", description: "description", secondary_item: "secondary_item", material: "weapon_material", condition: "weapon_condition", details: "details", count: "count" },
  environment: { location: "location", region: "region", type: "scene_type", time: "time", weather: "weather", description: "scene", season: "season", atmosphere: "atmosphere", background: "background", scale: "scale" },
  scenery_weather: { weather: "weather", clouds: "clouds", sky_color: "sky_color", special_phenomenon: "special_phenomenon", light: "environment_light" },
  terrain: { main: "terrain", vegetation: "vegetation", water: "water", highlights: "landmark" },
  scenery_style: { style: "scenery_style", composition: "scenery_composition", aspect_ratio: "scenery_ratio", palette: "scenery_palette", detail: "scenery_detail" },
  scenery_other: { extra: "scenery_extra", note: "scenery_note" },
  camera: Object.fromEntries(["shot", "angle", "aspect_ratio", "motion", "depth_of_field", "focus", "composition"].map((key) => [key, key])),
  lighting: Object.fromEntries(["type", "direction", "intensity", "source", "temperature", "contrast"].map((key) => [key, key])),
  style: Object.fromEntries(["style", "detail", "palette", "reference", "rendering", "texture", "mood"].map((key) => [key, key])),
  quality: { resolution: "resolution", quality: "quality", negative_prompt: "negative", sharpness: "sharpness", hdr: "hdr", render_engine: "render_engine", guidance: "guidance" },
  animal_subject: Object.fromEntries(["species", "breed", "name", "sex", "age", "count"].map((key) => [key, `animal_${key}`])),
  animal_appearance: Object.fromEntries(["size", "body", "coat", "colors", "markings", "eyes", "ears", "tail", "features"].map((key) => [key, `animal_${key}`])),
  animal_pose: Object.fromEntries(["pose", "expression", "gaze", "stance", "action"].map((key) => [key, `animal_${key}`])),
  animal_habitat: Object.fromEntries(["habitat", "location", "terrain", "vegetation", "time", "weather"].map((key) => [key, `animal_${key}`])),
  animal_behavior: Object.fromEntries(["behavior", "interaction", "companion", "movement", "sound"].map((key) => [key, `animal_${key}`])),
  animal_camera: Object.fromEntries(["shot", "angle", "aspect_ratio", "focus", "depth", "composition"].map((key) => [key, `animal_${key}`])),
  animal_style: Object.fromEntries(["style", "palette", "lighting", "mood", "texture"].map((key) => [key, `animal_${key}`])),
  animal_quality: { resolution: "animal_resolution", detail: "animal_detail", quality: "animal_quality", negative_prompt: "animal_negative", background: "animal_background" },
  action: { type: "action_type", intensity: "action_intensity", main_action: "main_action", details: "action_details", result: "action_result" },
  poses: { character_pose: "character_pose", character_expression: "character_expression", target_pose: "target_pose", target_expression: "target_expression" },
  movement_direction: { character: "character_direction", target: "target_direction", camera_follow: "action_camera" },
  timing: { start: "action_start", climax: "action_peak", end: "action_end" },
  action_prop: { item: "action_prop", hand: "prop_hand", description: "prop_description" },
  action_effects: { motion: "motion_effect", impact: "impact_effect", sound: "sound_effect" },
  action_other: { lighting: "action_lighting", note: "action_note" },
};

/** Read both the old nested export and a flat builder form. Unknown JSON is left alone. */
export function parseBuilderJson(input: unknown): Record<string, string> | null {
  let value: unknown = input;
  if (typeof value === "string") {
    try { value = JSON.parse(value); } catch { return null; }
  }
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const source = value as Record<string, unknown>;
  const output: Record<string, string> = {};
  const knownFields = new Set(groups.flatMap((group) => group.fields.map((field) => field.key)));
  for (const [key, raw] of Object.entries(source)) {
    if (knownFields.has(key) && (typeof raw === "string" || typeof raw === "number")) output[key] = String(raw);
  }
  for (const [section, keyMap] of Object.entries(legacySections)) {
    const rawSection = source[section];
    if (!rawSection || typeof rawSection !== "object" || Array.isArray(rawSection)) continue;
    for (const [key, formKey] of Object.entries(keyMap)) {
      const raw = (rawSection as Record<string, unknown>)[key];
      if (typeof raw !== "string" && typeof raw !== "number") continue;
      const text = String(raw);
      if (text || !(formKey in output)) output[formKey] = text;
    }
  }
  return Object.keys(output).length ? output : null;
}

export function missingRequired(form: Record<string, string>, category: ImageCategory, settings: BuilderSettings): string | undefined {
  for (const group of groups.filter((item) => item.category === category).sort((a, b) => a.number - b.number)) {
    for (const field of settings.fields[group.key] || group.fields) {
      if (field.required && !form[field.key]?.trim()) return field.label || field.key;
    }
  }
  return undefined;
}

type ImageBuilderProps = {
  form: Record<string, string>;
  category: ImageCategory;
  settings: BuilderSettings;
  onChange: (key: string, value: string) => void;
  onCategory: (category: ImageCategory) => void;
};

function BuilderGroup({ group, index, form, settings, onChange }: { group: Group; index: number; form: Record<string, string>; settings: BuilderSettings; onChange: (key: string, value: string) => void }) {
  const [expanded, setExpanded] = useState(index === 0);
  const fields = settings.fields[group.key] || group.fields;
  const filled = fields.filter((field) => Boolean(form[field.key]?.trim())).length;
  return <section className={`ib-group ${expanded ? "ib-open" : ""}`}>
    <button type="button" className="ib-group-toggle" aria-expanded={expanded} onClick={() => setExpanded((value) => !value)}><span className="ib-group-number">{String(index + 1).padStart(2, "0")}</span><span className="ib-group-name">{group.shortLabel}</span><span className="ib-group-progress">{filled}/{fields.length}</span><ChevronDown size={16} /></button>
    {expanded && <div className="ib-fields">{fields.map((field) => {
      const options = field.optionGroup ? settings.options[field.optionGroup] || field.options || [] : field.options?.length ? field.options : settings.options[group.key] || [];
      const listId = `ib-list-${group.key}-${field.key}`;
      return <label className="ib-field" key={field.key}><span>{field.label || "Kiểu ánh sáng"}{field.required ? " *" : ""}</span><input type="text" value={form[field.key] || ""} placeholder={field.placeholder || (field.type === "select" ? "Chọn hoặc nhập..." : "Nhập mô tả...")} list={field.type === "select" && options.length ? listId : undefined} onChange={(event) => onChange(field.key, event.target.value)} />{field.type === "select" && options.length > 0 && <datalist id={listId}>{options.map((option, optionIndex) => <option value={option} key={`${option}-${optionIndex}`} />)}</datalist>}</label>;
    })}</div>}
  </section>;
}

export function ImageBuilder({ form, category, settings, onChange, onCategory }: ImageBuilderProps) {
  const visibleGroups = useMemo(() => groups.filter((group) => group.category === category).sort((a, b) => a.number - b.number), [category]);
  return <div className="ib-builder">
    <div className="ib-category-tabs" role="tablist" aria-label="Loại prompt hình ảnh">
      {categoryOrder.map((key) => <button key={key} type="button" role="tab" aria-selected={key === category} className={key === category ? "ib-active" : ""} onClick={() => onCategory(key)}>{categoryNames[key]}</button>)}
    </div>
    <p className="ib-intro">Chọn nhóm và điền những chi tiết cần thiết. Bạn có thể để trống các trường khác.</p>
    <div className="ib-groups">{visibleGroups.map((group, index) => <BuilderGroup key={`${category}:${group.key}`} group={group} index={index} form={form} settings={settings} onChange={onChange} />)}</div>
  </div>;
}

type BuilderSettingsEditorProps = { settings: BuilderSettings; onChange: (settings: BuilderSettings) => void };

export function BuilderSettingsEditor({ settings, onChange }: BuilderSettingsEditorProps) {
  const [category, setCategory] = useState<ImageCategory>("character");
  const [groupKey, setGroupKey] = useState("subject");
  const [tab, setTab] = useState<"fields" | "options">("fields");
  const [newOption, setNewOption] = useState("");
  const [optionDrafts, setOptionDrafts] = useState<Record<string, string>>({});
  const visibleGroups = groups.filter((group) => group.category === category).sort((a, b) => a.number - b.number);
  const group = visibleGroups.find((item) => item.key === groupKey) || visibleGroups[0];
  if (!group) return null;
  const fields = settings.fields[group.key] || group.fields;
  const options = settings.options[group.key] || [];
  const setFields = (next: FieldConfig[]) => onChange({ ...settings, fields: { ...settings.fields, [group.key]: next } });
  const setOptions = (next: string[]) => onChange({ ...settings, options: { ...settings.options, [group.key]: next } });
  const addField = () => setFields([...fields, { key: `custom_${Date.now().toString(36)}`, label: "Trường mới", type: "text" }]);
  const addOption = () => {
    const option = newOption.trim();
    if (!option || options.includes(option)) return;
    setOptions([...options, option]);
    setNewOption("");
  };
  return <div className="ib-settings">
    <div className="ib-settings-head"><h2>Tuỳ chỉnh trình tạo hình ảnh</h2><p>Quản lý các trường nhập và lựa chọn theo từng nhóm.</p></div>
    <div className="ib-settings-nav">
      <label>Loại hình ảnh<select value={category} onChange={(event) => { const next = event.target.value as ImageCategory; setCategory(next); setGroupKey(groups.find((item) => item.category === next)?.key || ""); }}>{categoryOrder.map((key) => <option value={key} key={key}>{categoryNames[key]}</option>)}</select></label>
      <label>Nhóm thông tin<select value={group.key} onChange={(event) => setGroupKey(event.target.value)}>{visibleGroups.map((item) => <option value={item.key} key={item.key}>{item.shortLabel}</option>)}</select></label>
    </div>
    <div className="ib-settings-tabs"><button type="button" className={tab === "fields" ? "ib-active" : ""} onClick={() => setTab("fields")}>Trường thông tin <span>{fields.length}</span></button><button type="button" className={tab === "options" ? "ib-active" : ""} onClick={() => setTab("options")}>Lựa chọn gợi ý <span>{options.length}</span></button></div>
    {tab === "fields" ? <div className="ib-editor-list">
      <div className="ib-editor-list-head"><strong>Trường trong “{group.shortLabel}”</strong><button type="button" onClick={addField}><Plus size={15} /> Thêm trường</button></div>
      {fields.map((field, index) => <div className="ib-editor-row" key={field.key}>
        <div className="ib-editor-row-top"><span className="ib-editor-index">{String(index + 1).padStart(2, "0")}</span><input aria-label={`Tên trường ${index + 1}`} value={field.label} onChange={(event) => setFields(fields.map((item, i) => i === index ? { ...item, label: event.target.value } : item))} /><button type="button" aria-label={`Xoá trường ${field.label}`} onClick={() => setFields(fields.filter((_, i) => i !== index))}><Trash2 size={16} /></button></div>
        <div className="ib-editor-row-bottom"><label>Kiểu<select value={field.type} onChange={(event) => setFields(fields.map((item, i) => i === index ? { ...item, type: event.target.value as FieldConfig["type"] } : item))}><option value="text">Văn bản</option><option value="select">Có gợi ý</option></select></label><label>Gợi ý nhập<input value={field.placeholder || ""} placeholder="Tuỳ chọn" onChange={(event) => setFields(fields.map((item, i) => i === index ? { ...item, placeholder: event.target.value } : item))} /></label><label className="ib-required"><input type="checkbox" checked={Boolean(field.required)} onChange={(event) => setFields(fields.map((item, i) => i === index ? { ...item, required: event.target.checked } : item))} /> Bắt buộc</label></div>
        {field.type === "select" && <div className="ib-editor-row-bottom ib-editor-select-options"><label>Nhóm gợi ý<input value={field.optionGroup || ""} placeholder={group.key} onChange={(event) => setFields(fields.map((item, i) => i === index ? { ...item, optionGroup: event.target.value } : item))} /></label><label>Giá trị riêng (cách nhau bằng dấu phẩy)<input value={optionDrafts[`${group.key}:${field.key}`] ?? (field.options || []).join(", ")} placeholder="Gợi ý 1, Gợi ý 2" onChange={(event) => setOptionDrafts((current) => ({ ...current, [`${group.key}:${field.key}`]: event.target.value }))} onBlur={(event) => { const values = event.target.value.split(",").map((value) => value.trim()).filter(Boolean); setFields(fields.map((item, i) => i === index ? { ...item, options: values } : item)); setOptionDrafts((current) => { const next = { ...current }; delete next[`${group.key}:${field.key}`]; return next; }); }} /></label></div>}
      </div>)}
      {!fields.length && <p className="ib-editor-empty">Nhóm này chưa có trường. Bấm “Thêm trường” để bắt đầu.</p>}
    </div> : <div className="ib-editor-list">
      <div className="ib-editor-list-head"><strong>Gợi ý cho “{group.shortLabel}”</strong></div>
      <p className="ib-editor-help">Các gợi ý này xuất hiện trong những trường sử dụng nhóm lựa chọn tương ứng. Bạn vẫn có thể nhập giá trị riêng.</p>
      {options.map((option, index) => <div className="ib-option-row" key={index}><span className="ib-editor-index">{String(index + 1).padStart(2, "0")}</span><input aria-label={`Lựa chọn ${index + 1}`} value={option} onChange={(event) => setOptions(options.map((item, i) => i === index ? event.target.value : item))} /><button type="button" aria-label={`Xoá lựa chọn ${option}`} onClick={() => setOptions(options.filter((_, i) => i !== index))}><Trash2 size={16} /></button></div>)}
      <div className="ib-option-add"><input aria-label="Lựa chọn mới" value={newOption} placeholder="Thêm lựa chọn mới..." onChange={(event) => setNewOption(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); addOption(); } }} /><button type="button" onClick={addOption}><Plus size={15} /> Thêm</button></div>
    </div>}
  </div>;
}
