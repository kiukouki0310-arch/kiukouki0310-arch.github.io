// 地図の上を旅する人。街ごとの姿は data/looks.json で決める。絵は game/ の透過WebP(scripts/traveller/ で作る)
// ski は12月から3月だけ。traveller は寒い月に冬の服になる。移動中はいつも忍者(game/run.webp、8コマ)
export const look = (kind, t, m) => kind === 'ski' && (m === 11 || m < 3) ? 'ski' : ['ski', 'traveller', undefined].includes(kind) ? (t <= 12 ? 'snow' : 'traveller') : kind;
export const pack = (t) => t <= 5 ? 'Snow boots, a thick coat, hat and gloves' : t <= 12 ? 'A warm coat and a scarf' : t <= 19 ? 'A light jacket and layers' : t <= 25 ? 'Short sleeves by day, plus a light layer' : 'Light clothes, a sun hat and water';
// 名所の立体の絵: [絵, 緯度経度ではなく地図上の位置 x%, y%, 幅px]
export const SIGHTS = [['tower', 70.5, 62.5, 32], ['fuji', 57.8, 57.2, 50], ['pagoda', 36.6, 53.4, 26], ['castle', 43.8, 64, 40], ['torii', 24.4, 65.4, 38], ['palm', 0, 0, 42]];
