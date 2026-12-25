import type { Recap } from '@krikbuzz/contracts/recap';
import type { Scorecard } from '@krikbuzz/contracts/scorecard';
import { useEffect, useState } from 'react';
import type { Ball } from '@krikbuzz/contracts/balls';
import type { Ranking } from '@krikbuzz/contracts/leaderboard';
type Message = { name?: string; id: number; userId: string; text: string };
type Next = { game: number; innings: number; over: number };
export const api =
  (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api') +
  '/matches/demo';
export async function post(path: string, body: object) {
  const response = await fetch(api + '/' + path, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: 'Bearer ' + sessionStorage.getItem('token'),
    },
    body: JSON.stringify(body),
  });
  if (response.status === 401) window.dispatchEvent(new Event('signed-out'));
  if (!response.ok)
    throw Error(
      response.status >= 500
        ? 'Service unavailable. Try again.'
        : await response.text(),
    );
  return response.json();
}
export function useLiveMatch() {
  const [recap, setRecap] = useState<Recap>();
  const [card, setCard] = useState<Scorecard>();
  const [balls, setBalls] = useState<Ball[]>([]);
  const [rows, setRows] = useState<Ranking[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [next, setNext] = useState<Next>();
  const [online, setOnline] = useState(false);
  useEffect(() => {
    let stopped = false,
      cursor = 0,
      socket: WebSocket,
      timer: number;
    function merge(items: Message[]) {
      setMessages((old) =>
        Array.from(new Map([...old, ...items].map((m) => [m.id, m])).values())
          .sort((a, b) => a.id - b.id)
          .slice(-50),
      );
    }
    function connect() {
      const ws = new WebSocket(
        (process.env.NEXT_PUBLIC_WS_URL || 'ws://localhost:4000/ws') +
          '?matchId=demo&since=' +
          (cursor || 'recent'),
      );
      socket = ws;
      let ranked = false;
      ws.onmessage = (e) => {
        if (stopped) return;
        const event = JSON.parse(e.data);
        function updateRecap(value: Recap | null) {
          if (value)
            setRecap((old) => (old && old.seq >= value.seq ? old : value));
        }
        if (event.type === 'recap') updateRecap(event.recap);
        if (event.card) setCard(event.card);
        if (event.next) setNext(event.next);
        if (event.type === 'ready') {
          setOnline(true);
          fetch(api + '/recap')
            .then((r) => r.json())
            .then(updateRecap)
            .catch(console.error);
          fetch(api + '/chat')
            .then((r) => r.json())
            .then((v) => merge(v.messages))
            .catch(console.error);
          fetch(api + '/leaderboard')
            .then((r) => r.json())
            .then((v) => {
              if (!ranked && socket === ws) setRows(v.rows);
            })
            .catch(console.error);
        }
        if (event.type === 'ball' && event.seq > cursor) {
          if (cursor && event.seq !== cursor + 1) {
            ws.close();
            return;
          }
          cursor = event.seq;
          setBalls((old) => [event, ...old].slice(0, 30));
        }
        if (event.type === 'commentary')
          setBalls((old) =>
            old.map((b) =>
              b.seq === event.seq ? { ...b, commentary: event.commentary } : b,
            ),
          );
        if (event.type === 'chat') merge([event.message]);
        if (event.type === 'ranking') {
          ranked = true;
          setRows(event.rows);
        }
      };
      ws.onclose = (event) => {
        if (stopped) return;
        setOnline(false);
        if (event.code === 1008) {
          cursor = 0;
          setBalls([]);
        }
        timer = window.setTimeout(connect, 1200);
      };
    }
    connect();
    return () => {
      stopped = true;
      clearTimeout(timer);
      socket.close();
    };
  }, []);
  return { recap, card, balls, rows, messages, next, online };
}
