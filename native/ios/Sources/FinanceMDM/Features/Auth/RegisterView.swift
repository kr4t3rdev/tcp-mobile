import SwiftUI

/// Registro de cuenta. No crea sesión: muestra el mensaje del servidor
/// (usuario inactivo, pendiente de verificación por correo) y guía al login.
struct RegisterView: View {
    @Environment(\.dismiss) private var dismiss

    @EnvironmentObject private var session: SessionManager

    @State private var name = ""
    @State private var email = ""
    @State private var password = ""
    @State private var isLoading = false
    @State private var errorMessage: String?
    @State private var successMessage: String?
    @FocusState private var focusedField: Field?

    private enum Field {
        case name, email, password
    }

    var body: some View {
        ScrollView {
            VStack(spacing: 16) {
                if let successMessage {
                    successPanel(message: successMessage)
                } else {
                    form
                }
            }
            .padding()
        }
        .navigationTitle("Crear cuenta")
        .scrollDismissesKeyboard(.interactively)
    }

    private var form: some View {
        VStack(spacing: 16) {
            if !APIConfiguration.isConfigured {
                ServerNotConfiguredBanner()
            }

            FormField(
                title: "Nombre",
                placeholder: "Tu nombre",
                text: $name,
                textContentType: .name,
                autocapitalization: .words,
                submitLabel: .next,
                accessibilityIdentifier: "register.nameField",
                onSubmit: { focusedField = .email }
            )
            .focused($focusedField, equals: .name)

            FormField(
                title: "Correo electrónico",
                placeholder: "tucorreo@empresa.com",
                text: $email,
                keyboardType: .emailAddress,
                textContentType: .emailAddress,
                submitLabel: .next,
                accessibilityIdentifier: "register.emailField",
                onSubmit: { focusedField = .password }
            )
            .focused($focusedField, equals: .email)

            FormField(
                title: "Contraseña",
                placeholder: "Elige una contraseña",
                text: $password,
                isSecure: true,
                textContentType: .newPassword,
                submitLabel: .go,
                accessibilityIdentifier: "register.passwordField",
                onSubmit: submit,
                hint: "Mínimo 6 caracteres."
            )
            .focused($focusedField, equals: .password)

            if let errorMessage {
                ErrorBanner(message: errorMessage)
            }

            PrimaryButton(
                title: "Crear cuenta",
                isLoading: isLoading,
                isEnabled: canSubmit,
                action: submit
            )
            .accessibilityIdentifier("register.submitButton")

            Text("Al registrarte aceptas los términos del servicio.")
                .font(.footnote)
                .foregroundStyle(.secondary)
                .multilineTextAlignment(.center)
        }
        .onAppear {
            focusedField = .name
        }
    }

    private func successPanel(message: String) -> some View {
        VStack(spacing: 16) {
            Image(systemName: "envelope.badge.fill")
                .font(.system(size: 56))
                .foregroundStyle(.tint)
                .accessibilityHidden(true)
            Text("Cuenta creada")
                .font(.title2)
                .fontWeight(.semibold)
            Text(message)
                .multilineTextAlignment(.center)
                .foregroundStyle(.secondary)
            PrimaryButton(title: "Ir a iniciar sesión") {
                dismiss()
            }
        }
        .padding(.top, 32)
        .accessibilityElement(children: .combine)
    }

    private var canSubmit: Bool {
        !name.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty
            && !email.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty
            && password.count >= 6
    }

    private func submit() {
        guard canSubmit, !isLoading else { return }
        focusedField = nil
        isLoading = true
        errorMessage = nil
        Task { @MainActor in
            do {
                let message = try await session.register(
                    name: name.trimmingCharacters(in: .whitespacesAndNewlines),
                    email: email.trimmingCharacters(in: .whitespacesAndNewlines),
                    password: password
                )
                successMessage = message
            } catch {
                errorMessage = (error as? LocalizedError)?.errorDescription
                    ?? "No se pudo crear la cuenta."
            }
            isLoading = false
        }
    }
}
