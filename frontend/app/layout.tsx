import type { Metadata } from "next";
import { Noto_Sans_Thai } from "next/font/google";
import "./globals.css"; // สไตล์หลักของ Tailwind

// โหลดฟอนต์ไทยสวยๆ
const inter = Noto_Sans_Thai({ subsets: ["thai"] });

export const metadata: Metadata = {
  title: "FraudGuard | ระบบแจ้งเตือนภัยมิจฉาชีพ",
  description: "ระบบแจ้งรายงานและตรวจสอบเบอร์โทรศัพท์/บัญชีมิจฉาชีพ",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="th">
      <body className={inter.className}>
        <div className="min-h-screen flex flex-col">
          
          {/* ⬆️ Header ⬆️ */}
          <header className="bg-white shadow-md py-4">
            <div className="max-w-6xl mx-auto px-4 flex justify-between items-center">
              <h1 className="text-3xl font-extrabold text-red-600">
                 FraudGuard
              </h1>
              <p className="text-sm text-slate-500 hidden sm:block">
                ร่วมเป็นส่วนหนึ่งในการป้องกันภัยออนไลน์
              </p>
            </div>
          </header>
          
          {/* 🖼️ Content (หน้าที่แสดงผล) 🖼️ */}
          <main className="flex-grow">
            {children}
          </main>
          
          {/* ⬇️ Footer ⬇️ */}
          <footer className="bg-slate-800 text-white py-6 mt-8">
            <div className="max-w-6xl mx-auto px-4 text-center">
              <p className="text-sm mb-2">© 2025 FraudGuard System. All rights reserved.</p>
              <p className="text-xs text-slate-400">ข้อมูลที่ได้รับจากการแจ้งรายงาน ถูกใช้เพื่อการแจ้งเตือนภัยเท่านั้น</p>
            </div>
          </footer>
          
        </div>
      </body>
    </html>
  );
}