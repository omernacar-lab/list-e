import AppIntents

// Widget'taki düğmeler. Uygulamayı açmadan widget eklentisinin içinde çalışır;
// bitince WidgetKit zaman çizelgesini kendisi yeniler.

struct UrunAlindiIntent: AppIntent {
  static let title: LocalizedStringResource = "Ürünü alındı işaretle"
  static let isDiscoverable = false

  @Parameter(title: "Ürün")
  var itemId: String

  init() {}

  init(itemId: String) {
    self.itemId = itemId
  }

  func perform() async throws -> some IntentResult {
    await ListeStore().markBought(id: itemId)
    return .result()
  }
}

struct SikBiteniEkleIntent: AppIntent {
  static let title: LocalizedStringResource = "Sık biten ürünü ekle"
  static let isDiscoverable = false

  @Parameter(title: "Ürün")
  var name: String

  init() {}

  init(name: String) {
    self.name = name
  }

  func perform() async throws -> some IntentResult {
    await ListeStore().addFrequent(name: name)
    return .result()
  }
}
