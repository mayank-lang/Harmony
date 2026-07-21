import UIKit
import Capacitor
 
class ViewController: CAPBridgeViewController {
    override func viewDidLoad() {
        super.viewDidLoad()
    }
 
    override open func capacitorDidLoad() {
        // Register the native LlamaPlugin
        bridge?.registerPluginInstance(LlamaPlugin())
    }
}
