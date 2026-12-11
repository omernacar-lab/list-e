import Foundation

// Uygulama ile widget arasındaki ortak alan. Anahtarlar utils/widget.ts ile aynı kalmalı.
enum ListeKeys {
  static let appGroup = "group.com.liste.app"

  // Uygulamanın yazdıkları
  static let roomCode = "roomCode"
  static let items = "items"  // JSON string: [{"id": "...", "isim": "Süt (2)", "safIsim": "süt"}]
  static let itemsUpdatedAt = "itemsUpdatedAt"  // saniye
  static let frequent = "frequent"  // JSON string: ["süt", "ekmek"]
  static let lang = "lang"
  static let uid = "uid"
  static let refreshToken = "refreshToken"
  static let apiKey = "firebaseApiKey"
  static let projectId = "firebaseProjectId"

  // Sadece widget'ın kullandıkları
  static let idToken = "widgetIdToken"
  static let idTokenExpiry = "widgetIdTokenExpiry"
}

// Firestore: rooms/{roomCode}/items/{id} (types/index.ts içindeki ListItem)
struct ListeItem: Codable, Identifiable, Hashable {
  let id: String
  let isim: String
  let safIsim: String
}

enum ListeState {
  case noRoom
  case list([ListeItem])
}

struct ListeStore {
  private let defaults = UserDefaults(suiteName: ListeKeys.appGroup)

  var roomCode: String? {
    guard let code = defaults?.string(forKey: ListeKeys.roomCode), !code.isEmpty else { return nil }
    return code
  }

  var language: String {
    if let lang = defaults?.string(forKey: ListeKeys.lang), lang == "tr" || lang == "en" {
      return lang
    }
    return (Locale.preferredLanguages.first ?? "en").hasPrefix("tr") ? "tr" : "en"
  }

  var cachedItems: [ListeItem] {
    decode([ListeItem].self, forKey: ListeKeys.items) ?? []
  }

  var cachedState: ListeState {
    roomCode == nil ? .noRoom : .list(cachedItems)
  }

  /// Sık bitenlerden listede olmayanlar (uygulamadaki "SIK BİTENLER" satırı)
  var frequentSuggestions: [String] {
    guard roomCode != nil else { return [] }
    let onList = Set(cachedItems.map(\.safIsim))
    return (decode([String].self, forKey: ListeKeys.frequent) ?? []).filter { !onList.contains($0) }
  }

  private func decode<T: Decodable>(_ type: T.Type, forKey key: String) -> T? {
    guard let raw = defaults?.string(forKey: key), let data = raw.data(using: .utf8) else { return nil }
    return try? JSONDecoder().decode(type, from: data)
  }

  private func saveItems(_ items: [ListeItem]) {
    guard let data = try? JSONEncoder().encode(items),
      let raw = String(data: data, encoding: .utf8)
    else { return }
    defaults?.set(raw, forKey: ListeKeys.items)
    defaults?.set(Int(Date().timeIntervalSince1970), forKey: ListeKeys.itemsUpdatedAt)
  }

  /// Bir sonraki yenilemede liste sunucudan çekilsin
  private func markStale() {
    defaults?.set(0, forKey: ListeKeys.itemsUpdatedAt)
  }

  /// Uygulama kapalıyken de liste güncel kalsın diye Firestore'dan çeker.
  /// Ulaşamazsa (internet yok, token geçersiz) uygulamanın son yazdığı listeyi gösterir.
  func currentState() async -> ListeState {
    guard let room = roomCode else { return .noRoom }

    // Uygulama ya da widget az önce yazdıysa aynı veriyi tekrar indirme
    let updatedAt = defaults?.integer(forKey: ListeKeys.itemsUpdatedAt) ?? 0
    if Int(Date().timeIntervalSince1970) - updatedAt < 30 {
      return .list(cachedItems)
    }

    do {
      let items = try await fetchItems(room: room)
      // İstek sürerken odadan çıkıldıysa ya da oda değiştiyse eski odanın listesini yazma
      guard roomCode == room else { return cachedState }
      saveItems(items)
      return .list(items)
    } catch {
      return .list(cachedItems)
    }
  }

  // MARK: - Widget'tan yapılan işlemler

  /// Uygulamadaki satinAlindi ile aynı: ürünü siler, "sık bitenler" sayacını bir artırır.
  func markBought(id: String) async {
    guard let room = roomCode, let projectId = defaults?.string(forKey: ListeKeys.projectId),
      let item = cachedItems.first(where: { $0.id == id })
    else { return }

    let root = "projects/\(projectId)/databases/(default)/documents/rooms/\(room)"
    let body: [String: Any] = [
      "writes": [
        [
          "delete": "\(root)/items/\(item.id)",
          // Başka cihaz aynı anda aldıysa sayaç iki kez artmasın
          "currentDocument": ["exists": true],
        ],
        [
          "update": [
            "name": "\(root)/stats/\(Self.encodeURIComponent(item.safIsim))",
            "fields": ["urunIsmi": ["stringValue": item.safIsim]],
          ],
          "updateMask": ["fieldPaths": ["urunIsmi"]],
          "updateTransforms": [["fieldPath": "puan", "increment": ["integerValue": "1"]]],
        ],
      ]
    ]

    do {
      _ = try await send(
        "https://firestore.googleapis.com/v1/projects/\(projectId)/databases/(default)/documents:commit",
        json: body)
      guard roomCode == room else { return }
      saveItems(cachedItems.filter { $0.id != id })
    } catch {
      // Zaten silinmiş ya da ağ yok: gerçek durumu sunucudan al
      markStale()
    }
  }

  /// Uygulamadaki ekle(item.urunIsmi) ile aynı: sık bitenlerden birini listeye ekler.
  func addFrequent(name: String) async {
    guard let room = roomCode, let projectId = defaults?.string(forKey: ListeKeys.projectId),
      let uid = defaults?.string(forKey: ListeKeys.uid)
    else { return }

    let safIsim = name.lowercased().trimmingCharacters(in: .whitespaces)
    guard !safIsim.isEmpty, !cachedItems.contains(where: { $0.safIsim == safIsim }) else { return }
    let isim = safIsim.prefix(1).uppercased() + safIsim.dropFirst()

    let formatter = ISO8601DateFormatter()
    formatter.formatOptions = [.withInternetDateTime, .withFractionalSeconds]
    let body: [String: Any] = [
      "fields": [
        "isim": ["stringValue": isim],
        "safIsim": ["stringValue": safIsim],
        "tarih": ["timestampValue": formatter.string(from: Date())],
        "addedBy": ["stringValue": uid],
      ]
    ]

    do {
      let data = try await send(
        "https://firestore.googleapis.com/v1/projects/\(projectId)/databases/(default)/documents/rooms/\(room)/items",
        json: body)
      let created = try JSONDecoder().decode(Document.self, from: data)
      guard roomCode == room, let item = created.item else { return }
      saveItems(cachedItems + [item])
    } catch {
      markStale()
    }
  }

  /// JS'teki encodeURIComponent ile aynı çıktı (AppContext.tsx: istatistikID)
  static func encodeURIComponent(_ value: String) -> String {
    let allowed = CharacterSet(
      charactersIn: "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_.!~*'()")
    return value.addingPercentEncoding(withAllowedCharacters: allowed) ?? value
  }

  // MARK: - Firestore REST

  private struct FetchError: Error {}

  private struct TokenResponse: Decodable {
    let id_token: String
    let expires_in: String
  }

  private struct Document: Decodable {
    struct Fields: Decodable {
      struct StringValue: Decodable { let stringValue: String? }
      let isim: StringValue?
      let safIsim: StringValue?
    }
    let name: String?
    let fields: Fields?

    var item: ListeItem? {
      guard let id = name?.split(separator: "/").last, let isim = fields?.isim?.stringValue else { return nil }
      return ListeItem(id: String(id), isim: isim, safIsim: fields?.safIsim?.stringValue ?? isim.lowercased())
    }
  }

  private struct ListResponse: Decodable {
    let documents: [Document]?
  }

  private func fetchItems(room: String) async throws -> [ListeItem] {
    guard let projectId = defaults?.string(forKey: ListeKeys.projectId) else { throw FetchError() }

    // Uygulamadaki sorguyla aynı sıra: orderBy('tarih')
    var components = URLComponents(
      string:
        "https://firestore.googleapis.com/v1/projects/\(projectId)/databases/(default)/documents/rooms/\(room)/items"
    )
    components?.queryItems = [
      URLQueryItem(name: "orderBy", value: "tarih"),
      URLQueryItem(name: "pageSize", value: "100"),
      URLQueryItem(name: "mask.fieldPaths", value: "isim"),
      URLQueryItem(name: "mask.fieldPaths", value: "safIsim"),
    ]
    guard let url = components?.url else { throw FetchError() }

    let data = try await send(URLRequest(url: url))
    let list = try JSONDecoder().decode(ListResponse.self, from: data)
    return (list.documents ?? []).compactMap(\.item)
  }

  private func send(_ urlString: String, json: [String: Any]) async throws -> Data {
    guard let url = URL(string: urlString) else { throw FetchError() }
    var request = URLRequest(url: url)
    request.httpMethod = "POST"
    request.setValue("application/json", forHTTPHeaderField: "Content-Type")
    request.httpBody = try JSONSerialization.data(withJSONObject: json)
    return try await send(request)
  }

  /// Oturum token'ını ekleyip gönderir; token reddedilirse yenileyip bir kez daha dener.
  private func send(_ original: URLRequest) async throws -> Data {
    for attempt in 0..<2 {
      let token = try await idToken()
      var request = original
      request.timeoutInterval = 10
      request.setValue("Bearer \(token)", forHTTPHeaderField: "Authorization")

      let (data, response) = try await URLSession.shared.data(for: request)
      let status = (response as? HTTPURLResponse)?.statusCode
      if status == 200 { return data }
      if status == 401 && attempt == 0 {
        defaults?.removeObject(forKey: ListeKeys.idToken)
        continue
      }
      break
    }
    throw FetchError()
  }

  /// Firestore kuralları oda üyeliğini anonim kullanıcının uid'siyle kontrol ediyor;
  /// widget, uygulamanın oturumundaki refresh token ile aynı kullanıcı adına kısa ömürlü token alır.
  private func idToken() async throws -> String {
    let now = Date().timeIntervalSince1970
    if let cached = defaults?.string(forKey: ListeKeys.idToken),
      let expiry = defaults?.double(forKey: ListeKeys.idTokenExpiry),
      expiry - now > 60
    {
      return cached
    }

    guard let refreshToken = defaults?.string(forKey: ListeKeys.refreshToken),
      let apiKey = defaults?.string(forKey: ListeKeys.apiKey),
      var components = URLComponents(string: "https://securetoken.googleapis.com/v1/token")
    else { throw FetchError() }
    components.queryItems = [URLQueryItem(name: "key", value: apiKey)]
    guard let url = components.url else { throw FetchError() }

    var form = URLComponents()
    form.queryItems = [
      URLQueryItem(name: "grant_type", value: "refresh_token"),
      URLQueryItem(name: "refresh_token", value: refreshToken),
    ]

    var request = URLRequest(url: url)
    request.httpMethod = "POST"
    request.timeoutInterval = 10
    request.setValue("application/x-www-form-urlencoded", forHTTPHeaderField: "Content-Type")
    request.httpBody = form.percentEncodedQuery?.data(using: .utf8)

    let (data, response) = try await URLSession.shared.data(for: request)
    guard (response as? HTTPURLResponse)?.statusCode == 200 else { throw FetchError() }

    let token = try JSONDecoder().decode(TokenResponse.self, from: data)
    defaults?.set(token.id_token, forKey: ListeKeys.idToken)
    defaults?.set(now + (Double(token.expires_in) ?? 3600), forKey: ListeKeys.idTokenExpiry)
    return token.id_token
  }
}
