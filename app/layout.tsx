import type { Metadata } from "next";
import "./globals.css";
import "./gallery-redesign.css";
import "./creator-redesign.css";

export const metadata: Metadata = {
  title: "Promptspace · Thư viện prompt",
  description: "Lưu, quản lý và tái sử dụng prompt AI cùng hình minh hoạ và chú thích.",
  icons: {
    icon: "/favicon.svg",
    shortcut: "/favicon.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi">
      <body>{children}</body>
    </html>
  );
}
