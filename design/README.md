# Handoff: Borsa Simülasyon — Mobil (React Native)

## Overview
Sanal parayla gerçek BIST verisi üzerinde işlem yapılan borsa simülasyon uygulaması. 13 ekran: Giriş, Ana sayfa, Bildirimler, Takip ettiklerim, Keşfet, Arama, Hisse detay, Emir, Emirler, Profil, Kişisel bilgiler, Şifre ve güvenlik, Ayarlar. Açık + koyu tema.

Alt tab bar 4 sekme: **Ana sayfa · Keşfet · Emirler · Profil**. Ayrı Portföy ekranı ve ayrı "Sembol ekle" ekranı **yoktur** (varlıklar Ana sayfada; takip listesine ekleme Hisse detay'daki ★ ile).

Akışların ayrıntısı: `FLOWS.md`. Tasarım ilkeleri: `DESIGN_SYSTEM.md`.

## About the Design Files
`Borsa Simulasyon.dc.html` bir **HTML tasarım referansıdır** (tarayıcıda açılır; aynı klasördeki `support.js` gerekli). Tüm ekranlar yan yana, üstte açık tema, altta koyu tema. Üretim kodu değildir — hedef kod tabanında (React Native) mevcut desenlerle yeniden oluşturulmalıdır. Bu README ile `DESIGN_SYSTEM.md` çelişirse README ve HTML'deki gerçek değerler geçerlidir.

## Fidelity
**High-fidelity.** Renkler, tipografi, spacing ve etkileşimler nihai. Piksel düzeyinde uygulanmalı.

## Global
- Ekran: 390×844 (iPhone 14/15). Status bar 47px.
- Alt tab bar: 78px, üstte 1px border, padding-top 8, 4 eşit kolon; ikon 20px + etiket 11/500, gap 4. Aktif = brand, pasif = muted. Sekmeler: Ana sayfa (ev), Keşfet (büyüteç), Emirler (belge), Profil (kişi). Bildirimler, Takip ettiklerim ve Hisse detay'da Ana sayfa aktif kalır (stack içinde). Kişisel bilgiler, Şifre ve güvenlik ve Ayarlar'da tab bar yok.
- Font: Inter 400/500/600. **Tüm sayılar `fontVariant: ['tabular-nums']`.**
- Para formatı `tr-TR`: `₺312,50`, `₺100.000,00`. İşaretli: `+₺1.250,00`, `−₺42,10` (U+2212), yüzde `+%1,38`. Sıfır → işaretsiz, muted.
- **Yön okları (▲▼) kullanılmaz** — yön yalnızca +/− ve renkle.
- Kâr/zarar renkleri yalnızca PnL/değişim değerlerinde. Al/Sat butonlarında **asla** yeşil/kırmızı yok.
- Min dokunma alanı 44px. Reduced motion → fiyat flash'ı kapalı.
- Liste satırı standardı: padding 10/16, alt 1px border; sol sembol 15/600 + alt satır 13 muted (ellipsis); sağ fiyat/değer 15/500 + değişim 13/500 renkli, sağa hizalı.
- Canlı tick: fiyat değişince satır arkası upFlash/downFlash, ~450ms sonra kaybolur (300ms bg transition).

## Design Tokens
| Token | Açık | Koyu |
|---|---|---|
| bg | #FFFFFF | #0D1017 |
| surface | #F7F8FA | #161B24 |
| raised (seçili segment) | #FFFFFF | #252C38 |
| border | #E6E8EC | #252C38 |
| text | #0D1421 | #EDEFF2 |
| muted | #5B6472 | #8A94A6 |
| up | #16C784 | #1FD190 |
| down | #EA3943 | #F2545D |
| brand | #00C4A7 | #00C4A7 |
| brandText | #00A38C | #00C4A7 |
| brandSubtle | rgba(0,196,167,.12) | aynı |
| upFlash | rgba(22,199,132,.22) | rgba(31,209,144,.22) |
| downFlash | rgba(234,57,67,.18) | rgba(242,84,93,.22) |

- Tipografi (px/weight): Hero 40/600 (ls −0.02em) · Display 32/600 · Large title 28/600 · Title 24/600 (ls −0.01em) · Section 20/600 · Emphasis 17/600 · Body 15/400–500 · Caption 13 · Micro 11.
- Spacing: 4/8/12/16/24/32. Ekran yatay padding 16 (Giriş 24).
- Radius: küçük 8 · input/buton/segment kabı 12 · kart 16 · segment içi 7–9 · avatar/logo daire.
- Seçili segment gölgesi — açık: `0 1px 3px rgba(13,20,33,.12)`; koyu: `0 1px 2px rgba(0,0,0,.5)`.
- Segment kabı: surface bg, padding 3, gap 2; seçili = raised bg + gölge + text; pasif = şeffaf + muted.

## Screens

### 1. Giriş
- Logo placeholder (28px brand kare, radius 8) + "Borsa Sim" 17/600.
- Başlık "Sanal parayla, gerçek piyasada." 32/600; alt metin 15 muted.
- "Apple ile devam et" (text renk dolgu, bg renk metin) ve "Google ile devam et" (outline) — 52px, radius 12. Resmi marka logoları eklenmeli.
- Ayırıcı "veya e-posta ile".
- E-posta ve Şifre input (48px, radius 12, surface, 1px border; etiket 13 muted). Şifrede "Göster/Gizle" brandText butonu.
- "Şifremi unuttum" sağa hizalı link, "Giriş yap" brand dolgu buton, en altta "Hesabın yok mu? Kayıt ol".

### 2. Ana sayfa (sekme)
- Üst satır (padding 4/8/16): 32px daire avatar (brandSubtle, baş harfler "EY" 13/600 brandText) + "Merhaba, Ece" 17/600; sağda 44×44 bildirim zili, okunmamış için 7px brand nokta (1.5px bg renkli çerçeve).
- Bakiye bloğu (padding 20/16/16, gap 6): "Sanal hesap değeri" 13 muted → tutar 40/600 (ls −0.02em), **ondalık kısım muted** → "+₺x (+%y)" 13/500 renkli + "· Başlangıçtan beri" 13 muted.
- Para birimi satırları (dış padding 0/8, gap 2): TL / USD / EUR. Her biri 60px, radius 12, padding 0/8, gap 12: 36px daire rozet (₺ $ €, 15/600), kod 15/500 + alt satır 13 muted ("Türk lirası", "1 USD = ₺41,25", "1 EUR = ₺48,40"), sağda o para birimindeki bakiye 15/500. Seçili satır: surface bg, rozet brandSubtle + brandText; pasif: şeffaf, rozet surface + text. Dokununca büyük bakiye ve PnL o para birimine çevrilir.
- "Varlıklarım · {n}" 17/600 (padding 24/16/8). Liste (üst border): sembol 15/600, alt "120 adet · Ort. ₺298,40"; sağda piyasa değeri 15/500 ve toplam K/Z "+₺x (+%y)" renkli. Canlı flash.
- "Listeler" 17/600 (padding 28/16/8). Tek satır (üst+alt border, padding 10/16): 40px radius 12 surface kutu içinde brandText yıldız ikonu, "Takip ettiklerim" 15/500 + "{n} hisse" 13 muted, sağda › muted. → Takip ettiklerim.

### 2b. Bildirimler (Ana sayfa zilinden push)
- Üst bar (padding 4/8/0/4): sol 44×44 geri oku; sağda okunmamış varsa "Tümünü okundu say" (brandText 15/500, 44px).
- "Bildirimler" 28/600 (ls −0.01em) + "{n} okunmamış" / "Hepsi okundu" 15 muted.
- Filtre segmenti (padding 20/16/4): 36px, 3 eşit kolon, radius 10 (iç 7): **Tümü · Emirler · Alarmlar** (13/500). Emirler = gerçekleşen + süresi dolan emirler; Alarmlar = fiyat alarmları.
- Gruplar: "Bugün", "Bu hafta" (13/500 muted, padding 20/16/6).
- Satır (padding 0/16, gap 14, align top): 40px daire ikon (margin-top 12; brandSubtle bg + brandText ikon; süresi dolan için surface + muted). İkon türleri: emir gerçekleşti (tik), fiyat alarmı (zil), süresi doldu (saat), özet (grafik). Sağ blok padding 12/0, alt border yalnızca metin bloğunda: başlık 15 (okunmamış 600, okunmuş 400), açıklama 13 muted; en sağda zaman 13 muted ve altında 8px brand nokta (okunmamışsa).
- Dokununca okundu olur + ilgili ekrana gider (emir → Emirler, alarm → Hisse detay, özet → Ana sayfa).
- Boş: "Bildirim yok" 17/600 + filtreye göre açıklama.
- Ana sayfa zilindeki nokta yalnızca okunmamış varken gösterilmeli.

### 3. Takip ettiklerim (Ana sayfa stack'i, push)
- Üst bar (padding 4): sol 44×44 geri oku (text), sağ 44×44 "⋯" (muted) — liste düzenleme/sıralama menüsü.
- "Takip Ettiklerim" 28/600 (ls −0.01em), altında "{n} varlık" 15 muted. Padding 8/16/0, gap 4.
- Kontrol satırı (padding 28/16/8, space-between): "Varlıklar" 15 muted · segment 36px, kolonlar 5×44px, radius 10 (iç 7): **1G · 1H · 1A · 3A · 1Y** (13/500). Seçili süre listedeki değişim yüzdesini belirler.
- Satır: 40px daire logo (şimdilik surface + 1px border + sembolün ilk 2 harfi 11/600 muted; gerçek şirket logosu gelecek), gap 14. Sağ blok padding 14/0 ve **alt border yalnızca metin bloğunun altında** (logonun altından değil): sembol 15/600, altında fiyat 13 muted; sağda değişim 15/500 renkli.
- Boş: "Listen boş" 17/600 + "Keşfet'ten hisse bulup takip etmeye başla." 15 muted.

### 4. Keşfet (sekme)
- "Keşfet" 24/600; altında sahte arama kutusu (44px, radius 12, surface, 1px border, 16px büyüteç, "Hisse veya şirket ara" muted). Dokununca → Arama.
- Endeks şeridi (yatay kaydırma, padding 16/16/0): her öğe sağda 1px border ile ayrılır (padding-right 16, margin-right 16): ad 13 muted, değer 15/500, değişim 13/500 renkli. Öğeler: BIST 100, BIST 30, USD/TRY, EUR/TRY, Gram altın.
- "Günün öne çıkanları" 17/600; segment 40px, 4 eşit kolon: **Popüler · Hacim · Yükselen · Düşen** (13/500).
- 6 satır: sol 16px sıra no (13 muted), sembol + şirket adı, sağda fiyat + değişim. Satır → Hisse detay.

### 5. Arama (Keşfet stack'i)
- Üst (padding 8/8/8/16): gerçek input kutusu (Keşfet'teki ile aynı stil, otomatik odak), metin varken 32px "×" temizle; sağda "Vazgeç" (brandText 15/500, 44px) → Keşfet.
- Sorgu boşken: "Son görüntülenenler" 15/600 + sağda "Temizle" (brandText); liste son bakılan hisseler. Boşsa "Henüz bir şey aramadın" 17/600 + "Baktığın hisseler burada listelenir." 15 muted.
- Sorgu varken: "{n} sonuç" 13/500 muted; satır alt metni "BIST · {şirket}". Sonuç yoksa "“{sorgu}” için sonuç yok" + "Sembolü (ör. THYAO) veya şirket adını kontrol et."
- Arama: sembol ve şirket adında, `tr` locale ile büyük/küçük harf duyarsız.

### 6. Hisse detay
- Üst bar: geri "‹" ve takip yıldızı ★ (brand), 44×44. ★ takip listesine ekler/çıkarır.
- "THYAO" 20/600 + "BIST" pill (11/500, muted, surface, padding 4/10, radius 8). İsim 15 muted. Fiyat 32/600. Değişim "+₺x (+%y)" renkli + dönem ("bugün", "son 1 hafta"…).
- OHLC satırı (13): zaman + A/Y/D/K (K renkli).
- Grafik 220px, 2 dashed grid çizgisi, sağda 3 eksen etiketi (11 muted). Mum: gövde slot×0.6, fitil 1px. Dokununca seçim + dikey dashed crosshair. Çizgi modu: 2px polyline + seçili noktada 8px dot.
- Zaman sekmeleri (surface, radius 12, padding 4; grid `repeat(6,1fr) 36px`): 1G·1H·1A·3A·1Y·5Y (28px, 13/600; aktif brandSubtle + brandText) + grafik tipi butonu (ikon geçilecek modu gösterir).
- İstatistik grid 2 kolon: Günlük aralık, Hacim, 52 hafta aralığı, Portföyünde.
- Alt aksiyon (border-top, padding 12/16/28): Sat = outline, Al = brand dolgu beyaz metin. 52px, radius 12, 17/600. İkon yok.

### 7. Emir (modal)
- "THYAO emri" 20/600, "Son fiyat ₺312,50" 13 muted, kapat ×.
- Yön segmenti (surface, radius 12, padding 4, 2 kolon, 52px): Al / Sat, yalnızca metin, seçili = raised + gölge. Yeşil/kırmızı yok.
- Form satırları (alt border, padding 10/0), sağ kontroller 152×44:
  - Emir tipi: Market / Limit.
  - Süre: Gün / GTC; açıklama "Seans sonunda iptal olur" / "İptal edene kadar geçerli".
  - Miktar: 44 · 1fr · 44 (−, değer 17/600, +). Açıklama Al "Nakit ₺… · en fazla N adet", Sat "Portföyde N adet".
  - Limit fiyat (yalnızca Limit): ₺ prefix + sağa hizalı input 17/600; açıklama "Bu fiyat veya altında alınır" / "…üstünde satılır".
- Özet kart (surface, radius 16): Tahmini tutar, Komisyon (%0,04), Toplam ödenecek (Al) / Tahmini net gelir (Sat) 17/600.
- Not 13 muted. Gönder 52px brand: "Alış emrini gönder" / "Satış emrini gönder".

### 8. Emirler (sekme)
- "Emirler" 24/600. Segment 44px: "Bekleyen · {n}" / "Geçmiş".
- Satır: yön etiketi "ALIŞ"/"SATIŞ" (11/600, ls .04em, surface, 1px border, radius 6, nötr) + sembol 15/600; "Limit · Gün · 20 × ₺310,00" 13 muted; zaman 13 muted; sağda tutar 15/500.
- Bekleyen: "İptal et" (brandText 15/500, 44px) → emir Geçmiş'in başına "İptal edildi · Şimdi".
- Geçmiş: 6px nokta + durum (Gerçekleşti = brand/text; Süresi doldu, İptal edildi = muted, tutar da muted). Gerçekleşmiş satışta K/Z + "Gerçekleşen K/Z" 11 muted.
- Boş: "Bekleyen emrin yok".

### 9. Profil (sekme)
- 56px avatar (brandSubtle, baş harfler 20/600), ad 17/600, e-posta 13 muted.
- Hesap kartı (surface, radius 16, padding 16): "Sanal hesap değeri", tutar 24/600, "Başlangıç ₺100.000,00 · {tarih}". "Hesabı sıfırla" outline 44px → kart içi onay: Vazgeç (outline) / Sıfırla (text dolgu). Kırmızı yok.
- Liste (52px, ›): Kişisel bilgiler, Şifre ve güvenlik, Ayarlar — her biri push.
- "Çıkış yap" outline 48px, en alta itilir.

### 9b. Kişisel bilgiler (Profil'den push)
- Nav bar 44px, grid 72px · 1fr · 72px: ‹ geri (brandText 28px), ortada "Kişisel bilgiler" 17/600, sağda "Kaydet" 17/600 — değişiklik yoksa veya e-posta geçersizse muted + disabled, aksi halde brandText.
- **Avatar/fotoğraf yok.** Form doğrudan başlar (padding 20/16/0, gap 16).
- Ad + Soyad yan yana (2 kolon, gap 12). Altında: Kullanıcı adı, E-posta, Telefon, Doğum tarihi.
- Alan: etiket 13 muted, input 48px, padding 0/14, radius 12, surface bg, 1px border, 15; alt yardım metni 13:
  - Kullanıcı adı: "Sıralamalarda bu ad görünür" (muted).
  - E-posta: değişmemişse "Doğrulandı" (brandText); değişmişse "Kaydedince doğrulama bağlantısı gönderilir" (muted); geçersizse "Geçerli bir e-posta gir" (down rengi).
  - Telefon: "İki adımlı doğrulama kodları buraya gelir". Doğum tarihi: "GG.AA.YYYY".
- Kaydedince bilgi bandı: "Bilgilerin kaydedildi" (brandSubtle bg, brandText 15/500, radius 12, padding 12/16). Yeni düzenlemede kaybolur.
- En altta "Hesabı sil" (muted 15/500, 44px, şeffaf) — kırmızı değil. Ekranı tasarlanmadı.

### 9c. Şifre ve güvenlik (Profil'den push)
- Nav bar Ayarlar ile aynı; başlık "Şifre ve güvenlik".
- **Şifreyi değiştir** bölümü (başlık 13/500 muted, sağda "Son değişiklik 3 ay önce" 13 muted): 3 input (48px, surface, placeholder: Mevcut şifre, Yeni şifre, Yeni şifre (tekrar)), gap 12.
  - Kurallar listesi (13): 16px daire + tik; karşılanan = brandText dolu daire, karşılanmayan = muted çerçeve. Kurallar: En az 8 karakter · En az bir rakam · Yeni şifreler eşleşiyor. Sağda "Göster/Gizle" (brandText) tüm alanlara uygulanır.
  - "Şifreyi güncelle" 48px radius 12: geçerliyse brand dolgu beyaz metin, değilse surface + muted (disabled). Başarıda alanlar temizlenir, buton "Şifren güncellendi".
- **Giriş güvenliği**: switch satırları (padding 10/16): "Face ID ile giriş" (açık) — "Uygulamayı açarken şifre yerine Face ID"; "İki adımlı doğrulama" (kapalı) — "Yeni cihazdan girişte SMS kodu iste". Switch Ayarlar'daki ile aynı.
- **Bağlı hesaplar**: Apple / Google satırları (min 52px): alt satır "Bağlı · e-posta" veya "Bağlı değil"; sağda "Bağlantıyı kaldır" (muted) / "Bağla" (brandText).
- **Açık oturumlar**: cihaz 15 + alt satır 13 (bu cihaz brandText "Bu cihaz · İstanbul", diğerleri muted "2 gün önce · İstanbul"). Diğer cihazlarda sağda "Çıkış yap" (brandText). Altta "Diğer tüm oturumlardan çık" outline 48px (başka oturum varsa).

### 10. Ayarlar (Profil'den push)
- Nav bar 44px: ‹ geri (brandText), ortada "Ayarlar" 17/600. Tab bar yok.
- Bölüm başlıkları 13/500 muted: Görünüm, Bildirimler, Diğer.
- Tema: Sistem/Açık/Koyu (200×44). Değişim gösterimi: Yüzde/Tutar (200×44).
- Switch 51×31 (açık brand; kapalı #D5D9E0 / koyu #3A4250; knob 27px beyaz; 200ms): "Emir gerçekleşince" (açık), "Fiyat alarmları" (kapalı).
- Yardım ve destek ›, Gizlilik ve kullanım koşulları ›, Sürüm 1.0.0.

## State
- Global: `prices` map (canlı), `flash` map, `watchlist[]`, `positions[]`, `cash`, `showAmount`, `themePref`.
- Ana sayfa: `displayCurrency` (TL|USD|EUR); kurlar (USD, EUR) API'den.
- Takip ettiklerim: `watchTimeframe` (1G|1H|1A|3A|1Y) — dönem değişimleri API'den (HTML'deki 1G dışı değerler mock).
- Keşfet: `highlightTab` (Popüler|Hacim|Yükselen|Düşen). Arama: `query`, `recent[]` (cihazda saklanır).
- Detay: `timeframe`, `chartType` (candle|line), `selectedIndex`.
- Emir: `side`, `type`, `tif`, `qty`, `limitPrice`; türetilen tutar/komisyon/toplam/maxQty.
- Emirler: `ordersTab`, `pending[]`, `history[]`. Profil: `resetConfirm`. Ayarlar: `notifyFills`, `notifyAlerts`.
- Bildirimler: `notifications[]` (id, type: order|alert|expired|summary, title, body, time, read), `notifFilter` (Tümü|Emirler|Alarmlar).
- Kişisel bilgiler: `profile` (firstName, lastName, username, email, emailVerified, phone, birthDate), düzenleme taslağı + `isDirty`.
- Şifre ve güvenlik: `currentPw`, `newPw`, `newPw2`, `showPw`; `biometricLogin`, `twoFactor`; `linkedAccounts` {apple, google}; `sessions[]` (id, device, location, lastActive, current).
- Giriş: `showPassword`.
- HTML'deki tüm veriler mock; gerçek piyasa verisi ve sanal hesap API'si ile değiştirilmeli.

## Hesaplama
- Nakit = 100.000 − açık pozisyon maliyeti + gerçekleşmiş K/Z. Hesap değeri = nakit + Σ(adet × fiyat).
- Pozisyon K/Z = adet × (fiyat − ort. maliyet); yüzde = fiyat / ort. maliyet − 1.
- Döviz gösterimi = TL tutar / kur.
- Komisyon = tutar × 0,0004.

## Assets
Harici görsel yok. İkonlar geçici — kod tabanının ikon setiyle (ör. lucide / SF Symbols) değiştirin. Şirket logoları (Takip ettiklerim) ve Apple/Google logoları eklenecek.

## Files
- `Borsa Simulasyon.dc.html` — tüm ekranlar yan yana, açık + koyu tema. Tarayıcıda açılır.
- `support.js` — HTML'in çalışması için runtime (üretime taşınmaz).
- `FLOWS.md` — ekranlar arası akışlar ve buton davranışları.
- `DESIGN_SYSTEM.md` — tasarım ilkeleri.
