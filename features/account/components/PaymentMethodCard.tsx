import { CheckCircle2, QrCode } from "lucide-react";

export function PaymentMethodCard() {
  return (
    <section
      aria-labelledby="payment-method-heading"
      className="rounded-2xl border border-[#E2E8F0] bg-white p-5 sm:p-6 shadow-xs"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#1D4ED8]">
            <QrCode className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-medium text-[#64748B]">
              ช่องทางชำระเงินหลัก
            </p>
            <h2
              id="payment-method-heading"
              className="text-base font-bold text-[#0F294A]"
            >
              Thai QR PromptPay
            </h2>
            <p className="mt-0.5 text-xs text-[#64748B]">
              รองรับทุกแอปธนาคารไทย • ยืนยันอัตโนมัติไม่ต้องแนบสลิป • ฟรีค่าจอง
              0.00 บาท
            </p>
          </div>
        </div>

        <span className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-full bg-[#ECFDF5] px-3 py-1 text-xs font-semibold text-[#059669] ring-1 ring-[#A7F3D0] sm:self-center">
          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
          <span>เชื่อมต่อพร้อมใช้งาน</span>
        </span>
      </div>
    </section>
  );
}
