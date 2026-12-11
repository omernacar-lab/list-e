import ExpoModulesCore
import WidgetKit

// utils/widget.ts buradan App Group'a yazar; targets/widget/ListeStore.swift oradan okur.
public class ListeWidgetBridgeModule: Module {
  public func definition() -> ModuleDefinition {
    Name("ListeWidgetBridge")

    // Tek çağrıda yaz, sil ve widget'ı yenile
    Function("update") { (appGroup: String, values: [String: String], removeKeys: [String]) -> Bool in
      guard let defaults = UserDefaults(suiteName: appGroup) else { return false }
      for (key, value) in values {
        defaults.set(value, forKey: key)
      }
      for key in removeKeys {
        defaults.removeObject(forKey: key)
      }
      WidgetCenter.shared.reloadAllTimelines()
      return true
    }
  }
}
