# Handoff: Borsa Simülasyon — Mobil (React Native)

## Overview
Sanal parayla gerçek BIST verisi üzerinde işlem yapılan borsa simülasyon uygulaması. 8 ekran: Takip listesi, Portföy, Hisse detay, Emir, Giriş, Emirler, Profil, Sembol ekle. Açık + koyu tema.

## About the Design Files
`Borsa Simulasyon.dc.html` bir **HTML tasarım referansıdır** (tarayıcıda açılır; `support.js` gerekli). Üretim kodu değildir — hedef kod tabanında (React Native) mevcut desenlerle yeniden oluşturulmalıdır. Tasarım kuralları için `DESIGN_SYSTEM.md` esas alınır; bu README ile çelişirse ekranlardaki gerçek değerler (aşağıda) geçerlidir.

## Fidelity
**High-fidelity.** Renkler, tipografi, spacing ve etkileşimler nihai. Piksel düzeyinde uygulanmalı.

## Global
- Ekran: 390×844 (iPhone 14/15). Status bar 47px. Alt tab bar 78px (4 sekme: Takip, Portföy, Emirler, Profil; aktif = brand teal, pasif = muted; etiket 11/500).
- Font: Inter 400/500/600. **Tüm sayılar `fontVariant: ['tabular-nums']`.**
- Para formatı: `tr-TR`, `₺312,50`, binlik `.` (`₺100.000,00`). İşaretli değerler: `+₺1.250,00`, `−₺42,10` (gerçek eksi işareti U+2212), yüzde `+%1,38`. Sıfır → işaretsiz, muted renk.
- **Yön ok ikonları (▲▼) KULLANILMAZ** — yön yalnızca +/− işareti + renk ile.
- Kâr/zarar renkleri yalnızca PnL/değişim değerlerinde. Al/Sat butonlarında **asla** yeşil/kırmızı yok.
- Min dokunma alanı 44px. `prefers-reduced-motion` → flash animasyonu kapalı.

## Design Tokens
| Token | Açık | Koyu |
|---|---|---|
| bg | #FFFFFF | #0D1017 |
| surface | #F7F8FA | #161B24 |
| raised (seçili segment) | #FFFFFF | #252C38 |
| border | #E6E8EC | #252C38 |
| text | #0D1421 | #EDEFF2 |
| muted | #5B6472 | #8A94A6 |
| up (kâr) | #16C784 | #1FD190 |
| down (zarar) | #EA3943 | #F2545D |
| brand | #00C4A7 | #00C4A7 |
| brandText (link/metin) | #00A38C | #00C4A7 |
| brandSubtle | rgba(0,196,167,.12) | aynı |
| upFlash | rgba(22,199,132,.22) | rgba(31,209,144,.22) |
| downFlash | rgba(234,57,67,.18) | rgba(242,84,93,.22) |

Tipografi (px/weight): Display 32/600 (ls −0.02em) · Title 24/600 (ls −0.01em) · Section 20/600 · Emphasis 17/600 · Body 15/400–500 · Caption 13 · Micro 11.
Spacing: 4/8/12/16/24/32. Ekran yatay padding 16 (Giriş 24).
Radius: pill/küçük 8 · input/buton 12 · kart 16 · segment içi 8–9.
Gölge (seçili segment, açık): `0 1px 3px rgba(13,20,33,.12), 0 1px 1px rgba(13,20,33,.06)`; koyu: `0 1px 2px rgba(0,0,0,.5)`.

## Screens

### 1. Takip listesi
- Header: "Takip listesi" 24/600 + sağda 40×40 "+" butonu (1px border, radius 12, brand renk).
- Arama: 44px yükseklik, radius 12, surface bg, 1px border, büyüteç ikonu 16px, placeholder "Sembol veya şirket ara". Sembol veya isimde `tr` locale ile case-insensitive filtre.
- Sütun başlığı satırı: "Sembol" / "Fiyat" (13, muted, alt border).
- Satır (padding 12/16, alt border): sol — sembol 15/600, isim 13 muted (ellipsis); sağ — fiyat 15/500, altında değişim 13/500 renkli.
- Değişime dokununca yüzde ↔ tutar gösterimi (global toggle).
- Canlı tick: fiyat değişince fiyat arkasında upFlash/downFlash, 450ms sonra kaybolur (500ms ease-out bg transition, radius 6).
- Seçili satır bg: brandSubtle.
- Boş arama: "“{sorgu}” listende yok" 17/600, açıklama 15 muted, brand dolgu buton "Sembol ara ve ekle" (44px, radius 12).

### 2. Portföy
- Header: "Portföy" 24/600 + "Sanal hesap" pill (brandSubtle bg, brandText, 13/500, radius 8).
- "Toplam varlık" 13 muted → equity 32/600 → toplam PnL 15/500 renkli "(yüzde)" + "başlangıçtan beri" 13 muted.
- 2 kolon kart (surface, radius 16, padding 12/16): Nakit, Yatırımlar (17/500).
- Özet kart: Bugün / Gerçekleşmemiş K/Z / Gerçekleşmiş K/Z — satır 15, değer renkli.
- "Pozisyonlar" 20/600 + "{n} hisse". Her pozisyon: üstte sembol 15/600 + isim 13 muted, sağda piyasa değeri 15/500; altında 4 kolon grid (0.7fr 1fr 1fr 1.3fr): Adet · Ort. maliyet · Güncel (flash) · K/Z (tutar 13/500 + yüzde 11/500, renkli, sağa hizalı). Etiketler 11 muted.
- Hesap: nakit = 100.000 − maliyet + gerçekleşmiş; equity = nakit + Σ(adet×fiyat).

### 3. Hisse detay
- Üst bar: geri "‹" ve takip yıldızı ★ (brand), 44×44.
- "THYAO" 20/600 + "BIST" pill (11/500, muted, surface bg, padding 4/10, radius 8). İsim 15 muted. Fiyat 32/600. Değişim "+₺x (+%y)" renkli + dönem etiketi ("bugün", "son 1 hafta"...).
- OHLC okuma satırı (13): zaman etiketi + A/Y/D/K (K renkli).
- Grafik 220px yükseklik, 2 dashed grid çizgisi, sağda 3 eksen etiketi (11 muted). Mum: gövde slot×0.6, fitil 1px, yeşil/kırmızı. Mum/nokta dokununca seçim + dikey dashed crosshair. Çizgi modu: 2px polyline (dönem yönüne göre renk) + seçili noktada 8px dot (2px bg border).
- Zaman sekmeleri: surface bg, radius 12, padding 4; grid `repeat(6,1fr) 36px`: **1G · 1H · 1A · 3A · 1Y · 5Y** (28px yükseklik, 13/600; aktif = brandSubtle bg + brandText) + en sağda grafik tipi butonu (sol 1px border). İkon **geçilecek modu** gösterir: mum modundayken çizgi ikonu, çizgi modundayken mum ikonu.
- İstatistik grid 2 kolon: Günlük aralık, Hacim, 52 hafta aralığı, Portföyünde.
- Alt aksiyon (border-top, padding 12/16/28): Sat = outline (1px border, text rengi), Al = brand dolgu, beyaz metin. 52px, radius 12, 17/600. **İkon yok.**

### 4. Emir
- Başlık "THYAO emri" 20/600, "Son fiyat ₺312,50" 13 muted, kapat ×.
- Yön segmenti (surface, radius 12, padding 4, 2 eşit kolon, 52px): Al / Sat — yalnızca metin. Seçili = raised bg + gölge + text rengi; pasif = muted. **Yeşil/kırmızı yok.**
- Form satırları (alt border, padding 10/0), sağ kontroller **hepsi 152×44** ve sağa hizalı:
  - Emir tipi: segment Market / Limit.
  - Süre: segment Gün / GTC; alt açıklama "Seans sonunda iptal olur" / "İptal edene kadar geçerli".
  - Miktar: grid 44px · 1fr · 44px (−, değer 17/600, +). Alt açıklama: Al → "Nakit ₺… · en fazla N adet"; Sat → "Portföyde 120 adet". Min 1, max buna göre.
  - Limit fiyat (yalnızca Limit): ₺ prefix + sağa hizalı input 17/600, surface bg; açıklama Al "Bu fiyat veya altında alınır" / Sat "…üstünde satılır".
- Özet kartı (surface, radius 16): Tahmini tutar, Komisyon (%0,04), Toplam ödenecek (Al) / Tahmini net gelir (Sat) 17/600.
- Not 13 muted (market/limit'e göre).
- Gönder: tam genişlik 52px brand dolgu; "Alış emrini gönder" / "Satış emrini gönder" — her iki yönde de aynı renk.

### 5. Giriş
- Logo placeholder (28px brand kare radius 8) + "Borsa Sim" 17/600.
- Başlık "Sanal parayla, gerçek piyasada." 32/600; alt metin 15 muted.
- "Apple ile devam et" (text bg, bg renkli metin) ve "Google ile devam et" (outline) — 52px, radius 12. Gerçek marka logoları eklenmeli (resmi yönergelere uygun).
- Ayırıcı "veya e-posta ile".
- E-posta ve Şifre input (48px, radius 12, surface, 1px border; etiket 13 muted). Şifrede "Göster/Gizle" brandText butonu.
- "Şifremi unuttum" sağa hizalı link, "Giriş yap" brand dolgu buton, en altta "Hesabın yok mu? Kayıt ol".

### 6. Emirler
- Header "Emirler" 24/600. Segment (44px, 2 kolon): "Bekleyen · {n}" / "Geçmiş" — seçili stil Emir ekranındaki segmentle aynı (raised + gölge).
- Satır (padding 12/16, alt border): yön etiketi "ALIŞ"/"SATIŞ" (11/600, ls .04em, surface bg, 1px border, radius 6, **nötr renk**) + sembol 15/600; altında "Limit · Gün · 20 × ₺310,00" 13 muted; zaman 13 muted. Sağda tutar 15/500.
- Bekleyen: sağ altta "İptal et" (brandText 15/500, 44px dokunma alanı). İptal → emir Geçmiş'in en üstüne "İptal edildi · Şimdi" olarak taşınır.
- Geçmiş: durum satırı 6px nokta + durum (Gerçekleşti = brand nokta + text; Süresi doldu / İptal edildi = muted nokta + muted metin, tutar da muted). Gerçekleşmiş satışlarda tutar altında K/Z (13/500 renkli) + "Gerçekleşen K/Z" 11 muted.
- Boş bekleyen: "Bekleyen emrin yok" 17/600 + açıklama 15 muted.

### 7. Profil
- Header "Profil". Kullanıcı: 56px daire avatar (brandSubtle bg, baş harfler brandText 20/600), ad 17/600, e-posta 13 muted.
- Hesap kartı (surface, radius 16, padding 16): "Sanal hesap değeri" 13 muted, equity 24/600, "Başlangıç ₺100.000,00 · {tarih}" 13 muted. "Hesabı sıfırla" outline 44px → kart içinde onay: uyarı metni + Vazgeç (outline) / Sıfırla (text renk dolgu, bg renk metin). Sıfırla için kırmızı kullanılmaz.
- Bölüm başlıkları 13/500 muted: Görünüm, Bildirimler, Diğer.
- Görünüm: Tema segmenti Sistem/Açık/Koyu (200×44); Değişim gösterimi Yüzde/Tutar (200×44) — takip listesindeki global toggle ile aynı state.
- Bildirimler: switch 51×31 (açık = brand, kapalı = #D5D9E0 / koyu #3A4250, knob 27px beyaz, 200ms): "Emir gerçekleşince" (varsayılan açık), "Fiyat alarmları" (kapalı).
- Diğer: 48px satırlar — Yardım ve destek ›, Gizlilik ve kullanım koşulları ›, Sürüm 1.0.0.
- "Çıkış yap" outline 48px, text rengi.

### 8. Sembol ekle (sheet)
- Takip listesindeki + butonundan açılan page sheet. Arka plan karartılır (açık #3A3F47, koyu #05070B); sheet 8px aşağıdan başlar, üst köşeler 12px radius.
- Tutamaç 36×5 (border rengi, radius 3). Header: "Sembol ekle" 20/600, altında "Takip listende {n} hisse" 13 muted; sağda "Bitti" (brandText 17/600, 44px).
- Arama: 44px, radius 12, surface bg, 1px border (takip listesi aramasıyla aynı; yeşil çerçeve yok). Açılışta otomatik odaklı. Metin varken sağda × temizle (32px).
- Bölüm etiketi 13/500 muted: sorgu boşsa "Sık aranan", doluysa "Sonuçlar".
- Satır (padding 8/16, alt border): sembol 15/600 + isim 13 muted (ellipsis) · fiyat 15/500 + değişim 13/500 renkli · buton.
- Buton: 44px dokunma alanı, görsel 88×34 radius 10, 15/600. "Ekle" = şeffaf bg, 1px border, brandText. "Eklendi" = surface bg, muted metin. 150ms bg geçişi.
- Sonuç yok: "“{sorgu}” için sonuç yok" 17/600 + "Sembolü (ör. THYAO) veya şirket adını kontrol et." 15 muted.

## State
- Takip: `query`, `showAmount`, `selected`, canlı fiyat map + flash map.
- Detay: `timeframe` (1G|1H|1A|3A|1Y|5Y), `chartType` (candle|line), `selectedIndex`.
- Emir: `side`, `type`, `tif`, `qty`, `limitPrice`; türetilen tutar/komisyon/toplam/maxQty.
- Giriş: `showPassword`.
- Emirler: `ordersTab` (Bekleyen|Geçmiş), `pending[]`, `history[]`.
- Sembol ekle: `addQuery`, `watchlist[]` (takip listesiyle ortak; Ekle/Eklendi bunu değiştirir).
- Profil: `themePref` (Sistem|Açık|Koyu), `showAmount` (takip ile ortak), `notifyFills`, `notifyAlerts`, `resetConfirm`.
- Veri: HTML'deki fiyatlar/mumlar mock; gerçek piyasa verisi ve sanal hesap API'si ile değiştirilmeli.

## Assets
Harici görsel yok. İkonlar geçici — kod tabanının ikon setiyle değiştirin. Apple/Google logoları eklenecek.

## Files
- `Borsa Simulasyon.dc.html` — tüm ekranlar (Tur 4: sembol ekle; Tur 3: emirler/profil; Tur 2: detay/emir/giriş; Tur 1: takip/portföy), açık+koyu.
- `support.js` — HTML'in çalışması için runtime.
- `DESIGN_SYSTEM.md` — orijinal tasarım sistemi.
