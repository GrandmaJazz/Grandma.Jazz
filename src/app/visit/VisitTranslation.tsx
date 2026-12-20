import type { ReactNode } from 'react';
import type { VisitLanguage } from '../../../shared/site/visitLocale';

const copy = {
  "viewQ": [
    "What can I see from the terrace?",
    "จากระเบียงมองเห็นอะไรบ้าง",
    "Что видно с террасы?",
    "露台上能看到什么？",
    "¿Qué se ve desde la terraza?",
    "ما الذي يمكنني رؤيته من الشرفة؟"
  ],
  "viewA": [
    "The hills above Kamala. If you’re looking for a quiet viewpoint in Phuket, take a seat outside with a coffee. Come in for a board game or a turn at the piano.",
    "จากระเบียงมองเห็นเนินเขาเหนือกมลา ถ้าอยากนั่งชมวิวภูเก็ตแบบสงบ ๆ ลองจิบกาแฟข้างนอก แล้วเข้ามาเล่นบอร์ดเกมหรือลองเล่นเปียโนได้เลย",
    "С террасы открывается вид на холмы Камалы. Здесь можно спокойно выпить кофе и полюбоваться пейзажем. Внутри вас ждут настольные игры и пианино, на котором можно сыграть.",
    "露台正对着卡马拉的山丘。想在普吉岛找个安静的地方看风景，可以在外面坐下来喝杯咖啡，再到屋里玩桌游或弹一曲钢琴。",
    "Desde la terraza se ven las colinas de Kamala. Si buscas un mirador tranquilo en Phuket, siéntate fuera con un café. Dentro puedes jugar a un juego de mesa o tocar el piano.",
    "تطلّ الشرفة على تلال كامالا. إذا كنت تبحث عن مكان هادئ في بوكيت للاستمتاع بالمنظر، فاجلس في الخارج مع فنجان قهوة. وفي الداخل يمكنك الاستمتاع بألعاب الطاولة أو العزف على البيانو."
  ],
  "soloQ": [
    "Can I come on my own?",
    "มาคนเดียวได้ไหม",
    "Можно прийти без компании?",
    "可以一个人来吗？",
    "¿Puedo ir sin compañía?",
    "هل يمكنني الحضور بمفردي؟"
  ],
  "soloA": [
    "Yes. Our café is a community space for people who live in Kamala and people just passing through. For an easy way to meet someone, join our English-language quiz. We’ll help you find a team.",
    "ได้เลยค่ะ คาเฟ่ของเราเป็นพื้นที่พบปะของทั้งคนกมลาและนักเดินทาง ถ้าอยากรู้จักเพื่อนใหม่ ลองมาร่วมควิซภาษาอังกฤษ เดี๋ยวเราช่วยหาทีมให้ค่ะ",
    "Конечно. В нашем кафе встречаются и жители Камалы, и путешественники. Хотите с кем-нибудь познакомиться? Приходите на викторину на английском языке. Мы поможем найти команду.",
    "当然可以。卡马拉的居民和来旅行的朋友都在这里相聚。想认识新朋友？欢迎参加英语问答活动，我们会帮你找到队友。",
    "Claro. Nuestro café es un punto de encuentro para quienes viven en Kamala y quienes están de paso. Si quieres conocer gente, ven al concurso de preguntas en inglés. Te ayudaremos a encontrar equipo.",
    "بالطبع. يلتقي في مقهانا سكان كامالا وزوّارها. إذا أردت التعرّف إلى أشخاص جدد، انضمّ إلى مسابقة الأسئلة باللغة الإنجليزية وسنساعدك في العثور على فريق."
  ],
  "workQ": [
    "Can I work here with my laptop?",
    "เอาแล็ปท็อปมานั่งทำงานได้ไหม",
    "Можно поработать с ноутбуком?",
    "可以带笔记本电脑来工作吗？",
    "¿Puedo trabajar con mi portátil?",
    "هل يمكنني العمل هنا على حاسوبي المحمول؟"
  ],
  "workA": [
    "Laptops are welcome and Wi-Fi is free. Quiet calls are fine with headphones. If you need silence, message us before coming up. Someone might be playing the piano, or it might be quiz time.",
    "นำแล็ปท็อปมานั่งทำงานได้เลยค่ะ มี Wi-Fi ฟรี คุยโทรศัพท์หรือประชุมออนไลน์ได้หากใช้หูฟังและพูดเบา ๆ ถ้าต้องการความเงียบมาก ทักมาถามก่อนขึ้นมานะคะ บางครั้งมีคนเล่นเปียโนหรือมีกิจกรรมควิซ",
    "Приходите с ноутбуком, у нас бесплатный Wi-Fi. Можно созваниваться, если вы в наушниках и говорите тихо. Если для работы нужна тишина, напишите нам заранее. В кафе иногда играют на пианино или проводят викторину.",
    "欢迎带笔记本电脑来工作，店里有免费 Wi-Fi。戴上耳机、轻声说话就可以接打电话。如果需要安静的环境，请先发消息问问我们。有时店里有人弹钢琴，或正在举行问答活动。",
    "Puedes traer tu portátil y usar el wifi gratis. Puedes hacer llamadas con auriculares si hablas en voz baja. Si necesitas silencio, escríbenos antes de subir. Puede que alguien esté tocando el piano o que haya un concurso de preguntas.",
    "أحضر حاسوبك المحمول واستمتع بخدمة واي فاي مجانية. يمكنك إجراء المكالمات بصوت منخفض مع استخدام سماعات الأذن. إذا كنت بحاجة إلى الهدوء التام، راسلنا قبل الصعود. فقد يعزف أحدهم على البيانو أو تكون مسابقة الأسئلة قد بدأت."
  ],
  "title": [
    "Come and find us.",
    "แวะมาหาเราสิ",
    "Приезжайте к нам.",
    "来找我们吧。",
    "Ven a visitarnos.",
    "تعالوا لزيارتنا."
  ],
  "intro": [
    "You won’t see us from Kamala Beach. We’re up the hill, with a piano inside and mountain views from the terrace. Come just for coffee. We use Chiang Mai beans roasted here in Phuket.",
    "Grandma Jazz เป็นคาเฟ่อิสระบนเนินเขาเหนือกมลา ห่างจากถนนเลียบชายหาด แวะมาดื่มกาแฟที่คั่วในภูเก็ต ชมของตกแต่งวินเทจ มองวิวภูเขา ฟังเพลง และใช้เวลาแบบไม่ต้องรีบ ใช้หมุดในแผนที่ตรงทางเลี้ยวสุดท้าย แล้วมองหาทางเข้าตามภาพด้านล่าง",
    "Grandma Jazz — независимое кафе на холмах над Камалой, вдали от пляжной дороги. Приезжайте за кофе местной обжарки, винтажным интерьером, видом на горы, музыкой и возможностью немного замедлиться. На последнем повороте ориентируйтесь на метку на карте и ищите вход, как на фото ниже.",
    "Grandma Jazz 是一家独立咖啡馆，坐落在卡马拉的山坡上，远离海边公路。来喝一杯普吉岛烘焙的咖啡，看看复古陈设和山景，听听音乐，享受一段慢时光。最后一个路口请跟着地图上的标记走，入口见下图。",
    "Grandma Jazz es un café independiente en las colinas de Kamala, lejos de la carretera de la playa. Ven por café tostado en Phuket, un interior de estilo vintage, vistas a la montaña, música y un rato sin prisas. Sigue el punto del mapa para el último giro y busca la entrada de la foto.",
    "Grandma Jazz مقهى مستقل على التلال المطلة على كامالا، بعيدًا عن الطريق الساحلي. تفضلوا بفنجان قهوة محمّصة في بوكيت، واستمتعوا بالديكور العتيق وإطلالة الجبال والموسيقى وقليل من الهدوء. عند المنعطف الأخير، اتبعوا الدبوس على الخريطة وابحثوا عن المدخل الظاهر في الصورة."
  ],
  "landmark": [
    "Look for this building when you arrive.",
    "เมื่อมาถึง ให้มองหาอาคารนี้",
    "По приезде ищите это здание.",
    "到了以后，请认准这栋建筑。",
    "Busca este edificio al llegar.",
    "عند الوصول، ابحثوا عن المبنى الظاهر في الصورة."
  ],
  "details": [
    "The details",
    "ข้อมูลการมาเยือน",
    "Адрес и часы работы",
    "地址和营业时间",
    "Dirección y horarios",
    "العنوان وساعات العمل"
  ],
  "holidays": [
    "Check Google Maps for holiday hours before travelling.",
    "ก่อนออกเดินทาง โปรดตรวจสอบเวลาเปิดในวันหยุดบน Google Maps",
    "Перед поездкой проверьте часы работы в праздничные дни в Google Картах.",
    "出发前，请在 Google 地图查看节假日营业时间。",
    "Antes de salir, consulta en Google Maps si hay cambios de horario por festivos.",
    "تحقّقوا من ساعات العمل في أيام العطلات على خرائط Google قبل الانطلاق."
  ],
  "maps": [
    "Open directions in Google Maps",
    "เปิดเส้นทางใน Google Maps",
    "Открыть маршрут в Google Картах",
    "在 Google 地图查看路线",
    "Ver la ruta en Google Maps",
    "افتحوا الاتجاهات في خرائط Google"
  ],
  "taxi": [
    "Coming by taxi? Share the map link with your driver. Walking or riding? Follow the pin up from Kamala and allow time for the hill.",
    "มาด้วยแท็กซี่ใช่ไหม ส่งลิงก์แผนที่ให้คนขับได้เลย ถ้าเดินหรือขี่รถมา ให้ตามหมุดจากกมลาขึ้นเนินและเผื่อเวลาไว้ด้วย",
    "Едете на такси? Отправьте водителю ссылку на карту. Если идёте пешком или едете сами, ориентируйтесь на метку и заложите время на подъём из Камалы.",
    "坐出租车来？把地图链接发给司机。步行或骑车来？从卡马拉跟着地图标记上山，记得给爬坡留些时间。",
    "¿Vienes en taxi? Comparte el enlace del mapa con el conductor. Si vienes a pie o en moto, sigue el punto del mapa desde Kamala y calcula algo más de tiempo para la subida.",
    "إذا كنتم قادمين بسيارة أجرة، شاركوا رابط الخريطة مع السائق. وإذا كنتم قادمين مشيًا أو على دراجة، فاتبعوا الدبوس صعودًا من كامالا وخصّصوا وقتًا إضافيًا للطريق."
  ],
  "cafeQ": [
    "A weed shop and a café?",
    "ทั้งร้านกัญชาและคาเฟ่เลยหรือ",
    "Магазин каннабиса и кафе?",
    "这里既是大麻店，也是咖啡馆吗？",
    "¿Una tienda de cannabis y un café?",
    "هل هو مقهى ومتجر أيضًا؟"
  ],
  "cafeA": [
    "Yes. Grandma Jazz is both an independent coffee café and a cannabis store in Kamala. Whether you come to enjoy the mountain views, explore the vintage space or sit at the piano, you are welcome to visit just for coffee.",
    "ใช่ Grandma Jazz เป็นทั้งคาเฟ่อิสระและร้านกัญชาในกมลา จะแวะมาชมวิวภูเขา ดูของแต่งร้านวินเทจ หรือนั่งเล่นเปียโน ก็มาดื่มกาแฟอย่างเดียวได้เสมอ",
    "Да. Grandma Jazz — независимое кафе и магазин каннабиса в Камале. Можно прийти просто выпить кофе, полюбоваться горами, рассмотреть винтажный интерьер или посидеть у пианино.",
    "是的。Grandma Jazz 是卡马拉的一家独立咖啡馆，也是一家大麻店。无论你想看山景、逛逛复古空间，还是在钢琴前坐一会儿，都欢迎你只来喝杯咖啡。",
    "Sí. Grandma Jazz es un café independiente y una tienda de cannabis en Kamala. Ya sea para disfrutar de las vistas, explorar el espacio vintage o sentarte al piano, puedes venir solo a tomar un café.",
    "نعم. Grandma Jazz مقهى مستقل ومتجر للقنّب في كامالا. يمكنكم زيارتنا للقهوة فقط، والاستمتاع بإطلالة الجبال والديكور العتيق أو الجلوس عند البيانو."
  ],
  "before": [
    "Before you come up the hill",
    "ก่อนขึ้นเขามาหาเรา",
    "Перед поездкой к нам",
    "上山来之前",
    "Antes de subir a vernos",
    "قبل الصعود إلى المقهى"
  ],
  "faq": [
    "A few things to know.",
    "เรื่องน่ารู้ก่อนมา",
    "Что стоит знать.",
    "有几件事想先告诉你。",
    "Algunas cosas que conviene saber.",
    "معلومات قبل الزيارة."
  ],
  "coffeeQ": [
    "Can I come just for coffee?",
    "แวะมาดื่มกาแฟอย่างเดียวได้ไหม",
    "Можно прийти просто за кофе?",
    "我可以只来喝咖啡吗？",
    "¿Puedo ir solo a tomar un café?",
    "هل يمكنني القدوم للقهوة فقط؟"
  ],
  "coffeeA": [
    "Absolutely. You do not need to buy cannabis to visit Grandma Jazz. Come for coffee, loose-leaf tea, a spot to take photographs, music and a slower afternoon in the Kamala hills. Our coffee uses Chiang Mai beans roasted in Phuket.",
    "ได้เลย ไม่ต้องซื้อกัญชาก็มาได้ แวะมาดื่มกาแฟหรือชาใบ ถ่ายรูป ฟังเพลง และใช้เวลายามบ่ายสบาย ๆ บนเนินเขากมลา เราใช้เมล็ดกาแฟจากเชียงใหม่ที่คั่วในภูเก็ต",
    "Конечно. Покупать каннабис не нужно. Приходите за кофе и листовым чаем, чтобы сделать фотографии, послушать музыку и провести неспешный день на холмах Камалы. Мы используем зёрна из Чиангмая, обжаренные на Пхукете.",
    "当然可以。来 Grandma Jazz 不需要购买大麻。欢迎来喝杯咖啡或散叶茶，拍拍照，听听音乐，在卡马拉山间度过一个悠闲的下午。我们的咖啡采用清迈咖啡豆，在普吉岛烘焙。",
    "Claro. No hace falta comprar cannabis para visitar Grandma Jazz. Ven a tomar café o té de hoja suelta, hacer fotos, escuchar música o pasar una tarde sin prisas en las colinas de Kamala. Usamos granos de Chiang Mai tostados en Phuket.",
    "بالتأكيد. لا يلزم شراء القنّب لزيارة Grandma Jazz. تفضلوا بفنجان قهوة أو شاي بأوراق كاملة، والتقطوا الصور أو استمتعوا بالموسيقى وبوقت هادئ في تلال كامالا. نستخدم حبوب بنّ من شيانغ ماي تُحمَّص في بوكيت."
  ],
  "quizQ": [
    "When is the Saturday quiz?",
    "ควิซวันเสาร์จัดเมื่อไหร่",
    "Когда проходит субботняя викторина?",
    "周六问答活动什么时候举行？",
    "¿Cuándo es el concurso de preguntas del sábado?",
    "متى تُقام مسابقة السبت؟"
  ],
  "quizA": [
    "The free quiz starts at 4:20 pm Phuket time on scheduled Saturdays. Come with friends or meet your team here. Check the Events page for dates and seats.",
    "ควิซจัดเวลา 16:20 น. ตามเวลาภูเก็ต ในวันเสาร์ที่มีประกาศจัดงาน เข้าร่วมฟรี จะมากับเพื่อนหรือมาหาทีมที่ร้านก็ได้ ดูวันจัดและที่นั่งว่างได้ที่หน้ากิจกรรม",
    "Бесплатная викторина начинается в 16:20 по времени Пхукета в объявленные субботы. Приходите с друзьями или найдите команду на месте. Даты и свободные места смотрите на странице событий.",
    "免费问答活动在已公布的周六下午 4:20（普吉当地时间）开始。可以和朋友一起来，也可以到店后找队友。日期和剩余座位请查看活动页面。",
    "El concurso gratuito empieza a las 16:20, hora de Phuket, los sábados programados. Ven con amigos o encuentra a tu equipo aquí. Consulta las fechas y plazas disponibles en la página de eventos.",
    "تبدأ المسابقة المجانية الساعة 16:20 بتوقيت بوكيت في أيام السبت المُعلن عنها. تعالوا مع الأصدقاء أو انضمّوا إلى فريق في المقهى. راجعوا صفحة الفعاليات لمعرفة المواعيد والمقاعد المتاحة."
  ],
  "quizTickets": [
    "Each person books their own free ticket using the email they joined the Family with. New here? You can join the Family on the booking page.",
    "แต่ละคนจองบัตรฟรีของตัวเองด้วยอีเมลที่ใช้สมัคร Family ถ้ายังไม่ได้เป็นสมาชิก ก็สมัครได้เลยในหน้าจอง",
    "Каждый бронирует свой бесплатный билет, указав электронную почту, с которой вступил в Семью. Если вы у нас впервые, можно вступить прямо на странице бронирования.",
    "每位来宾都需要用加入 Family 时填写的电子邮箱预订自己的免费票。第一次来？可以在订票页面直接加入 Family。",
    "Cada persona reserva su propia entrada gratuita con el correo con el que se unió a la Familia. Si es tu primera vez, puedes unirte en la página de reservas.",
    "يحجز كل شخص تذكرته المجانية باستخدام البريد الإلكتروني الذي سجّل به في العائلة. هل هذه زيارتكم الأولى؟ يمكنكم الانضمام من صفحة الحجز."
  ],
  "events": [
    "See upcoming quiz sessions",
    "ดูวันจัดควิซครั้งถัดไป",
    "Посмотреть ближайшие викторины",
    "查看接下来的问答活动",
    "Ver las próximas sesiones del concurso",
    "شاهدوا مواعيد المسابقات القادمة"
  ],
  "musicQ": [
    "Is there live music every week?",
    "มีดนตรีสดทุกสัปดาห์ไหม",
    "Живая музыка бывает каждую неделю?",
    "每周都有现场音乐吗？",
    "¿Hay música en directo todas las semanas?",
    "هل توجد موسيقى حيّة كل أسبوع؟"
  ],
  "musicA": [
    "Live music sessions are occasional. Check our Events page and Instagram for announced performances.",
    "เราจัดดนตรีสดเป็นครั้งคราว ติดตามประกาศการแสดงได้จากหน้ากิจกรรมและ Instagram",
    "Концерты проходят время от времени. Анонсы выступлений ищите на странице событий и в Instagram.",
    "现场音乐演出不定期举办。演出消息请查看活动页面和 Instagram。",
    "De vez en cuando organizamos sesiones de música en directo. Consulta la página de eventos e Instagram para ver los próximos conciertos.",
    "نستضيف جلسات موسيقية حيّة من وقت إلى آخر. تابعوا صفحة الفعاليات وحسابنا على Instagram لمعرفة مواعيد العروض."
  ],
  "plasticQ": [
    "What does plastic-free mean here?",
    "ที่นี่ลดการใช้พลาสติกอย่างไร",
    "Что у нас значит «без пластика»?",
    "这里的「无塑」是什么意思？",
    "¿Qué significa «sin plástico» aquí?",
    "ماذا يعني «بلا بلاستيك» هنا؟"
  ],
  "plasticA": [
    "Grandma Jazz has operated as a plastic-free dispensary since opening on 15 January 2023. Refillable tins, bamboo holders and glass bottles are part of how we put that idea into practice.",
    "Grandma Jazz ดำเนินร้านกัญชาแบบไม่ใช้พลาสติกตั้งแต่เปิดเมื่อ 15 มกราคม 2023 เราใช้กระป๋องเติมซ้ำ ที่ใส่จากไม้ไผ่ และขวดแก้ว เป็นต้น",
    "Магазин Grandma Jazz работает без пластика с открытия 15 января 2023 года. Для этого мы, например, используем многоразовые жестяные коробочки, бамбуковые держатели и стеклянные бутылки.",
    "Grandma Jazz 的大麻店自 2023 年 1 月 15 日开业以来一直不使用塑料。我们使用可重复填装的金属罐、竹制容器和玻璃瓶等。",
    "La tienda de Grandma Jazz funciona sin plástico desde que abrió el 15 de enero de 2023. Para hacerlo posible usamos, entre otras cosas, latas reutilizables, recipientes de bambú y botellas de vidrio.",
    "يعمل متجر Grandma Jazz دون استخدام البلاستيك منذ افتتاحه في 15 يناير 2023. ومن أمثلة ذلك استخدام علب معدنية قابلة لإعادة التعبئة وحافظات من الخيزران وزجاجات زجاجية."
  ],
  "shop": [
    "Shop the counter",
    "เลือกซื้อสินค้าของเรา",
    "Заглянуть в магазин",
    "逛逛商店",
    "Ver la tienda",
    "تصفّحوا المتجر"
  ],
  "rulesQ": [
    "What are the house rules?",
    "มีกติกาอะไรบ้าง",
    "Какие у вас правила?",
    "店里有哪些规定？",
    "¿Cuáles son las normas de la casa?",
    "ما قواعد المكان؟"
  ],
  "rulesA": [
    "No children. Please keep your shirt on, keep cannabis inside the café, and leave outside food, drinks and flower outside. Thank you for respecting the space.",
    "ไม่อนุญาตให้เด็กเข้าร้าน กรุณาสวมเสื้อตลอดเวลา ไม่ใช้กัญชานอกร้าน และไม่นำอาหาร เครื่องดื่ม หรือดอกกัญชาจากข้างนอกเข้ามา ขอบคุณที่เคารพพื้นที่ของเรา",
    "Детям вход запрещён. Пожалуйста, не снимайте футболку, не употребляйте каннабис вне кафе и не приносите свои еду, напитки или каннабис. Спасибо, что уважаете наше пространство.",
    "恕不接待儿童。请穿好上衣，不要把大麻带出咖啡馆，也不要自带食物、饮料或大麻花。谢谢你尊重这个空间。",
    "No se permite la entrada a menores. Por favor, mantén la camiseta puesta, no saques cannabis del café y no traigas comida, bebida ni flores de cannabis de fuera. Gracias por respetar nuestro espacio.",
    "لا يُسمح بدخول الأطفال. يُرجى ارتداء قميص، وعدم استخدام القنّب خارج المقهى أو إحضار أطعمة أو مشروبات أو زهور القنّب من الخارج. شكرًا لاحترامكم المكان."
  ],
  "checkQ": [
    "How do I check before visiting?",
    "จะสอบถามก่อนมาได้อย่างไร",
    "Как уточнить детали перед визитом?",
    "来之前怎么确认信息？",
    "¿Cómo puedo consultar algo antes de ir?",
    "كيف أستفسر قبل الزيارة؟"
  ],
  "checkA": [
    "See opening hours above. Check Google Maps for holiday changes, or message us with questions about your visit or the quiz.",
    "ดูเวลาเปิดร้านด้านบน ตรวจสอบการเปลี่ยนแปลงในวันหยุดบน Google Maps หรือส่งข้อความมาถามเรื่องการมาเยือนหรือควิซได้เลย",
    "Часы работы указаны выше. Изменения на праздники проверяйте в Google Картах. Если есть вопросы о визите или викторине, напишите нам.",
    "请查看上方的营业时间。节假日如有变动，请查看 Google 地图。对到店或问答活动有疑问，也可以给我们发消息。",
    "Consulta los horarios que figuran arriba. Busca posibles cambios por festivos en Google Maps o escríbenos si tienes preguntas sobre tu visita o el concurso.",
    "ساعات العمل مذكورة أعلاه. تحقّقوا من أي تغييرات في أيام العطلات على خرائط Google، أو راسلونا إذا كانت لديكم أسئلة عن الزيارة أو المسابقة."
  ],
  "ask": [
    "Ask Grandma on WhatsApp",
    "ถาม Grandma ทาง WhatsApp",
    "Написать Grandma в WhatsApp",
    "在 WhatsApp 上问 Grandma",
    "Escribe a Grandma por WhatsApp",
    "راسلوا Grandma على واتساب"
  ],
  "hours": [
    "Monday closed · Tuesday–Sunday 14:00–20:00",
    "ปิดวันจันทร์ · อังคาร–อาทิตย์ 14:00–20:00",
    "Понедельник — выходной · вторник–воскресенье 14:00–20:00",
    "周一休息 · 周二至周日 14:00–20:00",
    "Lunes cerrado · Martes a domingo 14:00–20:00",
    "الاثنين: مغلق · الثلاثاء إلى الأحد: من 14:00 إلى 20:00"
  ],
  "area": [
    "Kamala, Phuket",
    "กมลา ภูเก็ต",
    "Камала, Пхукет",
    "卡马拉，普吉岛",
    "Kamala, Phuket",
    "كامالا، بوكيت"
  ],
  "alt": [
    "Grandma Jazz hillside entrance with string lights and the Kamala hills behind it",
    "ทางเข้า Grandma Jazz บนเนินเขากมลา มีสายไฟประดับ",
    "Вход в Grandma Jazz с гирляндами на фоне холмов Камалы",
    "卡马拉山丘映衬下挂着串灯的 Grandma Jazz 入口",
    "Entrada de Grandma Jazz con luces y las colinas de Kamala al fondo",
    "مدخل Grandma Jazz بإضاءة معلّقة وتلال كامالا في الخلفية"
  ],
  "closing": [
    "Want a feel for the place first?",
    "อยากรู้จักร้านก่อนมาไหม",
    "Хотите сначала познакомиться с местом?",
    "想先了解这里吗？",
    "¿Quieres conocer mejor el lugar antes de venir?",
    "تودّون التعرّف على المكان قبل الزيارة؟"
  ],
  "closingEvents": [
    "See what’s on",
    "ดูกิจกรรม",
    "Смотрите, что у нас проходит",
    "查看近期活动",
    "Consulta qué hay",
    "تصفّحوا الفعاليات"
  ],
  "closingGuide": [
    "read the full visiting guide",
    "อ่านคู่มือการเดินทางฉบับเต็ม",
    "читайте полный путеводитель",
    "阅读完整到店指南",
    "lee la guía completa de la visita",
    "اقرؤوا دليل الزيارة الكامل"
  ],
  "languages": [
    "Visit page language",
    "ภาษาของหน้าข้อมูลการมาเยือน",
    "Язык страницы о посещении",
    "到店指南语言",
    "Idioma de la guía de visita",
    "لغة صفحة الزيارة"
  ],
  "metaTitle": [
    "Hillside Café in Kamala, Phuket – Coffee & Mountain Views",
    "แวะมาที่คาเฟ่บนเนินเขากมลา ภูเก็ต",
    "Кафе на холмах Камалы, Пхукет: как нас найти",
    "探访普吉岛卡马拉山坡上的咖啡馆",
    "Visita nuestro café en las colinas de Kamala, Phuket",
    "زوروا مقهانا في تلال كامالا، بوكيت"
  ],
  "metaDescription": [
    "Looking for a café near Kamala Beach? Head up the hill for Phuket-roasted coffee, loose-leaf tea and mountain views. See opening hours, the map pin and entrance photo.",
    "มาที่ Grandma Jazz บนเนินเขากมลา ดื่มกาแฟคั่วในภูเก็ต ชมวิวภูเขา และร่วมควิซวันเสาร์ฟรี ดูเวลาเปิดและเส้นทางได้ที่นี่",
    "Как добраться до Grandma Jazz в Камале: кофе местной обжарки, горные виды и бесплатная субботняя викторина. Часы работы и маршрут.",
    "前往卡马拉山坡上的 Grandma Jazz：品尝普吉岛烘焙的咖啡，欣赏山景，参加免费周六问答。查看营业时间和路线。",
    "Encuentra Grandma Jazz en las colinas de Kamala: café tostado en Phuket, vistas a la montaña y un concurso gratuito los sábados. Horarios y cómo llegar.",
    "اعثروا على Grandma Jazz في تلال كامالا: قهوة محمّصة في بوكيت وإطلالة على الجبال ومسابقة مجانية أيام السبت المعلن عنها. ساعات العمل والاتجاهات."
  ]
} as const;
const copyIndex = { en: 0, th: 1, ru: 2, 'zh-Hans': 3, es: 4, ar: 5 } as const satisfies Record<VisitLanguage, number>;
export const visitCopy = (text: keyof typeof copy, language: VisitLanguage) => copy[text][copyIndex[language]];

export function VisitTranslation({ text, language, children }: { text: keyof typeof copy; language: VisitLanguage; children?: ReactNode }) {
  if (language === 'en' && children) return <>{children}</>;
  return <>{visitCopy(text, language)}</>;
}
