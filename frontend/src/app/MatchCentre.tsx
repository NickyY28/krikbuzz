'use client';
import { Scorecard } from './Scorecard';
import { Account, type User } from './Account';
import { useState } from 'react';
import Image from 'next/image';
import {
  Target,
  Check,
  ChevronDown,
  ChevronUp,
  Radio,
  Send,
  MessagesSquare,
  Trophy,
  Sparkles,
} from 'lucide-react';
import { post, useLiveMatch } from './useLiveMatch';
const teams = ['Mumbai Waves', 'Delhi Kites'];
export default function MatchCentre() {
  const { recap, card, balls, rows, messages, next, online } = useLiveMatch();
  const [user, setUser] = useState<User>();
  const b = balls[0];
  const innings = card?.innings.at(-1);
  const striker = innings?.batters[innings.striker];
  const partner = innings?.batters[innings.partner];
  const bowler = innings?.bowlers.at(-1);
  const [tab, setTab] = useState('Chat');
  const [answer, setAnswer] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [pick, setPick] = useState('');
  const key = next
    ? [user?.id, next.game, next.innings, next.over].join('-')
    : '';
  async function submit(path: string, data: object) {
    if (!user && path !== 'ask') {
      window.dispatchEvent(new Event('login-required'));
      return false;
    }
    setBusy(true);
    setError('');
    try {
      const result = await post(path, data);
      if (path === 'ask') setAnswer(result.answer);
      if (path === 'predictions') setPick(key + ' ' + result.bucket);
      return true;
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Try again');
      return false;
    } finally {
      setBusy(false);
    }
  }
  const [view, setView] = useState('Commentary');
  const [expanded, setExpanded] = useState(false);
  const [filter, setFilter] = useState('All balls');
  const currentOver = balls
    .filter(
      (x) =>
        x.game === b?.game && x.innings === b?.innings && x.over === b?.over,
    )
    .reverse();
  const feed = balls.filter(
    (x) =>
      x.game === b?.game &&
      (filter === 'All balls' ||
        (filter === 'Wickets'
          ? x.outcome === 'W'
          : ['4', '6'].includes(x.outcome))),
  );
  const result = !b
    ? 'Connecting to match…'
    : b.ended
      ? b.target
        ? b.runs >= b.target
          ? 'Delhi Kites win'
          : b.runs === b.target - 1
            ? 'Match tied'
            : 'Mumbai Waves win'
        : 'Innings break'
      : b.target
        ? 'Delhi need ' +
          (b.target - b.runs) +
          ' runs from ' +
          (30 - b.legal) +
          ' balls'
        : 'Mumbai Waves batting first';
  const picked = pick.startsWith(key + ' ');
  return (
    <main id="match">
      <header>
        <div className="wrap mast">
          <h1>
            <a
              className="wordmark"
              href="#match"
              aria-label="Krikbuzz home"
              onClick={() => setView('Commentary')}
            >
              <Image
                src="/krikbuzz.webp"
                alt=""
                width={46}
                height={46}
                unoptimized
                priority
              />
              <span>
                krik<b>buzz</b>
              </span>
            </a>
          </h1>
          <nav className="main-nav" aria-label="Main navigation">
            <a href="#match" onClick={() => setView('Commentary')}>
              <Radio size={18} />
              Live match
            </a>
            <a href="#predictions">
              <Target size={18} />
              Predict
            </a>
            <a href="#fans" onClick={() => setTab('Chat')}>
              <MessagesSquare size={17} />
              Fan zone
            </a>
          </nav>
          {user && <span className="profile">{user.name}</span>}
          <Account user={user} onChange={setUser} />
        </div>
      </header>
      <section className="arena" aria-label="Match score">
        <div className="meta">
          <span className={online ? 'live' : 'offline'}>
            <i />
            {online ? 'LIVE' : 'CONNECTING'}
          </span>{' '}
          <span>Demo {b?.game ?? '–'}</span> <span>5 overs</span>{' '}
          <span>{b?.innings === 2 ? '2nd' : '1st'} innings</span>
        </div>
        <div className="duel">
          {teams.map((name, i) => {
            const c = card?.innings[i];
            const playing = b?.innings === i + 1;
            const side = playing ? b : c;
            return (
              <div key={name} className={'side team' + i}>
                <Image
                  src={i ? '/kites.webp' : '/waves.webp'}
                  alt=""
                  width={118}
                  height={118}
                  unoptimized
                  priority
                />
                <div>
                  <h2>{name}</h2>
                  {side ? (
                    <div className="total">
                      <b>
                        {side.runs}/{side.wickets}
                      </b>
                      <span>
                        ({Math.floor(side.legal / 6)}.{side.legal % 6})
                      </span>
                    </div>
                  ) : (
                    <div className="waiting">{i ? 'Yet to bat' : '–'}</div>
                  )}
                </div>
              </div>
            );
          })}
          <span className="vs">VS</span>
        </div>
        <p className="equation" aria-live="polite">
          {result}
        </p>
      </section>
      <div className="ribbon">
        <div className="wrap over">
          <span>Over {b?.over ?? '–'}</span>
          <div className="balls">
            {currentOver.map((x) => (
              <em key={x.seq} data-ball={x.outcome}>
                {x.outcome}
              </em>
            ))}
            {Array.from(
              {
                length:
                  6 -
                  currentOver.filter((x) => !['Wd', 'Nb'].includes(x.outcome))
                    .length,
              },
              (_, i) => (
                <em key={'future' + i} className="dot" />
              ),
            )}
          </div>
          <b>{b?.overRuns ?? 0} runs</b>
          <div className="rates">
            <span>
              CRR{' '}
              <b>{b?.legal ? ((b.runs * 6) / b.legal).toFixed(2) : '0.00'}</b>
            </span>
            {b && b.target > 0 && (
              <span>
                Target <b>{b.target}</b>
              </span>
            )}
          </div>
        </div>
      </div>
      <div className="wrap columns">
        <div className="primary">
          <nav aria-label="Match views">
            {['Commentary', 'Scorecard', 'Highlights'].map((v) => (
              <button
                key={v}
                aria-pressed={view === v}
                onClick={() => setView(v)}
              >
                {v}
              </button>
            ))}
          </nav>
          {view === 'Commentary' && (
            <>
              {innings && !innings.ended && striker && partner && bowler && (
                <div className="crease">
                  {[striker, partner].map((p, i) => (
                    <div key={p.name}>
                      <small>{i ? 'Non-striker' : 'On strike'}</small>
                      <strong>
                        {p.name}
                        {!i && <sup>*</sup>}
                      </strong>
                      <span>
                        {p.runs} ({p.balls})
                      </span>
                    </div>
                  ))}
                  <div>
                    <small>Bowler</small>
                    <strong>{bowler.name}</strong>
                    <span>
                      {bowler.wickets}/{bowler.runs}
                    </span>
                  </div>
                </div>
              )}
              <div className="feedhead">
                <h3>
                  <Radio size={21} /> Ball by ball
                </h3>
                <select
                  aria-label="Filter deliveries"
                  value={filter}
                  onChange={(e) => setFilter(e.target.value)}
                >
                  {['All balls', 'Boundaries', 'Wickets'].map((f) => (
                    <option key={f}>{f}</option>
                  ))}
                </select>
              </div>
              {feed.slice(0, expanded ? 30 : 7).map((x) => {
                const extra = ['Wd', 'Nb'].includes(x.outcome);
                const n = x.legal - (x.over - 1) * 6 + Number(extra);
                return (
                  <div key={x.seq} className="delivery">
                    <time>
                      {x.over - 1}.{n}
                    </time>
                    <em data-ball={x.outcome}>{x.outcome}</em>
                    <div>
                      <strong>{x.commentary}</strong>
                      <small>
                        {teams[x.innings - 1]} · Over {x.over}
                      </small>
                    </div>
                    <b>
                      {x.runs}/{x.wickets}
                    </b>
                  </div>
                );
              })}
              {!feed.length && (
                <p role="status">
                  {online
                    ? 'No matching deliveries yet.'
                    : 'Waiting for live deliveries…'}
                </p>
              )}
              {feed.length > 7 && (
                <button className="more" onClick={() => setExpanded(!expanded)}>
                  {expanded ? 'Show fewer' : 'More deliveries'}
                  {expanded ? <ChevronUp /> : <ChevronDown />}
                </button>
              )}
            </>
          )}
          {view === 'Scorecard' &&
            (card ? (
              <Scorecard key={card.game} card={card} />
            ) : (
              <p>Waiting for scorecard…</p>
            ))}
          {view === 'Highlights' &&
            (!recap ? (
              <p>Highlights pending · First innings in progress</p>
            ) : (
              <section className="recap">
                <small>
                  {recap.ai ? 'AI RECAP' : 'RECAP'} / GAME {recap.game} /
                  INNINGS {recap.innings}
                </small>
                <h3>{teams[recap.innings - 1]} highlights</h3>
                <p>{recap.summary}</p>
                <ol>
                  {recap.highlights.map((line, i) => (
                    <li key={line}>
                      <b>0{i + 1}</b>
                      {line}
                    </li>
                  ))}
                </ol>
              </section>
            ))}
        </div>
        <aside>
          <section className="predict" id="predictions">
            <div className="predictionTitle">
              <Target size={20} /> Predict the over{' '}
              <small>{next?.innings === 2 ? '2nd' : '1st'} innings</small>
            </div>
            <h3>How many runs in over {next?.over ?? '–'}?</h3>
            <div className="choices">
              {['0-5', '6-10', '11+'].map((bucket) => (
                <button
                  key={bucket}
                  aria-pressed={pick === key + ' ' + bucket}
                  disabled={!online || !next || busy || picked}
                  onClick={() => submit('predictions', { ...next, bucket })}
                >
                  {pick === key + ' ' + bucket && <Check size={16} />}
                  {bucket}
                </button>
              ))}
            </div>
            <p>
              {picked
                ? 'Prediction locked'
                : 'Exact +10 pts  ·  Adjacent +3 pts'}
            </p>
          </section>
          {error && <p role="alert">{error}</p>}
          <section id="fans">
            <nav aria-label="Fan zone">
              {['Chat', 'Rankings', 'Ask'].map((t, i) => (
                <button
                  key={t}
                  aria-pressed={tab === t}
                  onClick={() => setTab(t)}
                >
                  {
                    [
                      <MessagesSquare key="c" />,
                      <Trophy key="r" />,
                      <Sparkles key="a" />,
                    ][i]
                  }
                  {t === 'Ask' ? 'Ask AI' : t}
                </button>
              ))}
            </nav>
            {tab === 'Rankings' ? (
              <>
                {!rows.length && (
                  <p>Rankings appear after your first scored over.</p>
                )}
                {rows.map((r, i) => (
                  <p className="rank" key={r.userId}>
                    {i + 1}.{' '}
                    {r.userId === user?.id
                      ? 'You'
                      : r.name || r.userId.slice(-6)}{' '}
                    <b>{r.points} pts</b>
                  </p>
                ))}
              </>
            ) : (
              <>
                {tab === 'Chat' ? (
                  <div className="chat">
                    {!messages.length && (
                      <div className="empty">
                        <MessagesSquare size={26} />
                        <strong>No messages yet</strong>
                        <span>Be first to talk cricket.</span>
                      </div>
                    )}
                    {messages
                      .slice()
                      .reverse()
                      .map((m) => (
                        <p key={m.id}>
                          <strong>
                            {m.userId === user?.id
                              ? 'You'
                              : m.name || m.userId.slice(-6)}
                          </strong>{' '}
                          {m.text}
                        </p>
                      ))}
                  </div>
                ) : (
                  <p aria-live="polite">
                    {answer ||
                      'Ask about this innings, the target or the last delivery.'}
                  </p>
                )}
                {tab === 'Ask' && (
                  <div className="prompts">
                    {['Top scorer?', 'Run rate?', 'Target?'].map((q) => (
                      <button
                        key={q}
                        disabled={busy || !online}
                        onClick={() => submit('ask', { question: q })}
                      >
                        {q}
                      </button>
                    ))}
                  </div>
                )}
                <form
                  key={tab}
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const form = e.currentTarget;
                    const text = String(new FormData(form).get('text')).trim();
                    if (
                      text &&
                      (await (tab === 'Chat'
                        ? submit('chat', { text })
                        : submit('ask', { question: text })))
                    )
                      form.reset();
                  }}
                >
                  <input
                    name="text"
                    aria-label={tab}
                    placeholder={
                      tab === 'Chat'
                        ? 'Message fans…'
                        : 'Ask about this innings…'
                    }
                    required
                    maxLength={tab === 'Chat' ? 280 : 240}
                  />
                  <button
                    disabled={!online || busy}
                    aria-label="Send"
                    title="Send"
                  >
                    <Send size={18} />
                  </button>
                </form>
              </>
            )}
          </section>
        </aside>
      </div>
    </main>
  );
}
