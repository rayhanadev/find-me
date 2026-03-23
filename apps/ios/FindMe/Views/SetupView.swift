import SwiftUI

struct SetupView: View {
    @State private var code = ""
    @State private var isPairing = false
    @State private var errorMessage: String?
    @FocusState private var isFocused: Bool
    let onComplete: () -> Void

    private var isCodeValid: Bool {
        code.count == 6
    }

    var body: some View {
        VStack(spacing: 0) {
            Spacer()

            VStack(spacing: 16) {
                Image(systemName: "location.fill")
                    .font(.system(size: 56, weight: .light))
                    .foregroundStyle(Color.accentColor)
                    .symbolEffect(.pulse, options: .repeating)

                Text("FindMe")
                    .font(.system(.largeTitle, design: .rounded, weight: .bold))

                Text("Enter the pairing code from\nthe FindMe website.")
                    .font(.subheadline)
                    .foregroundStyle(.secondary)
                    .multilineTextAlignment(.center)
                    .lineSpacing(2)
            }
            .padding(.bottom, 40)

            VStack(spacing: 12) {
                TextField("", text: $code, prompt: Text("ABC123").foregroundStyle(.quaternary))
                    .font(.system(size: 32, weight: .bold, design: .monospaced))
                    .multilineTextAlignment(.center)
                    .textInputAutocapitalization(.characters)
                    .autocorrectionDisabled()
                    .focused($isFocused)
                    .onChange(of: code) { _, newValue in
                        code = String(newValue.uppercased().prefix(6))
                    }
                    .onSubmit { if isCodeValid { Task { await pair() } } }
                    .submitLabel(.go)
                    .padding(14)
                    .background(Color(.secondarySystemBackground), in: RoundedRectangle(cornerRadius: 12))

                if let errorMessage {
                    HStack(spacing: 6) {
                        Image(systemName: "exclamationmark.circle.fill")
                        Text(errorMessage)
                    }
                    .font(.caption)
                    .foregroundStyle(.red)
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .padding(.top, 4)
                }
            }
            .padding(.horizontal, 28)

            Spacer()

            Button {
                Task { await pair() }
            } label: {
                Group {
                    if isPairing {
                        ProgressView()
                            .tint(.white)
                    } else {
                        Text("Pair Device")
                            .fontWeight(.semibold)
                    }
                }
                .frame(maxWidth: .infinity)
                .frame(height: 52)
            }
            .buttonStyle(.borderedProminent)
            .buttonBorderShape(.roundedRectangle(radius: 14))
            .controlSize(.large)
            .disabled(!isCodeValid || isPairing)
            .padding(.horizontal, 28)
            .padding(.bottom, 16)

            Text("Get a code at findme.vercel.app")
                .font(.caption2)
                .foregroundStyle(.tertiary)
                .padding(.bottom, 32)
        }
        .onAppear { isFocused = true }
    }

    private func pair() async {
        errorMessage = nil
        isPairing = true
        defer { isPairing = false }

        guard let url = URL(string: "\(Configuration.serverBaseURL)/api/device-codes/claim") else {
            errorMessage = "Invalid server URL."
            return
        }

        var request = URLRequest(url: url)
        request.httpMethod = "POST"
        request.setValue("application/json", forHTTPHeaderField: "Content-Type")
        request.timeoutInterval = 10

        struct ClaimRequest: Encodable {
            let code: String
            let device_id: String
            let device_name: String
        }

        let payload = ClaimRequest(
            code: code,
            device_id: Configuration.deviceId,
            device_name: Configuration.deviceName
        )

        guard let body = try? JSONEncoder().encode(payload) else {
            errorMessage = "Failed to encode request."
            return
        }
        request.httpBody = body

        do {
            let (data, response) = try await URLSession.shared.data(for: request)
            guard let http = response as? HTTPURLResponse else {
                errorMessage = "Invalid response."
                return
            }

            if http.statusCode == 404 {
                errorMessage = "Invalid code."
                return
            }

            if http.statusCode == 410 {
                errorMessage = "Code expired or already used."
                return
            }

            guard (200...299).contains(http.statusCode) else {
                errorMessage = "Server error (\(http.statusCode))."
                return
            }

            struct ClaimResponse: Decodable {
                let device_token: String
                let server_url: String
            }

            guard let result = try? JSONDecoder().decode(ClaimResponse.self, from: data) else {
                errorMessage = "Unexpected response."
                return
            }

            Configuration.deviceToken = result.device_token
            onComplete()
        } catch is CancellationError {
            return
        } catch let error as URLError where error.code == .timedOut {
            errorMessage = "Connection timed out."
        } catch let error as URLError where error.code == .cannotConnectToHost {
            errorMessage = "Cannot connect to server."
        } catch {
            errorMessage = "Connection failed: \(error.localizedDescription)"
        }
    }
}
