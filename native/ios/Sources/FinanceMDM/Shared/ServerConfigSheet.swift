import SwiftUI

/// Hoja para configurar la dirección del servidor (base del backend).
/// Se usa en Bienvenida (antes del login) y en la pestaña Config.
struct ServerConfigSheet: View {
    @Environment(\.dismiss) private var dismiss
    @State private var urlText: String = APIConfiguration.baseURL?.absoluteString ?? ""
    @State private var errorMessage: String?

    var body: some View {
        NavigationStack {
            Form {
                Section {
                    TextField("https://api.tudominio.com", text: $urlText)
                        .keyboardType(.URL)
                        .textContentType(.URL)
                        .textInputAutocapitalization(.never)
                        .autocorrectionDisabled()
                } header: {
                    Text("Dirección del servidor")
                } footer: {
                    Text("La app llamará a {dirección}/api/mobile/v1. En el simulador, usa la IP de tu Mac en vez de localhost.")
                }

                if let errorMessage {
                    Section {
                        Text(errorMessage)
                            .foregroundStyle(.red)
                            .font(.footnote)
                    }
                }
            }
            .navigationTitle("Servidor")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("Cancelar") { dismiss() }
                }
                ToolbarItem(placement: .confirmationAction) {
                    Button("Guardar") { save() }
                }
            }
        }
    }

    private func save() {
        let trimmed = urlText.trimmingCharacters(in: .whitespacesAndNewlines)
        guard let url = URL(string: trimmed), url.scheme != nil, url.host != nil else {
            errorMessage = "Escribe una dirección válida, p. ej. https://api.tudominio.com"
            return
        }
        APIConfiguration.baseURL = url
        dismiss()
    }
}
