"use client";

import { useEffect, useState } from "react";
import {
  AlertCircle,
  Bell,
  CheckCircle2,
  Clock3,
  Mail,
  MessageSquareWarning,
} from "lucide-react";
import { ApiClientError, notificationsHistoryApi } from "@/lib/api-client";
import type { NotificationPreferences } from "@/lib/types";

interface ToggleItemConfig {
  key: keyof NotificationPreferences;
  title: string;
  description: string;
  icon: typeof Clock3;
}

const TOGGLE_ITEMS: ReadonlyArray<ToggleItemConfig> = [
  {
    key: "notifyPreExpirySms",
    title: "เตือนก่อนหมดเวลา 15 นาที (SMS & หน้าเว็บ)",
    description:
      "ส่ง SMS และแจ้งเตือนบนหน้าบัตรผ่านล่วงหน้า 15 นาทีก่อนครบเวลาจอง",
    icon: Clock3,
  },
  {
    key: "notifyOverstaySms",
    title: "แจ้งบิลจอดเกินเวลาทันที (ส่งลิงก์ PromptPay ทาง SMS)",
    description:
      "ส่งลิงก์ตรงไปยังหน้าชำระส่วนต่าง PromptPay ทันทีหากจอดเกินกำหนด",
    icon: MessageSquareWarning,
  },
  {
    key: "notifyReceiptEmail",
    title: "ส่งใบเสร็จทางอีเมลอัตโนมัติ",
    description:
      "ส่งใบเสร็จรับเงินอิเล็กทรอนิกส์ (e-Receipt) ไปยังอีเมลที่บันทึกไว้ในโปรไฟล์",
    icon: Mail,
  },
];

const DEFAULT_PREFS: NotificationPreferences = {
  notifyPreExpirySms: true,
  notifyOverstaySms: true,
  notifyReceiptEmail: true,
};

export function NotificationTogglesCard() {
  const [prefs, setPrefs] = useState<NotificationPreferences>(DEFAULT_PREFS);
  const [isLoaded, setIsLoaded] = useState(false);
  const [savingKey, setSavingKey] = useState<
    keyof NotificationPreferences | null
  >(null);
  const [savedBanner, setSavedBanner] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    notificationsHistoryApi
      .getNotificationPreferences()
      .then((data) => {
        if (!active) return;
        setPrefs(data);
        setErrorMessage(null);
      })
      .catch((error: unknown) => {
        if (!active) return;
        setErrorMessage(
          error instanceof ApiClientError
            ? error.message
            : "ไม่สามารถโหลดการตั้งค่าการแจ้งเตือนได้",
        );
      })
      .finally(() => {
        if (active) setIsLoaded(true);
      });

    return () => {
      active = false;
    };
  }, []);

  const handleToggle = async (key: keyof NotificationPreferences) => {
    if (savingKey !== null) return;
    const previous = prefs;
    const nextValue = !prefs[key];
    const optimistic: NotificationPreferences = {
      ...prefs,
      [key]: nextValue,
    };

    setPrefs(optimistic);
    setSavingKey(key);
    setErrorMessage(null);
    setSavedBanner(false);

    try {
      const updated =
        await notificationsHistoryApi.updateNotificationPreferences({
          [key]: nextValue,
        });
      setPrefs(updated);
      setSavedBanner(true);
    } catch (error) {
      setPrefs(previous);
      setErrorMessage(
        error instanceof ApiClientError
          ? error.message
          : "ไม่สามารถบันทึกการตั้งค่าการแจ้งเตือนได้ กรุณาลองใหม่",
      );
    } finally {
      setSavingKey(null);
    }
  };

  return (
    <section
      aria-labelledby="notification-toggles-heading"
      className="rounded-2xl border border-[#E2E8F0] bg-white p-5 sm:p-6 shadow-xs"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#1D4ED8]">
            <Bell className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h2
              id="notification-toggles-heading"
              className="text-base font-bold text-[#0F294A]"
            >
              การแจ้งเตือนผ่านเว็บ &amp; SMS
            </h2>
            <p className="text-xs text-[#64748B]">
              ควบคุมการแจ้งเตือนเวลาจอดและใบเสร็จอัตโนมัติ
            </p>
          </div>
        </div>

        {savedBanner ? (
          <span
            role="status"
            className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#ECFDF5] px-2.5 py-1 text-[11px] font-semibold text-[#059669] ring-1 ring-[#A7F3D0]"
          >
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>บันทึกแล้ว</span>
          </span>
        ) : null}
      </div>

      {errorMessage ? (
        <div
          role="alert"
          className="mt-4 flex items-start gap-2 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2.5 text-xs font-medium text-[#B91C1C]"
        >
          <AlertCircle
            className="mt-0.5 h-4 w-4 shrink-0 text-[#DC2626]"
            aria-hidden="true"
          />
          <span>{errorMessage}</span>
        </div>
      ) : null}

      {!isLoaded ? (
        <div
          role="status"
          aria-busy="true"
          aria-label="กำลังโหลดการตั้งค่าการแจ้งเตือน"
          className="mt-4 space-y-3"
        >
          <div className="h-16 animate-pulse rounded-xl bg-slate-100" />
          <div className="h-16 animate-pulse rounded-xl bg-slate-100" />
          <div className="h-16 animate-pulse rounded-xl bg-slate-100" />
        </div>
      ) : (
        <ul className="mt-4 divide-y divide-[#F1F5F9]">
          {TOGGLE_ITEMS.map((item) => {
            const Icon = item.icon;
            const checked = prefs[item.key];
            const isSavingThis = savingKey === item.key;

            return (
              <li
                key={item.key}
                className="flex items-start justify-between gap-3 py-3.5 first:pt-1 last:pb-0"
              >
                <div className="flex items-start gap-2.5 min-w-0">
                  <Icon
                    className="mt-0.5 h-4 w-4 shrink-0 text-[#475569]"
                    aria-hidden="true"
                  />
                  <div className="min-w-0 space-y-0.5">
                    <p className="text-sm font-semibold leading-snug text-[#0F294A]">
                      {item.title}
                    </p>
                    <p className="text-xs leading-relaxed text-[#64748B]">
                      {item.description}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={checked}
                  aria-label={item.title}
                  disabled={savingKey !== null}
                  onClick={() => void handleToggle(item.key)}
                  className={`relative mt-0.5 inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] focus-visible:ring-offset-2 disabled:cursor-wait ${
                    checked ? "bg-[#1D4ED8]" : "bg-[#CBD5E1]"
                  } ${isSavingThis ? "opacity-75" : ""}`}
                >
                  <span
                    aria-hidden="true"
                    className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-xs transition-transform ${
                      checked ? "translate-x-5" : "translate-x-0"
                    }`}
                  />
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
