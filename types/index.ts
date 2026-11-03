// Firestore: rooms/{roomCode}/items/{id}
export interface ListItem {
  id: string;
  isim: string;
  safIsim: string;
  tarih: Date;
  addedBy: string;
}

// Firestore: rooms/{roomCode}/stats/{id}
export interface FrequentItem {
  id: string;
  puan: number;
  urunIsmi: string;
}
