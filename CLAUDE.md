# CLAUDE.md

Bu bir borsa simülasyon mobil uygulaması. Gerçek piyasa verisiyle çalışan, parası sanal bir trading app + gömülü borsa eğitimi.

## Çalışma tarzı (her zaman)

- **Kod yazmadan önce yaklaşımı özetle ve onay bekle.** Bu proje mimari rehberlik + review temelli ilerler, kör kod üretimi değil. Dosya yapısı, yaklaşım veya tasarım kararını önce anlat, onaylanınca yaz.
- **Yorumsuz kod yaz.** Kodda açıklama yorumu bırakma.
- **Küçük parçalar halinde ilerle.** Her adımda dur, bir sonrakine geçmeden onay al.
- **Faz sınırına sadık kal.** Sadece o an üzerinde çalışılan faz. Sonraki fazın işine kendiliğinden başlama.

## Sabitlenen mimari kararlar

- **Mimari:** Modüler monolit (microservice değil)
- **Backend:** NestJS (TypeScript)
- **Platform:** Supabase — auth + Postgres + realtime tek platformda
- **DB:** Supabase Postgres + Prisma ORM
- **Auth:** Supabase Auth + Google/Apple sosyal giriş
- **Mobil:** React Native
- **ABD verisi:** Alpaca IEX feed (gerçek zamanlı, ücretsiz). Websocket stream. Not: IEX kapsamı tüm konsolide piyasayı değil IEX borsasını yansıtır.

## Değişmez kurallar

- **Para = `Decimal`, asla `number`.** Fiyat, miktar, bakiye, komisyon, PnL — hepsi Prisma `Decimal` / decimal tipi. Bir yerde float kaçarsa PnL bozulur. Bu finansal bir uygulama; float hatası affetmez.
- **İş mantığı backend'de, client doğrudan DB'ye yazmaz.** Bakiye, portföy, fill mantığı asla client'a açılmaz. Client → NestJS → Supabase Postgres. Supabase "yönetilen Postgres + auth" olarak kullanılır, BaaS olarak değil. RLS ikincil savunma hattıdır.
- **Modül sınırları katı.** Modüller yalnızca açık export/interface ve event (EventEmitter2) üzerinden konuşur; birbirinin iç sınıfına dokunmaz.
- **Atomik fill.** Emir fill olduğunda emir durumu + portföy pozisyonu + nakit bakiye tek `prisma.$transaction` içinde güncellenir. Kısmi güncelleme PnL'i bozar.
- **Look-ahead bias yok.** Bir emrin fill kararı yalnızca emir oluşturulduğu andan itibaren gelen fiyat verisine dayanır. Market emir emir anındaki en güncel tick'ten anında fill olur; limit emir sonraki tick'lerde tetiklenir. Geçmiş candle/backfill fill tetikleyemez.
- **Tek fiyat kaynağı.** Değerleme ve fill hep aynı gerçek zamanlı feed'den (Alpaca IEX). Karışık kaynak (bir yerde canlı, bir yerde gecikmeli/farklı feed) yasak.

## Modül sınırları

```
src/
├─ user          → auth, profil, sanal bakiye
├─ marketdata    → provider soyutlaması, cache, WS gateway
├─ instrument    → Stock/ETF/Fund tipleri, sembol kataloğu
├─ matching      → emir yaşam döngüsü, fill mantığı
├─ portfolio     → pozisyon, ortalama maliyet, PnL
└─ education     → içerik, tip'ler, kullanıcı ilerlemesi
```

## Genişlemeye hazırlık (şimdi modelle, sonra implemente et)

- Sembol kimliği `(exchange, symbol)` bileşik veya MIC kodu ile tekil. Sadece "AAPL" yetmez.
- Para birimi enstrümanın parçası: `Money(amount: Decimal, currency)`. Portföy multi-currency olacak.
- Enstrüman davranışı tipe/borsaya bağlı (strategy pattern) — matching engine borsa if/else'ine boğulmaz.
- İleride BIST, Avrupa, Çin borsaları eklenecek: her biri yeni `MarketDataProvider` adapteri + `MarketCalendar` + kural seti olarak. Çekirdek domain dokunulmadan.

## Referans dokümanlar

- `ROADMAP.md` — tüm kararlar, faz planı, açık noktalar
- `FILL_SPEC.md` — matching engine fill kuralları (Faz 1'de kritik). Not: dokümandaki `@Transactional` → `prisma.$transaction`, para → `Decimal`.

## Faz durumu

- [x] Faz 0 — İskelet & temeller
- [ ] Faz 1 — Çekirdek trading (ABD, Stock/ETF) (ŞU AN BURADA)
- [ ] Faz 2 — Eğitim üstyapısı
- [ ] Faz 3 — BIST (veri lisansı ön koşul)
- [ ] Faz 4 — Fonlar
