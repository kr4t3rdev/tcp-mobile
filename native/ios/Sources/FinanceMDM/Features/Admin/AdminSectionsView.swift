import SwiftUI

// MARK: - Empresas

@MainActor
final class AdminTenantsViewModel: ObservableObject {
    enum State: Equatable {
        case idle
        case loading
        case loaded([AdminTenantItem])
        case failed(String)
    }

    @Published private(set) var state: State = .idle
    @Published var searchText = ""

    var filteredTenants: [AdminTenantItem] {
        guard case .loaded(let tenants) = state else { return [] }
        let term = searchText.trimmingCharacters(in: .whitespacesAndNewlines).lowercased()
        guard !term.isEmpty else { return tenants }
        return tenants.filter { $0.nombre.lowercased().contains(term) }
    }

    func load(using client: APIClient) async {
        state = .loading
        do {
            let tenants = try await AdminService(client: client).listTenants()
            state = .loaded(tenants)
        } catch {
            state = .failed(
                (error as? LocalizedError)?.errorDescription
                    ?? "No se pudieron cargar las empresas."
            )
        }
    }
}

/// Empresas (tenants) de la plataforma.
struct AdminTenantsView: View {
    @EnvironmentObject private var session: SessionManager
    @StateObject private var viewModel = AdminTenantsViewModel()

    var body: some View {
        content
            .navigationTitle("Empresas")
            .navigationBarTitleDisplayMode(.inline)
            .searchable(text: $viewModel.searchText, prompt: "Buscar empresa")
            .task { await viewModel.load(using: session.client) }
            .refreshable { await viewModel.load(using: session.client) }
    }

    @ViewBuilder
    private var content: some View {
        switch viewModel.state {
        case .idle, .loading:
            LoadingView(message: "Cargando empresas…")
        case .failed(let message):
            ErrorStateView(message: message) {
                Task { await viewModel.load(using: session.client) }
            }
        case .loaded:
            let tenants = viewModel.filteredTenants
            if tenants.isEmpty {
                EmptyStateView(
                    title: viewModel.searchText.isEmpty ? "Sin empresas" : "Sin resultados",
                    message: "No hay empresas para mostrar.",
                    systemImage: "building.2"
                )
            } else {
                List(tenants) { tenant in
                    VStack(alignment: .leading, spacing: 4) {
                        HStack {
                            Text(tenant.nombre)
                                .font(.headline)
                                .lineLimit(1)
                            Spacer()
                            if let active = tenant.licenseActive {
                                Text(active ? "Licencia activa" : "Sin licencia")
                                    .font(.caption)
                                    .foregroundStyle(active ? .green : .secondary)
                            }
                        }
                        if let plan = tenant.plan, !plan.isEmpty {
                            Text("Plan: \(plan)")
                                .font(.footnote)
                                .foregroundStyle(.secondary)
                        }
                        if let count = tenant.count {
                            Text(
                                "Usuarios: \(Int(count.memberships ?? 0)) · " +
                                "Productos: \(Int(count.productos ?? 0)) · " +
                                "Almacenes: \(Int(count.almacenes ?? 0))"
                            )
                            .font(.footnote)
                            .foregroundStyle(.secondary)
                        }
                    }
                    .frame(minHeight: 44)
                }
                .listStyle(.plain)
            }
        }
    }
}

// MARK: - Licencias

@MainActor
final class AdminLicensesViewModel: ObservableObject {
    enum State: Equatable {
        case idle
        case loading
        case loaded(AdminLicenseStats, [AdminLicenseItem])
        case failed(String)
    }

    @Published private(set) var state: State = .idle

    func load(using client: APIClient) async {
        state = .loading
        do {
            let service = AdminService(client: client)
            async let stats = service.licenseStats()
            async let list = service.listLicenses()
            let (s, l) = try await (stats, list)
            state = .loaded(s, l.licencias)
        } catch {
            state = .failed(
                (error as? LocalizedError)?.errorDescription
                    ?? "No se pudieron cargar las licencias."
            )
        }
    }
}

/// Licencias de la plataforma con estadísticas.
struct AdminLicensesView: View {
    @EnvironmentObject private var session: SessionManager
    @StateObject private var viewModel = AdminLicensesViewModel()

    var body: some View {
        content
            .navigationTitle("Licencias")
            .navigationBarTitleDisplayMode(.inline)
            .task { await viewModel.load(using: session.client) }
            .refreshable { await viewModel.load(using: session.client) }
    }

    @ViewBuilder
    private var content: some View {
        switch viewModel.state {
        case .idle, .loading:
            LoadingView(message: "Cargando licencias…")
        case .failed(let message):
            ErrorStateView(message: message) {
                Task { await viewModel.load(using: session.client) }
            }
        case .loaded(let stats, let licenses):
            List {
                Section("Estadísticas") {
                    LabeledContent("Total", value: "\(Int(stats.total ?? 0))")
                    LabeledContent("Activas", value: "\(Int(stats.activas ?? 0))")
                    LabeledContent("Expiradas", value: "\(Int(stats.expiradas ?? 0))")
                    LabeledContent("Demos", value: "\(Int(stats.demos ?? 0))")
                    LabeledContent("Por vencer", value: "\(Int(stats.porVencer ?? 0))")
                }

                Section("Licencias (\(licenses.count))") {
                    if licenses.isEmpty {
                        Text("Sin licencias.")
                            .foregroundStyle(.secondary)
                    } else {
                        ForEach(licenses) { license in
                            VStack(alignment: .leading, spacing: 4) {
                                HStack {
                                    Text(license.tenantName ?? license.planName ?? "Licencia")
                                        .font(.headline)
                                        .lineLimit(1)
                                    Spacer()
                                    if let demo = license.isDemo, demo {
                                        Text("Demo")
                                            .font(.caption)
                                            .fontWeight(.semibold)
                                            .padding(.horizontal, 8)
                                            .padding(.vertical, 4)
                                            .background(Color.orange.opacity(0.15))
                                            .foregroundStyle(.orange)
                                            .clipShape(Capsule())
                                    } else if let activa = license.activa {
                                        Text(activa ? "Activa" : "Inactiva")
                                            .font(.caption)
                                            .foregroundStyle(activa ? .green : .secondary)
                                    }
                                }
                                HStack {
                                    if let expiracion = license.expiracion {
                                        Text("Expira: \(Formatters.shortDateTime.string(from: expiracion))")
                                    }
                                    Spacer()
                                    if let max = license.maxUsuarios {
                                        Text("Máx. usuarios: \(Int(max))")
                                    }
                                }
                                .font(.footnote)
                                .foregroundStyle(.secondary)
                            }
                            .frame(minHeight: 44)
                        }
                    }
                }
            }
        }
    }
}

// MARK: - Solicitudes

@MainActor
final class AdminMembershipsViewModel: ObservableObject {
    enum State: Equatable {
        case idle
        case loading
        case loaded([AdminPendingMembership])
        case failed(String)
    }

    @Published private(set) var state: State = .idle
    @Published var searchText = ""

    var filteredItems: [AdminPendingMembership] {
        guard case .loaded(let items) = state else { return [] }
        let term = searchText.trimmingCharacters(in: .whitespacesAndNewlines).lowercased()
        guard !term.isEmpty else { return items }
        return items.filter {
            ($0.userName ?? "").lowercased().contains(term)
                || ($0.userEmail ?? "").lowercased().contains(term)
                || ($0.tenantName ?? "").lowercased().contains(term)
        }
    }

    func load(using client: APIClient) async {
        state = .loading
        do {
            let items = try await AdminService(client: client).pendingMemberships()
            state = .loaded(items)
        } catch {
            state = .failed(
                (error as? LocalizedError)?.errorDescription
                    ?? "No se pudieron cargar las solicitudes."
            )
        }
    }
}

/// Listado de solicitudes pendientes. Sigue el patrón AdminListPattern:
/// fila informativa + NavigationLink al detalle (sin acciones inline).
struct AdminMembershipsView: View {
    @EnvironmentObject private var session: SessionManager
    @StateObject private var viewModel = AdminMembershipsViewModel()

    var body: some View {
        content
            .navigationTitle("Solicitudes")
            .navigationBarTitleDisplayMode(.inline)
            .searchable(text: $viewModel.searchText, prompt: "Buscar por usuario o empresa")
            .navigationDestination(for: AdminPendingMembership.self) { item in
                AdminMembershipDetailView(item: item)
            }
            .task { await viewModel.load(using: session.client) }
            .refreshable { await viewModel.load(using: session.client) }
    }

    @ViewBuilder
    private var content: some View {
        switch viewModel.state {
        case .idle, .loading:
            LoadingView(message: "Cargando solicitudes…")
        case .failed(let message):
            ErrorStateView(message: message) {
                Task { await viewModel.load(using: session.client) }
            }
        case .loaded:
            let items = viewModel.filteredItems
            if items.isEmpty {
                EmptyStateView(
                    title: viewModel.searchText.isEmpty ? "Sin solicitudes" : "Sin resultados",
                    message: "No hay membresías pendientes.",
                    systemImage: "person.badge.clock"
                )
            } else {
                List(items) { item in
                    NavigationLink(value: item) {
                        VStack(alignment: .leading, spacing: 4) {
                            HStack {
                                Text(item.userName ?? item.userEmail ?? "Usuario")
                                    .font(.headline)
                                    .lineLimit(1)
                                Spacer()
                                Text("Pendiente")
                                    .font(.caption)
                                    .fontWeight(.semibold)
                                    .padding(.horizontal, 8)
                                    .padding(.vertical, 4)
                                    .background(Color.orange.opacity(0.15))
                                    .foregroundStyle(.orange)
                                    .clipShape(Capsule())
                            }
                            if let tenant = item.tenantName, !tenant.isEmpty {
                                Text(tenant)
                                    .font(.footnote)
                                    .foregroundStyle(.secondary)
                                    .lineLimit(1)
                            }
                            HStack {
                                if let email = item.userEmail, !email.isEmpty {
                                    Text(email)
                                }
                                if let created = item.createdAt {
                                    Text("· \(Formatters.shortDateTime.string(from: created))")
                                }
                            }
                            .font(.footnote)
                            .foregroundStyle(.secondary)
                            .lineLimit(1)
                        }
                        .frame(minHeight: 44)
                    }
                }
                .listStyle(.plain)
            }
        }
    }
}

// MARK: - Detalle de solicitud

@MainActor
final class AdminMembershipDetailViewModel: ObservableObject {
    @Published var actionError: String?
    @Published var notice: String?
    @Published var isWorking = false
    @Published var isResolved = false

    func approve(_ item: AdminPendingMembership, role: AdminTenantRole, using client: APIClient) async {
        await run(
            { try await $0.approveMembership(ApproveAdminMembershipRequest(membershipId: item.membershipId, tenantRole: role)) },
            successMessage: "Solicitud aprobada.",
            using: client
        )
    }

    func reject(_ item: AdminPendingMembership, using client: APIClient) async {
        await run(
            { try await $0.rejectMembership(RejectAdminMembershipRequest(membershipId: item.membershipId)) },
            successMessage: "Solicitud rechazada.",
            using: client
        )
    }

    private func run(
        _ action: @escaping (AdminService) async throws -> Void,
        successMessage: String,
        using client: APIClient
    ) async {
        isWorking = true
        actionError = nil
        do {
            try await action(AdminService(client: client))
            notice = successMessage
            isResolved = true
        } catch {
            actionError = (error as? LocalizedError)?.errorDescription
                ?? "No se pudo completar la acción."
        }
        isWorking = false
    }
}

/// Detalle de solicitud con acciones. Sigue el patrón AdminDetailPattern:
/// Sections informativas + Section "Acciones".
struct AdminMembershipDetailView: View {
    @EnvironmentObject private var session: SessionManager
    @Environment(\.dismiss) private var dismiss
    @StateObject private var viewModel = AdminMembershipDetailViewModel()

    let item: AdminPendingMembership

    @State private var showApproveSheet = false
    @State private var showRejectConfirm = false
    @State private var selectedRole: AdminTenantRole = .dependiente

    var body: some View {
        List {
            Section("Solicitud") {
                Text(item.userName ?? "Usuario")
                    .font(.title3)
                    .fontWeight(.bold)
                if let email = item.userEmail, !email.isEmpty {
                    LabeledContent("Email", value: email)
                }
                if let tenant = item.tenantName, !tenant.isEmpty {
                    LabeledContent("Empresa", value: tenant)
                }
                if let created = item.createdAt {
                    LabeledContent("Solicitada", value: Formatters.shortDateTime.string(from: created))
                }
                LabeledContent("Estado", value: "Pendiente")
            }

            Section("Acciones") {
                Button("Aprobar solicitud") { showApproveSheet = true }
                    .disabled(viewModel.isWorking || viewModel.isResolved)

                Button("Rechazar solicitud", role: .destructive) { showRejectConfirm = true }
                    .disabled(viewModel.isWorking || viewModel.isResolved)
            }
        }
        .navigationTitle("Solicitud")
        .navigationBarTitleDisplayMode(.inline)
        .overlay {
            if viewModel.isWorking { ProgressView().scaleEffect(1.5) }
        }
        .sheet(isPresented: $showApproveSheet) {
            NavigationStack {
                Form {
                    Section("Rol en la empresa") {
                        Picker("Rol", selection: $selectedRole) {
                            ForEach([AdminTenantRole.manager, .economico, .dependiente]) { role in
                                Text(role.title).tag(role)
                            }
                        }
                        .pickerStyle(.segmented)
                    }
                    Section {
                        Button("Aprobar") {
                            showApproveSheet = false
                            Task {
                                await viewModel.approve(item, role: selectedRole, using: session.client)
                            }
                        }
                        .frame(maxWidth: .infinity, minHeight: 44)
                        .disabled(viewModel.isWorking)
                    }
                }
                .navigationTitle("Aprobar")
                .navigationBarTitleDisplayMode(.inline)
                .toolbar {
                    ToolbarItem(placement: .cancellationAction) {
                        Button("Cancelar") { showApproveSheet = false }
                    }
                }
            }
        }
        .confirmationDialog(
            "¿Rechazar solicitud?",
            isPresented: $showRejectConfirm,
            titleVisibility: .visible
        ) {
            Button("Rechazar", role: .destructive) {
                Task { await viewModel.reject(item, using: session.client) }
            }
            Button("Cancelar", role: .cancel) {}
        } message: {
            Text("Esta acción no se puede deshacer.")
        }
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
            set: {
                if !$0 {
                    viewModel.notice = nil
                    if viewModel.isResolved { dismiss() }
                }
            }
        )) {
            Button("OK", role: .cancel) {}
        } message: {
            Text(viewModel.notice ?? "")
        }
    }
}
