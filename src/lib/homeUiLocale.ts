import type { SiteLanguage } from '../../shared/site/siteLocale';

const en = {
  clip: 'A night at Grandma Jazz', play: 'Play video', portrait: 'Painted portrait of {name}',
  uk: 'United Kingdom', thailand: 'Thailand', browse: 'Browse records', slide: 'Hold and slide · tap a cover to play',
  add: 'Add to Cart', sold: 'Sold Out', featured: 'Featured', colour: 'Choose colour', sizeColour: 'Choose size and colour', size: 'Check size and details',
  outOfStock: '{name} is out of stock', view: 'View {name}', image: 'Image unavailable', missing: '{name} image unavailable', alternate: '{name} – view 2',
};
const ui = {
  en,
  th: {
    clip: 'ค่ำคืนที่ Grandma Jazz', play: 'เล่นวิดีโอ', portrait: 'ภาพวาดของ {name}', uk: 'สหราชอาณาจักร', thailand: 'ประเทศไทย',
    browse: 'เลือกดูแผ่นเสียง', slide: 'กดค้างแล้วเลื่อน · แตะปกเพื่อเล่น',
    add: 'ใส่ตะกร้า', sold: 'สินค้าหมด', featured: 'สินค้าแนะนำ', colour: 'เลือกสี', sizeColour: 'เลือกขนาดและสี', size: 'ดูขนาดและรายละเอียด',
    outOfStock: '{name} หมดสต็อก', view: 'ดู {name}', image: 'ไม่พบรูปภาพ', missing: 'ไม่พบรูป {name}', alternate: '{name} – มุมที่ 2',
  },
  ru: {
    clip: 'Вечер в Grandma Jazz', play: 'Смотреть видео', portrait: 'Рисованный портрет: {name}', uk: 'Великобритания', thailand: 'Таиланд',
    browse: 'Листать пластинки', slide: 'Удерживайте и листайте · нажмите на обложку',
    add: 'В корзину', sold: 'Распродано', featured: 'Рекомендуем', colour: 'Выбрать цвет', sizeColour: 'Размер и цвет', size: 'Размер и детали',
    outOfStock: '{name} нет в наличии', view: 'Смотреть: {name}', image: 'Фото недоступно', missing: 'Фото недоступно: {name}', alternate: '{name} – второй ракурс',
  },
  'zh-Hans': {
    clip: 'Grandma Jazz 的一个夜晚', play: '播放视频', portrait: '{name} 的手绘肖像', uk: '英国', thailand: '泰国',
    browse: '浏览唱片', slide: '按住并滑动 · 点按封面播放',
    add: '加入购物袋', sold: '已售罄', featured: '推荐', colour: '选择颜色', sizeColour: '选择尺码和颜色', size: '查看尺码及详情',
    outOfStock: '{name} 已售罄', view: '查看 {name}', image: '图片无法显示', missing: '{name} 的图片无法显示', alternate: '{name} – 第二张图',
  },
  es: {
    clip: 'Una noche en Grandma Jazz', play: 'Reproducir vídeo', portrait: 'Retrato pintado de {name}', uk: 'Reino Unido', thailand: 'Tailandia',
    browse: 'Explorar discos', slide: 'Mantén pulsado y desliza · toca la portada para reproducir',
    add: 'Añadir a la bolsa', sold: 'Agotado', featured: 'Destacado', colour: 'Elige el color', sizeColour: 'Elige talla y color', size: 'Consulta talla y detalles',
    outOfStock: '{name} está agotado', view: 'Ver {name}', image: 'Imagen no disponible', missing: 'Imagen de {name} no disponible', alternate: '{name} – vista 2',
  },
} satisfies Record<SiteLanguage, typeof en>;

export const homeUiCopy = (language: SiteLanguage) => ui[language];
