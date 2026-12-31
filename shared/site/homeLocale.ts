import type { SiteLanguage } from './siteLocale';

// Square brackets mark the one phrase which carries the existing typographic accent.
// Each translation owns the whole sentence, including word order and punctuation.
const en = {
  intro: {
    pageTitle: 'Grandma Jazz — Independent Hillside Café in Kamala, Phuket',
    eyebrow: 'Independent hillside café \u00a0—\u00a0 Kamala, Phuket',
    heading: 'Kept in bamboo, [darling].',
    copy: 'Bamboo holders, Phuket-roasted coffee and mountain views. No disposable baggies. A little café where [the people matter as much as what’s on the counter].',
    visit: 'Come and find us', shop: 'Shop the counter', press: 'As seen in',
    bambooAlt: 'Grandma Jazz’s signature plastic-free bamboo joint holder, cut from a single shoot and engraved with the logo',
    choose: 'Select music card', finding: 'Finding the records…', skip: 'Skip intro',
    unavailable: 'The records aren’t ready just yet.', tryOrSkip: 'Try again, or come on in without the music.',
    retry: 'Try again', withoutMusic: 'Continue without music', mood: 'Set the [mood] with me, dear.',
    playNamed: 'Play {name}', playNumber: 'Play record {name}', fallbackTitle: 'A little music.', tap: 'Tap to play',
  },
  story: {
    space: {
      eyebrow: 'The Space', heading: '[Come] in. Stay a while.',
      copy: ['Some afternoons are quiet. Others find their way into music, laughter and conversations between people who’ve only just met.', 'There’s usually something playing in the background. And when you can’t be here, you can always [take the music with you].'],
      alt: 'Grandma Jazz entrance, with the full name visible on the sign and Kamala hills behind',
      cta: 'See life at Grandma’s',
    },
    story: {
      eyebrow: 'Our Story', heading: 'It started with two [words].',
      copy: ['Grandma honours the people who came before us. Jazz is the ensemble made by everyone who walks through the door.', 'We built this place in 2023 around both ideas — to make people feel [welcome, seen and cared for].'],
      alt: 'Painted portraits of Grandma Jazz founders AC and Joy',
      cta: 'Why Grandma Jazz exists',
    },
    ritual: {
      eyebrow: 'The Counter', heading: 'Before the jar, a [conversation].',
      copy: ['Come for coffee, come with questions, or come knowing exactly what you like.', 'We’d rather [take the time to listen] than rush you into a decision.', 'Cannabis requires a valid prescription. No prescription, no flower.'],
      alt: 'Cannabis flower in warm light', cta: 'Ask Grandma a question',
    },
  },
  groove: 'Play Grandma’s Groove',
  guest: {
    heading: 'Some words [stay] with you.',
    copy: 'People arrive from all walks of life, bringing their stories, opinions and occasionally [rather wonderful things to say].',
    quotes: 'Customer quotes', english: 'English translation', readReview: 'Read {name}’s Google review',
    originalReview: 'Read the original Google review',
    room: 'There’s always room for one more.',
    family: 'Put your name on Grandma’s Family wall. You don’t have to be in Phuket to be part of the story.',
    cta: 'Join Grandma’s Family',
  },
  sessions: {
    eyebrow: 'The Sessions', heading: 'Come for the music. Stay for the [people].',
    copy: 'At Grandma Jazz, [the audience is part of the performance]. Musicians arrive, strangers listen, and sometimes something rather special happens.',
    quiz: 'On scheduled Saturdays at 4:20 pm, our free quiz brings people together in a different way.',
    film: 'Some of our musical moments are recorded in 360°, so you can take a seat from anywhere in the world.',
    fallback: 'Sessions at Grandma Jazz', whatsOn: 'See what’s on', seat: 'Take a seat in 360°', free: 'Free',
  },
  counter: {
    eyebrow: 'From The Counter', heading: 'Take a little [home].',
    copy: 'Bamboo holders carved by family, Phuket-roasted coffee, things made to last and clothes worth wearing again.',
    aside: 'Little reminders of a place you found along the way.',
    cta: 'Shop the collection', region: 'Products from the counter',
    loading: 'Finding pieces from the counter…', empty: 'No products found',
  },
  garments: {
    heading: 'Who wore it [before] you?',
    copy: 'In [Garments], Joy shares the stories behind her vintage and reworked finds.',
    cta: 'Garments newsstand',
  },
  footer: {
    instagramCopy: 'Follow us on Instagram for the latest updates, behind-the-scenes content, and special announcements.',
    instagram: 'Follow us on Instagram', gallery: 'Grandma Jazz Instagram photo gallery',
    homeHeading: 'Find us. Stay a [while].', heading: 'Come and [find] us.',
    location: 'We’re [tucked into the hills above Kamala]. The last turn can be easy to miss, but we’ve made finding Grandma simple.',
    visitCopy: 'Check the entrance photo and opening hours, then make your way up.',
    before: 'Before you come', hours: 'Opening hours',
    hoursValue: 'Monday closed · Tuesday–Sunday {opens}–{closes}', liveHours: 'Live hours & holiday updates on Google',
    touch: 'Get in Touch', explore: 'Explore', site: 'Site', home: 'Home',
    delivery: 'Delivery & shopping help', returns: 'Returns', terms: 'Shopping terms', privacy: 'Privacy & cookies',
    email: 'Email', phone: 'Phone', maps: 'Find us on Google Maps',
  },
};

const th: typeof en = {
  intro: {
    pageTitle: 'Grandma Jazz — คาเฟ่อิสระบนเนินเขาที่กมลา ภูเก็ต',
    eyebrow: 'คาเฟ่อิสระบนเนินเขา · กมลา ภูเก็ต',
    heading: 'เก็บไว้ในกระบอกไม้ไผ่นะ [ที่รัก]',
    copy: 'กระบอกไม้ไผ่ กาแฟคั่วในภูเก็ต และวิวภูเขา เราไม่ใช้ถุงพลาสติกแบบใช้ครั้งเดียว คาเฟ่เล็ก ๆ ที่ [ให้ความสำคัญกับผู้คนพอ ๆ กับของบนเคาน์เตอร์]',
    visit: 'แวะมาหาเรา', shop: 'เลือกซื้อของจากร้าน', press: 'เรื่องของเราในสื่อ',
    bambooAlt: 'กระบอกไม้ไผ่ปลอดพลาสติกสำหรับใส่มวน ซิกเนเจอร์ของ Grandma Jazz ทำจากไม้ไผ่ชิ้นเดียวและสลักโลโก้',
    choose: 'เลือกแผ่นเสียง', finding: 'กำลังค้นหาแผ่นเสียง…', skip: 'ข้ามช่วงเปิด',
    unavailable: 'แผ่นเสียงยังไม่พร้อม', tryOrSkip: 'ลองอีกครั้ง หรือเข้ามาโดยไม่เปิดเพลงก็ได้',
    retry: 'ลองอีกครั้ง', withoutMusic: 'เข้าต่อโดยไม่เปิดเพลง', mood: 'มาเลือก [บรรยากาศ] ไปด้วยกันนะ ที่รัก',
    playNamed: 'เล่น {name}', playNumber: 'เล่นแผ่นเสียงที่ {name}', fallbackTitle: 'เพลงสักหน่อย', tap: 'แตะเพื่อเล่น',
  },
  story: {
    space: {
      eyebrow: 'บรรยากาศร้าน', heading: '[เข้ามาสิ] อยู่ด้วยกันสักพัก',
      copy: ['บางบ่ายก็เงียบสงบ บางบ่ายก็มีทั้งเสียงเพลง เสียงหัวเราะ และบทสนทนาของคนที่เพิ่งรู้จักกัน', 'เรามักเปิดเพลงคลอเบา ๆ และในวันที่มาไม่ได้ คุณก็ [พาเสียงเพลงกลับไปด้วย] ได้เสมอ'],
      alt: 'ทางเข้า Grandma Jazz เห็นชื่อร้านเต็มบนป้ายและเนินเขากมลาอยู่เบื้องหลัง', cta: 'ดูชีวิตที่ร้านคุณยาย',
    },
    story: {
      eyebrow: 'เรื่องของเรา', heading: 'ทุกอย่างเริ่มจาก [สองคำ]',
      copy: ['Grandma ให้เกียรติคนรุ่นก่อนเรา ส่วน Jazz คือวงดนตรีที่ทุกคนที่เดินเข้าประตูมาร่วมสร้าง', 'เราสร้างที่นี่ขึ้นในปี 2023 จากแนวคิดทั้งสอง เพื่อให้ทุกคนรู้สึกว่า [ได้รับการต้อนรับ มีคนเห็นคุณค่า และใส่ใจ]'],
      alt: 'ภาพวาดของ AC และ Joy ผู้ก่อตั้ง Grandma Jazz', cta: 'ทำไมถึงมี Grandma Jazz',
    },
    ritual: {
      eyebrow: 'หน้าเคาน์เตอร์', heading: 'ก่อนเปิดโหล มา [คุยกัน] ก่อน',
      copy: ['จะแวะมาดื่มกาแฟ มาถามคำถาม หรือรู้แล้วว่าชอบอะไร ก็ยินดีต้อนรับ', 'เราอยาก [ใช้เวลาฟังคุณ] มากกว่าเร่งให้คุณตัดสินใจ', 'กัญชาต้องมีใบสั่งจ่ายที่ยังใช้ได้ หากไม่มีใบสั่งจ่าย เราไม่จำหน่ายดอกกัญชา'],
      alt: 'ดอกกัญชาในแสงโทนอุ่น', cta: 'ถามคุณยาย',
    },
  },
  groove: 'เปิดฟัง Grandma’s Groove',
  guest: {
    heading: 'บางคำก็ [ติดอยู่] ในใจ',
    copy: 'ผู้คนจากทุกวิถีชีวิตแวะมา พร้อมเรื่องเล่า ความคิดเห็น และบางครั้งก็มี [ถ้อยคำดี ๆ ที่น่าจดจำ]',
    quotes: 'คำพูดจากลูกค้า', english: 'แปลเป็นภาษาอังกฤษ', readReview: 'อ่านรีวิวบน Google ของ {name}',
    originalReview: 'อ่านรีวิวต้นฉบับบน Google', room: 'มีที่ว่างสำหรับอีกคนเสมอ',
    family: 'ฝากชื่อไว้บนกำแพงครอบครัวของคุณยาย ไม่ต้องอยู่ภูเก็ตก็เป็นส่วนหนึ่งของเรื่องนี้ได้',
    cta: 'เข้าร่วมครอบครัวคุณยาย',
  },
  sessions: {
    eyebrow: 'เซสชัน', heading: 'มาเพื่อ ฟังเพลง อยู่ต่อเพื่อ[ผู้คน]',
    copy: 'ที่ Grandma Jazz [ผู้ชมเป็นส่วนหนึ่งของการแสดง] นักดนตรีมาเล่น คนที่ไม่เคยรู้จักกันมาฟัง และบางครั้งก็เกิดช่วงเวลาพิเศษขึ้น',
    quiz: 'วันเสาร์ที่มีควิซ เวลา 16:20 น. มารู้จักเพื่อนใหม่ผ่านควิซที่เล่นได้ฟรี',
    film: 'เราบันทึกบางช่วงของการแสดงเป็นวิดีโอ 360° ให้คุณนั่งชมได้จากทุกที่',
    fallback: 'เซสชันที่ Grandma Jazz', whatsOn: 'ดูกิจกรรม', seat: 'นั่งชมแบบ 360°', free: 'ฟรี',
  },
  counter: {
    eyebrow: 'ของจากหน้าเคาน์เตอร์', heading: 'เอา ของติดมือ [กลับบ้าน]สักหน่อย',
    copy: 'กระบอกไม้ไผ่ที่ครอบครัวเราแกะด้วยมือ กาแฟคั่วในภูเก็ต ของที่ทำให้ใช้ได้นาน และเสื้อผ้าที่น่าหยิบกลับมาใส่อีกครั้ง',
    aside: 'ของชิ้นเล็ก ๆ ไว้เตือนใจถึงสถานที่ที่คุณเจอระหว่างทาง',
    cta: 'เลือกซื้อสินค้า', region: 'สินค้าจากหน้าเคาน์เตอร์',
    loading: 'กำลังค้นหาของจากหน้าเคาน์เตอร์…', empty: 'ไม่พบสินค้า',
  },
  garments: {
    heading: 'ใครเคยใส่ [ก่อนหน้า] คุณ?',
    copy: 'ใน [Garments] Joy เล่าเรื่องราวเบื้องหลังเสื้อผ้าวินเทจและชิ้นที่นำมาดัดแปลงใหม่',
    cta: 'ชั้นนิตยสาร Garments',
  },
  footer: {
    instagramCopy: 'ติดตามเราทาง Instagram เพื่อดูข่าวล่าสุด เรื่องราวเบื้องหลัง และประกาศพิเศษ',
    instagram: 'ติดตามเราทาง Instagram', gallery: 'แกลเลอรีภาพ Instagram ของ Grandma Jazz',
    homeHeading: 'แวะมาหาเรา อยู่ต่อ [สักพัก]', heading: 'แวะมา [หาเรา] สิ',
    location: 'เราอยู่ [บนเนินเขาเหนือกมลา] ทางเลี้ยวสุดท้ายอาจสังเกตยาก แต่เราเตรียมข้อมูลไว้ให้มาหาคุณยายได้ง่ายขึ้น',
    visitCopy: 'ดูรูปทางเข้าและเวลาเปิดร้าน แล้วค่อยขึ้นมาหาเรา',
    before: 'ก่อนแวะมา', hours: 'เวลาเปิดร้าน', hoursValue: 'ปิดวันจันทร์ · อังคาร–อาทิตย์ {opens}–{closes} น.',
    liveHours: 'ดูเวลาเปิดล่าสุดและวันหยุดบน Google',
    touch: 'ติดต่อเรา', explore: 'สำรวจเว็บไซต์', site: 'เว็บไซต์', home: 'หน้าแรก',
    delivery: 'การจัดส่งและความช่วยเหลือ', returns: 'การคืนสินค้า', terms: 'เงื่อนไขการซื้อ', privacy: 'ความเป็นส่วนตัวและคุกกี้',
    email: 'อีเมล', phone: 'โทรศัพท์', maps: 'หาเราบน Google Maps',
  },
};

const ru: typeof en = {
  intro: {
    pageTitle: 'Grandma Jazz — независимое кафе на холме в Камале, Пхукет',
    eyebrow: 'Независимое кафе на холме · Камала, Пхукет',
    heading: 'Храни в бамбуке, [милый].',
    copy: 'Бамбуковые футляры, кофе местной обжарки и вид на горы. Никаких одноразовых пакетиков. Маленькое кафе, где [люди важны не меньше, чем то, что на прилавке].',
    visit: 'Заглянуть к нам', shop: 'В магазин', press: 'О нас писали',
    bambooAlt: 'Фирменный футляр Grandma Jazz для самокрутки без пластика, из цельного бамбука, с гравировкой логотипа',
    choose: 'Выберите пластинку', finding: 'Ищем пластинки…', skip: 'Пропустить вступление',
    unavailable: 'Пластинки пока не готовы.', tryOrSkip: 'Попробуйте снова или заходите без музыки.',
    retry: 'Попробовать снова', withoutMusic: 'Продолжить без музыки', mood: 'Давай создадим [настроение], мой друг.',
    playNamed: 'Включить {name}', playNumber: 'Включить пластинку {name}', fallbackTitle: 'Немного музыки.', tap: 'Нажмите, чтобы включить',
  },
  story: {
    space: {
      eyebrow: 'Наше пространство', heading: '[Заходите]. Останьтесь ненадолго.',
      copy: ['Бывают тихие послеобеденные часы. А бывают музыка, смех и разговоры людей, которые только что познакомились.', 'Обычно у нас что-то играет. А если не получается прийти, всегда можно [взять музыку с собой].'],
      alt: 'Вход в Grandma Jazz с вывеской на фоне холмов Камалы', cta: 'Жизнь у бабушки',
    },
    story: {
      eyebrow: 'Наша история', heading: 'Всё началось с [двух слов].',
      copy: ['Grandma — дань уважения тем, кто жил до нас. Jazz — ансамбль, который создают все, кто входит в нашу дверь.', 'С этими двумя идеями мы открыли кафе в 2023 году: чтобы каждого [приняли, заметили и окружили заботой].'],
      alt: 'Рисованные портреты AC и Joy, основателей Grandma Jazz', cta: 'Почему появился Grandma Jazz',
    },
    ritual: {
      eyebrow: 'У прилавка', heading: 'Прежде чем открыть банку, [поговорим].',
      copy: ['Можно прийти за кофе, с вопросами или уже зная, чего хочется.', 'Мы лучше [найдём время вас выслушать], чем подтолкнём к поспешному решению.', 'Для покупки каннабиса нужен действующий рецепт. Без рецепта соцветия не продаём.'],
      alt: 'Соцветие каннабиса в тёплом свете', cta: 'Задать вопрос бабушке',
    },
  },
  groove: 'Включить Grandma’s Groove',
  guest: {
    heading: 'Некоторые слова [остаются] с нами.',
    copy: 'К нам приходят очень разные люди. Они делятся историями, мнениями, а иногда говорят [что-то по-настоящему чудесное].',
    quotes: 'Цитаты гостей', english: 'Перевод на английский', readReview: 'Прочитать отзыв {name} в Google',
    originalReview: 'Прочитать оригинал отзыва в Google', room: 'Для ещё одного человека всегда найдётся место.',
    family: 'Оставьте своё имя на семейной стене Grandma Jazz. Чтобы стать частью истории, необязательно быть на Пхукете.',
    cta: 'Присоединиться к семье Grandma Jazz',
  },
  sessions: {
    eyebrow: 'Наши сессии', heading: 'Приходите ради музыки. Оставайтесь ради [людей].',
    copy: 'В Grandma Jazz [слушатели — часть выступления]. Музыканты играют, незнакомые люди слушают, и иногда происходит что-то особенное.',
    quiz: 'По субботам, когда запланирована викторина, встречаемся в 16:20. Участие бесплатное.',
    film: 'Некоторые выступления мы снимаем в 360°, чтобы вы могли занять место из любой точки мира.',
    fallback: 'Сессии Grandma Jazz', whatsOn: 'Посмотреть афишу', seat: 'Смотреть в 360°', free: 'Бесплатно',
  },
  counter: {
    eyebrow: 'С нашего прилавка', heading: 'Возьмите что-нибудь [домой].',
    copy: 'Бамбуковые футляры ручной работы, кофе местной обжарки, долговечные вещи и одежда, которую стоит носить снова.',
    aside: 'Небольшие напоминания о месте, которое вы нашли по пути.',
    cta: 'Вся коллекция', region: 'Товары с прилавка',
    loading: 'Подбираем вещи с прилавка…', empty: 'Товары не найдены',
  },
  garments: {
    heading: 'Кто носил это [до] вас?',
    copy: 'В [Garments] Joy делится историями своих винтажных находок и переделанных вещей.',
    cta: 'Журнальная полка Garments',
  },
  footer: {
    instagramCopy: 'Подписывайтесь на нас в Instagram: там новости, закулисье и важные объявления.',
    instagram: 'Подписаться в Instagram', gallery: 'Фотогалерея Grandma Jazz в Instagram',
    homeHeading: 'Найдите нас. [Останьтесь] ненадолго.', heading: 'Приходите [к нам].',
    location: 'Мы спрятались [на холмах над Камалой]. Последний поворот легко пропустить, но мы сделали маршрут до кафе понятным.',
    visitCopy: 'Посмотрите фото входа и часы работы, а потом поднимайтесь к нам.',
    before: 'Перед визитом', hours: 'Часы работы', hoursValue: 'Понедельник — выходной · вторник–воскресенье {opens}–{closes}',
    liveHours: 'Актуальные часы и праздники в Google',
    touch: 'Связаться с нами', explore: 'Разделы', site: 'Сайт', home: 'Главная',
    delivery: 'Доставка и помощь с покупкой', returns: 'Возврат', terms: 'Условия покупки', privacy: 'Конфиденциальность и файлы cookie',
    email: 'Почта', phone: 'Телефон', maps: 'Найти нас в Google Maps',
  },
};

const zh: typeof en = {
  intro: {
    pageTitle: 'Grandma Jazz — 普吉岛卡马拉山间的独立咖啡馆',
    eyebrow: '山间独立咖啡馆 · 普吉岛卡马拉',
    heading: '用竹筒收好，[亲爱的]。',
    copy: '竹筒、普吉本地烘焙的咖啡，还有山景。没有一次性塑料小袋。在这间小咖啡馆，[来这里的人和柜台上的东西一样重要]。',
    visit: '来找我们', shop: '逛逛小店', press: '媒体报道',
    bambooAlt: 'Grandma Jazz 招牌无塑料卷烟竹盒，由整段竹子制成并刻有标志',
    choose: '选择唱片', finding: '正在查找唱片…', skip: '跳过开场',
    unavailable: '唱片暂时还没准备好。', tryOrSkip: '可以再试一次，也可以不听音乐直接进来。',
    retry: '再试一次', withoutMusic: '不听音乐，继续浏览', mood: '亲爱的，一起来选个[氛围]吧。',
    playNamed: '播放 {name}', playNumber: '播放第 {name} 张唱片', fallbackTitle: '来点音乐。', tap: '点按播放',
  },
  story: {
    space: {
      eyebrow: '店里的空间', heading: '[进来坐坐]，别急着走。',
      copy: ['有的午后很安静，有的则从音乐、笑声和刚认识的人之间的聊天开始。', '店里通常会放点音乐。要是来不了，也可以[把音乐带走]。'],
      alt: 'Grandma Jazz 的入口，招牌上是店铺全名，背后是卡马拉的山坡', cta: '看看店里的日常',
    },
    story: {
      eyebrow: '我们的故事', heading: '一切从[两个词]开始。',
      copy: ['Grandma 是对前辈的敬意。Jazz 则是每一位走进店门的人一起奏出的合奏。', '2023 年，我们带着这两个想法开了这家店，希望每个人都能[感到受欢迎、被看见、被关心]。'],
      alt: 'Grandma Jazz 创始人 AC 和 Joy 的手绘肖像', cta: '为什么开 Grandma Jazz',
    },
    ritual: {
      eyebrow: '柜台边', heading: '打开罐子之前，先[聊一聊]。',
      copy: ['来喝咖啡，来问问题，或者带着明确的喜好来，都可以。', '我们宁愿[花时间听你说]，也不催你做决定。', '购买大麻须出示有效处方。没有处方，不售大麻花。'],
      alt: '暖色灯光下的大麻花', cta: '问问 Grandma',
    },
  },
  groove: '播放 Grandma’s Groove',
  guest: {
    heading: '有些话，[久久]留在心里。',
    copy: '不同生活背景的人来到这里，带来故事和想法。有时也会留下[几句特别动听的话]。',
    quotes: '客人留言', english: '英文翻译', readReview: '在 Google 查看 {name} 的评价',
    originalReview: '在 Google 查看原文', room: '永远有空位留给下一位。',
    family: '在 Grandma 的家族墙上留下你的名字。就算不在普吉岛，你也能成为故事的一部分。',
    cta: '加入 Grandma 的家族',
  },
  sessions: {
    eyebrow: '现场活动', heading: '为音乐而来，为[人]留下。',
    copy: '在 Grandma Jazz，[听众也是演出的一部分]。音乐人登场，不相识的人一起听，有时就会发生一点特别的事。',
    quiz: '在排定活动的周六下午 4:20，来参加免费的问答活动，换种方式认识新朋友。',
    film: '有些音乐现场会拍成 360° 视频，无论你身在何处，都能坐下来欣赏。',
    fallback: 'Grandma Jazz 的现场活动', whatsOn: '查看活动', seat: '用 360° 视角入座', free: '免费',
  },
  counter: {
    eyebrow: '柜台上的好物', heading: '带一点[回家]。',
    copy: '家人亲手雕刻的竹盒、普吉本地烘焙咖啡、经久耐用的物件，以及值得再穿一次的衣服。',
    aside: '一些小物件，提醒你曾在路上找到这么一个地方。',
    cta: '逛逛这组好物', region: '店内商品',
    loading: '正在寻找柜台上的好物…', empty: '未找到商品',
  },
  garments: {
    heading: '你[之前]，谁穿过这件衣服？',
    copy: '在 [Garments]，Joy 讲述她淘来的复古衣物和改造服装背后的故事。',
    cta: 'Garments 杂志架',
  },
  footer: {
    instagramCopy: '关注我们的 Instagram，查看最新动态、幕后日常和特别公告。',
    instagram: '关注我们的 Instagram', gallery: 'Grandma Jazz 的 Instagram 照片',
    homeHeading: '来找我们，[多坐一会儿]。', heading: '欢迎[来找]我们。',
    location: '我们藏在[卡马拉上方的山坡里]。最后一个路口容易错过，我们准备了清楚的指引，让你轻松找到 Grandma。',
    visitCopy: '先看入口照片和营业时间，再上山来找我们。',
    before: '到店之前', hours: '营业时间', hoursValue: '周一休息 · 周二至周日 {opens}–{closes}',
    liveHours: '在 Google 查看实时营业及节假日时间',
    touch: '联系我们', explore: '浏览网站', site: '网站', home: '首页',
    delivery: '配送和购物帮助', returns: '退货', terms: '购物条款', privacy: '隐私与 Cookie',
    email: '电子邮件', phone: '电话', maps: '在 Google 地图上找到我们',
  },
};

const es: typeof en = {
  intro: {
    pageTitle: 'Grandma Jazz — Cafetería independiente en las colinas de Kamala, Phuket',
    eyebrow: 'Cafetería independiente en la ladera · Kamala, Phuket',
    heading: 'Guárdalo en bambú, [cariño].',
    copy: 'Estuches de bambú, café tostado en Phuket y vistas a la montaña. Nada de bolsitas desechables. Un pequeño café donde [la gente importa tanto como lo que hay en el mostrador].',
    visit: 'Ven a visitarnos', shop: 'Mira lo que vendemos', press: 'En la prensa',
    bambooAlt: 'Estuche de bambú sin plástico de Grandma Jazz para un cigarrillo liado, hecho de una sola pieza y grabado con el logotipo',
    choose: 'Selecciona un disco', finding: 'Buscando los discos…', skip: 'Saltar la introducción',
    unavailable: 'Los discos aún no están listos.', tryOrSkip: 'Vuelve a intentarlo o entra sin música.',
    retry: 'Volver a intentar', withoutMusic: 'Continuar sin música', mood: 'Elige el [ambiente] conmigo, cariño.',
    playNamed: 'Reproducir {name}', playNumber: 'Reproducir el disco {name}', fallbackTitle: 'Un poco de música.', tap: 'Toca para reproducir',
  },
  story: {
    space: {
      eyebrow: 'El lugar', heading: '[Pasa]. Quédate un rato.',
      copy: ['Algunas tardes son tranquilas. Otras acaban entre música, risas y conversaciones de gente que se acaba de conocer.', 'Casi siempre suena algo de fondo. Y cuando no puedas venir, siempre puedes [llevarte la música contigo].'],
      alt: 'La entrada de Grandma Jazz, con el nombre completo en el cartel y las colinas de Kamala al fondo',
      cta: 'Un día en casa de Grandma',
    },
    story: {
      eyebrow: 'Nuestra historia', heading: 'Todo empezó con [dos palabras].',
      copy: ['Grandma honra a quienes estuvieron antes que nosotros. Jazz es el grupo que forman quienes cruzan la puerta.', 'Abrimos este lugar en 2023 con esas dos ideas: que todo el mundo se sienta [bienvenido, escuchado y cuidado].'],
      alt: 'Retratos pintados de AC y Joy, fundadores de Grandma Jazz', cta: 'Por qué existe Grandma Jazz',
    },
    ritual: {
      eyebrow: 'El mostrador', heading: 'Antes de abrir el tarro, [hablemos].',
      copy: ['Ven a por un café, con preguntas o sabiendo muy bien lo que te gusta.', 'Preferimos [tomarnos el tiempo de escucharte] antes que meterte prisa para decidir.', 'Para comprar cannabis hace falta una receta válida. Sin receta, no vendemos flores de cannabis.'],
      alt: 'Flor de cannabis bajo una luz cálida', cta: 'Pregúntale a Grandma',
    },
  },
  groove: 'Escuchar Grandma’s Groove',
  guest: {
    heading: 'Hay palabras que se [quedan] contigo.',
    copy: 'Aquí llega gente de todo tipo, con sus historias, sus opiniones y, de vez en cuando, [algo maravilloso que decir].',
    quotes: 'Lo que dicen nuestros visitantes', english: 'Traducción al inglés', readReview: 'Leer la reseña de {name} en Google',
    originalReview: 'Leer la reseña original en Google', room: 'Siempre hay sitio para alguien más.',
    family: 'Deja tu nombre en el muro de la familia de Grandma. No hace falta estar en Phuket para formar parte de la historia.',
    cta: 'Unirme a la familia de Grandma',
  },
  sessions: {
    eyebrow: 'Las sesiones', heading: 'Ven por la música. Quédate por la [gente].',
    copy: 'En Grandma Jazz, [el público es parte de la actuación]. Llegan músicos, personas que no se conocen se ponen a escuchar y, a veces, sucede algo especial.',
    quiz: 'Los sábados programados, a las 16:20, nuestro concurso gratuito de preguntas reúne a la gente de otra manera.',
    film: 'Grabamos algunas actuaciones en 360° para que puedas sentarte con nosotros desde cualquier parte del mundo.',
    fallback: 'Sesiones en Grandma Jazz', whatsOn: 'Ver la agenda', seat: 'Sentaos con nosotros en 360°', free: 'Gratis',
  },
  counter: {
    eyebrow: 'Desde el mostrador', heading: 'Llévate algo a [casa].',
    copy: 'Estuches de bambú tallados en familia, café tostado en Phuket, cosas hechas para durar y ropa que merece volverse a usar.',
    aside: 'Pequeños recuerdos de un sitio que encontraste por el camino.',
    cta: 'Ver la colección', region: 'Productos del mostrador',
    loading: 'Buscando piezas del mostrador…', empty: 'No se encontraron productos',
  },
  garments: {
    heading: '¿Quién lo llevó [antes] que tú?',
    copy: 'En [Garments], Joy cuenta las historias de sus hallazgos vintage y de las prendas que ha transformado.',
    cta: 'Quiosco de Garments',
  },
  footer: {
    instagramCopy: 'Síguenos en Instagram para ver las últimas novedades, lo que pasa entre bastidores y los anuncios especiales.',
    instagram: 'Síguenos en Instagram', gallery: 'Galería de fotos de Grandma Jazz en Instagram',
    homeHeading: 'Encuéntranos. Quédate un [rato].', heading: 'Ven a [vernos].',
    location: 'Estamos [en las colinas sobre Kamala]. Es fácil pasarse el último desvío, pero te lo ponemos fácil para encontrar a Grandma.',
    visitCopy: 'Mira la foto de la entrada y el horario antes de subir.',
    before: 'Antes de venir', hours: 'Horario', hoursValue: 'Lunes cerrado · martes–domingo {opens}–{closes}',
    liveHours: 'Horario actualizado y festivos en Google',
    touch: 'Contacto', explore: 'Explora', site: 'Sitio web', home: 'Inicio',
    delivery: 'Envíos y ayuda con compras', returns: 'Devoluciones', terms: 'Condiciones de compra', privacy: 'Privacidad y cookies',
    email: 'Correo', phone: 'Teléfono', maps: 'Encuéntranos en Google Maps',
  },
};

const copy = { en, th, ru, 'zh-Hans': zh, es } satisfies Record<SiteLanguage, typeof en>;
export const homeCopy = (language: SiteLanguage) => copy[language];

export function fillCopy(text: string, variables: Record<string, string>) {
  return text.replace(/\{([a-zA-Z]+)\}/g, (token, key) => Object.hasOwn(variables, key) ? variables[key] : token);
}

// The first screen is a real place, not a second animation gate.
export const cafeOrientationCopy: Record<SiteLanguage,string> = {
 en:'Phuket-roasted coffee, music and mountain views. A little café where [people matter].',
 th:'กาแฟคั่วในภูเก็ต เสียงเพลง และวิวภูเขา คาเฟ่เล็ก ๆ ที่[ให้ความสำคัญกับผู้คน]',
 ru:'Кофе местной обжарки, музыка и вид на горы. Маленькое кафе, где [важен каждый].',
 'zh-Hans':'普吉岛烘焙的咖啡、音乐与山景。一家[以人为本]的小咖啡馆。',
 es:'Café tostado en Phuket, música y vistas a la montaña. Un pequeño café donde [las personas importan].',
};
export const bambooControlCopy: Record<SiteLanguage,{play:string;back:string;hint:string;open:string;close:string;reset:string;aria:string}> = {
 en:{play:'Play with the Bamboo',back:'back to scroll',hint:'flick · pinch · pull',open:'open',close:'close',reset:'reset',aria:'Interactive bamboo holder. Drag to orbit, pull the lid upward, pinch to zoom. Arrow keys rotate; space opens or closes.'},
 th:{play:'ลองเล่นกับไม้ไผ่',back:'กลับไปเลื่อน',hint:'ปัด · ซูม · ดึง',open:'เปิด',close:'ปิด',reset:'เริ่มใหม่',aria:'กระบอกไม้ไผ่แบบโต้ตอบ ลากเพื่อหมุน ดึงฝาขึ้น จีบนิ้วเพื่อซูม ใช้ลูกศรหมุน และเว้นวรรคเปิดหรือปิด'},
 ru:{play:'Поиграйте с бамбуком',back:'к прокрутке',hint:'смахните · масштаб · потяните',open:'открыть',close:'закрыть',reset:'сброс',aria:'Интерактивный бамбуковый футляр. Перетащите для вращения, потяните крышку вверх, сведите пальцы для масштаба. Стрелки вращают; пробел открывает или закрывает.'},
 'zh-Hans':{play:'玩转竹筒',back:'返回滚动',hint:'轻扫 · 缩放 · 拉起',open:'打开',close:'关闭',reset:'重置',aria:'互动竹筒。拖动旋转，向上拉开盖子，双指缩放。方向键旋转，空格键打开或关闭。'},
 es:{play:'Juega con el bambú',back:'volver a desplazar',hint:'desliza · pellizca · tira',open:'abrir',close:'cerrar',reset:'reiniciar',aria:'Estuche de bambú interactivo. Arrastra para girar, tira de la tapa hacia arriba, pellizca para ampliar. Las flechas giran; la barra espaciadora abre o cierra.'},
};
