'use strict';
/* Doğru cevaba yakın yanlış şıklar. İnternete bir şey göndermez; kelimeler gruplar halinde burada durur.
   Her satır birbirine en yakın kelimelerin grubudur. */
const BANKA = {
  yemek: { soru: /yeme[kğ]|yiyecek|yerim|menü|kahvaltı|aç(ık|ken)|sipariş/, g: ['Mantı|Makarna|Lazanya|Erişte|Noodle|Ravioli', 'İskender|Adana kebap|Urfa kebap|Döner|Beyti|Şiş kebap|Tantuni|Cağ kebabı', 'Lahmacun|Pide|Pizza|Gözleme|Börek|Su böreği|Çiğ börek', 'Tost|Sandviç|Hamburger|Kumru|Simit|Dürüm|Hot dog', 'Karnıyarık|İmam bayıldı|Musakka|Türlü|Kuru fasulye|Nohut|Pilav|Taze fasulye', 'Yaprak sarma|Biber dolması|Lahana sarması|Midye dolma|İçli köfte', 'Köfte|Izgara tavuk|Biftek|Hünkar beğendi|Tas kebabı|Kuzu tandır', 'Sushi|Ramen|Pad thai|Taco|Burrito|Falafel', 'Balık ekmek|Hamsi|Levrek|Somon|Karides|Kalamar', 'Mercimek çorbası|Ezogelin|Yayla çorbası|İşkembe|Tarhana|Domates çorbası', 'Menemen|Omlet|Sucuklu yumurta|Çılbır|Haşlanmış yumurta', 'Çiğ köfte|Kokoreç|Kumpir|Söğüş|Midye tava'] },
  tatli: { soru: /tatlı|pasta|dondurma|çikolata/, g: ['Baklava|Künefe|Kadayıf|Şekerpare|Şöbiyet|Katmer', 'Sütlaç|Kazandibi|Profiterol|Magnolia|Muhallebi|Aşure|Supangle', 'Cheesecake|Tiramisu|Brownie|Sufle|Waffle|San Sebastian|Trileçe', 'Çikolata|Gofret|Lokum|Bisküvi|Kurabiye', 'Çikolatalı|Vanilyalı|Çilekli|Limonlu|Karamelli|Fıstıklı|Sade'] },
  icecek: { soru: /içece[kğ]|içerim|içki|kahve(m|yi)/, g: ['Çay|Türk kahvesi|Filtre kahve|Sıcak çikolata|Salep|Bitki çayı', 'Latte|Americano|Espresso|Cappuccino|Mocha|Flat white|Cold brew', 'Ayran|Kola|Limonata|Soda|Meyve suyu|Şalgam|Su|Gazoz|Ice tea', 'Rakı|Bira|Şarap|Viski|Votka|Cin tonik|Tekila', 'Sade|Orta şekerli|Şekerli|Az şekerli|Sütlü|Sütlü ve şekerli'] },
  meyve: { soru: /meyve|sebze/, g: ['Elma|Armut|Muz|Portakal|Mandalina|Greyfurt|Nar', 'Çilek|Kiraz|Vişne|Böğürtlen|Yaban mersini|Dut|Üzüm', 'Karpuz|Kavun|Şeftali|Kayısı|Erik|İncir|Mango|Ananas', 'Patlıcan|Kabak|Bamya|Ispanak|Brokoli|Karnabahar|Pırasa|Kereviz'] },
  hayvan: { soru: /hayvan/, g: ['At|Eşek|Zebra|Deve|İnek|Geyik', 'Kedi|Köpek|Hamster|Tavşan|Papağan|Muhabbet kuşu|Balık', 'Aslan|Kaplan|Panter|Çita|Kurt|Ayı|Tilki', 'Kartal|Baykuş|Şahin|Martı|Karga|Penguen|Flamingo', 'Yılan|Örümcek|Akrep|Hamam böceği|Fare|Kertenkele|Arı', 'Yunus|Köpek balığı|Balina|Ahtapot|Kaplumbağa|Fok', 'Fil|Zürafa|Panda|Koala|Kanguru|Maymun|Tembel hayvan'] },
  renk: { soru: /renk|rengi/, g: ['Mavi|Lacivert|Turkuaz|Yeşil|Haki', 'Kırmızı|Bordo|Pembe|Turuncu|Mor|Lila|Sarı', 'Siyah|Beyaz|Gri|Kahverengi|Bej'] },
  sehir: { yer: 1, soru: /şehir|şehr|nereli|memleket|nerede yaşa/, g: ['İstanbul|Ankara|İzmir|Bursa|Eskişehir', 'Antalya|Muğla|Aydın|Mersin|Adana|Çanakkale|Balıkesir', 'Trabzon|Rize|Samsun|Ordu|Artvin|Giresun|Sinop', 'Gaziantep|Diyarbakır|Mardin|Şanlıurfa|Hatay|Adıyaman', 'Konya|Kayseri|Sivas|Nevşehir|Çorum|Yozgat', 'Erzurum|Kars|Van|Erzincan|Malatya|Elazığ', 'Bodrum|Çeşme|Kaş|Fethiye|Marmaris|Datça|Alaçatı|Bozcaada|Olimpos', 'Kadıköy|Beşiktaş|Üsküdar|Şişli|Bakırköy|Taksim|Karaköy|Moda', 'Paris|Roma|Londra|Barselona|Amsterdam|Berlin|Viyana|Prag', 'New York|Tokyo|Dubai|Los Angeles|Seul|Bangkok|Sidney|Miami'] },
  ulke: { yer: 1, soru: /ülke|nereye|yurt dış|ışınlan|tatile/, g: ['Japonya|Güney Kore|Çin|Tayland|Vietnam|Singapur|Endonezya', 'İtalya|İspanya|Fransa|Portekiz|Yunanistan|Hırvatistan', 'Almanya|Hollanda|Belçika|Avusturya|İsviçre|İngiltere|İrlanda', 'Norveç|İsveç|Finlandiya|Danimarka|İzlanda', 'Brezilya|Arjantin|Meksika|Peru|Küba|Kolombiya', 'Amerika|Kanada|Avustralya|Yeni Zelanda', 'Mısır|Fas|Tunus|Kenya|Güney Afrika', 'Maldivler|Bali|Hawaii|Seyşeller|Mauritius', 'Ay|Mars|Jüpiter|Satürn|Venüs'] },
  takim: { soru: /takım/, g: ['Galatasaray|Fenerbahçe|Beşiktaş|Trabzonspor', 'Göztepe|Bursaspor|Eskişehirspor|Samsunspor|Altay|Konyaspor', 'Barcelona|Real Madrid|Atletico Madrid|Liverpool|Arsenal|Chelsea|Manchester United|Bayern Münih|Juventus|Milan|Inter'] },
  spor: { soru: /spor|egzersiz/, g: ['Futbol|Basketbol|Voleybol|Hentbol|Tenis|Padel', 'Yüzme|Koşu|Bisiklet|Yürüyüş|Fitness|Pilates|Yoga', 'Boks|Kick boks|Judo|Karate|Güreş|Tekvando', 'Kayak|Snowboard|Sörf|Dalış|Kaykay|Dağcılık'] },
  arac: { soru: /araba|araç|piyango|ilk ne al|zengin/, g: ['Araba|Motor|Tekne|Karavan|Uçak|Helikopter|Yat|Bisiklet', 'Ev|Arsa|Yazlık|Villa|Bağ evi|Çiftlik|Ada', 'Telefon|Bilgisayar|Oyun konsolu|Tablet|Kamera|Televizyon', 'Clio|Corolla|Egea|Civic|Megane|Polo|Golf|Astra|Focus|Fiesta', 'BMW|Mercedes|Audi|Porsche|Ferrari|Tesla|Volvo', 'Tofaş|Doğan|Şahin|Kartal|Murat 124|Renault 12'] },
  uygulama: { soru: /uygulama|telefonda|sosyal medya/, g: ['Instagram|TikTok|X|YouTube|Snapchat|Facebook|Reddit', 'WhatsApp|Telegram|Discord|Mesajlar', 'Netflix|Spotify|Disney+|Twitch|Prime Video', 'Trendyol|Hepsiburada|Getir|Yemeksepeti|Amazon|Sahibinden|Letgo', 'ChatGPT|Claude|Gemini|Google|Haritalar'] },
  film: { soru: /film|dizi|izle/, g: ['Yüzüklerin Efendisi|Harry Potter|Star Wars|Hobbit|Narnia|Matrix|Dune', 'Esaretin Bedeli|Baba|Dövüş Kulübü|Yeşil Yol|Forrest Gump|Ucuz Roman', 'Inception|Interstellar|Joker|Kara Şövalye|Gladyatör|Titanik|Avatar', 'G.O.R.A.|A.R.O.G|Recep İvedik|Hababam Sınıfı|Organize İşler|Kolpaçino|Vizontele', 'Breaking Bad|Game of Thrones|Peaky Blinders|Prison Break|Dark|Vikings|Lost', 'Friends|How I Met Your Mother|The Office|Big Bang Theory|Modern Family', 'Leyla ile Mecnun|Avrupa Yakası|Kurtlar Vadisi|Ezel|Behzat Ç.|Çocuklar Duymasın|Yaprak Dökümü|Gibi', 'Korku|Komedi|Aksiyon|Dram|Romantik|Bilim kurgu|Belgesel|Animasyon'] },
  muzik: { soru: /müzik|şarkı|dinle|konser|enstrüman|çal(arım|mak)/, g: ['Rock|Metal|Pop|Rap|Caz|Elektronik|Arabesk|Klasik müzik|Türkü', 'Gitar|Piyano|Keman|Davul|Bağlama|Bas gitar|Flüt|Ukulele', 'Tarkan|Sezen Aksu|Barış Manço|Müslüm Gürses|Ferdi Tayfur|Sertab Erener|Ajda Pekkan', 'Duman|Mor ve Ötesi|Athena|Manga|Pinhani|Yüzyüzeyken Konuşuruz', 'Ezhel|Ceza|Sagopa Kajmer|Şanışer|Motive|Uzi|Lvbel C5'] },
  meslek: { soru: /meslek|iş(im|i) |olmak ister|çocukken ne/, g: ['Doktor|Hemşire|Diş hekimi|Veteriner|Psikolog|Eczacı', 'Mühendis|Yazılımcı|Mimar|Tasarımcı|Veri analisti', 'Avukat|Öğretmen|Polis|Savcı|Asker|İtfaiyeci', 'Pilot|Astronot|Kaptan|Hostes|Şoför', 'Oyuncu|Şarkıcı|Futbolcu|Ressam|Yazar|Yönetmen', 'Aşçı|Barista|Garson|Pastacı|Çiftçi'] },
  hobi: { soru: /hobi|boş zaman|tatil anlay|hafta sonu|yetene[kğ]/, g: ['Yatmak|Uyumak|Dizi izlemek|Hiçbir şey yapmamak|Telefona bakmak', 'Kamp yapmak|Şehir gezmek|Denize girmek|Doğa yürüyüşü|Müze gezmek', 'Kitap okumak|Resim yapmak|Yemek yapmak|Oyun oynamak|Müzik dinlemek|Dans etmek|Fotoğraf çekmek', 'Taklit yapmak|Islık çalmak|Şarkı söylemek|Hokkabazlık|Hızlı yemek yemek|Her yerde uyuyabilmek'] },
  sabah: { soru: /sabah|uyanınca|kalkınca|yatmadan|gece/, g: ['Biraz daha uyurum|Alarmı ertelerim|Telefona bakarım|Tavana bakarım', 'Kahve yaparım|Çay koyarım|Su içerim|Kahvaltı hazırlarım|Sigara içerim', 'Duşa girerim|Yüzümü yıkarım|Dişimi fırçalarım|Pencereyi açarım|Yatağımı toplarım|Spor yaparım'] },
  sinir: { soru: /sinir|kız(ar|dır)|nefret|gıcık|tahammül/, g: ['Geç kalınması|Bekletilmek|Trafik|Sıra beklemek|Son dakika iptali', 'Yalan söylenmesi|Sözümün kesilmesi|Laf sokulması|Dinlenmemek|Arkamdan konuşulması', 'Ağzını şapırdatanlar|Yüksek sesle konuşanlar|Mesaja geç dönenler|Gürültü|Dağınıklık', 'Yalancılık|Kibir|Cimrilik|Bencillik|Saygısızlık|Dedikodu'] },
  korku: { soru: /kork/, g: ['Yükseklik|Karanlık|Kapalı alan|Uçak|Derin su|Asansör', 'Yalnız kalmak|Başarısız olmak|Sevdiklerimi kaybetmek|Unutulmak|Topluluk önünde konuşmak', 'Örümcek|Yılan|Hamam böceği|Köpek|Arı|Fare', 'Hayalet|Zombi|Palyaço|Cin|Uzaylı', 'Şarjımın bitmesi|İnternetin gitmesi|Pazartesi günü|Patronun araması'] },
  bulusma: { soru: /buluşma|geç kal|randevu/, g: ['Erken gelirim|Tam vaktinde gelirim|10 dakika geç kalırım|Yarım saat geç kalırım|Son anda iptal ederim|Yoldayım deyip evden çıkmam', 'Erken|Tam vaktinde|10 dakika geç|Yarım saat geç|Hiç gelmeden|En son'] },
  ozellik: { soru: /özelli[kğ]|karakter|nasıl bir|huy|tek kelime/, g: ['Sabırsız|İnatçı|Sinirli|Alıngan|Kıskanç|Üşengeç|Dağınık|Unutkan', 'Komik|Sakin|Neşeli|Cömert|Dürüst|Sadık|Zeki|Çalışkan|Utangaç'] },
  zaman: { soru: /mevsim|hangi ay|hangi gün|günü/, g: ['İlkbahar|Yaz|Sonbahar|Kış', 'Ocak|Şubat|Mart|Nisan|Mayıs|Haziran|Temmuz|Ağustos|Eylül|Ekim|Kasım|Aralık', 'Pazartesi|Salı|Çarşamba|Perşembe|Cuma|Cumartesi|Pazar', 'Sabah|Öğlen|Akşam|Gece yarısı|Öğleden sonra'] },
  burc: { soru: /bur[cç]/, g: ['Koç|Boğa|İkizler|Yengeç|Aslan|Başak|Terazi|Akrep|Yay|Oğlak|Kova|Balık'] },
  kisi: { soru: /kim(i|e|in|le|dir)?\b|isim|ismi|adı/, g: ['Annem|Babam|Kardeşim|Ablam|Abim|Anneannem|Dedem|Kuzenim', 'Ahmet|Mehmet|Mustafa|Emre|Can|Burak|Murat|Kerem|Ozan|Serkan', 'Ayşe|Fatma|Zeynep|Elif|Merve|Selin|Ece|Derya|Buse|Gizem'] },
  oyun: { soru: /oyun/, g: ['Valorant|CS2|League of Legends|Dota 2|PUBG|Fortnite|Call of Duty', 'GTA|Minecraft|FIFA|The Witcher 3|Red Dead Redemption 2|Skyrim|Elden Ring', 'Okey|Batak|Tavla|Satranç|Monopoly|Tabu|Uno|Pişti'] },
  evet: { soru: /^$/, g: ['Evet|Hayır|Bazen|Asla|Her zaman|Nadiren'] },
};
const oDus = s => s.toLocaleLowerCase('tr').replace(/["“”.,!?…]/g, '').replace(/\s+/g, ' ').trim();
const oKar = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
/* yer adlarında ek: Japonya'ya, İzmir'de, Paris'ten */
function oEk(ad, tur) {
  const unlu = ad.toLocaleLowerCase('tr').match(/[aeıioöuü]/g) || ['e'], k = 'aıou'.includes(unlu[unlu.length - 1]) ? 'a' : 'e', son = ad.toLocaleLowerCase('tr').slice(-1);
  if (tur === 'e') return `${ad}'${'aeıioöuü'.includes(son) ? 'y' : ''}${k}`;
  return `${ad}'${'fstkçşhp'.includes(son) ? 't' : 'd'}${k}${tur === 'den' ? 'n' : ''}`;
}
function oSayi(cevap, n) {
  const m = cevap.match(/\d+/); if (!m) return null;
  const v = +m[0], w = m[0].length, saat = /^\s*\d{1,2}[:.]\d{2}\s*$/.test(cevap), yil = w === 4 && v > 1900 && v < 2100;
  const adim = saat || yil || v <= 12 ? 1 : v < 40 ? 2 : v < 100 ? 4 : v < 300 ? 8 : 10 ** (w - 2) * 5;
  const enCok = saat ? 23 : Infinity, enAz = saat ? 0 : 1, c = [];
  for (const d of oKar([-3, -2, -1, 1, 2, 3, 4])) { const x = v + d * adim; if (x >= enAz && x <= enCok) c.push(cevap.replace(m[0], saat ? String(x).padStart(w, '0') : String(x))); }
  return c.slice(0, n);
}
/* Dönen: n adet şık ya da uygun bir şey bulunamazsa null */
function yanlisOner(soru, cevap, n, haric = []) {
  cevap = cevap.trim(); const s = soru.toLocaleLowerCase('tr'), a = oDus(cevap);
  const kucuk = cevap[0] === cevap[0].toLocaleLowerCase('tr') && cevap[0] !== cevap[0].toLocaleUpperCase('tr');
  const yasak = new Set([a, ...haric.map(oDus)]);
  if (/\d/.test(cevap) && !Object.values(BANKA).some(k => k.g.some(g => g.split('|').some(x => oDus(x) === a)))) return oSayi(cevap, n);
  let ek = null, kok = a; const e = a.match(/^(.+)['’](y?[ae]|[dt][ae]n?)$/);
  if (e) { kok = e[1]; ek = /n$/.test(e[2]) ? 'den' : /^[dt]/.test(e[2]) ? 'de' : 'e'; }
  const ekle = x => ek ? oEk(x, ek) : x;
  // 1) cevabın kendisi hangi grupta, 2) sorunun konusu
  let aday = null;
  for (const tam of [true, false]) for (const [ad, k] of Object.entries(BANKA)) for (const g of k.g) {
    const l = g.split('|'), var_ = l.some(x => { const y = oDus(x); return tam ? y === kok : y.length > 3 && (' ' + kok + ' ').includes(' ' + y + ' '); });
    if (var_ && (!tam && aday ? false : true)) { const puan = (tam ? 4 : 1) + (k.soru.test(s) ? 2 : 0); if (!aday || puan > aday.puan) aday = { puan, l, k }; }
  }
  if (!aday) { const k = Object.values(BANKA).find(k => k.soru.test(s) && (!ek || k.yer)); if (!k) return null; const g = oKar(k.g)[0].split('|'); aday = { l: g, k }; }
  const yakin = oKar(aday.l), uzak = oKar(aday.k.g.flatMap(g => g.split('|')).filter(x => !aday.l.includes(x))), out = [];
  for (const x of [...yakin, ...uzak]) { let y = ekle(x); if (yasak.has(oDus(y)) || yasak.has(oDus(x)) || oDus(x) === kok) continue; if (kucuk) y = y.toLocaleLowerCase('tr'); yasak.add(oDus(y)); out.push(y); if (out.length === n) break; }
  return out.length === n ? out : null;
}
if (typeof module !== 'undefined') module.exports = { yanlisOner };
