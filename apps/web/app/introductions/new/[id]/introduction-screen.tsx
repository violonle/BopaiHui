'use client';

import {
  ArrowLeft,
  Check,
  RefreshCw,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import {
  FormEvent,
  useEffect,
  useState,
  type MouseEvent as ReactMouseEvent,
} from 'react';

const apiUrl = '/api';
type Mutual = { id: string; name: string; jobTitle?: string };
type PersonInfo = {
  name: string;
  jobTitle?: string;
  company?: { name: string };
  city?: string;
  seniority?: string;
  tags?: string[];
};

export function IntroductionScreen({ targetId }: { targetId: string }) {
  const router = useRouter();
  const [target, setTarget] = useState<PersonInfo | null>(null);
  const [viewer, setViewer] = useState<PersonInfo | null>(null);
  const [mutuals, setMutuals] = useState<Mutual[]>([]);
  const [selected, setSelected] = useState('');
  const [reason, setReason] = useState('');
  const [note, setNote] = useState('');
  const [message, setMessage] = useState('');
  useEffect(() => {
    Promise.all([
      fetch(`${apiUrl}/profiles/${targetId}`, { credentials: 'include' }).then(
        (response) => response.json(),
      ),
      fetch(`${apiUrl}/profile/me`, { credentials: 'include' }).then(
        (response) => (response.ok ? response.json() : null),
      ),
      fetch(`${apiUrl}/introductions/common/${targetId}`, {
        credentials: 'include',
      })
        .then((response) => (response.ok ? response.json() : { items: [] }))
        .catch(() => ({ items: [] })),
    ]).then(([profile, current, common]) => {
      setTarget(profile);
      setViewer(current);
      setMutuals(common.items);
      setSelected(common.items[0]?.id ?? '');
    });
  }, [targetId]);
  const need = reason.trim().slice(0, 80);
  const generatedCopy = reason.trim()
    ? `您好，${target?.name ?? '对方'}：我是${viewer?.name ?? '博派会用户'}，希望通过共同联系人与您交流。${reason.trim()}`
    : '';
  async function submit(event: FormEvent | ReactMouseEvent) {
    event.preventDefault();
    if (reason.trim().length < 10 || !selected) {
      setMessage('请先填写至少 10 个字的引荐需求并选择共同联系人。');
      return;
    }
    const response = await fetch(`${apiUrl}/introductions`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        targetId,
        intermediaryId: selected,
        need,
        reason,
        note,
        generatedCopy,
        urgency: 'NORMAL',
      }),
    });
    if (response.ok) router.push('/messages');
    else setMessage('引荐请求发送失败，请确认已选择共同联系人。');
  }
  return (
    <div className="introduction-page">
      <div className="introduction-mobile">
        <header>
          <button aria-label="返回" onClick={() => router.back()}>
            <ArrowLeft />
          </button>
          <h1>请求引荐</h1>
          <span />
        </header>
        <div className="introduction-mobile-notice">
          <ShieldCheck />
          您的引荐请求将通过中间人发送，保护隐私安全
        </div>
        <main>
          <section className="introduction-mobile-target">
            <header>
              <h2>目标人物</h2>
              <b>共同联系人</b>
            </header>
            <div>
              <span>{target?.name?.slice(0, 1) ?? '—'}</span>
              <div>
                <h3>{target?.name ?? '加载中'}</h3>
                <p>
                  {target?.jobTitle || '未设置职业头衔'}　|　
                  {target?.company?.name || '未设置公司'}
                </p>
                <small>
                  <ShieldCheck />
                  {target?.tags?.join(' · ') || '暂无行业标签'}
                </small>
              </div>
            </div>
          </section>
          <section className="introduction-mobile-path">
            <h2>关系路径</h2>
            <div>
              <span>
                ♙<small>{viewer?.name ?? '我'}</small>
              </span>
              <i>────────›</i>
              <span>
                {mutuals.find((item) => item.id === selected)?.name ??
                  '共同联系人'}
                <small>中间人</small>
              </span>
              <i>──────›</i>
              <span>
                {target?.name ?? '目标人物'}
                <small>目标人物</small>
              </span>
            </div>
          </section>
          <section className="introduction-mobile-form">
            <h2>引荐需求</h2>
            <textarea
              maxLength={200}
              onChange={(event) => setReason(event.target.value)}
              value={reason}
            />
            <div className="introduction-mobile-ai">
              <header>
                <h2>
                  AI 生成的引荐语 <em>AI 帮你写</em>
                </h2>
              </header>
              <textarea value={generatedCopy} readOnly />
              <small>内容由 AI 生成，请确认后发送 ⓘ</small>
              <div>
                <button type="button">
                  <RefreshCw />
                  重新生成
                </button>
                <button type="button">✎ 编辑</button>
              </div>
            </div>
          </section>
          <section className="introduction-mobile-mutuals">
            <header>
              <h2>
                共同联系人 <small>（选择中间人）</small>
              </h2>
              <button type="button">ⓘ 如何选择？</button>
            </header>
            {mutuals.map((mutual) => (
              <button
                className={selected === mutual.id ? 'active' : ''}
                key={mutual.id}
                onClick={() => setSelected(mutual.id)}
                type="button"
              >
                <i>{selected === mutual.id ? '✓' : ''}</i>
                <span>{mutual.name.slice(0, 1)}</span>
                <div>
                  <strong>{mutual.name}</strong>
                  <small>{mutual.jobTitle || '未设置职业头衔'}</small>
                </div>
              </button>
            ))}
            {!mutuals.length && <p>暂无共同联系人，暂时无法发起引荐。</p>}
            <p>中间人同意后，平台将为三方创建会话，便于后续沟通</p>
          </section>
        </main>
        {message && <p className="connection-error">{message}</p>}
        <footer>
          <button
            data-requires-auth
            disabled={!selected || reason.trim().length < 10}
            onClick={submit}
            type="button"
          >
            <Send />
            发送引荐请求
          </button>
        </footer>
      </div>
      <div className="stage5-mobile-freeze">
        <strong>移动端引荐页设计已冻结</strong>
        <span>当前目录未提供该页面高保真稿，暂不自行扩展。</span>
      </div>
      <header>
        <button onClick={() => router.back()}>
          <ArrowLeft />
        </button>
        <h1>请求引荐</h1>
      </header>
      <div className="introduction-stepper">
        {['填写需求', 'AI生成引荐语', '选择联系人', '发送请求'].map(
          (label, index) => (
            <span className={index === 0 ? 'active' : ''} key={label}>
              <i>{index + 1}</i>
              {label}
            </span>
          ),
        )}
      </div>
      <div className="introduction-columns">
        <form onSubmit={submit}>
          <section>
            <h2>基本信息</h2>
            <div className="intro-mode">
              <span>我想通过</span>
              <button className="active" type="button">
                共同联系人引荐
              </button>
              <button disabled type="button">
                平台智能推荐
              </button>
            </div>
            <label>
              引荐目标 <b>*</b>
              <div className="intro-target">
                <input
                  readOnly
                  value={`${target?.name ?? '加载中'} · ${target?.jobTitle ?? ''}`}
                />
                <Search />
              </div>
            </label>
            <label>
              引荐需求 <b>*</b>
              <textarea
                maxLength={200}
                onChange={(event) => setReason(event.target.value)}
                value={reason}
              />
            </label>
            <label>
              补充说明 <small>（可选）</small>
              <textarea
                maxLength={200}
                onChange={(event) => setNote(event.target.value)}
                placeholder="希望了解对方的专业背景、仅希望获得联系方式、希望安排线上或线下交流..."
                value={note}
              />
            </label>
            <fieldset>
              <legend>紧急程度</legend>
              <label>
                <input defaultChecked name="urgency" type="radio" />
                普通
              </label>
              <label>
                <input name="urgency" type="radio" />
                较紧急
              </label>
              <label>
                <input name="urgency" type="radio" />
                非常紧急
              </label>
            </fieldset>
            <div className="intro-ai-hint">
              <Sparkles />
              <span>
                <strong>AI智能生成引荐语</strong>
                <small>
                  基于您的需求，AI
                  将为您生成一段更专业、更得体的引荐说明，提升成功率。
                </small>
              </span>
            </div>
          </section>
          {message && <p className="connection-error">{message}</p>}
          <footer>
            <button onClick={() => router.back()} type="button">
              上一步
            </button>
            <button data-requires-auth disabled={!selected} type="submit">
              <Send />
              发送请求
            </button>
          </footer>
        </form>
        <aside>
          <section className="intro-generated">
            <header>
              <h2>
                <Sparkles /> AI生成的引荐语
              </h2>
              <button>
                <RefreshCw />
                重新生成
              </button>
            </header>
            <p>{generatedCopy}</p>
          </section>
          <section className="intro-mutuals">
            <header>
              <h2>推荐的共同联系人（{mutuals.length}）</h2>
              <button>查看全部人脉 ›</button>
            </header>
            {mutuals.map((mutual) => (
              <article key={mutual.id}>
                <span>{mutual.name.slice(0, 1)}</span>
                <div>
                  <strong>
                    {mutual.name}
                    <em>{mutual.jobTitle}</em>
                  </strong>
                </div>
                <button
                  className={selected === mutual.id ? 'active' : ''}
                  onClick={() => setSelected(mutual.id)}
                  type="button"
                >
                  {selected === mutual.id ? (
                    <>
                      <Check />
                      已选择
                    </>
                  ) : (
                    '选择'
                  )}
                </button>
              </article>
            ))}
          </section>
          <section className="intro-tips">
            <h2>
              <ShieldCheck /> 引荐小贴士
            </h2>
            <p>引荐时请说明您的合作背景和具体需求</p>
            <p>尊重双方的时间，提供清晰的合作价值</p>
            <p>后续及时反馈引荐进展，维护人脉信任</p>
          </section>
        </aside>
      </div>
    </div>
  );
}
