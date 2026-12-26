import assert from "node:assert/strict";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { runnerImport } from "vite";

const source = fileURLToPath(new URL("../app/prompts.ts", import.meta.url));
const { module: prompts } = await runnerImport(source, { configFile: false });
const { matches, mergePrompts, readPrompt, substitute, variables } = prompts;

test("finds Vietnamese words across metadata without accents or a fixed topic list", () => {
  const prompt = readPrompt({
    content: "Đề xuất thực đơn\nDùng nguyên liệu theo mùa",
    topic: "Ẩm thực gia đình",
    tags: ["Bữa tối"],
    notes: "Ít đường",
  });
  assert.equal(prompt.title, "Đề xuất thực đơn");
  assert.ok(matches(prompt, "DUONG  am thuc don bua toi"));
  assert.ok(!matches(prompt, "thuc don du lich"));
});

test("fills repeated variables literally and leaves missing or blank values intact", () => {
  const text = "{{ địa điểm }} đến {{địa điểm}} trong {{số ngày}}. {{ghi chú}}";
  assert.deepEqual(variables(text), ["địa điểm", "số ngày", "ghi chú"]);
  assert.equal(
    substitute(text, { "địa điểm": "Đà Lạt $&", "số ngày": " " }),
    "Đà Lạt $& đến Đà Lạt $& trong {{số ngày}}. {{ghi chú}}",
  );
});

test("recovers image builder fields and metadata from legacy records", () => {
  const prompt = readPrompt({
    id: "42",
    topic: "Tạo cảnh vật",
    description: "Cảnh biển lúc bình minh",
    data: {
      location: "Bờ biển",
      image_url_scenery: "beach.png",
      prompt_notes: "Ánh sáng tự nhiên",
      prompt_tags: "Biển, #Ảnh, biển",
      prompt_favorite: "true",
    },
  });
  assert.equal(prompt.id, 42);
  assert.equal(prompt.category, "scenery");
  assert.equal(prompt.imageUrl, "beach.png");
  assert.equal(prompt.data.location, "Bờ biển");
  assert.equal(prompt.notes, "Ánh sáng tự nhiên");
  assert.deepEqual(prompt.tags, ["Biển", "Ảnh"]);
  assert.equal(prompt.favorite, true);
});

test("importing a backup twice skips copies but preserves different records with a shared ID", () => {
  const original = readPrompt({ id: 3, description: "Lập kế hoạch" });
  const incoming = [{ ...original, id: 8 }, { ...original, notes: "Bản dành cho nhóm" }];
  const merged = mergePrompts([original], incoming);
  assert.equal(merged.length, 2);
  assert.deepEqual(merged[0], original);
  assert.equal(merged[1].notes, "Bản dành cho nhóm");
  assert.notEqual(merged[1].id, original.id);
  assert.deepEqual(mergePrompts(merged, incoming), merged);
});

test("reimporting keeps a renamed topic, removed cover and other illustrations", () => {
  const original = readPrompt({
    title: "Cảnh rừng", description: "Cây trong sương",
    data: {
      prompt_category: "scenery", prompt_topic: "Cũ", image_url_scenery: "forest.png",
      image_url_animal: "owl.png", prompt_favorite: "true",
    },
  });
  const edited = { ...original, topic: "Sinh thái", imageUrl: "", favorite: false };
  const restored = readPrompt(JSON.parse(JSON.stringify(edited)));
  assert.equal(restored.topic, "Sinh thái");
  assert.equal(restored.imageUrl, "");
  assert.equal(restored.imageUrls.animal, "owl.png");
  const sheet = prompts.toSheet(edited);
  const fromSheet = readPrompt({ description: sheet.description, data: sheet.data });
  assert.equal(fromSheet.imageUrl, "");
  assert.equal(fromSheet.imageUrls.animal, "owl.png");
  assert.equal(fromSheet.favorite, false);
  assert.equal(fromSheet.topic, "Sinh thái");
  assert.equal(mergePrompts([original], [{ ...original, imageUrls: { animal: "fox.png" } }]).length, 2);
});
