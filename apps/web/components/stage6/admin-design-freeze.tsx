import { AppShell } from '@bopaihui/ui/layouts';

export function AdminDesignFreeze({ title }: { title: string }) {
  return <AppShell activeItem="设置" contentClassName="stage6-content" hideMobileHeader hideMobileNavigation><div className="stage6-page"><div className="stage6-mobile-freeze stage6-freeze-always"><strong>{title}页面设计已冻结</strong><span>业务接口和权限校验已完成；当前目录未提供该页面高保真稿，暂不自行扩展视觉界面。</span></div></div></AppShell>;
}
