export interface Card {
  title: string;
  body: string;
}

export interface QuizQuestion {
  question: string;
  options: string[];
  correct: number;
  explanation: string;
}

export type TaskType =
  | 'WATCH_ADD'
  | 'VIEW_DETAIL'
  | 'ORDER_FILLED'
  | 'ORDER_PLACED'
  | 'ORDER_CANCELLED'
  | 'BUY_MORE'
  | 'PARTIAL_SELL'
  | 'DIVERSIFY';

export interface TaskParams {
  side?: 'BUY' | 'SELL';
  orderType?: 'MARKET' | 'LIMIT';
}

export interface Task {
  type: TaskType;
  description: string;
  target: string;
  params?: TaskParams;
}

export interface Lesson {
  id: string;
  code: string;
  title: string;
  goal: string;
  duration: number;
  cards: Card[];
  quiz: QuizQuestion[];
  task?: Task;
}

export interface Level {
  n: number;
  id: string;
  title: string;
  sub: string;
  soon: boolean;
  lessons: Lesson[];
}

const LEVEL1: Lesson[] = [
  {
    id: 'l-1-1',
    code: '1.1',
    title: 'Borsa ve hisse',
    goal: 'Hissenin bir şirketin küçük bir parçası olduğunu ve fiyatın neden değiştiğini anlamak.',
    duration: 2,
    cards: [
      { title: 'Hisse nedir?', body: 'Bir şirket kendini parçalara böler. Her parçaya hisse denir. Bir hisse aldığında o şirketin çok küçük bir ortağı olursun.' },
      { title: 'Borsa nedir?', body: 'Hisselerin alınıp satıldığı düzenli pazar. Alıcılar ve satıcılar burada buluşur, işlemler kurallara göre yapılır.' },
      { title: 'Fiyat neden değişir?', body: 'Bir hisseyi almak isteyenler satmak isteyenlerden fazlaysa fiyat yükselir, azsa düşer. Şirketin haberleri, sonuçları ve genel ekonomi bu dengeyi etkiler.' },
      { title: 'Bu uygulamada.', body: 'ABD borsalarında işlem gören gerçek hisseleri görürsün. Fiyatlar gerçek, para sanal.' },
    ],
    quiz: [
      { question: 'Bir hisse aldığında neye sahip olursun?', options: ['Şirketin küçük bir parçasına', 'Şirkete verilmiş bir borca', 'Şirketin ürünlerinden indirime'], correct: 0, explanation: 'Hisse ortaklık payıdır; borç veren tahvil sahibidir.' },
      { question: 'Alıcılar satıcılardan çoksa fiyat genelde ne olur?', options: ['Yükselir', 'Düşer', 'Değişmez'], correct: 0, explanation: 'Talep arzdan fazlaysa fiyat yükselir.' },
    ],
    task: { type: 'WATCH_ADD', description: "Keşfet'ten ilgini çeken bir hisseyi bul ve ★ ile takip listene ekle.", target: 'discover' },
  },
  {
    id: 'l-1-2',
    code: '1.2',
    title: 'Fiyat nasıl oluşur',
    goal: 'Son işlem fiyatı, alış-satış farkı ve fiyatın bir "anlaşma" olduğu fikri.',
    duration: 3,
    cards: [
      { title: 'Fiyat bir anlaşmadır.', body: 'Ekranda gördüğün fiyat, en son gerçekleşen işlemin fiyatıdır: bir alıcı ile bir satıcı bu fiyatta anlaştı.' },
      { title: 'Alış ve satış teklifleri.', body: 'Her an birileri "şu fiyattan alırım", birileri "şu fiyattan satarım" der. En yüksek alış teklifi ile en düşük satış teklifi arasındaki farka makas (spread) denir.' },
      { title: 'Makas neden önemli?', body: 'Hemen almak istersen satıcının istediği fiyatı, hemen satmak istersen alıcının verdiği fiyatı kabul edersin. Az işlem gören hisselerde makas genişler.' },
      { title: 'Grafik bu anlaşmaların geçmişidir.', body: 'Hisse detayındaki grafik, zaman içindeki işlem fiyatlarını gösterir.' },
    ],
    quiz: [
      { question: 'Ekranda gördüğün fiyat neyi gösterir?', options: ['En son gerçekleşen işlemin fiyatını', 'Şirketin gerçek değerini', 'Yarınki fiyatı'], correct: 0, explanation: 'Gördüğün fiyat son işlem fiyatıdır.' },
      { question: 'Makas (spread) nedir?', options: ['En yüksek alış teklifi ile en düşük satış teklifi arasındaki fark', 'Komisyon oranı', 'Günlük fiyat değişimi'], correct: 0, explanation: 'Makas, en iyi alış ve en iyi satış teklifi arasındaki farktır.' },
    ],
    task: { type: 'VIEW_DETAIL', description: 'Takip listendeki hissenin detayını aç ve grafiğine bak.', target: 'watchlist' },
  },
  {
    id: 'l-1-3',
    code: '1.3',
    title: 'Sanal hesabın ve piyasa saatleri',
    goal: 'Uygulamanın kurallarını bilmek: sanal bakiye, fiyatların kaynağı, seans saatleri.',
    duration: 2,
    cards: [
      { title: 'Sanal hesabın.', body: 'Hesabın sanal bir bakiyeyle açılır. Bu parayla gerçek fiyatlardan hisse alıp satabilirsin. Kazanç da kayıp da sanal.' },
      { title: 'Fiyatlar nereden geliyor?', body: "ABD'de birçok borsa var. Bu uygulamadaki fiyatlar bunlardan biri olan IEX'teki işlemlerden anlık gelir. Bu yüzden başka bir uygulamada gördüğün fiyattan küçük farklar olabilir." },
      { title: 'Piyasa her zaman açık değil.', body: 'ABD borsaları hafta içi New York saatiyle 09:30-16:00 arası açıktır. Türkiye saatiyle bu yaklaşık 16:30-23:00 (Mart-Kasım), 17:30-00:00 (Kasım-Mart) eder.' },
      { title: 'Kapalıyken emir.', body: 'Piyasa kapalıyken verdiğin emir bekler ve seans açılınca işleme girer.' },
    ],
    quiz: [
      { question: 'ABD piyasası Türkiye saatiyle yaz aylarında yaklaşık ne zaman açık?', options: ['16:30-23:00', '09:00-18:00', '7/24'], correct: 0, explanation: 'Yaz saatinde yaklaşık 16:30-23:00 arası.' },
      { question: 'Piyasa kapalıyken market emir verirsen ne olur?', options: ['Seans açılınca işleme girer', 'Hemen gerçekleşir', 'Reddedilir'], correct: 0, explanation: 'Emir bekler, seans açılınca işleme girer.' },
    ],
  },
  {
    id: 'l-1-4',
    code: '1.4',
    title: 'Market emir',
    goal: 'Market emrin hızlı ama fiyat garantisiz olduğunu anlamak.',
    duration: 3,
    cards: [
      { title: 'Market emir.', body: '"Şu an ne fiyat varsa ondan al (veya sat)." En hızlı emir tipidir.' },
      { title: 'Fiyat garantisi yok.', body: 'Market emir gördüğün fiyattan değil, emrin işleme girdiği andaki fiyattan gerçekleşir. Aradaki farka kayma (slippage) denir.' },
      { title: 'Bu uygulamada.', body: 'Market emrin o anki son fiyattan hemen gerçekleşir. Hisse az işlem görüyorsa ve son fiyat eskiyse, bir sonraki işlemi bekler.' },
      { title: 'Ne zaman kullanılır?', body: 'Fiyattan çok işlemin hemen olması önemliyse. Hızlı hareket eden veya az işlem gören hisselerde kayma büyüyebilir.' },
    ],
    quiz: [
      { question: 'Market emrin temel avantajı nedir?', options: ['Hızlı gerçekleşmesi', 'Fiyat garantisi', 'Komisyonsuz olması'], correct: 0, explanation: 'Market emir o anki fiyattan hemen gerçekleşir; fiyat garantisi yoktur ve komisyon her emir tipinde alınır.' },
      { question: 'Kayma (slippage) nedir?', options: ['Gördüğün fiyat ile gerçekleşen fiyat arasındaki fark', 'Komisyon', 'Makas'], correct: 0, explanation: 'Kayma, beklenen fiyat ile gerçekleşen fiyat arasındaki farktır.' },
    ],
    task: { type: 'ORDER_FILLED', description: 'Takip listendeki bir hisseden 1 adet market alış emri ver.', target: 'watchlist', params: { side: 'BUY', orderType: 'MARKET' } },
  },
  {
    id: 'l-1-5',
    code: '1.5',
    title: 'Limit emir, Gün ve GTC',
    goal: 'Limit emrin fiyat kontrolü sağladığını ama gerçekleşme garantisi olmadığını anlamak.',
    duration: 3,
    cards: [
      { title: 'Limit emir.', body: '"Bu fiyattan veya daha iyisinden al (veya sat)." Fiyatı sen belirlersin.' },
      { title: 'Alışta ve satışta.', body: 'Limit alış, belirlediğin fiyatta veya altında gerçekleşir. Limit satış, belirlediğin fiyatta veya üstünde.' },
      { title: 'Gerçekleşmeyebilir.', body: 'Fiyat limitine hiç ulaşmazsa emrin bekler. Fiyat kontrolünün bedeli budur.' },
      { title: 'Gün ve GTC.', body: 'Gün emri seans sonunda iptal olur. GTC ("iptal edilene kadar geçerli") sen iptal edene kadar bekler.' },
      { title: 'Bekleyen emirler.', body: 'Limit emirlerin Emirler sekmesinde "Bekleyen" altında görünür. Oradan iptal edebilirsin.' },
    ],
    quiz: [
      { question: 'Limit alış emrin hangi fiyatlarda gerçekleşebilir?', options: ['Belirlediğin fiyatta veya altında', 'Sadece tam belirlediğin fiyatta', 'Belirlediğin fiyatta veya üstünde'], correct: 0, explanation: 'Limit alış, belirlediğin fiyatta veya daha düşükte gerçekleşir.' },
      { question: 'Gün emri seans sonunda gerçekleşmediyse ne olur?', options: ['İptal olur', 'Ertesi gün devam eder', 'Market emre dönüşür'], correct: 0, explanation: 'Gün emri seans sonunda iptal edilir.' },
    ],
    task: { type: 'ORDER_PLACED', description: 'Güncel fiyatın biraz altına bir limit alış emri ver.', target: 'watchlist', params: { side: 'BUY', orderType: 'LIMIT' } },
  },
  {
    id: 'l-1-6',
    code: '1.6',
    title: 'Komisyon ve işlem maliyeti',
    goal: 'Her işlemin bir maliyeti olduğunu ve sık işlemin bu maliyeti büyüttüğünü görmek.',
    duration: 2,
    cards: [
      { title: 'Komisyon.', body: "Aracı kurumlar her işlemden bir ücret alır. Bu uygulamada komisyon işlem tutarının %0,04'ü. Gerçek kurumlarda oranlar farklıdır." },
      { title: 'Örnek.', body: "$1.000'lık bir alışta komisyon $0,40. Aynı hisseyi satınca bir komisyon daha ödersin." },
      { title: 'Küçük ama birikir.', body: 'Günde onlarca al-sat yapan biri, fiyat hiç değişmese bile her işlemde komisyon öder.' },
      { title: 'Toplam maliyet.', body: 'Emir ekranındaki "Toplam ödenecek" alışta tutar + komisyon, "Tahmini net gelir" satışta tutar − komisyondur.' },
    ],
    quiz: [
      { question: "$2.000'lık alışta %0,04 komisyon ne kadar?", options: ['$0,80', '$8', '$0,08'], correct: 0, explanation: '2000 × 0,0004 = 0,80.' },
      { question: 'Bir hisseyi alıp aynı fiyattan satarsan sonuç ne olur?', options: ['İki komisyon kadar zarar', 'Başa baş', 'Küçük kâr'], correct: 0, explanation: 'Alışta ve satışta birer komisyon ödersin.' },
    ],
  },
];

export const LEVELS: Level[] = [
  { n: 1, id: 'lvl-1', title: 'Temeller', sub: 'Hisse, fiyat, emir tipleri', soon: false, lessons: LEVEL1 },
  { n: 2, id: 'lvl-2', title: 'Portföy', sub: 'Ortalama maliyet, K/Z, çeşitlendirme', soon: true, lessons: [] },
  { n: 3, id: 'lvl-3', title: 'Grafikler', sub: 'Mum, zaman dilimi, trend', soon: true, lessons: [] },
  { n: 4, id: 'lvl-4', title: 'Sağlıklı davranış', sub: 'Sabır, aşırı işlem, risk', soon: true, lessons: [] },
];

export const LESSON_BY_ID = new Map<string, { level: Level; lesson: Lesson }>();
for (const level of LEVELS) {
  for (const lesson of level.lessons) {
    LESSON_BY_ID.set(lesson.id, { level, lesson });
  }
}

export const LESSON_ORDER: string[] = LEVELS.flatMap((l) => l.lessons.map((x) => x.id));
