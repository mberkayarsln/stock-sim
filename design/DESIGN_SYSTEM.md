# Tasarım Sistemi — Borsa Simülasyon RN Client

## Brief

Midas'ın güven veren finansal sadeliği + modern/temiz startup estetiği. Hedef pazar Türkiye. Hem koyu hem açık tema. Ürünün kalbi sayılar (fiyat, PnL) — okunabilirlik ve hizalama tasarımın merkezinde.

Marka rengi teal; kâr/zarar ondan **ayrı** yeşil/kırmızı. Bir renk iki anlama gelmez.

## Kaçınılacak jenerik tuzaklar

- Koyu arka plan + tek acid-yeşil/vermilion aksanı (AI tell'i)
- All-caps eyebrow etiketleri, her başlık üstünde
- Her şeye tek border-radius + aynı soft-grey gölge (SaaS-card kit)
- Link/buton metnine iliştirilen "→"
- Tinted near-black (#0B0B0B) yerine gerçek nötr renkler kullan
- Sadece dekorasyon amaçlı gradient wash

## Renk paleti

### Marka (accent) — teal ailesi
- `brand`: `#00C4A7` (ana teal — butonlar, aktif tab, vurgu, link)
- `brand-pressed`: `#00A38C` (basılı/hover)
- `brand-subtle`: `#00C4A7` %12 opaklık (seçili satır zemini, chip)

### Kâr / Zarar / Nötr — marka'dan ayrı
- `up` (kâr): `#16C784` (saf yeşil — teal'den ayrışır)
- `down` (zarar): `#EA3943` (kırmızı)
- `flat` (değişim yok / değerlenemeyen): tema nötr grisi

Kâr/zarar yeşili yalnız fiyat/PnL yönü için; marka teal'i yalnız etkileşim için. İkisi aynı ekranda karışmaz.

### Açık tema nötrleri
- `bg`: `#FFFFFF`
- `surface`: `#F7F8FA` (kart, satır zemini)
- `border`: `#E6E8EC`
- `text`: `#0D1421` (gerçek koyu, tinted-black değil)
- `text-muted`: `#5B6472`

### Koyu tema nötrleri
- `bg`: `#0D1017`
- `surface`: `#161B24`
- `border`: `#252C38`
- `text`: `#EDEFF2`
- `text-muted`: `#8A94A6`

Kâr/zarar renkleri iki temada da aynı okunur; gerekirse koyu temada hafif parlaklık artışı (kontrast için).

## Tipografi

İki rol, tek aile mantığı:
- **Metin/başlık:** Inter (veya sistem sans) — başlık ve gövde aynı aileden, ağırlıkla ayrışır. Ayrı display fontu yok — finansal sadelik.
- **Sayılar:** **tabular (monospace) rakamlar.** Fiyat, yüzde, PnL, miktar — hepsi tabular-nums ile hizalanır (sayılar zıplamaz, alt alta hizalı). Inter'in `font-variant-numeric: tabular-nums` özelliği veya ayrı bir mono (örn. Roboto Mono) sadece sayılar için.

Type ölçeği (mobil): 32/24/20 başlık, 17/15 gövde, 13/11 muted-label. Ağırlıklar: 600 başlık, 400-500 gövde. All-caps kullanma; sentence case.

## Spacing & şekil

- Spacing skalası: 4 / 8 / 12 / 16 / 24 / 32
- Border-radius **hiyerarşiye göre değişir** (her şeye aynı değil): kart 16, buton 12, chip/badge 8, input 12
- Gölge minimal — koyu temada gölge yerine `surface` ton farkıyla derinlik; açık temada çok hafif tek gölge sadece yükseltilmiş öğede (modal, sheet)

## Komponent kuralları

- **Fiyat/PnL gösterimi:** yön rengini (up/down/flat) sayıya uygula, ok veya +/- işaretiyle birlikte (renk körlüğü için renk tek sinyal olmasın). Tabular hizalama.
- **Buton:** primary = brand dolgu, beyaz metin; secondary = border + brand metin; destructive (satış onayı vb.) ayrı ele alınır ama zarar-kırmızısıyla marka'yı karıştırma.
- **Emir yönü (Buy/Sell):** Buy ve Sell'i kâr/zarar renkleriyle DEĞİL, net etiket + nötr/marka ile ayır — "Sat = kırmızı" görsel eşlemesi kullanıcıyı yanıltmasın (satış kayıp değildir). Etiket + ikon netliği renkten önce gelir.
- **Boş durum:** eyleme davet (watchlist boşsa "Sembol ara ve ekle"), ruh hali değil.
- **Sayı formatı:** para birimi + binlik ayraç + sabit ondalık; Türkçe yerelleştirme (₺/$ konumu, ayraç) ama tabular hizalama korunur.

## Tema desteği

- Design token'lar tek kaynakta (ör. `theme/tokens.ts`), açık/koyu iki set.
- Sistem temasına uy (varsayılan), kullanıcı override edebilsin (ayarlar sonraki iş).
- Renkleri komponentlere sabit yazma — hep token üzerinden.

## Motion

- Non-user motion minimum. Sayfa yüklemede toplu fade-slide YOK (AI tell'i).
- Yalnız kullanıcı eylemine cevap veren motion: emir onayı, sheet açılışı, fiyat güncellemesinde kısa renk flash'ı (yukarı=yeşil, aşağı=kırmızı, çok kısa).
- Reduced-motion tercihine uy.

## Kalite tabanı

Mobilde responsive, klavye focus görünür, reduced-motion saygılı, renk kontrastı erişilebilir (kâr/zarar renkleri tek sinyal değil — ok/işaret eşlik eder).
