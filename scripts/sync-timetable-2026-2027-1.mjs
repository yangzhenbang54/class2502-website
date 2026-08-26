import { createClient } from "@supabase/supabase-js";

const semester = "2026-2027-1";
const weeks = (...ranges) => ranges.flatMap(([start, end, step = 1]) => {
  const result = [];
  for (let week = start; week <= end; week += step) result.push(week);
  return result;
});

const colors = ["#2563EB", "#0F766E", "#9333EA", "#C2410C", "#0369A1", "#B45309", "#BE123C", "#4F46E5", "#15803D", "#A21CAF"];
const courses = [
  { name: "商业经济学", code: ".005", teacher: "Flynn Grace", classroom: "博观楼JB201", color: colors[0], slots: [
    { weekday: 1, startPeriod: 1, endPeriod: 4, weeks: weeks([1, 4], [6, 9]) },
    { weekday: 2, startPeriod: 3, endPeriod: 3, weeks: weeks([1, 2]), },
    { weekday: 3, startPeriod: 1, endPeriod: 4, weeks: weeks([1, 3], [5, 8]) },
    { weekday: 4, startPeriod: 1, endPeriod: 4, weeks: weeks([1, 3], [5, 8]) },
    { weekday: 4, startPeriod: 11, endPeriod: 11, weeks: weeks([1, 3], [5, 9]) },
    { weekday: 4, startPeriod: 12, endPeriod: 13, weeks: [9], classroom: "博观楼JB302" },
    { weekday: 5, startPeriod: 3, endPeriod: 3, weeks: [1, 2, 5] },
  ] },
  { name: "金工专门用途学术英语1", code: ".002", teacher: "胡君", classroom: "博文楼JA211", color: colors[1], slots: [{ weekday: 2, startPeriod: 1, endPeriod: 2, weeks: weeks([1, 17]) }] },
  { name: "统计学", code: ".003", teacher: "陈燕华", classroom: "博文楼JA105", credits: 4, color: colors[2], slots: [{ weekday: 2, startPeriod: 3, endPeriod: 5, weeks: weeks([1, 17]) }] },
  { name: "概率论与数理统计", code: ".006", teacher: "刘保庆", classroom: "博文楼JA301", credits: 3, color: colors[3], slots: [
    { weekday: 3, startPeriod: 4, endPeriod: 5, weeks: weeks([1, 17]) },
    { weekday: 4, startPeriod: 4, endPeriod: 5, weeks: weeks([1, 17]) },
  ] },
  { name: "马克思主义基本原理", code: ".028", teacher: "夏玉凡", classroom: "博远楼JC203", color: colors[4], slots: [
    { weekday: 5, startPeriod: 2, endPeriod: 2, weeks: weeks([1, 7], [10, 17]) },
    { weekday: 5, startPeriod: 4, endPeriod: 5, weeks: weeks([1, 17]) },
  ] },
  { name: "管理学概论", code: ".006", teacher: "Tanya Ruth Jurado", classroom: "博观楼JB202", color: colors[5], slots: [
    { weekday: 1, startPeriod: 6, endPeriod: 8, weeks: weeks([6, 8]) },
    { weekday: 1, startPeriod: 8, endPeriod: 8, weeks: weeks([10, 12]) },
    { weekday: 2, startPeriod: 12, endPeriod: 12, weeks: [11] },
    { weekday: 3, startPeriod: 7, endPeriod: 7, weeks: weeks([6, 8]) },
    { weekday: 3, startPeriod: 12, endPeriod: 12, weeks: [11] },
    { weekday: 4, startPeriod: 6, endPeriod: 8, weeks: weeks([6, 8]) },
    { weekday: 4, startPeriod: 8, endPeriod: 8, weeks: weeks([10, 12]) },
    { weekday: 5, startPeriod: 6, endPeriod: 7, weeks: weeks([6, 8], [10, 11]) },
  ] },
  { name: "理财规划", code: ".002", teacher: "周汉", classroom: "博文楼JA212", color: colors[6], slots: [
    { weekday: 2, startPeriod: 6, endPeriod: 8, weeks: weeks([1, 17]) },
    { weekday: 3, startPeriod: 7, endPeriod: 7, weeks: weeks([10, 12]) },
    { weekday: 4, startPeriod: 6, endPeriod: 8, weeks: weeks([1, 17]) },
  ] },
  { name: "金融机构与市场", code: ".001", teacher: "Leon Lin", classroom: "博观楼JB202", color: colors[7], slots: [
    { weekday: 1, startPeriod: 6, endPeriod: 7, weeks: weeks([1, 4]) },
    { weekday: 2, startPeriod: 9, endPeriod: 10, weeks: weeks([1, 4], [6, 9]) },
    { weekday: 2, startPeriod: 11, endPeriod: 11, weeks: weeks([2, 6, 2]) },
    { weekday: 3, startPeriod: 9, endPeriod: 10, weeks: weeks([1, 4], [6, 8]) },
    { weekday: 4, startPeriod: 6, endPeriod: 7, weeks: weeks([1, 3]) },
    { weekday: 4, startPeriod: 9, endPeriod: 10, weeks: weeks([1, 4], [6, 8]) },
    { weekday: 5, startPeriod: 6, endPeriod: 7, weeks: weeks([1, 3]) },
  ] },
  { name: "MATLAB基础与应用", code: ".001", teacher: "李晓鹏", classroom: "博观楼JB206", color: colors[8], slots: [{ weekday: 1, startPeriod: 9, endPeriod: 10, weeks: weeks([1, 17]) }] },
  { name: "形势与政策（3）", code: ".109", teacher: "李超雅", classroom: "博文楼JA205", color: colors[9], slots: [{ weekday: 5, startPeriod: 11, endPeriod: 12, weeks: weeks([10, 13]) }] },
];

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
const { data: existing, error: readError } = await supabase.from("courses").select("id,name,semester").eq("semester", semester).is("deleted_at", null);
if (readError) throw readError;
const used = new Set();
for (const course of courses) {
  const match = (existing ?? []).find((row) => !used.has(row.id) && row.name === course.name);
  const payload = { ...course, semester, course_type: "必修", credits: course.credits ?? null, description: "南京财经大学 2026-2027-1 官方课表", schedule: course.slots };
  delete payload.slots;
  if (match) {
    const { error } = await supabase.from("courses").update(payload).eq("id", match.id);
    if (error) throw error;
    used.add(match.id);
    console.log(`updated ${course.name}`);
  } else {
    const { error } = await supabase.from("courses").insert(payload);
    if (error) throw error;
    console.log(`inserted ${course.name}`);
  }
}
for (const row of existing ?? []) {
  if (!used.has(row.id)) {
    const { error } = await supabase.from("courses").update({ deleted_at: new Date().toISOString() }).eq("id", row.id);
    if (error) throw error;
    console.log(`archived stale ${row.name}`);
  }
}
