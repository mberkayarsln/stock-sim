export const tr = {
  meta: {
    title: 'Gerçek piyasa, sanal para',
    description: '$100.000 sanal bakiyeyle ABD hisselerinde gerçek zamanlı fiyatlarla işlem yapın, borsayı adım adım öğrenin.',
  },
  nav: { features: 'Özellikler', learn: 'Eğitim', faq: 'SSS', cta: 'Uygulamayı indir', menu: 'Menü', home: 'Ana sayfa' },
  badges: [
    { aria: 'App Store’dan indirin' },
    { aria: 'Google Play’den edinin' },
  ],
  footer: {
    links: { privacy: 'Gizlilik politikası', terms: 'Kullanım koşulları', support: 'Destek', deleteAccount: 'Hesap silme' },
    note: (name: string) => `${name} bir simülasyondur. Gerçek para veya gerçek hisse işlemi yoktur; içerikler yatırım tavsiyesi değildir. Fiyat verisi IEX borsasından alınır.`,
    language: 'Dil',
  },
  shots: {
    s01: 'Ana sayfa',
    s02: 'Hisse detayı',
    s03: 'Grafikte basılı tutma',
    s04: 'Emir ekranı · limit alış',
    s08: 'Keşfet · Takip et',
    s09: 'Fiyat uyarısı',
    s10: 'Öğren · seviyeler',
    s11: 'Ders sayfası',
    s12: 'Ders görevi',
    s13: 'Görev rehberi',
    s14: 'Bildirimler',
  },
  home: {
    hero: {
      title: 'Gerçek piyasa. Sanal para.',
      sub: '$100.000 sanal bakiyeyle ABD hisselerinde gerçek zamanlı fiyatlarla işlem yapın, borsayı adım adım öğrenin.',
      meta: 'iOS ve Android · Türkçe ve İngilizce',
    },
    steps: {
      title: 'Üç adımda başlayın.',
      items: [
        { title: 'Hesabınızı açın', body: 'Apple, Google veya e-postayla kaydolun. Hesabınızda $100.000 sanal bakiye hazır.' },
        { title: 'Keşfedin, alın ve satın', body: 'ABD hisse ve ETF’lerini gerçek zamanlı fiyatlarla inceleyin; market veya limit emir verin.' },
        { title: 'Takip edin ve öğrenin', body: 'Portföyünüzün kâr ve zararını izleyin, Öğren sekmesindeki derslerle bir sonraki adımı atın.' },
      ],
    },
    feats: {
      title: 'Bir yatırım uygulamasının araçları, gerçek para olmadan.',
      items: [
        {
          title: 'Gerçek zamanlı veri',
          body: 'Fiyatlar ABD’deki IEX borsasında gerçekleşen işlemlerden anlık gelir. Grafikte parmağınızı basılı tutarak herhangi bir anın tarihini ve fiyatını görün.',
          points: [['Kaynak', 'IEX borsası'], ['Zaman aralıkları', '1G, 1H, 1A, 3A, 1Y ve daha uzun'], ['Kapsam', 'ABD hisse senetleri ve ETF’ler']],
        },
        {
          title: 'Market ve limit emir',
          body: 'Hemen gerçekleşmesini istediğinizde market, fiyatı siz belirlemek istediğinizde limit emir verin. Gerçek piyasadaki gibi her işlemin bir maliyeti var.',
          points: [['Emir türleri', 'Market, limit'], ['Geçerlilik', 'Günlük veya iptal edilene kadar'], ['Komisyon', 'Her işlemde %0,04 (sanal)']],
        },
        {
          title: 'Portföy ve kâr/zarar',
          body: 'Her pozisyon için adet, ortalama maliyet ve kâr/zararı hem tutar hem yüzde olarak görün. Toplam hesap değeriniz tek bakışta.',
          points: [['Pozisyon', 'Adet ve ortalama maliyet'], ['Kâr/zarar', 'Tutar ve yüzde, + ve − işaretiyle']],
        },
        {
          title: 'Takip listesi ve fiyat uyarıları',
          body: 'Keşfet’te bir satırı kaydırarak hisseyi takibe alın. Belirlediğiniz fiyata gelindiğinde ya da emriniz gerçekleştiğinde anlık bildirim alın.',
          points: [['Takip listesi', 'Keşfet’ten tek hareketle'], ['Bildirimler', 'Fiyat uyarısı, emir gerçekleşmesi']],
        },
        {
          title: 'Yapay zekâ destekli piyasa özeti',
          body: 'Hisse detayında, hissenin son dönemdeki hareketini birkaç cümleyle özetleyen kısa bir not. Bilgilendirme amaçlıdır; alım satım önerisi içermez.',
          points: [],
        },
      ] as { title: string; body: string; points: [string, string][] }[],
      notes: { holdings: 'varlıklar', insight: 'yapay zekâ kartı' },
    },
    soon: { tag: 'Yakında', text: 'Borsa İstanbul (BIST) ve fonlar.' },
    learn: {
      title: '8 seviye, 57 ders.',
      sub: 'Temellerden psikolojiye, her biri birkaç dakikalık dersler. Bir seviyeyi bitirince sonraki açılır; tamamladığınız dersleri istediğiniz zaman tekrar edebilirsiniz.',
      count: (n: number) => `${n} ders`,
      levels: [
        ['Temeller', 'Borsa, hisse, emir türleri, komisyon'],
        ['Portföy', 'Pozisyon, ortalama maliyet, çeşitlendirme'],
        ['Grafik ve teknik analiz', 'Mum grafikleri, trend, destek ve direnç, hacim'],
        ['Temel analiz', 'İş modeli, gelir ve kâr, değerleme'],
        ['Piyasa yapısı ve araçlar', 'Endeks, ETF, halka arz'],
        ['Makro ekonomi', 'Faiz, enflasyon, merkez bankaları, döngüler'],
        ['Risk ve strateji', 'Pozisyon büyüklüğü, zarar kes, uzun vade'],
        ['Psikoloji ve ileri konular', 'FOMO, panik satış, sürü davranışı'],
      ] as [string, string][],
    },
    task: {
      title: 'Okuduğunuzu uygulamada yapın.',
      body: 'Bazı dersler bir görevle biter. Görev rehberi sizi ilgili ekrana götürür ve dokunacağınız adımı vurgular; görev, olay gerçekleştiğinde kendiliğinden tamamlanır.',
      steps: ['Takip listenize bir hisse ekleyin', 'İlk limit alış emrinizi verin', 'Portföyünüzü farklı hisselerle çeşitlendirin'],
    },
    trust: {
      title: 'Gerçek para yok. Yatırım tavsiyesi değildir.',
      sub: (name: string) => `${name} bir öğrenme ortamıdır. Neyi yapıp neyi yapmadığını açıkça söylüyoruz.`,
      items: [
        { k: 'Sanal bakiye', v: '$100.000 sanal paradır; yatırılamaz, çekilemez. Hiçbir işlem gerçek bir aracı kurumda gerçekleşmez.' },
        { k: 'Verinin kaynağı', v: 'Fiyatlar ABD’deki IEX borsasından gelir. Bu, tüm piyasanın konsolide fiyatı değildir; başka kaynaklarla küçük farklar görebilirsiniz.' },
        { k: 'Hesabınız sizin', v: 'Hesabınızı ve tüm verilerinizi uygulamadan, Profil → Hesabı sil adımıyla istediğiniz zaman silebilirsiniz.' },
        { k: 'Yapay zekâ özeti', v: 'Özetler bilgilendirme amaçlıdır; alım ya da satım önerisi değildir.' },
      ],
    },
    faqTitle: 'Sık sorulan sorular',
    faq: (email: string): [string, string][] => [
      ['Gerçek parayla mı işlem yapıyorum?', 'Hayır. Tüm işlemler sanal bakiyeyle yapılır; gerçek para yatırılmaz, gerçek hisse alınıp satılmaz. Uygulamadaki içerikler yatırım tavsiyesi değildir.'],
      ['Fiyatlar gerçek mi, gecikmeli mi?', 'Fiyatlar gerçek ve anlıktır; ABD’deki IEX borsasında gerçekleşen işlemlerden gelir. IEX, piyasanın yalnızca bir bölümüdür; bu yüzden konsolide fiyat gösteren kaynaklarla küçük farklar olabilir.'],
      ['Hangi piyasalar var?', 'Şu an ABD hisse senetleri ve ETF’ler. Borsa İstanbul (BIST) ve fonlar yakında eklenecek.'],
      ['Bakiyem biterse ne olur?', 'Nakit bakiyeniz bir emri karşılamaya yetmezse yeni alış emri veremezsiniz. Elinizdeki hisseleri satarak nakde dönebilirsiniz.'],
      ['Hesabımı nasıl silerim?', `Uygulamada Profil → Hesabı sil adımını izleyin. Uygulamaya erişemiyorsanız ${email} adresine yazın; ayrıntılar Hesap silme sayfasında.`],
      ['Verilerim nasıl korunuyor?', 'Hesabınıza Apple, Google veya e-postayla giriş yaparsınız; isterseniz uygulamayı Face ID ile kilitleyebilirsiniz. Hangi verileri neden topladığımızı Gizlilik politikasında açıklıyoruz.'],
    ],
    cta: 'Borsayı gerçek para riske atmadan öğrenin.',
  },
  pages: {
    updated: 'Son güncelleme: 1 Ekim 2026',
    toc: 'İçindekiler',
    placeholder: [
      '[Yer tutucu paragraf] Bu bölümün nihai metni hukuk danışmanınızla birlikte hazırlanacaktır.',
      '[Yer tutucu paragraf] Gerektiğinde maddeler, tanımlar ve bağlantılar bu gövde stilinde yer alır.',
    ],
    privacy: {
      title: 'Gizlilik politikası',
      intro: (name: string) => `[Yer tutucu metin] Bu politika, ${name} uygulamasını ve bu web sitesini kullandığınızda hangi kişisel verileri topladığımızı, bunları nasıl kullandığımızı ve haklarınızı açıklar.`,
      sections: [['Kapsam', 1], ['Topladığımız veriler', 2], ['Verileri nasıl kullanıyoruz', 2], ['Üçüncü taraf hizmetler', 1], ['Saklama süresi', 1], ['Haklarınız', 2], ['İletişim', 1]] as [string, number][],
    },
    terms: {
      title: 'Kullanım koşulları',
      intro: (name: string) => `[Yer tutucu metin] Bu koşullar, ${name} uygulamasını kullanımınızı düzenler. Uygulamayı kullanarak bu koşulları kabul etmiş olursunuz.`,
      sections: [['Hizmetin niteliği', 2], ['Hesap', 1], ['Sanal bakiye ve işlemler', 2], ['Piyasa verisi', 1], ['Yatırım tavsiyesi değildir', 1], ['Sorumluluğun sınırı', 1], ['Değişiklikler', 1], ['İletişim', 1]] as [string, number][],
    },
    support: {
      title: 'Destek',
      lead: 'Bir sorun mu yaşıyorsunuz ya da bir sorunuz mu var? Bize e-postayla yazın.',
      emailLabel: 'E-posta',
      emailHint: 'Yazarken uygulamada kullandığınız e-posta adresini ve cihazınızı (ör. iPhone 15, iOS 18) belirtirseniz daha hızlı yardımcı olabiliriz.',
      faqTitle: 'Sık sorulan sorular',
    },
    deleteAccount: {
      title: 'Hesabınızı silin',
      lead: (name: string) => `${name} hesabınızı ve ona bağlı tüm verileri istediğiniz zaman silebilirsiniz. Silme işlemi geri alınamaz.`,
      inAppTitle: 'Uygulamadan',
      steps: [
        'Uygulamayı açın ve Profil sekmesine gidin.',
        'En alttaki Hesabı sil’e dokunun.',
        'Kalıcı olarak sil ile onaylayın. Apple ile giriş yaptıysanız Apple kimliğinizi bir kez daha doğrulamanız istenir.',
        'Hesabınız ve verileriniz silinir, oturumunuz kapatılır.',
      ],
      noAccessTitle: 'Uygulamaya erişemiyorsanız',
      noAccess: 'Hesabınızda kayıtlı e-posta adresinden, konu satırına “Hesap silme” yazarak şu adrese yazın:',
      noAccessAfter: 'Apple veya Google ile giriş yaptıysanız bu hesapla ilişkili e-posta adresini belirtin. Kimliğinizi doğruladıktan sonra hesabınızı siler ve size e-postayla bildiririz.',
      dataTitle: 'Silinen veriler',
      data: [
        'Hesap bilgileri: ad, soyad, e-posta adresi, giriş yöntemi',
        'Sanal bakiye, portföy, pozisyonlar ve emir geçmişi',
        'Takip listesi ve fiyat uyarıları',
        'Ders ilerlemesi ve seri',
        'Bildirimler, bildirim tercihleri ve cihaz kayıtları',
        'Apple ile giriş bağlantısı (Apple hesabınızdan da kaldırılır)',
      ],
      retention: '[Yer tutucu: yasal saklama yükümlülüğü olan kayıtlar varsa hangileri ve ne kadar süre saklandığı burada belirtilir.]',
    },
  },
};

export type Messages = typeof tr;
