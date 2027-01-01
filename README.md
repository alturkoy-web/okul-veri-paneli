# Okul Veri Paneli

Not ve devamsızlık tablosunu grafiklere ve anlaşılır bir özete çeviren, tarayıcıda çalışan küçük bir panel. Amacı, bir öğretmenin "kime, hangi derste destek gerekiyor?" sorusuna tablo satırları arasında kaybolmadan cevap bulması.

![Panelin ekran görüntüsü](ekran-goruntusu.png)

## Neler yapıyor?

- Derslere ve sınıflara göre not ortalamasını gösterir.
- Devamsızlık ile not arasındaki ilişkiyi grafikle ve tek cümleyle açıklar.
- Notu düşük veya devamsızlığı yüksek öğrencileri nedeniyle birlikte listeler.
- Not ve devamsızlık sınırlarını değiştirmeye, sınıfa göre filtrelemeye izin verir.

## Nasıl kullanılır?

1. Yeşil **Code** düğmesinden **Download ZIP** ile projeyi indir ve klasöre çıkar.
2. `index.html` dosyasını tarayıcıda aç. Kurulum gerekmez.
3. Örnek veriyle dene veya **CSV yükle** ile kendi tablonu aç.

## CSV dosyası nasıl olmalı?

İlk satırda `ogrenci`, `sinif` ve `devamsizlik` başlıkları bulunmalı. Diğer sütunlar ders sayılır (`no` sütunu varsa atlanır). Notlar 0-100 arasında olmalı, boş notlar ortalamaya katılmaz. Hazır örnek: [`ornek-veri.csv`](ornek-veri.csv)

## Gizlilik

- Yüklenen dosya yalnızca tarayıcıda işlenir, bir sunucuya gönderilmez.
- Depodaki bütün veriler uydurmadır. Gerçek öğrenci verisini bu depoya yüklemeyin.

## Sınırları

- Destek listesi iki basit kurala dayanır: not sınırı ve devamsızlık sınırı. İçinde yapay zeka tahmini yoktur, öğrenci hakkında karar vermek için tek başına kullanılmamalıdır.
- Genel ortalama ders saatlerine göre ağırlıklandırılmaz, resmi karne ortalamasından farklı çıkabilir.

## Nasıl yapıldı?

Proje, Yapay Zeka Operatörlüğü öğrencisi [@alturkoy-web](https://github.com/alturkoy-web) tarafından yapay zeka asistanı Claude ile birlikte geliştiriliyor. Kodu Claude yazdı. Proje konusunun ve kapsamının onayı proje sahibine ait.

Kullanılanlar: HTML, CSS, JavaScript. Hazır kütüphane kullanılmadı.
