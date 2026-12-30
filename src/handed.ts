export type Kind = 'gramota' | 'diplom' | 'sert';
/** Another page hands over the names for the certificates: the results of a contest or a class. They stay in this tab. */
export type Handed = { names: string[]; kind?: Kind; event?: string; cls?: string };
export const toAwards = (x: Handed) => { try { sessionStorage.setItem('award', JSON.stringify(x)) } catch { /* private window */ } location.hash = '#/awards' };
