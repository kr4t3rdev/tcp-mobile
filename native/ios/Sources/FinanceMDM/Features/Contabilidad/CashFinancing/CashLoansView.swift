import SwiftUI

// MARK: - Listado

@MainActor
final class CashLoansViewModel: ObservableObject {
    enum State: Equatable {
        case idle
        case loading
        case loaded(CashFinancingStats, [CashLoan])
        case failed(String)
    }

    @Published private(set) var state: State = .idle

    func load(using client: APIClient) async {
        state = .loading
        do {
            let service = AccountingCashFinancingService(client: client)
            async let stats = service.loansStats()
            async let list = service.listLoans()
            let (s, l) = try await (stats, list)
            state = .loaded(s, l.items)
        } catch {
            state = .failed(
                (error as? LocalizedError)?.errorDescription
                    ?? "No se pudieron cargar los préstamos."
            )
        }
    }
}

/// Préstamos cash: métricas y listado.
struct CashLoansView: View {
    @EnvironmentObject private var session: SessionManager
    @StateObject private var viewModel = CashLoansViewModel()

    var body: some View {
        content
            .navigationTitle("Préstamos")
            .navigationBarTitleDisplayMode(.inline)
            .navigationDestination(for: CashLoan.self) { loan in
                if !loan.identifier.isEmpty {
                    CashLoanDetailView(loanId: loan.identifier)
                }
            }
            .task { await viewModel.load(using: session.client) }
            .refreshable { await viewModel.load(using: session.client) }
    }

    @ViewBuilder
    private var content: some View {
        switch viewModel.state {
        case .idle, .loading:
            LoadingView(message: "Cargando préstamos…")
        case .failed(let message):
            ErrorStateView(message: message) {
                Task { await viewModel.load(using: session.client) }
            }
        case .loaded(let stats, let loans):
            List {
                Section("Métricas") {
                    LabeledContent("Total", value: money(stats.total, currencyCode: nil))
                    LabeledContent("Pendiente", value: money(stats.pendiente, currencyCode: nil))
                    LabeledContent("Pagado", value: money(stats.pagado, currencyCode: nil))
                    LabeledContent("Vencido", value: money(stats.vencido, currencyCode: nil))
                }

                Section("Préstamos (\(loans.count))") {
                    if loans.isEmpty {
                        Text("Sin préstamos registrados.")
                            .foregroundStyle(.secondary)
                    } else {
                        ForEach(loans, id: \.identifier) { loan in
                            NavigationLink(value: loan) {
                                cashOperationRow(
                                    title: loan.estado ?? "Préstamo",
                                    monto: loan.montoCapital,
                                    moneda: loan.moneda,
                                    vencimiento: loan.fechaVencimiento
                                )
                            }
                        }
                    }
                }
            }
        }
    }
}

// MARK: - Detalle

@MainActor
final class CashLoanDetailViewModel: ObservableObject {
    enum State: Equatable {
        case idle
        case loading
        case loaded(CashLoan)
        case failed(String)
    }

    @Published private(set) var state: State = .idle
    @Published var comprobante: Data?
    @Published var comprobanteError: String?
    @Published var isDownloading = false

    func load(using client: APIClient, loanId: String) async {
        state = .loading
        do {
            let loan = try await AccountingCashFinancingService(client: client).getLoan(loanId)
            state = .loaded(loan)
        } catch {
            state = .failed(
                (error as? LocalizedError)?.errorDescription
                    ?? "No se pudo cargar el préstamo."
            )
        }
    }

    func downloadComprobante(using client: APIClient, loanId: String) async {
        isDownloading = true
        comprobanteError = nil
        do {
            comprobante = try await AccountingCashFinancingService(client: client).loanComprobante(loanId)
        } catch {
            comprobanteError = (error as? LocalizedError)?.errorDescription
                ?? "No se pudo descargar el comprobante."
        }
        isDownloading = false
    }
}

/// Detalle de préstamo con comprobante y registro de pagos.
struct CashLoanDetailView: View {
    @EnvironmentObject private var session: SessionManager
    @StateObject private var viewModel = CashLoanDetailViewModel()

    let loanId: String
    @State private var showPaymentSheet = false

    var body: some View {
        content
            .navigationTitle("Préstamo")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                if case .loaded = viewModel.state {
                    ToolbarItem(placement: .primaryAction) {
                        Button("Registrar pago") { showPaymentSheet = true }
                    }
                }
            }
            .sheet(isPresented: $showPaymentSheet) {
                CashPaymentSheet(register: { request in
                    _ = try await AccountingCashFinancingService(client: session.client)
                        .registerLoanPayment(id: loanId, request)
                }, onPaid: {
                    Task { await viewModel.load(using: session.client, loanId: loanId) }
                })
            }
            .task { await viewModel.load(using: session.client, loanId: loanId) }
    }

    @ViewBuilder
    private var content: some View {
        switch viewModel.state {
        case .idle, .loading:
            LoadingView(message: "Cargando préstamo…")
        case .failed(let message):
            ErrorStateView(message: message) {
                Task { await viewModel.load(using: session.client, loanId: loanId) }
            }
        case .loaded(let loan):
            List {
                Section("Préstamo") {
                    LabeledContent("Capital", value: money(loan.montoCapital, currencyCode: loan.moneda))
                    if let estado = loan.estado, !estado.isEmpty {
                        LabeledContent("Estado", value: estado)
                    }
                    if let interes = loan.tasaInteres {
                        LabeledContent(
                            "Tasa de interés",
                            value: "\(Formatters.decimal.string(from: NSNumber(value: interes)) ?? "\(interes)") %"
                        )
                    }
                    if let vencimiento = loan.fechaVencimiento, !vencimiento.isEmpty {
                        LabeledContent("Vencimiento", value: vencimiento)
                    }
                    LabeledContent("Moneda", value: loan.moneda ?? "—")
                }

                Section("Comprobante") {
                    if let data = viewModel.comprobante {
                        ShareLink(
                            item: data,
                            preview: SharePreview(
                                "Comprobante \(loanId)",
                                image: Image(systemName: "doc")
                            )
                        ) {
                            Label("Compartir comprobante", systemImage: "square.and.arrow.up")
                                .frame(maxWidth: .infinity, minHeight: 44)
                        }
                    } else {
                        Button {
                            Task {
                                await viewModel.downloadComprobante(using: session.client, loanId: loanId)
                            }
                        } label: {
                            HStack {
                                if viewModel.isDownloading { ProgressView() }
                                Text("Descargar comprobante")
                            }
                            .frame(maxWidth: .infinity, minHeight: 44)
                        }
                        .disabled(viewModel.isDownloading)
                    }
                    if let error = viewModel.comprobanteError {
                        Text(error)
                            .foregroundStyle(.red)
                            .font(.footnote)
                    }
                }
            }
        }
    }
}

// MARK: - Fila compartida

/// Fila de préstamo/deuda: estado, monto y vencimiento.
func cashOperationRow(title: String, monto: Double?, moneda: String?, vencimiento: String?) -> some View {
    VStack(alignment: .leading, spacing: 4) {
        HStack {
            Text(title)
                .font(.headline)
                .lineLimit(1)
            Spacer()
            Text(money(monto, currencyCode: moneda))
                .font(.headline)
                .monospacedDigit()
        }
        if let vencimiento, !vencimiento.isEmpty {
            Text("Vence: \(vencimiento)")
                .font(.footnote)
                .foregroundStyle(.secondary)
        }
    }
    .frame(minHeight: 44)
}
