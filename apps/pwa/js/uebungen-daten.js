/**
 * Die Übungsdatenbank.
 *
 * Über 200 verbreitete Übungen, eigenständig verfasst. Namen und Abläufe sind
 * allgemeines Trainingswissen. Übernommen wurde nichts aus der Datenbank einer
 * anderen App, weder Text noch Bild. Das Foto je Übung liegt unter
 * `img/uebungen/<id>.jpg` und `img/uebungen/klein/<id>.jpg`. Es ist für daevo
 * erzeugt und gehört daevo.
 *
 * `alternative` ist ein zweiter Aufbau derselben Übung mit eigenem Foto unter
 * `img/uebungen/alternative/<id>.jpg`, zum Beispiel das Band von unten im Rack.
 *
 * `video` verweist auf ein Erklärvideo auf YouTube. Die Videos gehören ihren
 * Kanälen. daevo verlinkt sie nur und bettet sie nicht ein. Jede Kennung wurde
 * beim Eintragen über YouTube abgerufen. Ein Video kann später gelöscht
 * werden, deshalb gehört die Prüfung der Links in die Pflege.
 *
 * `nurWahl` heisst: steht in Bibliothek, Suche, Tausch und freiem Training,
 * aber der Plan setzt sie nie von selbst ein. So bleiben gespeicherte und neu
 * gebaute Pläne gleich, wenn die Bibliothek wächst.
 *
 * Bezeichner (`id`, `pattern`, `gruppe`, `equipment`, `level`) bleiben
 * ASCII, weil sie gespeichert und verglichen werden. Alles, was der Nutzer
 * liest, steht mit echten Umlauten da.
 *
 * `pattern` ist das Bewegungsmuster. Ein Trainingsplan kann damit je Woche
 * Muster und Muskeln ausbalancieren, statt einzelne Übungen zu zählen.
 * Die Wiederholungsbereiche sind übliche Richtwerte, keine Verordnung.
 */
export const UEBUNGEN = [
 {
  "id": "kniebeuge-langhantel",
  "name": "Kniebeuge (Langhantel)",
  "nameEn": "Barbell Back Squat",
  "pattern": "knee_dominant",
  "primaryMuscles": [
   "Quadrizeps",
   "Gluteus"
  ],
  "secondaryMuscles": [
   "Adduktoren",
   "Rumpf"
  ],
  "equipment": "barbell",
  "level": "intermediate",
  "mechanics": "compound",
  "repRange": "5-10",
  "steps": [
   "Stange auf dem oberen Rücken fixieren, Füße schulterbreit",
   "Bauch anspannen, Brust hoch",
   "Hüfte und Knie gleichzeitig beugen bis mindestens parallel",
   "Mit den Füßen den Boden wegdrücken und aufrichten"
  ],
  "gruppe": "beine",
  "video": {
   "id": "qyN9AdPFYzc",
   "titel": "Das beste KNIEBEUGE TUTORIAL | Richtige Ausführung & Technik mit der Langhantel und Bodyweight",
   "kanal": "Coach Stef",
   "dauer": "9:26"
  }
 },
 {
  "id": "frontkniebeuge",
  "name": "Frontkniebeuge",
  "nameEn": "Front Squat",
  "pattern": "knee_dominant",
  "primaryMuscles": [
   "Quadrizeps"
  ],
  "secondaryMuscles": [
   "Gluteus",
   "Rumpf"
  ],
  "equipment": "barbell",
  "level": "advanced",
  "mechanics": "compound",
  "repRange": "5-8",
  "steps": [
   "Stange auf den vorderen Schultern, Ellbogen zeigen nach vorn",
   "Oberkörper aufrecht halten",
   "Tief in die Hocke, Knie folgen den Zehen",
   "Aus den Fersen und Mittelfuß aufstehen"
  ],
  "gruppe": "beine",
  "video": {
   "id": "UrfBaI0J2xA",
   "titel": "FRONTKNIEBEUGE Anleitung - Technik, Tipps und warum eigentlich?",
   "kanal": "Fitolution",
   "dauer": "6:47"
  }
 },
 {
  "id": "goblet-kniebeuge",
  "name": "Goblet-Kniebeuge",
  "nameEn": "Goblet Squat",
  "pattern": "knee_dominant",
  "primaryMuscles": [
   "Quadrizeps",
   "Gluteus"
  ],
  "secondaryMuscles": [
   "Rumpf"
  ],
  "equipment": "dumbbell",
  "level": "beginner",
  "mechanics": "compound",
  "repRange": "8-15",
  "steps": [
   "Hantel vor der Brust halten",
   "Füße etwas breiter als schulterbreit, Zehen leicht nach außen",
   "Ellbogen zwischen die Knie absenken",
   "Aufrecht hochdrücken"
  ],
  "gruppe": "beine",
  "video": {
   "id": "FQiMMHcWLLM",
   "titel": "Goblet Squat Ausführung | Technik, Form & Typische Fehler",
   "kanal": "Myprotein Deutschland",
   "dauer": "5:43"
  }
 },
 {
  "id": "beinpresse",
  "name": "Beinpresse",
  "nameEn": "Leg Press",
  "pattern": "knee_dominant",
  "primaryMuscles": [
   "Quadrizeps",
   "Gluteus"
  ],
  "secondaryMuscles": [
   "Adduktoren"
  ],
  "equipment": "machine",
  "level": "beginner",
  "mechanics": "compound",
  "repRange": "8-15",
  "steps": [
   "Rücken und Gesäß fest ans Polster",
   "Füße schulterbreit auf die Platte",
   "Kontrolliert beugen, bis die Knie ca. 90 Grad erreichen",
   "Drücken, Knie oben nicht durchstrecken"
  ],
  "gruppe": "beine",
  "video": {
   "id": "1ve7AAEPMnw",
   "titel": "Die richtige Ausführung der Beinpresse - Technikcheck",
   "kanal": "Power & Fitness",
   "dauer": "1:17"
  }
 },
 {
  "id": "bulgarian-split-squat",
  "name": "Bulgarian Split Squat",
  "nameEn": "Bulgarian Split Squat",
  "pattern": "unilateral_legs",
  "primaryMuscles": [
   "Quadrizeps",
   "Gluteus"
  ],
  "secondaryMuscles": [
   "Adduktoren"
  ],
  "equipment": "dumbbell",
  "level": "intermediate",
  "mechanics": "compound",
  "repRange": "8-12",
  "steps": [
   "Hinteren Fuß auf einer Bank ablegen",
   "Vorderer Fuß weit genug vor der Bank",
   "Gerade nach unten senken",
   "Mit dem vorderen Bein hochdrücken"
  ],
  "gruppe": "beine",
  "video": {
   "id": "oZINNA7ljvc",
   "titel": "Bulgarien Split Squats - Darauf solltest DU achten !",
   "kanal": "Quantum Leap Fitness",
   "dauer": "4:09"
  }
 },
 {
  "id": "ausfallschritt",
  "name": "Ausfallschritt",
  "nameEn": "Lunge",
  "pattern": "unilateral_legs",
  "primaryMuscles": [
   "Quadrizeps",
   "Gluteus"
  ],
  "secondaryMuscles": [
   "Beinbeuger"
  ],
  "equipment": "dumbbell",
  "level": "beginner",
  "mechanics": "compound",
  "repRange": "8-12",
  "steps": [
   "Aufrecht stehen, großen Schritt nach vorn",
   "Hinteres Knie Richtung Boden senken",
   "Vorderes Knie bleibt über dem Fuß",
   "Mit dem vorderen Bein zurückdrücken"
  ],
  "gruppe": "beine",
  "video": {
   "id": "oqfoPtRkock",
   "titel": "Ausfallschritte lernen (Technik Tutorial) | Richtige Ausführung mit Langhantel und Co.",
   "kanal": "Coach Stef",
   "dauer": "7:40"
  }
 },
 {
  "id": "step-up",
  "name": "Step-up",
  "nameEn": "Step-Up",
  "pattern": "unilateral_legs",
  "primaryMuscles": [
   "Quadrizeps",
   "Gluteus"
  ],
  "secondaryMuscles": [],
  "equipment": "dumbbell",
  "level": "beginner",
  "mechanics": "compound",
  "repRange": "8-12",
  "steps": [
   "Ganzen Fuß auf die Erhöhung stellen",
   "Oberkörper aufrecht",
   "Mit dem vorderen Bein hochsteigen",
   "Kontrolliert absteigen"
  ],
  "gruppe": "beine",
  "video": {
   "id": "WCFCdxzFBa4",
   "titel": "How to do the STEP UP: technique and common mistakes",
   "kanal": "Get Exercise Confident",
   "dauer": "2:52"
  }
 },
 {
  "id": "hackenschmidt-kniebeuge",
  "name": "Hack Squat",
  "nameEn": "Hack Squat",
  "pattern": "knee_dominant",
  "primaryMuscles": [
   "Quadrizeps"
  ],
  "secondaryMuscles": [
   "Gluteus"
  ],
  "equipment": "machine",
  "level": "intermediate",
  "mechanics": "compound",
  "repRange": "8-12",
  "steps": [
   "Rücken fest an die Lehne, Füße schulterbreit",
   "Entriegeln und kontrolliert beugen",
   "Tief gehen, Fersen bleiben am Boden",
   "Hochdrücken ohne Knie durchzustrecken"
  ],
  "gruppe": "beine",
  "video": {
   "id": "qPGHemCz1JM",
   "titel": "Die Königin der Beinübungen! Hackenschmidt!",
   "kanal": "Stefan Kienzl",
   "dauer": "9:18"
  }
 },
 {
  "id": "beinstrecker",
  "name": "Beinstrecker",
  "nameEn": "Leg Extension",
  "pattern": "knee_dominant",
  "primaryMuscles": [
   "Quadrizeps"
  ],
  "secondaryMuscles": [],
  "equipment": "machine",
  "level": "beginner",
  "mechanics": "isolation",
  "repRange": "10-20",
  "steps": [
   "Polster knapp über den Knöcheln einstellen",
   "Rücken an der Lehne",
   "Beine strecken, oben 1 Sekunde halten",
   "Langsam absenken"
  ],
  "gruppe": "beine",
  "video": {
   "id": "ytxKnuWmCdo",
   "titel": "Beinstrecker: Dos & Don'ts – Anleitung für effektives Beintraining 🏋️‍♀️",
   "kanal": "FIT FOR FUN",
   "dauer": "2:55"
  }
 },
 {
  "id": "kreuzheben",
  "name": "Kreuzheben",
  "nameEn": "Conventional Deadlift",
  "pattern": "hip_dominant",
  "primaryMuscles": [
   "Gluteus",
   "Beinbeuger",
   "Rückenstrecker"
  ],
  "secondaryMuscles": [
   "Trapez",
   "Unterarme",
   "Rumpf"
  ],
  "equipment": "barbell",
  "level": "advanced",
  "mechanics": "compound",
  "repRange": "3-8",
  "steps": [
   "Stange über dem Mittelfuß, schulterbreiter Griff",
   "Rücken gerade, Brust hoch, Spannung aufbauen",
   "Boden wegdrücken, Stange nah am Körper führen",
   "Oben Hüfte und Knie strecken, kontrolliert ablegen"
  ],
  "gruppe": "beine",
  "video": {
   "id": "RzDwYJWVOmY",
   "titel": "Kreuzheben lernen (Technik Tutorial) | Richtige Ausführung und Tipps",
   "kanal": "Coach Stef",
   "dauer": "4:31"
  }
 },
 {
  "id": "rumaenisches-kreuzheben",
  "name": "Rumänisches Kreuzheben",
  "nameEn": "Romanian Deadlift",
  "pattern": "hip_dominant",
  "primaryMuscles": [
   "Beinbeuger",
   "Gluteus"
  ],
  "secondaryMuscles": [
   "Rückenstrecker"
  ],
  "equipment": "barbell",
  "level": "intermediate",
  "mechanics": "compound",
  "repRange": "6-12",
  "steps": [
   "Aufrecht stehen, Stange vor den Oberschenkeln",
   "Knie leicht gebeugt, Hüfte nach hinten schieben",
   "Stange an den Beinen entlang absenken, bis du die Dehnung hinten im Oberschenkel spürst",
   "Hüfte nach vorn schieben und aufrichten"
  ],
  "gruppe": "beine",
  "video": {
   "id": "J3AsbKDVfpo",
   "titel": "Technik Tutorial! Wie geht Rumänisches Kreuzheben? - Die beste Übung für den Po 🍑",
   "kanal": "HERO Workout",
   "dauer": "1:26"
  }
 },
 {
  "id": "sumo-kreuzheben",
  "name": "Sumo-Kreuzheben",
  "nameEn": "Sumo Deadlift",
  "pattern": "hip_dominant",
  "primaryMuscles": [
   "Gluteus",
   "Adduktoren",
   "Quadrizeps"
  ],
  "secondaryMuscles": [
   "Rückenstrecker"
  ],
  "equipment": "barbell",
  "level": "advanced",
  "mechanics": "compound",
  "repRange": "3-8",
  "steps": [
   "Breiter Stand, Zehen nach außen",
   "Griff innerhalb der Knie, Brust hoch",
   "Knie nach außen drücken, Boden wegdrücken",
   "Hüfte nach vorn und aufrichten"
  ],
  "gruppe": "beine",
  "video": {
   "id": "_lexc7LnIQc",
   "titel": "SUMO KREUZHEBEN ANLEITUNG - Technik & Tipps | SHERRYPOWER.DE",
   "kanal": "Fitolution",
   "dauer": "5:24"
  }
 },
 {
  "id": "trap-bar-kreuzheben",
  "name": "Trap-Bar-Kreuzheben",
  "nameEn": "Trap Bar Deadlift",
  "pattern": "hip_dominant",
  "primaryMuscles": [
   "Quadrizeps",
   "Gluteus"
  ],
  "secondaryMuscles": [
   "Rückenstrecker",
   "Trapez"
  ],
  "equipment": "trap_bar",
  "level": "beginner",
  "mechanics": "compound",
  "repRange": "5-10",
  "steps": [
   "In die Mitte der Trap Bar stellen, Griffe fassen",
   "Brust hoch, Rücken gerade",
   "Boden wegdrücken",
   "Oben aufrecht stehen, kontrolliert absetzen"
  ],
  "gruppe": "beine",
  "video": {
   "id": "iHnfRkZPLMk",
   "titel": "Trap Bar Deadlift: Richtige Ausführung & Technik erklärt",
   "kanal": "Muscle Man Fitness by Shaun",
   "dauer": "2:19"
  }
 },
 {
  "id": "hip-thrust",
  "name": "Hip Thrust",
  "nameEn": "Barbell Hip Thrust",
  "pattern": "hip_dominant",
  "primaryMuscles": [
   "Gluteus"
  ],
  "secondaryMuscles": [
   "Beinbeuger"
  ],
  "equipment": "barbell",
  "level": "intermediate",
  "mechanics": "compound",
  "repRange": "8-12",
  "steps": [
   "Oberer Rücken an der Bank, Stange auf der Hüfte",
   "Füße hüftbreit, Schienbeine oben senkrecht",
   "Hüfte nach oben strecken",
   "Oben Gesäß 1 Sekunde anspannen"
  ],
  "gruppe": "beine",
  "video": {
   "id": "Y0bmWyhsLXQ",
   "titel": "HIP THRUST - Mit der richtigen Technik deinen PO aufbauen (Technik Tutorial und Ausführung)",
   "kanal": "Coach Stef",
   "dauer": "5:38"
  }
 },
 {
  "id": "glute-bridge",
  "name": "Glute Bridge",
  "nameEn": "Glute Bridge",
  "pattern": "hip_dominant",
  "primaryMuscles": [
   "Gluteus"
  ],
  "secondaryMuscles": [
   "Beinbeuger"
  ],
  "equipment": "bodyweight",
  "level": "beginner",
  "mechanics": "compound",
  "repRange": "10-20",
  "steps": [
   "Auf dem Rücken, Füße aufgestellt",
   "Bauch anspannen",
   "Hüfte hochdrücken, bis Schultern, Hüfte und Knie eine Linie bilden",
   "Gesäß oben anspannen"
  ],
  "gruppe": "beine",
  "video": {
   "id": "3S7Y7htTdRU",
   "titel": "Hip Thrust & Glute Bridges RICHTIG ausführen - TUTORIAL",
   "kanal": "Salome",
   "dauer": "4:49"
  }
 },
 {
  "id": "good-morning",
  "name": "Good Morning",
  "nameEn": "Good Morning",
  "pattern": "hip_dominant",
  "primaryMuscles": [
   "Beinbeuger",
   "Rückenstrecker"
  ],
  "secondaryMuscles": [
   "Gluteus"
  ],
  "equipment": "barbell",
  "level": "advanced",
  "mechanics": "compound",
  "repRange": "8-12",
  "steps": [
   "Stange auf dem oberen Rücken, Knie leicht gebeugt",
   "Hüfte nach hinten schieben",
   "Oberkörper mit geradem Rücken absenken",
   "Mit der Hüfte aufrichten"
  ],
  "gruppe": "beine",
  "video": {
   "id": "dFl7RwTArTs",
   "titel": "Good Mornings Ausführung - Unteren Rücken richtig trainieren",
   "kanal": "Fitness Einfach Erklärt",
   "dauer": "1:09"
  }
 },
 {
  "id": "liegendes-beinbeugen",
  "name": "Beinbeuger liegend",
  "nameEn": "Lying Leg Curl",
  "alias": ["Liegendes Beinbeugen", "Beinbeugen liegend", "Beincurl liegend", "Leg Curl Maschine"],
  "pattern": "knee_flexion",
  "primaryMuscles": [
   "Beinbeuger"
  ],
  "secondaryMuscles": [],
  "equipment": "machine",
  "level": "beginner",
  "mechanics": "isolation",
  "repRange": "8-15",
  "steps": [
   "Bauch auf die Bank, Polster über den Fersen",
   "Hüfte bleibt unten",
   "Fersen zum Gesäß ziehen",
   "Langsam zurück"
  ],
  "gruppe": "beine",
  "video": {
   "id": "3sUv_uzVZDE",
   "titel": "Beinbeuger Maschine im Liegen - Ausführung",
   "kanal": "Crimefood",
   "dauer": "0:51"
  }
 },
 {
  "id": "sitzendes-beinbeugen",
  "name": "Beinbeuger sitzend",
  "nameEn": "Seated Leg Curl",
  "alias": ["Sitzendes Beinbeugen", "Beinbeugen sitzend", "Beincurl sitzend", "Leg Curl Maschine"],
  "pattern": "knee_flexion",
  "primaryMuscles": [
   "Beinbeuger"
  ],
  "secondaryMuscles": [],
  "equipment": "machine",
  "level": "beginner",
  "mechanics": "isolation",
  "repRange": "8-15",
  "steps": [
   "Oberschenkelpolster fixieren, Rücken anlehnen",
   "Polster über den Fersen",
   "Fersen unter den Sitz ziehen",
   "Langsam zurück in die Dehnung"
  ],
  "gruppe": "beine",
  "video": {
   "id": "-it_EmIE-KY",
   "titel": "Beinbeuger Maschine sitzend - Einstellen und Ausführungen",
   "kanal": "Crimefood",
   "dauer": "0:50"
  }
 },
 {
  "id": "nordic-curl",
  "name": "Nordic Curl",
  "nameEn": "Nordic Hamstring Curl",
  "pattern": "knee_flexion",
  "primaryMuscles": [
   "Beinbeuger"
  ],
  "secondaryMuscles": [
   "Gluteus"
  ],
  "equipment": "bodyweight",
  "level": "advanced",
  "mechanics": "isolation",
  "repRange": "3-8",
  "steps": [
   "Knie auf Polster, Füße fixieren",
   "Körper von Knien bis Kopf gerade halten",
   "So weit wie möglich kontrolliert nach vorn sinken",
   "Mit den Händen abfangen und hochdrücken"
  ],
  "gruppe": "beine",
  "video": {
   "id": "o7jQAybwOkI",
   "titel": "Wie du endlich einen NORDIC HAMSTRING CURL schaffst 🦵",
   "kanal": "AthletenFundament",
   "dauer": "2:28"
  }
 },
 {
  "id": "wadenheben-stehend",
  "name": "Wadenheben stehend",
  "nameEn": "Standing Calf Raise",
  "pattern": "calves",
  "primaryMuscles": [
   "Gastrocnemius"
  ],
  "secondaryMuscles": [
   "Soleus"
  ],
  "equipment": "machine",
  "level": "beginner",
  "mechanics": "isolation",
  "repRange": "8-15",
  "steps": [
   "Ballen auf die Kante, Fersen frei",
   "Knie fast gestreckt",
   "Fersen hochdrücken, oben 1 Sekunde halten",
   "Unten tief dehnen"
  ],
  "gruppe": "beine",
  "video": {
   "id": "_wsvpUWe9VA",
   "titel": "Wadenheben stehend richtig ausführen / Waden trainieren | Doc.Mischa",
   "kanal": "Doc.Mischa",
   "dauer": "3:17"
  }
 },
 {
  "id": "wadenheben-sitzend",
  "name": "Wadenheben sitzend",
  "nameEn": "Seated Calf Raise",
  "pattern": "calves",
  "primaryMuscles": [
   "Soleus"
  ],
  "secondaryMuscles": [
   "Gastrocnemius"
  ],
  "equipment": "machine",
  "level": "beginner",
  "mechanics": "isolation",
  "repRange": "10-20",
  "steps": [
   "Polster auf die Oberschenkel, Ballen auf die Kante",
   "Fersen absenken bis zur Dehnung",
   "Hochdrücken, oben halten",
   "Langsam zurück"
  ],
  "gruppe": "beine",
  "video": {
   "id": "Tu8b-g6GBdU",
   "titel": "Sitzendes Wadenheben - Hammer Strength Seated Calf Raise",
   "kanal": "Power & Fitness",
   "dauer": "1:27"
  }
 },
 {
  "id": "adduktorenmaschine",
  "name": "Adduktorenmaschine",
  "nameEn": "Hip Adduction Machine",
  "pattern": "hip_abd_add",
  "primaryMuscles": [
   "Adduktoren"
  ],
  "secondaryMuscles": [],
  "equipment": "machine",
  "level": "beginner",
  "mechanics": "isolation",
  "repRange": "10-15",
  "steps": [
   "Beine an den Polstern, Rücken angelehnt",
   "Aufrecht sitzen",
   "Beine kontrolliert zusammenführen",
   "Langsam öffnen"
  ],
  "gruppe": "beine",
  "video": {
   "id": "Vx8xOogv-og",
   "titel": "Tutorial Adduktoren Maschine",
   "kanal": "Trainingslab",
   "dauer": "0:56"
  }
 },
 {
  "id": "abduktorenmaschine",
  "name": "Abduktorenmaschine",
  "nameEn": "Hip Abduction Machine",
  "pattern": "hip_abd_add",
  "primaryMuscles": [
   "Gluteus medius"
  ],
  "secondaryMuscles": [],
  "equipment": "machine",
  "level": "beginner",
  "mechanics": "isolation",
  "repRange": "12-20",
  "steps": [
   "Rücken angelehnt, Polster außen an den Knien",
   "Becken stabil halten",
   "Beine nach außen drücken",
   "Langsam zurückführen"
  ],
  "gruppe": "beine",
  "video": {
   "id": "POS16oxNSGY",
   "titel": "Nautilus Hip-Abduction - How to use - Hüft-Abduktion an der Maschine",
   "kanal": "adam&eve Fitness",
   "dauer": "1:23"
  }
 },
 {
  "id": "bankdruecken",
  "name": "Bankdrücken",
  "nameEn": "Barbell Bench Press",
  "pattern": "horizontal_push",
  "primaryMuscles": [
   "Brust"
  ],
  "secondaryMuscles": [
   "Trizeps",
   "vordere Schulter"
  ],
  "equipment": "barbell",
  "level": "intermediate",
  "mechanics": "compound",
  "repRange": "5-10",
  "steps": [
   "Schulterblätter zusammen und nach unten, Füße fest am Boden",
   "Stange über der Brust greifen, etwas breiter als schulterbreit",
   "Zur unteren Brust absenken, Ellbogen ca. 45 Grad",
   "Kraftvoll nach oben drücken"
  ],
  "gruppe": "brust",
  "video": {
   "id": "2qOOGrcxuTE",
   "titel": "BANKDRÜCKEN | Richtige Ausführung mit Lang- und Kurzhanteln | Technik Tutorial und Fehlerquellen",
   "kanal": "Coach Stef",
   "dauer": "7:55"
  }
 },
 {
  "id": "schraegbankdruecken",
  "name": "Schrägbankdrücken",
  "nameEn": "Incline Bench Press",
  "pattern": "incline_push",
  "primaryMuscles": [
   "obere Brust"
  ],
  "secondaryMuscles": [
   "Trizeps",
   "vordere Schulter"
  ],
  "equipment": "barbell",
  "level": "intermediate",
  "mechanics": "compound",
  "repRange": "6-10",
  "steps": [
   "Bank auf ca. 30 Grad, Schulterblätter zusammen",
   "Stange zur oberen Brust absenken",
   "Ellbogen nicht zu weit nach außen",
   "Nach oben drücken"
  ],
  "gruppe": "brust",
  "video": {
   "id": "SzLK0Rr1P4w",
   "titel": "Positives Bankdrücken (Technik Tutorial) | Schrägbank mit Kurzhantel und Langhantel | Obere Brust",
   "kanal": "Coach Stef",
   "dauer": "8:20"
  }
 },
 {
  "id": "kurzhantel-bankdruecken",
  "name": "Kurzhantel-Bankdrücken",
  "nameEn": "Dumbbell Bench Press",
  "pattern": "horizontal_push",
  "primaryMuscles": [
   "Brust"
  ],
  "secondaryMuscles": [
   "Trizeps",
   "vordere Schulter"
  ],
  "equipment": "dumbbell",
  "level": "beginner",
  "mechanics": "compound",
  "repRange": "8-12",
  "steps": [
   "Hanteln über der Brust, Schulterblätter zusammen",
   "Kontrolliert tief absenken bis zur Dehnung",
   "Ellbogen ca. 45 Grad zum Körper",
   "Nach oben drücken"
  ],
  "gruppe": "brust",
  "video": {
   "id": "m_lhdbLuU1w",
   "titel": "Kurzhantel-Bankdrücken – Ausführung und Technik",
   "kanal": "Crimefood",
   "dauer": "1:12"
  }
 },
 {
  "id": "kurzhantel-schraegbankdruecken",
  "name": "Kurzhantel-Schrägbankdrücken",
  "nameEn": "Incline Dumbbell Press",
  "pattern": "incline_push",
  "primaryMuscles": [
   "obere Brust"
  ],
  "secondaryMuscles": [
   "Trizeps",
   "vordere Schulter"
  ],
  "equipment": "dumbbell",
  "level": "beginner",
  "mechanics": "compound",
  "repRange": "8-12",
  "steps": [
   "Bank auf ca. 30 Grad",
   "Hanteln über der oberen Brust",
   "Kontrolliert absenken",
   "Zur Mitte hochdrücken"
  ],
  "gruppe": "brust",
  "video": {
   "id": "fw9VGqMXBmg",
   "titel": "Kurzhantel Schrägbankdrücken - die richtige Ausführung",
   "kanal": "Crimefood",
   "dauer": "0:57"
  }
 },
 {
  "id": "brustpresse",
  "name": "Brustpresse",
  "nameEn": "Machine Chest Press",
  "pattern": "horizontal_push",
  "primaryMuscles": [
   "Brust"
  ],
  "secondaryMuscles": [
   "Trizeps"
  ],
  "equipment": "machine",
  "level": "beginner",
  "mechanics": "compound",
  "repRange": "8-15",
  "steps": [
   "Sitz so einstellen, dass Griffe auf Brusthöhe liegen",
   "Schulterblätter an die Lehne",
   "Nach vorn drücken",
   "Kontrolliert zurückführen"
  ],
  "gruppe": "brust",
  "video": {
   "id": "lzStaoQuFG8",
   "titel": "Brustpresse - Einstellung und Ausführung",
   "kanal": "Crimefood",
   "dauer": "0:58"
  },
  "alias": [
   "Bankdrücken Maschine",
   "Brustpresse Maschine",
   "Chest Press"
  ]
 },
 {
  "id": "liegestuetz",
  "name": "Liegestütz",
  "nameEn": "Push-Up",
  "pattern": "horizontal_push",
  "primaryMuscles": [
   "Brust"
  ],
  "secondaryMuscles": [
   "Trizeps",
   "vordere Schulter",
   "Rumpf"
  ],
  "equipment": "bodyweight",
  "level": "beginner",
  "mechanics": "compound",
  "repRange": "8-20",
  "steps": [
   "Hände etwas breiter als schulterbreit",
   "Körper in einer Linie, Bauch und Gesäß fest",
   "Brust zum Boden absenken",
   "Wegdrücken"
  ],
  "gruppe": "brust",
  "video": {
   "id": "H6Pq6i7xAv4",
   "titel": "Liegestütz richtige Ausführung – Lernen für Anfänger",
   "kanal": "Kraftschule.TV",
   "dauer": "2:57"
  }
 },
 {
  "id": "dips",
  "name": "Dips",
  "nameEn": "Dips",
  "pattern": "horizontal_push",
  "primaryMuscles": [
   "Brust",
   "Trizeps"
  ],
  "secondaryMuscles": [
   "vordere Schulter"
  ],
  "equipment": "bodyweight",
  "level": "intermediate",
  "mechanics": "compound",
  "repRange": "6-12",
  "steps": [
   "Stützen, Schultern tief halten",
   "Leicht nach vorn lehnen",
   "Ellbogen beugen bis ca. 90 Grad",
   "Hochdrücken"
  ],
  "gruppe": "brust",
  "video": {
   "id": "G7UrORTh_FA",
   "titel": "DIPS für Brust oder Trizeps - Welche Variante? Korrekte Ausführung und Technik Tutorial",
   "kanal": "Coach Stef",
   "dauer": "5:13"
  }
 },
 {
  "id": "fliegende-kurzhantel",
  "name": "Fliegende (Kurzhantel)",
  "nameEn": "Dumbbell Fly",
  "pattern": "chest_isolation",
  "primaryMuscles": [
   "Brust"
  ],
  "secondaryMuscles": [],
  "equipment": "dumbbell",
  "level": "intermediate",
  "mechanics": "isolation",
  "repRange": "10-15",
  "steps": [
   "Hanteln über der Brust, Ellbogen leicht gebeugt",
   "Arme in einem Bogen öffnen",
   "Bis zur Dehnung absenken",
   "Bogen zurück zusammenführen"
  ],
  "gruppe": "brust",
  "video": {
   "id": "Hj7PUaz6YAc",
   "titel": "Fliegende mit der Kurzhantel: Ausführung - richtige Technik und Übungsausführung",
   "kanal": "Fitshop ",
   "dauer": "1:05"
  }
 },
 {
  "id": "cable-crossover",
  "name": "Cable Crossover von oben nach unten",
  "nameEn": "High to Low Cable Crossover",
  "pattern": "chest_isolation",
  "primaryMuscles": [
   "Brust"
  ],
  "secondaryMuscles": [],
  "equipment": "cable",
  "level": "beginner",
  "mechanics": "isolation",
  "repRange": "10-15",
  "steps": [
   "Seile hoch einstellen, ein Fuß vor",
   "Leichte Beugung der Ellbogen",
   "Arme in einem Bogen vor der Brust zusammenführen",
   "Kontrolliert öffnen"
  ],
  "gruppe": "brust",
  "video": {
   "id": "0jI4CH6taEs",
   "titel": "CABLE CROSS richtige Ausführung (Technik Tutorial) | So triffst du deine BRUST richtig!",
   "kanal": "Coach Stef",
   "dauer": "5:35"
  },
  "alias": [
   "Butterfly Kabel stehend",
   "Fliegende Kabel"
  ]
 },
 {
  "id": "butterfly-maschine",
  "name": "Butterfly-Maschine",
  "nameEn": "Pec Deck",
  "pattern": "chest_isolation",
  "primaryMuscles": [
   "Brust"
  ],
  "secondaryMuscles": [],
  "equipment": "machine",
  "level": "beginner",
  "mechanics": "isolation",
  "repRange": "10-15",
  "steps": [
   "Sitzhöhe: Griffe auf Brusthöhe",
   "Schultern nach hinten unten",
   "Arme zusammenführen",
   "Langsam öffnen"
  ],
  "gruppe": "brust",
  "video": {
   "id": "y5Z4V_cBDoE",
   "titel": "Die richtige Haltung bei Butterfly (Fly) an der Maschine - Technikcheck",
   "kanal": "Power & Fitness",
   "dauer": "1:00"
  },
  "alias": [
   "Butterfly",
   "Pec Deck",
   "Fliegende Maschine"
  ]
 },
 {
  "id": "schulterdruecken-langhantel",
  "name": "Schulterdrücken (Langhantel)",
  "nameEn": "Overhead Press",
  "pattern": "vertical_push",
  "primaryMuscles": [
   "vordere Schulter",
   "seitliche Schulter"
  ],
  "secondaryMuscles": [
   "Trizeps",
   "Rumpf"
  ],
  "equipment": "barbell",
  "level": "intermediate",
  "mechanics": "compound",
  "repRange": "5-10",
  "steps": [
   "Stange auf Schulterhöhe, Gesäß und Bauch fest",
   "Stange senkrecht über dem Mittelfuß hochdrücken",
   "Kopf nach hinten bewegen, oben wieder nach vorn",
   "Kontrolliert zurück"
  ],
  "gruppe": "schultern",
  "video": {
   "id": "uaHATAcsd6k",
   "titel": "Schulterdrücken | Überkopfdrücken | Military Press - richtige Ausführung & Technik!",
   "kanal": "BroSep",
   "dauer": "8:41"
  }
 },
 {
  "id": "schulterdruecken-kurzhantel",
  "name": "Schulterdrücken (Kurzhantel)",
  "nameEn": "Dumbbell Shoulder Press",
  "pattern": "vertical_push",
  "primaryMuscles": [
   "vordere Schulter",
   "seitliche Schulter"
  ],
  "secondaryMuscles": [
   "Trizeps"
  ],
  "equipment": "dumbbell",
  "level": "beginner",
  "mechanics": "compound",
  "repRange": "8-12",
  "steps": [
   "Hanteln auf Schulterhöhe, Unterarme senkrecht",
   "Bauch anspannen",
   "Über dem Kopf zusammenführen",
   "Kontrolliert absenken"
  ],
  "gruppe": "schultern",
  "video": {
   "id": "rvPefutmJ4g",
   "titel": "Schulterdrücken mit Kurzhanteln - Ausführung im Sitzen",
   "kanal": "Crimefood",
   "dauer": "1:26"
  }
 },
 {
  "id": "arnold-press",
  "name": "Arnold Press",
  "nameEn": "Arnold Press",
  "pattern": "vertical_push",
  "primaryMuscles": [
   "Schulter"
  ],
  "secondaryMuscles": [
   "Trizeps"
  ],
  "equipment": "dumbbell",
  "level": "intermediate",
  "mechanics": "compound",
  "repRange": "8-12",
  "steps": [
   "Hanteln vor der Brust, Handflächen zu dir",
   "Beim Hochdrücken nach außen drehen",
   "Oben Arme strecken",
   "Rückwärts drehen und absenken"
  ],
  "gruppe": "schultern",
  "video": {
   "id": "NHxcbTp6fWA",
   "titel": "Arnold Press - richtige Technik",
   "kanal": "BODY IP by Simon Teichmann",
   "dauer": "5:58"
  }
 },
 {
  "id": "seitheben",
  "name": "Seitheben",
  "nameEn": "Lateral Raise",
  "pattern": "shoulder_isolation",
  "primaryMuscles": [
   "seitliche Schulter"
  ],
  "secondaryMuscles": [],
  "equipment": "dumbbell",
  "level": "beginner",
  "mechanics": "isolation",
  "repRange": "10-20",
  "steps": [
   "Leichte Beugung der Ellbogen",
   "Ellbogen führen die Bewegung",
   "Bis Schulterhöhe heben",
   "Langsam absenken"
  ],
  "gruppe": "schultern",
  "video": {
   "id": "iT--Sq-G06M",
   "titel": "Seitheben (Technik Tutorial) | Richtige Ausführung und Fehlerquellen | Seitliche Schulter trainieren",
   "kanal": "Coach Stef",
   "dauer": "7:07"
  }
 },
 {
  "id": "seitheben-kabel",
  "name": "Einarmiges Seitheben am Kabel",
  "nameEn": "Single Arm Cable Lateral Raise",
  "pattern": "shoulder_isolation",
  "primaryMuscles": [
   "seitliche Schulter"
  ],
  "secondaryMuscles": [],
  "equipment": "cable",
  "level": "intermediate",
  "mechanics": "isolation",
  "repRange": "10-20",
  "steps": [
   "Seil seitlich tief einstellen",
   "Arm leicht gebeugt",
   "Seitlich bis Schulterhöhe heben",
   "Langsam zurück"
  ],
  "gruppe": "schultern",
  "video": {
   "id": "pwMrkJwjevw",
   "titel": "Einarmiges Seitheben am Kabelzug - Ausführung",
   "kanal": "Crimefood",
   "dauer": "0:55"
  },
  "alias": [
   "Seitheben einarmig"
  ]
 },
 {
  "id": "reverse-fly",
  "name": "Reverse Fly",
  "nameEn": "Reverse Fly",
  "pattern": "shoulder_isolation",
  "primaryMuscles": [
   "hintere Schulter"
  ],
  "secondaryMuscles": [
   "Rhomboiden",
   "Trapez"
  ],
  "equipment": "dumbbell",
  "level": "beginner",
  "mechanics": "isolation",
  "repRange": "12-20",
  "steps": [
   "Oberkörper vorgebeugt, Rücken gerade",
   "Arme leicht gebeugt",
   "Seitlich nach oben öffnen",
   "Schulterblätter zusammen, langsam zurück"
  ],
  "gruppe": "schultern",
  "video": {
   "id": "uXFjLXgIcYc",
   "titel": "Butterfly Reverse (Technik Tutorial) | Hintere Schulter trainieren | Richtige Ausführung",
   "kanal": "Coach Stef",
   "dauer": "3:25"
  },
  "alias": [
   "Hintere Schulter",
   "Rear Delt Fly"
  ]
 },
 {
  "id": "face-pull",
  "name": "Face Pull",
  "nameEn": "Face Pull",
  "pattern": "horizontal_pull",
  "primaryMuscles": [
   "hintere Schulter",
   "Trapez"
  ],
  "secondaryMuscles": [
   "Rotatorenmanschette"
  ],
  "equipment": "cable",
  "level": "beginner",
  "mechanics": "compound",
  "repRange": "12-20",
  "steps": [
   "Seil auf Gesichtshöhe, Griff übereinander",
   "Ellbogen hoch",
   "Seil zur Stirn ziehen, Enden auseinander",
   "Kontrolliert zurück"
  ],
  "gruppe": "ruecken",
  "video": {
   "id": "_7SE2TTXmvQ",
   "titel": "How-To: Face Pulls am Kabelzug  I #6",
   "kanal": "Fitness First Germany",
   "dauer": "1:35"
  },
  "alias": [
   "Face Pulls",
   "Hintere Schulter Kabel"
  ]
 },
 {
  "id": "klimmzug",
  "name": "Klimmzug",
  "nameEn": "Pull-Up",
  "pattern": "vertical_pull",
  "primaryMuscles": [
   "Latissimus"
  ],
  "secondaryMuscles": [
   "Bizeps",
   "Rhomboiden"
  ],
  "equipment": "bodyweight",
  "level": "intermediate",
  "mechanics": "compound",
  "repRange": "5-12",
  "steps": [
   "Griff etwas breiter als schulterbreit",
   "Schulterblätter nach unten ziehen",
   "Brust zur Stange ziehen",
   "Kontrolliert absenken"
  ],
  "gruppe": "ruecken",
  "video": {
   "id": "Fo93XyyqGhQ",
   "titel": "Klimmzug Technik – Klimmzüge richtig machen – Lernen für Anfänger",
   "kanal": "Kraftschule.TV",
   "dauer": "4:30"
  }
 },
 {
  "id": "klimmzug-untergriff",
  "name": "Klimmzug Untergriff",
  "nameEn": "Chin-Up",
  "pattern": "vertical_pull",
  "primaryMuscles": [
   "Latissimus",
   "Bizeps"
  ],
  "secondaryMuscles": [
   "Rhomboiden"
  ],
  "equipment": "bodyweight",
  "level": "intermediate",
  "mechanics": "compound",
  "repRange": "5-12",
  "steps": [
   "Untergriff schulterbreit",
   "Schulterblätter nach unten",
   "Kinn über die Stange",
   "Langsam absenken"
  ],
  "gruppe": "ruecken",
  "video": {
   "id": "eACIyl9jTK8",
   "titel": "Tutorial: Klimmzüge für Anfänger - richtige Ausführung & Technik 💪",
   "kanal": "FIT FOR FUN",
   "dauer": "1:23"
  }
 },
 {
  "id": "klimmzug-breit",
  "name": "Klimmzug breit",
  "nameEn": "Wide-Grip Pull-Up",
  "pattern": "vertical_pull",
  "primaryMuscles": [
   "Latissimus"
  ],
  "secondaryMuscles": [
   "Rhomboiden",
   "Bizeps",
   "Trapez"
  ],
  "equipment": "bodyweight",
  "level": "advanced",
  "mechanics": "compound",
  "repRange": "4-10",
  "steps": [
   "Obergriff deutlich breiter als schulterbreit, Daumen um die Stange",
   "Schulterblätter zuerst nach unten ziehen, Rumpf anspannen",
   "Brust zur Stange ziehen, Ellbogen zeigen nach unten",
   "Kontrolliert bis zu gestreckten Armen absenken"
  ],
  "gruppe": "ruecken",
  "video": {
   "id": "ORrfqAMrv4Y",
   "titel": "Welcher GRIFF beim KLIMMZUG für welchen MUSKEL?",
   "kanal": "Coach Stef",
   "dauer": "5:20"
  }
 },
 {
  "id": "klimmzug-eng",
  "name": "Klimmzug eng",
  "nameEn": "Close-Grip Pull-Up",
  "pattern": "vertical_pull",
  "primaryMuscles": [
   "Latissimus",
   "Bizeps"
  ],
  "secondaryMuscles": [
   "Rhomboiden",
   "Unterarme"
  ],
  "equipment": "bodyweight",
  "level": "advanced",
  "mechanics": "compound",
  "repRange": "4-10",
  "steps": [
   "Enger Griff, die Hände etwa eine Handbreit auseinander, Handflächen zueinander",
   "Schulterblätter nach unten ziehen, Rumpf anspannen",
   "Ellbogen nah am Körper nach unten ziehen, bis das Kinn über den Händen ist",
   "Langsam absenken"
  ],
  "gruppe": "ruecken",
  "video": {
   "id": "kzW0g9BsJt8",
   "titel": "Klimmzug - enger Griff - neutral",
   "kanal": "INandGo Personal Training",
   "dauer": "0:17"
  }
 },
 {
  "id": "klimmzug-breit-maschine",
  "name": "Klimmzug breit mit Unterstützung (Maschine)",
  "nameEn": "Assisted Wide-Grip Pull-Up (Machine)",
  "pattern": "vertical_pull",
  "primaryMuscles": [
   "Latissimus"
  ],
  "secondaryMuscles": [
   "Rhomboiden",
   "Bizeps"
  ],
  "equipment": "machine",
  "level": "beginner",
  "mechanics": "compound",
  "repRange": "8-12",
  "steps": [
   "Gewicht so wählen, dass du acht saubere Wiederholungen schaffst",
   "Knie auf die Plattform, breiter Obergriff",
   "Schulterblätter nach unten, Brust zu den Griffen ziehen",
   "Kontrolliert strecken, ohne in die Schultern zu hängen"
  ],
  "gruppe": "ruecken",
  "video": {
   "id": "2xWqH_nmcCo",
   "titel": "Übungspool A: Rücken Klimmzug am Gravitron mit breitem Griff",
   "kanal": "Jörg Jensen",
   "dauer": "3:55"
  }
 },
 {
  "id": "klimmzug-eng-maschine",
  "name": "Klimmzug eng mit Unterstützung (Maschine)",
  "nameEn": "Assisted Close-Grip Pull-Up (Machine)",
  "pattern": "vertical_pull",
  "primaryMuscles": [
   "Latissimus",
   "Bizeps"
  ],
  "secondaryMuscles": [
   "Rhomboiden",
   "Unterarme"
  ],
  "equipment": "machine",
  "level": "beginner",
  "mechanics": "compound",
  "repRange": "8-12",
  "steps": [
   "Gewicht so wählen, dass du acht saubere Wiederholungen schaffst",
   "Knie auf die Plattform, enger Griff an den schmalen Griffen",
   "Ellbogen nah am Körper nach unten ziehen",
   "Kontrolliert strecken, ohne in die Schultern zu hängen"
  ],
  "gruppe": "ruecken",
  "video": {
   "id": "gx0RWT7WbmA",
   "titel": "How To PROPERLY Use The Assisted Pull Up Machine (DO MORE PULL UPS)",
   "kanal": "Colossus Fitness",
   "dauer": "2:54"
  }
 },
 {
  "id": "klimmzug-breit-band",
  "name": "Klimmzug breit mit Unterstützung (Band)",
  "nameEn": "Band-Assisted Wide-Grip Pull-Up",
  "pattern": "vertical_pull",
  "primaryMuscles": [
   "Latissimus"
  ],
  "secondaryMuscles": [
   "Rhomboiden",
   "Bizeps",
   "Trapez"
  ],
  "equipment": "resistance_band",
  "level": "intermediate",
  "mechanics": "compound",
  "repRange": "6-10",
  "steps": [
   "Band fest um die Stange schlingen, Fuß in die Schlaufe stellen",
   "Breiter Obergriff, Schulterblätter nach unten ziehen",
   "Brust zur Stange ziehen, Ellbogen nach unten",
   "Kontrolliert absenken, nicht im Band abfedern"
  ],
  "gruppe": "ruecken",
  "video": {
   "id": "nbqmasmjBNU",
   "titel": "Die 2 BESTEN Mehoden | Klimmzüge mit einem Widerstandsband lernen",
   "kanal": "Marcus Mohs - Calisthenics & Fitness",
   "dauer": "4:45"
  },
  "alternative": {
   "titel": "Alternative: Band von unten einspannen",
   "steps": [
    "Band in gleicher Höhe an beiden Rack-Pfosten befestigen, so tief, dass du hängend mit den Füßen darauf stehen kannst",
    "Band auf beiden Seiten fest sichern und vor dem ersten Satz kräftig ziehen, es darf nicht rutschen",
    "Beide Füße in die Mitte des Bands stellen, breiter Obergriff, dann hochziehen",
    "Unten hilft das Band am meisten, oben am wenigsten. Danach ein dünneres Band wählen"
   ]
  }
 },
 {
  "id": "klimmzug-eng-band",
  "name": "Klimmzug eng mit Unterstützung (Band)",
  "nameEn": "Band-Assisted Close-Grip Pull-Up",
  "pattern": "vertical_pull",
  "primaryMuscles": [
   "Latissimus",
   "Bizeps"
  ],
  "secondaryMuscles": [
   "Rhomboiden",
   "Unterarme"
  ],
  "equipment": "resistance_band",
  "level": "intermediate",
  "mechanics": "compound",
  "repRange": "6-10",
  "steps": [
   "Band fest um die Stange schlingen, Knie in die Schlaufe stellen",
   "Enger Griff, Schulterblätter nach unten ziehen",
   "Ellbogen nah am Körper nach unten ziehen",
   "Kontrolliert absenken, nicht im Band abfedern"
  ],
  "gruppe": "ruecken",
  "video": {
   "id": "0W0tKv6HaiY",
   "titel": "Darauf solltest du achten, wenn du Klimmzüge mit Resistance Bändern trainierst!",
   "kanal": "Flex Calisthenics",
   "dauer": "6:45"
  },
  "alternative": {
   "titel": "Alternative: Band von unten einspannen",
   "steps": [
    "Band in gleicher Höhe an beiden Rack-Pfosten befestigen, so tief, dass du hängend mit den Füßen darauf stehen kannst",
    "Band auf beiden Seiten fest sichern und vor dem ersten Satz kräftig ziehen, es darf nicht rutschen",
    "Beide Füße in die Mitte des Bands stellen, enger Griff, dann hochziehen",
    "Unten hilft das Band am meisten, oben am wenigsten. Danach ein dünneres Band wählen"
   ]
  }
 },
 {
  "id": "latzug",
  "name": "Latzug",
  "nameEn": "Lat Pulldown",
  "pattern": "vertical_pull",
  "primaryMuscles": [
   "Latissimus"
  ],
  "secondaryMuscles": [
   "Bizeps",
   "Rhomboiden"
  ],
  "equipment": "cable",
  "level": "beginner",
  "mechanics": "compound",
  "repRange": "8-12",
  "steps": [
   "Oberschenkel unter das Polster, Brust hoch",
   "Stange breit greifen",
   "Zur oberen Brust ziehen",
   "Kontrolliert zurück"
  ],
  "gruppe": "ruecken",
  "video": {
   "id": "JUruRn5Y6Zc",
   "titel": "Latzug (Technik Tutorial) | Richtige Ausführung | Häufige Fehler | Oberen Rücken trainieren",
   "kanal": "Coach Stef",
   "dauer": "3:57"
  }
 },
 {
  "id": "latzug-enger-griff",
  "name": "Latzug enger Griff",
  "nameEn": "Close-Grip Pulldown",
  "pattern": "vertical_pull",
  "primaryMuscles": [
   "Latissimus"
  ],
  "secondaryMuscles": [
   "Bizeps"
  ],
  "equipment": "cable",
  "level": "beginner",
  "mechanics": "compound",
  "repRange": "8-12",
  "steps": [
   "Enger Griff, Brust hoch",
   "Leicht zurücklehnen",
   "Ellbogen nah am Körper nach unten ziehen",
   "Langsam zurück"
  ],
  "gruppe": "ruecken",
  "video": {
   "id": "cVm1lvIalxA",
   "titel": "Latzug enger Griff! Die richtige Ausführung? Breiter Rücken mit diesem Latzug Tutorial",
   "kanal": "HERO Workout",
   "dauer": "0:48"
  }
 },
 {
  "id": "rudern-langhantel",
  "name": "Rudern vorgebeugt (Langhantel)",
  "nameEn": "Barbell Row",
  "pattern": "horizontal_pull",
  "primaryMuscles": [
   "Latissimus",
   "Rhomboiden",
   "Trapez"
  ],
  "secondaryMuscles": [
   "Bizeps",
   "Rückenstrecker"
  ],
  "equipment": "barbell",
  "level": "intermediate",
  "mechanics": "compound",
  "repRange": "6-10",
  "steps": [
   "Oberkörper vorgebeugt, Rücken gerade",
   "Stange hängt unter den Schultern",
   "Zum Bauchnabel ziehen",
   "Kontrolliert absenken"
  ],
  "gruppe": "ruecken",
  "video": {
   "id": "uBbrwcr92Hw",
   "titel": "Langhantel Rudern (Technik Tutorial) | Verschiedene Griffe und häufige Fehler",
   "kanal": "Coach Stef",
   "dauer": "4:53"
  }
 },
 {
  "id": "rudern-kurzhantel",
  "name": "Einarmiges Kurzhantelrudern",
  "nameEn": "One-Arm Dumbbell Row",
  "pattern": "horizontal_pull",
  "primaryMuscles": [
   "Latissimus"
  ],
  "secondaryMuscles": [
   "Rhomboiden",
   "Bizeps"
  ],
  "equipment": "dumbbell",
  "level": "beginner",
  "mechanics": "compound",
  "repRange": "8-12",
  "steps": [
   "Eine Hand und ein Knie auf die Bank",
   "Rücken gerade",
   "Ellbogen zur Hüfte ziehen",
   "Langsam absenken"
  ],
  "gruppe": "ruecken",
  "video": {
   "id": "Ccs4xNjkxdA",
   "titel": "Einarmiges Kurzhantel Rudern (Technik Tutorial) | Richtige Ausführung und häufige Fehler",
   "kanal": "Coach Stef",
   "dauer": "3:11"
  },
  "alias": [
   "Kurzhantelrudern abgestützt",
   "Einarmiges Rudern Bank"
  ]
 },
 {
  "id": "rudern-kabel",
  "name": "Rudern am Kabel (sitzend)",
  "nameEn": "Seated Cable Row",
  "pattern": "horizontal_pull",
  "primaryMuscles": [
   "Latissimus",
   "Rhomboiden"
  ],
  "secondaryMuscles": [
   "Bizeps"
  ],
  "equipment": "cable",
  "level": "beginner",
  "mechanics": "compound",
  "repRange": "8-12",
  "steps": [
   "Aufrecht sitzen, Brust hoch",
   "Griff zum Bauch ziehen",
   "Schulterblätter zusammen",
   "Arme langsam strecken"
  ],
  "gruppe": "ruecken",
  "video": {
   "id": "bq0Siy5s5WY",
   "titel": "Ruderzug (Technik Tutorial) | Am Kabelzug mit engem Griff | Oberen Rücken trainieren | Rudern",
   "kanal": "Coach Stef",
   "dauer": "2:48"
  }
 },
 {
  "id": "t-bar-rudern",
  "name": "T-Bar-Rudern",
  "nameEn": "T-Bar Row",
  "pattern": "horizontal_pull",
  "primaryMuscles": [
   "Latissimus",
   "Rhomboiden"
  ],
  "secondaryMuscles": [
   "Bizeps",
   "Trapez"
  ],
  "equipment": "machine",
  "level": "intermediate",
  "mechanics": "compound",
  "repRange": "8-12",
  "steps": [
   "Brust auf das Polster oder leicht vorgebeugt",
   "Rücken gerade",
   "Zum Oberkörper ziehen",
   "Kontrolliert zurück"
  ],
  "gruppe": "ruecken",
  "video": {
   "id": "I9fjj29fLWQ",
   "titel": "T-Bar Rudern aufgelegt für einen starken Rücken! | Ausführung & Technik | Doc.Mischa",
   "kanal": "Doc.Mischa",
   "dauer": "6:59"
  }
 },
 {
  "id": "brustgestuetztes-rudern",
  "name": "Brustgestütztes Rudern",
  "nameEn": "Chest-Supported Row",
  "pattern": "horizontal_pull",
  "primaryMuscles": [
   "Rhomboiden",
   "Latissimus"
  ],
  "secondaryMuscles": [
   "Bizeps"
  ],
  "equipment": "machine",
  "level": "beginner",
  "mechanics": "compound",
  "repRange": "8-12",
  "steps": [
   "Brust ans Polster, Griffe fassen",
   "Schulterblätter zusammenziehen",
   "Ellbogen nach hinten ziehen",
   "Langsam strecken"
  ],
  "gruppe": "ruecken",
  "video": {
   "id": "qPiF6y_HOBs",
   "titel": "Rudermaschine, richtige Ausführung und Technik (Tutorial) Muskel richtig treffen und ansteuern",
   "kanal": "Muscle Man Fitness by Shaun",
   "dauer": "1:31"
  },
  "alias": [
   "Rudermaschine"
  ]
 },
 {
  "id": "straight-arm-pulldown",
  "name": "Straight-Arm Pulldown",
  "nameEn": "Straight-Arm Pulldown",
  "pattern": "vertical_pull",
  "primaryMuscles": [
   "Latissimus"
  ],
  "secondaryMuscles": [],
  "equipment": "cable",
  "level": "intermediate",
  "mechanics": "isolation",
  "repRange": "10-15",
  "steps": [
   "Seil hoch, Arme fast gestreckt",
   "Leicht vorgebeugt",
   "Mit gestreckten Armen zur Hüfte ziehen",
   "Langsam zurück"
  ],
  "gruppe": "ruecken",
  "video": {
   "id": "G9uNaXGTJ4w",
   "titel": "Straight Arm Pulldown",
   "kanal": "Renaissance Periodization",
   "dauer": "0:12"
  }
 },
 {
  "id": "kurzhantel-shrug",
  "name": "Shrugs",
  "nameEn": "Dumbbell Shrug",
  "pattern": "shoulder_isolation",
  "primaryMuscles": [
   "Trapez"
  ],
  "secondaryMuscles": [],
  "equipment": "dumbbell",
  "level": "beginner",
  "mechanics": "isolation",
  "repRange": "10-15",
  "steps": [
   "Hanteln seitlich halten",
   "Schultern gerade nach oben ziehen",
   "Oben kurz halten",
   "Langsam absenken"
  ],
  "gruppe": "schultern",
  "video": {
   "id": "A-Xfh_JzB9s",
   "titel": "Kurzhantel Shrugs richtig ausführen | Form & Technik",
   "kanal": "Myprotein Deutschland",
   "dauer": "4:04"
  }
 },
 {
  "id": "langhantel-curl",
  "name": "Langhantel-Curl",
  "nameEn": "Barbell Curl",
  "pattern": "elbow_flexion",
  "primaryMuscles": [
   "Bizeps"
  ],
  "secondaryMuscles": [
   "Unterarme"
  ],
  "equipment": "barbell",
  "level": "beginner",
  "mechanics": "isolation",
  "repRange": "8-12",
  "steps": [
   "Aufrecht, Ellbogen am Körper",
   "Stange zur Schulter curlen",
   "Oben anspannen",
   "Langsam absenken"
  ],
  "gruppe": "arme",
  "video": {
   "id": "NFk2iaEW0JI",
   "titel": "Langhantel Curls - Diese Fehler solltest du vermeiden!",
   "kanal": "Flavio Simonetti",
   "dauer": "3:42"
  }
 },
 {
  "id": "kurzhantel-curl",
  "name": "Kurzhantel-Curl",
  "nameEn": "Dumbbell Curl",
  "pattern": "elbow_flexion",
  "primaryMuscles": [
   "Bizeps"
  ],
  "secondaryMuscles": [
   "Unterarme"
  ],
  "equipment": "dumbbell",
  "level": "beginner",
  "mechanics": "isolation",
  "repRange": "8-12",
  "steps": [
   "Aufrecht, Hanteln seitlich",
   "Ellbogen fest am Körper",
   "Zur Schulter curlen",
   "Langsam absenken"
  ],
  "gruppe": "arme",
  "video": {
   "id": "UyYWfZ5ifKg",
   "titel": "Bizeps Curls richtig machen (Technik Tutorial) | Häufige Fehler vermeiden",
   "kanal": "Coach Stef",
   "dauer": "7:20"
  }
 },
 {
  "id": "hammer-curl",
  "name": "Hammer-Curl",
  "nameEn": "Hammer Curl",
  "pattern": "elbow_flexion",
  "primaryMuscles": [
   "Brachialis",
   "Bizeps"
  ],
  "secondaryMuscles": [
   "Unterarme"
  ],
  "equipment": "dumbbell",
  "level": "beginner",
  "mechanics": "isolation",
  "repRange": "8-12",
  "steps": [
   "Neutraler Griff, Daumen oben",
   "Ellbogen vorne am Körper",
   "Zur Schulter curlen",
   "Kontrolliert absenken"
  ],
  "gruppe": "arme",
  "video": {
   "id": "1Nl_iBxPxbo",
   "titel": "Hammer Curls - Anleitung durch Personal Trainer #bizeps",
   "kanal": "Elite Body",
   "dauer": "0:39"
  }
 },
 {
  "id": "hammer-curl-sitzend",
  "name": "Hammer Curl sitzend (Kurzhantel)",
  "nameEn": "Seated Dumbbell Hammer Curl",
  "pattern": "elbow_flexion",
  "primaryMuscles": [
   "Brachialis",
   "Bizeps"
  ],
  "secondaryMuscles": [
   "Unterarme"
  ],
  "equipment": "dumbbell",
  "level": "beginner",
  "mechanics": "isolation",
  "repRange": "8-12",
  "steps": [
   "Aufrecht ans Ende einer flachen Bank setzen, Füße fest am Boden",
   "Kurzhanteln im neutralen Griff, Daumen oben, Arme hängen gestreckt",
   "Ellbogen am Körper lassen und zur Schulter curlen, ohne mit dem Oberkörper Schwung zu holen",
   "Kontrolliert ablassen, bis die Arme wieder gestreckt sind"
  ],
  "gruppe": "arme",
  "video": {
   "id": "1Nl_iBxPxbo",
   "titel": "Hammer Curls - Anleitung durch Personal Trainer #bizeps",
   "kanal": "Elite Body",
   "dauer": "0:39"
  },
  "alias": [
   "Seated Hammer Curl",
   "Hammer Curl sitzend"
  ]
 },
 {
  "id": "incline-curl",
  "name": "Curl auf der Schrägbank",
  "nameEn": "Incline Dumbbell Curl",
  "pattern": "elbow_flexion",
  "primaryMuscles": [
   "Bizeps"
  ],
  "secondaryMuscles": [],
  "equipment": "dumbbell",
  "level": "intermediate",
  "mechanics": "isolation",
  "repRange": "8-12",
  "steps": [
   "Lehne auf etwa 60 Grad, Rücken und Kopf am Polster, je eine Hantel im Untergriff",
   "Oberarme hängen senkrecht, die Ellbogen bleiben hinter dem Körper",
   "Beide Hanteln gleichzeitig hochcurlen, ohne die Ellbogen nach vorn zu nehmen",
   "Beide langsam absenken, bis die Arme fast gestreckt sind"
  ],
  "gruppe": "arme",
  "video": {
   "id": "BNSVMkI5m6Y",
   "titel": "Bizeps Curls auf der Schrägbank, richtige Ausführung und Technik (Tutorial)",
   "kanal": "Muscle Man Fitness by Shaun",
   "dauer": "1:14"
  },
  "alias": [
   "Incline Curl",
   "Schrägbank Curl beidarmig",
   "Bizeps Curl Schrägbank"
  ]
 },
 {
  "id": "preacher-curl",
  "name": "Preacher Curl",
  "nameEn": "Preacher Curl",
  "pattern": "elbow_flexion",
  "primaryMuscles": [
   "Bizeps"
  ],
  "secondaryMuscles": [],
  "equipment": "machine",
  "level": "beginner",
  "mechanics": "isolation",
  "repRange": "8-12",
  "steps": [
   "Oberarme fest aufs Polster",
   "Griff schulterbreit",
   "Hochcurlen",
   "Langsam fast strecken"
  ],
  "gruppe": "arme",
  "video": {
   "id": "U_4PDmcGZQs",
   "titel": "Für einen massiven Bizeps | Preacher Curls",
   "kanal": "Jan Saffe",
   "dauer": "4:42"
  },
  "alias": [
   "Isolation Curl",
   "Bizepsmaschine",
   "Scott Curl",
   "Bizeps Isolation"
  ]
 },
 {
  "id": "trizeps-druecken-kabel",
  "name": "Trizepsdrücken am Kabel (beidarmig)",
  "nameEn": "Cable Triceps Pushdown",
  "pattern": "elbow_extension",
  "primaryMuscles": [
   "Trizeps"
  ],
  "secondaryMuscles": [],
  "equipment": "cable",
  "level": "beginner",
  "mechanics": "isolation",
  "repRange": "10-15",
  "steps": [
   "Ellbogen fest am Körper",
   "Oberkörper leicht vorgebeugt",
   "Arme nach unten strecken",
   "Kontrolliert zurück"
  ],
  "gruppe": "arme",
  "video": {
   "id": "yk6VdVwww5k",
   "titel": "Trizepsdrücken am Kabel (Technik Tutorial) | Mit dem Seil | Überkopf | Hinteren Trizeps trainieren",
   "kanal": "Coach Stef",
   "dauer": "3:00"
  },
  "alias": [
   "Pushdown",
   "Trizeps Pushdown"
  ]
 },
 {
  "id": "french-press",
  "name": "French Press (SZ-Stange)",
  "nameEn": "Skull Crusher",
  "pattern": "elbow_extension",
  "primaryMuscles": [
   "Trizeps"
  ],
  "secondaryMuscles": [],
  "equipment": "barbell",
  "level": "intermediate",
  "mechanics": "isolation",
  "repRange": "8-12",
  "steps": [
   "Liegen, Stange über der Stirn",
   "Oberarme senkrecht",
   "Ellbogen beugen, Stange zur Stirn",
   "Strecken"
  ],
  "gruppe": "arme",
  "video": {
   "id": "8sHAThzVJhA",
   "titel": "French Press mit SZ-Stange - Ausführung",
   "kanal": "Crimefood",
   "dauer": "0:55"
  }
 },
 {
  "id": "overhead-trizeps",
  "name": "Trizepsstrecken über Kopf am Kabel",
  "nameEn": "Cable Overhead Triceps Extension",
  "pattern": "elbow_extension",
  "primaryMuscles": [
   "Trizeps (langer Kopf)"
  ],
  "secondaryMuscles": [],
  "equipment": "cable",
  "level": "intermediate",
  "mechanics": "isolation",
  "repRange": "10-15",
  "steps": [
   "Seil hinter dem Kopf, Ellbogen nah am Kopf",
   "Aufrecht stehen",
   "Arme nach vorn oben strecken",
   "Kontrolliert zurück"
  ],
  "gruppe": "arme",
  "video": {
   "id": "uapI6ZiE4Sg",
   "titel": "Überkopf-Trizepsdrücken mit dem Seil richtige Ausführung am Kabelzug",
   "kanal": "Peter Burianek",
   "dauer": "1:03"
  },
  "alias": [
   "Trizeps Extension",
   "Overhead Extension",
   "Overhead Extensions Kabel",
   "Trizeps über Kopf Kabel",
   "Trizeps Extension am Kabel über Kopf",
   "Overhead Extension Kabel"
  ]
 },
 {
  "id": "enges-bankdruecken",
  "name": "Enges Bankdrücken",
  "nameEn": "Close-Grip Bench Press",
  "pattern": "horizontal_push",
  "primaryMuscles": [
   "Trizeps",
   "Brust"
  ],
  "secondaryMuscles": [
   "vordere Schulter"
  ],
  "equipment": "barbell",
  "level": "intermediate",
  "mechanics": "compound",
  "repRange": "6-10",
  "steps": [
   "Griff schulterbreit",
   "Ellbogen nah am Körper",
   "Zur unteren Brust absenken",
   "Hochdrücken"
  ],
  "gruppe": "arme",
  "video": {
   "id": "NSdt0lWEhKM",
   "titel": "Enges Bankdrücken richtig ausführen / Engbankdrücken lernen | Doc.Mischa",
   "kanal": "Doc.Mischa",
   "dauer": "6:57"
  }
 },
 {
  "id": "plank",
  "name": "Plank",
  "nameEn": "Plank",
  "pattern": "core_anti_extension",
  "primaryMuscles": [
   "Rumpf"
  ],
  "secondaryMuscles": [
   "Schulter",
   "Gluteus"
  ],
  "equipment": "bodyweight",
  "level": "beginner",
  "mechanics": "isometric",
  "repRange": "20-60s",
  "steps": [
   "Unterarme auf den Boden, Ellbogen unter den Schultern",
   "Körper bildet eine Linie",
   "Bauch und Gesäß anspannen",
   "Atmen und halten"
  ],
  "gruppe": "rumpf",
  "video": {
   "id": "HjzrTRYfOtc",
   "titel": "Tutorial: So geht Plank richtig | InForm by SWR Sport",
   "kanal": "SWR Sport",
   "dauer": "1:01"
  }
 },
 {
  "id": "side-plank",
  "name": "Seitstütz",
  "nameEn": "Side Plank",
  "pattern": "core_anti_lateral",
  "primaryMuscles": [
   "Seitliche Bauchmuskeln"
  ],
  "secondaryMuscles": [
   "Gluteus medius"
  ],
  "equipment": "bodyweight",
  "level": "beginner",
  "mechanics": "isometric",
  "repRange": "20-45s",
  "steps": [
   "Seitlich auf einen Unterarm stützen",
   "Hüfte hochdrücken",
   "Körper in einer Linie halten",
   "Atmen und halten"
  ],
  "gruppe": "rumpf",
  "video": {
   "id": "ZRYKTCGI7BY",
   "titel": "Side Plank: Seitstütz richtig ausführen | Core-Workout für zuhause | AOK",
   "kanal": "AOK - Der Gesundheitskanal",
   "dauer": "0:46"
  }
 },
 {
  "id": "dead-bug",
  "name": "Dead Bug",
  "nameEn": "Dead Bug",
  "pattern": "core_anti_extension",
  "primaryMuscles": [
   "Rumpf"
  ],
  "secondaryMuscles": [
   "Hüftbeuger"
  ],
  "equipment": "bodyweight",
  "level": "beginner",
  "mechanics": "isolation",
  "repRange": "8-12",
  "steps": [
   "Rückenlage, Arme nach oben, Knie 90 Grad",
   "Unterer Rücken am Boden",
   "Gegenüberliegenden Arm und Bein strecken",
   "Zurück, Seite wechseln"
  ],
  "gruppe": "rumpf",
  "video": {
   "id": "6BUVunRfJig",
   "titel": "Der Käfer / Dead Bug für das Training Deiner Bauchmuskeln",
   "kanal": "Matthias von HNL Physiotherapie",
   "dauer": "2:04"
  }
 },
 {
  "id": "ab-wheel",
  "name": "Ab Wheel",
  "nameEn": "Ab Wheel Rollout",
  "pattern": "core_anti_extension",
  "primaryMuscles": [
   "Rumpf"
  ],
  "secondaryMuscles": [
   "Latissimus",
   "Schulter"
  ],
  "equipment": "equipment",
  "level": "advanced",
  "mechanics": "isolation",
  "repRange": "6-12",
  "steps": [
   "Knien, Rad unter den Schultern",
   "Becken leicht kippen",
   "Langsam nach vorn rollen",
   "Mit dem Bauch zurückziehen"
  ],
  "gruppe": "rumpf",
  "video": {
   "id": "DlJhhW_rKCk",
   "titel": "Ab Wheel Rollouts | Richtige Ausführung & Häufige Fehler | Core (Antistreckung)",
   "kanal": "greengymberlin",
   "dauer": "4:35"
  }
 },
 {
  "id": "haengendes-beinheben",
  "name": "Hängendes Beinheben",
  "nameEn": "Hanging Leg Raise",
  "pattern": "core_flexion",
  "primaryMuscles": [
   "Bauch",
   "Hüftbeuger"
  ],
  "secondaryMuscles": [
   "Unterarme"
  ],
  "equipment": "bodyweight",
  "level": "intermediate",
  "mechanics": "isolation",
  "repRange": "8-15",
  "steps": [
   "An der Stange hängen, Schultern aktiv",
   "Becken leicht kippen",
   "Beine gestreckt oder gebeugt heben",
   "Langsam absenken"
  ],
  "gruppe": "rumpf",
  "video": {
   "id": "UNTdIGM_EJI",
   "titel": "Hängendes Beinheben - Hanging Leg Raises - Korrigiere deine Technik",
   "kanal": "Machbar Training",
   "dauer": "3:08"
  }
 },
 {
  "id": "reverse-crunch-schraegbank",
  "name": "Reverse Crunches an der Schrägbank",
  "nameEn": "Decline Reverse Crunch",
  "pattern": "core_flexion",
  "primaryMuscles": [
   "Bauch"
  ],
  "secondaryMuscles": [
   "Hüftbeuger"
  ],
  "equipment": "bodyweight",
  "level": "intermediate",
  "mechanics": "isolation",
  "repRange": "10-15",
  "steps": [
   "Rücklings auf die Schrägbank, Kopf am oberen Ende, Griff hinter dem Kopf fassen",
   "Knie gebeugt anheben, bis die Oberschenkel senkrecht stehen",
   "Becken einrollen und vom Polster lösen, Knie Richtung Brust",
   "Langsam abrollen, ohne die Beine fallen zu lassen"
  ],
  "gruppe": "rumpf",
  "video": {
   "id": "YcMj0EEadQo",
   "titel": "Decline Reverse Crunch - Ab Exercise",
   "kanal": "Bodybuilding.com",
   "dauer": ""
  }
 },
 {
  "id": "crunch",
  "name": "Crunch",
  "nameEn": "Crunch",
  "pattern": "core_flexion",
  "primaryMuscles": [
   "Bauch"
  ],
  "secondaryMuscles": [],
  "equipment": "bodyweight",
  "level": "beginner",
  "mechanics": "isolation",
  "repRange": "12-20",
  "steps": [
   "Rücklings auf die Matte, Knie gebeugt, Füße flach am Boden",
   "Hände an die Schläfen, Ellbogen bleiben offen",
   "Brustkorb zum Becken einrollen, bis die Schulterblätter vom Boden kommen",
   "Kurz halten und langsam ablegen, ohne am Kopf zu ziehen"
  ],
  "gruppe": "rumpf",
  "video": {
   "id": "McwAT4O3DDk",
   "titel": "Tutorial: So gehen Crunches richtig | InForm by SWR Sport",
   "kanal": "SWR Sport",
   "dauer": "0:59"
  },
  "alias": [
   "Crunches",
   "Bauchpresse"
  ]
 },
 {
  "id": "sit-up",
  "name": "Sit-up",
  "nameEn": "Sit-up",
  "pattern": "core_flexion",
  "primaryMuscles": [
   "Bauch"
  ],
  "secondaryMuscles": [
   "Hüftbeuger"
  ],
  "equipment": "bodyweight",
  "level": "beginner",
  "mechanics": "isolation",
  "repRange": "10-20",
  "steps": [
   "Rücklings auf die Matte, Knie gebeugt, Füße am Boden, bei Bedarf unter etwas eingehakt",
   "Hände an die Schläfen oder vor der Brust gekreuzt",
   "Wirbel für Wirbel aufrollen, bis der Oberkörper aufrecht sitzt",
   "Langsam abrollen, nicht fallen lassen"
  ],
  "gruppe": "rumpf",
  "video": {
   "id": "czKvGbo5zAo",
   "titel": "Freeletics: Sit Ups richtig machen",
   "kanal": "AOK - Der Gesundheitskanal",
   "dauer": "1:02"
  },
  "alias": [
   "Sit-ups",
   "Situps",
   "Sit ups",
   "Aufrichter"
  ]
 },
 {
  "id": "russian-twist",
  "name": "Russian Twist",
  "nameEn": "Russian Twist",
  "pattern": "core_rotation",
  "primaryMuscles": [
   "Seitliche Bauchmuskeln"
  ],
  "secondaryMuscles": [
   "Bauch"
  ],
  "equipment": "bodyweight",
  "level": "beginner",
  "mechanics": "isolation",
  "repRange": "10-15 je Seite",
  "steps": [
   "Auf die Matte setzen, Knie gebeugt, Oberkörper leicht nach hinten gelehnt",
   "Rücken gerade, Hände vor der Brust, wer mag mit einer Scheibe oder Kurzhantel",
   "Oberkörper langsam nach rechts drehen, dann nach links, die Hände folgen",
   "Schwerer wird es mit den Füßen in der Luft"
  ],
  "gruppe": "rumpf",
  "video": {
   "id": "E7AYxBYOkL0",
   "titel": "How to: Russian Twist | Russian Twists richtig ausführen",
   "kanal": "Akademie für Sport und Gesundheit",
   "dauer": "2:30"
  },
  "alias": [
   "Russian Twists",
   "Twist",
   "Rumpfdrehen"
  ]
 },
 {
  "id": "bicycle-crunch",
  "name": "Bicycle Crunch",
  "nameEn": "Bicycle Crunch",
  "pattern": "core_rotation",
  "primaryMuscles": [
   "Bauch",
   "Seitliche Bauchmuskeln"
  ],
  "secondaryMuscles": [
   "Hüftbeuger"
  ],
  "equipment": "bodyweight",
  "level": "beginner",
  "mechanics": "isolation",
  "repRange": "10-20 je Seite",
  "steps": [
   "Rücklings auf die Matte, Hände an die Schläfen, Schulterblätter leicht angehoben",
   "Rechtes Knie zur Brust, das linke Bein gestreckt über dem Boden",
   "Linken Ellbogen zum rechten Knie drehen, dann die Seite wechseln",
   "Langsam und kontrolliert, der untere Rücken bleibt am Boden"
  ],
  "gruppe": "rumpf",
  "video": {
   "id": "HTbvCKgV1qI",
   "titel": "BICYCLE CRUNCH richtig ausführen - inklusive der drei größten Fehlerquellen | in 3MIN erklärt",
   "kanal": "Cynthia Noack",
   "dauer": "3:12"
  },
  "alias": [
   "Bicycles",
   "Bicycle Crunches",
   "Crunch mit Rotation"
  ]
 },
 {
  "id": "reverse-crunch-boden",
  "name": "Hüftheben am Boden",
  "nameEn": "Reverse Crunch",
  "pattern": "core_flexion",
  "primaryMuscles": [
   "Bauch"
  ],
  "secondaryMuscles": [
   "Hüftbeuger"
  ],
  "equipment": "bodyweight",
  "level": "beginner",
  "mechanics": "isolation",
  "repRange": "10-15",
  "steps": [
   "Rücklings auf die Matte, Arme neben dem Körper, Beine angewinkelt angehoben",
   "Becken einrollen und vom Boden lösen, Knie Richtung Brust",
   "Oben kurz halten, ohne Schwung aus den Beinen",
   "Wirbel für Wirbel langsam abrollen, bis das Becken wieder liegt"
  ],
  "gruppe": "rumpf",
  "video": {
   "id": "YAfhsVJhgyM",
   "titel": "REVERSE CRUNCHES - Ausführung und Anatomie",
   "kanal": "Fitness Einfach Erklärt",
   "dauer": "2:57"
  },
  "alias": [
   "Reverse Crunch",
   "Reverse Crunches",
   "Hip Raise",
   "Beckenheben Bauch"
  ]
 },
 {
  "id": "cable-crunch",
  "name": "Cable Crunch",
  "nameEn": "Cable Crunch",
  "pattern": "core_flexion",
  "primaryMuscles": [
   "Bauch"
  ],
  "secondaryMuscles": [],
  "equipment": "cable",
  "level": "intermediate",
  "mechanics": "isolation",
  "repRange": "10-20",
  "steps": [
   "Knien, Seil am Kopf",
   "Hüfte bleibt fix",
   "Wirbelsäule einrollen",
   "Langsam zurück"
  ],
  "gruppe": "rumpf",
  "video": {
   "id": "HhJjrqdcyVE",
   "titel": "⚡ Maximaler Core-Effekt – Crunches am Kabelzug kniend",
   "kanal": "LuFit Coaching",
   "dauer": "2:22"
  }
 },
 {
  "id": "pallof-press",
  "name": "Pallof Press",
  "nameEn": "Pallof Press",
  "pattern": "core_anti_rotation",
  "primaryMuscles": [
   "Rumpf"
  ],
  "secondaryMuscles": [
   "Schulter"
  ],
  "equipment": "cable",
  "level": "beginner",
  "mechanics": "isolation",
  "repRange": "10-15 pro Seite",
  "steps": [
   "Seitlich zum Kabel stehen, Griff vor der Brust",
   "Fest stehen",
   "Arme nach vorn strecken",
   "Gegen den Zug stabil bleiben, zurück"
  ],
  "gruppe": "rumpf",
  "video": {
   "id": "TyknsCFvJNQ",
   "titel": "PALLOF PRESS - Ausführung und Anatomie",
   "kanal": "Fitness Einfach Erklärt",
   "dauer": "6:21"
  }
 },
 {
  "id": "farmers-walk",
  "name": "Farmer's Walk",
  "nameEn": "Farmer's Carry",
  "pattern": "carry",
  "primaryMuscles": [
   "Unterarme",
   "Trapez",
   "Rumpf"
  ],
  "secondaryMuscles": [
   "Gluteus"
  ],
  "equipment": "dumbbell",
  "level": "beginner",
  "mechanics": "compound",
  "repRange": "20-40m",
  "steps": [
   "Schwere Hanteln greifen",
   "Aufrecht stehen, Schultern tief",
   "Kleine feste Schritte gehen",
   "Rumpf angespannt halten"
  ],
  "gruppe": "ganzkoerper",
  "video": {
   "id": "NH7Xv-7NQNQ",
   "titel": "How To Perform Farmer Walks Exercise Tutorial",
   "kanal": "Buff Dudes Workouts",
   "dauer": "1:30"
  },
  "alias": [
   "HYROX",
   "Farmers Carry",
   "Farmers Walk"
  ]
 },
 {
  "id": "kettlebell-swing",
  "name": "Kettlebell Swing",
  "nameEn": "Kettlebell Swing",
  "pattern": "hip_dominant",
  "primaryMuscles": [
   "Gluteus",
   "Beinbeuger"
  ],
  "secondaryMuscles": [
   "Rückenstrecker",
   "Rumpf"
  ],
  "equipment": "kettlebell",
  "level": "intermediate",
  "mechanics": "compound",
  "repRange": "10-20",
  "steps": [
   "Füße schulterbreit, Kettlebell vor dir",
   "Hüfte nach hinten schieben",
   "Hüfte explosiv nach vorn strecken",
   "Arme nur halten, Gewicht schwingt bis Brusthöhe"
  ],
  "gruppe": "beine",
  "video": {
   "id": "HlMCVnPoG9k",
   "titel": "Kettlebell Swing Tutorial | Richtige Ausführung, Technik und Fehlerquellen (deutsch)",
   "kanal": "Coach Stef",
   "dauer": "4:53"
  },
  "alias": [
   "Swings"
  ]
 },
 {
  "id": "box-jump",
  "name": "Box Jump",
  "nameEn": "Box Jump",
  "pattern": "plyometric",
  "primaryMuscles": [
   "Quadrizeps",
   "Gluteus"
  ],
  "secondaryMuscles": [
   "Waden"
  ],
  "equipment": "bodyweight",
  "level": "intermediate",
  "mechanics": "compound",
  "repRange": "3-6",
  "steps": [
   "Kniebeugenstellung vor der Box",
   "Arme schwingen",
   "Explosiv hochspringen",
   "Weich landen und aufrichten"
  ],
  "gruppe": "ganzkoerper",
  "video": {
   "id": "OHU8goUTjh4",
   "titel": "Box Jumps - Anleitung durch Personal Trainer #boxjumps",
   "kanal": "Elite Body",
   "dauer": "1:08"
  }
 },
 {
  "id": "medizinball-wurf",
  "name": "Medizinball-Wurf",
  "nameEn": "Medicine Ball Throw",
  "pattern": "plyometric",
  "primaryMuscles": [
   "Ganzkörper"
  ],
  "secondaryMuscles": [
   "Rumpf",
   "Schulter"
  ],
  "equipment": "medicine_ball",
  "level": "intermediate",
  "mechanics": "compound",
  "repRange": "3-6",
  "steps": [
   "Ball vor der Brust",
   "Aus der Hüfte rotieren oder strecken",
   "Explosiv werfen",
   "Kontrolliert auffangen"
  ],
  "gruppe": "ganzkoerper",
  "video": {
   "id": "MX-vq60zAk8",
   "titel": "Allgemeines Kraft- und Wurftraining mit dem Medizinball",
   "kanal": "Dominic Ullrich - Athletics and more",
   "dauer": "4:06"
  }
 },
 {
  "id": "hanging-hold",
  "name": "Hang (Klimmzugstange)",
  "nameEn": "Dead Hang",
  "pattern": "grip",
  "primaryMuscles": [
   "Unterarme"
  ],
  "secondaryMuscles": [
   "Latissimus"
  ],
  "equipment": "bodyweight",
  "level": "beginner",
  "mechanics": "isometric",
  "repRange": "20-60s",
  "steps": [
   "Stange fassen, Schultern aktiv",
   "Körper ruhig halten",
   "Greifen und halten",
   "Kontrolliert absetzen"
  ],
  "gruppe": "ganzkoerper",
  "video": {
   "id": "lWsXawaX4U0",
   "titel": "Aushängen an der Klimmzugstange - Dein Rücken wird es Dir danken | Ausführung und Technik!",
   "kanal": "TOLYMP - Outdoor-Fitnessgeräte",
   "dauer": "1:32"
  }
 },
 {
  "id": "rueckenstrecker-hyperextension",
  "name": "Rückenstrecker (Hyperextension)",
  "nameEn": "Back Extension",
  "pattern": "hip_dominant",
  "primaryMuscles": [
   "Rückenstrecker",
   "Gluteus"
  ],
  "secondaryMuscles": [
   "Beinbeuger"
  ],
  "equipment": "machine",
  "level": "beginner",
  "mechanics": "isolation",
  "repRange": "10-15",
  "steps": [
   "Polster auf der Hüfte, Fersen fixiert",
   "Körper in einer Linie",
   "Oberkörper absenken",
   "Bis zur Neutralstellung aufrichten"
  ],
  "gruppe": "ruecken",
  "video": {
   "id": "qHocwF43NbY",
   "titel": "Backextensions/Hyperextensions - Die richtige Technik beim Rückenstrecker |  Tutorial | Kernfit",
   "kanal": "Kern-Fit",
   "dauer": "4:04"
  }
 },
 {
  "id": "rotator-aussenrotation",
  "name": "Außenrotation am Kabel",
  "nameEn": "Cable External Rotation",
  "pattern": "shoulder_isolation",
  "primaryMuscles": [
   "Rotatorenmanschette"
  ],
  "secondaryMuscles": [],
  "equipment": "cable",
  "level": "beginner",
  "mechanics": "isolation",
  "repRange": "12-20",
  "steps": [
   "Ellbogen am Körper, 90 Grad gebeugt",
   "Leichtes Gewicht",
   "Hand nach außen drehen",
   "Langsam zurück"
  ],
  "gruppe": "schultern",
  "video": {
   "id": "UjEl8lb8sbU",
   "titel": "Außenrotation am Kabelzug (horizontal)",
   "kanal": "Nico Airone",
   "dauer": "0:48"
  }
 },
 {
  "id": "bankdruecken-multipresse",
  "name": "Bankdrücken (Multipresse)",
  "nameEn": "Smith Machine Bench Press",
  "pattern": "horizontal_push",
  "primaryMuscles": [
   "Brust"
  ],
  "secondaryMuscles": [
   "Trizeps",
   "vordere Schulter"
  ],
  "equipment": "smith_machine",
  "level": "beginner",
  "mechanics": "compound",
  "repRange": "6-12",
  "steps": [
   "Flachbank so unter die Stange stellen, dass sie über der unteren Brust läuft",
   "Schulterblätter zusammen, Füße fest am Boden",
   "Stange aushaken und kontrolliert zur unteren Brust senken",
   "Hoch drücken, oben wieder einhaken"
  ],
  "gruppe": "brust",
  "video": {
   "id": "GtWOl6TpuUk",
   "titel": "Bankdrücken an der Multipresse - Ausführung",
   "kanal": "Crimefood",
   "dauer": "1:01"
  },
  "alias": [
   "Smith Machine",
   "Bankdrücken"
  ]
 },
 {
  "id": "schraegbankdruecken-multipresse",
  "name": "Schrägbankdrücken (Multipresse)",
  "nameEn": "Smith Machine Incline Press",
  "pattern": "incline_push",
  "primaryMuscles": [
   "obere Brust"
  ],
  "secondaryMuscles": [
   "vordere Schulter",
   "Trizeps"
  ],
  "equipment": "smith_machine",
  "level": "beginner",
  "mechanics": "compound",
  "repRange": "6-12",
  "steps": [
   "Bank auf 30 Grad, Stange läuft über der oberen Brust",
   "Schulterblätter zusammen, Füße fest am Boden",
   "Stange kontrolliert zur oberen Brust senken",
   "Hoch drücken, ohne die Ellbogen ganz durchzustrecken"
  ],
  "gruppe": "brust",
  "video": {
   "id": "CF_8Kgp6Rq8",
   "titel": "Schrägbankdrücken Multipresse - die richtige Ausführung",
   "kanal": "Crimefood",
   "dauer": "0:48"
  },
  "alias": [
   "Smith Machine",
   "Schrägbank"
  ]
 },
 {
  "id": "schulterdruecken-multipresse",
  "name": "Schulterdrücken sitzend (Multipresse)",
  "nameEn": "Seated Smith Machine Shoulder Press",
  "pattern": "vertical_push",
  "primaryMuscles": [
   "vordere Schulter"
  ],
  "secondaryMuscles": [
   "seitliche Schulter",
   "Trizeps"
  ],
  "equipment": "smith_machine",
  "level": "beginner",
  "mechanics": "compound",
  "repRange": "8-12",
  "steps": [
   "Bank senkrecht stellen, Stange läuft knapp vor dem Gesicht",
   "Rücken an der Lehne, Füße fest am Boden",
   "Stange bis etwa Kinnhöhe senken",
   "Über den Kopf drücken, ohne ins Hohlkreuz zu gehen"
  ],
  "gruppe": "schultern",
  "video": {
   "id": "1CpPJ_9tIFY",
   "titel": "Schulterdrücken an der Multipresse - Ausführung",
   "kanal": "Crimefood",
   "dauer": "0:48"
  },
  "alias": [
   "Smith Machine",
   "Overhead Press",
   "Schulterdrücken Smith Machine"
  ]
 },
 {
  "id": "kniebeuge-multipresse",
  "name": "Kniebeuge (Multipresse)",
  "nameEn": "Smith Machine Squat",
  "pattern": "knee_dominant",
  "primaryMuscles": [
   "Quadrizeps",
   "Gluteus"
  ],
  "secondaryMuscles": [
   "Adduktoren",
   "Rumpf"
  ],
  "equipment": "smith_machine",
  "level": "beginner",
  "mechanics": "compound",
  "repRange": "8-12",
  "steps": [
   "Stange auf dem oberen Rücken, Füße schulterbreit und leicht vor der Stange",
   "Bauch anspannen, Brust hoch",
   "Bis mindestens parallel in die Hocke, Knie folgen den Zehen",
   "Über die ganze Fußsohle aufstehen"
  ],
  "gruppe": "beine",
  "video": {
   "id": "GN4hv-UYHnM",
   "titel": "Kniebeugen an der Multipresse - Ausführung",
   "kanal": "Crimefood",
   "dauer": "1:20"
  },
  "alias": [
   "Smith Machine",
   "Squat"
  ]
 },
 {
  "id": "bulgarian-split-squat-multipresse",
  "name": "Bulgarian Split Squat (Multipresse)",
  "nameEn": "Smith Machine Bulgarian Split Squat",
  "pattern": "unilateral_legs",
  "primaryMuscles": [
   "Quadrizeps",
   "Gluteus"
  ],
  "secondaryMuscles": [
   "Adduktoren"
  ],
  "equipment": "smith_machine",
  "level": "intermediate",
  "mechanics": "compound",
  "repRange": "8-12",
  "steps": [
   "Flachbank hinter die Multipresse, hinterer Fußrücken auf der Bank",
   "Stange auf dem oberen Rücken, vorderer Fuß weit vorn",
   "Senkrecht nach unten, bis das hintere Knie fast den Boden berührt",
   "Über die vordere Ferse hochdrücken, dann Seite wechseln"
  ],
  "gruppe": "beine",
  "video": {
   "id": "AQCLkIBfo1Y",
   "titel": "Bulgarian Split Squats Multipresse MATRIX",
   "kanal": "DAVID Fitness & Health",
   "dauer": "1:04"
  },
  "alias": [
   "Smith Machine",
   "Bulgarische Kniebeuge"
  ]
 },
 {
  "id": "ausfallschritt-multipresse",
  "name": "Ausfallschritt (Multipresse)",
  "nameEn": "Smith Machine Split Squat",
  "pattern": "unilateral_legs",
  "primaryMuscles": [
   "Quadrizeps",
   "Gluteus"
  ],
  "secondaryMuscles": [
   "Adduktoren"
  ],
  "equipment": "smith_machine",
  "level": "intermediate",
  "mechanics": "compound",
  "repRange": "8-12",
  "steps": [
   "Stange auf dem oberen Rücken, großer Schritt in den Ausfallschritt",
   "Oberkörper aufrecht, Gewicht auf dem vorderen Fuß",
   "Senkrecht absenken, bis beide Knie etwa 90 Grad haben",
   "Hochdrücken, nach dem Satz Seite wechseln"
  ],
  "gruppe": "beine",
  "video": {
   "id": "uGRjDuytJeE",
   "titel": "Multipresse: Ausfallschritt stationär",
   "kanal": "Katharina FitGlam",
   "dauer": "1:00"
  },
  "alias": [
   "Smith Machine",
   "Lunges"
  ]
 },
 {
  "id": "hip-thrust-multipresse",
  "name": "Hip Thrust (Multipresse)",
  "nameEn": "Smith Machine Hip Thrust",
  "pattern": "hip_dominant",
  "primaryMuscles": [
   "Gluteus"
  ],
  "secondaryMuscles": [
   "Beinbeuger"
  ],
  "equipment": "smith_machine",
  "level": "beginner",
  "mechanics": "compound",
  "repRange": "8-12",
  "steps": [
   "Bank quer unter die Multipresse, oberer Rücken an der Bankkante",
   "Stange mit Polster auf der Hüftbeuge, Füße hüftbreit",
   "Hüfte nach oben strecken, bis Oberkörper und Oberschenkel eine Linie bilden",
   "Oben das Gesäß 1 Sekunde anspannen, kontrolliert absenken"
  ],
  "gruppe": "beine",
  "video": {
   "id": "s3N-i46gR8o",
   "titel": "Anleitung: Hüftheben an der Smith-Maschine",
   "kanal": "Courtneyofitness",
   "dauer": "2:26"
  },
  "alias": [
   "Smith Machine",
   "Hüftheben"
  ]
 },
 {
  "id": "trizeps-pushdown-einarmig",
  "name": "Einarmiges Trizepsdrücken am Kabel",
  "nameEn": "Single Arm Cable Triceps Pushdown",
  "pattern": "elbow_extension",
  "primaryMuscles": [
   "Trizeps"
  ],
  "secondaryMuscles": [],
  "equipment": "cable",
  "level": "beginner",
  "mechanics": "isolation",
  "repRange": "10-15",
  "steps": [
   "Einzelgriff am oberen Kabel, Oberarm fest am Körper",
   "Aufrecht stehen, freie Hand an der Hüfte",
   "Unterarm nach unten strecken, bis der Arm gerade ist",
   "Kontrolliert zurück, nach dem Satz Seite wechseln"
  ],
  "gruppe": "arme",
  "video": {
   "id": "uXhwcA_ZCDQ",
   "titel": "Trizepsdrücken Kabel einarmig - Anleitung durch Personal Trainer #trizeps",
   "kanal": "Elite Body",
   "dauer": "0:44"
  },
  "alias": [
   "Pushdown einarmig",
   "Triceps Pushdown"
  ]
 },
 {
  "id": "trizeps-pushdown-abgelegt",
  "name": "Trizeps Pushdown liegend auf der Schrägbank",
  "nameEn": "Lying Incline Cable Triceps Pushdown",
  "pattern": "elbow_extension",
  "primaryMuscles": [
   "Trizeps"
  ],
  "secondaryMuscles": [],
  "equipment": "cable",
  "level": "intermediate",
  "mechanics": "isolation",
  "repRange": "10-15",
  "steps": [
   "Schrägbank vor den Kabelturm, hohes Ende zum Turm, so steil, dass das Kabel parallel zur Lehne läuft",
   "Rücklings auf die Bank, gerade Stange schulterbreit im Obergriff auf Kinnhöhe",
   "Stange parallel zum Oberkörper nach unten drücken, bis die Arme gestreckt sind",
   "Eng am Oberkörper entlang zurück bis auf Kinnhöhe, Ellbogen bleiben am Körper"
  ],
  "gruppe": "arme",
  "video": {
   "quelle": "drive",
   "id": "1ZfwNRnH91xKjaLNLG3bkdY4F8pp8OTvi",
   "titel": "Abgelegte Trizeps Pushdowns",
   "kanal": "Coach Aaron",
   "dauer": ""
  },
  "alias": [
   "Pushdown abgelegt",
   "Pushdown auf der Bank",
   "Pushdown liegend",
   "Trizepsdrücken liegend",
   "Pushdown Schrägbank"
  ]
 },
 {
  "id": "reverse-butterfly-kabel",
  "name": "Reverse Butterfly am Kabel",
  "nameEn": "Cable Reverse Fly",
  "pattern": "shoulder_isolation",
  "primaryMuscles": [
   "hintere Schulter"
  ],
  "secondaryMuscles": [
   "Rhomboiden",
   "Trapez"
  ],
  "equipment": "cable",
  "level": "beginner",
  "mechanics": "isolation",
  "repRange": "12-20",
  "steps": [
   "Beide Rollen auf Schulterhöhe, Kabel über Kreuz greifen",
   "Mittig stehen, Arme vorn, Ellbogen leicht gebeugt",
   "Arme seitlich nach hinten öffnen bis in eine Linie mit den Schultern",
   "Kontrolliert zurück vor die Brust"
  ],
  "gruppe": "schultern",
  "video": {
   "id": "qHV_Hl2MH3o",
   "titel": "Reverse Butterfly am Kabelzug, tolle Übung für die hintere Schulter! richtige Ausführung und Technik",
   "kanal": "Muscle Man Fitness by Shaun",
   "dauer": "1:06"
  },
  "alias": [
   "Reverse Fly Kabel",
   "Rear Delt Fly"
  ]
 },
 {
  "id": "kickback-kabel",
  "name": "Einbeiniger Kickback am Kabel",
  "nameEn": "Cable Glute Kickback",
  "pattern": "hip_dominant",
  "primaryMuscles": [
   "Gluteus"
  ],
  "secondaryMuscles": [
   "Beinbeuger"
  ],
  "equipment": "cable",
  "level": "beginner",
  "mechanics": "isolation",
  "repRange": "12-15",
  "steps": [
   "Fußschlaufe am unteren Kabel, mit beiden Händen am Turm festhalten",
   "Oberkörper leicht vorgeneigt, Rücken gerade",
   "Bein aus der Hüfte nach hinten strecken, ohne ins Hohlkreuz zu gehen",
   "Oben kurz halten, langsam zurück, dann Seite wechseln"
  ],
  "gruppe": "beine",
  "video": {
   "id": "Sb9i3u4A1YI",
   "titel": "Kickbacks am Kabelzug I Mach diese 2 Fehler nicht! Booty Workout für einen knackigen Po 🍑",
   "kanal": "HERO Workout",
   "dauer": "0:59"
  },
  "alias": [
   "Glute Kickback",
   "Po Kickback"
  ]
 },
 {
  "id": "kickback-seitlich-kabel",
  "name": "Seitlicher Kickback am Kabel",
  "nameEn": "Cable Glute Medius Kickback",
  "pattern": "hip_abd_add",
  "primaryMuscles": [
   "Gluteus medius"
  ],
  "secondaryMuscles": [
   "Gluteus"
  ],
  "equipment": "cable",
  "level": "beginner",
  "mechanics": "isolation",
  "repRange": "12-20",
  "steps": [
   "Fußschlaufe am unteren Kabel, mit einer Hand am Turm festhalten",
   "Hüfte gerade, Standbein leicht gebeugt",
   "Gestrecktes Bein schräg nach hinten außen führen, etwa 45 Grad",
   "Kontrolliert zurück, nach dem Satz Seite wechseln"
  ],
  "gruppe": "beine",
  "video": {
   "id": "aHeJeVadIsA",
   "titel": "Gluteus-Medius-Kickbacks",
   "kanal": "Sophie VanSurksum",
   "dauer": "1:07"
  },
  "alias": [
   "Glute Medius",
   "Abduktion Kabel"
  ]
 },
 {
  "id": "hammer-curl-kabel-seil",
  "name": "Hammer Curl am Kabel (Seil)",
  "nameEn": "Cable Rope Hammer Curl",
  "pattern": "elbow_flexion",
  "primaryMuscles": [
   "Brachialis",
   "Bizeps"
  ],
  "secondaryMuscles": [
   "Unterarm"
  ],
  "equipment": "cable",
  "level": "beginner",
  "mechanics": "isolation",
  "repRange": "10-15",
  "steps": [
   "Seil am unteren Kabel, Daumen zeigen nach oben",
   "Aufrecht stehen, Ellbogen am Körper",
   "Seil bis auf Brusthöhe curlen",
   "Langsam strecken, ohne die Ellbogen nach vorn zu nehmen"
  ],
  "gruppe": "arme",
  "video": {
   "id": "rp3uEeLZavo",
   "titel": "Hammer Curls am Kabel mit dem Seil für einen dicken Brachialis",
   "kanal": "Mischa Janiec",
   "dauer": "3:03"
  },
  "alias": [
   "Hammercurl Seil",
   "Rope Curl"
  ]
 },
 {
  "id": "hammer-curl-kabel-einarmig",
  "name": "Einarmiger Hammer Curl am Kabel",
  "nameEn": "Single Arm Cable Hammer Curl",
  "pattern": "elbow_flexion",
  "primaryMuscles": [
   "Brachialis",
   "Bizeps"
  ],
  "secondaryMuscles": [
   "Unterarm"
  ],
  "equipment": "cable",
  "level": "beginner",
  "mechanics": "isolation",
  "repRange": "10-15",
  "steps": [
   "Seilende oder Einzelgriff am unteren Kabel, Daumen nach oben",
   "Seitlich zum Turm stehen, Ellbogen am Körper",
   "Unterarm nach oben curlen",
   "Langsam strecken, nach dem Satz Seite wechseln"
  ],
  "gruppe": "arme",
  "video": {
   "id": "PS41VHqLQzs",
   "titel": "HammerCurls am Kabelzug, richtige Ausführung und Technik, Pump die Arme auf!",
   "kanal": "Muscle Man Fitness by Shaun",
   "dauer": "0:50"
  },
  "alias": [
   "Hammercurl einarmig"
  ]
 },
 {
  "id": "curl-kabel-stange",
  "name": "Bizeps Curl am Kabel (Stange)",
  "nameEn": "Cable Bar Curl",
  "pattern": "elbow_flexion",
  "primaryMuscles": [
   "Bizeps"
  ],
  "secondaryMuscles": [
   "Brachialis",
   "Unterarm"
  ],
  "equipment": "cable",
  "level": "beginner",
  "mechanics": "isolation",
  "repRange": "10-15",
  "steps": [
   "Gerade Stange am unteren Kabel, Untergriff schulterbreit",
   "Aufrecht stehen, Ellbogen am Körper",
   "Stange bis auf Brusthöhe curlen",
   "Langsam strecken, ohne Schwung aus dem Rücken"
  ],
  "gruppe": "arme",
  "video": {
   "id": "ON69FICj354",
   "titel": "Bizepstraining richtig/falsch ► Curls am Kabel gerade Stange",
   "kanal": "Andreas Trienbacher",
   "dauer": "0:32"
  },
  "alias": [
   "Kabelcurl",
   "Cable Curl"
  ]
 },
 {
  "id": "curl-kabel-liegend",
  "name": "Bizeps Curl liegend am Kabel",
  "nameEn": "Lying Cable Curl",
  "pattern": "elbow_flexion",
  "primaryMuscles": [
   "Bizeps"
  ],
  "secondaryMuscles": [
   "Brachialis",
   "Unterarm"
  ],
  "equipment": "cable",
  "level": "intermediate",
  "mechanics": "isolation",
  "repRange": "10-15",
  "steps": [
   "Flache oder leicht schräge Bank vor den Kabelturm stellen, Rolle auf Bankhöhe",
   "Rücklings legen, Füße am Boden zum Turm, gerade Stange im Untergriff schulterbreit",
   "Stange aus gestreckten Armen Richtung Kinn curlen, Ellbogen bleiben am Körper",
   "Arme wieder strecken, ohne die Spannung abzulegen"
  ],
  "gruppe": "arme",
  "video": {
   "quelle": "drive",
   "id": "1usiPyafvaKKmUQRbj2kj6dl05T_KJAW0",
   "titel": "Abgelegter Bizeps Curl",
   "kanal": "Coach Aaron",
   "dauer": ""
  },
  "alias": [
   "Abgelegter Bizeps Curl",
   "Lying Cable Curl",
   "Kabelcurl liegend"
  ]
 },
 {
  "id": "rudern-schraegbank-eng",
  "name": "Rudern auf der Schrägbank eng (Kurzhantel)",
  "nameEn": "Chest Supported Dumbbell Row (narrow)",
  "pattern": "horizontal_pull",
  "primaryMuscles": [
   "Latissimus",
   "mittlerer Rücken"
  ],
  "secondaryMuscles": [
   "Bizeps",
   "hintere Schulter"
  ],
  "equipment": "dumbbell",
  "level": "beginner",
  "mechanics": "compound",
  "repRange": "8-12",
  "steps": [
   "Bauchlings auf die Schrägbank, etwa 30 Grad, Brust auf dem Polster",
   "Kurzhanteln im Neutralgriff, Arme hängen gestreckt",
   "Ellbogen eng am Körper zur Hüfte ziehen",
   "Schulterblätter zusammen, langsam ablassen"
  ],
  "gruppe": "ruecken",
  "video": {
   "id": "N-A43HjF3wM",
   "titel": "Kurzhantel Rudern liegend - Anleitung durch Personal Trainer #rückentraining",
   "kanal": "Elite Body",
   "dauer": "1:20"
  },
  "alias": [
   "Brustgestütztes Rudern",
   "Chest Supported Row"
  ]
 },
 {
  "id": "rudern-schraegbank-breit",
  "name": "Rudern auf der Schrägbank breit (Kurzhantel)",
  "nameEn": "Chest Supported Dumbbell Row (wide)",
  "pattern": "horizontal_pull",
  "primaryMuscles": [
   "oberer Rücken",
   "hintere Schulter"
  ],
  "secondaryMuscles": [
   "Rhomboiden",
   "Trapez",
   "Bizeps"
  ],
  "equipment": "dumbbell",
  "level": "beginner",
  "mechanics": "compound",
  "repRange": "10-15",
  "steps": [
   "Bauchlings auf die Schrägbank, etwa 30 Grad, Brust auf dem Polster",
   "Kurzhanteln im Obergriff, Arme hängen gestreckt",
   "Ellbogen breit nach außen ziehen, bis die Oberarme etwa 70 Grad vom Körper abstehen",
   "Schulterblätter zusammen, langsam ablassen"
  ],
  "gruppe": "ruecken",
  "video": {
   "id": "VllEj_q4NnA",
   "titel": "Kurzhantel-Rudern auf Schrägbank",
   "kanal": "Nico Airone",
   "dauer": "0:43"
  },
  "alias": [
   "Brustgestütztes Rudern breit",
   "Breites Kurzhantelrudern",
   "Kurzhantelrudern breit"
  ]
 },
 {
  "id": "reverse-fly-schraegbank",
  "name": "Reverse Fly auf der Schrägbank (Kurzhantel)",
  "nameEn": "Incline Bench Reverse Fly",
  "pattern": "shoulder_isolation",
  "primaryMuscles": [
   "hintere Schulter"
  ],
  "secondaryMuscles": [
   "Rhomboiden",
   "Trapez"
  ],
  "equipment": "dumbbell",
  "level": "beginner",
  "mechanics": "isolation",
  "repRange": "12-20",
  "steps": [
   "Bauchlings auf die Schrägbank, etwa 30 Grad",
   "Leichte Kurzhanteln, Ellbogen leicht gebeugt",
   "Arme seitlich öffnen bis auf Schulterhöhe",
   "Kurz halten, langsam zurück"
  ],
  "gruppe": "schultern",
  "video": {
   "id": "bMD474hAjDE",
   "titel": "Reverse Fly mit Kurzhanteln auf der Schrägbank",
   "kanal": "Shane Niemeyer",
   "dauer": "0:24"
  },
  "alias": [
   "Reverse Butterfly Kurzhantel",
   "Butterfly reverse"
  ]
 },
 {
  "id": "butterfly-schraegbank-kurzhantel",
  "name": "Fliegende auf der Schrägbank (Kurzhantel)",
  "nameEn": "Incline Dumbbell Fly",
  "pattern": "chest_isolation",
  "primaryMuscles": [
   "obere Brust"
  ],
  "secondaryMuscles": [
   "vordere Schulter"
  ],
  "equipment": "dumbbell",
  "level": "intermediate",
  "mechanics": "isolation",
  "repRange": "10-15",
  "steps": [
   "Bank auf 30 Grad, Kurzhanteln über der Brust, Handflächen zueinander",
   "Ellbogen leicht gebeugt und so halten",
   "Arme im Bogen seitlich senken, bis die Brust gedehnt ist",
   "Im selben Bogen über der Brust zusammenführen"
  ],
  "gruppe": "brust",
  "video": {
   "id": "fJahpFBPe9E",
   "titel": "Fliegende auf der Schrägbank mit Kurzhanteln! Richtige Ausführung und Technik, Chest Day! Brustübung",
   "kanal": "Muscle Man Fitness by Shaun",
   "dauer": "1:46"
  },
  "alias": [
   "Butterfly Schrägbank",
   "Incline Fly"
  ]
 },
 {
  "id": "butterfly-kabel-sitzend",
  "name": "Butterfly sitzend am Kabel",
  "nameEn": "Seated Cable Fly",
  "pattern": "chest_isolation",
  "primaryMuscles": [
   "Brust"
  ],
  "secondaryMuscles": [
   "vordere Schulter"
  ],
  "equipment": "cable",
  "level": "beginner",
  "mechanics": "isolation",
  "repRange": "10-15",
  "steps": [
   "Bank senkrecht mittig zwischen beide Kabeltürme, Rollen auf Schulterhöhe",
   "Rücken an der Lehne, Griffe seitlich, Ellbogen leicht gebeugt",
   "Arme im Bogen vor der Brust zusammenführen",
   "Kontrolliert öffnen, bis die Brust gedehnt ist"
  ],
  "gruppe": "brust",
  "video": {
   "id": "529ZD_BfEkE",
   "titel": "FLIEGENDE am KABELTURM - SITZEND | SUPER Brustübung! | MAXIMALER PUMP | Cable Flys seated",
   "kanal": "Gotti Fitness",
   "dauer": "7:08"
  },
  "alias": [
   "Cable Fly sitzend",
   "Fliegende Kabel",
   "Butterfly am Kabelzug sitzend auf der Bank",
   "Butterfly Kabelzug Bank"
  ]
 },
 {
  "id": "cable-fly-unten-oben",
  "name": "Cable Fly von unten nach oben",
  "nameEn": "Low to High Cable Fly",
  "pattern": "chest_isolation",
  "primaryMuscles": [
   "obere Brust"
  ],
  "secondaryMuscles": [
   "vordere Schulter"
  ],
  "equipment": "cable",
  "level": "beginner",
  "mechanics": "isolation",
  "repRange": "12-15",
  "steps": [
   "Rollen ganz unten, mittig stehen, ein Fuß vor",
   "Griffe neben der Hüfte, Ellbogen leicht gebeugt",
   "Arme im Bogen nach vorn oben auf Kinnhöhe zusammenführen",
   "Kontrolliert zurück nach unten"
  ],
  "gruppe": "brust",
  "video": {
   "id": "eQ_NBB6OBH4",
   "titel": "ANLEITUNG: Kabelzug „von unten nach oben“ (GRÖSSERE OBERE BRUST) || PERFEKTE FORM",
   "kanal": "ScottHermanFitness",
   "dauer": "3:08"
  },
  "alias": [
   "Cable Crossover von unten",
   "Low to High",
   "Butterfly Kabel"
  ]
 },
 {
  "id": "rudern-maschine-eng",
  "name": "Rudermaschine eng",
  "nameEn": "Seated Machine Row (Close Grip)",
  "pattern": "horizontal_pull",
  "primaryMuscles": [
   "Latissimus",
   "Rhomboiden"
  ],
  "secondaryMuscles": [
   "Bizeps",
   "hintere Schulter"
  ],
  "equipment": "machine",
  "level": "beginner",
  "mechanics": "compound",
  "repRange": "8-12",
  "steps": [
   "Sitz so einstellen, dass die Griffe auf Höhe der unteren Brust liegen, Brust ans Polster",
   "Enge Griffe fassen, Handflächen zueinander",
   "Ellbogen eng am Körper nach hinten ziehen, bis die Hände an den Rippen sind",
   "Schulterblätter zusammen, dann langsam strecken"
  ],
  "gruppe": "ruecken",
  "video": {
   "id": "qPiF6y_HOBs",
   "titel": "Rudermaschine, richtige Ausführung und Technik (Tutorial) Muskel richtig treffen und ansteuern",
   "kanal": "Muscle Man Fitness by Shaun",
   "dauer": "1:31"
  },
  "alias": [
   "Rudern Maschine eng",
   "Seated Row",
   "Rudergerät eng",
   "Low Row"
  ]
 },
 {
  "id": "rudern-maschine-breit",
  "name": "Rudermaschine breit",
  "nameEn": "Seated Machine Row (Wide Grip)",
  "pattern": "horizontal_pull",
  "primaryMuscles": [
   "oberer Rücken",
   "hintere Schulter"
  ],
  "secondaryMuscles": [
   "Rhomboiden",
   "Trapez",
   "Bizeps"
  ],
  "equipment": "machine",
  "level": "beginner",
  "mechanics": "compound",
  "repRange": "8-12",
  "steps": [
   "Brust ans Polster, Griffe auf Höhe der oberen Brust",
   "Breite Griffe im Obergriff fassen, Hände weiter als die Schultern",
   "Ellbogen seitlich nach außen und hinten ziehen, Oberarme etwa 70 Grad vom Körper",
   "Schulterblätter zusammen, dann langsam strecken"
  ],
  "gruppe": "ruecken",
  "video": {
   "id": "mWom2KmO5Qc",
   "titel": "Rückenmuskulatur aufbauen mit der Rudermaschine - Richtige Ausführung",
   "kanal": "Peter Burianek",
   "dauer": ""
  },
  "alias": [
   "Rudern Maschine breit",
   "Wide Row",
   "Rudergerät breit",
   "Breites Rudern"
  ]
 },
 {
  "id": "high-row-maschine",
  "name": "High Row (Maschine)",
  "nameEn": "Machine High Row",
  "pattern": "vertical_pull",
  "primaryMuscles": [
   "Latissimus",
   "oberer Rücken"
  ],
  "secondaryMuscles": [
   "Rhomboiden",
   "Bizeps",
   "hintere Schulter"
  ],
  "equipment": "machine",
  "level": "beginner",
  "mechanics": "compound",
  "repRange": "8-12",
  "steps": [
   "Sitz so einstellen, dass die Griffe vorn über dir gerade erreichbar sind, Oberschenkel unter das Polster",
   "Griffe fassen, Brust hoch, Oberkörper leicht zurück",
   "Griffe schräg nach unten hinten zur oberen Brust ziehen, Ellbogen am Körper vorbei nach unten",
   "Kurz halten, dann langsam zurück nach oben strecken"
  ],
  "gruppe": "ruecken",
  "video": {
   "id": "SFK9ED66yao",
   "titel": "High Row am Gerät korrekt ausgeführt - Fitness Tutorials",
   "kanal": "ALTE ZIEGELEI",
   "dauer": ""
  },
  "alias": [
   "High Row",
   "Highrow",
   "Rudern von oben",
   "Iso Lateral High Row",
   "Hammer Strength High Row"
  ]
 },
 {
  "id": "trizeps-liegend-kurzhantel",
  "name": "Trizepsstrecken über Kopf liegend (Kurzhantel)",
  "nameEn": "Lying Dumbbell Overhead Triceps Extension",
  "pattern": "elbow_extension",
  "primaryMuscles": [
   "Trizeps (langer Kopf)"
  ],
  "secondaryMuscles": [],
  "equipment": "dumbbell",
  "level": "intermediate",
  "mechanics": "isolation",
  "repRange": "10-15",
  "steps": [
   "Rücklings auf die Flachbank, Füße auf dem Boden, je eine Hantel im neutralen Griff",
   "Oberarme leicht nach hinten über den Kopf geneigt, Ellbogen zeigen zur Decke",
   "Nur die Ellbogen beugen, die Hanteln neben und hinter den Kopf absenken",
   "Oberarme ruhig halten und die Arme wieder strecken"
  ],
  "gruppe": "arme",
  "video": {
   "id": "U90UgB9rbWo",
   "titel": "Trizepsdrücken mit Kurzhante",
   "kanal": "P4P Deutsch",
   "dauer": ""
  },
  "alias": [
   "Overhead Extension liegend",
   "Overhead Extensions Kurzhantel",
   "Skull Crusher Kurzhantel",
   "French Press Kurzhantel",
   "Trizeps Extension liegend"
  ]
 },
 {
  "id": "reverse-butterfly-maschine",
  "name": "Reverse Butterfly (Maschine)",
  "nameEn": "Machine Reverse Fly",
  "pattern": "shoulder_isolation",
  "primaryMuscles": [
   "hintere Schulter"
  ],
  "secondaryMuscles": [
   "Rhomboiden",
   "Trapez"
  ],
  "equipment": "machine",
  "level": "beginner",
  "mechanics": "isolation",
  "repRange": "12-20",
  "steps": [
   "Mit der Brust zum Polster sitzen, Griffe auf Schulterhöhe",
   "Griffe im neutralen Griff fassen, Ellbogen leicht gebeugt",
   "Arme im Bogen nach hinten öffnen, bis sie in einer Linie mit den Schultern sind",
   "Kontrolliert zurück nach vorn"
  ],
  "gruppe": "schultern",
  "video": {
   "id": "O6ZFK5A9b8g",
   "titel": "Die richtige Haltung bei Butterfly Reverse! - Technikcheck",
   "kanal": "Power & Fitness",
   "dauer": ""
  },
  "alias": [
   "Butterfly Reverse",
   "Reverse Fly Maschine",
   "Rear Delt Maschine",
   "Reverse Pec Deck"
  ]
 },
 {
  "id": "schraegbank-brustpresse-maschine",
  "name": "Schrägbank Brustpresse (Maschine)",
  "nameEn": "Incline Chest Press Machine",
  "pattern": "incline_push",
  "primaryMuscles": [
   "obere Brust"
  ],
  "secondaryMuscles": [
   "vordere Schulter",
   "Trizeps"
  ],
  "equipment": "machine",
  "level": "beginner",
  "mechanics": "compound",
  "repRange": "8-12",
  "steps": [
   "Sitz so einstellen, dass die Griffe auf Höhe der oberen Brust liegen",
   "Rücken ganz an die schräge Lehne, Füße fest am Boden",
   "Griffe schräg nach oben vorn drücken, ohne die Ellbogen ganz durchzustrecken",
   "Kontrolliert zurück, bis die Brust gedehnt ist"
  ],
  "gruppe": "brust",
  "video": {
   "id": "QQ-U91Nb8FY",
   "titel": "Schrägbankdrücken an der Maschine - Einstellung und Ausführung",
   "kanal": "Crimefood",
   "dauer": "0:43"
  },
  "alias": [
   "Schrägbankdrücken Maschine",
   "Incline Chest Press",
   "Schräge Brustpresse",
   "Schrägbank Brustpresse"
  ]
 },
 {
  "id": "bayesian-curl-kabel",
  "name": "Bayesian Curl am Kabel",
  "nameEn": "Bayesian Cable Curl",
  "pattern": "elbow_flexion",
  "primaryMuscles": [
   "Bizeps"
  ],
  "secondaryMuscles": [
   "Brachialis",
   "Unterarme"
  ],
  "equipment": "cable",
  "level": "intermediate",
  "mechanics": "isolation",
  "repRange": "10-15",
  "steps": [
   "Rolle ganz unten, mit dem Rücken zum Turm in Schrittstellung",
   "Griff im Untergriff, der Arm hängt leicht hinter dem Körper",
   "Beugen, der Ellbogen bleibt hinter dem Oberkörper",
   "Langsam zurück bis in die volle Dehnung"
  ],
  "gruppe": "arme",
  "video": {
   "id": "8PXe7YNOfb4",
   "titel": "Bayesian Curls: Anleitung in 3 MINUTEN",
   "kanal": "Leo Fanner",
   "dauer": "3:12"
  },
  "alias": [
   "Bizeps Curl von hinten am Kabel",
   "Curl hinter dem Körper",
   "Bayesian Curls",
   "Bizeps Curl von hinten"
  ]
 },
 {
  "id": "pendulum-squat",
  "name": "Pendulum Squat",
  "nameEn": "Pendulum Squat",
  "pattern": "knee_dominant",
  "primaryMuscles": [
   "Quadrizeps"
  ],
  "secondaryMuscles": [
   "Gluteus",
   "Adduktoren"
  ],
  "equipment": "machine",
  "level": "beginner",
  "mechanics": "compound",
  "repRange": "8-12",
  "steps": [
   "Schultern unter die Polster, Rücken an das Polster",
   "Füße hüftbreit auf die Plattform, ganze Sohle belastet",
   "Tief beugen, die Knie wandern über die Zehen",
   "Über die ganze Sohle nach oben drücken, ohne die Knie durchzustrecken"
  ],
  "gruppe": "beine",
  "video": {
   "id": "euiPRpCs_QM",
   "titel": "Pendulum Squat - Wieso sie so gut ist! | Tutorial",
   "kanal": "Kern-Fit",
   "dauer": "9:18"
  },
  "alias": [
   "Pendelkniebeuge",
   "Pendulum Kniebeuge"
  ]
 },
 {
  "id": "box-squat-langhantel",
  "name": "Box Squat (Langhantel)",
  "nameEn": "Barbell Box Squat",
  "pattern": "knee_dominant",
  "primaryMuscles": [
   "Quadrizeps",
   "Gluteus"
  ],
  "secondaryMuscles": [
   "Beinbeuger",
   "Adduktoren",
   "Rückenstrecker"
  ],
  "equipment": "barbell",
  "level": "intermediate",
  "mechanics": "compound",
  "repRange": "4-8",
  "steps": [
   "Box hinter dir auf Kniehöhe, Stange auf dem oberen Rücken",
   "Hüfte nach hinten schieben und kontrolliert auf die Box setzen",
   "Kurz sitzen, Spannung im Rumpf halten, nicht zusammensacken",
   "Aus den Fersen explosiv aufstehen"
  ],
  "gruppe": "beine",
  "video": {
   "id": "4J293U4dVxI",
   "titel": "Box Squats - Anleitung durch Personal Trainer",
   "kanal": "Elite Body",
   "dauer": "1:36"
  },
  "alias": [
   "Box Squats",
   "Box Kniebeuge",
   "Kniebeuge auf die Box"
  ]
 },
 {
  "id": "einbeiniges-kreuzheben-kurzhanteln",
  "name": "Einbeiniges Kreuzheben (zwei Kurzhanteln)",
  "nameEn": "Single Leg Romanian Deadlift (Two Dumbbells)",
  "pattern": "hip_dominant",
  "primaryMuscles": [
   "Beinbeuger",
   "Gluteus"
  ],
  "secondaryMuscles": [
   "Rückenstrecker",
   "Gluteus medius",
   "Rumpf"
  ],
  "equipment": "dumbbell",
  "level": "intermediate",
  "mechanics": "compound",
  "repRange": "8-12",
  "steps": [
   "Je eine Hantel in der Hand, auf einem Bein mit leicht gebeugtem Knie",
   "Hüfte nach hinten schieben, das freie Bein gestreckt nach hinten",
   "Oberkörper fast waagerecht, Rücken gerade, Hüfte parallel zum Boden",
   "Über das Gesäß aufrichten"
  ],
  "gruppe": "beine",
  "video": {
   "id": "VRF34kJgkdA",
   "titel": "Einbeiniges Kreuzheben lernen mit Erik Jäger",
   "kanal": "FITBOOK",
   "dauer": "1:30"
  },
  "alias": [
   "Single Leg Deadlift",
   "Einbeiniges Kreuzheben",
   "Einbeiniges rumänisches Kreuzheben"
  ]
 },
 {
  "id": "landmine-rudern-eng",
  "name": "Landmine Rudern eng",
  "nameEn": "Landmine Row Close Grip",
  "pattern": "horizontal_pull",
  "primaryMuscles": [
   "Latissimus"
  ],
  "secondaryMuscles": [
   "Rhomboiden",
   "Trapez",
   "Bizeps"
  ],
  "equipment": "barbell",
  "level": "intermediate",
  "mechanics": "compound",
  "repRange": "8-12",
  "steps": [
   "Stange in der Landmine, V-Griff unter dem freien Ende einhaken",
   "Über die Stange stellen, Hüfte gebeugt, Rücken gerade",
   "Griff zum Bauch ziehen, Ellbogen dicht am Körper",
   "Kontrolliert absenken, bis die Arme lang sind"
  ],
  "gruppe": "ruecken",
  "video": {
   "id": "WUgZYPlDdtk",
   "titel": "T-Bar Rudern mit V-Griff an der Landmine",
   "kanal": "clever fit Oberfranken",
   "dauer": "0:22"
  },
  "alias": [
   "Landmine Row",
   "T-Bar Rudern Landmine",
   "Landmine Rudern"
  ]
 },
 {
  "id": "seagull-row-kurzhantel",
  "name": "Seagull Row (Kurzhantel)",
  "nameEn": "Dumbbell Seagull Row",
  "pattern": "horizontal_pull",
  "primaryMuscles": [
   "hintere Schulter",
   "oberer Rücken"
  ],
  "secondaryMuscles": [
   "Rhomboiden",
   "Trapez"
  ],
  "equipment": "dumbbell",
  "level": "intermediate",
  "mechanics": "compound",
  "repRange": "10-15",
  "steps": [
   "Bauch auf die Schrägbank, etwa 30 bis 45 Grad",
   "Hanteln im Obergriff, Arme hängen gerade nach unten",
   "Ellbogen weit nach außen und oben ziehen, wie Flügel",
   "Langsam absenken, Schultern bleiben unten"
  ],
  "gruppe": "ruecken",
  "video": {
   "id": "N-A43HjF3wM",
   "titel": "Kurzhantel Rudern liegend - Anleitung durch Personal Trainer",
   "kanal": "Elite Body",
   "dauer": "1:20"
  },
  "alias": [
   "Seagull Rows",
   "Möwenrudern",
   "Rudern breit hintere Schulter"
  ]
 },
 {
  "id": "toes-to-bar",
  "name": "Toes to Bar",
  "nameEn": "Toes to Bar",
  "pattern": "core_flexion",
  "primaryMuscles": [
   "Bauch"
  ],
  "secondaryMuscles": [
   "Hüftbeuger",
   "Latissimus",
   "Unterarme"
  ],
  "equipment": "bodyweight",
  "level": "advanced",
  "mechanics": "compound",
  "repRange": "5-12",
  "steps": [
   "Schulterbreit an die Stange hängen, Arme gestreckt",
   "Schultern aktiv nach unten ziehen, Rumpf fest",
   "Gestreckte Beine anheben, bis die Zehen die Stange berühren",
   "Kontrolliert absenken, ohne zu schwingen"
  ],
  "gruppe": "rumpf",
  "video": {
   "id": "UupVp64BMZk",
   "titel": "Toes to Bar lernen: Schritt für Schritt zur sauberen Technik",
   "kanal": "7 ZORAS",
   "dauer": "5:23"
  },
  "alias": [
   "T2B",
   "TTB",
   "Anristen",
   "Zehen zur Stange"
  ]
 },
 {
  "id": "slam-ball",
  "name": "Slam Ball",
  "nameEn": "Medicine Ball Slam",
  "pattern": "plyometric",
  "primaryMuscles": [
   "Ganzkörper"
  ],
  "secondaryMuscles": [
   "Bauch",
   "Latissimus",
   "Schulter"
  ],
  "equipment": "medicine_ball",
  "level": "beginner",
  "mechanics": "compound",
  "repRange": "8-15",
  "steps": [
   "Hüftbreit stehen, den Ball mit beiden Händen über den Kopf",
   "Kurz strecken, Rumpf anspannen",
   "Ball mit ganzer Kraft vor die Füße auf den Boden schleudern",
   "In die Hocke gehen, Ball aufnehmen, Rücken gerade"
  ],
  "gruppe": "ganzkoerper",
  "video": {
   "id": "RWNWchtEli4",
   "titel": "SLAM BALL Übungen (Für ANFÄNGER und PROFIS!)",
   "kanal": "Lebe Stark",
   "dauer": "4:05"
  },
  "alias": [
   "Slam Balls",
   "Medizinball Slam",
   "Ball Slams"
  ]
 },
 {
  "id": "preacher-curl-einarmig",
  "name": "Preacher Curl einarmig (Kurzhantel)",
  "nameEn": "Single Arm Dumbbell Preacher Curl",
  "pattern": "elbow_flexion",
  "primaryMuscles": [
   "Bizeps"
  ],
  "secondaryMuscles": [
   "Brachialis"
  ],
  "equipment": "dumbbell",
  "level": "beginner",
  "mechanics": "isolation",
  "repRange": "10-12 je Arm",
  "steps": [
   "Oberarm flach aufs schräge Polster, die Achsel an der Oberkante",
   "Kurzhantel im Untergriff, die freie Hand stützt am Polster",
   "Hochcurlen, der Ellbogen bleibt auf dem Polster liegen",
   "Langsam ablassen, bis der Arm fast gestreckt ist"
  ],
  "gruppe": "arme",
  "video": {
   "id": "Cg3DxtjzFx0",
   "titel": "Preacher Curls einarmig - Anleitung durch Personal Trainer",
   "kanal": "Elite Body",
   "dauer": "0:55"
  },
  "alias": [
   "Scott Curl einarmig",
   "Einarmige Scott Curls",
   "Preacher Curls einarmig",
   "Konzentrationscurl am Polster"
  ]
 },
 {
  "id": "superman",
  "name": "Superman",
  "nameEn": "Superman",
  "pattern": "core_anti_extension",
  "primaryMuscles": [
   "Rückenstrecker"
  ],
  "secondaryMuscles": [
   "Gluteus",
   "hintere Schulter"
  ],
  "equipment": "bodyweight",
  "level": "beginner",
  "mechanics": "isolation",
  "repRange": "10-15 oder 20-30 s halten",
  "steps": [
   "Bäuchlings auf die Matte, Arme lang nach vorn",
   "Arme, Brust und Beine gleichzeitig ein Stück anheben",
   "Blick zur Matte, der Nacken bleibt lang",
   "Kurz halten und kontrolliert ablegen"
  ],
  "gruppe": "rumpf",
  "video": {
   "id": "82hvbyaVdMk",
   "titel": "Rückenübung Superman",
   "kanal": "Bandagenshop",
   "dauer": "0:50"
  },
  "alias": [
   "Supermans",
   "Superman liegend",
   "Rückenstrecken am Boden"
  ]
 },
 {
  "id": "shoulder-taps",
  "name": "Shoulder Taps",
  "nameEn": "Plank Shoulder Taps",
  "pattern": "core_anti_rotation",
  "primaryMuscles": [
   "Rumpf"
  ],
  "secondaryMuscles": [
   "Schulter",
   "Trizeps"
  ],
  "equipment": "bodyweight",
  "level": "beginner",
  "mechanics": "compound",
  "repRange": "10-20 je Seite",
  "steps": [
   "Hoher Stütz, Hände unter den Schultern, Füße etwas breiter",
   "Eine Hand löst sich und tippt auf die Gegenschulter",
   "Die Hüfte bleibt gerade und dreht nicht mit",
   "Hand absetzen und Seite wechseln"
  ],
  "gruppe": "rumpf",
  "video": {
   "id": "gKA5LBy7WAI",
   "titel": "So führen Sie eine Plank mit Schulterklopfen richtig aus",
   "kanal": "Wellen",
   "dauer": "1:58"
  },
  "alias": [
   "Plank Shoulder Taps",
   "Schulterklopfen",
   "Schultertippen im Stütz"
  ]
 },
 {
  "id": "trizepsdruecken-kniend",
  "name": "Trizepsdrücken kniend (Stange)",
  "nameEn": "Kneeling Straight Bar Pushdown",
  "pattern": "elbow_extension",
  "primaryMuscles": [
   "Trizeps"
  ],
  "secondaryMuscles": [],
  "equipment": "cable",
  "level": "beginner",
  "mechanics": "isolation",
  "repRange": "10-15",
  "steps": [
   "Rolle ganz oben, kniend nah vor dem Turm",
   "Gerade Stange im Obergriff, schulterbreit",
   "Ellbogen am Körper, die Stange bis vor die Oberschenkel drücken",
   "Langsam zurück, bis die Unterarme etwa waagerecht sind"
  ],
  "gruppe": "arme",
  "video": {
   "id": "cr_rr0Z9S1U",
   "titel": "Kneeling Straight Bar Tricep Extensions",
   "kanal": "Prestige-Fit",
   "dauer": "0:29"
  },
  "alias": [
   "Trizeps Pushdown kniend",
   "Pushdown kniend",
   "Kneeling Pushdown"
  ]
 },
 {
  "id": "einbeiniges-kreuzheben-kurzhantel",
  "name": "Einbeiniges Kreuzheben (eine Kurzhantel)",
  "nameEn": "Single Leg Romanian Deadlift One Dumbbell",
  "pattern": "hip_dominant",
  "primaryMuscles": [
   "Beinbeuger",
   "Gluteus"
  ],
  "secondaryMuscles": [
   "Rückenstrecker",
   "Gluteus medius"
  ],
  "equipment": "dumbbell",
  "level": "intermediate",
  "mechanics": "compound",
  "repRange": "8-12 je Bein",
  "steps": [
   "Auf einem Bein stehen, die Hantel in der Hand der Gegenseite",
   "Aus der Hüfte nach vorn kippen, das freie Bein geht gerade nach hinten",
   "Rücken gerade, die Hüfte bleibt waagerecht",
   "Über das Standbein zurück in den Stand"
  ],
  "gruppe": "beine",
  "video": {
   "id": "w3j7LBeILkU",
   "titel": "Einbeiniges Kreuzheben mit Kurzhantel",
   "kanal": "Koerperarchitekten",
   "dauer": "1:00"
  },
  "alias": [
   "Single Leg RDL",
   "Einbeiniges rumänisches Kreuzheben",
   "Einbeiniges Kreuzheben einarmig"
  ]
 },
 {
  "id": "pallof-rotation",
  "name": "Pallof Rotation am Kabel",
  "nameEn": "Cable Pallof Rotation",
  "pattern": "core_rotation",
  "primaryMuscles": [
   "Seitliche Bauchmuskeln"
  ],
  "secondaryMuscles": [
   "Rumpf"
  ],
  "equipment": "cable",
  "level": "intermediate",
  "mechanics": "isolation",
  "repRange": "8-12 je Seite",
  "steps": [
   "Rolle auf Brusthöhe, seitlich zum Turm stehen",
   "Griff mit beiden Händen, Arme lang vor der Brust",
   "Schultern und Arme langsam vom Turm wegdrehen, die Hüfte bleibt frontal",
   "Kontrolliert zurück zur Mitte"
  ],
  "gruppe": "rumpf",
  "video": {
   "id": "dYgfXLB-Tdo",
   "titel": "Cable Pallof Rotations",
   "kanal": "Depth Training and Physiotherapy Waterloo",
   "dauer": "0:18"
  },
  "alias": [
   "Pallof Rotations",
   "Pallof Press Rotation",
   "Kabelrotation"
  ]
 },
 {
  "id": "landmine-rudern-breit",
  "name": "Landmine Rudern breit",
  "nameEn": "Wide Grip Landmine Row",
  "pattern": "horizontal_pull",
  "primaryMuscles": [
   "oberer Rücken",
   "hintere Schulter"
  ],
  "secondaryMuscles": [
   "Latissimus",
   "Bizeps",
   "Rückenstrecker"
  ],
  "equipment": "barbell",
  "level": "intermediate",
  "mechanics": "compound",
  "repRange": "8-12",
  "steps": [
   "Über die Stange stellen, breiten Griff unter die Hülse hängen",
   "Aus der Hüfte vorbeugen, Rücken gerade",
   "Griff im Obergriff zur Brust ziehen, Ellbogen nach außen",
   "Langsam absenken, bis die Arme lang sind"
  ],
  "gruppe": "ruecken",
  "video": {
   "id": "193zexOiIY4",
   "titel": "wide grip landmine row",
   "kanal": "Empower Fitness",
   "dauer": "0:24"
  },
  "alias": [
   "T-Bar Rudern breit",
   "Landmine Row breit",
   "Wide Grip T-Bar Row"
  ]
 },
 {
  "id": "negativ-sit-up",
  "name": "Negativ Sit-up auf der Schrägbank",
  "nameEn": "Negative Decline Sit-up",
  "pattern": "core_flexion",
  "primaryMuscles": [
   "Bauch"
  ],
  "secondaryMuscles": [
   "Hüftbeuger"
  ],
  "equipment": "bodyweight",
  "level": "intermediate",
  "mechanics": "isolation",
  "repRange": "6-10",
  "steps": [
   "Auf die abfallende Bank setzen, Beine unter den Rollen einhaken",
   "Arme vor der Brust kreuzen, oben aufrecht starten",
   "Wirbel für Wirbel in 3 bis 5 Sekunden nach hinten absenken",
   "Mit Schwung oder Händen wieder hoch und neu beginnen"
  ],
  "gruppe": "rumpf",
  "video": {
   "id": "QRb3X4bsb8k",
   "titel": "Situps auf der Schrägbank - Bauchmuskelübungen",
   "kanal": "Flash Mavi Deutsch",
   "dauer": "2:01"
  },
  "alias": [
   "Negative Sit-ups",
   "Negative Situps",
   "Sit-ups Schrägbank",
   "Decline Sit-up"
  ]
 },
 {
  "id": "power-clean",
  "name": "Power Clean (Umsetzen)",
  "nameEn": "Barbell Power Clean",
  "pattern": "plyometric",
  "primaryMuscles": [
   "Ganzkörper"
  ],
  "secondaryMuscles": [
   "Gluteus",
   "Quadrizeps",
   "Trapez",
   "Beinbeuger"
  ],
  "equipment": "barbell",
  "level": "advanced",
  "mechanics": "compound",
  "repRange": "3-5",
  "steps": [
   "Stange über der Fußmitte, schulterbreiter Griff, Rücken gerade",
   "Explosiv aus Beinen und Hüfte strecken, die Stange bleibt nah am Körper",
   "Unter die Stange ziehen, Ellbogen schnell nach vorn und hoch",
   "In der Viertelhocke auf den Schultern fangen und aufrichten"
  ],
  "gruppe": "ganzkoerper",
  "video": {
   "id": "MY3Jym1cnfk",
   "titel": "Clean (Umsetzen) | Richtige Technik mit der Langhantel (Tutorial)",
   "kanal": "Johannes Kwella",
   "dauer": "8:18"
  },
  "alias": [
   "Clean",
   "Cleans",
   "Umsetzen",
   "Power Cleans"
  ]
 },
 {
  "id": "landmine-russian-twist",
  "name": "Russian Twist an der Landmine",
  "nameEn": "Landmine Rotation",
  "pattern": "core_rotation",
  "primaryMuscles": [
   "Seitliche Bauchmuskeln"
  ],
  "secondaryMuscles": [
   "Rumpf",
   "Schulter"
  ],
  "equipment": "barbell",
  "level": "intermediate",
  "mechanics": "compound",
  "repRange": "6-10 je Seite",
  "steps": [
   "Stange in der Landmine, das freie Ende mit beiden Händen vor der Brust",
   "Arme lang, das Ende langsam im Bogen zur Hüfte einer Seite führen",
   "Der Oberkörper dreht mit, die hintere Ferse darf sich lösen",
   "Langsam über die Mitte zur anderen Seite"
  ],
  "gruppe": "rumpf",
  "video": {
   "id": "MswsBPLGhE8",
   "titel": "Landmine Rotation",
   "kanal": "O.B. Training & Sports Performance",
   "dauer": "0:26"
  },
  "alias": [
   "Landmine Rotation",
   "Landmine Twist",
   "Russian Twist Landmine",
   "Rainbow"
  ]
 },
 {
  "id": "seagull-row-langhantel",
  "name": "Seagull Row (Langhantel)",
  "nameEn": "Barbell Seagull Row",
  "pattern": "horizontal_pull",
  "primaryMuscles": [
   "hintere Schulter",
   "oberer Rücken"
  ],
  "secondaryMuscles": [
   "Rhomboiden",
   "Trapez",
   "Bizeps"
  ],
  "equipment": "barbell",
  "level": "intermediate",
  "mechanics": "compound",
  "repRange": "10-15",
  "steps": [
   "Bauch auf die Schrägbank, etwa 30 bis 45 Grad",
   "Langhantel im breiten Obergriff, Arme hängen gerade nach unten",
   "Ellbogen weit nach außen und oben ziehen, wie Flügel",
   "Langsam absenken, Schultern bleiben unten"
  ],
  "gruppe": "ruecken",
  "video": {
   "id": "5Awx7VWPqm8",
   "titel": "Langhantel-Rudern auf der Schrägbank",
   "kanal": "MTNTOUGH Fitness",
   "dauer": "0:46"
  },
  "alias": [
   "Seagull Rows Langhantel",
   "Langhantelrudern auf der Schrägbank",
   "Chest Supported Barbell Row",
   "Seal Row"
  ]
 },
 {
  "id": "latziehen-einarmig-kniend",
  "name": "Einarmiges Latziehen im Halbkniestand",
  "nameEn": "Half Kneeling Single Arm Cable Pulldown",
  "pattern": "vertical_pull",
  "primaryMuscles": [
   "Latissimus"
  ],
  "secondaryMuscles": [
   "Bizeps",
   "mittlerer Rücken"
  ],
  "equipment": "cable",
  "level": "intermediate",
  "mechanics": "compound",
  "repRange": "10-12 je Arm",
  "steps": [
   "Rolle oben, im Halbkniestand etwa einen Meter vor dem Turm",
   "Das Knie der Zugseite liegt am Boden, das andere Bein steht",
   "Griff mit der Hand der Kniebeinseite, Ellbogen Richtung Becken ziehen",
   "Langsam lang werden lassen, bis der Arm gestreckt ist"
  ],
  "gruppe": "ruecken",
  "video": {
   "id": "XbZgoSNJXm4",
   "titel": "Einarmiges Latzug-Ziehen im halben Kniestand",
   "kanal": "The Fitness Life - Strength & Lifestyle Coaching",
   "dauer": "0:31"
  },
  "alias": [
   "Einarmiger Latzug kniend",
   "Einarmiges Latrudern Kabel",
   "Single Arm Lat Pulldown",
   "Latziehen einarmig"
  ]
 },
 {
  "id": "trizeps-kabel-ueberkreuz",
  "name": "Trizepsstrecken am Kabel über Kreuz",
  "nameEn": "Cross Body Dual Cable Triceps Extension",
  "pattern": "elbow_extension",
  "primaryMuscles": [
   "Trizeps"
  ],
  "secondaryMuscles": [],
  "equipment": "cable",
  "level": "intermediate",
  "mechanics": "isolation",
  "repRange": "10-15",
  "steps": [
   "Beide oberen Rollen einhängen, zur Station drehen und nah davor stehen",
   "Über Kreuz greifen: rechte Hand zur linken Rolle, linke Hand zur rechten",
   "Ellbogen auf Kopfhöhe, Arme schräg nach unten außen strecken",
   "Kontrolliert zurück, bis die Hände wieder vor dem Gesicht sind"
  ],
  "gruppe": "arme",
  "video": {
   "id": "TctfJadtxq0",
   "titel": "Exercise Tutorial - Cross Body Dual Cable Triceps Extension",
   "kanal": "The Muscle Mentors",
   "dauer": "1:32"
  },
  "alias": [
   "Cross Body Triceps",
   "Trizeps über Kreuz",
   "Überkreuztes Trizepsstrecken",
   "Trizeps Extension Kabel"
  ]
 },
 {
  "id": "landmine-press-einarmig",
  "name": "Landmine Press einarmig",
  "nameEn": "Single Arm Landmine Press",
  "pattern": "vertical_push",
  "primaryMuscles": [
   "vordere Schulter",
   "obere Brust"
  ],
  "secondaryMuscles": [
   "Trizeps",
   "Rumpf"
  ],
  "equipment": "barbell",
  "level": "intermediate",
  "mechanics": "compound",
  "repRange": "6-12",
  "gruppe": "schultern",
  "steps": [
   "Stangenende in der Landmine, Ende mit einer Hand auf Schulterhöhe halten, Füße hüftbreit oder im Ausfallschritt",
   "Rumpf anspannen, Rippen unten",
   "Stange schräg nach vorn oben wegdrücken, bis der Arm fast gestreckt ist",
   "Kontrolliert zurück zur Schulter"
  ],
  "alias": [
   "Landmine Schulterdrücken",
   "Landmine Overhead Press",
   "Schrägdrücken Landmine"
  ],
  video: { id: "d5NJZjrqUPg", titel: "Sporttutorial #39 - Einarmige Schulterpresse an der Landmine", kanal: "FC Rot-Weiß Erfurt", dauer: "0:44" }
 },
 {
  "id": "ausfallschritt-rueckwaerts",
  "name": "Ausfallschritt rückwärts (Kurzhantel)",
  "nameEn": "Dumbbell Reverse Lunge",
  "pattern": "unilateral_legs",
  "primaryMuscles": [
   "Quadrizeps",
   "Gluteus"
  ],
  "secondaryMuscles": [
   "Beinbeuger",
   "Adduktoren"
  ],
  "equipment": "dumbbell",
  "level": "beginner",
  "mechanics": "compound",
  "repRange": "8-12",
  "gruppe": "beine",
  "steps": [
   "Je eine Kurzhantel seitlich am Körper, aufrecht stehen",
   "Einen großen Schritt nach hinten, auf dem Ballen aufsetzen",
   "Hinteres Knie kurz über den Boden senken, vorderes Schienbein fast senkrecht",
   "Mit dem vorderen Bein zurück in den Stand drücken"
  ],
  "alias": [
   "Reverse Lunge",
   "Rückwärtsausfallschritt",
   "Ausfallschritt nach hinten",
   "Lunge rückwärts"
  ],
  video: { id: "lOfkttojXko", titel: "Reverse Lunges mit Kurzhanteln", kanal: "Nico Airone", dauer: "0:58" }
 },
 {
  "id": "pendlay-row",
  "name": "Pendlay Row",
  "nameEn": "Pendlay Row",
  "pattern": "horizontal_pull",
  "primaryMuscles": [
   "Latissimus",
   "oberer Rücken"
  ],
  "secondaryMuscles": [
   "hintere Schulter",
   "Bizeps",
   "Rückenstrecker"
  ],
  "equipment": "barbell",
  "level": "advanced",
  "mechanics": "compound",
  "repRange": "5-8",
  "gruppe": "ruecken",
  "steps": [
   "Stange über der Fußmitte, Oberkörper fast waagerecht, Rücken gerade, Stange liegt auf dem Boden",
   "Griff etwas breiter als schulterbreit im Obergriff",
   "Stange explosiv zum unteren Brustbein ziehen",
   "Kontrolliert wieder auf dem Boden ablegen, jede Wiederholung neu starten"
  ],
  "alias": [
   "Pendlay Rudern",
   "Rudern vom Boden",
   "Explosives Langhantelrudern"
  ],
  video: { id: "cqi2cwmTNNE", titel: "Bent Over Row vs Pendlay Row vs Yates Row | Richtige Technik Langhantelrudern", kanal: "Johannes Kwella", dauer: "15:13" }
 },
 {
  "id": "push-press",
  "name": "Push Press",
  "nameEn": "Barbell Push Press",
  "pattern": "vertical_push",
  "primaryMuscles": [
   "vordere Schulter",
   "Quadrizeps"
  ],
  "secondaryMuscles": [
   "Trizeps",
   "Gluteus",
   "Rumpf"
  ],
  "equipment": "barbell",
  "level": "advanced",
  "mechanics": "compound",
  "repRange": "3-6",
  "gruppe": "schultern",
  "steps": [
   "Stange vor den Schultern auf dem Rack-Griff, Ellbogen leicht vor der Stange",
   "Kurz und tief ansetzen, Knie und Hüfte etwa eine Handbreit beugen",
   "Beine explosiv strecken und die Stange über den Kopf treiben",
   "Arme ganz strecken, Stange über der Schulter fangen und kontrolliert zurück"
  ],
  "alias": [
   "Stoßdrücken",
   "Schwungdrücken",
   "Overhead Push Press"
  ],
  video: { id: "rSKy6TYVhws", titel: "Push Press | richtige Ausführung mit der Langhantel", kanal: "Johannes Kwella", dauer: "10:42" }
 },
 {
  "id": "copenhagen-plank",
  "name": "Copenhagen Plank",
  "nameEn": "Copenhagen Plank",
  "pattern": "core_anti_lateral",
  "primaryMuscles": [
   "Adduktoren",
   "Seitliche Bauchmuskeln"
  ],
  "secondaryMuscles": [
   "Rumpf",
   "Gluteus medius"
  ],
  "equipment": "bodyweight",
  "level": "intermediate",
  "mechanics": "isometric",
  "repRange": "15-40s",
  "gruppe": "rumpf",
  "steps": [
   "Seitlich neben eine Bank legen, oberes Bein mit der Innenseite des Knies auf die Bank",
   "Mit dem Unterarm abstützen und die Hüfte hochdrücken, bis der Körper eine Linie ist",
   "Unteres Bein darunter hängen lassen oder anwinkeln",
   "Position halten, dann ablegen und die Seite wechseln"
  ],
  "alias": [
   "Kopenhagener Planke",
   "Adduktoren Plank",
   "Copenhagen Seitstütz"
  ],
  video: { id: "QzgvaLiIpDg", titel: "Adduktoren Training (Copenhagen Adduction) | Richtige Ausführung & Technik", kanal: "POWER ATHLETICS GYM", dauer: "1:35" }
 },
 {
  "id": "hip-thrust-einbeinig",
  "name": "Hip Thrust einbeinig",
  "nameEn": "Single Leg Hip Thrust",
  "pattern": "hip_dominant",
  "primaryMuscles": [
   "Gluteus"
  ],
  "secondaryMuscles": [
   "Beinbeuger",
   "Rumpf"
  ],
  "equipment": "bodyweight",
  "level": "intermediate",
  "mechanics": "compound",
  "repRange": "8-12",
  "gruppe": "beine",
  "steps": [
   "Oberen Rücken an die Bank lehnen, ein Fuß am Boden, das andere Bein gestreckt oder angewinkelt in der Luft",
   "Rippen unten, Kinn leicht zur Brust",
   "Hüfte hochdrücken, bis Oberschenkel und Rumpf eine Linie bilden",
   "Oben kurz anspannen, langsam absenken"
  ],
  "alias": [
   "Single Leg Hip Thrust",
   "Einbeiniges Hüftheben",
   "Einbeinige Glute Bridge Bank"
  ],
  video: { id: "EaOkzGbvnnI", titel: "Single Leg Hip Thrust | Richtige Technik (Tutorial)", kanal: "Johannes Kwella", dauer: "6:24" }
 },
 {
  "id": "band-pull-apart",
  "name": "Band Pull-Apart",
  "nameEn": "Band Pull-Apart",
  "pattern": "shoulder_isolation",
  "primaryMuscles": [
   "hintere Schulter",
   "oberer Rücken"
  ],
  "secondaryMuscles": [
   "Rhomboiden",
   "Trapez"
  ],
  "equipment": "resistance_band",
  "level": "beginner",
  "mechanics": "isolation",
  "repRange": "15-25",
  "gruppe": "schultern",
  "steps": [
   "Band schulterbreit im Obergriff vor der Brust halten, Arme gestreckt",
   "Schulterblätter zusammenziehen und das Band auf Brusthöhe auseinanderziehen",
   "Ziehen, bis die Arme zur Seite zeigen und das Band die Brust berührt",
   "Langsam zurück vor die Brust"
  ],
  "alias": [
   "Pull Apart",
   "Bandziehen",
   "Face Pull Band",
   "Rear Delt Band"
  ],
  video: { id: "3HecP4NFMB8", titel: "Band pull apart | Richtige Technik & Ausführung", kanal: "POWER ATHLETICS GYM", dauer: "0:44" }
 },
 {
  "id": "pullover-kurzhantel",
  "name": "Pullover (Kurzhantel)",
  "nameEn": "Dumbbell Pullover",
  "pattern": "vertical_pull",
  "primaryMuscles": [
   "Latissimus",
   "Brust"
  ],
  "secondaryMuscles": [
   "Trizeps (langer Kopf)",
   "Rumpf"
  ],
  "equipment": "dumbbell",
  "level": "intermediate",
  "mechanics": "compound",
  "repRange": "8-12",
  "gruppe": "ruecken",
  "steps": [
   "Quer auf der Bank liegen, oberer Rücken liegt auf, die Hantel mit beiden Händen über der Brust halten",
   "Arme fast gestreckt, Rippen unten",
   "Hantel im Bogen hinter den Kopf senken, bis es in Rücken und Brust dehnt",
   "Im Bogen zurück über die Brust ziehen"
  ],
  "alias": [
   "Pullover",
   "Dumbbell Pullover",
   "Kurzhantel Pull Over",
   "Überzug"
  ],
  video: { id: "FT_WwZpppwo", titel: "Kurzhantel Überzüge: Ausführung für Brust und Rücken", kanal: "Crimefood", dauer: "1:21" }
 },
 {
  "id": "aussenrotation-liegend",
  "name": "Außenrotation seitlich liegend (Kurzhantel)",
  "nameEn": "Side Lying External Rotation",
  "pattern": "shoulder_isolation",
  "primaryMuscles": [
   "Rotatorenmanschette"
  ],
  "secondaryMuscles": [
   "hintere Schulter"
  ],
  "equipment": "dumbbell",
  "level": "beginner",
  "mechanics": "isolation",
  "repRange": "12-20",
  "gruppe": "schultern",
  "steps": [
   "Auf die Seite legen, Ellbogen 90 Grad gebeugt am Körper, ein zusammengerolltes Handtuch dazwischen",
   "Leichte Kurzhantel in der oberen Hand, Unterarm liegt vor dem Bauch",
   "Unterarm nach oben drehen, der Ellbogen bleibt am Handtuch",
   "Langsam wieder absenken"
  ],
  "alias": [
   "Side Lying External Rotation",
   "Außenrotation Kurzhantel",
   "Rotatorenmanschette liegend",
   "Schulter Prehab"
  ],
  video: { id: "8vnU5pk5Ur0", titel: "Aussenrotation Kurzhantel im Liegen", kanal: "Daniel Knebel", dauer: "1:14" }
 },
 {
  "id": "y-raise-schraegbank",
  "name": "Y-Raise auf der Schrägbank (Kurzhantel)",
  "nameEn": "Incline Bench Y-Raise",
  "pattern": "shoulder_isolation",
  "primaryMuscles": [
   "Trapez",
   "hintere Schulter"
  ],
  "secondaryMuscles": [
   "Rotatorenmanschette",
   "Rhomboiden"
  ],
  "equipment": "dumbbell",
  "level": "intermediate",
  "mechanics": "isolation",
  "repRange": "10-15",
  "gruppe": "schultern",
  "steps": [
   "Bauch voran auf die Schrägbank legen, Brust am Polster, leichte Kurzhanteln hängen nach unten",
   "Daumen zeigen nach oben",
   "Arme gestreckt in einer Y-Linie schräg nach oben heben",
   "Oben kurz halten, langsam absenken"
  ],
  "alias": [
   "Y Raise",
   "Incline Y Raise",
   "Y-Heben",
   "Unterer Trapez"
  ],
  video: { id: "eO4q3pOAtIk", titel: "Unterer Trapez 2 0", kanal: "andreas helm", dauer: "0:51" }
 },
 {
  "id": "medizinball-rotationswurf",
  "name": "Medizinball Rotationswurf",
  "nameEn": "Rotational Medicine Ball Throw",
  "pattern": "core_rotation",
  "primaryMuscles": [
   "Seitliche Bauchmuskeln",
   "Rumpf"
  ],
  "secondaryMuscles": [
   "Gluteus",
   "Schulter",
   "Beinbeuger"
  ],
  "equipment": "medicine_ball",
  "level": "intermediate",
  "mechanics": "compound",
  "repRange": "4-8",
  "gruppe": "ganzkoerper",
  "steps": [
   "Seitlich zur Wand stehen, Ball in beiden Händen auf Hüfthöhe hinten",
   "Hüfte und Rumpf zur Wand eindrehen und den Ball explosiv aus der Hüfte werfen",
   "Ball prellt von der Wand zurück, Ball mit beiden Händen fangen",
   "Seite wechseln, gleiche Zahl an Würfen"
  ],
  "alias": [
   "Rotational Throw",
   "Seitlicher Medizinballwurf",
   "Rumpfwurf an der Wand",
   "Rotation Med Ball Throw"
  ],
  video: { id: "a9PQrueJeY4", titel: "Wurfkraft - WF02 - Beidarmiger Medizinballwurf aus der Rumpfrotation - seitlich", kanal: "performUP - SG BBM Bietigheim Nachwuchs", dauer: "0:22" }
 },
 {
  "id": "drop-jump",
  "name": "Drop Jump (Tiefsprung)",
  "nameEn": "Drop Jump",
  "pattern": "plyometric",
  "primaryMuscles": [
   "Quadrizeps",
   "Waden"
  ],
  "secondaryMuscles": [
   "Gluteus",
   "Rumpf"
  ],
  "equipment": "bodyweight",
  "level": "advanced",
  "mechanics": "compound",
  "repRange": "3-6",
  "gruppe": "beine",
  "steps": [
   "Auf eine Box von etwa 30 bis 40 Zentimetern stellen",
   "Vorwärts herabsteigen, nicht springen, und mit beiden Füßen gleichzeitig landen",
   "Sofort nach der Landung so hoch wie möglich nach oben springen, möglichst kurze Bodenzeit",
   "Weich landen, zurück auf die Box gehen und neu starten"
  ],
  "alias": [
   "Tiefsprung",
   "Depth Jump",
   "Drop Jump Box",
   "Reaktivsprung"
  ],
  video: { id: "E2hPRRcQ_FQ", titel: "Plyometrisches Training, Teil 3 - Drop jump", kanal: "Functional Training Magazin", dauer: "1:49" }
 },
 {
  "id": "standweitsprung",
  "name": "Standweitsprung",
  "nameEn": "Standing Broad Jump",
  "pattern": "plyometric",
  "primaryMuscles": [
   "Gluteus",
   "Quadrizeps"
  ],
  "secondaryMuscles": [
   "Beinbeuger",
   "Waden",
   "Rumpf"
  ],
  "equipment": "bodyweight",
  "level": "intermediate",
  "mechanics": "compound",
  "repRange": "3-6",
  "gruppe": "beine",
  "steps": [
   "Schulterbreit an einer Linie stehen, Arme nach hinten schwingen, Hüfte zurück",
   "Explosiv Hüfte, Knie und Fußgelenke strecken und die Arme nach vorn schwingen",
   "So weit wie möglich nach vorn springen und mit beiden Füßen gleichzeitig landen",
   "Weich abfedern, Schritt zurück und von vorn beginnen"
  ],
  "alias": [
   "Broad Jump",
   "Weitsprung aus dem Stand",
   "Standing Long Jump"
  ],
  video: { id: "QxYxiJq4Hmg", titel: "Deine perfekte Vorbereitung: Tipps & Tricks für die Zulassungsprüfung | Standweitsprung", kanal: "USI Wien", dauer: "0:38" }
 },
 {
  "id": "seitlicher-ausfallschritt",
  "name": "Seitlicher Ausfallschritt (Cossack Squat)",
  "nameEn": "Lateral Lunge",
  "pattern": "unilateral_legs",
  "primaryMuscles": [
   "Adduktoren",
   "Gluteus"
  ],
  "secondaryMuscles": [
   "Quadrizeps",
   "Beinbeuger"
  ],
  "equipment": "dumbbell",
  "level": "intermediate",
  "mechanics": "compound",
  "repRange": "6-10",
  "gruppe": "beine",
  "steps": [
   "Eine Kurzhantel vor der Brust halten, Füße deutlich breiter als schulterbreit",
   "Das Gewicht auf ein Bein verlagern, Hüfte nach hinten und seitlich senken",
   "Das Standbein bis in die tiefe Hocke beugen, das andere Bein bleibt gestreckt mit der Ferse am Boden",
   "Aus dem Standbein hochdrücken und die Seite wechseln"
  ],
  "alias": [
   "Cossack Squat",
   "Lateral Lunge",
   "Seitausfallschritt",
   "Seitliche Hocke"
  ],
  video: { id: "iOutvI0hCWU", titel: "Side Lunges | Richtige Ausführung der seitlichen Ausfallschritte", kanal: "Matthias von HNL Physiotherapie", dauer: "1:55" }
 },
 {
  "id": "wadenheben-einbeinig",
  "name": "Wadenheben einbeinig (Kurzhantel)",
  "nameEn": "Single Leg Calf Raise",
  "pattern": "calves",
  "primaryMuscles": [
   "Gastrocnemius",
   "Soleus"
  ],
  "secondaryMuscles": [
   "Rumpf"
  ],
  "equipment": "dumbbell",
  "level": "beginner",
  "mechanics": "isolation",
  "repRange": "10-20",
  "gruppe": "beine",
  "steps": [
   "Mit dem Ballen eines Fußes auf eine Stufe oder Hantelscheibe, das andere Bein anwinkeln",
   "Kurzhantel in der gleichen Hand wie das Standbein, mit der anderen Hand abstützen",
   "Ferse tief absenken, bis die Wade dehnt",
   "Hochdrücken auf die Zehenspitze, oben kurz halten"
  ],
  "alias": [
   "Einbeiniges Wadenheben",
   "Single Calf Raise",
   "Wadenheben einbeinig Stufe"
  ],
  video: { id: "lfyTq8ir2us", titel: "Einbeiniges Wadenheben", kanal: "Lumedis Frankfurt", dauer: "1:30" }
 },
 {
  "id": "tibialis-raise",
  "name": "Tibialis Raise",
  "nameEn": "Tibialis Raise",
  "pattern": "calves",
  "primaryMuscles": [
   "Tibialis anterior"
  ],
  "secondaryMuscles": [
   "Waden"
  ],
  "equipment": "bodyweight",
  "level": "beginner",
  "mechanics": "isolation",
  "repRange": "15-30",
  "gruppe": "beine",
  "steps": [
   "Mit dem Rücken an eine Wand lehnen, Füße etwa 40 Zentimeter von der Wand entfernt, Beine gestreckt",
   "Fersen bleiben am Boden, Zehen und Vorfuß so hoch wie möglich ziehen",
   "Oben kurz halten",
   "Langsam wieder senken, ohne die Zehen abzusetzen"
  ],
  "alias": [
   "Schienbeinheben",
   "Tibialis Heber",
   "Fußheber",
   "Tib Raise"
  ],
  video: { id: "gW0fVWA0Uko", titel: "Starke Übung für die Schienbeine: die Tibialis Raises", kanal: "Matthias von HNL Physiotherapie", dauer: "1:26" }
 },
 {
  "id": "kabel-woodchop",
  "name": "Woodchop am Kabel",
  "nameEn": "Cable Woodchop",
  "pattern": "core_rotation",
  "primaryMuscles": [
   "Seitliche Bauchmuskeln",
   "Rumpf"
  ],
  "secondaryMuscles": [
   "Schulter",
   "Gluteus"
  ],
  "equipment": "cable",
  "level": "intermediate",
  "mechanics": "compound",
  "repRange": "10-15",
  "gruppe": "rumpf",
  "steps": [
   "Kabel hoch einstellen, seitlich zum Turm stehen, Griff mit beiden Händen über der Schulter",
   "Arme fast gestreckt, Rumpf anspannen",
   "Griff diagonal vor dem Körper nach unten zur anderen Hüfte ziehen, mit Rumpf und Hüfte drehen",
   "Kontrolliert zurück in die Ausgangsposition"
  ],
  "alias": [
   "Holzhacker",
   "Cable Chop",
   "Kabel Rotation hoch zu tief",
   "Wood Chop"
  ],
  video: { id: "i6zOqP7tAYQ", titel: "Wood Chopper - Anleitung durch Personal Trainer #woodchopper", kanal: "Elite Body", dauer: "1:40" }
 },
 {
  "id": "suitcase-carry",
  "name": "Suitcase Carry",
  "nameEn": "Suitcase Carry",
  "pattern": "carry",
  "primaryMuscles": [
   "Seitliche Bauchmuskeln",
   "Unterarme"
  ],
  "secondaryMuscles": [
   "Trapez",
   "Rumpf",
   "Gluteus medius"
  ],
  "equipment": "dumbbell",
  "level": "beginner",
  "mechanics": "compound",
  "repRange": "20-40m",
  "gruppe": "ganzkoerper",
  "steps": [
   "Eine schwere Kurzhantel in einer Hand seitlich neben dem Körper greifen",
   "Aufrecht stehen, Schultern tief, Rippen unten",
   "Mit festen kleinen Schritten gehen und nicht zur Seite kippen",
   "Nach der Strecke Hand wechseln"
  ],
  "alias": [
   "Koffertragen",
   "Einarmiges Tragen",
   "Unilateral Farmers Walk",
   "Einarm Farmer Walk"
  ],
  video: { id: "W2PSdhNvjK0", titel: "Suitcase Carry - Beste Core Übung? | Tutorial", kanal: "Johannes Kwella", dauer: "4:47" }
 },
 {
  "id": "invertiertes-rudern",
  "name": "Invertiertes Rudern",
  "nameEn": "Inverted Row",
  "pattern": "horizontal_pull",
  "primaryMuscles": [
   "Latissimus",
   "oberer Rücken"
  ],
  "secondaryMuscles": [
   "hintere Schulter",
   "Bizeps",
   "Rumpf"
  ],
  "equipment": "bodyweight",
  "level": "beginner",
  "mechanics": "compound",
  "repRange": "8-15",
  "gruppe": "ruecken",
  "steps": [
   "Stange im Rack oder in der Multipresse etwa auf Hüfthöhe einstellen, darunter auf den Rücken legen. Ohne Rack geht die Kante eines schweren, standfesten Tisches",
   "Stange im Obergriff schulterbreit fassen, Körper als gerade Linie, Fersen am Boden",
   "Brust zur Stange ziehen, Schulterblätter zusammen",
   "Langsam wieder strecken"
  ],
  "alias": [
   "Inverted Row",
   "Australian Pull-up",
   "Körpergewicht Rudern",
   "Rudern liegend unter der Stange",
   "Ringrudern"
  ],
  video: { id: "HYXK9HD38pQ", titel: "MEHR Klimmzüge schaffen | Australian Pullups - Richtig ausführen", kanal: "Björn K.", dauer: "4:34" }
 },
 {
  "id": "reverse-curl-sz",
  "name": "Reverse Curl (SZ-Stange)",
  "nameEn": "EZ Bar Reverse Curl",
  "pattern": "elbow_flexion",
  "primaryMuscles": [
   "Brachialis",
   "Unterarme"
  ],
  "secondaryMuscles": [
   "Bizeps"
  ],
  "equipment": "barbell",
  "level": "beginner",
  "mechanics": "isolation",
  "repRange": "10-15",
  "gruppe": "arme",
  "steps": [
   "SZ-Stange im Obergriff, die Hände auf den schrägen Griffflächen, Arme hängen gestreckt",
   "Ellbogen bleiben am Körper",
   "Stange zur Schulter curlen, Handgelenke bleiben gerade",
   "Langsam wieder senken"
  ],
  "alias": [
   "Reverse Curl",
   "Obergriff Curl",
   "Umgekehrter Curl",
   "Brachioradialis Curl"
  ],
  video: { id: "ic232P5vT-8", titel: "Reverse Curls für dicke Schlauchboot-Arme", kanal: "Muskelmacher", dauer: "2:28" }
 },
 {
  "id": "handgelenkcurl",
  "name": "Handgelenkcurl (Kurzhantel)",
  "nameEn": "Wrist Curl",
  "pattern": "grip",
  "primaryMuscles": [
   "Unterarme"
  ],
  "secondaryMuscles": [],
  "equipment": "dumbbell",
  "level": "beginner",
  "mechanics": "isolation",
  "repRange": "12-20",
  "gruppe": "arme",
  "steps": [
   "Auf der Bank sitzen, Unterarm mit dem Handrücken nach unten auf dem Oberschenkel auflegen, Hand ragt über das Knie",
   "Leichte Kurzhantel im Untergriff halten, Handgelenk nach unten sinken lassen",
   "Hantel mit den Fingern bis zum Handgelenk rollen lassen und wieder aufnehmen",
   "Handgelenk kräftig nach oben beugen und kurz halten"
  ],
  "alias": [
   "Wrist Curl",
   "Unterarmcurl",
   "Unterarm Curls",
   "Unterarm Training"
  ],
  video: { id: "wRZtxmQLKTk", titel: "Unterarm Curls | Unterarme trainieren - Übungen bei Instabilitäten und Schmerzen im Ellenbogen", kanal: "medi SE & Co. KG", dauer: "1:55" }
 },
 {
  "id": "kabel-hueftbeugen",
  "name": "Hüftbeugen stehend am Kabel",
  "nameEn": "Standing Cable Hip Flexion",
  "pattern": "core_flexion",
  "primaryMuscles": [
   "Hüftbeuger"
  ],
  "secondaryMuscles": [
   "Bauch",
   "Quadrizeps"
  ],
  "equipment": "cable",
  "level": "intermediate",
  "mechanics": "isolation",
  "repRange": "10-15",
  "gruppe": "beine",
  "steps": [
   "Fußschlaufe am Fußgelenk, Kabel auf unterster Rolle, Rücken zum Turm, an einer Stange festhalten",
   "Standbein leicht gebeugt, Rumpf aufrecht",
   "Knie nach vorn oben ziehen bis die Hüfte etwa 90 Grad beugt",
   "Kontrolliert zurückführen ohne das Bein abzusetzen"
  ],
  "alias": [
   "Cable Hip Flexion",
   "Kniehebe Kabel",
   "Hüftbeuger Kabel",
   "Standing Knee Raise Cable"
  ],
  video: { id: "tUTjuBLmFqc", titel: "Knieheben am Seilzug, abgestützt", kanal: "Die Gesundmacher", dauer: "0:43" }
 },
 {
  "id": "kabel-pull-through",
  "name": "Pull-through am Kabel",
  "nameEn": "Cable Pull-Through",
  "pattern": "hip_dominant",
  "primaryMuscles": [
   "Gluteus",
   "Beinbeuger"
  ],
  "secondaryMuscles": [
   "Rückenstrecker",
   "Rumpf"
  ],
  "equipment": "cable",
  "level": "beginner",
  "mechanics": "compound",
  "repRange": "10-15",
  "gruppe": "beine",
  "steps": [
   "Mit dem Rücken zum Turm stehen, Seil an der unteren Rolle zwischen den Beinen nach hinten, Seil mit beiden Händen halten",
   "Zwei Schritte vom Turm weg, Knie leicht gebeugt",
   "Hüfte weit nach hinten schieben, Rücken gerade",
   "Hüfte kräftig nach vorn strecken und den Po anspannen"
  ],
  "alias": [
   "Cable Pull Through",
   "Kabel Hüftstrecken",
   "Pull Through Seil",
   "Hip Hinge Kabel"
  ],
  video: { id: "h-MnzIXjRPg", titel: "Cable Pull Through", kanal: "Katharina FitGlam", dauer: "1:01" }
 },
 {
  "id": "hollow-body-hold",
  "name": "Hollow Body Hold",
  "nameEn": "Hollow Body Hold",
  "pattern": "core_anti_extension",
  "primaryMuscles": [
   "Bauch",
   "Hüftbeuger"
  ],
  "secondaryMuscles": [
   "Rumpf"
  ],
  "equipment": "bodyweight",
  "level": "intermediate",
  "mechanics": "isometric",
  "repRange": "20-45s",
  "gruppe": "rumpf",
  "steps": [
   "Auf den Rücken legen, unteren Rücken fest in den Boden drücken",
   "Arme gestreckt hinter den Kopf, Beine gestreckt",
   "Schultern und Beine etwa eine Handbreit vom Boden heben, Körper bildet eine Banane",
   "Position halten und ruhig weiteratmen"
  ],
  "alias": [
   "Hollow Hold",
   "Hohlkörper Halten",
   "Hollow Position",
   "Banane"
  ],
  video: { id: "0rmsQlnCM60", titel: "Hollow Body Hold - isometrische Rumpf-, Core- und Ganzkörperübung", kanal: "Dominik Barkow", dauer: "4:32" }
 },
 {
  "id": "bird-dog",
  "name": "Bird Dog",
  "nameEn": "Bird Dog",
  "pattern": "core_anti_rotation",
  "primaryMuscles": [
   "Rumpf",
   "Rückenstrecker"
  ],
  "secondaryMuscles": [
   "Gluteus",
   "hintere Schulter"
  ],
  "equipment": "bodyweight",
  "level": "beginner",
  "mechanics": "isometric",
  "repRange": "8-12",
  "gruppe": "rumpf",
  "steps": [
   "Im Vierfüßlerstand, Hände unter den Schultern, Knie unter der Hüfte",
   "Rücken neutral, Rumpf fest",
   "Gegenüberliegenden Arm und Bein gleichzeitig strecken, bis sie auf Rückenhöhe sind",
   "Kurz halten, zurückführen und die Seite wechseln"
  ],
  "alias": [
   "Vierfüßler Heben",
   "Birddog",
   "Arm Bein Heben",
   "Quadruped Arm Leg Raise"
  ],
  video: { id: "qh48UejslYQ", titel: "Birddog — tolle Übung für Deinen Rücken", kanal: "Matthias von HNL Physiotherapie", dauer: "1:46" }
 },
 {
  "id": "skater-jump",
  "name": "Skater Jump (seitlicher Sprung)",
  "nameEn": "Skater Jump",
  "pattern": "plyometric",
  "primaryMuscles": [
   "Gluteus medius",
   "Gluteus"
  ],
  "secondaryMuscles": [
   "Quadrizeps",
   "Waden",
   "Adduktoren"
  ],
  "equipment": "bodyweight",
  "level": "intermediate",
  "mechanics": "compound",
  "repRange": "6-10",
  "gruppe": "beine",
  "steps": [
   "Auf einem Bein stehen, leicht gebeugt",
   "Seitlich so weit wie möglich auf das andere Bein springen",
   "Weich landen, Knie und Hüfte beugen und die Landung 1 Sekunde halten",
   "Zurück zur Gegenseite springen"
  ],
  "alias": [
   "Seitlicher Sprung",
   "Lateral Bound",
   "Schlittschuhsprung",
   "Skaters"
  ],
  video: { id: "oRy3ytV4NwY", titel: "Lateral Skater Jumps – Reaktivkraft & Richtungswechsel trainieren", kanal: "My Private Gym", dauer: "0:58" }
 },
 {
  "id": "beinbeugen-gleiter",
  "name": "Beinbeugen mit Gleitern",
  "nameEn": "Slider Leg Curl",
  "pattern": "knee_flexion",
  "primaryMuscles": [
   "Beinbeuger",
   "Gluteus"
  ],
  "secondaryMuscles": [
   "Rückenstrecker",
   "Rumpf"
  ],
  "equipment": "bodyweight",
  "level": "intermediate",
  "mechanics": "compound",
  "repRange": "6-12",
  "gruppe": "beine",
  "steps": [
   "Auf den Rücken legen, Fersen auf Gleitern oder Handtüchern auf glattem Boden, Hüfte hochdrücken",
   "Körper bildet eine Linie von Schulter zu Knie",
   "Fersen langsam nach vorn gleiten lassen und die Beine strecken",
   "Fersen mit den Beinbeugern wieder heranziehen"
  ],
  "alias": [
   "Slider Leg Curl",
   "Hamstring Slides",
   "Gleiter Beinbeuger",
   "Handtuch Beinbeuger"
  ],
  video: { id: "iIWMg5E4jJg", titel: "Fitness Update - Beinbeuger Training Übung - Sliding Curls Homeworkout", kanal: "Peter Burianek", dauer: "3:54" }
 },
 {
  "id": "schlitten-schieben",
  "name": "Schlitten schieben",
  "nameEn": "Sled Push",
  "pattern": "carry",
  "primaryMuscles": [
   "Quadrizeps",
   "Gluteus"
  ],
  "secondaryMuscles": [
   "Waden",
   "Rumpf",
   "Schulter"
  ],
  "equipment": "sled",
  "level": "beginner",
  "mechanics": "compound",
  "repRange": "10-30m",
  "gruppe": "ganzkoerper",
  "steps": [
   "Hände hoch an die Griffe des beladenen Schlittens, Arme gestreckt, Körper in einer schrägen Linie",
   "Aus dem Stand kräftig mit den Beinen losdrücken",
   "Mit kurzen, schnellen Schritten schieben, der Rücken bleibt gerade",
   "Nach der Strecke abbremsen und kontrolliert anhalten"
  ],
  "alias": [
   "HYROX",
   "Sled Push",
   "Prowler Push",
   "Schlittenschieben",
   "Prowler"
  ],
  video: { id: "gnk3OzSeMeU", titel: "Hyrox Disziplin #2 - SLED PUSH", kanal: "LukeFitHyrox", dauer: "13:16" }
 },
 {
  "id": "kniebeugesprung",
  "name": "Kniebeugesprung",
  "nameEn": "Jump Squat",
  "pattern": "plyometric",
  "primaryMuscles": [
   "Quadrizeps",
   "Gluteus"
  ],
  "secondaryMuscles": [
   "Waden",
   "Rumpf"
  ],
  "equipment": "bodyweight",
  "level": "intermediate",
  "mechanics": "compound",
  "repRange": "4-8",
  "gruppe": "beine",
  "steps": [
   "Schulterbreit stehen, Hände vor der Brust oder hinter dem Kopf",
   "Zügig in eine halbe Kniebeuge, Rücken gerade",
   "Mit voller Kraft nach oben springen, Füße strecken",
   "Weich über die Zehen und die Fersen landen und gleich abfedern"
  ],
  "alias": [
   "Jump Squat",
   "Sprungkniebeuge",
   "Squat Jump",
   "Kniebeuge mit Sprung"
  ],
  video: { id: "wrshXD7e0iw", titel: "How to: Jump Squats richtig ausführen", kanal: "Akademie für Sport und Gesundheit", dauer: "1:39" }
 },
 {
  "id": "brustpresse-liegend-maschine",
  "name": "Brustpresse liegend (Maschine)",
  "nameEn": "Lying Chest Press Machine",
  "pattern": "horizontal_push",
  "primaryMuscles": [
   "Brust"
  ],
  "secondaryMuscles": [
   "Trizeps",
   "vordere Schulter"
  ],
  "equipment": "machine",
  "level": "beginner",
  "mechanics": "compound",
  "repRange": "8-12",
  "steps": [
   "Flach auf die Bank legen, die Griffe auf Höhe der unteren Brust, Füße fest am Boden",
   "Schulterblätter nach hinten unten ziehen, Handgelenke gerade",
   "Griffe nach oben drücken, ohne die Ellbogen ganz durchzustrecken",
   "Kontrolliert absenken, bis die Brust gedehnt ist"
  ],
  "gruppe": "brust",
  "video": {
   "id": "T66YINQ7rKE",
   "titel": "Brustpresse liegend (Nr. 14)",
   "kanal": "balance Flensburg",
   "dauer": ""
  },
  "alias": [
   "Bankdrücken Maschine liegend",
   "Liegende Brustpresse",
   "Bankdrückmaschine",
   "Lying Chest Press"
  ]
 },
 {
  "id": "dip-maschine",
  "name": "Dip Maschine",
  "nameEn": "Seated Dip Machine",
  "pattern": "horizontal_push",
  "primaryMuscles": [
   "Trizeps",
   "Brust"
  ],
  "secondaryMuscles": [
   "vordere Schulter"
  ],
  "equipment": "machine",
  "level": "beginner",
  "mechanics": "compound",
  "repRange": "8-12",
  "steps": [
   "Sitz so einstellen, dass die Ellbogen in der Startposition etwa 90 Grad gebeugt sind",
   "Je nach Gerät Brust oder Rücken ans Polster, Schultern tief, Griffe eng neben der Hüfte fassen",
   "Griffe nach unten drücken, bis die Arme fast gestreckt sind",
   "Langsam zurück, bis die Ellbogen wieder etwa 90 Grad erreichen"
  ],
  "gruppe": "brust",
  "video": {
   "id": "6PHqsZa6_Z4",
   "titel": "Die richtige Haltung der Schultern an der Dipmaschine - Technikcheck",
   "kanal": "Power & Fitness",
   "dauer": ""
  },
  "alias": [
   "Dipmaschine",
   "Dips Maschine",
   "Dips an der Maschine",
   "Seated Dip"
  ]
 },
 {
  "id": "latzug-einarmig",
  "name": "Einarmiger Latzug sitzend",
  "nameEn": "Single Arm Lat Pulldown",
  "pattern": "vertical_pull",
  "primaryMuscles": [
   "Latissimus"
  ],
  "secondaryMuscles": [
   "Bizeps",
   "mittlerer Rücken"
  ],
  "equipment": "cable",
  "level": "beginner",
  "mechanics": "compound",
  "repRange": "8-12 je Arm",
  "steps": [
   "Einzelgriff an die obere Rolle, Oberschenkel unter das Polster klemmen",
   "Arm lang nach oben strecken, die Schulter zuerst nach unten ziehen",
   "Ellbogen neben dem Körper Richtung Hüfte ziehen",
   "Langsam lang werden lassen, nach dem Satz Seite wechseln"
  ],
  "gruppe": "ruecken",
  "video": {
   "id": "M9xUoJYtXtc",
   "titel": "Exercise Tutorial: Single-Arm Lat Pull-Down",
   "kanal": "Ben Yanes",
   "dauer": "1:30"
  },
  "alias": [
   "Einarmiges Latziehen von oben",
   "Einarmiges Latziehen am Kabelzug",
   "Latzug einarmig",
   "Einarmiges Latziehen sitzend"
  ],
  "nurWahl": true
 },
 {
  "id": "trizeps-kickback-kabel",
  "name": "Trizeps Kickback am Kabel",
  "nameEn": "Cable Triceps Kickback",
  "pattern": "elbow_extension",
  "primaryMuscles": [
   "Trizeps"
  ],
  "secondaryMuscles": [
   "hintere Schulter"
  ],
  "equipment": "cable",
  "level": "beginner",
  "mechanics": "isolation",
  "repRange": "12-15",
  "steps": [
   "Rolle unten, Oberkörper vorbeugen, Rücken gerade",
   "Oberarm am Körper anlegen, Ellbogen etwa 90 Grad",
   "Unterarm nach hinten strecken, bis der Arm gerade ist",
   "Kurz halten und langsam zurück, nach dem Satz Seite wechseln"
  ],
  "gruppe": "arme",
  "video": {
   "id": "Rmi70NbBv24",
   "titel": "How to PROPERLY Do Cable Tricep Kickbacks (STOP Doing This!)",
   "kanal": "Colossus Fitness",
   "dauer": "1:12"
  },
  "alias": [
   "Trizeps Kickbacks Kabelzug",
   "Triceps Kickback"
  ],
  "nurWahl": true
 },
 {
  "id": "trizeps-kickback-kurzhantel",
  "name": "Trizeps Kickback mit Kurzhantel",
  "nameEn": "Dumbbell Triceps Kickback",
  "pattern": "elbow_extension",
  "primaryMuscles": [
   "Trizeps"
  ],
  "secondaryMuscles": [
   "hintere Schulter"
  ],
  "equipment": "dumbbell",
  "level": "beginner",
  "mechanics": "isolation",
  "repRange": "12-15",
  "steps": [
   "Eine Hand und ein Knie auf der Bank abstützen, Rücken gerade",
   "Oberarm am Körper anlegen, Ellbogen etwa 90 Grad",
   "Hantel nach hinten strecken, bis der Arm gerade ist",
   "Kurz halten und langsam zurück"
  ],
  "gruppe": "arme",
  "video": {
   "id": "6SS6K3lAwZ8",
   "titel": "How To: Tricep Kickback (Dumbbell)",
   "kanal": "ScottHermanFitness",
   "dauer": "1:30"
  },
  "alias": [
   "Triceps Kickback Kurzhantel",
   "Trizeps Kickbacks"
  ],
  "nurWahl": true
 },
 {
  "id": "step-up-langhantel",
  "name": "Step-up mit Langhantel",
  "nameEn": "Barbell Step-Up",
  "pattern": "unilateral_legs",
  "primaryMuscles": [
   "Quadrizeps",
   "Gluteus"
  ],
  "secondaryMuscles": [
   "Beinbeuger",
   "Rumpf"
  ],
  "equipment": "barbell",
  "level": "advanced",
  "mechanics": "compound",
  "repRange": "6-10 je Bein",
  "steps": [
   "Langhantel auf dem oberen Rücken, stabile Box auf Höhe unter dem Knie",
   "Ganzen Fuß auf die Box stellen",
   "Mit dem oberen Bein hochdrücken, bis das Bein gestreckt ist",
   "Langsam absteigen, nach dem Satz Bein wechseln"
  ],
  "gruppe": "beine",
  "video": {
   "id": "ngyKpIqdr9c",
   "titel": "Barbell Step-up (Exercise Library)",
   "kanal": "Horton Barbell",
   "dauer": "1:01"
  },
  "alias": [
   "Step Ups Langhantel",
   "Aufsteiger Langhantel"
  ],
  "nurWahl": true
 },
 {
  "id": "step-up-seitlich",
  "name": "Seitlicher Step-up",
  "nameEn": "Lateral Step-Up",
  "pattern": "unilateral_legs",
  "primaryMuscles": [
   "Quadrizeps",
   "Gluteus medius"
  ],
  "secondaryMuscles": [
   "Gluteus",
   "Adduktoren"
  ],
  "equipment": "bodyweight",
  "level": "beginner",
  "mechanics": "compound",
  "repRange": "8-12 je Bein",
  "steps": [
   "Seitlich neben eine Box oder Treppenstufe stellen, den nahen Fuß ganz auflegen",
   "Gewicht auf das obere Bein bringen, Hüfte gerade",
   "Hochdrücken, bis das Bein gestreckt ist",
   "Langsam absenken, bis der freie Fuß den Boden berührt"
  ],
  "gruppe": "beine",
  "video": {
   "id": "BauxalC-ksI",
   "titel": "Lateral Step Up",
   "kanal": "Momentum Physical Therapy and Performance Training",
   "dauer": "2:26"
  },
  "alias": [
   "Lateral Step Ups",
   "Step Ups seitlich"
  ],
  "nurWahl": true
 },
 {
  "id": "step-up-knieheben",
  "name": "Step-up mit Knieheben",
  "nameEn": "Step-Up with Knee Drive",
  "pattern": "unilateral_legs",
  "primaryMuscles": [
   "Quadrizeps",
   "Gluteus"
  ],
  "secondaryMuscles": [
   "Hüftbeuger",
   "Rumpf"
  ],
  "equipment": "bodyweight",
  "level": "beginner",
  "mechanics": "compound",
  "repRange": "8-12 je Bein",
  "steps": [
   "Ganzen Fuß auf eine Box oder Treppenstufe stellen, Oberkörper aufrecht",
   "Hochdrücken und das freie Knie auf Hüfthöhe ziehen",
   "Oben kurz stabil stehen",
   "Langsam mit dem freien Bein wieder absteigen"
  ],
  "gruppe": "beine",
  "video": {
   "id": "PemRK2kC_w8",
   "titel": "Step Up and Knee Drive Tutorial - Proper Form and Technique",
   "kanal": "Runna",
   "dauer": "0:45"
  },
  "alias": [
   "Step Up Knee Drive",
   "Step Ups ohne Gewicht"
  ],
  "nurWahl": true
 },
 {
  "id": "step-up-multipresse",
  "name": "Step-up in der Multipresse",
  "nameEn": "Smith Machine Step-Up",
  "pattern": "unilateral_legs",
  "primaryMuscles": [
   "Quadrizeps",
   "Gluteus"
  ],
  "secondaryMuscles": [
   "Beinbeuger"
  ],
  "equipment": "smith_machine",
  "level": "intermediate",
  "mechanics": "compound",
  "repRange": "8-12 je Bein",
  "steps": [
   "Box unter die Schiene stellen, Stange auf dem oberen Rücken",
   "Ganzen Fuß auf die Box, Knie über dem Fuß",
   "Hochdrücken, bis das obere Bein gestreckt ist",
   "Langsam absteigen, nach dem Satz Bein wechseln"
  ],
  "gruppe": "beine",
  "video": {
   "id": "qYFlvmFu2wE",
   "titel": "Smith Machine Step Up",
   "kanal": "Steam Training Fitness",
   "dauer": "0:26"
  },
  "alias": [
   "Step Ups Multipresse",
   "Smith Machine Step Ups"
  ],
  "nurWahl": true
 },
 {
  "id": "burpees",
  "name": "Burpees",
  "nameEn": "Burpee",
  "pattern": "plyometric",
  "primaryMuscles": [
   "Ganzkörper"
  ],
  "secondaryMuscles": [
   "Brust",
   "Quadrizeps",
   "Rumpf"
  ],
  "equipment": "bodyweight",
  "level": "intermediate",
  "mechanics": "compound",
  "repRange": "8-15",
  "steps": [
   "Aus dem Stand in die Hocke, Hände auf den Boden",
   "Füße nach hinten springen, Brust kontrolliert zum Boden",
   "Hochdrücken und die Füße zu den Händen springen",
   "Aufrichten und mit den Armen über dem Kopf abspringen"
  ],
  "gruppe": "ganzkoerper",
  "video": {
   "id": "RqyxG8OZsCg",
   "titel": "Burpees lernen mit Erik Jäger | Bodyweight-Übungen | FITBOOK",
   "kanal": "FITBOOK",
   "dauer": "1:33"
  },
  "alias": [
   "Burpee",
   "Liegestützsprung"
  ],
  "nurWahl": true
 },
 {
  "id": "burpee-weitsprung",
  "name": "Burpee Broad Jump",
  "nameEn": "Burpee Broad Jump",
  "pattern": "plyometric",
  "primaryMuscles": [
   "Ganzkörper"
  ],
  "secondaryMuscles": [
   "Brust",
   "Quadrizeps",
   "Gluteus"
  ],
  "equipment": "bodyweight",
  "level": "intermediate",
  "mechanics": "compound",
  "repRange": "20-80m",
  "steps": [
   "Hände nah vor den Füßen aufsetzen, Füße nach hinten",
   "Brust auf den Boden ablegen",
   "Füße nach vorn zu den Händen bringen",
   "Beidbeinig nach vorn springen, weich landen und direkt weiter"
  ],
  "gruppe": "ganzkoerper",
  "video": {
   "id": "UTO-GzRXF-Q",
   "titel": "Get The CORRECT Burpee Broad Jump Form for HYROX / Top Pro Tips",
   "kanal": "Wolverson Fitness",
   "dauer": "1:19"
  },
  "alias": [
   "HYROX",
   "Burpee Weitsprung",
   "Burpee Broad Jumps"
  ],
  "nurWahl": true
 },
 {
  "id": "battle-rope",
  "name": "Battle Rope Wellen",
  "nameEn": "Battle Rope Waves",
  "pattern": "conditioning",
  "primaryMuscles": [
   "Schulter",
   "Rumpf"
  ],
  "secondaryMuscles": [
   "Unterarme",
   "oberer Rücken",
   "Quadrizeps"
  ],
  "equipment": "rope",
  "level": "beginner",
  "mechanics": "compound",
  "repRange": "20-40s",
  "steps": [
   "Seilenden greifen, Knie leicht gebeugt, Rücken gerade",
   "Arme abwechselnd schnell heben und senken",
   "Wellen bis zum Anker laufen lassen",
   "Rumpf fest halten und gleichmäßig atmen"
  ],
  "gruppe": "ganzkoerper",
  "video": {
   "id": "w-pmdlakDOE",
   "titel": "How to PROPERLY Use The Battle Ropes (FIX THIS NOW!)",
   "kanal": "Colossus Fitness",
   "dauer": "2:12"
  },
  "alias": [
   "Battle Ropes",
   "Battle Rope",
   "Seilwellen"
  ],
  "nurWahl": true
 },
 {
  "id": "battle-rope-slams",
  "name": "Battle Rope Slams",
  "nameEn": "Battle Rope Slams",
  "pattern": "conditioning",
  "primaryMuscles": [
   "Schulter",
   "Latissimus"
  ],
  "secondaryMuscles": [
   "Rumpf",
   "Quadrizeps"
  ],
  "equipment": "rope",
  "level": "intermediate",
  "mechanics": "compound",
  "repRange": "20-40s",
  "steps": [
   "Seilenden greifen, hüftbreit stehen, Knie gebeugt",
   "Beide Arme gleichzeitig über den Kopf heben",
   "Seile kraftvoll auf den Boden schlagen und in die Hüfte sinken",
   "Sofort wieder aufrichten und wiederholen"
  ],
  "gruppe": "ganzkoerper",
  "video": {
   "quelle": "suche",
   "id": "Battle Rope Slams",
   "kanal": "Suche auf YouTube"
  },
  "alias": [
   "Battle Ropes Slam",
   "Battle Rope beidarmig"
  ],
  "nurWahl": true
 },
 {
  "id": "ski-ergometer",
  "name": "SkiErg",
  "nameEn": "SkiErg",
  "pattern": "conditioning",
  "primaryMuscles": [
   "Latissimus",
   "Trizeps"
  ],
  "secondaryMuscles": [
   "Bauch",
   "Schulter",
   "Gluteus"
  ],
  "equipment": "cardio",
  "level": "beginner",
  "mechanics": "compound",
  "repRange": "500-1000m",
  "steps": [
   "Hüftbreit stehen, Griffe über Kopfhöhe fassen",
   "Bauch anspannen und die Hüfte nach hinten beugen",
   "Griffe mit fast gestreckten Armen bis neben die Oberschenkel ziehen",
   "Aufrichten und die Arme wieder nach oben führen"
  ],
  "gruppe": "ganzkoerper",
  "video": {
   "id": "B0lIgT5PHc8",
   "titel": "SkiErgTechnique | Learn How to Use the SkiErg | Concept2",
   "kanal": "concept2usa",
   "dauer": "1:37"
  },
  "alias": [
   "HYROX",
   "Ski Ergometer",
   "Ski Erg",
   "Skiergometer"
  ],
  "nurWahl": true
 },
 {
  "id": "ruder-ergometer",
  "name": "Ruderergometer",
  "nameEn": "Rowing Machine",
  "pattern": "conditioning",
  "primaryMuscles": [
   "Quadrizeps",
   "Latissimus"
  ],
  "secondaryMuscles": [
   "Gluteus",
   "Beinbeuger",
   "oberer Rücken",
   "Bizeps"
  ],
  "equipment": "cardio",
  "level": "beginner",
  "mechanics": "compound",
  "repRange": "500-1000m",
  "steps": [
   "Füße festschnallen, Arme lang, Schienbeine senkrecht",
   "Zuerst mit den Beinen drücken",
   "Dann den Oberkörper leicht zurücklehnen und den Griff zum unteren Rippenbogen ziehen",
   "Zurück in umgekehrter Folge: Arme, Oberkörper, Beine"
  ],
  "gruppe": "ganzkoerper",
  "video": {
   "id": "GV5158xPxt8",
   "titel": "Concept2 - So ruderst Du richtig - Einstieg in das Rudertraining",
   "kanal": "Concept2 Deutschland",
   "dauer": "7:16"
  },
  "alias": [
   "HYROX",
   "Rowing",
   "Rudergerät",
   "Rudermaschine Cardio",
   "RowErg"
  ],
  "nurWahl": true
 },
 {
  "id": "schlitten-ziehen",
  "name": "Schlitten ziehen",
  "nameEn": "Sled Pull",
  "pattern": "carry",
  "primaryMuscles": [
   "Latissimus",
   "oberer Rücken"
  ],
  "secondaryMuscles": [
   "Bizeps",
   "Gluteus",
   "Beinbeuger",
   "Unterarme"
  ],
  "equipment": "sled",
  "level": "intermediate",
  "mechanics": "compound",
  "repRange": "10-50m",
  "steps": [
   "Seil fassen, Arme lang, Hüfte tief und Gewicht nach hinten",
   "Mit dem Körpergewicht und kleinen Schritten rückwärts ziehen",
   "Nachgreifen, ohne dass das Seil locker wird",
   "Rücken gerade halten, bis der Schlitten ankommt"
  ],
  "gruppe": "ganzkoerper",
  "video": {
   "id": "K2FhsenkS3U",
   "titel": "How to MASTER Sled Pulls for HYROX / Top Pro Tips",
   "kanal": "Wolverson Fitness",
   "dauer": "1:25"
  },
  "alias": [
   "HYROX",
   "Sled Pull",
   "Schlittenziehen"
  ],
  "nurWahl": true
 },
 {
  "id": "sandsack-ausfallschritt",
  "name": "Sandsack Ausfallschritte",
  "nameEn": "Sandbag Walking Lunge",
  "pattern": "unilateral_legs",
  "primaryMuscles": [
   "Quadrizeps",
   "Gluteus"
  ],
  "secondaryMuscles": [
   "Beinbeuger",
   "Rumpf"
  ],
  "equipment": "sandbag",
  "level": "intermediate",
  "mechanics": "compound",
  "repRange": "20-100m",
  "steps": [
   "Sandsack quer auf den oberen Rücken legen und festhalten",
   "Einen großen Schritt nach vorn machen",
   "Absenken, bis das hintere Knie den Boden leicht berührt",
   "Hochdrücken und direkt in den nächsten Schritt gehen"
  ],
  "gruppe": "ganzkoerper",
  "video": {
   "id": "AVSKV8A6BtI",
   "titel": "Hyrox Sandbag Lunges Tutorial 2026",
   "kanal": "Jacob Price Hyrox Performance Coach",
   "dauer": "4:28"
  },
  "alias": [
   "HYROX",
   "Sandbag Lunges",
   "Sandsack Lunges"
  ],
  "nurWahl": true
 },
 {
  "id": "wall-balls",
  "name": "Wall Balls",
  "nameEn": "Wall Ball Shot",
  "pattern": "plyometric",
  "primaryMuscles": [
   "Quadrizeps",
   "Gluteus"
  ],
  "secondaryMuscles": [
   "Schulter",
   "Trizeps",
   "Rumpf"
  ],
  "equipment": "medicine_ball",
  "level": "intermediate",
  "mechanics": "compound",
  "repRange": "10-25",
  "steps": [
   "Ball vor der Brust halten, etwa eine Armlänge vor der Wand stehen",
   "In die tiefe Kniebeuge gehen",
   "Explosiv aufstehen und den Ball ans Ziel werfen",
   "Ball weich fangen und direkt in die nächste Kniebeuge"
  ],
  "gruppe": "ganzkoerper",
  "video": {
   "id": "bm7QLEOx26c",
   "titel": "HYROX Wall Ball Top Tips W/ George Edwards",
   "kanal": "Wolverson Fitness",
   "dauer": "1:20"
  },
  "alias": [
   "HYROX",
   "Wall Ball",
   "Medizinball Wandwurf"
  ],
  "nurWahl": true
 },
 {
  "id": "schulterdruecken-maschine",
  "name": "Schulterdrücken an der Maschine",
  "nameEn": "Machine Shoulder Press",
  "pattern": "vertical_push",
  "primaryMuscles": [
   "vordere Schulter"
  ],
  "secondaryMuscles": [
   "seitliche Schulter",
   "Trizeps"
  ],
  "equipment": "machine",
  "level": "beginner",
  "mechanics": "compound",
  "repRange": "8-12",
  "steps": [
   "Sitz so einstellen, dass die Griffe auf Schulterhöhe sind",
   "Rücken und Kopf ans Polster, Füße fest am Boden",
   "Griffe nach oben drücken, bis die Arme fast gestreckt sind",
   "Langsam zurück bis auf Schulterhöhe"
  ],
  "gruppe": "schultern",
  "video": {
   "id": "3b3xodJR75U",
   "titel": "Schulterpresse - Schulterdrücken an der Maschine | Tutorial | Kernfit",
   "kanal": "Kern-Fit",
   "dauer": "5:34"
  },
  "alias": [
   "Schulterpresse",
   "Schulterpresse Maschine",
   "Shoulder Press Maschine"
  ],
  "nurWahl": true
 },
 {
  "id": "seitheben-maschine",
  "name": "Seitheben an der Maschine",
  "nameEn": "Machine Lateral Raise",
  "pattern": "shoulder_isolation",
  "primaryMuscles": [
   "seitliche Schulter"
  ],
  "secondaryMuscles": [
   "Trapez"
  ],
  "equipment": "machine",
  "level": "beginner",
  "mechanics": "isolation",
  "repRange": "12-20",
  "steps": [
   "Sitz so einstellen, dass die Schultern auf Höhe der Drehachse sind",
   "Arme an die Polster legen, Schultern tief",
   "Arme seitlich bis auf Schulterhöhe heben",
   "Langsam absenken, ohne das Gewicht abzulegen"
  ],
  "gruppe": "schultern",
  "video": {
   "id": "N7iyBxXATpo",
   "titel": "How To: Lateral Raise Machine",
   "kanal": "Fitness Lab",
   "dauer": "1:15"
  },
  "alias": [
   "Seithebemaschine",
   "Lateral Raise Maschine"
  ],
  "nurWahl": true
 },
 {
  "id": "rudern-kabel-einarmig",
  "name": "Einarmiges Rudern am Kabel",
  "nameEn": "Single Arm Cable Row",
  "pattern": "horizontal_pull",
  "primaryMuscles": [
   "Latissimus",
   "oberer Rücken"
  ],
  "secondaryMuscles": [
   "Bizeps",
   "hintere Schulter",
   "Rumpf"
  ],
  "equipment": "cable",
  "level": "beginner",
  "mechanics": "compound",
  "repRange": "8-12 je Arm",
  "steps": [
   "Einzelgriff auf Bauchhöhe, stabil sitzen oder im Ausfallschritt stehen",
   "Arm lang lassen, die Schulter nach vorn gleiten lassen",
   "Ellbogen dicht am Körper nach hinten ziehen",
   "Langsam zurück, nach dem Satz Seite wechseln"
  ],
  "gruppe": "ruecken",
  "video": {
   "id": "_z5NMUxkxxw",
   "titel": "Standing Single Arm Cable Row - The Proper Lift - BPI Sports",
   "kanal": "BPI Sports",
   "dauer": "1:32"
  },
  "alias": [
   "Kabelrudern einarmig",
   "Single Arm Cable Row"
  ],
  "nurWahl": true
 },
 {
  "id": "beinpresse-einbeinig",
  "name": "Einbeinige Beinpresse",
  "nameEn": "Single Leg Press",
  "pattern": "knee_dominant",
  "primaryMuscles": [
   "Quadrizeps"
  ],
  "secondaryMuscles": [
   "Gluteus",
   "Beinbeuger"
  ],
  "equipment": "machine",
  "level": "intermediate",
  "mechanics": "compound",
  "repRange": "8-12 je Bein",
  "steps": [
   "Einen Fuß mittig auf die Platte, der andere bleibt daneben",
   "Rücken und Becken fest ins Polster",
   "Absenken, bis das Knie etwa 90 Grad gebeugt ist",
   "Hochdrücken, ohne das Knie durchzustrecken"
  ],
  "gruppe": "beine",
  "video": {
   "id": "BsOg0iBKs6A",
   "titel": "Exercise Tutorial - Single leg press (glute bias)",
   "kanal": "josh cowan",
   "dauer": "0:33"
  },
  "alias": [
   "Beinpresse einbeinig",
   "Single Leg Press"
  ],
  "nurWahl": true
 },
 {
  "id": "kniebeuge-guertel",
  "name": "Belt Squat",
  "nameEn": "Belt Squat",
  "pattern": "knee_dominant",
  "primaryMuscles": [
   "Quadrizeps",
   "Gluteus"
  ],
  "secondaryMuscles": [
   "Adduktoren"
  ],
  "equipment": "machine",
  "level": "intermediate",
  "mechanics": "compound",
  "repRange": "8-15",
  "steps": [
   "Gürtel um das Becken legen und einhängen",
   "Schulterbreit stehen, Oberkörper aufrecht",
   "In die tiefe Kniebeuge gehen",
   "Aus dem ganzen Fuß hochdrücken"
  ],
  "gruppe": "beine",
  "video": {
   "id": "NLTbFwW6wPg",
   "titel": "Belt Squat Form Mistakes Destroying Your Gains",
   "kanal": "Joey Thurman",
   "dauer": "2:02"
  },
  "alias": [
   "Gürtelkniebeuge",
   "Belt Squat Maschine"
  ],
  "nurWahl": true
 },
 {
  "id": "wadenheben-beinpresse",
  "name": "Wadenheben an der Beinpresse",
  "nameEn": "Leg Press Calf Raise",
  "pattern": "calves",
  "primaryMuscles": [
   "Gastrocnemius"
  ],
  "secondaryMuscles": [
   "Soleus"
  ],
  "equipment": "machine",
  "level": "beginner",
  "mechanics": "isolation",
  "repRange": "12-20",
  "steps": [
   "Fußballen an die untere Kante der Platte, Fersen frei",
   "Beine fast gestreckt, Sicherung bleibt eingehängt",
   "Platte mit den Fußballen wegdrücken",
   "Langsam zurück, bis die Wade gedehnt ist"
  ],
  "gruppe": "beine",
  "video": {
   "id": "PYZY00hI43w",
   "titel": "How to PROPERLY Calf Raise on The Leg Press Machine (FIX THIS!)",
   "kanal": "Colossus Fitness",
   "dauer": "1:51"
  },
  "alias": [
   "Wadendrücken Beinpresse",
   "Calf Press"
  ],
  "nurWahl": true
 },
 {
  "id": "ausfallschritt-gehend",
  "name": "Ausfallschritte im Gehen",
  "nameEn": "Walking Lunge",
  "pattern": "unilateral_legs",
  "primaryMuscles": [
   "Quadrizeps",
   "Gluteus"
  ],
  "secondaryMuscles": [
   "Beinbeuger",
   "Rumpf"
  ],
  "equipment": "dumbbell",
  "level": "intermediate",
  "mechanics": "compound",
  "repRange": "10-20",
  "steps": [
   "Hanteln seitlich halten, aufrecht stehen",
   "Großen Schritt nach vorn, hinteres Knie Richtung Boden",
   "Mit dem vorderen Bein hochdrücken",
   "Das hintere Bein direkt in den nächsten Schritt führen"
  ],
  "gruppe": "beine",
  "video": {
   "id": "F9LdJtsb_38",
   "titel": "Die beste Ausführung für Walking Lunges für maximale Ergebnisse",
   "kanal": "OcraMed Health",
   "dauer": "3:45"
  },
  "alias": [
   "Walking Lunges",
   "Gehende Ausfallschritte"
  ],
  "nurWahl": true
 },
 {
  "id": "hip-thrust-maschine",
  "name": "Hip Thrust an der Maschine",
  "nameEn": "Hip Thrust Machine",
  "pattern": "hip_dominant",
  "primaryMuscles": [
   "Gluteus"
  ],
  "secondaryMuscles": [
   "Beinbeuger"
  ],
  "equipment": "machine",
  "level": "beginner",
  "mechanics": "compound",
  "repRange": "8-12",
  "steps": [
   "Rücken ans Polster, Gurt oder Polster auf das Becken",
   "Füße hüftbreit, Schienbeine oben senkrecht",
   "Becken hochdrücken, bis Knie, Hüfte und Schulter eine Linie bilden",
   "Oben kurz halten und langsam absenken"
  ],
  "gruppe": "beine",
  "video": {
   "id": "tztHvSLdXLA",
   "titel": "How to PROPERLY Machine Hip Thrust (FIX YOUR FORM NOW)",
   "kanal": "Colossus Fitness",
   "dauer": "3:12"
  },
  "alias": [
   "Hip Thrust Maschine",
   "Glute Bridge Maschine",
   "Gesäßmaschine"
  ],
  "nurWahl": true
 },
 {
  "id": "glute-ham-raise",
  "name": "Glute Ham Raise",
  "nameEn": "Glute Ham Raise",
  "pattern": "knee_flexion",
  "primaryMuscles": [
   "Beinbeuger"
  ],
  "secondaryMuscles": [
   "Gluteus",
   "Rückenstrecker"
  ],
  "equipment": "machine",
  "level": "advanced",
  "mechanics": "compound",
  "repRange": "5-10",
  "steps": [
   "Füße im Gerät fixieren, Knie knapp hinter dem Polster",
   "Körper von Knie bis Kopf gerade halten",
   "Langsam nach vorn ablassen",
   "Mit den Beinbeugern wieder hochziehen"
  ],
  "gruppe": "beine",
  "video": {
   "id": "RtwVVDS3vAM",
   "titel": "How to Do Glute-Ham Raises",
   "kanal": "Testosterone Nation",
   "dauer": "2:32"
  },
  "alias": [
   "GHD Raise",
   "GHR"
  ],
  "nurWahl": true
 },
 {
  "id": "sissy-squat",
  "name": "Sissy Squat",
  "nameEn": "Sissy Squat",
  "pattern": "knee_dominant",
  "primaryMuscles": [
   "Quadrizeps"
  ],
  "secondaryMuscles": [
   "Rumpf"
  ],
  "equipment": "bodyweight",
  "level": "advanced",
  "mechanics": "isolation",
  "repRange": "8-15",
  "steps": [
   "Hüftbreit stehen, an einem festen Gestell festhalten",
   "Auf die Ballen gehen, Knie nach vorn schieben",
   "Körper gerade nach hinten lehnen und absenken",
   "Aus den Oberschenkeln wieder hochdrücken"
  ],
  "gruppe": "beine",
  "video": {
   "id": "DOxGMy258rM",
   "titel": "Sissy Squat Correct Form | Gareth Sapstead",
   "kanal": "Mirafit®",
   "dauer": "2:59"
  },
  "alias": [
   "Sissy Squats"
  ],
  "nurWahl": true
 },
 {
  "id": "wall-sit",
  "name": "Wandsitzen",
  "nameEn": "Wall Sit",
  "pattern": "knee_dominant",
  "primaryMuscles": [
   "Quadrizeps"
  ],
  "secondaryMuscles": [
   "Gluteus"
  ],
  "equipment": "bodyweight",
  "level": "beginner",
  "mechanics": "isometric",
  "repRange": "30-60s",
  "steps": [
   "Rücken an die Wand lehnen",
   "Hinunterrutschen, bis die Knie etwa 90 Grad gebeugt sind",
   "Füße flach, Knie über den Fersen",
   "Halten und ruhig atmen"
  ],
  "gruppe": "beine",
  "video": {
   "id": "JaZNYM3zAP0",
   "titel": "How To Do a Wall Sit | The Right Way | Well+Good",
   "kanal": "Well+Good",
   "dauer": "1:40"
  },
  "alias": [
   "Wall Sit",
   "Wandsitz"
  ],
  "nurWahl": true
 },
 {
  "id": "negativ-bankdruecken",
  "name": "Negativ-Bankdrücken",
  "nameEn": "Decline Bench Press",
  "pattern": "horizontal_push",
  "primaryMuscles": [
   "Brust"
  ],
  "secondaryMuscles": [
   "Trizeps",
   "vordere Schulter"
  ],
  "equipment": "barbell",
  "level": "intermediate",
  "mechanics": "compound",
  "repRange": "6-10",
  "steps": [
   "Beine auf der Negativbank fixieren",
   "Stange etwas weiter als schulterbreit fassen",
   "Kontrolliert zur unteren Brust absenken",
   "Hochdrücken, bis die Arme gestreckt sind"
  ],
  "gruppe": "brust",
  "video": {
   "id": "FFyGwcLnDYc",
   "titel": "How to PROPERLY Decline Bench Press (DO THIS)",
   "kanal": "Colossus Fitness",
   "dauer": "2:06"
  },
  "alias": [
   "Decline Bench Press",
   "Bankdrücken negativ"
  ],
  "nurWahl": true
 },
 {
  "id": "liegestuetz-eng",
  "name": "Enge Liegestütze",
  "nameEn": "Diamond Push-Up",
  "pattern": "horizontal_push",
  "primaryMuscles": [
   "Trizeps"
  ],
  "secondaryMuscles": [
   "Brust",
   "vordere Schulter"
  ],
  "equipment": "bodyweight",
  "level": "intermediate",
  "mechanics": "compound",
  "repRange": "8-15",
  "steps": [
   "Hände unter der Brust, Daumen und Zeigefinger nah zusammen",
   "Körper bildet eine gerade Linie",
   "Absenken, die Ellbogen bleiben nah am Körper",
   "Hochdrücken, bis die Arme gestreckt sind"
  ],
  "gruppe": "arme",
  "video": {
   "id": "J0DnG1_S92I",
   "titel": "How To: Diamond Push-Up",
   "kanal": "ScottHermanFitness",
   "dauer": "1:50"
  },
  "alias": [
   "Diamond Push Ups",
   "Trizeps Liegestütze"
  ],
  "nurWahl": true
 },
 {
  "id": "pike-liegestuetz",
  "name": "Pike Push-up",
  "nameEn": "Pike Push-Up",
  "pattern": "vertical_push",
  "primaryMuscles": [
   "vordere Schulter"
  ],
  "secondaryMuscles": [
   "Trizeps",
   "seitliche Schulter"
  ],
  "equipment": "bodyweight",
  "level": "intermediate",
  "mechanics": "compound",
  "repRange": "6-12",
  "steps": [
   "In den Stütz gehen und die Hüfte hoch schieben",
   "Kopf zwischen den Armen, Beine fast gestreckt",
   "Kopf schräg nach vorn Richtung Boden senken",
   "Zurück nach oben drücken"
  ],
  "gruppe": "schultern",
  "video": {
   "id": "226O2XfevJ0",
   "titel": "How To Do Pike Push Ups",
   "kanal": "Calixpert",
   "dauer": "1:50"
  },
  "alias": [
   "Pike Push Ups",
   "Schulter Liegestütze"
  ],
  "nurWahl": true
 },
 {
  "id": "muscle-up",
  "name": "Muscle-up",
  "nameEn": "Muscle-Up",
  "pattern": "vertical_pull",
  "primaryMuscles": [
   "Latissimus",
   "Brust"
  ],
  "secondaryMuscles": [
   "Trizeps",
   "Bizeps",
   "Rumpf"
  ],
  "equipment": "bodyweight",
  "level": "advanced",
  "mechanics": "compound",
  "repRange": "1-5",
  "steps": [
   "An der Stange hängen, Griff etwas weiter als schulterbreit",
   "Explosiv zur unteren Brust hochziehen",
   "Ellbogen schnell über die Stange bringen",
   "Oben in die Streckung drücken und kontrolliert ablassen"
  ],
  "gruppe": "ruecken",
  "video": {
   "id": "mUlkFVmOKMw",
   "titel": "MUSCLE UP Tutorial - Mit dieser Technik schnell Muscle Ups lernen | Richtige Ausführung (deutsch)",
   "kanal": "Coach Stef",
   "dauer": "6:21"
  },
  "alias": [
   "Muscle Ups"
  ],
  "nurWahl": true
 },
 {
  "id": "langhantel-shrug",
  "name": "Shrugs mit Langhantel",
  "nameEn": "Barbell Shrug",
  "pattern": "shoulder_isolation",
  "primaryMuscles": [
   "Trapez"
  ],
  "secondaryMuscles": [
   "Unterarme"
  ],
  "equipment": "barbell",
  "level": "beginner",
  "mechanics": "isolation",
  "repRange": "8-15",
  "steps": [
   "Stange schulterbreit fassen, aufrecht stehen",
   "Schultern gerade nach oben ziehen",
   "Oben kurz halten",
   "Langsam absenken"
  ],
  "gruppe": "schultern",
  "video": {
   "id": "9xGqgGFAtiM",
   "titel": "Barbell Shrug - Shoulder Exercise - Bodybuilding.com",
   "kanal": "Bodybuilding.com",
   "dauer": "0:39"
  },
  "alias": [
   "Schulterheben Langhantel",
   "Barbell Shrugs"
  ],
  "nurWahl": true
 },
 {
  "id": "aufrechtes-rudern",
  "name": "Aufrechtes Rudern",
  "nameEn": "Upright Row",
  "pattern": "shoulder_isolation",
  "primaryMuscles": [
   "seitliche Schulter",
   "Trapez"
  ],
  "secondaryMuscles": [
   "Bizeps"
  ],
  "equipment": "barbell",
  "level": "intermediate",
  "mechanics": "compound",
  "repRange": "10-15",
  "steps": [
   "Stange mindestens schulterbreit fassen",
   "Aufrecht stehen, Stange vor den Oberschenkeln",
   "Ellbogen nach außen oben ziehen, höchstens bis Schulterhöhe",
   "Langsam absenken"
  ],
  "gruppe": "schultern",
  "video": {
   "id": "IzBZ-9NSVVU",
   "titel": "Wide Grip Barbell Upright Row",
   "kanal": "Broser Built",
   "dauer": "1:13"
  },
  "alias": [
   "Upright Row"
  ],
  "nurWahl": true
 },
 {
  "id": "konzentrationscurl",
  "name": "Konzentrationscurl",
  "nameEn": "Concentration Curl",
  "pattern": "elbow_flexion",
  "primaryMuscles": [
   "Bizeps"
  ],
  "secondaryMuscles": [
   "Unterarme"
  ],
  "equipment": "dumbbell",
  "level": "beginner",
  "mechanics": "isolation",
  "repRange": "10-15 je Arm",
  "steps": [
   "Auf die Bank setzen, Beine auseinander",
   "Oberarm innen am Oberschenkel anlehnen",
   "Hantel zur Schulter beugen",
   "Langsam ganz strecken"
  ],
  "gruppe": "arme",
  "video": {
   "id": "kIiXSnhmqRs",
   "titel": "Concentration Curls Tutorial",
   "kanal": "Trainingslab",
   "dauer": "0:42"
  },
  "alias": [
   "Concentration Curl",
   "Konzentrationscurls"
  ],
  "nurWahl": true
 },
 {
  "id": "bizeps-maschine",
  "name": "Bizepsmaschine",
  "nameEn": "Biceps Curl Machine",
  "pattern": "elbow_flexion",
  "primaryMuscles": [
   "Bizeps"
  ],
  "secondaryMuscles": [
   "Unterarme"
  ],
  "equipment": "machine",
  "level": "beginner",
  "mechanics": "isolation",
  "repRange": "10-15",
  "steps": [
   "Sitz so einstellen, dass die Oberarme ganz aufliegen",
   "Ellbogen auf Höhe der Drehachse",
   "Griffe nach oben beugen",
   "Langsam fast ganz strecken"
  ],
  "gruppe": "arme",
  "video": {
   "id": "kfE9Plm8Hks",
   "titel": "Biceps Curl Machine Tutorial",
   "kanal": "Anytime Fitness Bright's Grove",
   "dauer": "0:56"
  },
  "alias": [
   "Bizeps Curl Maschine",
   "Curlmaschine"
  ],
  "nurWahl": true
 },
 {
  "id": "trizeps-maschine",
  "name": "Trizepsmaschine",
  "nameEn": "Triceps Extension Machine",
  "pattern": "elbow_extension",
  "primaryMuscles": [
   "Trizeps"
  ],
  "secondaryMuscles": [],
  "equipment": "machine",
  "level": "beginner",
  "mechanics": "isolation",
  "repRange": "10-15",
  "steps": [
   "Sitz so einstellen, dass die Oberarme aufliegen",
   "Ellbogen auf Höhe der Drehachse",
   "Griffe wegdrücken, bis die Arme gestreckt sind",
   "Langsam zurück"
  ],
  "gruppe": "arme",
  "video": {
   "id": "jZWhrtxrFS0",
   "titel": "Tricep Extension Machine Tutorial for Gym Beginners",
   "kanal": "Tim Bullici",
   "dauer": "2:04"
  },
  "alias": [
   "Trizepsstrecken Maschine",
   "Trizeps Maschine"
  ],
  "nurWahl": true
 },
 {
  "id": "crunch-maschine",
  "name": "Bauchmaschine",
  "nameEn": "Ab Crunch Machine",
  "pattern": "core_flexion",
  "primaryMuscles": [
   "Bauch"
  ],
  "secondaryMuscles": [
   "Hüftbeuger"
  ],
  "equipment": "machine",
  "level": "beginner",
  "mechanics": "isolation",
  "repRange": "12-20",
  "steps": [
   "Sitz so einstellen, dass das Polster auf Brusthöhe liegt",
   "Füße fest, Bauch anspannen",
   "Rippen Richtung Becken einrollen",
   "Langsam zurück, ohne das Gewicht abzulegen"
  ],
  "gruppe": "rumpf",
  "video": {
   "id": "fuPFq2EYswE",
   "titel": "Abdominal Crunch Machine",
   "kanal": "FitLife Fitness, Aquatics and Physical Therapy",
   "dauer": "1:06"
  },
  "alias": [
   "Crunch Maschine",
   "Bauchpresse"
  ],
  "nurWahl": true
 },
 {
  "id": "klappmesser",
  "name": "Klappmesser",
  "nameEn": "V-Up",
  "pattern": "core_flexion",
  "primaryMuscles": [
   "Bauch"
  ],
  "secondaryMuscles": [
   "Hüftbeuger"
  ],
  "equipment": "bodyweight",
  "level": "intermediate",
  "mechanics": "compound",
  "repRange": "8-15",
  "steps": [
   "Auf den Rücken legen, Arme über den Kopf strecken",
   "Arme und Beine gleichzeitig anheben",
   "Hände Richtung Füße führen",
   "Langsam absenken, der untere Rücken bleibt nah am Boden"
  ],
  "gruppe": "rumpf",
  "video": {
   "id": "nfWQihJo-Mc",
   "titel": "Do perfect V Ups // 9 Step progression",
   "kanal": "WeShape",
   "dauer": "14:49"
  },
  "alias": [
   "V Ups",
   "V-Ups",
   "Jackknife"
  ],
  "nurWahl": true
 },
 {
  "id": "mountain-climbers",
  "name": "Mountain Climbers",
  "nameEn": "Mountain Climber",
  "pattern": "core_anti_extension",
  "primaryMuscles": [
   "Rumpf"
  ],
  "secondaryMuscles": [
   "Hüftbeuger",
   "Schulter",
   "Quadrizeps"
  ],
  "equipment": "bodyweight",
  "level": "beginner",
  "mechanics": "compound",
  "repRange": "20-40s",
  "steps": [
   "Hoher Stütz, Hände unter den Schultern",
   "Ein Knie Richtung Brust ziehen",
   "Beine im schnellen Wechsel bewegen",
   "Hüfte tief und Rumpf fest halten"
  ],
  "gruppe": "rumpf",
  "video": {
   "id": "8X71hIywnQI",
   "titel": "How to: Mountain Climbers: Bergsteiger Übung richtig ausführen",
   "kanal": "Akademie für Sport und Gesundheit",
   "dauer": "1:26"
  },
  "alias": [
   "Bergsteiger",
   "Mountain Climber"
  ],
  "nurWahl": true
 },
 {
  "id": "bear-crawl",
  "name": "Bear Crawl",
  "nameEn": "Bear Crawl",
  "pattern": "core_anti_extension",
  "primaryMuscles": [
   "Rumpf"
  ],
  "secondaryMuscles": [
   "Schulter",
   "Quadrizeps"
  ],
  "equipment": "bodyweight",
  "level": "intermediate",
  "mechanics": "compound",
  "repRange": "10-20m",
  "steps": [
   "Vierfüßlerstand, Knie knapp über den Boden heben",
   "Rechte Hand und linker Fuß gehen gleichzeitig vor",
   "Dann die andere Diagonale",
   "Kleine Schritte, der Rücken bleibt flach"
  ],
  "gruppe": "rumpf",
  "video": {
   "id": "Ee1BQNI6zN4",
   "titel": "Bear Crawl",
   "kanal": "BSR Physical Therapy",
   "dauer": "0:41"
  },
  "alias": [
   "Bärengang",
   "Bear Crawls"
  ],
  "nurWahl": true
 },
 {
  "id": "thruster",
  "name": "Thruster",
  "nameEn": "Barbell Thruster",
  "pattern": "vertical_push",
  "primaryMuscles": [
   "Quadrizeps",
   "vordere Schulter"
  ],
  "secondaryMuscles": [
   "Gluteus",
   "Trizeps",
   "Rumpf"
  ],
  "equipment": "barbell",
  "level": "advanced",
  "mechanics": "compound",
  "repRange": "6-12",
  "steps": [
   "Stange auf den vorderen Schultern, Ellbogen hoch",
   "In die tiefe Kniebeuge gehen",
   "Explosiv aufstehen und den Schwung mitnehmen",
   "Stange über den Kopf drücken und kontrolliert abfangen"
  ],
  "gruppe": "ganzkoerper",
  "video": {
   "id": "L219ltL15zk",
   "titel": "The Thruster",
   "kanal": "CrossFit",
   "dauer": "1:11"
  },
  "alias": [
   "Thrusters",
   "Kniebeuge mit Drücken"
  ],
  "nurWahl": true
 },
 {
  "id": "hang-clean",
  "name": "Hang Clean",
  "nameEn": "Hang Clean",
  "pattern": "plyometric",
  "primaryMuscles": [
   "Ganzkörper"
  ],
  "secondaryMuscles": [
   "Gluteus",
   "Beinbeuger",
   "Trapez",
   "Quadrizeps"
  ],
  "equipment": "barbell",
  "level": "advanced",
  "mechanics": "compound",
  "repRange": "3-5",
  "steps": [
   "Stange schulterbreit fassen, bis knapp über die Knie ablassen",
   "Hüfte explosiv strecken",
   "Schultern hochziehen und unter die Stange gehen",
   "Stange auf den Schultern fangen, Ellbogen hoch"
  ],
  "gruppe": "ganzkoerper",
  "video": {
   "id": "QCQuZITCnPk",
   "titel": "Hang Clean Technique Explained: Perfect Form in 8 Steps",
   "kanal": "TOROKHTIY",
   "dauer": "4:16"
  },
  "alias": [
   "Hang Power Clean",
   "Umsetzen aus dem Hang"
  ],
  "nurWahl": true
 },
 {
  "id": "kettlebell-clean-press",
  "name": "Kettlebell Clean and Press",
  "nameEn": "Kettlebell Clean and Press",
  "pattern": "vertical_push",
  "primaryMuscles": [
   "vordere Schulter",
   "Gluteus"
  ],
  "secondaryMuscles": [
   "Trizeps",
   "Beinbeuger",
   "Rumpf"
  ],
  "equipment": "kettlebell",
  "level": "intermediate",
  "mechanics": "compound",
  "repRange": "5-10 je Arm",
  "steps": [
   "Kettlebell zwischen den Beinen zurückschwingen",
   "Hüfte strecken und die Kugel eng am Körper zur Schulter führen",
   "Rumpf und Po anspannen, über den Kopf drücken",
   "Zur Schulter absenken und zurückschwingen"
  ],
  "gruppe": "ganzkoerper",
  "video": {
   "quelle": "suche",
   "id": "Kettlebell Clean and Press",
   "kanal": "Suche auf YouTube"
  },
  "alias": [
   "KB Clean and Press",
   "Clean Press"
  ],
  "nurWahl": true
 },
 {
  "id": "kettlebell-snatch",
  "name": "Kettlebell Snatch",
  "nameEn": "Kettlebell Snatch",
  "pattern": "plyometric",
  "primaryMuscles": [
   "Ganzkörper"
  ],
  "secondaryMuscles": [
   "Gluteus",
   "Beinbeuger",
   "Schulter"
  ],
  "equipment": "kettlebell",
  "level": "advanced",
  "mechanics": "compound",
  "repRange": "5-10 je Arm",
  "steps": [
   "Kettlebell zwischen den Beinen zurückschwingen",
   "Hüfte explosiv strecken",
   "Kugel nah am Körper in einem Zug über den Kopf führen",
   "Oben stabil stehen und kontrolliert zurückschwingen"
  ],
  "gruppe": "ganzkoerper",
  "video": {
   "id": "Pm-b2XFeABA",
   "titel": "The Kettlebell Snatch",
   "kanal": "CrossFit",
   "dauer": "1:06"
  },
  "alias": [
   "KB Snatch",
   "Kettlebell Reißen"
  ],
  "nurWahl": true
 },
 {
  "id": "turkish-get-up",
  "name": "Turkish Get-up",
  "nameEn": "Turkish Get-Up",
  "pattern": "core_anti_rotation",
  "primaryMuscles": [
   "Rumpf",
   "Schulter"
  ],
  "secondaryMuscles": [
   "Gluteus",
   "Quadrizeps"
  ],
  "equipment": "kettlebell",
  "level": "advanced",
  "mechanics": "compound",
  "repRange": "1-3 je Seite",
  "steps": [
   "Auf dem Rücken liegen, Gewicht mit gestrecktem Arm nach oben halten",
   "Auf den freien Ellbogen und dann auf die Hand aufrichten",
   "Bein unter dem Körper durchführen in den Halbkniestand",
   "Aufstehen und den Weg genau zurückgehen"
  ],
  "gruppe": "ganzkoerper",
  "video": {
   "id": "0bWRPC49-KI",
   "titel": "Turkish Get-Up Basics",
   "kanal": "StrongFirst",
   "dauer": "2:48"
  },
  "alias": [
   "Turkish Get Up",
   "TGU",
   "Türkisches Aufstehen"
  ],
  "nurWahl": true
 },
 {
  "id": "seilspringen",
  "name": "Seilspringen",
  "nameEn": "Jump Rope",
  "pattern": "conditioning",
  "primaryMuscles": [
   "Waden"
  ],
  "secondaryMuscles": [
   "Schulter",
   "Unterarme",
   "Quadrizeps"
  ],
  "equipment": "bodyweight",
  "level": "beginner",
  "mechanics": "compound",
  "repRange": "30-60s",
  "steps": [
   "Griffe locker neben der Hüfte halten",
   "Seil aus den Handgelenken drehen",
   "Flach springen, nur wenige Zentimeter hoch",
   "Auf den Ballen weich landen"
  ],
  "gruppe": "ganzkoerper",
  "video": {
   "id": "knPJFWz0YKU",
   "titel": "Learn to jump rope properly | Fitness & Strength Training | Sport-Thieme",
   "kanal": "Sport-Thieme",
   "dauer": "1:19"
  },
  "alias": [
   "Jump Rope",
   "Springseil",
   "Double Unders"
  ],
  "nurWahl": true
 },
 {
  "id": "hampelmann",
  "name": "Hampelmann",
  "nameEn": "Jumping Jack",
  "pattern": "conditioning",
  "primaryMuscles": [
   "Waden",
   "Schulter"
  ],
  "secondaryMuscles": [
   "Gluteus medius",
   "Adduktoren"
  ],
  "equipment": "bodyweight",
  "level": "beginner",
  "mechanics": "compound",
  "repRange": "30-60s",
  "steps": [
   "Aufrecht stehen, Arme am Körper",
   "Mit einem Sprung die Beine öffnen und die Arme über den Kopf führen",
   "Zurück in den Stand springen",
   "Rhythmisch wiederholen"
  ],
  "gruppe": "ganzkoerper",
  "video": {
   "id": "XR0xeuK5zBU",
   "titel": "How to do Jumping Jacks exercise - Best Cardio Exercises video tutorial",
   "kanal": "P4P WORKOUTS ",
   "dauer": "1:26"
  },
  "alias": [
   "Jumping Jacks",
   "Hampelmänner"
  ],
  "nurWahl": true
 },
 {
  "id": "laufband",
  "name": "Laufband",
  "nameEn": "Treadmill",
  "pattern": "conditioning",
  "primaryMuscles": [
   "Quadrizeps",
   "Beinbeuger"
  ],
  "secondaryMuscles": [
   "Waden",
   "Gluteus"
  ],
  "equipment": "cardio",
  "level": "beginner",
  "mechanics": "compound",
  "repRange": "10-30 Min",
  "steps": [
   "Langsam starten und das Tempo schrittweise erhöhen",
   "Aufrecht laufen, Blick nach vorn",
   "Kurze Schritte, Fuß unter dem Körper aufsetzen",
   "Zum Schluss zwei bis drei Minuten auslaufen"
  ],
  "gruppe": "ganzkoerper",
  "video": {
   "quelle": "suche",
   "id": "Laufband",
   "kanal": "Suche auf YouTube"
  },
  "alias": [
   "Laufen",
   "Joggen",
   "Treadmill",
   "Incline Walk"
  ],
  "nurWahl": true
 },
 {
  "id": "fahrrad-ergometer",
  "name": "Fahrrad Ergometer",
  "nameEn": "Stationary Bike",
  "pattern": "conditioning",
  "primaryMuscles": [
   "Quadrizeps"
  ],
  "secondaryMuscles": [
   "Gluteus",
   "Beinbeuger",
   "Waden"
  ],
  "equipment": "cardio",
  "level": "beginner",
  "mechanics": "compound",
  "repRange": "10-30 Min",
  "steps": [
   "Sattel auf Hüfthöhe einstellen",
   "Unten bleibt das Knie leicht gebeugt",
   "Gleichmäßig treten, Schultern locker",
   "Zum Schluss zwei bis drei Minuten locker ausfahren"
  ],
  "gruppe": "ganzkoerper",
  "video": {
   "id": "NTgNwK0WmrY",
   "titel": "Adjust saddle height and handlebar distance for your workout | Adjusting the indoor bike correctl...",
   "kanal": "Fitshop ",
   "dauer": "5:16"
  },
  "alias": [
   "Ergometer",
   "Spinning",
   "Indoor Bike",
   "Heimtrainer"
  ],
  "nurWahl": true
 },
 {
  "id": "air-bike",
  "name": "Assault Bike",
  "nameEn": "Air Bike",
  "pattern": "conditioning",
  "primaryMuscles": [
   "Quadrizeps",
   "Schulter"
  ],
  "secondaryMuscles": [
   "Gluteus",
   "Trizeps",
   "oberer Rücken"
  ],
  "equipment": "cardio",
  "level": "intermediate",
  "mechanics": "compound",
  "repRange": "1-10 Min",
  "steps": [
   "Sattel so einstellen, dass das Knie unten leicht gebeugt bleibt",
   "Beine treten, Arme drücken und ziehen gleichzeitig",
   "Aufrecht bleiben und gleichmäßig atmen",
   "Nach dem Intervall locker weitertreten"
  ],
  "gruppe": "ganzkoerper",
  "video": {
   "id": "KC-ZSfOmXgE",
   "titel": "HOW TO USE THE AIRBIKE",
   "kanal": "Nutrition Warehouse",
   "dauer": "0:55"
  },
  "alias": [
   "Air Bike",
   "Airbike",
   "Echo Bike"
  ],
  "nurWahl": true
 },
 {
  "id": "crosstrainer",
  "name": "Crosstrainer",
  "nameEn": "Elliptical Trainer",
  "pattern": "conditioning",
  "primaryMuscles": [
   "Quadrizeps",
   "Gluteus"
  ],
  "secondaryMuscles": [
   "Beinbeuger",
   "oberer Rücken"
  ],
  "equipment": "cardio",
  "level": "beginner",
  "mechanics": "compound",
  "repRange": "10-30 Min",
  "steps": [
   "Ganze Füße auf die Pedale, aufrecht stehen",
   "Beine bewegen, Arme ziehen und drücken mit",
   "Widerstand so wählen, dass du nicht ins Schwingen kommst",
   "Zum Schluss locker auslaufen"
  ],
  "gruppe": "ganzkoerper",
  "video": {
   "id": "wDa0YtWZSoc",
   "titel": "Getting Started on the Elliptical - TECHNIQUE",
   "kanal": "Fitshop ",
   "dauer": "2:04"
  },
  "alias": [
   "Ellipsentrainer",
   "Elliptical"
  ],
  "nurWahl": true
 },
 {
  "id": "stairmaster",
  "name": "Treppensteiger",
  "nameEn": "Stair Climber",
  "pattern": "conditioning",
  "primaryMuscles": [
   "Gluteus",
   "Quadrizeps"
  ],
  "secondaryMuscles": [
   "Waden",
   "Beinbeuger"
  ],
  "equipment": "cardio",
  "level": "beginner",
  "mechanics": "compound",
  "repRange": "10-20 Min",
  "steps": [
   "Aufrecht auf die Stufen stellen, langsam starten",
   "Ganzen Fuß aufsetzen",
   "Mit dem oberen Bein hochdrücken",
   "Hände nur leicht an die Griffe legen"
  ],
  "gruppe": "ganzkoerper",
  "video": {
   "id": "ww3YV_N6U_U",
   "titel": "StairMaster Workout and Exercises! How to Use StairMaster with Proper Form",
   "kanal": "McKinley Health Center",
   "dauer": "3:19"
  },
  "alias": [
   "Stairmaster",
   "Stepper",
   "Stair Climber",
   "Stepmill"
  ],
  "nurWahl": true
 },
{
 "id": "kniebeuge-ohne-gewicht",
 "name": "Kniebeuge ohne Gewicht",
 "nameEn": "Bodyweight Squat",
 "pattern": "knee_dominant",
 "primaryMuscles": [
  "Quadrizeps",
  "Gluteus"
 ],
 "secondaryMuscles": [
  "Rumpf",
  "Adduktoren"
 ],
 "equipment": "bodyweight",
 "level": "beginner",
 "mechanics": "compound",
 "repRange": "12-20",
 "steps": [
  "Füße schulterbreit, Zehen leicht nach außen",
  "Hüfte nach hinten und unten schieben, Brust bleibt oben",
  "So tief, wie Fersen am Boden und Rücken gerade bleiben",
  "Über den ganzen Fuß wieder hochdrücken"
 ],
 "gruppe": "beine",
 "video": {
  "quelle": "suche",
  "id": "Kniebeuge ohne Gewicht Ausführung",
  "kanal": "Suche auf YouTube"
 },
 "alias": [
  "Air Squat",
  "Bodyweight Squat",
  "Körpergewicht Kniebeuge"
 ],
 "nurWahl": true,
 "ohneFoto": true
},
{
 "id": "ausfallschritt-ohne-gewicht",
 "name": "Ausfallschritt ohne Gewicht",
 "nameEn": "Bodyweight Lunge",
 "pattern": "unilateral_legs",
 "primaryMuscles": [
  "Quadrizeps",
  "Gluteus"
 ],
 "secondaryMuscles": [
  "Beinbeuger",
  "Adduktoren"
 ],
 "equipment": "bodyweight",
 "level": "beginner",
 "mechanics": "compound",
 "repRange": "10-15 je Bein",
 "steps": [
  "Aufrecht stehen, Füße hüftbreit",
  "Großen Schritt nach vorn machen, Oberkörper bleibt aufrecht",
  "Hinteres Knie bis kurz über den Boden senken",
  "Über den vorderen Fuß zurück in den Stand drücken"
 ],
 "gruppe": "beine",
 "video": {
  "quelle": "suche",
  "id": "Ausfallschritt ohne Gewicht Ausführung",
  "kanal": "Suche auf YouTube"
 },
 "alias": [
  "Bodyweight Lunge",
  "Lunges ohne Gewicht"
 ],
 "nurWahl": true,
 "ohneFoto": true
}
];
