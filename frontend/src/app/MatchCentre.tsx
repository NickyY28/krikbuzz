'use client';
import { Scorecard } from './Scorecard';
import { Account, type User } from './Account';
import { useState } from 'react';
import { Radio, Send, MessagesSquare, Trophy, Sparkles } from 'lucide-react';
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
  return (
    <main>
      <header>
        <strong>
          <Radio size={27} /> krikbuzz
        </strong>
        <span className="badge">{online ? '● LIVE' : '○ CONNECTING'}</span>
        {user && <span className="profile">{user.name}</span>}
        <Account user={user} onChange={setUser} />
      </header>
      <div className="intro">
        <h1>Match centre</h1>
        <small>DEMO {b?.game} &nbsp; / &nbsp; 5 OVERS</small>
      </div>
      <section className="score">
        <div className="field" aria-hidden="true">
          <i />
        </div>
        {b ? (
          <>
            <small>
              INNINGS {b.innings} &nbsp; • &nbsp; VS{' '}
              {teams[2 - b.innings].toUpperCase()}
            </small>
            <h2>{teams[b.innings - 1]}</h2>
            <div aria-live="polite">
              <b>
                {b.runs}/{b.wickets}
              </b>{' '}
              <span>
                ({Math.floor(b.legal / 6)}.{b.legal % 6} ov)
              </span>
            </div>
            <p>
              Run rate{' '}
              <strong>
                {b.legal ? ((b.runs * 6) / b.legal).toFixed(2) : '0.00'}
              </strong>{' '}
              &nbsp; · &nbsp;
              {b.ended
                ? b.target
                  ? b.runs >= b.target
                    ? 'Delhi win'
                    : b.runs === b.target - 1
                      ? 'Match tied'
                      : 'Mumbai win'
                  : 'Innings break'
                : b.target
                  ? 'Need ' + (b.target - b.runs) + ' from ' + (30 - b.legal)
                  : 'Mumbai bat first'}
            </p>
            <div className="over">
              This over{' '}
              {balls
                .filter(
                  (x) =>
                    x.game === b.game &&
                    x.innings === b.innings &&
                    x.over === b.over,
                )
                .reverse()
                .map((x) => (
                  <em key={x.seq} data-ball={x.outcome}>
                    {x.outcome}
                  </em>
                ))}
            </div>
          </>
        ) : (
          <h2>Connecting to match…</h2>
        )}
      </section>
      {innings && !innings.ended && striker && partner && bowler && (
        <section className="crease">
          <div>
            <small>ON STRIKE</small>
            <strong>{striker.name} * </strong>
            {striker.runs} ({striker.balls})
          </div>
          <div>
            <small>NON-STRIKER</small>
            <strong>{partner.name} </strong>
            {partner.runs} ({partner.balls})
          </div>
          <div>
            <small>LAST BOWLER</small>
            <strong>{bowler.name} </strong>
            {bowler.wickets}/{bowler.runs}
          </div>
        </section>
      )}
      {!online && (
        <p role="status">
          Connecting to the live feed. Missed balls will load automatically.
        </p>
      )}
      <div className="columns">
        <div>
          <section>
            <small>
              PREDICT &nbsp; / &nbsp; INNINGS {next?.innings} · OVER{' '}
              {next?.over}
            </small>
            <h3>Predict runs for over {next?.over}</h3>
            <div className="choices">
              {['0-5', '6-10', '11+'].map((bucket) => (
                <button
                  key={bucket}
                  aria-pressed={pick === key + ' ' + bucket}
                  disabled={
                    !online || !next || busy || pick.startsWith(key + ' ')
                  }
                  onClick={() => submit('predictions', { ...next, bucket })}
                >
                  {bucket}
                </button>
              ))}
            </div>
            <p>
              Exact +10 &nbsp; · &nbsp; Adjacent +3 &nbsp; · &nbsp; Locks at
              first delivery
            </p>
          </section>
          {error && <p role="alert">{error}</p>}
          {recap && (
            <section className="recap">
              <small>
                {recap.ai ? 'AI RECAP' : 'RECAP'} / GAME {recap.game} / INNINGS{' '}
                {recap.innings}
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
          )}
          <section>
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
                  {t}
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
                    · {r.points} pts
                  </p>
                ))}
              </>
            ) : (
              <>
                {tab === 'Chat' ? (
                  <div className="chat">
                    {!messages.length && <p>Start the conversation.</p>}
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
                  <button disabled={!online || busy} aria-label="Send">
                    <Send size={18} />
                  </button>
                </form>
              </>
            )}
          </section>
        </div>
        <div>
          {card && <Scorecard key={card.game} card={card} />}
          <section>
            <h3>Ball by ball</h3>
            {balls.slice(0, 6).map((x) => (
              <div className="delivery" key={x.seq}>
                <em data-ball={x.outcome}>{x.outcome}</em>
                <div>
                  <small>
                    INN {x.innings} · OVER {x.over} · #{x.seq}
                  </small>
                  <div>{x.commentary}</div>
                </div>
                <strong>
                  {x.runs}/{x.wickets}
                </strong>
              </div>
            ))}
          </section>
        </div>
      </div>
    </main>
  );
}
