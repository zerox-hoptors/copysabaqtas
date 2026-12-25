import type { Material } from '../api';
/** Tools with their own result page. The name is stored as the material's kind. */
export const TOOLS = { story: 'Комикс, сторибук', show: 'Шығармашылық презентация', visual: 'Көрнекілік', video: '2D бейнедәріс', music: 'Ән мен бейне', model: '3D модель', lab: 'Виртуалды зертхана', site: 'Сабақ сайты' } as const;
export type Tool = keyof typeof TOOLS;
export const toolOf = (kind: string) => (Object.keys(TOOLS) as Tool[]).find(t => TOOLS[t] === kind);
export const link = (m: Pick<Material, 'id' | 'kind'>) => (m.kind === 'Ойын жинағы' ? '#/game/' : toolOf(m.kind) ? `#/make/${toolOf(m.kind)}/` : '#/doc/') + m.id;
