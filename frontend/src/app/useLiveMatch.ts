import type { Recap } from '@krikbuzz/contracts/recap';
import type { Scorecard } from '@krikbuzz/contracts/scorecard';
import { useEffect, useState } from 'react';
import type { Ball } from '@krikbuzz/contracts/balls';
import type { Ranking } from '@krikbuzz/contracts/leaderboard';
type Message = { name?: string; id: number; userId: string; text: string };
type Next = { game: number; innings: number; over: number };
export function endpoints(base: string, socket?: string) {
  const root = base.trim().replace(/\/+$/, '');
  const prefix = root.endsWith('/api') ? root : root + '/api';
  return {
    api: prefix + '/matches/demo',
    wsUrl:
      socket?.trim() || prefix.replace(/^http/, 'ws').replace(/\/api$/, '/ws'),
  };
}
export const { api, wsUrl } = endpoints(
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api',
  process.env.NEXT_PUBLIC_WS_URL,
);
async function read(path: string) {
  const r = await fetch(api + path);
  if (!r.ok) throw Error(path + ' returned ' + r.status);
  return r.json();
}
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
        wsUrl + '?matchId=demo&since=' + (cursor || 'recent'),
      );
      socket = ws;
      let ranked = false;
      ws.onmessage = (e) => {
        if (stopped) return;
        const event = JSON.parse(e.data);
        function updateRecap(value: Recap | null) {
          if (value && Array.isArray(value.highlights))
            setRecap((old) => (old && old.seq >= value.seq ? old : value));
        }
        if (event.type === 'recap') updateRecap(event.recap);
        if (event.card) setCard(event.card);
        if (event.next) setNext(event.next);
        if (event.type === 'ready') {
          setOnline(true);
          read('/recap').then(updateRecap).catch(console.error);
          read('/chat')
            .then((v) => Array.isArray(v?.messages) && merge(v.messages))
            .catch(console.error);
          read('/leaderboard')
            .then((v) => {
              if (!ranked && socket === ws && Array.isArray(v?.rows))
                setRows(v.rows);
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
        if (event.type === 'chat' && event.message) merge([event.message]);
        if (event.type === 'ranking' && Array.isArray(event.rows)) {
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
