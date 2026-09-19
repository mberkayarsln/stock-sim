# Matching Engine — Fill Specification (MVP)

## Felsefe

Bu motor gerçek bir borsanın **birebir kopyası değildir**. Karşı taraf (order book) yoktur; elde yalnızca **15 dk gecikmeli, aralıklı (poll edilen) son fiyat** vardır. Amaç: gerçeğe **makul, tutarlı ve look-ahead bias içermeyen** bir yaklaşım.

Değişmez kural: **Bir emrin fill kararı, yalnızca emir oluşturulduğu andan SONRA gelen fiyat verisine dayanır.** Emir zamanından önceki hiçbir veri fill'i tetikleyemez.

## Kapsam (MVP)

- Emir tipleri: **Market, Limit** (Stop faz 1 sonuna ertelendi)
- Yön: Buy, Sell
- Fill modeli: **No partial fill** — emir ya tümüyle fill olur ya bekler
- Fiyat yaklaşımı: **Last price** (candle high/low değil)
- Enstrüman: Stock / ETF (intraday). Fund/NAV sonraki fazlar.
- Para: `BigDecimal`, asla `double`

## Ortak kavramlar

- **Tick / snapshot:** her poll'de sağlayıcıdan gelen son fiyat. Sürekli akış değil, aralıklı snapshot.
- **Değerlendirme (evaluation):** açık emirler, her yeni snapshot geldiğinde yeniden değerlendirilir.
- **Time-in-force:**
  - `DAY` — ilgili borsanın seansı kapanınca fill olmadıysa iptal
  - `GTC` — iptal edilene kadar açık kalır
- **Komisyon:** her fill'e sabit oranlı komisyon uygulanır (örn. işlem tutarının %X'i). Değer config'ten gelir. Sıfır komisyon MVP'de bile kullanılmaz — bedava işlem yanlış öğretir.
- **Seans kontrolü:** emir kabulü ve fill, `MarketCalendar`'ın o borsa için "açık" dediği zamanlarda geçerlidir.

## Fill kuralları

### Market Buy
- Koşul: seans açıksa, emir zamanından sonra gelen **ilk snapshot**te fill.
- Fill fiyatı = o snapshot'ın son fiyatı.
- Seans kapalıyken verilirse: emir `PENDING` kalır, seans açılışındaki ilk snapshot'ta fill.
- Bakiye kontrolü: fill anında `fiyat * miktar + komisyon` ≤ kullanılabilir bakiye olmalı; değilse emir `REJECTED`.

### Market Sell
- Koşul: seans açıksa, emir zamanından sonra gelen **ilk snapshot**te fill.
- Fill fiyatı = o snapshot'ın son fiyatı.
- Pozisyon kontrolü: satılacak miktar ≤ mevcut pozisyon olmalı; değilse `REJECTED` (short yok, MVP).
- Seans kapalıyken: `PENDING`, açılışta fill.

### Limit Buy
- Koşul: emir zamanından sonra gelen bir snapshot'ta `snapshot.price <= limitPrice`.
- Fill fiyatı = `min(snapshot.price, limitPrice)` → kullanıcı lehine, gerçekteki "price improvement" davranışına yaklaşır.
- Koşul sağlanmazsa emir açık kalır, her yeni snapshot'ta yeniden değerlendirilir.
- `DAY` → seans sonunda iptal; `GTC` → süresiz.
- Bakiye: emir verilirken `limitPrice * miktar + komisyon` tutarı **bloke edilir**; fill daha iyi fiyattan olursa fark serbest bırakılır.

### Limit Sell
- Koşul: emir zamanından sonra gelen bir snapshot'ta `snapshot.price >= limitPrice`.
- Fill fiyatı = `max(snapshot.price, limitPrice)` → kullanıcı lehine.
- Koşul sağlanmazsa açık kalır, her snapshot'ta yeniden değerlendirilir.
- `DAY` / `GTC` aynı mantık.
- Pozisyon: emir verilirken ilgili miktar pozisyonda **rezerve edilir** (aynı lotu iki kez satamasın).

## Emir yaşam döngüsü (state machine)

```
NEW → (validasyon) → PENDING → FILLED
                        │
                        ├→ REJECTED   (bakiye/pozisyon/validasyon hatası)
                        └→ CANCELLED  (kullanıcı iptali veya DAY süre dolumu)
```

- `NEW`: alındı, henüz doğrulanmadı
- `PENDING`: doğrulandı, fill bekliyor (market için anlık, limit için sürebilir)
- `FILLED`: gerçekleşti (no partial → tek geçişte tam fill)
- `REJECTED`: kabul edilmedi
- `CANCELLED`: iptal

## Atomiklik (monolit avantajı)

Fill gerçekleştiğinde şu üçü **tek DB transaction** içinde olmalı:
1. Emir durumu `FILLED`'e geçer
2. Portföy pozisyonu güncellenir (miktar, ortalama maliyet)
3. Nakit bakiye güncellenir (buy: düş, sell: ekle; komisyon uygulanır)

Bu üçü kısmen olursa PnL bozulur. Monolit olduğun için saga/outbox gerekmez — `@Transactional` yeter.

## Ortalama maliyet & PnL

- **Ortalama maliyet (buy):** `yeni_ort = (eski_miktar*eski_ort + fill_miktar*fill_fiyat) / (eski_miktar+fill_miktar)`
- **Realized PnL (sell):** `(fill_fiyat - ort_maliyet) * satılan_miktar - komisyon`
- **Unrealized PnL:** `(guncel_fiyat - ort_maliyet) * pozisyon` — güncel fiyat **her zaman aynı feed'den** (delayed SIP) alınır; tutarlılık için karışık kaynak yasak.

## Look-ahead bias — kritik uyarılar

- Fill değerlendirmesinde kullanılan snapshot'ın timestamp'i, emrin `createdAt`'inden **büyük** olmalı. Eşit veya küçük snapshot fill tetikleyemez.
- Geçmiş candle/backfill verisi açık emirleri fill etmek için **asla** kullanılmaz; yalnızca grafik/gösterim içindir.
- Delayed veride "şu an" = 15 dk öncesi. Kullanıcıya gösterilen ve fill'de kullanılan fiyat aynı gecikmeli değere dayanmalı; motor "gerçek şu an"ı hiçbir yerde kullanmamalı (zaten erişimin yok, ama yanlışlıkla başka bir gerçek-zamanlı kaynak karıştırma).

## Değerlendirme tetikleyicisi

- Açık limit emirleri, ilgili sembolün yeni snapshot'ı geldiğinde değerlendirilir (event-driven, in-process `ApplicationEvent`).
- Alternatif/ek olarak seans içinde periyodik bir job güvenlik ağı olarak açık emirleri tarayabilir.
- DAY emirlerinin seans-sonu iptali için `MarketCalendar` kapanış saatinde tetiklenen bir job.

## Sonraki fazlara ertelenenler (spec'e dahil değil)

- Stop / stop-limit emirleri
- Partial fill + likidite modeli
- Candle high/low tabanlı fill (gerçekçilik iyileştirmesi)
- Short pozisyon
- Fund (NAV, T+1/T+2 valör) enstrümanı
- Çoklu para birimi settlement / FX
