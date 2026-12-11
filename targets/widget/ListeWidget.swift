import AppIntents
import SwiftUI
import WidgetKit

// MARK: - Metinler

// Widget, uygulamada seçilen dili kullanır (locales/tr.ts ve en.ts ile aynı ifadeler)
struct ListeStrings {
  let lang: String

  private var tr: Bool { lang == "tr" }

  func count(_ n: Int) -> String {
    if tr { return "\(n) ürün" }
    return n == 1 ? "1 item" : "\(n) items"
  }
  func more(_ n: Int) -> String { tr ? "+\(n) daha" : "+\(n) more" }
  func markBought(_ name: String) -> String { tr ? "\(name) alındı" : "Mark \(name) as bought" }
  func addItem(_ name: String) -> String { tr ? "\(name) ekle" : "Add \(name)" }
  var addNew: String { tr ? "Ürün ekle" : "Add item" }
  var empty: String { tr ? "Liste şu an boş." : "Your list is empty." }
  var noRoom: String {
    tr ? "Listeni görmek için uygulamadan bir odaya gir." : "Open the app and join a room to see your list."
  }
  var widgetName: String { tr ? "Alışveriş Listesi" : "Shopping List" }
  var widgetDescription: String {
    tr
      ? "Alınacakları gör, aldığını işaretle, sık bitenleri tek dokunuşla ekle."
      : "See your list, check off what you bought and re-add frequent items with one tap."
  }
}

// MARK: - Timeline

struct ListeEntry: TimelineEntry {
  let date: Date
  let state: ListeState
  /// Sık bitenlerden listede olmayanlar (ham isim, küçük harf)
  let frequent: [String]
  let lang: String
}

struct ListeProvider: TimelineProvider {
  private let store = ListeStore()

  private var sample: ListeEntry {
    let names =
      store.language == "tr"
      ? ["Süt", "Ekmek (2)", "Yumurta", "Domates"] : ["Milk", "Bread (2)", "Eggs", "Tomatoes"]
    let items = names.enumerated().map { ListeItem(id: "ornek-\($0.offset)", isim: $0.element, safIsim: $0.element.lowercased()) }
    return ListeEntry(date: Date(), state: .list(items), frequent: [], lang: store.language)
  }

  private func entry(_ state: ListeState) -> ListeEntry {
    ListeEntry(date: Date(), state: state, frequent: store.frequentSuggestions, lang: store.language)
  }

  func placeholder(in context: Context) -> ListeEntry { sample }

  func getSnapshot(in context: Context, completion: @escaping (ListeEntry) -> Void) {
    // Widget galerisinde boş kutu yerine örnek liste görünsün
    if context.isPreview && store.roomCode == nil {
      completion(sample)
      return
    }
    completion(entry(store.cachedState))
  }

  func getTimeline(in context: Context, completion: @escaping (Timeline<ListeEntry>) -> Void) {
    Task {
      let state = await store.currentState()
      // iOS yenilemeyi kendi bütçesine göre geciktirebilir; 15 dakika alt sınır
      let next = Date().addingTimeInterval(15 * 60)
      completion(Timeline(entries: [entry(state)], policy: .after(next)))
    }
  }
}

// MARK: - Ortak parçalar

private let brand = Color("brand")
private let rowHeight: CGFloat = 22
private let headerHeight: CGFloat = 26
private let chipsHeight: CGFloat = 30

/// Uygulamayı yazma kutusu açık şekilde açar (components/ListScreen.tsx dinliyor)
private let addURL = URL(string: "liste://?ekle=1")!

/// Verilen yüksekliğe kaç satır sığar. 2pt tolerans: son satır kenar boşluğuna hafifçe taşabilir.
private func rowCount(in height: CGFloat) -> Int {
  max(1, Int((height + 2) / rowHeight))
}

private struct ItemRow: View {
  let item: ListeItem
  let strings: ListeStrings

  var body: some View {
    HStack(spacing: 3) {
      // Sadece yuvarlak dokunulabilir; isme dokunmak uygulamayı açar (yanlışlıkla silmeyi azaltır)
      Button(intent: UrunAlindiIntent(itemId: item.id)) {
        Circle()
          .strokeBorder(brand, lineWidth: 1.5)
          .frame(width: 14, height: 14)
          .frame(width: rowHeight, height: rowHeight)
          .contentShape(Rectangle())
      }
      .buttonStyle(.plain)
      .accessibilityLabel(strings.markBought(item.isim))

      Text(item.isim)
        .font(.system(size: 13, weight: .medium))
        .lineLimit(1)
        .foregroundStyle(.primary)
      Spacer(minLength: 0)
    }
    .frame(height: rowHeight)
    // Yuvarlak, başlıktaki ikonla aynı hizada dursun
    .padding(.leading, -4)
    // İşlem sürerken satır soluk görünür
    .invalidatableContent()
  }
}

private struct MoreRow: View {
  let text: String

  var body: some View {
    Text(text)
      .font(.system(size: 12, weight: .semibold))
      .foregroundStyle(.secondary)
      .frame(height: rowHeight)
      .padding(.leading, 21)
  }
}

private struct Header: View {
  let count: Int?
  var addLabel: String? = nil

  var body: some View {
    HStack(spacing: 5) {
      Image(systemName: "cart.fill")
        .font(.system(size: 12, weight: .bold))
        .foregroundStyle(brand)
      Text("List-e")
        .font(.system(size: 13, weight: .bold))
        .foregroundStyle(brand)
      Spacer(minLength: 0)
      if let count {
        Text("\(count)")
          .font(.system(size: 12, weight: .bold))
          .foregroundStyle(.white)
          .padding(.horizontal, 7)
          .frame(height: 20)
          .background(brand, in: Capsule())
      }
      if let addLabel {
        Link(destination: addURL) {
          Image(systemName: "plus")
            .font(.system(size: 12, weight: .bold))
            .foregroundStyle(Color("chipText"))
            .frame(width: 20, height: 20)
            .background(brand.opacity(0.18), in: Circle())
            .padding(.leading, 4)
            .contentShape(Rectangle())
        }
        .accessibilityLabel(addLabel)
      }
    }
    .frame(height: 20)
    .padding(.bottom, headerHeight - 20)
  }
}

private struct FrequentChips: View {
  let names: [String]
  let strings: ListeStrings

  var body: some View {
    HStack(spacing: 6) {
      ForEach(names.prefix(3), id: \.self) { name in
        let label = name.prefix(1).uppercased() + name.dropFirst()
        Button(intent: SikBiteniEkleIntent(name: name)) {
          HStack(spacing: 3) {
            Image(systemName: "plus")
              .font(.system(size: 9, weight: .heavy))
            Text(label)
              .font(.system(size: 12, weight: .semibold))
              .lineLimit(1)
          }
          .foregroundStyle(Color("chipText"))
          .padding(.horizontal, 9)
          .frame(height: 24)
          .background(brand.opacity(0.18), in: Capsule())
        }
        .buttonStyle(.plain)
        .accessibilityLabel(strings.addItem(label))
      }
      Spacer(minLength: 0)
    }
    .frame(height: 24)
    .padding(.top, chipsHeight - 24)
    .invalidatableContent()
  }
}

private struct Message: View {
  let icon: String
  let text: String

  var body: some View {
    VStack(spacing: 6) {
      Image(systemName: icon)
        .font(.system(size: 22, weight: .semibold))
        .foregroundStyle(brand)
      Text(text)
        .font(.system(size: 12, weight: .medium))
        .foregroundStyle(.secondary)
        .multilineTextAlignment(.center)
        .minimumScaleFactor(0.8)
    }
    .frame(maxWidth: .infinity, maxHeight: .infinity)
  }
}

/// Sığmayan ürünler için son satırı "+N daha" yazısına ayırır.
private func visibleItems<T>(_ items: [T], slots: Int) -> (shown: [T], hidden: Int) {
  if items.count <= slots { return (items, 0) }
  let shown = Array(items.prefix(max(slots - 1, 0)))
  return (shown, items.count - shown.count)
}

// MARK: - Ana ekran

private struct SmallView: View {
  let entry: ListeEntry
  let strings: ListeStrings

  var body: some View {
    switch entry.state {
    case .noRoom:
      VStack(spacing: 0) {
        Header(count: nil)
        Message(icon: "person.2.fill", text: strings.noRoom)
      }
    case .list(let items) where items.isEmpty:
      VStack(spacing: 0) {
        Header(count: nil)
        Message(icon: "checkmark.circle.fill", text: strings.empty)
      }
    case .list(let items):
      GeometryReader { geo in
        // Küçük telefonlarda widget daha kısa; sığan kadar satır göster
        let slots = rowCount(in: geo.size.height - headerHeight)
        let (shown, hidden) = visibleItems(items, slots: slots)
        VStack(alignment: .leading, spacing: 0) {
          Header(count: items.count)
          ForEach(shown) { item in
            ItemRow(item: item, strings: strings)
          }
          if hidden > 0 {
            MoreRow(text: strings.more(hidden))
          }
          Spacer(minLength: 0)
        }
      }
    }
  }
}

private struct MediumView: View {
  let entry: ListeEntry
  let strings: ListeStrings

  var body: some View {
    switch entry.state {
    case .noRoom:
      VStack(spacing: 0) {
        Header(count: nil)
        Message(icon: "person.2.fill", text: strings.noRoom)
      }
    case .list(let items) where items.isEmpty:
      VStack(alignment: .leading, spacing: 0) {
        Header(count: nil, addLabel: strings.addNew)
        Message(icon: "checkmark.circle.fill", text: strings.empty)
        if !entry.frequent.isEmpty {
          FrequentChips(names: entry.frequent, strings: strings)
        }
      }
    case .list(let items):
      GeometryReader { geo in
        let chips = entry.frequent.isEmpty ? 0 : chipsHeight
        let rows = rowCount(in: geo.size.height - headerHeight - chips)
        let (shown, hidden) = visibleItems(items, slots: rows * 2)
        let left = Array(shown.prefix(rows))
        let right = Array(shown.dropFirst(rows))
        VStack(alignment: .leading, spacing: 0) {
          Header(count: items.count, addLabel: strings.addNew)
          HStack(alignment: .top, spacing: 12) {
            VStack(alignment: .leading, spacing: 0) {
              ForEach(left) { item in
                ItemRow(item: item, strings: strings)
              }
            }
            .frame(maxWidth: .infinity, alignment: .leading)
            VStack(alignment: .leading, spacing: 0) {
              ForEach(right) { item in
                ItemRow(item: item, strings: strings)
              }
              if hidden > 0 {
                MoreRow(text: strings.more(hidden))
              }
            }
            .frame(maxWidth: .infinity, alignment: .leading)
          }
          Spacer(minLength: 0)
          if !entry.frequent.isEmpty {
            FrequentChips(names: entry.frequent, strings: strings)
          }
        }
      }
    }
  }
}

// MARK: - Kilit ekranı

private struct CircularView: View {
  let entry: ListeEntry

  var body: some View {
    ZStack {
      AccessoryWidgetBackground()
      VStack(spacing: 0) {
        Image(systemName: "cart.fill")
          .font(.system(size: 12, weight: .semibold))
        if case .list(let items) = entry.state {
          Text("\(items.count)")
            .font(.system(size: 18, weight: .bold, design: .rounded))
            .minimumScaleFactor(0.6)
        }
      }
    }
  }
}

private struct RectangularView: View {
  let entry: ListeEntry
  let strings: ListeStrings

  var body: some View {
    VStack(alignment: .leading, spacing: 1) {
      switch entry.state {
      case .noRoom:
        Label("List-e", systemImage: "cart.fill").font(.headline)
        Text(strings.noRoom).font(.caption2).lineLimit(2)
      case .list(let items) where items.isEmpty:
        Label("List-e", systemImage: "cart.fill").font(.headline)
        Text(strings.empty).font(.caption)
      case .list(let items):
        Label(strings.count(items.count), systemImage: "cart.fill").font(.headline)
        let (shown, hidden) = visibleItems(items, slots: 2)
        ForEach(shown) { item in
          Text(item.isim).font(.caption).lineLimit(1)
        }
        if hidden > 0 {
          Text(strings.more(hidden)).font(.caption).foregroundStyle(.secondary)
        }
      }
    }
    .frame(maxWidth: .infinity, alignment: .leading)
  }
}

private struct InlineView: View {
  let entry: ListeEntry
  let strings: ListeStrings

  var body: some View {
    switch entry.state {
    case .noRoom:
      Label("List-e", systemImage: "cart.fill")
    case .list(let items):
      Label(items.isEmpty ? strings.empty : strings.count(items.count), systemImage: "cart.fill")
    }
  }
}

// MARK: - Widget

struct ListeWidgetView: View {
  @Environment(\.widgetFamily) private var family
  let entry: ListeEntry

  var body: some View {
    let strings = ListeStrings(lang: entry.lang)
    Group {
      switch family {
      case .systemMedium:
        MediumView(entry: entry, strings: strings)
      case .accessoryCircular:
        CircularView(entry: entry)
      case .accessoryRectangular:
        RectangularView(entry: entry, strings: strings)
      case .accessoryInline:
        InlineView(entry: entry, strings: strings)
      default:
        SmallView(entry: entry, strings: strings)
      }
    }
    .containerBackground(for: .widget) { Color("surface") }
  }
}

struct ListeWidget: Widget {
  static let kind = "ListeWidget"

  var body: some WidgetConfiguration {
    let strings = ListeStrings(lang: ListeStore().language)
    return StaticConfiguration(kind: Self.kind, provider: ListeProvider()) { entry in
      ListeWidgetView(entry: entry)
    }
    .configurationDisplayName(strings.widgetName)
    .description(strings.widgetDescription)
    .supportedFamilies([
      .systemSmall, .systemMedium,
      .accessoryCircular, .accessoryRectangular, .accessoryInline,
    ])
  }
}
