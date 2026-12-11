import SwiftUI

// MARK: - Listado

@MainActor
final class BankAccountsViewModel: ObservableObject {
    enum State: Equatable {
        case idle
        case loading
        case loaded([BankAccount])
        case failed(String)
    }

    @Published private(set) var state: State = .idle

    func load(using client: APIClient) async {
        state = .loading
        do {
            let accounts = try await AccountingBankingService(client: client).listAccounts()
            state = .loaded(accounts)
        } catch {
            state = .failed(
                (error as? LocalizedError)?.errorDescription
                    ?? "No se pudieron cargar las cuentas."
            )
        }
    }
}

/// Listado de cuentas bancarias con saldos.
struct BankAccountsView: View {
    @EnvironmentObject private var session: SessionManager
    @StateObject private var viewModel = BankAccountsViewModel()

    var body: some View {
        content
            .navigationTitle("Cuentas bancarias")
            .navigationDestination(for: BankAccount.self) { account in
                if !account.id.isEmpty {
                    BankAccountDetailView(accountId: account.id)
                }
            }
            .task { await viewModel.load(using: session.client) }
            .refreshable { await viewModel.load(using: session.client) }
    }

    @ViewBuilder
    private var content: some View {
        switch viewModel.state {
        case .idle, .loading:
            LoadingView(message: "Cargando cuentas…")
        case .failed(let message):
            ErrorStateView(message: message) {
                Task { await viewModel.load(using: session.client) }
            }
        case .loaded(let accounts):
            if accounts.isEmpty {
                EmptyStateView(
                    title: "Sin cuentas",
                    message: "No hay cuentas bancarias registradas.",
                    systemImage: "creditcard"
                )
            } else {
                List(accounts) { account in
                    NavigationLink(value: account) {
                        VStack(alignment: .leading, spacing: 4) {
                            Text(account.displayName)
                                .font(.headline)
                                .lineLimit(1)
                            HStack {
                                if let numero = account.numeroCuenta, !numero.isEmpty {
                                    Text(numero)
                                }
                                if let tipo = account.tipoCuenta, !tipo.isEmpty {
                                    Text("· \(tipo)")
                                }
                            }
                            .font(.footnote)
                            .foregroundStyle(.secondary)
                            HStack {
                                Text("Saldo")
                                    .font(.footnote)
                                    .foregroundStyle(.secondary)
                                Spacer()
                                Text(money(account.saldo, currencyCode: account.moneda))
                                    .font(.headline)
                                    .monospacedDigit()
                            }
                        }
                        .frame(minHeight: 44)
                        .opacity(account.isActive == false ? 0.5 : 1)
                    }
                }
                .listStyle(.plain)
            }
        }
    }
}

// MARK: - Detalle + historial

@MainActor
final class BankAccountDetailViewModel: ObservableObject {
    enum State: Equatable {
        case idle
        case loading
        case loaded(BankAccount, [BankAccountTransaction])
        case failed(String)
    }

    @Published private(set) var state: State = .idle

    func load(using client: APIClient, accountId: String) async {
        state = .loading
        do {
            let service = AccountingBankingService(client: client)
            async let account = service.getAccount(accountId)
            async let history = service.accountHistory(accountId)
            let (a, h) = try await (account, history)
            state = .loaded(a, h.transacciones)
        } catch {
            state = .failed(
                (error as? LocalizedError)?.errorDescription
                    ?? "No se pudo cargar la cuenta."
            )
        }
    }
}

/// Detalle de cuenta con su historial de movimientos.
struct BankAccountDetailView: View {
    @EnvironmentObject private var session: SessionManager
    @StateObject private var viewModel = BankAccountDetailViewModel()

    let accountId: String

    var body: some View {
        content
            .navigationTitle("Cuenta")
            .navigationBarTitleDisplayMode(.inline)
            .task { await viewModel.load(using: session.client, accountId: accountId) }
    }

    @ViewBuilder
    private var content: some View {
        switch viewModel.state {
        case .idle, .loading:
            LoadingView(message: "Cargando cuenta…")
        case .failed(let message):
            ErrorStateView(message: message) {
                Task { await viewModel.load(using: session.client, accountId: accountId) }
            }
        case .loaded(let account, let transactions):
            List {
                Section("Cuenta") {
                    Text(account.displayName)
                        .font(.title3)
                        .fontWeight(.bold)
                    if let numero = account.numeroCuenta, !numero.isEmpty {
                        LabeledContent("Número", value: numero)
                    }
                    if let tipo = account.tipoCuenta, !tipo.isEmpty {
                        LabeledContent("Tipo", value: tipo)
                    }
                    LabeledContent("Moneda", value: account.moneda ?? "—")
                    LabeledContent("Saldo", value: money(account.saldo, currencyCode: account.moneda))
                }

                Section("Movimientos (\(transactions.count))") {
                    if transactions.isEmpty {
                        Text("Sin movimientos.")
                            .foregroundStyle(.secondary)
                    } else {
                        ForEach(transactions) { tx in
                            VStack(alignment: .leading, spacing: 4) {
                                HStack {
                                    Text(tx.descripcion)
                                        .font(.subheadline)
                                        .lineLimit(2)
                                    Spacer()
                                    Text(money(tx.montoOriginal, currencyCode: tx.monedaOriginal))
                                        .font(.subheadline)
                                        .monospacedDigit()
                                }
                                HStack {
                                    Text(tx.tipoMovimiento)
                                        .font(.footnote)
                                        .foregroundStyle(.secondary)
                                    Spacer()
                                    Text(Formatters.shortDateTime.string(from: tx.fecha))
                                        .font(.footnote)
                                        .foregroundStyle(.secondary)
                                }
                            }
                            .frame(minHeight: 44)
                        }
                    }
                }
            }
        }
    }
}
