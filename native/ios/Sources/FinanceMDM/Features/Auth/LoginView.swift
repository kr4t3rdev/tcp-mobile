import SwiftUI

/// Inicio de sesión con manejo de teclado, foco encadenado, prevención de
/// doble envío y errores localizados del servidor.
struct LoginView: View {
    @EnvironmentObject private var session: SessionManager

    @State private var email = ""
    @State private var password = ""
    @State private var isLoading = false
    @State private var errorMessage: String?
    @FocusState private var focusedField: Field?

    private enum Field {
        case email, password
    }

    var body: some View {
        ScrollView {
            VStack(spacing: 16) {
                if !APIConfiguration.isConfigured {
                    ServerNotConfiguredBanner()
                }

                FormField(
                    title: "Correo electrónico",
                    placeholder: "tucorreo@empresa.com",
                    text: $email,
                    keyboardType: .emailAddress,
                    textContentType: .username,
                    submitLabel: .next,
                    accessibilityIdentifier: "login.emailField",
                    onSubmit: { focusedField = .password }
                )
                .focused($focusedField, equals: .email)

                FormField(
                    title: "Contraseña",
                    placeholder: "Tu contraseña",
                    text: $password,
                    isSecure: true,
                    textContentType: .password,
                    submitLabel: .go,
                    accessibilityIdentifier: "login.passwordField",
                    onSubmit: submit
                )
                .focused($focusedField, equals: .password)

                if let errorMessage {
                    ErrorBanner(message: errorMessage)
                }

                PrimaryButton(
                    title: "Iniciar sesión",
                    isLoading: isLoading,
                    isEnabled: canSubmit,
                    action: submit
                )
                .accessibilityIdentifier("login.submitButton")

                HStack {
                    Text("¿No tienes cuenta?")
                        .foregroundStyle(.secondary)
                    NavigationLink("Regístrate") {
                        RegisterView()
                    }
                    .accessibilityIdentifier("login.registerLink")
                    .fontWeight(.semibold)
                }
                .font(.footnote)
                .frame(maxWidth: .infinity)
                .padding(.top, 4)
            }
            .padding()
        }
        .navigationTitle("Iniciar sesión")
        .scrollDismissesKeyboard(.interactively)
        .onAppear {
            focusedField = .email
        }
    }

    private var canSubmit: Bool {
        !email.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty
            && !password.isEmpty
    }

    private func submit() {
        guard canSubmit, !isLoading else { return }
        focusedField = nil
        isLoading = true
        errorMessage = nil
        Task { @MainActor in
            do {
                try await session.login(
                    email: email.trimmingCharacters(in: .whitespacesAndNewlines),
                    password: password
                )
                // RootView reacciona a isAuthenticated y muestra las pestañas.
            } catch {
                errorMessage = (error as? LocalizedError)?.errorDescription
                    ?? "No se pudo iniciar sesión."
            }
            isLoading = false
        }
    }
}

/// Aviso cuando aún no hay servidor configurado, con acceso directo al ajuste.
struct ServerNotConfiguredBanner: View {
    @State private var showServerConfig = false

    var body: some View {
        HStack(spacing: 12) {
            Image(systemName: "server.rack")
                .foregroundStyle(.secondary)
                .accessibilityHidden(true)
            Text("Configura la dirección del servidor para continuar.")
                .font(.footnote)
                .foregroundStyle(.secondary)
            Spacer()
            Button("Configurar") { showServerConfig = true }
                .font(.footnote)
                .fontWeight(.semibold)
        }
        .padding(12)
        .background(.secondary.opacity(0.12))
        .clipShape(RoundedRectangle(cornerRadius: 12))
        .sheet(isPresented: $showServerConfig) {
            ServerConfigSheet()
        }
    }
}
