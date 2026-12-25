import { useState } from 'react';
import type { Scorecard as Card } from '@krikbuzz/contracts/scorecard';
const rate = (runs: number, balls: number) =>
  balls ? (runs / balls).toFixed(2) : '–';
const overs = (balls: number) => Math.floor(balls / 6) + '.' + (balls % 6);
export function Scorecard({ card }: { card: Card }) {
  const [previous, setPrevious] = useState(false);
  const c = card.innings[previous ? 0 : card.innings.length - 1];
  return (
    <section className="stats">
      <div className="stats-head">
        <h3>Scorecard</h3>
        {card.innings.length === 2 && (
          <button onClick={() => setPrevious(!previous)}>
            {previous ? 'Live innings' : '1st innings'}
          </button>
        )}
      </div>
      <div className="stats-total">
        <strong>{c.innings === 1 ? 'Mumbai Waves' : 'Delhi Kites'}</strong>
        <span>
          {c.runs}/{c.wickets} · {overs(c.legal)} ov
        </span>
      </div>
      <table aria-label="Batting figures">
        <thead>
          <tr>
            <th>Batter</th>
            <th>R</th>
            <th>B</th>
            <th>4s</th>
            <th>6s</th>
            <th>SR</th>
          </tr>
        </thead>
        <tbody>
          {c.batters.map((p, i) => (
            <tr key={p.name} className={p.out ? 'dismissed' : ''}>
              <th scope="row">
                {p.name}
                {p.out ? (
                  ' · out'
                ) : !c.ended && i === c.striker ? (
                  <span aria-label="on strike"> *</span>
                ) : null}
              </th>
              <td>{p.runs}</td>
              <td>{p.balls}</td>
              <td>{p.fours}</td>
              <td>{p.sixes}</td>
              <td>{rate(p.runs * 100, p.balls)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p>
        Extras <strong>{c.wides + c.noBalls}</strong> · {c.wides} wides ·{' '}
        {c.noBalls} no-balls
      </p>
      <table aria-label="Bowling figures">
        <thead>
          <tr>
            <th>Bowler</th>
            <th>O</th>
            <th>R</th>
            <th>W</th>
            <th>Econ</th>
          </tr>
        </thead>
        <tbody>
          {c.bowlers.map((p) => (
            <tr key={p.name}>
              <th scope="row">{p.name}</th>
              <td>{overs(p.balls)}</td>
              <td>{p.runs}</td>
              <td>{p.wickets}</td>
              <td>{rate(p.runs * 6, p.balls)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
