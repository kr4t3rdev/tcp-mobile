import SwiftUI

// MARK: - ViewModel

@MainActor
final class SalesViewModel: ObservableObject {
    enum State: Equatable {
        case idle
        case loading
        case loaded([Sale])
        case failed(String)
    }

    @Published private(set) var state: State = .idle

    func load(using client: APIClient) async {
        state = .loading
        do {
            let sales = try await SalesService(client: client).list()
            state = .loaded(sales)
        } catch {
            state = .failed(
                (error as? LocalizedError)?.errorDescription
                    ?? "No se pudieron cargar las ventas."
            )
        }
    }
}

// MARK: - View

/// Listado de ventas con alta.
struct SalesView: View {
    @EnvironmentObject private var session: SessionManager
    @StateObject private var viewModel = SalesViewModel()
    @State private var showCreate = false

    var body: some View {
        content
            .navigationTitle("Ventas")
            .toolbar {
                ToolbarItem(placement: .primaryAction) {
                    Button {
                        showCreate = true
                    } label: {
                        Label("Nueva venta", systemImage: "plus")
                    }
                }
            }
            .navigationDestination(for: Sale.self) { sale in
                if let ventaId = sale.ventaId {
                    SaleDetailView(saleId: ventaId)
                }
            }
            .sheet(isPresented: $showCreate) {
                NavigationStack {
                    SaleCreateView {
                        Task { await viewModel.load(using: session.client) }
                    }
                }
            }
            .task {
                await viewModel.load(using: session.client)
            }
            .refreshable {
                await viewModel.load(using: session.client)
            }
    }

    @ViewBuilder
    private var content: some View {
        switch viewModel.state {
        case .idle, .loading:
            LoadingView(message: "Cargando ventas…")
        case .failed(let message):
            ErrorStateView(message: message) {
                Task { await viewModel.load(using: session.client) }
            }
        case .loaded(let sales):
            if sales.isEmpty {
                EmptyStateView(
                    title: "Sin ventas",
                    message: "Registra tu primera venta con el botón +.",
                    systemImage: "cart"
                )
            } else {
                List(sales) { sale in
                    if sale.ventaId != nil {
                        NavigationLink(value: sale) {
                            SaleRow(sale: sale)
                        }
                    } else {
                        SaleRow(sale: sale)
                    }
                }
                .listStyle(.plain)
            }
        }
    }
}

// MARK: - Row

struct SaleRow: View {
    let sale: Sale

    var body: some View {
        HStack(spacing: 12) {
            VStack(alignment: .leading, spacing: 4) {
                Text(sale.displayTitle)
                    .font(.headline)
                HStack(spacing: 8) {
                    if let createdAt = sale.createdAt {
                        Text(Formatters.shortDateTime.string(from: createdAt))
                    }
                    if let count = sale.items?.count {
                        Text("\(count) ítem\(count == 1 ? "" : "s")")
                    }
                }
                .font(.footnote)
                .foregroundStyle(.secondary)
            }
            Spacer()
            if let total = sale.total {
                Text(Formatters.currency.string(from: NSNumber(value: total)) ?? "—")
                    .font(.headline)
                    .fontWeight(.semibold)
            }
        }
        .frame(minHeight: 44)
        .accessibilityElement(children: .combine)
        .accessibilityLabel("\(sale.displayTitle), total \(sale.total.map { Formatters.currency.string(from: NSNumber(value: $0)) ?? "" } ?? "")")
    }
}
