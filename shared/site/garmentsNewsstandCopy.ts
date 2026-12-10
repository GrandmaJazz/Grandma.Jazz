import type { SiteLanguage } from './siteLocale';

const copy = {
  en: { hookStart: 'Old clothes. ', hookAccent: 'New life.', description: 'Open an edition to discover one-of-a-kind vintage and upcycled pieces.', editions: 'Editions', newsstand: 'Newsstand', archive: 'Archive' },
  th: { hookStart: 'เสื้อผ้าเก่า ', hookAccent: 'ชีวิตใหม่', description: 'เปิดนิตยสารแต่ละฉบับเพื่อพบเสื้อผ้าวินเทจและเสื้อผ้าอัปไซเคิลที่มีเพียงชิ้นเดียว', editions: 'ฉบับทั้งหมด', newsstand: 'ชั้นนิตยสาร', archive: 'ฉบับย้อนหลัง' },
  ru: { hookStart: 'Старая одежда. ', hookAccent: 'Новая жизнь.', description: 'Откройте выпуск, чтобы увидеть уникальные винтажные и переделанные вещи.', editions: 'Выпуски', newsstand: 'Журнальная полка', archive: 'Архив' },
  'zh-Hans': { hookStart: '旧衣服，', hookAccent: '新生命。', description: '翻开任一期，发现独一无二的复古服装和再造单品。', editions: '各期杂志', newsstand: '杂志架', archive: '往期存档' },
  es: { hookStart: 'Ropa de antes. ', hookAccent: 'Una vida nueva.', description: 'Abre una edición y descubre prendas únicas, vintage y rediseñadas.', editions: 'Ediciones', newsstand: 'Quiosco', archive: 'Archivo' },
} satisfies Record<SiteLanguage, { hookStart: string; hookAccent: string; description: string; editions: string; newsstand: string; archive: string }>;
export const garmentsNewsstandCopy = (language: SiteLanguage) => copy[language];
