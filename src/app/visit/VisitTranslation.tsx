'use client';
import { useSiteLanguage } from '../../../shared/site/useSiteLanguage';
import type { ReactNode } from 'react';
const copy = {
  "title": [
    "Come and find us.",
    "แวะมาหาเราสิ",
    "Приезжайте к нам."
  ],
  "intro": [
    "Grandma Jazz is an independent café in the hills above Kamala, away from the beach road. Come for Phuket-roasted coffee, vintage interiors, mountain views, music and a little time to slow down. Use the map pin for the final turn and look for the entrance pictured below.",
    "Grandma Jazz เป็นคาเฟ่อิสระบนเนินเขาเหนือกมลา ห่างจากถนนเลียบชายหาด แวะมาดื่มกาแฟที่คั่วในภูเก็ต ชมของตกแต่งวินเทจ มองวิวภูเขา ฟังเพลง และใช้เวลาแบบไม่ต้องรีบ ใช้หมุดในแผนที่ตรงทางเลี้ยวสุดท้าย แล้วมองหาทางเข้าตามภาพด้านล่าง",
    "Grandma Jazz — независимое кафе на холмах над Камалой, вдали от пляжной дороги. Приезжайте за кофе местной обжарки, винтажным интерьером, видом на горы, музыкой и возможностью немного замедлиться. На последнем повороте ориентируйтесь на метку на карте и ищите вход, как на фото ниже."
  ],
  "landmark": [
    "Look for this building when you arrive.",
    "เมื่อมาถึง ให้มองหาอาคารนี้",
    "По приезде ищите это здание."
  ],
  "details": [
    "The details",
    "ข้อมูลการมาเยือน",
    "Адрес и часы работы"
  ],
  "holidays": [
    "Check Google Maps for holiday hours before travelling.",
    "ก่อนออกเดินทาง โปรดตรวจสอบเวลาเปิดในวันหยุดบน Google Maps",
    "Перед поездкой проверьте часы работы в праздничные дни в Google Картах."
  ],
  "maps": [
    "Open directions in Google Maps",
    "เปิดเส้นทางใน Google Maps",
    "Открыть маршрут в Google Картах"
  ],
  "taxi": [
    "Coming by taxi? Share the map link with your driver. Walking or riding? Follow the pin up from Kamala and allow time for the hill.",
    "มาด้วยแท็กซี่ใช่ไหม ส่งลิงก์แผนที่ให้คนขับได้เลย ถ้าเดินหรือขี่รถมา ให้ตามหมุดจากกมลาขึ้นเนินและเผื่อเวลาไว้ด้วย",
    "Едете на такси? Отправьте водителю ссылку на карту. Если идёте пешком или едете сами, ориентируйтесь на метку и заложите время на подъём из Камалы."
  ],
  "cafeQ": [
    "A weed shop and a café?",
    "ทั้งร้านกัญชาและคาเฟ่เลยหรือ",
    "Магазин каннабиса и кафе?"
  ],
  "cafeA": [
    "Yes. Grandma Jazz is both an independent coffee café and a cannabis store in Kamala. Whether you come to enjoy the mountain views, explore the vintage space or sit at the piano, you are welcome to visit just for coffee.",
    "ใช่ Grandma Jazz เป็นทั้งคาเฟ่อิสระและร้านกัญชาในกมลา จะแวะมาชมวิวภูเขา ดูของแต่งร้านวินเทจ หรือนั่งเล่นเปียโน ก็มาดื่มกาแฟอย่างเดียวได้เสมอ",
    "Да. Grandma Jazz — независимое кафе и магазин каннабиса в Камале. Можно прийти просто выпить кофе, полюбоваться горами, рассмотреть винтажный интерьер или посидеть у пианино."
  ],
  "before": [
    "Before you come up the hill",
    "ก่อนขึ้นเขามาหาเรา",
    "Перед поездкой к нам"
  ],
  "faq": [
    "A few things to know.",
    "เรื่องน่ารู้ก่อนมา",
    "Что стоит знать."
  ],
  "coffeeQ": [
    "Can I come just for coffee?",
    "แวะมาดื่มกาแฟอย่างเดียวได้ไหม",
    "Можно прийти просто за кофе?"
  ],
  "coffeeA": [
    "Absolutely. You do not need to buy cannabis to visit Grandma Jazz. Come for coffee, loose-leaf tea, a spot to take photographs, music and a slower afternoon in the Kamala hills. Our coffee uses Chiang Mai beans roasted in Phuket.",
    "ได้เลย ไม่ต้องซื้อกัญชาก็มาได้ แวะมาดื่มกาแฟหรือชาใบ ถ่ายรูป ฟังเพลง และใช้เวลายามบ่ายสบาย ๆ บนเนินเขากมลา เราใช้เมล็ดกาแฟจากเชียงใหม่ที่คั่วในภูเก็ต",
    "Конечно. Покупать каннабис не нужно. Приходите за кофе и листовым чаем, чтобы сделать фотографии, послушать музыку и провести неспешный день на холмах Камалы. Мы используем зёрна из Чиангмая, обжаренные на Пхукете."
  ],
  "quizQ": [
    "When is the weekly quiz?",
    "ควิซประจำสัปดาห์จัดวันไหน",
    "Когда проходит еженедельная викторина?"
  ],
  "quizA": [
    "Every Saturday at 4:20 pm, Phuket time. Our Quiz Session is free to join. Come with friends or meet your team here. Seating is limited.",
    "ทุกวันเสาร์ เวลา 16:20 น. ตามเวลาภูเก็ต เข้าร่วมฟรี จะมากับเพื่อนหรือมาหาทีมที่ร้านก็ได้ ที่นั่งมีจำนวนจำกัด",
    "Каждую субботу в 16:20 по времени Пхукета. Участие бесплатное. Приходите с друзьями или найдите команду на месте. Число мест ограничено."
  ],
  "events": [
    "See upcoming quiz sessions",
    "ดูวันจัดควิซครั้งถัดไป",
    "Посмотреть ближайшие викторины"
  ],
  "musicQ": [
    "Is there live music every week?",
    "มีดนตรีสดทุกสัปดาห์ไหม",
    "Живая музыка бывает каждую неделю?"
  ],
  "musicA": [
    "Live music sessions are occasional. The regular weekly gathering is our Saturday quiz. Check our events page and Instagram for announced performances.",
    "เราจัดดนตรีสดเป็นครั้งคราว ส่วนกิจกรรมประจำสัปดาห์คือควิซวันเสาร์ ติดตามประกาศการแสดงได้จากหน้ากิจกรรมและ Instagram",
    "Концерты проходят время от времени. Каждую неделю мы встречаемся на субботней викторине. Анонсы выступлений ищите на странице событий и в Instagram."
  ],
  "plasticQ": [
    "What does plastic-free mean here?",
    "ที่นี่ลดการใช้พลาสติกอย่างไร",
    "Что у нас значит «без пластика»?"
  ],
  "plasticA": [
    "Grandma Jazz has operated as a plastic-free dispensary since opening on 15 January 2023. Refillable tins, bamboo holders and glass bottles are part of how we put that idea into practice.",
    "Grandma Jazz ดำเนินร้านกัญชาแบบไม่ใช้พลาสติกตั้งแต่เปิดเมื่อ 15 มกราคม 2023 เราใช้กระป๋องเติมซ้ำ ที่ใส่จากไม้ไผ่ และขวดแก้ว เป็นต้น",
    "Магазин Grandma Jazz работает без пластика с открытия 15 января 2023 года. Для этого мы, например, используем многоразовые жестяные коробочки, бамбуковые держатели и стеклянные бутылки."
  ],
  "shop": [
    "Shop the counter",
    "เลือกซื้อสินค้าของเรา",
    "Заглянуть в магазин"
  ],
  "rulesQ": [
    "What are the house rules?",
    "มีกติกาอะไรบ้าง",
    "Какие у вас правила?"
  ],
  "rulesA": [
    "No children. Please keep your shirt on, keep cannabis inside the café, and leave outside food, drinks and flower outside. Thank you for respecting the space.",
    "ไม่อนุญาตให้เด็กเข้าร้าน กรุณาสวมเสื้อตลอดเวลา ไม่ใช้กัญชานอกร้าน และไม่นำอาหาร เครื่องดื่ม หรือดอกกัญชาจากข้างนอกเข้ามา ขอบคุณที่เคารพพื้นที่ของเรา",
    "Детям вход запрещён. Пожалуйста, не снимайте футболку, не употребляйте каннабис вне кафе и не приносите свои еду, напитки или каннабис. Спасибо, что уважаете наше пространство."
  ],
  "checkQ": [
    "How do I check before visiting?",
    "จะสอบถามก่อนมาได้อย่างไร",
    "Как уточнить детали перед визитом?"
  ],
  "checkA": [
    "See opening hours above. Check Google Maps for holiday changes, or message us with questions about your visit or the quiz.",
    "ดูเวลาเปิดร้านด้านบน ตรวจสอบการเปลี่ยนแปลงในวันหยุดบน Google Maps หรือส่งข้อความมาถามเรื่องการมาเยือนหรือควิซได้เลย",
    "Часы работы указаны выше. Изменения на праздники проверяйте в Google Картах. Если есть вопросы о визите или викторине, напишите нам."
  ],
  "ask": [
    "Ask Grandma on WhatsApp",
    "ถาม Grandma ทาง WhatsApp",
    "Написать Grandma в WhatsApp"
  ]
} as const;
export function VisitTranslation({ text, children }: { text: keyof typeof copy; children?: ReactNode }) {
  const { language } = useSiteLanguage();
  if (language === 'en' && children) return <>{children}</>;
  return <span lang={language}>{copy[text][language === 'th' ? 1 : language === 'ru' ? 2 : 0]}</span>;
}
