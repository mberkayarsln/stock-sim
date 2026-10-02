export type TourTargetId = 'equity' | 'cash' | 'tab.discover' | 'tab.learn' | 'tab.orders' | 'bell';

export interface TourStep {
  target: TourTargetId;
  body: string;
}

export const TOUR_STEPS: TourStep[] = [
  { target: 'equity', body: "Sanal hesabınızın toplam değeri: nakdiniz ile hisselerinizin güncel değerinin toplamı. Başlangıç bakiyeniz $100.000'dir." },
  { target: 'cash', body: 'Kullanılabilir nakdiniz. Hisse alımlarında azalır, satışlarda artar.' },
  { target: 'tab.discover', body: 'Popüler hisseleri görüntüleyebilir ve arama yapabilirsiniz. Bir hisseye dokunduğunuzda detay ve grafik açılır.' },
  { target: 'tab.learn', body: 'Borsayı temelden anlatan kısa dersler. Her derste uygulama içinde yapılacak bir görev bulunur.' },
  { target: 'tab.orders', body: 'Verdiğiniz emirler, bekleyen emirleriniz ve geçmiş işlemleriniz bu bölümde yer alır.' },
  { target: 'bell', body: 'Emirleriniz gerçekleştiğinde bu bölümden bilgilendirilirsiniz.' },
];
