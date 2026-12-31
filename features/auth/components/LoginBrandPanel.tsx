import { CheckCircle2, Clock3, ShieldCheck, Sparkles } from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";

const VALUE_HIGHLIGHTS = [
  {
    icon: Sparkles,
    title: "เช็กช่องจอดว่างจริงแบบ Real-time",
    description: "ดึงจำนวนที่ว่างสดทุก 5 วินาทีจากกล้อง LPR เดิมของลานจอด",
  },
  {
    icon: Clock3,
    title: "จองล่วงหน้าฟรีค่าจอง (0.00 บาท)",
    description: "การันตีช่องว่างก่อนถึงลาน จ่ายเฉพาะค่าจอดจริงตามเรตมาตรฐาน",
  },
  {
    icon: ShieldCheck,
    title: "เข้าสู่ระบบเร็วด้วยเบอร์มือถือ SMS OTP",
    description: "ไม่ต้องตั้งรหัสผ่าน ไม่ต้องโหลดแอป พร้อมรับ SMS แจ้งเตือนเวลาจอด",
  },
];

export function LoginBrandPanel() {
  return (
    <aside
      aria-label="จุดเด่นของ John Hub"
      className="relative hidden lg:flex lg:col-span-5 xl:col-span-5 flex-col justify-between overflow-hidden bg-[#0F294A] p-10 xl:p-12 text-white"
    >
      {/* Subtle architectural grid overlay */}
      <div
        aria-hidden="true"
        className="jh-navy-grid-pattern pointer-events-none absolute inset-0 opacity-[0.07]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-[#1D4ED8]/30 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -left-20 h-72 w-72 rounded-full bg-[#10B981]/15 blur-3xl"
      />

      <div className="relative z-10">
        <BrandLogo variant="dark" showBadge />
      </div>

      <div className="relative z-10 my-10 space-y-8">
        <div className="space-y-4">
          <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-xs font-medium text-blue-100 ring-1 ring-white/15">
            <span
              className="h-2 w-2 rounded-full bg-[#10B981]"
              aria-hidden="true"
            />
            เชื่อมต่อกล้อง LPR เดิม • ขับเข้าออกไม้กั้นไร้บัตร
          </div>

          <h2 className="text-3xl xl:text-[34px] font-bold leading-tight tracking-tight text-white">
            รู้ช่องจอดว่างก่อนออกจากบ้าน
            <span className="block text-[#93C5FD]">
              จองล่วงหน้าได้ทันทีผ่านเว็บ
            </span>
          </h2>

          <p className="max-w-md text-sm leading-relaxed text-slate-300">
            ออกแบบมาเพื่อคนขับรถในย่านสีลม–สาทร และใจกลางเมือง
            ใช้เพียงเบอร์มือถือไทยรับรหัส OTP 6 หลัก ไม่ต้องโหลดแอปเพิ่ม
          </p>
        </div>

        <ul className="space-y-4">
          {VALUE_HIGHLIGHTS.map((item) => (
            <li
              key={item.title}
              className="flex items-start gap-3.5 rounded-xl bg-white/[0.06] p-4 ring-1 ring-white/10"
            >
              <CheckCircle2
                className="mt-0.5 h-5 w-5 shrink-0 text-[#10B981]"
                aria-hidden="true"
              />
              <div className="space-y-0.5">
                <p className="text-sm font-semibold text-white">{item.title}</p>
                <p className="text-xs leading-relaxed text-slate-300">
                  {item.description}
                </p>
              </div>
            </li>
          ))}
        </ul>
      </div>

      <div className="relative z-10 flex items-center justify-between border-t border-white/10 pt-6 text-xs text-slate-300">
        <span>ยืนยันตัวตนด้วยมาตรฐาน SMS OTP (+66)</span>
        <span className="font-medium text-blue-200">John Hub V1</span>
      </div>
    </aside>
  );
}

export function MobileLoginHero() {
  return (
    <section
      aria-label="ข้อมูลย่อของ John Hub"
      className="relative overflow-hidden rounded-2xl bg-[#0F294A] p-5 text-white shadow-sm lg:hidden"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-12 -top-12 h-36 w-36 rounded-full bg-[#1D4ED8]/35 blur-2xl"
      />
      <div className="relative z-10 space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <BrandLogo variant="dark" compact />
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-medium text-blue-100 ring-1 ring-white/15">
            <span
              className="h-1.5 w-1.5 rounded-full bg-[#10B981]"
              aria-hidden="true"
            />
            ไม่ต้องโหลดแอป
          </span>
        </div>

        <p className="text-sm font-medium leading-snug text-slate-100">
          เช็กช่องว่างสดจากกล้อง LPR และจองที่จอดล่วงหน้าได้ใน 30 วินาที
        </p>

        <ul className="space-y-1.5 text-xs text-slate-200">
          <li className="flex items-center gap-2">
            <CheckCircle2
              className="h-3.5 w-3.5 shrink-0 text-[#10B981]"
              aria-hidden="true"
            />
            <span>อัปเดตจำนวนที่ว่างสดทุก 5 วินาที</span>
          </li>
          <li className="flex items-center gap-2">
            <CheckCircle2
              className="h-3.5 w-3.5 shrink-0 text-[#10B981]"
              aria-hidden="true"
            />
            <span>จองล่วงหน้าฟรีค่าจอง 0.00 บาท</span>
          </li>
          <li className="flex items-center gap-2">
            <CheckCircle2
              className="h-3.5 w-3.5 shrink-0 text-[#10B981]"
              aria-hidden="true"
            />
            <span>ยืนยันตัวตนด้วยเบอร์มือถือไทย (+66)</span>
          </li>
        </ul>
      </div>
    </section>
  );
}
