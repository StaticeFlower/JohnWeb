import { Camera, CheckCircle2, Gauge, Sparkles } from "lucide-react";

const LPR_TIPS = [
  {
    icon: CheckCircle2,
    title: "ระบุหมวดอักษร ตัวเลข และจังหวัดให้ตรงป้ายจริง",
    description:
      "ระบบจัดช่องว่างมาตรฐานให้อัตโนมัติ (เช่น กข-4829 เป็น กข 4829) และการเลือกจังหวัดช่วยป้องกันป้ายเลขซ้ำข้ามจังหวัด",
  },
  {
    icon: Sparkles,
    title: "ดูแลแผ่นป้ายทะเบียนให้สะอาดและมองเห็นชัดเจน",
    description:
      "หลีกเลี่ยงกรอบป้ายหรือคราบฝุ่นที่บังตัวอักษรและชื่อจังหวัด เพื่อให้กล้อง LPR หน้าไม้กั้นอ่านได้แม่นยำในครั้งเดียว",
  },
  {
    icon: Gauge,
    title: "ชะลอความเร็วหน้าจุดอ่านป้าย LPR (10–15 กม./ชม.)",
    description:
      "จอดชะลอห่างจากไม้กั้น 2–3 เมตร ไม้กั้นจะเปิดอัตโนมัติภายใน 1–2 วินาทีโดยไม่ต้องลดกระจกรับบัตร",
  },
];

export function LprAccuracyTipsCard() {
  return (
    <section
      aria-labelledby="lpr-tips-heading"
      className="rounded-2xl border border-[#DBEAFE] bg-[#EFF6FF]/60 p-5 sm:p-6"
    >
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0F294A] text-white">
          <Camera className="h-5 w-5" aria-hidden="true" />
        </div>
        <div>
          <h2
            id="lpr-tips-heading"
            className="text-base font-bold text-[#0F294A]"
          >
            เคล็ดลับให้กล้อง LPR อ่านป้ายทะเบียนเปิดไม้กั้นทันที
          </h2>
          <p className="mt-0.5 text-xs text-[#475569]">
            ซิงก์สิทธิ์เข้าออกอัตโนมัติ (Temporary Whitelist) เข้ากล้อง LPR
            เดิมของลานจอด
          </p>
        </div>
      </div>

      <ul className="mt-4 space-y-3">
        {LPR_TIPS.map((tip) => {
          const Icon = tip.icon;
          return (
            <li
              key={tip.title}
              className="flex items-start gap-3 rounded-xl border border-[#E2E8F0] bg-white p-3.5"
            >
              <Icon
                className="mt-0.5 h-4 w-4 shrink-0 text-[#059669]"
                aria-hidden="true"
              />
              <div className="space-y-0.5">
                <p className="text-xs font-bold text-[#0F294A]">{tip.title}</p>
                <p className="text-xs leading-relaxed text-[#475569]">
                  {tip.description}
                </p>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
