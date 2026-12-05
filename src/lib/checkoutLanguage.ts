export const checkoutLanguages = [
  ['en', 'English'], ['th', 'ไทย'], ['ru', 'Русский'],
] as const;
export type CheckoutLanguage = typeof checkoutLanguages[number][0];

const labels = {
  checkout: ['Checkout', 'ชำระเงิน', 'Оформление заказа'],
  summary: ['Order summary', 'สรุปคำสั่งซื้อ', 'Ваш заказ'],
  subtotal: ['Subtotal', 'ยอดรวมสินค้า', 'Стоимость товаров'],
  total: ['Total', 'ยอดชำระทั้งหมด', 'Итого'],
  fulfillment: ['Get your order', 'วิธีรับสินค้า', 'Способ получения'],
  shipping: ['Ship within Thailand', 'จัดส่งภายในประเทศไทย', 'Доставка по Таиланду'],
  pickup: ['Pick up at the café', 'รับสินค้าที่คาเฟ่', 'Самовывоз из кафе'],
  payIn: ['Pay in', 'สกุลเงินที่ใช้ชำระ', 'Валюта оплаты'],
  payment: ['Payment details', 'รายละเอียดการชำระเงิน', 'Данные для оплаты'],
  address: ['Shipping address', 'ที่อยู่จัดส่ง', 'Адрес доставки'],
  customer: ['Customer', 'ผู้สั่งซื้อ', 'Покупатель'],
  email: ['Email', 'อีเมล', 'Электронная почта'],
  phone: ['Phone', 'เบอร์โทรศัพท์', 'Телефон'],
  discountCode: ['Discount code', 'โค้ดส่วนลด', 'Промокод'],
  apply: ['Apply', 'ใช้โค้ด', 'Применить'],
  continue: ['Continue shopping', 'เลือกซื้อสินค้าต่อ', 'Продолжить покупки'],
  proceed: ['Proceed to payment', 'ไปยังหน้าชำระเงิน', 'Перейти к оплате'],
  security: ['Secure payment processing by Stripe', 'ระบบชำระเงินที่ปลอดภัยผ่าน Stripe', 'Безопасная оплата через Stripe'],
  rubleToggle: ['Show estimate in rubles', 'แสดงราคาโดยประมาณเป็นรูเบิล', 'Показать примерную сумму в рублях'],
  rubleEstimate: ['Estimate only', 'ราคาโดยประมาณเท่านั้น', 'Приблизительная сумма'],
  rubleUnavailable: ['Ruble estimate unavailable right now.', 'ไม่สามารถแสดงราคาโดยประมาณเป็นรูเบิลได้ในขณะนี้', 'Расчёт в рублях временно недоступен.'],
  chargedIn: ['You’ll pay in', 'คุณจะชำระเป็น', 'Валюта списания:'],
  exchange: ['We use the latest published exchange rates.', 'เราใช้อัตราแลกเปลี่ยนล่าสุดที่เผยแพร่', 'Мы используем последние опубликованные курсы валют.'],
  retry: ['Retry quote', 'คำนวณยอดใหม่', 'Пересчитать сумму'],
  confirm: ['Confirm and pay', 'ยืนยันและชำระเงิน', 'Подтвердить и оплатить'],
  processing: ['Processing...', 'กำลังดำเนินการ…', 'Обработка…'],
  cancel: ['Cancel', 'ยกเลิก', 'Отмена'],
} as const;
export function checkoutLabel(lang: CheckoutLanguage, key: keyof typeof labels) {
  return labels[key][lang === 'th' ? 1 : lang === 'ru' ? 2 : 0];
}

// Only inherit a language the live payment provider can present for this flow.
export function resolveCheckoutLanguage(siteLanguage: string, checkoutChoice?: CheckoutLanguage): CheckoutLanguage {
  return checkoutChoice ?? checkoutLanguages.find(([value]) => value === siteLanguage)?.[0] ?? 'en';
}
