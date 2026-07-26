import { createClient } from "@supabase/supabase-js";

const admin = createClient(
  "https://zfzmdxecppdssbavzzhc.supabase.co",
  "sb_secret_Mte-4uLdWEBi3GbUM-Hx2g_5mjc9xR9",
  { auth: { autoRefreshToken: false, persistSession: false } }
);

// Get user IDs
async function getUserId(studentId) {
  const { data } = await admin.from("students").select("id").eq("student_id", studentId).single();
  return data?.id;
}

const adminId = await getUserId("000000");
const committeeId = await getUserId("250202");

console.log("Seeding test data...\n");

// ---- Courses ----
const courses = [
  { name: "高等数学", code: "MATH201", semester: "2025-2026-1", teacher: "王教授", classroom: "教学楼A201", credits: 4.0, course_type: "必修", color: "#3B82F6", schedule: { day_of_week: 1, start_period: 1, end_period: 3, weeks: [1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16] } },
  { name: "Python程序设计", code: "CS101", semester: "2025-2026-1", teacher: "李教授", classroom: "实验楼B302", credits: 3.0, course_type: "必修", color: "#10B981", schedule: { day_of_week: 2, start_period: 4, end_period: 5, weeks: [1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16] } },
  { name: "金融学", code: "FIN301", semester: "2025-2026-1", teacher: "张教授", classroom: "教学楼C103", credits: 3.0, course_type: "必修", color: "#F59E0B", schedule: { day_of_week: 3, start_period: 1, end_period: 2, weeks: [1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16] } },
  { name: "大学英语", code: "ENG101", semester: "2025-2026-1", teacher: "陈教授", classroom: "教学楼A105", credits: 2.0, course_type: "必修", color: "#EF4444", schedule: { day_of_week: 4, start_period: 1, end_period: 2, weeks: [1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16] } },
  { name: "经济学原理", code: "ECO201", semester: "2025-2026-1", teacher: "赵教授", classroom: "教学楼B201", credits: 3.0, course_type: "选修", color: "#8B5CF6", schedule: { day_of_week: 5, start_period: 3, end_period: 4, weeks: [1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16] } },
];
for (const c of courses) {
  const { error } = await admin.from("courses").insert({ ...c, created_by: committeeId });
  if (error) console.error(`Course ${c.name}:`, error.message);
  else console.log(`✅ ${c.name}`);
}

// ---- Notices ----
const notices = [
  { title: "关于期末考试安排的通知", content: "各位同学：\n\n本学期期末考试将于第17-18周进行。具体考试安排已发布，请登录教务系统查看。\n\n请提前做好复习准备。", summary: "期末考试安排已发布", category: "academic", is_pinned: true, is_published: true, published_at: new Date().toISOString(), author_id: adminId },
  { title: "班级团建活动通知", content: "各位同学：\n\n为增强班级凝聚力，将于本周六组织班级团建活动。\n\n时间：7月28日 14:00\n地点：学校操场\n\n请积极参与！", summary: "本周六班级团建", category: "activity", is_published: true, published_at: new Date(Date.now() - 86400000).toISOString(), author_id: committeeId },
  { title: "调课通知：Python课程", content: "因李教授参加学术会议，下周二Python课程调至周四下午。\n\n原时间：周二 4-5节\n调至：周四 6-7节\n\n请相互转告。", summary: "Python课程临时调课", category: "urgent", is_published: true, published_at: new Date(Date.now() - 172800000).toISOString(), author_id: committeeId },
  { title: "奖学金申请通知", content: "各位同学：\n\n2025-2026学年奖学金申请即将开始。\n\n申请时间：8月1日-8月15日\n申请方式：登录学工系统在线申请\n\n请符合条件的同学按时提交申请材料。", summary: "奖学金申请即将开始", category: "academic", is_published: true, published_at: new Date(Date.now() - 259200000).toISOString(), author_id: adminId },
  { title: "班费使用公示（草稿）", content: "本学期班费收支明细...", category: "general", is_published: false, author_id: committeeId },
];
for (const n of notices) {
  const { error } = await admin.from("notices").insert(n);
  if (error) console.error(`Notice ${n.title}:`, error.message);
  else console.log(`✅ ${n.title}`);
}

// ---- Activities ----
const activities = [
  { title: "班级团建活动", description: "增强班级凝聚力，开展团队协作游戏。包含拔河比赛、趣味接力等项目。", location: "学校操场", start_time: "2026-07-28T14:00:00+08:00", end_time: "2026-07-28T17:00:00+08:00", max_participants: 40, status: "open", organizer_id: committeeId },
  { title: "高数学习小组", description: "针对期末考试的高等数学复习小组，由学霸带头讲解重点难点。", location: "图书馆自习室", start_time: "2026-08-01T09:00:00+08:00", max_participants: 15, status: "open", organizer_id: committeeId },
  { title: "迎新篮球赛", description: "班级内部篮球友谊赛。", location: "体育馆篮球场", start_time: "2026-08-10T15:00:00+08:00", end_time: "2026-08-10T17:00:00+08:00", max_participants: 20, status: "draft", organizer_id: adminId },
];
for (const a of activities) {
  const { error } = await admin.from("activities").insert(a);
  if (error) console.error(`Activity ${a.title}:`, error.message);
  else console.log(`✅ ${a.title}`);
}

// ---- Albums ----
const { data: album } = await admin.from("albums").insert({
  title: "军训纪念", description: "2025级新生军训精彩瞬间", is_published: true, created_by: committeeId,
}).select("id").single();
if (album) console.log(`✅ 相册: 军训纪念`);

console.log("\n🎉 Test data seeding complete!");
console.log("Login at http://localhost:3000/login to see the dashboard populated.");
