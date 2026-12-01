import UIKit
import Capacitor

class SceneDelegate: UIResponder, UIWindowSceneDelegate {
    var window: UIWindow?

    func scene(_ scene: UIScene, willConnectTo session: UISceneSession, options connectionOptions: UIScene.ConnectionOptions) {
        guard let windowScene = scene as? UIWindowScene else { return }

        window = UIWindow(windowScene: windowScene)
        window?.rootViewController = DaevoBridgeViewController()
        window?.makeKeyAndVisible()

        SceneDelegateProxy.shared.scene(scene, willConnectTo: session, options: connectionOptions)
        widgetAktion(connectionOptions.urlContexts)
    }

    /// Ein Tipp im Widget kommt als daevo://frage, essen, gedanken oder plan. Die Aktion
    /// liegt in der App Group, bis die Web App sie abholt: bei einem Kaltstart
    /// ist sie noch nicht geladen, und ein Aufruf liefe ins Leere.
    private func widgetAktion(_ kontexte: Set<UIOpenURLContext>) {
        guard let url = kontexte.first?.url, url.scheme == "daevo", let aktion = url.host else { return }
        UserDefaults(suiteName: "group.de.daevo.app")?.set(aktion, forKey: "daevo.widget.aktion")
        (window?.rootViewController as? CAPBridgeViewController)?.bridge?.webView?
            .evaluateJavaScript("window.daevoWidgetAktion && window.daevoWidgetAktion()", completionHandler: nil)
    }

    func sceneDidEnterBackground(_ scene: UIScene) {
        // Einmal sofort prüfen und den nächsten Lauf im Hintergrund anfragen.
        KalenderWache.shared.pruefen()
        KalenderWache.shared.planen()
    }

    func scene(_ scene: UIScene, openURLContexts URLContexts: Set<UIOpenURLContext>) {
        SceneDelegateProxy.shared.scene(scene, openURLContexts: URLContexts)
        widgetAktion(URLContexts)
    }

    func scene(_ scene: UIScene, continue userActivity: NSUserActivity) {
        SceneDelegateProxy.shared.scene(scene, continue: userActivity)
    }
}
