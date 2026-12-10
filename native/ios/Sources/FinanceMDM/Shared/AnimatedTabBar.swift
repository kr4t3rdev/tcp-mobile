import SwiftUI
import UIKit

/// Item de la barra de pestañas animada estilo Instagram.
struct AnimatedTabItem: Identifiable, Hashable {
    let id = UUID()
    /// Clave estable de la pestaña (p. ej. "resumen").
    let key: String
    let title: String
    /// Icono en reposo.
    let systemImage: String
    /// Icono cuando está activa (por defecto el mismo).
    let selectedSystemImage: String?

    init(key: String, title: String, systemImage: String, selectedSystemImage: String? = nil) {
        self.key = key
        self.title = title
        self.systemImage = systemImage
        self.selectedSystemImage = selectedSystemImage
    }
}

/// Barra flotante estilo Instagram: píldora con material, iconos con
/// "pop" elástico al seleccionar, indicador deslizante y háptico ligero.
/// Se usa como overlay sobre un `TabView` nativo (que garantiza el
/// pantalla completa). Respeta Reduce Motion.
struct FloatingTabBar: View {
    @Binding var selection: String
    let items: [AnimatedTabItem]

    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @Namespace private var indicatorNamespace

    var body: some View {
        HStack(spacing: 0) {
            ForEach(items) { item in
                tabButton(for: item)
            }
        }
        .padding(.horizontal, 6)
        .padding(.vertical, 8)
        .background {
            Capsule()
                .fill(.ultraThinMaterial)
                .shadow(color: .black.opacity(0.18), radius: 16, y: 6)
        }
        .padding(.horizontal, 16)
        .padding(.bottom, 10)
    }

    private func tabButton(for item: AnimatedTabItem) -> some View {
        let isSelected = selection == item.key
        return Button {
            guard selection != item.key else { return }
            if !reduceMotion {
                UIImpactFeedbackGenerator(style: .light).impactOccurred()
            }
            withAnimation(
                reduceMotion ? .none : .spring(response: 0.38, dampingFraction: 0.55),
                {
                    selection = item.key
                }
            )
        } label: {
            VStack(spacing: 3) {
                ZStack {
                    if isSelected && !reduceMotion {
                        Capsule()
                            .fill(Color.accentColor.opacity(0.18))
                            .matchedGeometryEffect(id: "floating-tab-indicator", in: indicatorNamespace)
                            .frame(width: 56, height: 36)
                    }
                    Image(systemName: isSelected ? (item.selectedSystemImage ?? item.systemImage) : item.systemImage)
                        .font(.system(size: 21, weight: isSelected ? .semibold : .regular))
                        .scaleEffect(isSelected ? 1.12 : 1.0)
                }
                .frame(height: 38)
                Text(item.title)
                    .font(.caption2)
                    .fontWeight(isSelected ? .semibold : .regular)
            }
            .foregroundStyle(isSelected ? Color.accentColor : .secondary)
            .frame(maxWidth: .infinity)
            .contentShape(Rectangle())
            .animation(
                reduceMotion ? .none : .spring(response: 0.38, dampingFraction: 0.55),
                value: selection
            )
        }
        .buttonStyle(.plain)
        .accessibilityLabel(item.title)
        .accessibilityAddTraits(isSelected ? .isSelected : [])
    }
}
