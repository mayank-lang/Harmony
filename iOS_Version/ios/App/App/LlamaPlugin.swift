import Foundation
import Capacitor
 
/**
 * LlamaPlugin — iOS equivalent of LlamaPlugin.java
 *
 * Key differences from Android:
 *   - Written in Swift, calls C++ via LlamaWrapper (Obj-C++ bridge)
 *   - GPU uses Metal instead of Vulkan (set automatically by llama.cpp)
 *   - Model loaded directly from Bundle path — no copy needed on iOS
 *     because bundle resources sit on a real filesystem, not inside a zip
 *   - No JNI — Swift calls C++ through Obj-C++ bridging header
 */
@objc(LlamaPlugin)
public class LlamaPlugin: CAPPlugin {
 
    private var wrapper: LlamaWrapper?
    private var isModelReady   = false
    private var isModelLoading = false
    private var cancelGeneration = false
    private let queue = DispatchQueue(
        label: "com.harmony.app.llama",
        qos: .userInitiated
    )
 
    // MARK: - loadModel
 
    @objc func loadModel(_ call: CAPPluginCall) {
        guard !isModelReady else {
            call.resolve(["status": "ready"]); return
        }
        guard !isModelLoading else {
            call.resolve(["status": "loading"]); return
        }
 
        isModelLoading = true
        notifyProgress("loading", percent: 0, message: "Starting…")
 
        queue.async { [weak self] in
            guard let self else { return }
            do {
                // ── Locate GGUF in the app bundle ──────────────────────────
                // On iOS the bundle is an uncompressed directory on the
                // real filesystem, so llama.cpp can mmap it directly.
                // No copy to a writable directory is needed (unlike Android
                // where the APK is a zip and AssetManager streams from it).
                guard let path = Bundle.main.path(
                    forResource: "gemma-3-1b-q4_k_m", ofType: "gguf"
                ) else {
                    throw LlamaError.modelNotFound(
                        "gemma-3-1b-q4_k_m.gguf not found in app bundle. " +
                        "Drag it into Xcode and tick 'Add to target'."
                    )
                }
 
                self.notifyProgress("initializing", percent: 30,
                    message: "Loading model…")
 
                let w = LlamaWrapper()
                guard w.loadModel(path) == 0 else {
                    throw LlamaError.loadFailed("LlamaWrapper.loadModel failed")
                }
                self.wrapper = w
 
                self.isModelReady   = true
                self.isModelLoading = false
                self.notifyProgress("ready", percent: 100, message: "Model ready")
                call.resolve(["status": "ready"])
 
            } catch {
                self.isModelLoading = false
                self.notifyError(error.localizedDescription)
                call.reject(error.localizedDescription)
            }
        }
    }
 
    // MARK: - warmUp
 
    @objc func warmUp(_ call: CAPPluginCall) {
        guard isModelReady, let wrapper else {
            call.resolve(); return
        }
        // Fire and forget — warms Vulkan/Metal shader cache so first real
        // query doesn't stall compiling shaders
        queue.async {
            _ = wrapper.initGeneration("<bos><start_of_turn>user\nHi<end_of_turn>\n<start_of_turn>model\n",
                maxTokens: 1, temperature: 0.1)
            _ = wrapper.nextToken()
            call.resolve(["status": "warmed_up"])
        }
    }
 
    // MARK: - generate (streaming chat)
 
    @objc func generate(_ call: CAPPluginCall) {
        guard isModelReady, let wrapper else {
            call.reject("Model not ready"); return
        }
        guard let messages = call.getArray("messages") as? [[String: String]] else {
            call.reject("Invalid messages"); return
        }
        let maxTokens = call.getInt("maxTokens") ?? 500
        call.keepAlive = true
 
        queue.async { [weak self] in
            guard let self else { return }
            self.cancelGeneration = false
            do {
                let prompt = self.buildChatPrompt(messages)
                guard wrapper.initGeneration(prompt,
                    maxTokens: Int32(maxTokens), temperature: 0.7) == 0
                else { throw LlamaError.initFailed }
 
                var full = ""
                while !wrapper.isComplete() && !self.cancelGeneration {
                    if let tok = wrapper.nextToken(), !tok.isEmpty {
                        full += tok
                        self.notifyListeners("llmUpdate", data: [
                            "status": "update",
                            "text":   full
                        ])
                    }
                }
                call.resolve([
                    "status": "complete",
                    "text":   full.trimmingCharacters(in: .whitespacesAndNewlines)
                ])
            } catch {
                call.reject(error.localizedDescription)
            }
        }
    }
 
    // MARK: - generateOnce (magic fill / skill tree)
 
    @objc func generateOnce(_ call: CAPPluginCall) {
        guard isModelReady, let wrapper else {
            call.reject("Model not ready"); return
        }
        guard let messages = call.getArray("messages") as? [[String: String]] else {
            call.reject("Invalid messages"); return
        }
        let id        = call.getString("id") ?? "0"
        let maxTokens = call.getInt("maxTokens") ?? 100
 
        queue.async { [weak self] in
            guard let self else { return }
            self.cancelGeneration = false
            do {
                let prompt = self.buildChatPrompt(messages)
                guard wrapper.initGeneration(prompt,
                    maxTokens: Int32(maxTokens), temperature: 0.05) == 0
                else { throw LlamaError.initFailed }
 
                var sb = ""
                while !wrapper.isComplete() && !self.cancelGeneration {
                    if let tok = wrapper.nextToken(), !tok.isEmpty { sb += tok }
                }
                call.resolve([
                    "status": "generateOnce_complete",
                    "text":   sb.trimmingCharacters(in: .whitespacesAndNewlines),
                    "id":     id
                ])
            } catch {
                call.reject(error.localizedDescription)
            }
        }
    }
 
    // MARK: - stopGeneration
 
    @objc func stopGeneration(_ call: CAPPluginCall) {
        cancelGeneration = true
        call.resolve()
    }
 
    // MARK: - getStatus
 
    @objc func getStatus(_ call: CAPPluginCall) {
        call.resolve([
            "isModelReady":   isModelReady,
            "isModelLoading": isModelLoading
        ])
    }
 
    // MARK: - Gemma 3 chat template
 
    private func buildChatPrompt(_ messages: [[String: String]]) -> String {
        var s = "<bos>"
        for msg in messages {
            let content = msg["content"] ?? ""
            var role    = msg["role"]    ?? "user"
            if role == "assistant" { role = "model" }
            if role == "system" {
                // Gemma has no system role — fold into first user turn
                s += "<start_of_turn>user\n\(content)\n<end_of_turn>\n"
                continue
            }
            s += "<start_of_turn>\(role)\n\(content)<end_of_turn>\n"
        }
        s += "<start_of_turn>model\n"
        return s
    }
 
    // MARK: - Helpers
 
    private func notifyProgress(_ stage: String, percent: Int, message: String) {
        notifyListeners("llmProgress", data: [
            "status":  stage,
            "percent": percent,
            "message": message
        ])
    }
 
    private func notifyError(_ msg: String) {
        notifyListeners("llmError", data: ["status": "error", "error": msg])
    }
}
 
// MARK: - Errors
 
private enum LlamaError: LocalizedError {
    case modelNotFound(String)
    case loadFailed(String)
    case initFailed
 
    var errorDescription: String? {
        switch self {
        case .modelNotFound(let m): return m
        case .loadFailed(let m):    return m
        case .initFailed:           return "initGeneration failed"
        }
    }
}
