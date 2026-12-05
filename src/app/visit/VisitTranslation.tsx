'use client';
import { useSiteLanguage } from '../../../shared/site/useSiteLanguage';
import type { SiteLanguage } from '../../../shared/site/siteLocale';
import type { ReactNode } from 'react';
const copy = {
  "title": [
    "Come and find us.",
    "แวะมาหาเราสิ",
    "Приезжайте к нам.",
    "来找我们吧。",
    "Ven a visitarnos."
  ],
  "intro": [
    "Grandma Jazz is an independent café in the hills above Kamala, away from the beach road. Come for Phuket-roasted coffee, vintage interiors, mountain views, music and a little time to slow down. Use the map pin for the final turn and look for the entrance pictured below.",
    "Grandma Jazz เป็นคาเฟ่อิสระบนเนินเขาเหนือกมลา ห่างจากถนนเลียบชายหาด แวะมาดื่มกาแฟที่คั่วในภูเก็ต ชมของตกแต่งวินเทจ มองวิวภูเขา ฟังเพลง และใช้เวลาแบบไม่ต้องรีบ ใช้หมุดในแผนที่ตรงทางเลี้ยวสุดท้าย แล้วมองหาทางเข้าตามภาพด้านล่าง",
    "Grandma Jazz — независимое кафе на холмах над Камалой, вдали от пляжной дороги. Приезжайте за кофе местной обжарки, винтажным интерьером, видом на горы, музыкой и возможностью немного замедлиться. На последнем повороте ориентируйтесь на метку на карте и ищите вход, как на фото ниже.",
    "Grandma Jazz 是一家独立咖啡馆，坐落在卡马拉的山坡上，远离海边公路。来喝一杯普吉岛烘焙的咖啡，看看复古陈设和山景，听听音乐，享受一段慢时光。最后一个路口请跟着地图上的标记走，入口见下图。",
    "Grandma Jazz es un café independiente en las colinas de Kamala, lejos de la carretera de la playa. Ven por café tostado en Phuket, un interior de estilo vintage, vistas a la montaña, música y un rato sin prisas. Sigue el punto del mapa para el último giro y busca la entrada de la foto."
  ],
  "landmark": [
    "Look for this building when you arrive.",
    "เมื่อมาถึง ให้มองหาอาคารนี้",
    "По приезде ищите это здание.",
    "到了以后，请认准这栋建筑。",
    "Busca este edificio al llegar."
  ],
  "details": [
    "The details",
    "ข้อมูลการมาเยือน",
    "Адрес и часы работы",
    "地址和营业时间",
    "Dirección y horarios"
  ],
  "holidays": [
    "Check Google Maps for holiday hours before travelling.",
    "ก่อนออกเดินทาง โปรดตรวจสอบเวลาเปิดในวันหยุดบน Google Maps",
    "Перед поездкой проверьте часы работы в праздничные дни в Google Картах.",
    "出发前，请在 Google 地图查看节假日营业时间。",
    "Antes de salir, consulta en Google Maps si hay cambios de horario por festivos."
  ],
  "maps": [
    "Open directions in Google Maps",
    "เปิดเส้นทางใน Google Maps",
    "Открыть маршрут в Google Картах",
    "在 Google 地图查看路线",
    "Ver la ruta en Google Maps"
  ],
  "taxi": [
    "Coming by taxi? Share the map link with your driver. Walking or riding? Follow the pin up from Kamala and allow time for the hill.",
    "มาด้วยแท็กซี่ใช่ไหม ส่งลิงก์แผนที่ให้คนขับได้เลย ถ้าเดินหรือขี่รถมา ให้ตามหมุดจากกมลาขึ้นเนินและเผื่อเวลาไว้ด้วย",
    "Едете на такси? Отправьте водителю ссылку на карту. Если идёте пешком или едете сами, ориентируйтесь на метку и заложите время на подъём из Камалы.",
    "坐出租车来？把地图链接发给司机。步行或骑车来？从卡马拉跟着地图标记上山，记得给爬坡留些时间。",
    "¿Vienes en taxi? Comparte el enlace del mapa con el conductor. Si vienes a pie o en moto, sigue el punto del mapa desde Kamala y calcula algo más de tiempo para la subida."
  ],
  "cafeQ": [
    "A weed shop and a café?",
    "ทั้งร้านกัญชาและคาเฟ่เลยหรือ",
    "Магазин каннабиса и кафе?",
    "这里既是大麻店，也是咖啡馆吗？",
    "¿Una tienda de cannabis y un café?"
  ],
  "cafeA": [
    "Yes. Grandma Jazz is both an independent coffee café and a cannabis store in Kamala. Whether you come to enjoy the mountain views, explore the vintage space or sit at the piano, you are welcome to visit just for coffee.",
    "ใช่ Grandma Jazz เป็นทั้งคาเฟ่อิสระและร้านกัญชาในกมลา จะแวะมาชมวิวภูเขา ดูของแต่งร้านวินเทจ หรือนั่งเล่นเปียโน ก็มาดื่มกาแฟอย่างเดียวได้เสมอ",
    "Да. Grandma Jazz — независимое кафе и магазин каннабиса в Камале. Можно прийти просто выпить кофе, полюбоваться горами, рассмотреть винтажный интерьер или посидеть у пианино.",
    "是的。Grandma Jazz 是卡马拉的一家独立咖啡馆，也是一家大麻店。无论你想看山景、逛逛复古空间，还是在钢琴前坐一会儿，都欢迎你只来喝杯咖啡。",
    "Sí. Grandma Jazz es un café independiente y una tienda de cannabis en Kamala. Ya sea para disfrutar de las vistas, explorar el espacio vintage o sentarte al piano, puedes venir solo a tomar un café."
  ],
  "before": [
    "Before you come up the hill",
    "ก่อนขึ้นเขามาหาเรา",
    "Перед поездкой к нам",
    "上山来之前",
    "Antes de subir a vernos"
  ],
  "faq": [
    "A few things to know.",
    "เรื่องน่ารู้ก่อนมา",
    "Что стоит знать.",
    "有几件事想先告诉你。",
    "Algunas cosas que conviene saber."
  ],
  "coffeeQ": [
    "Can I come just for coffee?",
    "แวะมาดื่มกาแฟอย่างเดียวได้ไหม",
    "Можно прийти просто за кофе?",
    "我可以只来喝咖啡吗？",
    "¿Puedo ir solo a tomar un café?"
  ],
  "coffeeA": [
    "Absolutely. You do not need to buy cannabis to visit Grandma Jazz. Come for coffee, loose-leaf tea, a spot to take photographs, music and a slower afternoon in the Kamala hills. Our coffee uses Chiang Mai beans roasted in Phuket.",
    "ได้เลย ไม่ต้องซื้อกัญชาก็มาได้ แวะมาดื่มกาแฟหรือชาใบ ถ่ายรูป ฟังเพลง และใช้เวลายามบ่ายสบาย ๆ บนเนินเขากมลา เราใช้เมล็ดกาแฟจากเชียงใหม่ที่คั่วในภูเก็ต",
    "Конечно. Покупать каннабис не нужно. Приходите за кофе и листовым чаем, чтобы сделать фотографии, послушать музыку и провести неспешный день на холмах Камалы. Мы используем зёрна из Чиангмая, обжаренные на Пхукете.",
    "当然可以。来 Grandma Jazz 不需要购买大麻。欢迎来喝杯咖啡或散叶茶，拍拍照，听听音乐，在卡马拉山间度过一个悠闲的下午。我们的咖啡采用清迈咖啡豆，在普吉岛烘焙。",
    "Claro. No hace falta comprar cannabis para visitar Grandma Jazz. Ven a tomar café o té de hoja suelta, hacer fotos, escuchar música o pasar una tarde sin prisas en las colinas de Kamala. Usamos granos de Chiang Mai tostados en Phuket."
  ],
  "quizQ": [
    "When is the weekly quiz?",
    "ควิซประจำสัปดาห์จัดวันไหน",
    "Когда проходит еженедельная викторина?",
    "每周的问答活动什么时候举行？",
    "¿Cuándo es el concurso semanal de preguntas?"
  ],
  "quizA": [
    "Every Saturday at 4:20 pm, Phuket time. Our Quiz Session is free to join. Come with friends or meet your team here. Seating is limited.",
    "ทุกวันเสาร์ เวลา 16:20 น. ตามเวลาภูเก็ต เข้าร่วมฟรี จะมากับเพื่อนหรือมาหาทีมที่ร้านก็ได้ ที่นั่งมีจำนวนจำกัด",
    "Каждую субботу в 16:20 по времени Пхукета. Участие бесплатное. Приходите с друзьями или найдите команду на месте. Число мест ограничено.",
    "每周六下午 4:20（普吉当地时间）。问答活动免费，可以和朋友一起来，也可以到店后找队友。座位有限。",
    "Todos los sábados a las 16:20, hora de Phuket. Participar es gratis. Ven con amigos o encuentra a tu equipo aquí. Las plazas son limitadas."
  ],
  "quizTickets": [
    "Each person needs their own free ticket under their Family name. Not part of the Family yet? You can join on the booking page.",
    "แต่ละคนต้องจองบัตรฟรีของตัวเองโดยใช้ชื่อ Family ของตัวเอง ยังไม่ได้เป็นสมาชิก Family ใช่ไหม? สมัครได้ในหน้าจองเลย",
    "Каждому нужен свой бесплатный билет, оформленный на своё имя в Семье. Если вы ещё не в Семье, присоединиться можно прямо при бронировании.",
    "每位来宾都需要用自己的 Family 昵称预订一张免费票。还没加入 Family？可以直接在订票页面加入。",
    "Cada persona necesita su propia entrada gratuita, reservada con su nombre de Familia. ¿Todavía no eres parte de la Familia? Puedes unirte en la página de reservas."
  ],
  "events": [
    "See upcoming quiz sessions",
    "ดูวันจัดควิซครั้งถัดไป",
    "Посмотреть ближайшие викторины",
    "查看接下来的问答活动",
    "Ver las próximas sesiones del concurso"
  ],
  "musicQ": [
    "Is there live music every week?",
    "มีดนตรีสดทุกสัปดาห์ไหม",
    "Живая музыка бывает каждую неделю?",
    "每周都有现场音乐吗？",
    "¿Hay música en directo todas las semanas?"
  ],
  "musicA": [
    "Live music sessions are occasional. The regular weekly gathering is our Saturday quiz. Check our events page and Instagram for announced performances.",
    "เราจัดดนตรีสดเป็นครั้งคราว ส่วนกิจกรรมประจำสัปดาห์คือควิซวันเสาร์ ติดตามประกาศการแสดงได้จากหน้ากิจกรรมและ Instagram",
    "Концерты проходят время от времени. Каждую неделю мы встречаемся на субботней викторине. Анонсы выступлений ищите на странице событий и в Instagram.",
    "现场音乐演出不定期举办。我们固定的每周活动是周六问答。演出消息请查看活动页面和 Instagram。",
    "De vez en cuando organizamos sesiones de música en directo. Nuestra cita semanal es el concurso de preguntas del sábado. Consulta la página de eventos e Instagram para ver los próximos conciertos."
  ],
  "plasticQ": [
    "What does plastic-free mean here?",
    "ที่นี่ลดการใช้พลาสติกอย่างไร",
    "Что у нас значит «без пластика»?",
    "这里的「无塑」是什么意思？",
    "¿Qué significa «sin plástico» aquí?"
  ],
  "plasticA": [
    "Grandma Jazz has operated as a plastic-free dispensary since opening on 15 January 2023. Refillable tins, bamboo holders and glass bottles are part of how we put that idea into practice.",
    "Grandma Jazz ดำเนินร้านกัญชาแบบไม่ใช้พลาสติกตั้งแต่เปิดเมื่อ 15 มกราคม 2023 เราใช้กระป๋องเติมซ้ำ ที่ใส่จากไม้ไผ่ และขวดแก้ว เป็นต้น",
    "Магазин Grandma Jazz работает без пластика с открытия 15 января 2023 года. Для этого мы, например, используем многоразовые жестяные коробочки, бамбуковые держатели и стеклянные бутылки.",
    "Grandma Jazz 的大麻店自 2023 年 1 月 15 日开业以来一直不使用塑料。我们使用可重复填装的金属罐、竹制容器和玻璃瓶等。",
    "La tienda de Grandma Jazz funciona sin plástico desde que abrió el 15 de enero de 2023. Para hacerlo posible usamos, entre otras cosas, latas reutilizables, recipientes de bambú y botellas de vidrio."
  ],
  "shop": [
    "Shop the counter",
    "เลือกซื้อสินค้าของเรา",
    "Заглянуть в магазин",
    "逛逛商店",
    "Ver la tienda"
  ],
  "rulesQ": [
    "What are the house rules?",
    "มีกติกาอะไรบ้าง",
    "Какие у вас правила?",
    "店里有哪些规定？",
    "¿Cuáles son las normas de la casa?"
  ],
  "rulesA": [
    "No children. Please keep your shirt on, keep cannabis inside the café, and leave outside food, drinks and flower outside. Thank you for respecting the space.",
    "ไม่อนุญาตให้เด็กเข้าร้าน กรุณาสวมเสื้อตลอดเวลา ไม่ใช้กัญชานอกร้าน และไม่นำอาหาร เครื่องดื่ม หรือดอกกัญชาจากข้างนอกเข้ามา ขอบคุณที่เคารพพื้นที่ของเรา",
    "Детям вход запрещён. Пожалуйста, не снимайте футболку, не употребляйте каннабис вне кафе и не приносите свои еду, напитки или каннабис. Спасибо, что уважаете наше пространство.",
    "恕不接待儿童。请穿好上衣，不要把大麻带出咖啡馆，也不要自带食物、饮料或大麻花。谢谢你尊重这个空间。",
    "No se permite la entrada a menores. Por favor, mantén la camiseta puesta, no saques cannabis del café y no traigas comida, bebida ni flores de cannabis de fuera. Gracias por respetar nuestro espacio."
  ],
  "checkQ": [
    "How do I check before visiting?",
    "จะสอบถามก่อนมาได้อย่างไร",
    "Как уточнить детали перед визитом?",
    "来之前怎么确认信息？",
    "¿Cómo puedo consultar algo antes de ir?"
  ],
  "checkA": [
    "See opening hours above. Check Google Maps for holiday changes, or message us with questions about your visit or the quiz.",
    "ดูเวลาเปิดร้านด้านบน ตรวจสอบการเปลี่ยนแปลงในวันหยุดบน Google Maps หรือส่งข้อความมาถามเรื่องการมาเยือนหรือควิซได้เลย",
    "Часы работы указаны выше. Изменения на праздники проверяйте в Google Картах. Если есть вопросы о визите или викторине, напишите нам.",
    "请查看上方的营业时间。节假日如有变动，请查看 Google 地图。对到店或问答活动有疑问，也可以给我们发消息。",
    "Consulta los horarios que figuran arriba. Busca posibles cambios por festivos en Google Maps o escríbenos si tienes preguntas sobre tu visita o el concurso."
  ],
  "ask": [
    "Ask Grandma on WhatsApp",
    "ถาม Grandma ทาง WhatsApp",
    "Написать Grandma в WhatsApp",
    "在 WhatsApp 上问 Grandma",
    "Escribe a Grandma por WhatsApp"
  ],
  "hours": [
    "Monday closed · Tuesday–Sunday 14:00–20:00",
    "ปิดวันจันทร์ · อังคาร–อาทิตย์ 14:00–20:00",
    "Понедельник — выходной · вторник–воскресенье 14:00–20:00",
    "周一休息 · 周二至周日 14:00–20:00",
    "Lunes cerrado · Martes a domingo 14:00–20:00"
  ]
} as const;
const copyIndex = { en: 0, th: 1, ru: 2, 'zh-Hans': 3, es: 4 } as const satisfies Record<SiteLanguage, number>;
export function VisitTranslation({ text, children }: { text: keyof typeof copy; children?: ReactNode }) {
  const { language } = useSiteLanguage();
  if (language === 'en' && children) return <>{children}</>;
  return <span lang={language}>{copy[text][copyIndex[language]]}</span>;
}
