export type TourTargetId = 'equity' | 'cash' | 'tab.discover' | 'tab.learn' | 'tab.orders' | 'bell';

export interface TourStep {
  target: TourTargetId;
  body: string;
}

export const TOUR_STEPS: TourStep[] = [
  { target: 'equity', body: 'Sanal hesabının toplam değeri: nakit + hisselerinin güncel değeri. $100.000 ile başlıyorsun.' },
  { target: 'cash', body: 'Harcayabileceğin nakit. Hisse aldıkça azalır, sattıkça artar.' },
  { target: 'tab.discover', body: 'Popüler hisseleri gör, arama yap. Hisseye dokununca detay ve grafik açılır.' },
  { target: 'tab.learn', body: 'Borsayı sıfırdan öğreten kısa dersler. Her dersin uygulamada küçük bir görevi var.' },
  { target: 'tab.orders', body: 'Verdiğin emirler, bekleyenler ve geçmiş işlemlerin burada.' },
  { target: 'bell', body: 'Emrin gerçekleşince buradan haber verilir.' },
];

export const FIRST_LESSON_ID = 'l-1-1';
