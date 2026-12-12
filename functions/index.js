const {onDocumentCreated} = require("firebase-functions/v2/firestore");
const {onTaskDispatched} = require("firebase-functions/v2/tasks");
const {initializeApp} = require("firebase-admin/app");
const {getFirestore, FieldValue} = require("firebase-admin/firestore");
const {getFunctions} = require("firebase-admin/functions");

initializeApp();
const db = getFirestore();

// Eklemeler bu süre boyunca toplanıp tek bildirimde gönderilir.
// Önceden eşin 15 ürün ekleyince 15 ayrı bildirim gidiyordu.
const TOPLAMA_SANIYE = 45;
// Kuyruğa eklenemeyen bekleyen kayıt odayı kilitlemesin
const ESKI_BEKLEYEN_MS = 10 * 60 * 1000;

// Bildirim metni alıcının uygulama dilinden seçilir (members/{uid}.lang)
const MESAJLAR = {
  tr: {
    tekBaslik: "🛒 Yeni Ürün Eklendi!",
    cokBaslik: (sayi) => `🛒 Listeye ${sayi} ürün eklendi`,
    tek: (a) => `${a} listeye eklendi`,
    iki: (a, b) => `${a} ve ${b} listeye eklendi`,
    cok: (a, b, kalan) => `${a}, ${b} ve ${kalan} ürün daha`,
  },
  en: {
    tekBaslik: "🛒 New Item Added!",
    cokBaslik: (sayi) => `🛒 ${sayi} items added to the list`,
    tek: (a) => `${a} was added to the list`,
    iki: (a, b) => `${a} and ${b} were added to the list`,
    cok: (a, b, kalan) => `${a}, ${b} and ${kalan} more`,
  },
};

const bekleyenRef = (roomCode) =>
  db.collection("rooms").doc(roomCode).collection("bildirim").doc("bekleyen");

const mesajOlustur = (mesaj, isimler) => {
  if (isimler.length === 1) {
    return {title: mesaj.tekBaslik, body: mesaj.tek(isimler[0])};
  }
  const body = isimler.length === 2 ?
    mesaj.iki(isimler[0], isimler[1]) :
    mesaj.cok(isimler[0], isimler[1], isimler.length - 2);
  return {title: mesaj.cokBaslik(isimler.length), body};
};

// Bekleyen eklemeleri alıp odadaki herkese tek bildirim gönderir.
// Her üye sadece başkalarının eklediklerini görür.
const bekleyenleriGonder = async (roomCode) => {
  if (typeof roomCode !== "string" || !/^[a-z0-9]{6}$/.test(roomCode)) {
    return;
  }
  const ref = bekleyenRef(roomCode);
  const bekleyenler = await db.runTransaction(async (tx) => {
    const kayit = await tx.get(ref);
    if (!kayit.exists) return [];
    tx.delete(ref);
    return kayit.get("urunler") || [];
  });
  if (bekleyenler.length === 0) return;

  try {
    const odaRef = db.collection("rooms").doc(roomCode);

    // Bu arada alınıp listeden silinen ürünler için bildirim gitmesin
    const urunSnaps = await db.getAll(
        ...bekleyenler.map((u) => odaRef.collection("items").doc(u.id)));
    const halaListede = bekleyenler.filter((u, i) => urunSnaps[i].exists);
    if (halaListede.length === 0) return;

    const members = await odaRef.collection("members").get();
    const alicilar = [];
    const messages = [];
    members.docs.forEach((member) => {
      const token = member.get("pushToken");
      if (!token) return;
      // Ürünü ekleyen kişiye kendi eklediği için bildirim gitmesin
      const isimler = halaListede
          .filter((u) => u.addedBy !== member.id)
          .map((u) => u.isim);
      if (isimler.length === 0) return;

      const mesaj = MESAJLAR[member.get("lang")] || MESAJLAR.en;
      alicilar.push(member);
      messages.push({
        to: token,
        sound: "default",
        ...mesajOlustur(mesaj, isimler),
        data: {roomCode},
      });
    });

    if (messages.length === 0) return;

    // Expo Push API'ye gönder
    const response = await fetch("https://exp.host/--/api/v2/push/send", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(messages),
    });
    const result = await response.json();

    // Uygulamayı silmiş cihazların token'ını temizle
    const tickets = result.data || [];
    await Promise.all(tickets.map((ticket, i) => {
      const kayitsiz = ticket.details &&
        ticket.details.error === "DeviceNotRegistered";
      return kayitsiz ?
        alicilar[i].ref.update({pushToken: FieldValue.delete()}) :
        null;
    }));

    console.log(`${messages.length} cihaza bildirim gönderildi`);
  } catch (error) {
    // Bekleyen kayıt silindi; tekrar denenirse aynı bildirim iki kez gitmesin
    console.error("Bildirim gönderme hatası:", error);
  }
};

// Yeni ürün eklendiğinde hemen bildirim göndermek yerine odanın bekleyen
// listesine yaz. Penceredeki ilk ürün, TOPLAMA_SANIYE sonra çalışacak
// gönderim görevini kuyruğa ekler. "Ürün alındı" bildirimi bilerek yok.
exports.onProductAdded = onDocumentCreated(
    "rooms/{roomCode}/items/{itemId}",
    async (event) => {
      const snapshot = event.data;
      if (!snapshot) {
        console.log("No data associated with the event");
        return null;
      }

      const {roomCode, itemId} = event.params;
      const urun = snapshot.data();
      const giris = {id: itemId, isim: urun.isim, addedBy: urun.addedBy};
      const ref = bekleyenRef(roomCode);

      try {
        const yeniPencere = await db.runTransaction(async (tx) => {
          const kayit = await tx.get(ref);
          const simdi = Date.now();
          if (kayit.exists &&
              simdi - kayit.get("baslangic") < ESKI_BEKLEYEN_MS) {
            tx.update(ref, {urunler: FieldValue.arrayUnion(giris)});
            return false;
          }
          tx.set(ref, {urunler: [giris], baslangic: simdi});
          return true;
        });
        if (!yeniPencere) return null;

        await getFunctions().taskQueue("bildirimGonder").enqueue(
            {roomCode},
            {scheduleDelaySeconds: TOPLAMA_SANIYE},
        );
      } catch (error) {
        // Kuyruk kullanılamıyorsa bildirimi geciktirmeden gönder
        console.error("Bildirim kuyruğa eklenemedi:", error);
        await bekleyenleriGonder(roomCode);
      }
      return null;
    });

exports.bildirimGonder = onTaskDispatched(
    {
      retryConfig: {maxAttempts: 3, minBackoffSeconds: 30},
      rateLimits: {maxConcurrentDispatches: 20},
    },
    async (req) => {
      await bekleyenleriGonder(req.data && req.data.roomCode);
    });
