import { usedAi } from './desk.js';
// How often one teacher may use the AI: 10 times in 5 hours, then an hour of rest. The free Gemini key is shared by everybody.
export const TIMES = 10, SPAN = 5 * 3_600_000, REST = 3_600_000;
/** `take` answers null when the AI may be asked, else the words for the teacher. `back` returns a use that brought nothing. */
export function quota(db, user) {
  const key = 'ai10:' + user.id, free = user.role === 'admin';
  const minutes = until => Math.max(1, Math.ceil((until - Date.now()) / 60_000));
  return {
    async left() {
      if (free) return { admin: true, left: TIMES, times: TIMES, minutes: 0 };
      const r = await db.first('SELECT count,until FROM attempts WHERE key=? AND until>?', key, Date.now()), left = Math.max(0, TIMES - (r?.count || 0));
      return { left, times: TIMES, minutes: r && !left ? minutes(r.until) : 0 };
    },
    async take() {
      if (free) return null;
      const now = Date.now();
      // One statement counts and checks, so parallel requests cannot slip past. The tenth use starts the hour of rest.
      const r = await db.first(`INSERT INTO attempts(key,count,until) VALUES(?,1,?) ON CONFLICT(key) DO UPDATE SET
        count=CASE WHEN until<=? THEN 1 WHEN count>=${TIMES} THEN ${TIMES + 1} ELSE count+1 END,
        until=CASE WHEN until<=? THEN excluded.until WHEN count=${TIMES - 1} THEN MIN(until,?) ELSE until END RETURNING count,until`, key, now + SPAN, now, now, now + REST);
      if (r.count <= TIMES) await usedAi(db, user.id);
      return r.count <= TIMES ? null : `ЖИ-ды ${TIMES} рет қолдандыңыз. ${minutes(r.until)} минуттан кейін қайта ашылады. Дайын ҚМЖ мен сабақтар қазір де ашық.`;
    },
    back: () => free ? null : db.run('UPDATE attempts SET count=MAX(0,MIN(count,?)-1) WHERE key=?', TIMES, key),
  };
}
