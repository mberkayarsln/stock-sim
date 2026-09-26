# Akışlar — Borsa Simülasyon

İşaretler:
- **[T]** Tasarımda çalışıyor (HTML'de denenebilir).
- **[Ö]** Öneri: tasarımda buton var ama ekran geçişi prototiplenmedi (ekranlar statik). Kod bu tanıma göre yazılmalı; farklı istenirse güncellenir.

## Uygulama açılışı
- Oturum yok → **Giriş**. [Ö]
- Oturum var → **Takip listesi** (Takip sekmesi). [Ö]

## Alt tab bar (Takip listesi, Portföy ve diğer ana ekranlarda)
- Takip → Takip listesi. [Ö]
- Portföy → Portföy. [Ö]
- Emirler → Emirler ekranı. [Ö]
- Profil → Profil ekranı. [Ö]
- Aktif sekmeye tekrar basınca liste en üste kayar. [Ö]

## 1. Giriş
- **Apple ile devam et** → Apple Sign-In sheet'i açılır. Başarılıysa Takip listesine geçer; hata olursa ekranda hata mesajı çıkar. [Ö]
- **Google ile devam et** → Google OAuth açılır, sonuç Apple ile aynı. [Ö]
- **E-posta / Şifre** alanları → klavye açılır; e-posta alanında e-posta klavyesi. [Ö]
- **Göster / Gizle** → şifreyi açık metin ↔ gizli arasında değiştirir. [T]
- **Şifremi unuttum** → Şifre sıfırlama ekranı (e-posta gir, link gönder). **Tasarlanmadı.** [Ö]
- **Giriş yap** → doğrulama yapılır (boş alan, geçersiz e-posta, şifre < 8 karakter). Hatalar ilgili alanın altında gösterilir; buton loading olur. Başarılıysa Takip listesine geçer. [Ö]
- **Kayıt ol** → Kayıt ekranı. **Tasarlanmadı.** İlk kayıtta sanal hesaba ₺100.000 tanımlanır. [Ö]

## 2. Takip listesi
- **Arama kutusu** → yazdıkça listeyi sembole ve şirket adına göre filtreler (Türkçe büyük/küçük harf duyarsız). [T]
- **Arama sonucu boşsa** → "“sorgu” listende yok" mesajı ve **Sembol ara ve ekle** butonu çıkar. Butona basınca Sembol ekle sheet'i, sorgu önceden doldurulmuş olarak açılır. [T] + [Ö]
- **+ (sağ üst)** → **Sembol ekle** sheet'i açılır. [Ö]
- **Satıra basmak** → o hissenin **Hisse detay** ekranı push ile açılır. Tasarımda satır yalnızca seçili görünüme geçiyor. [T] + [Ö]
- **Fiyatın altındaki değişim değerine basmak** → tüm listede yüzde ↔ tutar gösterimini değiştirir. Satıra basma olarak sayılmaz, detay açılmaz. [T]
- **Canlı fiyat** → fiyat değişince arkası kısa süre yeşil/kırmızı flash yapar (~450 ms). Hareket azaltma açıksa flash yapılmaz. [T]
- Satırı sola kaydırmak → "Kaldır" (takip listesinden çıkarır). [Ö]
- Aşağı çekip yenilemek → fiyatları yeniler. [Ö]

## 3. Hisse detay
- **‹ Geri** → önceki ekrana döner. [Ö]
- **★** → takip listesine ekler / listeden çıkarır. Dolu yıldız listede olduğunu gösterir. [Ö]
- **Zaman sekmeleri 1G · 1H · 1A · 3A · 1Y · 5Y** → grafik verisini, eksen değerlerini ve fiyat altındaki dönem değişimini ("bugün", "son 1 ay"…) değiştirir. Seçim son muma sıfırlanır. [T]
- **Grafik tipi butonu (sekmelerin sağında)** → mum ↔ çizgi grafik arasında geçer. İkon her zaman geçilecek modu gösterir. [T]
- **Mum veya noktaya dokunmak** → o noktayı seçer: dikey çizgi çıkar ve üstteki A/Y/D/K satırı o mumun değerlerini gösterir. [T]
  - Kodda: basılı tutup sürükleyince seçim parmağı takip etsin; bırakınca son muma dönsün. [Ö]
- **Al** → **Emir** ekranı modal/sheet olarak açılır, yön = Al. [Ö]
- **Sat** → Emir ekranı yön = Sat ile açılır. Pozisyon yoksa Sat butonu pasif olur. [Ö]
- "Portföyünde" alanı yalnızca pozisyon varsa gösterilir. [Ö]

## 4. Emir (modal / sheet)
- **×** → emri göndermeden kapatır. [Ö]
- **Al / Sat segmenti** → yönü değiştirir. Değişenler: miktar açıklaması, limit fiyat açıklaması, toplam etiketi ve gönder butonunun metni. Sat'a geçince miktar portföydeki adetle sınırlanır. [T]
- **Market / Limit** → Limit seçilince **Limit fiyat** satırı açılır, Market'te gizlenir. Tahmini tutar Limit'te limit fiyattan, Market'te son fiyattan hesaplanır. [T]
- **Gün / GTC** → emrin süresini seçer; alttaki açıklama değişir. [T]
- **− / +** → miktarı 1'er azaltır/artırır. Alt sınır 1. Üst sınır Al'da nakdin yettiği adet, Sat'ta sahip olunan adet. [T]
  - Kodda: miktar değerine basınca sayısal klavye açılsın, elle girilebilsin; basılı tutunca hızlı artsın. [Ö]
- **Limit fiyat alanı** → ondalık klavye açılır, virgüllü giriş (310,00). Tutar anlık güncellenir. [T]
- **Tahmini tutar / Komisyon (%0,04) / Toplam** → her değişiklikte yeniden hesaplanır. [T]
- **Alış / Satış emrini gönder** → [Ö]
  1. Doğrulama: yetersiz nakit/adet veya geçersiz limit fiyat varsa buton pasif olur ve hata metni gösterilir.
  2. Onay sheet'i açılır (özet + "Onayla"). **Tasarlanmadı.**
  3. Onaylanınca emir gönderilir, modal kapanır ve toast gösterilir ("Emir iletildi" / "Emir gerçekleşti").
  4. Market emri hemen simüle edilir; portföy ve nakit güncellenir. Limit emri bekleyen emir olarak Emirler sekmesine düşer.
  5. Gün emri seans sonunda iptal olur; GTC emri iptal edilene kadar bekler.

## 5. Portföy
- **Pozisyon satırına basmak** → o hissenin Hisse detay ekranını açar. [Ö]
- **Canlı fiyat** → Güncel fiyat flash yapar. K/Z, toplam varlık ve Bugün değerleri anlık yeniden hesaplanır. [T]
- **Sanal hesap** pill'i → bilgi amaçlı, tıklanmaz. [Ö]
- Pozisyon yoksa → boş durum: "Henüz pozisyonun yok" + Takip listesine giden buton. **Tasarlanmadı.** [Ö]
- Aşağı çekip yenilemek → portföyü yeniler. [Ö]

## 6. Emirler
- **Bekleyen / Geçmiş segmenti** → listeyi değiştirir. Bekleyen etiketinde emir sayısı yazar. [T]
- **İptal et** → emir Bekleyen'den çıkar, Geçmiş'in en üstüne "İptal edildi" olarak eklenir. [T]
  - Kodda: önce onay sheet'i açılsın ("THYAO alış emrini iptal et?"), onaylanınca toast gösterilsin. [Ö]
- **Emir satırına basmak** → Emir detay sheet'i açılır (tüm alanlar ve durum geçmişi). Bekleyen emirde "Düzenle" ile Emir ekranı dolu alanlarla açılır. **Tasarlanmadı.** [Ö]
- **Sembole basmak** → Hisse detay. [Ö]
- Bekleyen liste boşsa → "Bekleyen emrin yok" boş durumu çıkar. [T]
- Limit emir gerçekleşince → Bekleyen'den Geçmiş'e "Gerçekleşti" olarak geçer ve bildirim gider (Emir gerçekleşince anahtarı açıksa). Gün emri seans sonunda "Süresi doldu" olur. [Ö]
- Aşağı çekip yenilemek → listeyi yeniler. [Ö]

## 7. Profil
- **Hesabı sıfırla** → kart içinde onay açılır. **Vazgeç** onayı kapatır. **Sıfırla** tüm pozisyon ve emirleri siler, nakdi ₺100.000'e döndürür, Portföy'e yönlendirir ve toast gösterir. [T] (onay) + [Ö] (işlem)
- **Tema: Sistem / Açık / Koyu** → uygulama temasını hemen değiştirir, cihazda saklanır. Sistem seçiliyse cihaz ayarını takip eder. [T] (seçim) + [Ö] (uygulama)
- **Değişim gösterimi: Yüzde / Tutar** → takip listesindeki değişim gösterimini değiştirir. Listedeki değişime dokunmakla aynı state'i kullanır. [T]
- **Emir gerçekleşince** switch'i → push bildirimini açar/kapatır. İlk açılışta OS bildirim izni istenir. [T] (switch) + [Ö] (izin)
- **Fiyat alarmları** switch'i → alarm bildirimlerini açar/kapatır. Alarm kurma ekranı **tasarlanmadı**. [T] + [Ö]
- **Yardım ve destek** → yardım sayfası / destek e-postası. [Ö]
- **Gizlilik ve kullanım koşulları** → uygulama içi tarayıcı. [Ö]
- **Çıkış yap** → onay sorulur, oturum kapanır ve Giriş ekranı açılır (geri tuşu ile geri dönülemez). [Ö]

## 8. Sembol ekle (sheet)
- Açılınca arama kutusu odaklanır ve klavye açılır. [Ö]
- **Arama boşken** → "Sık aranan" listesi gösterilir. [T]
- **Yazdıkça** → tüm BIST sembollerinde, sembol ve şirket adına göre Türkçe büyük/küçük harf duyarsız arar. Kodda debounce ~250 ms, sonuçlar API'den gelir. [T] + [Ö]
- **×** → sorguyu temizler, Sık aranan listesine döner. [T]
- **Ekle** → sembol hemen takip listesinin sonuna eklenir, buton "Eklendi" olur. Sheet kapanmaz, birden fazla sembol eklenebilir. Hafif haptic. [T] + [Ö]
- **Eklendi** → sembolü takip listesinden çıkarır, buton tekrar "Ekle" olur. [T]
- **Satırın kendisine basmak** (buton dışı) → Hisse detay açılır. [Ö]
- **Bitti** veya aşağı kaydırmak → sheet kapanır, takip listesi güncel haliyle görünür. [Ö]
- Sonuç yoksa → "“sorgu” için sonuç yok" boş durumu çıkar. [T]
- Arama hatası / bağlantı yok → hata mesajı ve "Tekrar dene" butonu. **Tasarlanmadı.** [Ö]

## Hesaplama kuralları (kodda aynen)
- Nakit = başlangıç (₺100.000) − açık pozisyonların maliyeti + gerçekleşmiş K/Z.
- Toplam varlık = nakit + Σ(adet × güncel fiyat).
- Gerçekleşmemiş K/Z = Σ(adet × (güncel − ort. maliyet)); yüzde = güncel / ort. maliyet − 1.
- Bugün = Σ(adet × (güncel − önceki kapanış)).
- Komisyon = tutar × 0,0004. Al toplamı = tutar + komisyon; Sat net geliri = tutar − komisyon.
- Renk: pozitif kâr yeşili, negatif zarar kırmızısı, sıfır muted. İşaret + / − (U+2212). Ok ikonu kullanılmaz.

## Tasarlanmamış ekranlar (kod yazılmadan önce tasarlanmalı)
Kayıt, Şifre sıfırlama, Emir onay sheet'i, Emir detay sheet'i, İptal onayı, Fiyat alarmı kurma, boş portföy, hata/loading durumları.
