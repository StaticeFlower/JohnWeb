"use client";

import { useState, type FormEvent } from "react";
import {
  AlertCircle,
  CalendarDays,
  CheckCircle2,
  Loader2,
  LogOut,
  Mail,
  Pencil,
  Phone,
  Save,
  User as UserIcon,
  X,
} from "lucide-react";
import { ApiClientError, usersApi } from "@/lib/api-client";
import type { UserProfile } from "@/lib/types";
import {
  UpdateProfileSchema,
  formatThaiDate,
  formatThaiPhoneDisplay,
} from "../schemas";

interface ProfileCardProps {
  user: UserProfile;
  onProfileUpdated: (updated: UserProfile) => void;
  onLogout: () => Promise<void>;
}

function getInitials(user: UserProfile): string {
  const trimmed = user.fullName?.trim();
  if (trimmed) {
    const parts = trimmed.split(/\s+/);
    if (parts.length >= 2) {
      return `${parts[0][0] ?? ""}${parts[1][0] ?? ""}`.toUpperCase();
    }
    return trimmed.slice(0, 2).toUpperCase();
  }
  return "JH";
}

export function ProfileCard({
  user,
  onProfileUpdated,
  onLogout,
}: ProfileCardProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [fullName, setFullName] = useState(user.fullName ?? "");
  const [email, setEmail] = useState(user.email ?? "");
  const [isSaving, setIsSaving] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const openEditMode = () => {
    setFullName(user.fullName ?? "");
    setEmail(user.email ?? "");
    setErrorMessage(null);
    setSuccessMessage(null);
    setIsEditing(true);
  };

  const cancelEditMode = () => {
    setFullName(user.fullName ?? "");
    setEmail(user.email ?? "");
    setErrorMessage(null);
    setIsEditing(false);
  };

  const handleSave = async (event: FormEvent) => {
    event.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    const parsed = UpdateProfileSchema.safeParse({ fullName, email });
    if (!parsed.success) {
      setErrorMessage(
        parsed.error.issues[0]?.message ??
          "กรุณาตรวจสอบข้อมูลชื่อและอีเมลให้ถูกต้อง",
      );
      return;
    }

    setIsSaving(true);
    try {
      const updated = await usersApi.updateMe({
        fullName: parsed.data.fullName,
        email: parsed.data.email,
      });
      onProfileUpdated(updated);
      setIsEditing(false);
      setSuccessMessage("บันทึกข้อมูลส่วนตัวเรียบร้อยแล้ว");
    } catch (error) {
      if (error instanceof ApiClientError) {
        setErrorMessage(error.message);
      } else {
        setErrorMessage("ไม่สามารถบันทึกข้อมูลได้ กรุณาลองใหม่อีกครั้ง");
      }
    } finally {
      setIsSaving(false);
    }
  };

  const handleLogoutClick = async () => {
    setErrorMessage(null);
    setSuccessMessage(null);
    setIsLoggingOut(true);
    try {
      await onLogout();
    } catch (error) {
      if (error instanceof ApiClientError) {
        setErrorMessage(error.message);
      } else {
        setErrorMessage("ไม่สามารถออกจากระบบได้ กรุณาลองใหม่อีกครั้ง");
      }
      setIsLoggingOut(false);
    }
  };

  return (
    <section
      aria-labelledby="profile-card-heading"
      className="rounded-2xl border border-[#E2E8F0] bg-white shadow-xs"
    >
      {/* Profile Identity Banner */}
      <div className="flex flex-col gap-4 border-b border-[#E2E8F0] p-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4 min-w-0">
          <div
            aria-hidden="true"
            className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#0F294A] text-lg font-bold text-white shadow-xs"
          >
            {getInitials(user)}
          </div>
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2
                id="profile-card-heading"
                className="truncate text-lg font-bold text-[#0F294A]"
              >
                {user.fullName?.trim() || "คนขับรถ John Hub"}
              </h2>
              {user.phoneVerified ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#ECFDF5] px-2.5 py-0.5 text-xs font-semibold text-[#059669] ring-1 ring-[#A7F3D0]">
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  ยืนยันเบอร์แล้ว
                </span>
              ) : null}
            </div>
            <p className="text-sm font-medium tabular-nums text-[#475569]">
              {formatThaiPhoneDisplay(user.phoneNumber)}{" "}
              <span className="text-xs text-[#94A3B8]">
                ({user.phoneNumber})
              </span>
            </p>
          </div>
        </div>

        {!isEditing ? (
          <button
            type="button"
            onClick={openEditMode}
            className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl border border-[#CBD5E1] bg-white px-4 py-2 text-sm font-semibold text-[#0F294A] transition-colors hover:bg-[#F8FAFC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
          >
            <Pencil className="h-4 w-4" aria-hidden="true" />
            <span>แก้ไขข้อมูล</span>
          </button>
        ) : null}
      </div>

      {/* Feedback Alerts */}
      <div className="p-6 space-y-5">
        {successMessage ? (
          <div
            role="status"
            className="flex items-center gap-2.5 rounded-xl border border-[#A7F3D0] bg-[#ECFDF5] px-4 py-3 text-sm font-medium text-[#065F46]"
          >
            <CheckCircle2
              className="h-4 w-4 shrink-0 text-[#059669]"
              aria-hidden="true"
            />
            <span>{successMessage}</span>
          </div>
        ) : null}

        {errorMessage ? (
          <div
            role="alert"
            className="flex items-center gap-2.5 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-sm font-medium text-[#B91C1C]"
          >
            <AlertCircle
              className="h-4 w-4 shrink-0 text-[#DC2626]"
              aria-hidden="true"
            />
            <span>{errorMessage}</span>
          </div>
        ) : null}

        {isEditing ? (
          <form onSubmit={handleSave} className="space-y-4" noValidate>
            <div className="space-y-1.5">
              <label
                htmlFor="profile-fullname"
                className="block text-sm font-semibold text-[#0F294A]"
              >
                ชื่อ-นามสกุล
              </label>
              <input
                id="profile-fullname"
                name="fullName"
                type="text"
                placeholder="เช่น สมชาย ใจดี"
                maxLength={100}
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                disabled={isSaving}
                className="h-11 w-full rounded-xl border border-[#CBD5E1] bg-white px-3.5 text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20 disabled:opacity-60"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="profile-email"
                className="block text-sm font-semibold text-[#0F294A]"
              >
                อีเมลสำหรับรับใบเสร็จ (ไม่บังคับ)
              </label>
              <input
                id="profile-email"
                name="email"
                type="email"
                placeholder="somchai@example.com"
                maxLength={120}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={isSaving}
                className="h-11 w-full rounded-xl border border-[#CBD5E1] bg-white px-3.5 text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20 disabled:opacity-60"
              />
            </div>

            <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-xs text-[#64748B]">
              เบอร์มือถือหลัก ({formatThaiPhoneDisplay(user.phoneNumber)})
              ใช้สำหรับยืนยันตัวตน OTP และรับ SMS แจ้งเตือนเวลาจอด
            </div>

            <div className="flex flex-wrap items-center gap-2.5 pt-2">
              <button
                type="submit"
                disabled={isSaving}
                className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-[#1D4ED8] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#1E40AF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] disabled:cursor-not-allowed disabled:bg-[#93C5FD]"
              >
                {isSaving ? (
                  <>
                    <Loader2
                      className="h-4 w-4 animate-spin"
                      aria-hidden="true"
                    />
                    <span>กำลังบันทึก...</span>
                  </>
                ) : (
                  <>
                    <Save className="h-4 w-4" aria-hidden="true" />
                    <span>บันทึกการเปลี่ยนแปลง</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={cancelEditMode}
                disabled={isSaving}
                className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-[#CBD5E1] bg-white px-4 text-sm font-semibold text-[#475569] transition-colors hover:bg-[#F8FAFC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] disabled:opacity-60"
              >
                <X className="h-4 w-4" aria-hidden="true" />
                <span>ยกเลิก</span>
              </button>
            </div>
          </form>
        ) : (
          <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
              <dt className="flex items-center gap-1.5 text-xs font-medium text-[#64748B]">
                <UserIcon className="h-3.5 w-3.5" aria-hidden="true" />
                ชื่อ-นามสกุล
              </dt>
              <dd className="mt-1 text-sm font-semibold text-[#0F294A]">
                {user.fullName?.trim() || (
                  <span className="font-normal text-[#94A3B8]">
                    ยังไม่ได้ระบุ
                  </span>
                )}
              </dd>
            </div>

            <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
              <dt className="flex items-center gap-1.5 text-xs font-medium text-[#64748B]">
                <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                อีเมลรับใบเสร็จ
              </dt>
              <dd className="mt-1 truncate text-sm font-semibold text-[#0F294A]">
                {user.email?.trim() || (
                  <span className="font-normal text-[#94A3B8]">
                    ยังไม่ได้ระบุ
                  </span>
                )}
              </dd>
            </div>

            <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
              <dt className="flex items-center gap-1.5 text-xs font-medium text-[#64748B]">
                <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                เบอร์มือถือรับ SMS OTP
              </dt>
              <dd className="mt-1 text-sm font-semibold tabular-nums text-[#0F294A]">
                {formatThaiPhoneDisplay(user.phoneNumber)}
              </dd>
            </div>

            <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
              <dt className="flex items-center gap-1.5 text-xs font-medium text-[#64748B]">
                <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
                สมาชิกตั้งแต่
              </dt>
              <dd className="mt-1 text-sm font-semibold text-[#0F294A]">
                {formatThaiDate(user.createdAt)}
              </dd>
            </div>
          </dl>
        )}

        <div className="flex flex-col gap-3 border-t border-[#E2E8F0] pt-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-[#64748B]">
            การเข้าสู่ระบบปลอดภัยด้วย Session Cookie (HttpOnly) อายุ 30 วัน
          </p>
          <button
            type="button"
            onClick={handleLogoutClick}
            disabled={isLoggingOut}
            className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 text-sm font-semibold text-[#DC2626] transition-colors hover:bg-[#FEE2E2] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DC2626] focus-visible:ring-offset-2 disabled:opacity-60"
          >
            {isLoggingOut ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>กำลังออกจากระบบ...</span>
              </>
            ) : (
              <>
                <LogOut className="h-4 w-4" aria-hidden="true" />
                <span>ออกจากระบบ</span>
              </>
            )}
          </button>
        </div>
      </div>
    </section>
  );
}
