import { createClient } from "@supabase/supabase-js";

const admin = createClient(
  "https://zfzmdxecppdssbavzzhc.supabase.co",
  "sb_secret_Mte-4uLdWEBi3GbUM-Hx2g_5mjc9xR9",
  { auth: { autoRefreshToken: false, persistSession: false } }
);

// 金工2502班学生名单
const students = [
  "250201 杨振邦", "250202 刘启铭", "250203 陈子轩", "250204 胡梦瑶",
  "250205 赵宇轩", "250206 周梓涵", "250207 钱一鸣", "250208 孙雨桐",
  "250209 李浩然", "250210 吴思远", "250211 郑嘉懿", "250212 王俊杰",
  "250213 冯钰婷", "250214 褚明哲", "250215 卫欣怡", "250216 蒋天宇",
  "250217 沈若溪", "250218 韩雨辰", "250219 杨子涵", "250220 朱瑾瑜",
  "250221 秦博文", "250222 尤思源", "250223 许瑞霖", "250224 何雅琪",
  "250225 吕晨曦", "250226 施雨菲", "250227 张一凡", "250228 孔令辉",
  "250229 曹艺菲", "250230 严昊然", "250231 华语嫣", "250232 金志远",
  "250233 魏晓萌", "250234 陶俊熙", "250235 姜雨萱", "250236 戚明达",
  "250237 谢婉清", "250238 邹睿阳", "250239 柏诗涵", "250240 水清源",
  "250241 窦文博", "250242 章雨彤", "250243 苏云帆", "250244 潘思琪",
  "250245 葛明辉", "250246 奚晓雯", "250247 范志豪", "250248 彭佳怡",
  "250249 鲁昊天", "250250 马晓婷",
];

let created = 0, skipped = 0, failed = 0;

for (const line of students) {
  const [id, ...nameParts] = line.split(" ");
  const name = nameParts.join(" ");
  const email = `${id}@class2502.njue.edu.cn`;
  const password = `${id}@Njue`; // Initial password per PRD

  try {
    const { data, error } = await admin.auth.admin.createUser({
      email, password, email_confirm: true,
      user_metadata: { student_id: id, name },
    });

    if (error) {
      if (error.message.includes("already")) {
        skipped++;
        console.log(`⏭️  ${id} ${name} (已存在)`);
        continue;
      }
      failed++;
      console.error(`❌ ${id} ${name}: ${error.message}`);
      continue;
    }

    // Wait for trigger
    await new Promise((r) => setTimeout(r, 800));

    // Set role to student (default) and verify record exists
    const { data: student } = await admin.from("students").select("id").eq("id", data.user.id).single();
    if (!student) {
      failed++;
      console.error(`❌ ${id} ${name}: 触发器未创建记录`);
      continue;
    }

    created++;
    console.log(`✅ ${id} ${name}`);
  } catch (e) {
    failed++;
    console.error(`❌ ${id} ${name}: ${e.message}`);
  }
}

console.log(`\n导入完成: 新建 ${created} | 跳过 ${skipped} | 失败 ${failed}`);
