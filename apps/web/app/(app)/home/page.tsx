import { HomeScreen } from './home-screen';
import { AppShell } from '@bopaihui/ui/layouts';

export default function ProductHomePage() {
  return <AppShell activeItem="首页" subtitle="你的行业信息中枢，每天必看的产业人脉与机会" title="首页"><HomeScreen /></AppShell>;
}
