import type { SiteLanguage } from "./siteLocale";

export const GARMENTS_INSTAGRAM_PROFILE = "https://www.instagram.com/garments_grandmajazz/";
export const GARMENTS_INSTAGRAM_MESSAGE = "https://ig.me/m/garments_grandmajazz";

const columns = { en: 0, th: 1, ru: 2, "zh-Hans": 3, es: 4 } as const;
const copy = {
  "pageTurns": ["Turn pages", "พลิกหน้า", "Листать страницы", "翻页", "Pasar páginas"],
  "previousPage": ["Previous page", "หน้าก่อนหน้า", "Предыдущая страница", "上一页", "Página anterior"],
  "nextPage": ["Next page", "หน้าถัดไป", "Следующая страница", "下一页", "Página siguiente"],
  "mouseTurnHint": ["Click to turn the page.", "คลิกเพื่อพลิกหน้า", "Нажмите, чтобы перевернуть страницу.", "点击翻页。", "Haz clic para pasar la página."],
  "dragOrClick": [
    "Click an arrow or drag a page.",
    "คลิกลูกศรหรือลากหน้าเพื่อพลิก",
    "Нажмите стрелку или потяните страницу.",
    "点击箭头或拖动页面即可翻页。",
    "Haz clic en una flecha o arrastra la página."
  ],
  "fit": [
    "Fit & sizing",
    "ทรงและขนาด",
    "Посадка и размер",
    "版型与尺码",
    "Ajuste y talla"
  ],
  "fitHow": [
    "Start with how the piece fits on Joy in the edition. Our pre-loved pieces come from around the world. Labels vary by country and maker, including Asian sizing, and some pieces no longer have a label.",
    "ดูเป็นแนวทางจากตอนที่จอยสวมชิ้นนี้ในฉบับนั้น เสื้อผ้ามือสองของเรามาจากหลายประเทศ ป้ายและไซซ์ต่างกันตามประเทศและผู้ผลิต รวมถึงไซซ์เอเชีย และบางชิ้นไม่มีป้ายแล้ว",
    "Для начала посмотрите, как вещь сидит на Джой в журнале. Наши вещи с историей собраны по всему миру. Размеры на ярлыках зависят от страны и производителя, в том числе у азиатских марок. У некоторых вещей ярлыков уже нет.",
    "先看看这件衣服在该期杂志中穿在 Joy 身上的效果。我们的二手衣物来自世界各地，尺码因国家和品牌而异，也有亚洲尺码。有些衣物已经没有标签。",
    "Primero fíjate en cómo le queda la prenda a Joy en la edición. Nuestras prendas de segunda mano vienen de todo el mundo. El tallaje varía según el país y el fabricante, incluidas las tallas asiáticas, y algunas ya no tienen etiqueta."
  ],
  "measurements": [
    "Want a closer look or a measurement? We’d love to help. Tell Joy which edition or piece caught your eye.",
    "อยากดูใกล้ ๆ หรือต้องการขนาดที่วัดจริงไหม เรายินดีช่วย บอกจอยได้เลยว่าสนใจฉบับไหนหรือชิ้นไหน",
    "Хотите рассмотреть вещь поближе или узнать её замеры? С радостью поможем. Напишите Джой, какой выпуск или вещь вам приглянулись.",
    "想看细节或了解实际尺寸？我们很乐意帮忙。请告诉 Joy 你看中了哪一期或哪件衣服。",
    "¿Quieres verla más de cerca o saber cuánto mide? Nos encantará ayudarte. Dile a Joy qué edición o prenda te llamó la atención."
  ],
  "ask": [
    "Ask Joy on Instagram",
    "ถามจอยทาง Instagram",
    "Написать Джой в Instagram",
    "在 Instagram 上问 Joy",
    "Pregunta a Joy por Instagram"
  ],
  "profile": [
    "Open the GARMENTS profile instead",
    "หรือเปิดโปรไฟล์ GARMENTS",
    "Открыть профиль GARMENTS",
    "也可以打开 GARMENTS 主页",
    "Abrir el perfil de GARMENTS"
  ],
  "studio": [
    "Café pickup · Kamala",
    "รับที่คาเฟ่ · กมลา",
    "Самовывоз из кафе · Камала",
    "卡马拉咖啡馆自提",
    "Recogida en el café · Kamala"
  ],
  "edition": [
    "Edition",
    "ฉบับ",
    "Выпуск",
    "第",
    "Edición"
  ],
  "care": [
    "One of a kind. Pre-loved, with small repairs by local aunties where needed. See how it fits on Joy in the edition.",
    "มีชิ้นเดียว เป็นเสื้อผ้ามือสองที่ป้า ๆ ในท้องถิ่นช่วยซ่อมเล็กน้อยเมื่อจำเป็น ดูทรงตอนจอยสวมได้ในฉบับนั้น",
    "Единственный экземпляр. Вещь с историей: местные мастерицы бережно подшили или починили её, если это было нужно. Посмотрите в выпуске, как она сидит на Джой.",
    "仅此一件。二手衣物如有需要，会由当地阿姨做些小修补。请参考本期杂志中 Joy 的试穿效果。",
    "Una pieza única. De segunda mano, con pequeños arreglos de costureras de la zona cuando hace falta. Mira cómo le queda a Joy en la edición."
  ],
  "give": [
    "25% of proceeds",
    "25% ของรายได้",
    "25% выручки",
    "收益的 25%",
    "El 25 % de lo recaudado"
  ],
  "giveTo": [
    "go to the Phuket Social Welfare Development Centre for Older Persons, supporting local grandparents.",
    "มอบให้ศูนย์พัฒนาการจัดสวัสดิการสังคมผู้สูงอายุภูเก็ต เพื่อดูแลผู้สูงอายุในพื้นที่",
    "поступает в Центр социального обслуживания пожилых людей Пхукета на помощь местным бабушкам и дедушкам.",
    "将捐给普吉岛老年人社会福利发展中心，用于帮助当地老人。",
    "se destina al Centro de Desarrollo del Bienestar Social para Personas Mayores de Phuket, en apoyo a las personas mayores de la zona."
  ],
  "askPickup": [
    "Ask Joy about pickup",
    "ถามจอยเรื่องการรับสินค้า",
    "Спросить Джой о самовывозе",
    "向 Joy 咨询自提",
    "Pregunta a Joy por la recogida"
  ],
  "available": [
    "Looking for a home",
    "กำลังหาบ้านใหม่",
    "Ищет новый дом",
    "正在寻找新主人",
    "Busca un nuevo hogar"
  ],
  "sold": [
    "Found a home",
    "ได้บ้านใหม่แล้ว",
    "Нашла новый дом",
    "已找到新主人",
    "Ya encontró un hogar"
  ],
  "soldNotice": [
    "This piece has found a home.",
    "ชิ้นนี้ได้บ้านใหม่แล้ว",
    "Эта вещь нашла новый дом.",
    "这件衣服已找到新主人。",
    "Esta prenda ya encontró un hogar."
  ],
  "pickupDetails": [
    "See pickup details",
    "ดูรายละเอียดการรับสินค้า",
    "Подробнее о самовывозе",
    "查看自提详情",
    "Ver detalles de recogida"
  ],
  "confirmAvailability": [
    "Ask GARMENTS to confirm availability",
    "สอบถาม GARMENTS เพื่อยืนยันว่าชิ้นนี้ยังอยู่",
    "Уточнить наличие у GARMENTS",
    "向 GARMENTS 确认是否有货",
    "Consulta con GARMENTS si sigue disponible"
  ],
  "happy": [
    "Happy with the fit?",
    "พอใจกับทรงแล้วใช่ไหม",
    "Устраивает посадка?",
    "觉得版型合适吗？",
    "¿Te convence cómo queda?"
  ],
  "happyDetails": [
    "Use how it fits on Joy as your guide. If you’re happy to take this one-of-a-kind piece as it is, add it to your Grandma Jazz cart.",
    "ใช้ภาพตอนจอยสวมเป็นแนวทาง ถ้าพร้อมรับชิ้นเดียวนี้ตามสภาพที่เห็น ก็เพิ่มลงตะกร้า Grandma Jazz ได้เลย",
    "Ориентируйтесь на то, как вещь сидит на Джой. Если готовы взять этот единственный экземпляр таким, какой он есть, добавьте его в корзину Grandma Jazz.",
    "请参考 Joy 的试穿效果。如果你愿意按现状购买这件独一无二的衣服，就把它放入 Grandma Jazz 的购物袋吧。",
    "Guíate por cómo le queda a Joy. Si quieres esta pieza única tal como está, añádela a tu cesta de Grandma Jazz."
  ],
  "shipping": [
    "Pick up at the café or ship within Thailand for ฿50 per order.",
    "รับที่คาเฟ่หรือจัดส่งในไทย ฿50 ต่อคำสั่งซื้อ",
    "Самовывоз из кафе или доставка по Таиланду за ฿50 за заказ.",
    "可在咖啡馆自提，或在泰国境内配送，每单 ฿50。",
    "Recoge en el café o recibe el pedido en Tailandia por ฿50."
  ],
  "payIn": [
    "Pay in",
    "ชำระเป็น",
    "Валюта оплаты",
    "付款币种",
    "Pagar en"
  ],
  "add": [
    "Add to cart",
    "เพิ่มลงตะกร้า",
    "В корзину",
    "加入购物袋",
    "Añadir a la cesta"
  ],
  "adding": [
    "Adding…",
    "กำลังเพิ่ม…",
    "Добавляем…",
    "正在添加…",
    "Añadiendo…"
  ],
  "open": [
    "Open cart",
    "เปิดตะกร้า",
    "Открыть корзину",
    "打开购物袋",
    "Abrir la cesta"
  ],
  "added": [
    "Added to your Grandma Jazz cart.",
    "เพิ่มลงตะกร้า Grandma Jazz แล้ว",
    "Вещь в вашей корзине Grandma Jazz.",
    "已放入你的 Grandma Jazz 购物袋。",
    "Añadida a tu cesta de Grandma Jazz."
  ],
  "unavailable": [
    "Not available to add right now. Ask Joy if you have a question.",
    "ตอนนี้ยังเพิ่มลงตะกร้าไม่ได้ หากมีคำถาม ทักจอยได้เลย",
    "Сейчас вещь нельзя добавить в корзину. Если есть вопросы, напишите Джой.",
    "暂时无法加入购物袋。如有疑问，请联系 Joy。",
    "Ahora no se puede añadir a la cesta. Si tienes dudas, pregunta a Joy."
  ]
} as const satisfies Record<string, readonly [string, string, string, string, string]>;
export type GarmentsCopyKey = keyof typeof copy;

export function garmentsText(language: SiteLanguage, key: GarmentsCopyKey): string {
  return copy[key][columns[language]];
}

export function garmentsEditionLabel(language: SiteLanguage, issue: string): string {
  return language === "zh-Hans" ? `第 ${issue} 期` : `${garmentsText(language, "edition")} ${issue}`;
}

export function garmentsCurrencyLabel(language: SiteLanguage, code: string): string {
  if (language === "en") return ({THB:"Thai baht",USD:"US dollars",GBP:"British pounds",AUD:"Australian dollars",HKD:"Hong Kong dollars",AED:"UAE dirhams"} as Record<string, string>)[code] || code;
  try { return new Intl.DisplayNames([language], { type:"currency" }).of(code) || code; }
  catch { return code; }
}
