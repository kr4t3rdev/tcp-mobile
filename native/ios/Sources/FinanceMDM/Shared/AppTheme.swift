import SwiftUI

/// Tema de la app: Claro, Oscuro o Sistema (equivale al selector de perfil
/// del cliente de referencia). Se guarda en `@AppStorage`.
enum AppTheme: String, CaseIterable, Identifiable {
    case claro = "claro"
    case oscuro = "oscuro"
    case sistema = "sistema"

    static let storageKey = "financemdm.appTheme"

    var id: String { rawValue }

    var title: String {
        switch self {
        case .claro: return "Claro"
        case .oscuro: return "Oscuro"
        case .sistema: return "Sistema"
        }
    }

    var colorScheme: ColorScheme? {
        switch self {
        case .claro: return .light
        case .oscuro: return .dark
        case .sistema: return nil
        }
    }
}
