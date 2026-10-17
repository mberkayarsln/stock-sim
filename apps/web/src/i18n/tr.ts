export const tr = {
  meta: {
    title: 'Gerçek piyasa, sanal para',
    description: '$100.000 sanal bakiyeyle ABD hisseleri, ETF’ler ve opsiyonlarda gerçek zamanlı fiyatlarla işlem yapın, haftalık sıralamada yarışın, borsayı 16 seviyelik derslerle öğrenin.',
  },
  nav: { features: 'Özellikler', pro: 'Pro', learn: 'Eğitim', faq: 'SSS', cta: 'Uygulamayı indir', menu: 'Menü', home: 'Ana sayfa' },
  badges: [{ aria: 'App Store’dan indirin' }],
  footer: {
    links: { privacy: 'Gizlilik politikası', terms: 'Kullanım koşulları', support: 'Destek', deleteAccount: 'Hesap silme' },
    note: (name: string) => `${name} bir simülasyondur. Gerçek para veya gerçek hisse işlemi yoktur; içerikler yatırım tavsiyesi değildir. Hisse fiyatları IEX borsasından, opsiyon fiyatları tahmini (indicative) akıştan alınır.`,
    language: 'Dil',
  },
  shots: {
    s01: 'Ana sayfa',
    s02: 'Hisse detayı',
    s03: 'Canlı grafik',
    s04: 'Emir ekranı',
    s08: 'Keşfet ve takip',
    s09: 'Fiyat alarmı',
    s10: 'Öğren · seviyeler',
    s11: 'Ders',
    s12: 'Ders görevi',
    s13: 'Görev rehberi',
    s14: 'Bildirimler',
    s15: 'Opsiyon zinciri',
    s16: 'Kontrat detayı',
    s17: 'Haftalık sıralama',
    s18: 'Stock Sim Pro',
  },
  home: {
    hero: {
      title: 'Gerçek piyasa. Sanal para.',
      sub: '$100.000 sanal bakiyeyle ABD hisseleri, ETF’ler ve opsiyonlarda gerçek zamanlı fiyatlarla işlem yapın, haftalık sıralamada yarışın ve borsayı adım adım öğrenin.',
      meta: 'iPhone için · Türkçe ve İngilizce',
    },
    steps: {
      title: 'Üç adımda başlayın.',
      items: [
        { title: 'Hemen başlayın', body: 'Hesap açmadan misafir olarak başlayın ya da Apple, Google veya e-postayla kaydolun. $100.000 sanal bakiye hazır.' },
        { title: 'Keşfedin, alın ve satın', body: 'ABD hisse ve ETF’lerini canlı fiyatlarla inceleyin, market veya limit emir verin, isterseniz opsiyon alın.' },
        { title: 'Yarışın ve öğrenin', body: 'Kâr ve zararınızı izleyin, haftalık sıralamada yerinizi görün, Öğren sekmesindeki derslerle bir sonraki adımı atın.' },
      ],
    },
    feats: {
      title: 'Bir yatırım uygulamasının araçları, gerçek para olmadan.',
      items: [
        {
          title: 'Gerçek zamanlı veri ve canlı grafik',
          body: 'Fiyatlar ABD’deki IEX borsasında gerçekleşen işlemlerden anlık gelir; grafik yeni işlemlerle birlikte akar. Parmağınızı basılı tutarak herhangi bir anın tarihini ve fiyatını görün.',
          points: [['Kaynak', 'IEX borsası, anlık'], ['Zaman aralıkları', '1G, 1H, 1A, 3A, 1Y, 5Y'], ['Kapsam', 'ABD hisse senetleri ve ETF’ler']],
        },
        {
          title: 'Market ve limit emir',
          body: 'Hemen gerçekleşmesini istediğinizde market, fiyatı siz belirlemek istediğinizde limit emir verin. Limit emirler fiyat geldiği anda gerçekleşir; gerçek piyasadaki gibi her işlemin bir maliyeti var.',
          points: [['Emir türleri', 'Market, limit'], ['Geçerlilik', 'Günlük veya iptal edilene kadar'], ['Komisyon', 'Her işlemde %0,04 (sanal)']],
        },
        {
          title: 'Opsiyon işlemleri',
          body: 'ABD hisse ve ETF’lerinin call ve put opsiyonlarını alın, istediğiniz zaman satarak kapatın. Opsiyon zinciri, başabaş fiyatı, en fazla kayıp ve greek’ler her adımda önünüzde; vadesi gelen kontratlar otomatik kapanır.',
          points: [['Kontratlar', 'Call ve put, 1 kontrat = 100 hisse'], ['Fiyatlar', 'Canlı alış/satış, tahmini akış'], ['Komisyon', 'Kontrat başına $0,65 (sanal)']],
        },
        {
          title: 'Portföy ve kâr/zarar',
          body: 'Her pozisyon için adet, ortalama maliyet ve kâr/zararı hem tutar hem yüzde olarak görün. Hesap değerinizin değişimini başlangıçtan, bugünden, bu haftadan veya bu aydan beri izleyin.',
          points: [['Pozisyon', 'Hisse, ETF ve opsiyon'], ['Değişim', 'Başlangıç, bugün, bu hafta, bu ay']],
        },
        {
          title: 'Haftalık sıralama',
          body: 'Her hafta herkes aynı çizgiden başlar. Getirinize göre sıralanın, takma adınızı ve avatarınızı seçin; sıralama piyasa açıkken her dakika yenilenir. İsterseniz sıralamada görünmemeyi seçebilirsiniz.',
          points: [['Dönemler', 'Haftalık, aylık, yıllık'], ['Yenilenme', 'Seans içinde dakikada bir']],
        },
        {
          title: 'Takip listesi ve fiyat alarmları',
          body: 'Keşfet’te bir hisseyi tek dokunuşla takibe alın. Belirlediğiniz fiyata gelindiğinde ya da emriniz gerçekleştiğinde anlık bildirim alın.',
          points: [['Takip listesi', 'Keşfet’ten tek hareketle'], ['Bildirimler', 'Fiyat alarmı, emir gerçekleşmesi, vade sonu']],
        },
        {
          title: 'AI analizi',
          body: 'Hisse detayında, hissenin son dönemdeki hareketini birkaç cümleyle özetleyen kısa bir not ve konuyla ilgili bir ders önerisi. Bilgilendirme amaçlıdır; alım satım önerisi içermez.',
          points: [],
        },
      ] as { title: string; body: string; points: [string, string][] }[],
      notes: { holdings: 'varlıklar', insight: 'AI analizi' },
    },
    soon: { tag: 'Yakında', text: 'Borsa İstanbul (BIST) ve fonlar.' },
    pro: {
      title: 'Ücretsiz başlayın, Pro ile sınırları kaldırın.',
      sub: 'Temel simülasyon ve ilk beş seviye ücretsiz. Pro, opsiyonları, AI analizini, alarmları ve tüm dersleri sınırsız açar. Sıralamada avantaj sağlamaz; sanal para satılmaz.',
      free: {
        name: 'Ücretsiz',
        price: '₺0',
        items: ['Hisse ve ETF işlemleri', 'Haftalık sıralama', 'Günde 3 opsiyon alışı', 'Günde 3 AI analizi', 'En fazla 3 aktif fiyat alarmı', 'Seviye 1–5 dersler'],
      },
      plus: {
        name: 'Pro',
        monthly: '₺199,99 / ay',
        yearly: 'veya ₺1.679,99 / yıl · %30 tasarruf',
        trial: '7 gün ücretsiz deneyin',
        items: ['Sınırsız opsiyon işlemi', 'Sınırsız AI analizi', 'Sınırsız fiyat alarmı', 'Tüm dersler (seviye 1–16)', 'Portföyü sıfırla, $100.000 ile baştan başla'],
      },
      note: 'Abonelik App Store üzerinden satın alınır ve dönem bitiminden en az 24 saat önce iptal edilmezse otomatik yenilenir. Fiyatlar Türkiye içindir; diğer ülkelerde App Store’daki yerel fiyat geçerlidir.',
    },
    learn: {
      title: '16 seviye, 197 ders.',
      sub: 'Temellerden opsiyonlara, her biri birkaç dakikalık dersler. Bir seviyeyi bitirince sonraki açılır; günlük programla seri yapın, tamamladığınız dersleri istediğiniz zaman tekrar edin.',
      proNote: 'Seviye 1–5 ücretsiz, 6–16 Pro ile.',
      count: (n: number) => `${n} ders`,
      levels: [
        ['Borsaya giriş', 'Para, enflasyon, hisse, borsa, endeks'],
        ['İlk işlemler', 'Emir defteri, emir türleri, maliyetler'],
        ['Portföy temelleri', 'Maliyet, kâr/zarar, çeşitlendirme'],
        ['Piyasa yapısı ve araçlar', 'Endeks, ETF, sektör, kurumsal eylemler'],
        ['Grafik okuma', 'Mum, trend, destek-direnç, formasyon'],
        ['Teknik göstergeler', 'Ortalamalar, RSI, MACD, Bollinger'],
        ['Şirketi tanımak', 'İş modeli, finansal tablolar, marjlar'],
        ['Değerleme', 'Çarpanlar, DCF, içsel değer'],
        ['Makroekonomi', 'Faiz, enflasyon, döngüler, kur etkisi'],
        ['Hesaplı risk', 'Zarar kesme, pozisyon, risk/ödül'],
        ['Başlangıç stratejileri', 'Al-tut, düzenli alım, endeks, temettü'],
        ['Yatırım psikolojisi', 'Duygular, yanlılıklar, disiplin'],
        ['İleri stratejiler', 'Trend, momentum, swing, test, plan'],
        ['Diğer piyasalar', 'Tahvil, emtia, döviz, kripto, fon, BIST'],
        ['Kaldıraç ve türevler', 'Açığa satış, marjin, opsiyon, vadeli'],
        ['Gerçek paraya geçiş', 'Aracı kurum, vergi, güvenlik, plan'],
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
        { k: 'Sanal bakiye', v: '$100.000 sanal paradır; yatırılamaz, çekilemez, satın alınamaz. Hiçbir işlem gerçek bir aracı kurumda gerçekleşmez.' },
        { k: 'Verinin kaynağı', v: 'Hisse fiyatları ABD’deki IEX borsasından, opsiyon fiyatları tahmini (indicative) akıştan gelir. Konsolide piyasa fiyatlarından küçük farklar görebilirsiniz.' },
        { k: 'Adil sıralama', v: 'Pro yalnızca ek özellikler açar; daha iyi fiyat ya da ek sanal para vermez. Sıralamada herkes eşit şartlarda yarışır.' },
        { k: 'Hesabınız sizin', v: 'Hesabınızı ve tüm verilerinizi uygulamadan, Profil → Hesabı sil adımıyla istediğiniz zaman silebilirsiniz.' },
      ],
    },
    faqTitle: 'Sık sorulan sorular',
    faq: (email: string): [string, string][] => [
      ['Gerçek parayla mı işlem yapıyorum?', 'Hayır. Tüm işlemler sanal bakiyeyle yapılır; gerçek para yatırılmaz, gerçek hisse veya opsiyon alınıp satılmaz. Uygulamadaki içerikler yatırım tavsiyesi değildir.'],
      ['Hesap açmam gerekiyor mu?', 'Hayır. Misafir olarak hemen başlayabilirsiniz. Haftalık sıralamaya katılmak ve Pro’ya geçmek için Apple veya Google ile hesap oluşturmanız yeterli; portföyünüz ve ders ilerlemeniz hesabınıza taşınır.'],
      ['Fiyatlar gerçek mi, gecikmeli mi?', 'Hisse fiyatları gerçek ve anlıktır; ABD’deki IEX borsasında gerçekleşen işlemlerden gelir. Opsiyon fiyatları birkaç saniye gecikmeli tahmini fiyatlardır. Konsolide fiyat gösteren kaynaklarla küçük farklar olabilir.'],
      ['Hangi piyasalar var?', 'ABD hisse senetleri, ETF’ler ve bunların opsiyonları. Borsa İstanbul (BIST) ve fonlar yakında eklenecek.'],
      ['Pro ne kazandırıyor?', 'Sınırsız opsiyon işlemi, sınırsız AI analizi ve fiyat alarmı, seviye 6–16 dersleri ve portföyü sıfırlama. İlk 7 gün ücretsizdir; aboneliği App Store ayarlarından istediğiniz zaman iptal edebilirsiniz.'],
      ['Bakiyem biterse ne olur?', 'Nakit bakiyeniz bir emri karşılamaya yetmezse yeni alış emri veremezsiniz. Elinizdekileri satarak nakde dönebilir ya da Pro ile portföyünüzü sıfırlayıp $100.000 ile baştan başlayabilirsiniz.'],
      ['Hesabımı nasıl silerim?', `Uygulamada Profil → Hesabı sil adımını izleyin. Uygulamaya erişemiyorsanız ${email} adresine yazın; ayrıntılar Hesap silme sayfasında.`],
    ],
    cta: 'Borsayı gerçek para riske atmadan öğrenin.',
  },
  pages: {
    updated: 'Son güncelleme: 17 Ekim 2026',
    toc: 'İçindekiler',
    privacy: {
      title: 'Gizlilik politikası',
      intro: (name: string) => `Bu politika, ${name} uygulamasını ve bu web sitesini kullandığınızda hangi kişisel verileri işlediğimizi, bunları neden ve nasıl kullandığımızı ve 6698 sayılı KVKK ile GDPR kapsamındaki haklarınızı açıklar.`,
      sections: [
        ['Veri sorumlusu', [
          'Uygulamayı geliştiren ve işleten Mustafa Berkay Arslan veri sorumlusudur. Gizlilikle ilgili tüm sorularınız için support@stockmarketsimulator.app adresine yazabilirsiniz.',
        ]],
        ['Topladığımız veriler', [
          'Hesap verileri: e-posta adresi, giriş yöntemi (Apple, Google veya e-posta) ve isteğe bağlı olarak verdiğiniz ad, soyad, telefon ve doğum tarihi. Misafir olarak başladığınızda yalnızca anonim bir hesap kimliği oluşturulur.',
          'Uygulama verileri: takma ad ve avatar, sanal bakiye, pozisyonlar ve emir geçmişi, takip listesi, fiyat alarmları, ders ilerlemesi ve seri, bildirim tercihleri, sıralama sonuçları ve günlük kullanım sayaçları (ör. AI analizi hakkı).',
          'Cihaz verisi: anlık bildirim gönderebilmek için cihazınızın bildirim anahtarı.',
          'Abonelik verisi: Pro aboneliğinin durumu, deneme ve yenilenme tarihleri. Ödeme bilgileriniz Apple tarafından işlenir; kart bilgilerinize erişimimiz yoktur.',
          'Reklam veya izleme amaçlı veri toplamıyoruz; verilerinizi satmıyoruz.',
        ]],
        ['Verileri nasıl kullanıyoruz', [
          'Hesabınızı oluşturmak ve oturumunuzu açmak, sanal işlemlerinizi ve portföyünüzü yürütmek, dersler ve görevlerdeki ilerlemenizi saklamak, sıralamayı hesaplamak ve bildirim göndermek için.',
          'Pro aboneliğinizi doğrulamak ve özellik sınırlarını uygulamak için.',
          'Uygulamanın güvenliğini sağlamak ve kötüye kullanımı önlemek için. Hukuki dayanağımız sözleşmenin ifası, meşru menfaat ve gerektiğinde açık rızanızdır.',
        ]],
        ['Üçüncü taraf hizmetler', [
          'Supabase (kimlik doğrulama ve veritabanı), Render (sunucu barındırma, Almanya), Apple ve Google (giriş), Apple App Store ve RevenueCat (abonelik satın alma ve doğrulama), Expo (anlık bildirim gönderimi), Cloudflare (web sitesi ve e-posta yönlendirme).',
          'Alpaca (piyasa verisi) ve Google Gemini (AI analizi) ile kişisel veri paylaşılmaz; bu hizmetlere yalnızca hisse sembolleri ve piyasa verisi gönderilir.',
          'Bu hizmetlerin bir kısmı verileri Türkiye dışında işleyebilir. Yurt dışına aktarım, hizmetin sunulması için gerekli olduğu ölçüde ve sağlayıcıların koruma taahhütleriyle yapılır.',
        ]],
        ['Saklama süresi', [
          'Verilerinizi hesabınız var olduğu sürece saklarız. Hesabınızı sildiğinizde hesap ve uygulama verileriniz kalıcı olarak silinir. Abonelik kayıtları Apple ve RevenueCat tarafından kendi politikalarına göre saklanabilir.',
        ]],
        ['Haklarınız', [
          'Verilerinize erişme, düzeltilmesini veya silinmesini isteme, işlenmesine itiraz etme ve verilerinizin bir kopyasını isteme hakkınız vardır. Hesabınızı uygulamada Profil → Hesabı sil adımıyla kendiniz silebilirsiniz.',
          'Diğer talepleriniz için support@stockmarketsimulator.app adresine yazın; en geç 30 gün içinde yanıt veririz.',
        ]],
        ['Çocuklar', [
          'Uygulama 13 yaş altındaki çocuklara yönelik değildir ve bilerek bu yaş grubundan veri toplamayız.',
        ]],
        ['Değişiklikler', [
          'Bu politikayı güncellediğimizde bu sayfadaki tarihi değiştiririz; önemli değişiklikleri uygulama içinde de duyururuz.',
        ]],
      ] as [string, string[]][],
    },
    terms: {
      title: 'Kullanım koşulları',
      intro: (name: string) => `Bu koşullar, ${name} uygulamasını kullanımınızı düzenler. Uygulamayı kullanarak bu koşulları kabul etmiş olursunuz. App Store üzerinden indirilen uygulamalar için Apple’ın Standart Lisans Sözleşmesi (EULA) de geçerlidir.`,
      sections: [
        ['Hizmetin niteliği', [
          'Stock Sim bir eğitim ve simülasyon uygulamasıdır. Gerçek para, gerçek menkul kıymet veya türev işlemi, aracı kurum ya da yatırım danışmanlığı hizmeti sunmaz.',
        ]],
        ['Hesap', [
          'Misafir olarak veya Apple, Google ya da e-postayla hesap oluşturarak kullanabilirsiniz. Hesabınızın güvenliğinden siz sorumlusunuz. Misafir oturumunu kapatırsanız misafir verileriniz kaybolabilir.',
        ]],
        ['Sanal bakiye ve işlemler', [
          'Bakiye, pozisyonlar ve kâr/zarar tamamen sanaldır; gerçek bir değeri yoktur, nakde çevrilemez, devredilemez ve satın alınamaz.',
          'Emirler simülasyon kurallarına göre gerçekleşir ve gerçek piyasadaki sonuçlarla birebir aynı olmayabilir. Hataları düzeltmek veya kötüye kullanımı önlemek için sanal bakiyeleri ve işlemleri düzeltme hakkımız saklıdır.',
        ]],
        ['Pro aboneliği', [
          'Pro, aylık veya yıllık otomatik yenilenen bir aboneliktir ve App Store üzerinden satın alınır. Ücret, satın almayı onayladığınızda Apple hesabınızdan alınır.',
          'Abonelik, dönem bitiminden en az 24 saat önce iptal edilmezse aynı süre ve fiyatla otomatik yenilenir. Aboneliğinizi App Store hesap ayarlarından yönetebilir ve iptal edebilirsiniz.',
          'Ücretsiz deneme sunulduğunda, deneme süresinin kullanılmayan kısmı abonelik satın alındığında geçersiz olur. İade talepleri Apple’ın iade politikasına tabidir.',
        ]],
        ['Piyasa verisi', [
          'Hisse fiyatları IEX borsasından, opsiyon fiyatları tahmini akıştan alınır. Veriler gecikmeli, eksik veya hatalı olabilir ve konsolide piyasa fiyatlarından farklılık gösterebilir.',
        ]],
        ['Yatırım tavsiyesi değildir', [
          'Dersler, AI analizleri ve diğer içerikler yalnızca bilgilendirme amaçlıdır ve yatırım tavsiyesi değildir. Gerçek yatırım kararlarınızdan siz sorumlusunuz.',
        ]],
        ['Kabul edilebilir kullanım', [
          'Uygulamayı kötüye kullanmak, otomatik araçlarla erişmek, sıralamayı manipüle etmek veya başkalarını rahatsız eden takma adlar kullanmak yasaktır. Bu durumlarda hesabı askıya alabilir veya silebiliriz.',
        ]],
        ['Sorumluluğun sınırı', [
          'Uygulama “olduğu gibi” sunulur. Yasaların izin verdiği ölçüde, uygulamanın kullanımından veya verilerin doğruluğundan doğan zararlardan sorumlu değiliz.',
        ]],
        ['Değişiklikler ve uygulanacak hukuk', [
          'Bu koşulları güncelleyebiliriz; güncel sürüm bu sayfada yayımlanır. Bu koşullar Türkiye Cumhuriyeti hukukuna tabidir.',
        ]],
        ['İletişim', [
          'Sorularınız için support@stockmarketsimulator.app adresine yazabilirsiniz.',
        ]],
      ] as [string, string[]][],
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
        'Takip listesi ve fiyat alarmları',
        'Ders ilerlemesi, seri ve sıralama sonuçları',
        'Bildirimler, bildirim tercihleri ve cihaz kayıtları',
        'Apple ile giriş bağlantısı (Apple hesabınızdan da kaldırılır)',
      ],
      retention: 'Pro aboneliği hesap silinince otomatik iptal edilmez; aboneliğinizi App Store hesap ayarlarından ayrıca iptal edin. Satın alma kayıtları Apple ve RevenueCat tarafından kendi politikalarına göre saklanabilir.',
    },
  },
};

export type Messages = typeof tr;
