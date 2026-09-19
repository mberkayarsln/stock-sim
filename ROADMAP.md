# Borsa Simülasyon App — Proje Yol Haritası

## Ürün özeti

Görünüş ve his olarak tam bir trading app (Midas/Robinhood tarzı) — hisseler, ETF'ler, fonlar, grafikler, portföy, emir ekranları, watchlist — **gerçek piyasa verisiyle** çalışan ama **parası sanal** bir simülasyon. Kullanıcı başlangıç sanal bakiyesiyle (örn. $1000) gerçek verilerle işlem yapıp portföyünü büyütmeye çalışır. İçine gömülü çok katmanlı borsa eğitimi ile kullanıcı gerçek borsaya girmeden öğrenir.

## Sabitlenen mimari kararlar

| Karar | Seçim | Gerekçe |
|---|---|---|
| Mimari | Modüler monolit | Tek geliştirici, hızlı çıkış, atomiklik bedava |
| Backend | NestJS (TypeScript) | RN ile tek dil, Spring'e en yakın Node framework |
| Platform | Supabase (auth + Postgres + realtime) | Tek platform konsolidasyonu, yönetim yükü minimum |
| DB | Supabase Postgres + Prisma | Tip güvenli ORM, `Decimal` para tipi; Postgres korunur |
| Auth | Supabase Auth + Google/Apple sosyal giriş | Hazır servis, e-posta doğrulama/şifre sıfırlama dahil |
| Mobil | React Native | — |
| Para tipi | `Decimal` (asla `number`) | Float finansal hatayı affetmez |
| ABD verisi | Alpaca free tier (15 dk delayed SIP) | Tam kapsam, yasal temiz, ücretsiz |
| Veri erişimi | `MarketDataProvider` soyutlaması | Sağlayıcı/borsa değişimini izole eder |
| Emir modeli | Market + Limit, no partial, last-price fill | Bkz. fill spec |
| Genişleme | `(exchange, symbol)` kimlik + `Money(amount, currency)` | Çok-borsa/çok-para geleceğe hazır |

## Modül sınırları (tek NestJS app)

```
src/
├─ user          → auth, profil, sanal bakiye
├─ marketdata    → provider soyutlaması, cache, WS gateway
├─ instrument    → Stock/ETF/Fund tipleri, sembol kataloğu
├─ matching      → emir yaşam döngüsü, fill mantığı
├─ portfolio     → pozisyon, ortalama maliyet, PnL
└─ education     → içerik, tip'ler, kullanıcı ilerlemesi
```

Kural: modüller yalnızca açık export/interface ve event üzerinden konuşur. NestJS'te Modulith'in derleme-zamanı zorlaması yok — sınırı disiplinle koru.

## Supabase mimari kuralları (kritik)

- **İş mantığı backend'de, client doğrudan DB'ye yazmaz.** Bakiye, portföy, fill mantığı asla client'a açılmaz — kullanıcı doğrudan DB'ye yazıp bakiyesini değiştirememeli. Client → NestJS → Supabase Postgres. Supabase burada "yönetilen Postgres + auth", BaaS değil.
- **RLS ikincil savunma hattı olarak açık** — birincil koruma backend, ama RLS politikaları da açılır (defense in depth).
- **Realtime = kendi NestJS WebSocket gateway'i.** Fiyat verisi Alpaca'dan gelir, kendi gateway'in doğrudan push eder. Supabase Realtime fiyat için kullanılmaz (fazladan katman olur). Supabase Realtime yalnızca opsiyonel DB-tetikli UI güncellemeleri için düşünülebilir.
- **Prisma + connection pooling:** migration'lar direct connection ister, uygulama pooled (PgBouncer) kullanır. İki connection string ayrımına dikkat.
- **Kimlik köprüsü:** Supabase Auth `userId`'si kendi `user` tablonda referans olarak tutulur; uygulama verisi (bakiye, portföy, eğitim ilerlemesi) kendi tablolarında kalır.

---

## FAZ 0 — İskelet & temeller

Amaç: her şeyin üstüne kurulacağı sağlam zemin. Henüz gerçek trading yok.

- NestJS projesi, modül paketleri (`user`, `marketdata`, `instrument`, `matching`, `portfolio`, `education`)
- PostgreSQL + Prisma kurulumu, ilk şema migration
- Domain modelleri: `Instrument` (polimorfik: Stock/ETF/Fund), `Money(amount: Decimal, currency)`, `(exchange, symbol)` bileşik kimlik
- `MarketDataProvider` arayüzü (henüz mock implementasyon)
- `MarketCalendar` soyutlaması (ABD seansı ile başla)
- Supabase kurulumu: proje, Postgres bağlantısı (pooled + direct), Prisma entegrasyonu
- Supabase Auth: e-posta/şifre + Google + Apple sosyal giriş; kimlik köprüsü (`userId` → `user` tablosu)
- RLS politikaları (ikincil hat)
- Sağlık kontrolü, config yönetimi (env), loglama
- Test altyapısı (bkz. açık karar #2)

Çıktı: ayağa kalkan, boş ama doğru sınırlı bir uygulama.

---

## FAZ 1 — Çekirdek trading (ABD, Stock/ETF)

Amaç: tam çalışan bir trading döngüsü. Bu, ürünün kalbi.

**Backend**
- Alpaca adapter: `getQuote`, `getCandles`, `subscribe` implementasyonu (15 dk delayed SIP)
- Sembol kataloğu senkronu: Alpaca `assets` → `instrument` tablosu (periyodik job)
- Fiyat cache (Redis veya in-memory MVP) + poll stratejisi (5 dk yenileme)
- Matching engine: market + limit, buy/sell, no partial, last-price fill (bkz. fill spec)
- Emir state machine: NEW → PENDING → FILLED/REJECTED/CANCELLED
- Bakiye bloklama (limit emirlerde), pozisyon rezervasyonu
- Portfolio servisi: pozisyon, ortalama maliyet, realized/unrealized PnL
- Atomik fill: `prisma.$transaction` içinde emir + portföy + bakiye
- `OrderFilled` event → portfolio günceller (EventEmitter2)
- WebSocket gateway: canlı fiyat push (watchlist + açık ekran sembolleri, 30 sembol limiti yönetimi)
- DAY emir seans-sonu iptali için scheduled job

**Mobil (RN)**
- Auth ekranları (giriş/kayıt + Google/Apple ile giriş)
- Watchlist ekranı
- Hisse detay ekranı + fiyat grafiği (candle)
- Emir ekranı (market/limit, buy/sell)
- Portföy ekranı (pozisyonlar, PnL)
- WebSocket ile canlı fiyat güncelleme
- "15 dk gecikmeli" etiketi (yasal + güven)

Çıktı: kullanıcı gerçek ABD verisiyle sanal para kullanarak alım-satım yapabiliyor, portföyünü görebiliyor.

---

## FAZ 2 — Eğitim üstyapısı

Amaç: ürünü rakiplerden ayıran katman.

- **Onboarding carousel:** ilk girişte app tanıtımı; tamamlanma durumu backend'de
- **Contextual tips:** ana ekranda sırayla çıkan, geçilebilir ipuçları (coach marks). **Data-driven** — tip tanımları backend'den gelir (tetikleyici ekran, sıra, içerik), koda gömülmez → deploy'suz güncelleme + A/B test
- **Eğitim sekmesi:** yapılandırılmış borsa içeriği (statik makale/video) + örnek case'ler
- **İnteraktif dersler:** kavramı kullanıcının canlı (delayed) verisiyle uygulatan alıştırmalar (örn. "AAPL'de limit emri gir, neden hemen fill olmadığını gör")
- **Gamification:** ders tamamlama → rozet + ödül sanal bakiye
- Kullanıcı ilerleme state'i (`education` modülü): hangi tip görüldü/geçildi, hangi ders bitti, rozetler
- Cihaz değişiminde senkron kalması için ilerleme backend'de

Çıktı: kullanıcı üç katmanlı eğitimle (onboarding + contextual tips + eğitim sekmesi) borsayı öğrenebiliyor.

---

## FAZ 3 — BIST (lisans netleşince)

Amaç: ikinci borsa. **Ön koşul: veri lisansı çözülmüş olmalı.**

- BIST veri lisansı/sağlayıcı sözleşmesi (ticari + son-kullanıcıya gösterim izni teyitli) — **teknik iş değil, yasal ön koşul**
- BIST `MarketDataProvider` adapteri (aynı arayüz)
- BIST `MarketCalendar` (ayrı seans, tatil, timezone)
- Sembol formatı normalizasyonu (GARAN.IS vs AAPL — MIC kodu)
- Çoklu para birimi gösterimi (TRY) + FX kuru kaynağı (bkz. açık karar #3)
- BIST'e özel kurallar (fiyat adımı, lot) `instrument`/exchange kuralı olarak

Çıktı: aynı motor üzerinde ikinci borsa, çekirdek domain'e dokunmadan.

---

## FAZ 4 — Fonlar

Amaç: yeni enstrüman tipi.

- `Fund` enstrümanı: günlük tek NAV fiyatı, intraday emir yok
- NAV-tabanlı fiyatlama + valörlü settlement (T+1/T+2)
- Matching engine'in fon modu (hisseden farklı — emir günlük fiyata göre işlenir)
- Fon veri kaynağı entegrasyonu

Çıktı: kullanıcı hisse/ETF yanında fon da alabiliyor.

---

## Sürekli (tüm fazlar boyunca)

- Deployment / hosting (bkz. açık karar #4)
- CI/CD
- Hata izleme (Sentry vb.)
- Yasal metinler: KVKK/gizlilik, "yatırım tavsiyesi değildir" ibaresi, veri gecikme uyarısı
- App Store / Play Store hazırlığı (ticari lansman öncesi)

---

## Karar vermen gereken açık noktalar

1. **Test stratejisi:** Matching engine ve PnL, bu app'in en kritik ve en çok test isteyen yeri (yanlışsa para hesabı bozuk). En azından matching + portfolio için kapsamlı unit test şart. E2E'ye ne kadar gireceksin?

2. **FX kuru kaynağı:** Çoklu para birimi gelince (Faz 3) kurları nereden alacaksın? Ayrı bir provider mı, mevcut sağlayıcıdan mı?

3. **Deployment:** Nerede host edeceksin (Railway, Render, Fly.io, VPS, bir cloud)? Redis kullanacak mısın yoksa MVP'de in-memory cache mi? (DB artık Supabase.)

4. **Cache katmanı:** Redis şimdi mi, yoksa MVP'de in-memory map ile başlayıp sonra mı? Tek instance monolit için in-memory MVP'de yeterli olabilir.

5. **Grafik kütüphanesi (RN):** Candle/fiyat grafiği için hangi kütüphane? (react-native-wagmi-charts, victory-native, vb.) — performans önemli.

6. **Emir değerlendirme tetikleyicisi:** Açık limit emirleri sadece yeni snapshot event'inde mi değerlendirilecek, yoksa güvenlik ağı olarak periyodik job da olacak mı? (Fill spec'te ikisi de opsiyon olarak duruyor.)

---

## İlgili doküman

- `FILL_SPEC.md` — motorun fill kuralları (dilden bağımsız, geçerli). Node için: `@Transactional` → `prisma.$transaction`, para → `Decimal`.
