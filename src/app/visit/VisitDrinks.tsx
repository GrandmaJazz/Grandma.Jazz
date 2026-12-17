import Image from '@/components/ResponsiveImage';
import type { VisitLanguage } from '../../../shared/site/visitLocale';

const drinks = [
  { prices: [110], en: 'Espresso', th: 'เอสเปรสโซ', ru: 'Эспрессо', 'zh-Hans': '意式浓缩', es: 'Espresso', ar: 'إسبريسو' },
  { prices: [110], en: 'Americano (hot or iced)', th: 'อเมริกาโน่ (ร้อนหรือเย็น)', ru: 'Американо (горячий или со льдом)', 'zh-Hans': '美式咖啡（热或冰）', es: 'Americano (caliente o con hielo)', ar: 'أمريكانو (ساخن أو مثلّج)' },
  { prices: [160], en: 'Cappuccino or latte', th: 'คาปูชิโน่หรือลาเต้', ru: 'Капучино или латте', 'zh-Hans': '卡布奇诺或拿铁', es: 'Capuchino o latte', ar: 'كابتشينو أو لاتيه' },
  { prices: [110, 160], en: 'Loose-leaf tea (cup / pot)', th: 'ชาใบ (แก้ว / กา)', ru: 'Листовой чай (чашка / чайник)', 'zh-Hans': '散叶茶（杯 / 壶）', es: 'Té de hoja suelta (taza / tetera)', ar: 'شاي بأوراق كاملة (كوب / إبريق)' },
  { prices: [130], en: 'Castown craft soda', th: 'คราฟต์โซดา Castown', ru: 'Крафтовая газировка Castown', 'zh-Hans': 'Castown 精酿汽水', es: 'Refresco artesanal Castown', ar: 'صودا كاستاون الحرفية' },
] as const;

const copy = {
  en: { heading: 'Come just for coffee.', note: 'Chiang Mai beans, roasted here in Phuket. Loose-leaf tea, cold sodas and homemade cake when there’s some on the counter.' },
  th: { heading: 'แวะมาดื่มกาแฟอย่างเดียวก็ได้', note: 'เมล็ดกาแฟจากเชียงใหม่ คั่วที่ภูเก็ต มีชาใบ โซดาเย็น และเค้กโฮมเมดในวันที่มีหน้าร้าน' },
  ru: { heading: 'Загляните просто на кофе.', note: 'Мы варим кофе из зёрен из Чиангмая, обжаренных здесь, на Пхукете. Есть листовой чай, холодная газировка и, когда есть на витрине, домашний торт.' },
  'zh-Hans': { heading: '只来喝杯咖啡也欢迎。', note: '清迈咖啡豆，在普吉岛烘焙。还有散叶茶、冰汽水；柜台有自制蛋糕时，也欢迎尝一块。' },
  es: { heading: 'Ven solo a tomar un café.', note: 'Granos de Chiang Mai, tostados aquí en Phuket. También hay té de hoja suelta, refrescos fríos y tarta casera cuando la tenemos en el mostrador.' },
  ar: { heading: 'تفضّلوا بفنجان قهوة.', note: 'حبوب بنّ من شيانغ ماي تُحمّص هنا في بوكيت. نقدّم أيضًا الشاي بأوراق كاملة والمشروبات الغازية الباردة والكعك المنزلي عند توفّره.' },
} satisfies Record<VisitLanguage, { heading: string; note: string }>;

const photoAlt = {
  en: 'Grandma Jazz and the Kamala valley below',
  th: 'Grandma Jazz และหุบเขากมลาด้านล่าง',
  ru: 'Grandma Jazz и долина Камалы внизу',
  'zh-Hans': 'Grandma Jazz 和下方的卡马拉山谷',
  es: 'Grandma Jazz y el valle de Kamala al fondo',
  ar: 'Grandma Jazz ووادي كامالا في الأسفل',
} satisfies Record<VisitLanguage, string>;

export function VisitDrinks({ language }: { language: VisitLanguage }) {
  const { heading, note } = copy[language];
  return (
    <section className="mt-12 rounded-box border border-[#B49B73]/40 p-5 sm:p-8" aria-labelledby="visit-drinks">
      <div className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr] lg:items-center lg:gap-9">
        <div className="min-w-0">
          <h2 id="visit-drinks" className="gj-section-title">
            {language === 'en' ? <>Come just for <span className="gj-title-accent">coffee.</span></> : heading}
          </h2>
          <p className="gj-section-copy mt-3 max-w-2xl">{note}</p>
          <dl className="mt-5 divide-y divide-[#B49B73]/20">
            {drinks.map(drink => (
              <div key={drink.en} className="flex items-baseline justify-between gap-4 py-3">
                <dt className="min-w-0 text-sm leading-relaxed text-[#F5F1E6]/90 sm:text-base">{drink[language]}</dt>
                <dd className="shrink-0 text-sm tabular-nums text-[#E5CB9B] sm:text-base"><bdi dir="ltr">{drink.prices.map(price => `฿${price}`).join(' / ')}</bdi></dd>
              </div>
            ))}
          </dl>
        </div>
        <div className="min-w-0 overflow-hidden rounded-lg border border-[#B49B73]/35">
          <Image src="/images/grandma-jazz-interior.webp" alt={photoAlt[language]} width={680} height={510}
            sizes="(min-width: 1024px) 420px, calc(100vw - 84px)" className="h-auto w-full" />
        </div>
      </div>
    </section>
  );
}
