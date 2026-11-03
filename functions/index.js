const {onDocumentCreated} = require("firebase-functions/v2/firestore");
const {initializeApp} = require("firebase-admin/app");
const {getFirestore, FieldValue} = require("firebase-admin/firestore");

initializeApp();
const db = getFirestore();

// Bildirim metni alıcının uygulama dilinden seçilir (members/{uid}.lang)
const MESAJLAR = {
  tr: {
    title: "🛒 Yeni Ürün Eklendi!",
    body: (urun) => `${urun} listeye eklendi`,
  },
  en: {
    title: "🛒 New Item Added!",
    body: (urun) => `${urun} was added to the list`,
  },
};

// Yeni ürün eklendiğinde odadaki diğer üyelere bildirim gönder.
// "Ürün alındı" bildirimi kaldırıldı: alışveriş sırasında her ürün için
// evdekilere ayrı bildirim gidiyordu.
exports.onProductAdded = onDocumentCreated(
    "rooms/{roomCode}/items/{itemId}",
    async (event) => {
      const snapshot = event.data;
      if (!snapshot) {
        console.log("No data associated with the event");
        return null;
      }

      const {roomCode} = event.params;
      const urun = snapshot.data();

      try {
        const members = await db
            .collection("rooms").doc(roomCode)
            .collection("members")
            .get();

        // Ürünü ekleyen kişiye bildirim gitmesin
        const alicilar = members.docs.filter((member) =>
          member.id !== urun.addedBy && member.get("pushToken"));

        if (alicilar.length === 0) {
          return null;
        }

        const messages = alicilar.map((member) => {
          const mesaj = MESAJLAR[member.get("lang")] || MESAJLAR.en;
          return {
            to: member.get("pushToken"),
            sound: "default",
            title: mesaj.title,
            body: mesaj.body(urun.isim),
            data: {roomCode},
          };
        });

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
        return null;
      } catch (error) {
        console.error("Bildirim gönderme hatası:", error);
        return null;
      }
    });
