// 測驗資料要用到時才解開;畫面上只公開前 OPEN 組當範例,其餘只告訴學生過或沒過。
import { GROUPS } from './bank.js?v=20261224zzzm';
export const OPEN = 2;
// 每一階段是一個地方。分數寫在每一題裡(1 到 10 分)
export const STAGES = { S0: { name: '學園' }, S1: { name: '淺山森林' }, S2: { name: '霧林溪谷' }, S3: { name: '海岸濕地' }, S4: { name: '高山雲海' } };
// 看過 n 個提示以後的積分:每看一個少兩成,最少 1 分。學生端顯示和老師端發分都用這一條
export const after = (p, n) => Math.max(1, Math.round(p.score * (1 - 0.2 * n)));
const read = (b) => JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(b), (c) => c.charCodeAt(0)))).map(([a, z]) => ({ in: a, out: z }));
export const COURSE = GROUPS.map((g) => ({ ...g, problems: g.problems.map(({ cases, ...q }) => { let list = null; return { ...q, get cases() { return (list ??= read(cases)); } }; }) }));
export const COURSE_PROBLEMS = COURSE.flatMap((g) => g.problems);
