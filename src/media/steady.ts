const pause = (ms: number) => new Promise(r => setTimeout(r, ms));
/** The free AI plan allows a few requests a minute, so a long job waits and goes on. */
export async function steady<T>(f: () => Promise<T>, wait: (s: string) => void, on: () => boolean) {
  for (let i = 0; ; i++) try { return await f() } catch (e) {
    const s = (e as Error).message; if (i >= 3 || !on() || !/лимиті уақытша|уақытша жауап|ұзаққа созылды|құрастыра алмады/.test(s)) throw e;
    wait(`${s} 30 секундтан кейін өзі жалғасады.`); await pause(30_000); wait('');
  }
}
