import UIKit
import Capacitor

@UIApplicationMain
class AppDelegate: UIResponder, UIApplicationDelegate {

    var window: UIWindow?

    func application(_ application: UIApplication, didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
        // Vor allem anderen: tippt jemand in einer Mitteilung auf eine Antwort,
        // startet iOS die App ohne Fenster, und die Antwort käme sonst nirgends an.
        MitteilungenZentrale.shared.einrichten()
        UhrZentrale.shared.einrichten()
        // Muss vor dem Ende dieser Methode stehen, sonst lehnt iOS die Aufgabe ab.
        KalenderWache.shared.registrieren()
        // Ein Training von der Uhr meldet sich auch bei geschlossener App.
        TrainingWache.shared.starten()
        // Neuer Schlaf in Apple Health meldet sich am Morgen.
        SchlafWache.shared.starten()
        return true
    }

    func applicationWillResignActive(_ application: UIApplication) {
        // Sent when the application is about to move from active to inactive state. This can occur for certain types of temporary interruptions (such as an incoming phone call or SMS message) or when the user quits the application and it begins the transition to the background state.
        // Use this method to pause ongoing tasks, disable timers, and invalidate graphics rendering callbacks. Games should use this method to pause the game.
    }

    func applicationDidEnterBackground(_ application: UIApplication) {
        // Mit Szenen ruft iOS das nicht auf. Der Wechsel in den Hintergrund
        // steht in SceneDelegate.sceneDidEnterBackground.
    }

    func applicationWillEnterForeground(_ application: UIApplication) {
        // Called as part of the transition from the background to the active state; here you can undo many of the changes made on entering the background.
    }

    func applicationDidBecomeActive(_ application: UIApplication) {
        // Restart any tasks that were paused (or not yet started) while the application was inactive. If the application was previously in the background, optionally refresh the user interface.
    }

    func applicationWillTerminate(_ application: UIApplication) {
        // Called when the application is about to terminate. Save data if appropriate. See also applicationDidEnterBackground:.
    }

    func application(_ application: UIApplication,
                     configurationForConnecting connectingSceneSession: UISceneSession,
                     options: UIScene.ConnectionOptions) -> UISceneConfiguration {
        let config = UISceneConfiguration(name: "Default Configuration",
                                          sessionRole: connectingSceneSession.role)
        config.delegateClass = SceneDelegate.self
        return config
    }
}
