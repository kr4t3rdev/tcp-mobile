import SwiftUI

// MARK: - Listado

@MainActor
final class AdminUsersViewModel: ObservableObject {
    enum State: Equatable {
        case idle
        case loading
        case loaded([AdminUserItem])
        case failed(String)
    }

    @Published private(set) var state: State = .idle
    @Published var searchText = ""

    var filteredUsers: [AdminUserItem] {
        guard case .loaded(let users) = state else { return [] }
        let term = searchText.trimmingCharacters(in: .whitespacesAndNewlines).lowercased()
        guard !term.isEmpty else { return users }
        return users.filter {
            $0.name.lowercased().contains(term)
                || $0.email.lowercased().contains(term)
                || $0.role.lowercased().contains(term)
        }
    }

    func load(using client: APIClient) async {
        state = .loading
        do {
            let response = try await AdminService(client: client).listUsers()
            state = .loaded(response.users)
        } catch {
            state = .failed(
                (error as? LocalizedError)?.errorDescription
                    ?? "No se pudieron cargar los usuarios."
            )
        }
    }
}

/// Listado global de usuarios.
struct AdminUsersView: View {
    @EnvironmentObject private var session: SessionManager
    @StateObject private var viewModel = AdminUsersViewModel()

    var body: some View {
        content
            .navigationTitle("Usuarios")
            .navigationBarTitleDisplayMode(.inline)
            .searchable(text: $viewModel.searchText, prompt: "Buscar por nombre, email o rol")
            .navigationDestination(for: AdminUserItem.self) { user in
                AdminUserDetailView(userId: user.userId)
            }
            .task { await viewModel.load(using: session.client) }
            .refreshable { await viewModel.load(using: session.client) }
    }

    @ViewBuilder
    private var content: some View {
        switch viewModel.state {
        case .idle, .loading:
            LoadingView(message: "Cargando usuarios…")
        case .failed(let message):
            ErrorStateView(message: message) {
                Task { await viewModel.load(using: session.client) }
            }
        case .loaded:
            let users = viewModel.filteredUsers
            if users.isEmpty {
                EmptyStateView(
                    title: viewModel.searchText.isEmpty ? "Sin usuarios" : "Sin resultados",
                    message: "No hay usuarios para mostrar.",
                    systemImage: "person.2"
                )
            } else {
                List(users) { user in
                    NavigationLink(value: user) {
                        VStack(alignment: .leading, spacing: 4) {
                            HStack {
                                Text(user.name)
                                    .font(.headline)
                                    .lineLimit(1)
                                Spacer()
                                if user.isLocked {
                                    Text("Bloqueado")
                                        .font(.caption)
                                        .fontWeight(.semibold)
                                        .padding(.horizontal, 8)
                                        .padding(.vertical, 4)
                                        .background(Color.red.opacity(0.15))
                                        .foregroundStyle(.red)
                                        .clipShape(Capsule())
                                } else if !user.isActive {
                                    Text("Inactivo")
                                        .font(.caption)
                                        .foregroundStyle(.secondary)
                                }
                            }
                            Text(user.email)
                                .font(.footnote)
                                .foregroundStyle(.secondary)
                                .lineLimit(1)
                            HStack {
                                Text(user.role)
                                if let tenant = user.tenantName, !tenant.isEmpty {
                                    Text("· \(tenant)")
                                }
                            }
                            .font(.footnote)
                            .foregroundStyle(.secondary)
                        }
                        .frame(minHeight: 44)
                    }
                }
                .listStyle(.plain)
            }
        }
    }
}

// MARK: - Detalle con las 11 acciones

@MainActor
final class AdminUserDetailViewModel: ObservableObject {
    enum State: Equatable {
        case idle
        case loading
        case loaded(AdminUserDetail)
        case failed(String)
    }

    @Published private(set) var state: State = .idle
    @Published var actionError: String?
    @Published var isWorking = false
    @Published var notice: String?

    func load(using client: APIClient, userId: String) async {
        state = .loading
        do {
            let detail = try await AdminService(client: client).userDetail(userId)
            state = .loaded(detail)
        } catch {
            state = .failed(
                (error as? LocalizedError)?.errorDescription
                    ?? "No se pudo cargar el usuario."
            )
        }
    }

    /// Ejecuta una acción y recarga el detalle al terminar.
    func run(
        _ action: @escaping (AdminService) async throws -> Void,
        successMessage: String,
        using client: APIClient,
        userId: String
    ) async {
        isWorking = true
        actionError = nil
        notice = nil
        do {
            try await action(AdminService(client: client))
            notice = successMessage
            await load(using: client, userId: userId)
        } catch {
            actionError = (error as? LocalizedError)?.errorDescription
                ?? "No se pudo completar la acción."
        }
        isWorking = false
    }
}

struct AdminUserDetailView: View {
    @EnvironmentObject private var session: SessionManager
    @Environment(\.dismiss) private var dismiss
    @StateObject private var viewModel = AdminUserDetailViewModel()

    let userId: String

    @State private var showEdit = false
    @State private var showAssignTenant = false
    @State private var showDeleteConfirm = false
    @State private var tenantRoleEdits: [String: AdminTenantRole] = [:]

    var body: some View {
        content
            .navigationTitle("Usuario")
            .navigationBarTitleDisplayMode(.inline)
            .alert("Error", isPresented: Binding(
                get: { viewModel.actionError != nil },
                set: { if !$0 { viewModel.actionError = nil } }
            )) {
                Button("OK", role: .cancel) {}
            } message: {
                Text(viewModel.actionError ?? "")
            }
            .alert("Listo", isPresented: Binding(
                get: { viewModel.notice != nil },
                set: { if !$0 { viewModel.notice = nil } }
            )) {
                Button("OK", role: .cancel) {}
            } message: {
                Text(viewModel.notice ?? "")
            }
            .confirmationDialog(
                "Eliminar usuario",
                isPresented: $showDeleteConfirm,
                titleVisibility: .visible
            ) {
                Button("Eliminar", role: .destructive) {
                    Task {
                        await viewModel.run(
                            { try await $0.deleteUser(userId) },
                            successMessage: "Usuario eliminado.",
                            using: session.client,
                            userId: userId
                        )
                        dismiss()
                    }
                }
                Button("Cancelar", role: .cancel) {}
            } message: {
                Text("Esta acción no se puede deshacer.")
            }
            .sheet(isPresented: $showEdit) {
                if case .loaded(let detail) = viewModel.state {
                    AdminUserEditSheet(detail: detail) {
                        Task { await viewModel.load(using: session.client, userId: userId) }
                    }
                    .environmentObject(session)
                }
            }
            .sheet(isPresented: $showAssignTenant) {
                AdminAssignTenantSheet(userId: userId) {
                    Task { await viewModel.load(using: session.client, userId: userId) }
                }
                .environmentObject(session)
            }
            .task {
                await viewModel.load(using: session.client, userId: userId)
            }
            .refreshable {
                await viewModel.load(using: session.client, userId: userId)
            }
    }

    @ViewBuilder
    private var content: some View {
        switch viewModel.state {
        case .idle, .loading:
            LoadingView(message: "Cargando usuario…")
        case .failed(let message):
            ErrorStateView(message: message) {
                Task { await viewModel.load(using: session.client, userId: userId) }
            }
        case .loaded(let detail):
            detailContent(detail)
        }
    }

    @ViewBuilder
    private func detailContent(_ detail: AdminUserDetail) -> some View {
        List {
            Section("Usuario") {
                Text(detail.name)
                    .font(.title3)
                    .fontWeight(.bold)
                LabeledContent("Email", value: detail.email)
                LabeledContent("Rol", value: AdminPlatformRole(rawValue: detail.role)?.title ?? detail.role)
                LabeledContent("Activo", value: detail.isActive ? "Sí" : "No")
                LabeledContent("Email verificado", value: detail.isEmailVerified ? "Sí" : "No")
                if let sessions = detail.activeSessions {
                    LabeledContent("Sesiones activas", value: "\(Int(sessions))")
                }
                if let attempts = detail.loginAttempts, attempts > 0 {
                    LabeledContent("Intentos fallidos", value: "\(Int(attempts))")
                }
                if let lockedUntil = detail.lockedUntil, detail.isLocked {
                    LabeledContent("Bloqueado hasta", value: Formatters.shortDateTime.string(from: lockedUntil))
                }
                if let created = detail.createdAt {
                    LabeledContent("Creado", value: Formatters.shortDateTime.string(from: created))
                }
            }

            if !detail.tenantMemberships.isEmpty {
                Section("Empresas") {
                    ForEach(detail.tenantMemberships) { membership in
                        VStack(alignment: .leading, spacing: 4) {
                            HStack {
                                Text(membership.tenantName ?? membership.tenantId)
                                    .font(.headline)
                                    .lineLimit(1)
                                Spacer()
                                if membership.isActive == false {
                                    Text("Inactiva")
                                        .font(.caption)
                                        .foregroundStyle(.secondary)
                                }
                            }
                            HStack {
                                Text(AdminTenantRole(rawValue: membership.tenantRole ?? "")?.title ?? (membership.tenantRole ?? "—"))
                                    .font(.footnote)
                                    .foregroundStyle(.secondary)
                                Spacer()
                                Menu {
                                    ForEach([AdminTenantRole.manager, .economico, .dependiente]) { role in
                                        Button(role.title) {
                                            Task {
                                                await viewModel.run(
                                                    {
                                                        try await $0.changeUserTenantRole(
                                                            ChangeTenantRoleRequest(
                                                                userId: userId,
                                                                tenantId: membership.tenantId,
                                                                tenantRole: role
                                                            )
                                                        )
                                                    },
                                                    successMessage: "Rol actualizado.",
                                                    using: session.client,
                                                    userId: userId
                                                )
                                            }
                                        }
                                    }
                                } label: {
                                    Text("Cambiar rol")
                                        .font(.footnote)
                                }
                                .disabled(viewModel.isWorking)
                            }
                        }
                        .frame(minHeight: 44)
                    }
                }
            }

            Section("Acciones") {
                Button("Editar usuario") { showEdit = true }
                    .disabled(viewModel.isWorking)

                Button(detail.isLocked ? "Desbloquear" : "Bloquear") {
                    Task {
                        await viewModel.run(
                            {
                                if detail.isLocked {
                                    try await $0.unlockUser(userId)
                                } else {
                                    try await $0.lockUser(userId)
                                }
                            },
                            successMessage: detail.isLocked ? "Usuario desbloqueado." : "Usuario bloqueado.",
                            using: session.client,
                            userId: userId
                        )
                    }
                }
                .disabled(viewModel.isWorking)

                Button(detail.isActive ? "Desactivar" : "Activar") {
                    Task {
                        await viewModel.run(
                            {
                                if detail.isActive {
                                    try await $0.deactivateUser(userId)
                                } else {
                                    try await $0.activateUser(userId)
                                }
                            },
                            successMessage: detail.isActive ? "Usuario desactivado." : "Usuario activado.",
                            using: session.client,
                            userId: userId
                        )
                    }
                }
                .disabled(viewModel.isWorking)

                Button("Restablecer contraseña") {
                    Task {
                        await viewModel.run(
                            { try await $0.resetUserPassword(userId) },
                            successMessage: "Enlace de restablecimiento enviado.",
                            using: session.client,
                            userId: userId
                        )
                    }
                }
                .disabled(viewModel.isWorking)

                if detail.isEmailVerified {
                    Button("Reenviar verificación de email") {
                        Task {
                            await viewModel.run(
                                { try await $0.resendUserVerification(userId) },
                                successMessage: "Verificación reenviada.",
                                using: session.client,
                                userId: userId
                            )
                        }
                    }
                    .disabled(viewModel.isWorking)
                } else {
                    Button("Marcar email como verificado") {
                        Task {
                            await viewModel.run(
                                { try await $0.verifyUserEmail(userId) },
                                successMessage: "Email marcado como verificado.",
                                using: session.client,
                                userId: userId
                            )
                        }
                    }
                    .disabled(viewModel.isWorking)
                }

                Button("Revocar sesiones") {
                    Task {
                        await viewModel.run(
                            { try await $0.revokeUserSessions(userId) },
                            successMessage: "Sesiones revocadas.",
                            using: session.client,
                            userId: userId
                        )
                    }
                }
                .disabled(viewModel.isWorking || (detail.activeSessions ?? 0) == 0)

                Button("Asignar a empresa") { showAssignTenant = true }
                    .disabled(viewModel.isWorking)
            }

            Section {
                Button(role: .destructive) { showDeleteConfirm = true } label: {
                    HStack {
                        if viewModel.isWorking { ProgressView() }
                        Text("Eliminar usuario")
                            .frame(maxWidth: .infinity, minHeight: 44)
                    }
                }
                .disabled(viewModel.isWorking)
            }
        }
    }
}
