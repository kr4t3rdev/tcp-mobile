import SwiftUI

struct AdminUserAvatar: View {
    let name: String
    let tint: Color
    var size: CGFloat = 48

    private var initials: String {
        String(name.split(separator: " ").prefix(2).compactMap { $0.first }).uppercased()
    }

    var body: some View {
        Text(initials.isEmpty ? "?" : initials)
            .font(.system(size: size * 0.34, weight: .bold))
            .foregroundStyle(tint)
            .frame(width: size, height: size)
            .background(tint.opacity(0.13), in: Circle())
            .overlay {
                Circle()
                    .strokeBorder(tint.opacity(0.22), lineWidth: 1)
            }
            .accessibilityLabel("Iniciales de \(name)")
    }
}

struct AdminUserStatusBadge: View {
    let title: String
    let tint: Color

    var body: some View {
        Text(title)
            .font(.caption2.weight(.semibold))
            .foregroundStyle(tint)
            .padding(.horizontal, 8)
            .padding(.vertical, 5)
            .background(tint.opacity(0.12), in: Capsule())
    }
}

struct AdminUserCard: View {
    let user: AdminUserItem

    private var statusTitle: String {
        if user.isLocked { return "Bloqueado" }
        return user.isActive ? "Activo" : "Inactivo"
    }

    private var statusTint: Color {
        if user.isLocked { return .red }
        return user.isActive ? .green : .secondary
    }

    var body: some View {
        HStack(spacing: 14) {
            AdminUserAvatar(
                name: user.name,
                tint: user.isLocked ? .red : .blue
            )

            VStack(alignment: .leading, spacing: 5) {
                HStack(spacing: 8) {
                    Text(user.name)
                        .font(.headline)
                        .lineLimit(1)

                    Spacer(minLength: 4)
                    AdminUserStatusBadge(title: statusTitle, tint: statusTint)
                }

                Text(user.email)
                    .font(.subheadline)
                    .foregroundStyle(.secondary)
                    .lineLimit(1)

                HStack(spacing: 6) {
                    Label(user.role, systemImage: "person.badge.key")
                    if let tenant = user.tenantName, !tenant.isEmpty {
                        Label(tenant, systemImage: "building.2")
                            .lineLimit(1)
                    }
                }
                .font(.caption)
                .foregroundStyle(.secondary)
            }

            Image(systemName: "chevron.right")
                .font(.caption.weight(.semibold))
                .foregroundStyle(.tertiary)
        }
        .padding(14)
        .background(.thinMaterial, in: RoundedRectangle(cornerRadius: 18, style: .continuous))
        .overlay {
            RoundedRectangle(cornerRadius: 18, style: .continuous)
                .strokeBorder(.primary.opacity(0.07), lineWidth: 1)
        }
    }
}

struct AdminUserDetailHeader: View {
    let detail: AdminUserDetail

    var body: some View {
        VStack(spacing: 10) {
            AdminUserAvatar(
                name: detail.name,
                tint: detail.isLocked ? .red : .blue,
                size: 72
            )

            Text(detail.name)
                .font(.title2.weight(.bold))
                .multilineTextAlignment(.center)

            Text(detail.email)
                .font(.subheadline)
                .foregroundStyle(.secondary)

            AdminUserStatusBadge(
                title: detail.isLocked ? "Bloqueado" : (detail.isActive ? "Activo" : "Inactivo"),
                tint: detail.isLocked ? .red : (detail.isActive ? .green : .secondary)
            )
        }
        .frame(maxWidth: .infinity)
        .padding(.vertical, 16)
    }
}
