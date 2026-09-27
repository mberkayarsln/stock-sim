# Akışlar — Borsa Simülasyon

- **[T]** HTML'de çalışıyor. **[Ö]** Öneri: ekranlar statik yan yana; geçiş kodda bu tanıma göre yazılmalı.

## Açılış ve navigasyon
- Oturum yok → **Giriş**; oturum var → **Ana sayfa**. [Ö]
- Tab bar: Ana sayfa · Keşfet · Emirler · Profil. Her sekme kendi stack'i. Aktif sekmeye tekrar basınca stack köküne döner / en üste kayar. [Ö]
- Stack'ler: Ana sayfa → Takip ettiklerim → Hisse detay. Keşfet → Arama → Hisse detay. Profil → Ayarlar. Emir her yerden modal. [Ö]

## Giriş
- Apple / Google ile devam et → OAuth; başarılıysa Ana sayfa. [Ö]
- Göster/Gizle → şifre görünürlüğü. [T]
- Giriş yap → doğrulama (boş alan, geçersiz e-posta, şifre < 8); hata alan altında; buton loading. [Ö]
- Şifremi unuttum, Kayıt ol → **tasarlanmadı**. İlk kayıtta hesaba ₺100.000. [Ö]

## Ana sayfa
- TL / USD / EUR satırı → büyük bakiye ve PnL o para birimine çevrilir; seçim saklanır. [T]
- Bildirim zili → Bildirimler (push). Zildeki nokta okunmamış varken görünür. [Ö]
- Varlık satırı → Hisse detay. [Ö]
- Canlı fiyat → varlık satırı flash, değerler yeniden hesaplanır. [T]
- Takip ettiklerim satırı → Takip ettiklerim (push). [Ö]
- Aşağı çekip yenile. [Ö]
- Varlık yoksa boş durum (**tasarlanmadı**): "Henüz varlığın yok" + Keşfet'e yönlendiren buton. [Ö]

## Bildirimler
- ← → Ana sayfa. [Ö]
- Tümü / Emirler / Alarmlar → liste filtrelenir. [T]
- Bildirime dokun → okundu olur [T] ve ilgili ekrana gider: emir → Emirler (ilgili sekme), alarm → Hisse detay, özet → Ana sayfa. [Ö]
- Tümünü okundu say → hepsi okundu; buton kaybolur. [T]
- Sola kaydır → sil. Aşağı çekip yenile. [Ö]
- Bildirimler push olarak da gelir (Ayarlar'daki anahtarlara göre). [Ö]

## Takip ettiklerim
- ← → Ana sayfa. [Ö]
- 1G · 1H · 1A · 3A · 1Y → tüm satırlardaki değişim yüzdesi o döneme göre. [T]
- Satır → Hisse detay. [Ö]
- ⋯ → menü: Düzenle (sürükle-sırala, sil). [Ö] Satırı sola kaydır → "Kaldır". [Ö]
- Ekleme: Hisse detay'daki ★ ile. Ayrı ekle ekranı yok.
- Boş liste → "Listen boş" boş durumu. [T]

## Keşfet
- Arama kutusu → Arama ekranı (klavye açık). [T görünüm] [Ö geçiş]
- Endeks öğesi → endeks detayı (**tasarlanmadı**, şimdilik tıklanmaz). [Ö]
- Popüler / Hacim / Yükselen / Düşen → liste değişir (ilk 6). [T]
- Satır → Hisse detay. [Ö]

## Arama
- Yazdıkça filtre (sembol + şirket adı, Türkçe büyük/küçük harf duyarsız). Kodda API + ~250ms debounce. [T] + [Ö]
- × → sorguyu temizler. Vazgeç → Keşfet. [T] / [Ö]
- Son görüntülenenler: detayına bakılan hisseler başa eklenir (max ~10, cihazda). Temizle → listeyi boşaltır. [T]
- Sonuç → Hisse detay. [Ö]

## Hisse detay
- ‹ → geri. ★ → takip listesine ekle/çıkar (hafif haptic). [Ö]
- Zaman sekmeleri, grafik tipi, mum seçimi → çalışıyor. [T] Basılı tutup sürükleme ile seçim. [Ö]
- Al / Sat → Emir modalı ilgili yönde. Pozisyon yoksa Sat pasif. [Ö]

## Emir (modal)
- × → kapat. Al/Sat, Market/Limit, Gün/GTC, −/+, limit fiyat, özet → çalışıyor. [T]
- Miktara dokununca sayısal klavye. [Ö]
- Gönder → doğrulama → onay sheet'i (**tasarlanmadı**) → modal kapanır + toast. Market hemen gerçekleşir (nakit ve varlıklar güncellenir); Limit Emirler > Bekleyen'e düşer. Gün emri seans sonunda "Süresi doldu". [Ö]

## Emirler
- Bekleyen / Geçmiş. İptal et → Geçmiş'e "İptal edildi". [T] Kodda önce onay. [Ö]
- Emir satırı → emir detay sheet'i (**tasarlanmadı**). [Ö]

## Profil / Ayarlar
- Hesabı sıfırla → kart içi onay [T]; Sıfırla → pozisyon/emirler silinir, nakit ₺100.000, Ana sayfa + toast. [Ö]
- Kişisel bilgiler, Şifre ve güvenlik, Ayarlar → push. Çıkış yap → onay, Giriş. [Ö]

## Kişisel bilgiler
- Alanlar düzenlenir; Kaydet yalnızca değişiklik varsa ve e-posta geçerliyse aktif. [T]
- Kaydet → API'ye gönderilir, "Bilgilerin kaydedildi" bandı. [T] E-posta değiştiyse doğrulama e-postası gider; doğrulanana kadar eski e-posta geçerli. [Ö]
- Kaydedilmemiş değişiklikle geri → "Değişiklikler kaydedilmesin mi?" onayı. [Ö]
- Kullanıcı adı benzersiz olmalı; alınmışsa alan altında hata. [Ö]
- Hesabı sil → onay ekranı (**tasarlanmadı**). [Ö]

## Şifre ve güvenlik
- Şifre alanları → kurallar anında işaretlenir; Göster/Gizle tüm alanlara uygulanır. [T]
- Şifreyi güncelle → mevcut şifre sunucuda doğrulanır; yanlışsa "Mevcut şifre hatalı". Başarıda alanlar temizlenir, diğer oturumlar kapatılsın mı diye sorulabilir. [T] + [Ö]
- Face ID → açarken biyometrik doğrulama istenir. [T switch] [Ö]
- İki adımlı doğrulama → açarken telefona SMS kodu gönderilir, kod girme sheet'i (**tasarlanmadı**). [Ö]
- Apple / Google Bağla → OAuth. Bağlantıyı kaldır → onay; tek giriş yöntemiyse engellenir. [T] + [Ö]
- Oturum "Çıkış yap" / "Diğer tüm oturumlardan çık" → oturum listeden düşer (onay sorulabilir). [T] + [Ö]
- Tema, Değişim gösterimi (tüm listelerde yüzde ↔ tutar), bildirim anahtarları → çalışıyor. [T] OS bildirim izni ilk açılışta. [Ö]

## Tasarlanmamış (kodlamadan önce tasarlanmalı)
Kayıt, Şifre sıfırlama, Hesap silme, 2FA kod sheet'i, Emir onay sheet'i, Emir detay sheet'i, İptal onayı, Fiyat alarmı kurma, Ana sayfa boş varlık durumu, Takip ettiklerim düzenleme modu, loading/hata durumları.
