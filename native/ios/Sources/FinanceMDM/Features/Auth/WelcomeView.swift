import SwiftUI

/// Pantalla de bienvenida: identidad de marca y accesos a inicio de sesión
/// y registro. La animación de entrada respeta Reduce Motion.
struct WelcomeView: View {
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @State private var showLogin = false
    @State private var showRegister = false
    @State private var showServerConfig = false
    @State private var appeared = false

    var body: some View {
        NavigationStack {
            VStack(spacing: 24) {
                Spacer()

                VStack(spacing: 12) {
                    Image("WelcomeIcon")
                        .resizable()
                        .scaledToFit()
                        .frame(width: 112, height: 112)
                        .clipShape(RoundedRectangle(cornerRadius: 26, style: .continuous))
                        .accessibilityHidden(true)
                    Text("FinanceMDM")
                        .font(.largeTitle)
                        .fontWeight(.bold)
                        .accessibilityIdentifier("welcome.title")
                    Text("El estado de tu negocio, en tu bolsillo.")
                        .foregroundStyle(.secondary)
                        .multilineTextAlignment(.center)
                        .accessibilityIdentifier("welcome.tagline")
                }
                .opacity(appeared ? 1 : 0)
                .offset(y: appeared || reduceMotion ? 0 : 16)

                Spacer()

                VStack(spacing: 12) {
                    PrimaryButton(title: "Iniciar sesión") {
                        showLogin = true
                    }
                    .accessibilityIdentifier("welcome.loginButton")
                    Button("Crear cuenta") {
                        showRegister = true
                    }
                    .accessibilityIdentifier("welcome.registerButton")
                    .buttonStyle(.bordered)
                    .frame(maxWidth: .infinity, minHeight: 44)

                    if !APIConfiguration.isConfigured {
                        Button("Configurar servidor") {
                            showServerConfig = true
                        }
                        .font(.footnote)
                        .foregroundStyle(.secondary)
                        .frame(minHeight: 44)
                    }
                }
            }
            .padding()
            .navigationDestination(isPresented: $showLogin) {
                LoginView()
            }
            .navigationDestination(isPresented: $showRegister) {
                RegisterView()
            }
            .sheet(isPresented: $showServerConfig) {
                ServerConfigSheet()
            }
            .onAppear {
                if reduceMotion {
                    appeared = true
                } else {
                    withAnimation(.easeOut(duration: 0.6)) {
                        appeared = true
                    }
                }
            }
        }
    }
}
