'use client';

import { ArrowLeft, Boxes, BriefcaseBusiness, CircleDollarSign, GraduationCap, Network, Package, Plus, UsersRound } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { track } from '../../../lib/analytics/client';

const apiUrl = '/api';
type Option = { key: string; label: string; isCustom?: boolean };
type Preferences = { supplies: Option[]; demands: Option[]; interests: Option[]; skipped?: boolean };
type Taxonomy = { supplies: Option[]; demands: Option[]; interests: Option[] };
const optionIcons = [BriefcaseBusiness, Package, Network, GraduationCap, CircleDollarSign, Boxes];

export function PreferencesForm() {
  const router = useRouter();
  const [taxonomy, setTaxonomy] = useState<Taxonomy | null>(null);
  const [selected, setSelected] = useState<Preferences>({ supplies: [], demands: [], interests: [] });
  const selectedRef = useRef(selected);
  const persistQueueRef = useRef<Promise<void>>(Promise.resolve());
  const hasLocalChangesRef = useRef(false);
  const [message, setMessage] = useState('');
  const [batchSaving, setBatchSaving] = useState(false);

  async function load() {
    try {
      const [taxonomyResponse, profileResponse] = await Promise.all([
        fetch(`${apiUrl}/taxonomy/onboarding`, { credentials: 'include' }),
        fetch(`${apiUrl}/profile/me/preferences`, { credentials: 'include' }),
      ]);
      if (!taxonomyResponse.ok || !profileResponse.ok) throw new Error('load failed');
      setTaxonomy(await taxonomyResponse.json() as Taxonomy);
      const preferences = await profileResponse.json() as Preferences;
      if (!hasLocalChangesRef.current) {
        selectedRef.current = preferences;
        setSelected(preferences);
      }
    } catch {
      setMessage('加载失败，请检查网络后重试');
    }
  }

  useEffect(() => {
    Promise.all([
      fetch(`${apiUrl}/taxonomy/onboarding`, { credentials: 'include' }),
      fetch(`${apiUrl}/profile/me/preferences`, { credentials: 'include' }),
    ]).then(async ([taxonomyResponse, profileResponse]) => {
      if (!taxonomyResponse.ok || !profileResponse.ok) throw new Error('load failed');
      setTaxonomy(await taxonomyResponse.json() as Taxonomy);
      const preferences = await profileResponse.json() as Preferences;
      if (!hasLocalChangesRef.current) {
        selectedRef.current = preferences;
        setSelected(preferences);
      }
    }).catch(() => setMessage('加载失败，请检查网络后重试'));
  }, []);

  function retryLoad() {
    setMessage('');
    void load();
  }

  function savePreferences(next: Preferences) {
    return fetch(`${apiUrl}/profile/me/preferences`, {
      method: 'PUT', credentials: 'include', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ supplies: next.supplies, demands: next.demands, interests: next.interests }),
    }).then((response) => {
      if (!response.ok) throw new Error('save failed');
    });
  }

  function queuePersist(next: Preferences) {
    const save = persistQueueRef.current.catch(() => undefined).then(() => savePreferences(next));
    persistQueueRef.current = save;
    return save;
  }

  async function persist(next: Preferences) {
    selectedRef.current = next;
    setSelected(next);
    try {
      await queuePersist(next);
    } catch { setMessage('暂时无法保存，点击完成后可重试'); }
  }

  function toggle(kind: 'supplies' | 'demands' | 'interests', option: Option) {
    const current = selectedRef.current[kind];
    const exists = current.some(({ key }) => key === option.key);
    const limit = kind === 'supplies' ? 5 : kind === 'demands' ? 3 : 10;
    if (!exists && current.length >= limit) { setMessage(kind === 'supplies' ? '最多选择 5 项可提供内容' : kind === 'demands' ? '最多选择 3 项需求' : '最多选择 10 个兴趣领域'); return; }
    setMessage('');
    hasLocalChangesRef.current = true;
    void persist({ ...selectedRef.current, [kind]: exists ? current.filter(({ key }) => key !== option.key) : [...current, option] });
  }

  function addCustom() {
    const label = window.prompt('输入自定义兴趣领域');
    if (!label?.trim()) return;
    const option = { key: `custom:${label.trim()}`, label: label.trim(), isCustom: true };
    hasLocalChangesRef.current = true;
    void persist({ ...selectedRef.current, interests: [...selectedRef.current.interests, option] });
  }

  async function complete() {
    const current = selectedRef.current;
    if (!current.supplies.length && !current.demands.length && !current.interests.length) { setMessage('请至少选择 1 项'); return; }
    setBatchSaving(true);
    try {
      await queuePersist(current);
      void track({ name: 'PREFERENCES_SAVED', page: 'P02', result: 'SUCCESS' });
      router.push('/onboarding/matches');
    } catch {
      setBatchSaving(false);
      setMessage('保存失败，请重试');
    }
  }

  async function skip() {
    const response = await fetch(`${apiUrl}/profile/me/preferences/skip`, { method: 'POST', credentials: 'include' });
    if (response.ok) router.push('/onboarding/matches'); else setMessage('暂时无法跳过，请重试');
  }

  return (
    <main className="onboarding-page onboarding-p02">
      <section className="onboarding-mobile preferences-screen">
        <header className="onboarding-nav"><button aria-label="返回上一步" onClick={() => router.back()}><ArrowLeft /></button><div className="step-progress"><i className="active" /><i className="active" /><i /></div><button onClick={skip}>跳过</button></header>
        <h1>你能提供什么<br />或正在寻找什么?</h1>
        <p className="preferences-subtitle">选择越完整，越能帮你精准连接对的人与机会</p>
        {!taxonomy && !message && <div className="onboarding-loading" aria-label="正在加载"><span /><span /><span /></div>}
        {message && !taxonomy && <div className="onboarding-state"><p>{message}</p><button onClick={retryLoad}>重新加载</button></div>}
        {taxonomy && <>
          <OptionSection kind="supplies" label="我能提供（可多选）" options={taxonomy.supplies} selected={selected.supplies} toggle={toggle} />
          <OptionSection kind="demands" label="我正在寻找（可多选）" options={taxonomy.demands} selected={selected.demands} toggle={toggle} />
          <section className="interest-section"><h2>感兴趣的领域 <small>（可多选）</small></h2><div className="interest-options">{taxonomy.interests.map((option) => <label className={selected.interests.some(({ key }) => key === option.key) ? 'selected' : ''} key={option.key}><input checked={selected.interests.some(({ key }) => key === option.key)} onChange={() => toggle('interests', option)} type="checkbox" />{option.label}</label>)}<button onClick={addCustom}><Plus size={14} />自定义</button></div></section>
        </>}
        {message && taxonomy && <p className="onboarding-error" role="status">{message}</p>}
        <button className="onboarding-primary" disabled={!taxonomy || batchSaving} onClick={complete} type="button">{batchSaving ? '正在进入推荐...' : '完成，进入匹配推荐'}</button>
        <button className="onboarding-previous" onClick={() => router.back()} type="button">上一步</button>
      </section>
    </main>
  );
}

function OptionSection({ kind, label, options, selected, toggle }: { kind: 'supplies' | 'demands'; label: string; options: Option[]; selected: Option[]; toggle: (kind: 'supplies' | 'demands' | 'interests', option: Option) => void }) {
  return <section className={`preference-section ${kind}`}><h2>{label}</h2><div className="preference-grid">{options.map((option, index) => { const Icon = optionIcons[index] ?? UsersRound; const checked = selected.some(({ key }) => key === option.key); return <label className={checked ? 'selected' : ''} key={option.key}><input checked={checked} onChange={() => toggle(kind, option)} type="checkbox" /><span className="preference-icon"><Icon size={21} /></span><span><strong>{option.label}</strong><small>{preferenceDescriptions[option.key] ?? '行业资讯、活动、知识分享等'}</small></span><i><span>✓</span></i></label>; })}</div></section>;
}

const preferenceDescriptions: Record<string, string> = {
  expertise: '技术、研发、产品、设计、管理等', solution: '软硬件产品、系统解决方案、工具等', resource: '供应链、客户资源、销售渠道、投融资等', cooperation: '联合研发、项目交付、技术合作等', investment: '寻找项目、投资机会、被投需求等', talent: '找合适的人才或团队', technology: '寻找产品、技术方案或供应商', financing: '寻找投资机会或融资',
};
