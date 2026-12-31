import type { Metadata } from "next";
import { IBM_Plex_Sans_Thai } from "next/font/google";
import { AuthProvider } from "@/features/auth/context/AuthContext";
import { VehiclesProvider } from "@/features/vehicles/context/VehiclesContext";
import "./globals.css";

const ibmPlexSansThai = IBM_Plex_Sans_Thai({
  subsets: ["thai", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-ibm-plex-sans-thai",
  display: "swap",
});

export const metadata: Metadata = {
  title: "John Hub — เว็บแอปค้นหาและจองที่จอดรถ LPR แบบเรียลไทม์",
  description:
    "เช็กช่องจอดรถว่างสดจากกล้อง LPR เดิมของลาน จองล่วงหน้าฟรีค่าจอง ไม่ต้องโหลดแอป ขับเข้าออกไม้กั้นไร้บัตร",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="th"
      className={`${ibmPlexSansThai.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[#F8FAFC] text-[#0F172A]">
        <AuthProvider>
          <VehiclesProvider>{children}</VehiclesProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
