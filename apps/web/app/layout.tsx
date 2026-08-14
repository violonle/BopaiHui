import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import './globals.css';
import { AnalyticsPageView } from '../lib/analytics/page-view';
import { AuthPromptProvider } from '../components/auth/auth-prompt';

export const metadata: Metadata = {
  title: '博派会 · 新能源汽车产业职业协作平台',
  description: '新能源汽车产业职业协作平台',
  icons: {
    icon: '/logo.png',
    apple: '/logo.png',
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="zh-CN">
      <body><AuthPromptProvider><AnalyticsPageView />{children}</AuthPromptProvider></body>
    </html>
  );
}
