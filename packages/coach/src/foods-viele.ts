import type { FoodRef } from "./foods.js";

/**
 * Noch mehr Lebensmittel, damit die Suche im Alltag fast nie leer bleibt.
 *
 * Eine Zeile je Lebensmittel, Felder durch `|` getrennt:
 * Schlüssel | Name | Suchwörter, durch Komma | kcal | Protein | Fett | Kohlenhydrate | Portion in g | Zusatz.
 * Alles je 100 g oder 100 ml, gerundete Richtwerte aus gängigen
 * Nährwerttabellen (BLS, USDA) für die übliche Zubereitung. Nicht Zeile für
 * Zeile gegen den BLS geprüft: ein Etikett oder Barcode schlägt jede Zeile
 * hier. Zusatz: `f` Getränk in ml, `g` gekocht, `r` roh, `z` zubereitet,
 * `h30` Handvoll 30 g, `a<Gramm>` Alkohol je 100 g. Ein Test prüft, dass
 * Kalorien und Makros jeder Zeile zusammenpassen.
 */
const ZEILEN = `
schweinehack|Schweinehack|schweinehack,hackfleisch gemischt,gemischtes hack,hack halb und halb|250|17|20|0|150
rinderfilet|Rinderfilet|rinderfilet,filet steak,rumpsteak,entrecote,hüftsteak|130|22|4.5|0|200|r
rinderbraten|Rinderbraten|rinderbraten,sauerbraten,rouladen,rinderroulade|180|29|7|0|200|g
rindergeschnetzeltes|Rindergeschnetzeltes|rindergeschnetzeltes,rinderstreifen,beef strips|135|21|5.5|0|150|r
kalbsschnitzel|Kalbsschnitzel|kalbsschnitzel,kalbfleisch,kalb|110|22|2|0|150|r
lamm|Lammfleisch|lamm,lammkeule,lammkotelett,lammfilet|200|20|13|0|150|r
schweineschnitzel_roh|Schweineschnitzel roh|schweineschnitzel roh,schweinekotelett,kotelett,nackensteak,schweinesteak|130|21|5|0|150|r
schweinebauch|Schweinebauch|schweinebauch,krustenbraten,bauchfleisch|330|15|30|0|150
spareribs|Spareribs|spareribs,rippchen,ribs|280|18|23|0|250
haehnchenschenkel|Hähnchenschenkel|hähnchenschenkel,hühnerschenkel,hähnchenkeule,hendl,unterkeule|180|19|11|0|150|r
haehnchenfluegel|Hähnchenflügel|hähnchenflügel,chicken wings,wings,hühnerflügel|215|18|16|0|60
haehnchen_gegrillt|Grillhähnchen|grillhähnchen,brathähnchen,brathendl,hähnchen gegrillt,halbes hähnchen|200|25|11|0|300|g
putenschnitzel|Putenschnitzel|putenschnitzel roh,putengeschnetzeltes,putenfleisch|105|23|1.2|0|150|r
entenbrust|Entenbrust|entenbrust,ente,gans|200|19|14|0|200
leberkaese_pur|Leberkäse|leberkäse,fleischkäse,fleischkäse semmel|290|12|26|1|120
wiener_wuerstchen|Wiener Würstchen|wiener würstchen,würstchen,frankfurter,saitenwürstchen,wienerle|270|11|25|1|50
weisswurst_pur|Weißwurst|weißwurst,weisswurst,münchner weißwurst|290|12|27|1|70
kaesekrainer|Käsekrainer|käsekrainer,käsewurst,krainer|300|14|27|1|120
cabanossi|Cabanossi|cabanossi,kabanos,landjäger,salamistick,snack wurst|390|22|33|1|20
mettwurst|Mettwurst|mettwurst,teewurst fein,zwiebelmettwurst,streichmettwurst|350|14|33|1|20
bacon|Bacon|bacon,frühstücksspeck,bratspeck,schinkenspeck|300|20|24|0.5|15
parmaschinken|Parmaschinken|parmaschinken,rohschinken,serranoschinken,prosciutto,lachsschinken|230|26|14|0.3|15
bresaola|Bresaola|bresaola,trockenfleisch,beef jerky,jerky|250|35|10|2|30
thunfisch_dose_nat|Thunfisch in Wasser|thunfisch dose,thunfisch in wasser,thunfisch natur,thunfisch naturell|105|24|1|0|130
thunfisch_dose_oel|Thunfisch in Öl|thunfisch in öl,thunfisch öl|200|25|11|0|130
sardinen|Sardinen|sardinen,sardine,anchovis,sardellen|210|25|12|0|100
makrele|Makrele|makrele,räuchermakrele,matjes,hering,bismarckhering,rollmops|220|19|16|0|150
rotbarsch|Rotbarsch|rotbarsch,schellfisch,scholle,seezunge,heilbutt,hecht,karpfen|95|19|2|0|150|r
tintenfisch|Tintenfisch|tintenfisch,calamari,kalmar,oktopus,krake|85|16|1.4|2|100
muscheln|Muscheln|muscheln,miesmuscheln,jakobsmuscheln,austern,venusmuscheln|75|12|2|3|100
surimi|Surimi|surimi,krebsfleisch,krabbenstäbchen|95|8|1|13|50
krabben|Krabben|krabben,shrimps,scampi,riesengarnelen,gambas,nordseekrabben|85|18|1|0|100
lachs_gebraten|Lachs gebraten|lachs gebraten,lachs gegart,lachsfilet gebraten|220|24|14|0|150|g
spiegelei|Spiegelei|spiegelei,spiegeleier,bratei|200|13|16|1|60
ruehrei|Rührei|rührei,rühreier|170|11|13|1|120
gekochtes_ei|Gekochtes Ei|gekochtes ei,hartgekochtes ei,frühstücksei,eier gekocht,ei gekocht|155|13|11|1|55
eiweiss|Eiweiß|eiweiß,eiklar,eiweiss,egg whites,flüssigeiweiß|50|11|0.2|0.7|33
eigelb|Eigelb|eigelb,dotter|320|16|27|0.3|18
omelett_kaese|Omelett mit Käse|omelett käse,käseomelett,omelette|210|13|16|2|200
vollmilch|Vollmilch|vollmilch,milch 3 5,frischmilch,h-milch|65|3.4|3.6|4.8|200|f
fettarme_milch|Fettarme Milch|fettarme milch,milch 1 5,milch 1.5,halbfettmilch,laktosefreie milch|47|3.4|1.5|4.9|200|f
magermilch|Magermilch|magermilch,fettfreie milch,milch 0 1,skimmed|35|3.4|0.1|4.9|200|f
kondensmilch|Kondensmilch|kondensmilch,kaffeesahne,dosenmilch,milchpulver|135|7|7.5|10|10
joghurt_3_5|Joghurt 3 5 Prozent|joghurt vollfett,vollmilchjoghurt,joghurt 3 5,naturjoghurt 3 5|66|3.5|3.8|4.7|150
joghurt_fettarm|Joghurt fettarm|joghurt fettarm,joghurt 1 5,joghurt mager,joghurt 0 1|42|4.2|0.1|5.5|150
griechischer_joghurt_10|Griechischer Joghurt 10 Prozent|griechischer joghurt 10,joghurt griechisch,joghurt 10 prozent|130|5.5|10|4|150
sojajoghurt|Sojajoghurt|sojajoghurt,pflanzenjoghurt,haferjoghurt,kokosjoghurt,alpro joghurt|50|3.5|2|3.5|150
quark_20|Quark 20 Prozent|quark 20,speisequark 20,sahnequark,halbfettquark|115|10|5|3.5|250
quark_40|Quark 40 Prozent|quark 40,speisequark 40,vollfettquark,cremiger quark|160|9|11|3|250
skyr_vanille|Skyr Vanille|skyr vanille,skyr frucht,skyr erdbeere,skyr geschmack|75|9|0.2|8|150
proteinpudding|Proteinpudding|proteinpudding,high protein pudding,milchpudding protein|85|10|1.5|8|200
vanillepudding|Vanillepudding|vanillepudding,schokopudding,grießbrei,götterspeise|115|3.2|3.2|18|150
mozzarella_light|Mozzarella light|mozzarella light,mozzarella leicht,burrata,büffelmozzarella|165|18|10|1|125
gouda_jung|Gouda jung|gouda jung,gouda scheibe,scheibenkäse,schnittkäse,tilsiter scheibe,käsescheibe|350|25|28|0|20
gouda_light|Gouda light|gouda light,käse light,käse 30 prozent,leichter käse,magerkäse|240|30|13|0|20
cheddar|Cheddar|cheddar,reibekäse,gratinkäse,pizzakäse,streukäse|400|25|33|0.5|30
gruyere_pur|Bergkäse|bergkäse,appenzeller,raclette,raclettekäse,fondue,fonduekäse|390|27|31|0|30
blauschimmel|Blauschimmelkäse|gorgonzola,roquefort,blauschimmelkäse,danablu,edelpilzkäse|350|20|30|0|30
ziegenkaese|Ziegenkäse|ziegenkäse,ziegenfrischkäse,schafskäse,hirtenkäse,balkankäse|280|18|23|1|40
koerniger_frischkaese|Körniger Frischkäse|körniger frischkäse,cottage cheese,hüttenkäse light|85|12|2|3|200
frischkaese_light|Frischkäse light|frischkäse light,philadelphia light,frischkäse leicht,doppelrahmfrischkäse|140|7|11|3|20
schmelzkaese|Schmelzkäse|schmelzkäse,streichkäse,käseecken,kräuterfrischkäse,schmelzkäsescheibe|250|13|20|4|20
creme_fraiche|Crème fraîche|crème fraîche,creme fraiche,schmand,saure sahne,sauerrahm|280|2.5|30|3.5|30
schlagsahne|Schlagsahne|schlagsahne,sahne 30,kochsahne,schlagobers,cremefine|290|2.4|30|3.3|30
butter_pur|Butter|butter,streichbutter,margarine,halbfettmargarine,rama,becel,kerrygold|740|0.7|82|0.6|10
kokosoel|Kokosöl|kokosöl,kokosfett,palmfett,butterschmalz,ghee,schmalz,bratfett|900|0|100|0|10
rapsoel|Rapsöl|rapsöl,sonnenblumenöl,pflanzenöl,speiseöl,sesamöl,kürbiskernöl|900|0|100|0|10
leinoel|Leinöl|leinöl|900|0|100|0|10
omega3oel|Omega-3-Öl|omega-3-öl,omega 3 öl,omega3 öl,omega-3 öl,omega3öl,fischöl,algenöl,lebertran|900|0|100|0|10
bratensauce|Bratensauce|bratensauce,bratensoße,jägersoße,rahmsoße,pfeffersoße,käsesoße|60|1|4|5|60
senf|Senf|senf,dijonsenf,mittelscharfer senf,bautzner|90|5|5|6|10
bbq_sauce|BBQ Sauce|bbq sauce,barbecue sauce,grillsauce,sweet chili,chilisauce,süßsauer|130|1|0.5|30|20
sojasauce|Sojasauce|sojasauce,soja sauce,teriyaki,teriyakisauce,worcester,worcestersauce|60|8|0.1|6|10
salatdressing|Salatdressing|dressing,salatdressing,joghurtdressing,caesar dressing,french dressing,vinaigrette,balsamico dressing|220|1|20|8|30
essig_balsamico|Balsamico|balsamico,balsamicoessig,aceto,essig,apfelessig|90|0.5|0|20|10
tomatenmark|Tomatenmark|tomatenmark,tomatenpüree,gehackte tomaten,dosentomaten,tomaten dose,passata|40|2|0.3|7|30
guacamole|Guacamole|guacamole,avocadocreme,avocado dip|150|2|14|5|50
tzatziki|Tzatziki|tzatziki,joghurtdip,kräuterdip,sour cream dip,knoblauchdip|95|3|8|3|50
aioli|Aioli|aioli,knoblauchsauce,remoulade,tartarsauce,burgersauce|400|1|42|3|20
erdnussbutter_crunchy|Erdnussbutter crunchy|erdnussmus,erdnusscreme,peanut butter,mandelmus,cashewmus,nussmus,tahini,sesammus|610|27|50|10|20
nutella|Nutella|nutella,nuss nougat creme,nusscreme,schokocreme,schokoaufstrich,nudossi|540|6|31|58|15
honig_pur|Honigbrot|marmeladenbrot,honigbrot,nutellabrot|260|6|8|40|70
ahornsirup|Ahornsirup|ahornsirup,agavendicksaft,zuckerrübensirup,sirup,maple syrup,dicksaft|300|0|0|75|20
brauner_zucker|Brauner Zucker|brauner zucker,rohrzucker,puderzucker,kokosblütenzucker|390|0|0|99|5
vollkornbroetchen|Vollkornbrötchen|vollkornbrötchen,körnerbrötchen,dinkelbrötchen,mehrkornbrötchen,roggenbrötchen|250|9|2.5|45|70
weissbroetchen|Brötchen|weizenbrötchen,semmel,schrippe,weckle,rundstück,kaisersemmel|265|9|1.5|52|60
brot_toast_voll|Vollkorntoast|vollkorntoast,dinkeltoast,eiweißtoast,sandwichtoast,toastbrot|240|10|3|40|25
knaeckebrot_pur|Knäckebrot|knäckebrot,vollkornknäcke,wasa,roggenknäcke|340|10|1.5|66|10
pumpernickel|Pumpernickel|pumpernickel,schwarzbrot,roggenbrot dunkel,vollkornbrot dunkel|190|5|1|38|50
fladenbrot|Fladenbrot|fladenbrot,pita,pitabrot,wrap tortilla,tortilla,tortillafladen,naan brot|280|8|4|52|60
bagel|Bagel|bagel,bagels,sesambagel|270|10|1.5|53|90
croissant_butter|Buttercroissant|butterhörnchen,hörnchen,plunder,franzbrötchen,rosinenschnecke,zimtschnecke|400|8|22|42|70
donut_pur|Krapfen|krapfen,berliner pfannkuchen,donuts,schmalzgebäck|400|6|20|50|70
brezel_laugen|Laugenbrezel|laugenbrezel,brezn,brezen|290|9|4|54|90
muffin_schoko|Schokomuffin|schokomuffin,muffins,cupcake,brownie,brownies|420|5|22|52|80
cookie_schoko|Schokocookie|schokocookie,cookies schoko,chocolate chip,doppelkeks,oreo,butterkekse|480|5|23|63|12
waffeln_pur|Waffeln|waffeln,belgische waffel,eiswaffel,waffel,stroopwafel|370|7|15|52|60
pancakes_pur|Pfannkuchen|pfannkuchen,eierkuchen,palatschinken,crêpes,crepes,plinsen|190|6|8|23|80
reis_basmati|Basmatireis gekocht|basmati,basmatireis,jasminreis,langkornreis,parboiled,reis gekocht|130|2.7|0.3|28|180|g
reis_roh|Reis roh|reis roh,reis trocken,basmati roh,milchreis roh|350|7|1|78|75|r
vollkornreis|Vollkornreis gekocht|vollkornreis,naturreis,brauner reis,wildreis,risotto|125|2.7|1|25|180|g
nudeln_roh|Nudeln roh|nudeln roh,pasta roh,spaghetti roh,nudeln trocken,pasta trocken,penne roh|355|12.5|1.5|71|80|r
vollkornnudeln_gekocht|Vollkornnudeln gekocht|vollkornnudeln,dinkelnudeln,linsennudeln,kichererbsennudeln,proteinnudeln|150|6|1.5|28|200|g
spaghetti_pur|Spaghetti gekocht|spaghetti,penne,fusilli,tagliatelle,rigatoni,makkaroni,nudeln gekocht|140|5|1|28|200|g
reisnudeln|Reisnudeln|reisnudeln,glasnudeln,udon,soba,ramen,mie nudeln,asia nudeln|110|2|0.3|25|200|g
kartoffelknoedel_pur|Kartoffelknödel|kartoffelknödel,klöße,kartoffelklöße,knödel,serviettenknödel,semmelknödel|140|3|3|25|120
kroketten|Kroketten|kroketten,kartoffelkroketten,rösti,kartoffeltaschen,kartoffelecken,kartoffelwedges,wedges|180|3|8|24|100
salzkartoffeln|Salzkartoffeln|salzkartoffeln,pellkartoffeln gekocht,kartoffeln gekocht,petersilienkartoffeln,drillinge|77|2|0.1|17|200|g
ofenkartoffel|Ofenkartoffel|ofenkartoffel,backkartoffel,folienkartoffel,jacket potato|95|2.5|0.2|21|250
hirse|Hirse|hirse,amaranth,buchweizen,dinkel,grünkern,polenta,maisgrieß,grieß|120|4|1|23|150|g
haferkleie|Haferkleie|haferkleie,weizenkleie,flohsamenschalen,leinsamenmehl,weizenmehl,dinkelmehl|350|11|5|60|20
protein_pulver|Proteinpulver|proteinpulver,eiweißpulver,protein shake pulver,casein,vegan protein,erbsenprotein,reisprotein|385|78|6|7|30
mass_gainer|Mass Gainer|mass gainer,weight gainer,gainer,maltodextrin,dextrose,traubenzucker|380|20|4|68|50
kreatin|Kreatin|kreatin,creatin|0|0|0|0|5
supplement|Supplement|bcaa,eaa,glutamin,pre workout,vitamine,omega 3,magnesium|0|0|0|0|5
muesliriegel_pur|Müsliriegel|müsliriegel,getreideriegel,corny,nussriegel,fruchtriegel,energieriegel,datteriegel|400|6|12|65|25
studentenfutter|Studentenfutter|studentenfutter,nussmischung,trailmix,nuss frucht mix,nüsse gemischt|500|13|35|35|30|h30
macadamia|Macadamia|macadamia,pekannüsse,paranüsse,kokosraspeln,kokosflocken,kokosnuss|700|8|72|6|30|h30
marzipan|Marzipan|marzipan,nougat,krokant,persipan,trüffel,praline,pralinen|480|8|25|58|20
milchschokolade|Milchschokolade|milchschokolade,schokolade,schokoriegel milch,riesen,ritter sport,milka,lindt,toblerone|540|7|31|57|25
weisse_schokolade|Weiße Schokolade|weiße schokolade,kinder schokolade,kinderriegel,milchschnitte,duplo,hanuta,knoppers,kinder country|550|6|32|58|25
haribo|Weingummi|weingummi,haribo,fruchtgummi,lakritz,schaumzucker,bonbons,lutscher,kaugummi,gummibärchen|340|6|0.2|77|30
eis_vanille|Vanilleeis|vanilleeis,eis,speiseeis,eiscreme,schokoeis,magnum,cornetto,milchspeiseeis,sorbet,fruchteis,eis am stiel|210|3.5|11|24|100
eis_ben_jerrys|Eiscreme Premium|ben and jerrys,ben & jerry,häagen dazs,cookie dough eis,premium eis|270|4|15|30|100
apfelkuchen_pur|Obstkuchen|obstkuchen,kirschkuchen,erdbeerkuchen,streuselkuchen,bienenstich,donauwelle,käsekuchen stück,sachertorte,schwarzwälder|290|4|13|40|120
tiramisu|Tiramisu|tiramisu,panna cotta,mousse au chocolat,schokomousse,crème brûlée,creme brulee|270|5|17|25|120
chips_paprika|Kartoffelchips|kartoffelchips,pringles,funnyfrisch,tortilla chips,nachos,erdnuss chips,snack chips,crisps|530|6|33|50|30
salzbrezeln|Salzbrezeln|salzbrezeln,laugengebäck,cracker,salzcracker,reiscracker,gemüsechips,brotchips|420|10|10|72|25
oliven_schwarz|Schwarze Oliven|schwarze oliven,grüne oliven,kalamata,antipasti,eingelegte tomaten,getrocknete tomaten,peperoni,gewürzgurke,essiggurke|120|1|12|2|30
cornichons|Gewürzgurken|gewürzgurken,cornichons,saure gurken,sauerkraut,rote bete glas,silberzwiebeln,mixed pickles|20|1|0.2|3|50
kichererbsen_dose|Kichererbsen aus der Dose|kichererbsen dose,kichererbsen gekocht,kichererbsen abgetropft|120|8|2.5|15|130|g
kidneybohnen|Kidneybohnen|kidneybohnen,weiße bohnen,schwarze bohnen,bohnen dose,baked beans,bohnen gekocht,wachsbohnen|105|7|0.5|15|130|g
linsen_gekocht|Linsen gekocht|linsen gekocht,rote linsen,belugalinsen,tellerlinsen,dal,dhal,linsen dose|115|9|0.4|16|150|g
edamame|Edamame|edamame,sojabohnen,sojaschnetzel,tempeh,seitan,veganes hack,vegane wurst,veggie burger,fleischersatz|140|13|6|8|100
tofu_natur|Tofu natur|tofu natur,räuchertofu,seidentofu,tofu gebraten,tofuwürstchen|120|13|7|2|125
falafel_pur|Falafel|falafelbällchen,falafel bällchen,kichererbsenbällchen,veggie bällchen|330|13|18|32|25
hummus_pur|Hummus|hummus,kichererbsenpüree,baba ganoush,auberginenpüree|230|7|16|15|40
sauerkraut|Sauerkraut|sauerkraut,rotkohl glas,krautsalat,coleslaw,weißkraut|20|1.4|0.2|3|150
karotten_gekocht|Karotten gekocht|karotten gekocht,möhren,möhren gekocht,rüebli,gelbe rüben,petersilienwurzel,pastinake,sellerie,knollensellerie|35|1|0.3|6|100|g
mais_dose|Mais aus der Dose|mais dose,maiskolben,popcornmais,zuckermais|85|3|1.2|15|100
pilze_gebraten|Pilze gebraten|pilze,pfifferlinge,steinpilze,austernpilze,shiitake,champignons gebraten,pilzpfanne|60|3|4|2|100|g
paprika_rot|Rote Paprika|rote paprika,gelbe paprika,spitzpaprika,paprikaschote,snackpaprika|30|1|0.3|6|150
tomaten_cherry|Cherrytomaten|cherrytomaten,datteltomaten,strauchtomaten,fleischtomaten,tomaten,rispentomaten|18|0.9|0.2|3|100
salat_gemischt|Gemischter Salat|gemischter salat,beilagensalat,grüner salat,eisbergsalat,rucola,feldsalat,romanasalat,babyspinat,kopfsalat,endivien,chicoree|15|1.3|0.2|2|80
gemuesepfanne_pur|Gemüsepfanne|gemüsepfanne,ratatouille,ofengemüse,grillgemüse,gemüseauflauf,gemüsecurry|75|2|4|7|250|z
suesskartoffel_pommes|Süßkartoffelpommes|süßkartoffelpommes,süßkartoffel pommes,sweet potato fries,gemüsepommes|170|2|6|27|150
pommes_ofen|Ofenpommes|ofenpommes,backofenpommes,tiefkühlpommes,airfryer pommes,pommes frites|150|3|5|24|150
gnocchi_pfanne|Gnocchi|gnocchi pfanne,kartoffelgnocchi,spätzle pfanne,schupfnudeln,krautfleckerl,käsespätzle|165|5|5|25|250
lasagne_pur|Lasagne|lasagne,cannelloni,tortellini sahne,nudelauflauf,nudelgratin,makkaroni käse,mac and cheese,macaroni cheese|150|8|7|14|350|z
bolognese_pur|Bolognese Sauce|bolognese sauce,hackfleischsauce,ragù,ragout,sugo carne,spaghetti sauce|110|8|6|6|150|z
carbonara_pur|Carbonara|carbonara,spaghetti carbonara,pasta carbonara,pasta alfredo,spaghetti aglio e olio,pasta pesto,pasta arrabiata|180|7|8|20|350|z
risotto_pilz|Risotto|risotto,pilzrisotto,paella,reispfanne,reisauflauf,gebratener reis,nasi goreng,jambalaya|150|4|5|22|300|z
curry_haehnchen|Hähnchencurry|hähnchencurry,chicken curry,butter chicken,tikka masala,thai curry,rotes curry,grünes curry,kokoscurry,curry reis|140|9|7|10|350|z
pad_thai|Pad Thai|pad thai,gebratene nudeln,chow mein,wokgericht,wokpfanne,ramen suppe,pho,laksa,glasnudelsalat|150|7|5|20|350|z
sushi_pur|Sushi|sushi,maki,nigiri,lachs sushi,sushi rolle,california roll,sashimi,poke bowl|150|6|3|26|200
burger_pur|Burger|hamburger menü,cheeseburger,fast food burger,chickenburger,veggie burger fertig|255|13|12|24|220
nuggets_pur|Chicken Nuggets|chicken nuggets,nuggets,crispy chicken,hähnchen nuggets,chicken tenders,schnitzel paniert|250|15|15|14|120
hotdog|Hotdog|hotdog,hot dog,bockwurst brötchen,döner teller,gyros teller,dürüm,kebab|250|11|14|20|200
pizza_margherita|Pizza Margherita|pizza margherita,pizza margarita,steinofenpizza,tiefkühlpizza,pizza schinken,pizza tonno,pizza funghi|240|10|9|30|350
flammkuchen_pur|Flammkuchen|flammkuchen,tarte flambée,quiche,quiche lorraine,pizzabrötchen,pizzaschnecke,zwiebelkuchen|260|8|14|26|250
maultaschen_pur|Maultaschen|maultaschen,ravioli,tortelloni,piroggen,teigtaschen,empanadas,samosa,frühlingsrollen,dim sum,gyoza|190|8|7|23|200
suppe_linsen|Linsensuppe|linsensuppe,erbsensuppe,gulaschsuppe,kartoffelsuppe,bohnensuppe,eintopf,zwiebelsuppe,brühe mit einlage|65|4|2|8|350|f
miso|Misosuppe|misosuppe,miso,wantan suppe,hühnersuppe nudeln,tomatensuppe sahne,kürbissuppe kokos|35|2.5|1|4|250|f
babybrei|Obstbrei|obstbrei,apfelmus,fruchtmus,quetschie,babybrei,fruchtpüree,kompott,obstsalat|55|0.4|0.2|13|100
obstsalat|Obstsalat|obstsalat,fruchtsalat,melonenschale,früchtebecher,fruchtspieß|50|0.7|0.2|11|150
zitrone|Zitrone|zitrone,limette,zitronensaft,limettensaft,ingwer,knoblauch,chili,petersilie,basilikum,schnittlauch|30|1|0.3|5|20
kaki|Kaki|kaki,sharonfrucht,litschi,maracuja,papaya,guave,granatapfel,drachenfrucht,sternfrucht,passionsfrucht|70|0.6|0.3|16|150
clementine|Clementine|clementine,satsuma,mandarinen,orangen,blutorange,pomelo|45|0.8|0.2|10|70
trauben_rot|Trauben|trauben,rote trauben,grüne trauben,weintrauben,sultaninen|70|0.7|0.2|16|100
johannisbeeren|Johannisbeeren|johannisbeeren,stachelbeeren,brombeeren,cranberries,preiselbeeren,holunderbeeren,aronia,goji|45|1|0.4|8|100
rhabarber|Rhabarber|rhabarber,rhabarberkompott,quitte,mirabellen,reineclauden,hagebutte|25|0.9|0.1|4|100
banane_getrocknet|Bananenchips|bananenchips,trockenfrüchte mix,dörrobst,apfelchips,fruchtleder,mangostreifen,trockenmango,feigen getrocknet|340|2|10|60|30
orangensaft_frisch|Orangensaft|orangensaft,multivitaminsaft,traubensaft,grapefruitsaft,tomatensaft,gemüsesaft,karottensaft,smoothie fruchtig|45|0.7|0.2|10|200|f
apfelschorle_pur|Apfelschorle|apfelschorle,saftschorle,schorle,spezi,rhabarberschorle,fassbrause,malzbier,bionade|25|0|0|6|250|f
cola_normal|Cola|cola,coca cola,pepsi,fanta,sprite,limonade,eistee,red bull,monster,energy,gatorade,powerade,isostar|42|0|0|10.6|330|f
cola_zero_pur|Zero Getränk|cola zero,pepsi max,light getränk,diet cola,zero sugar,zero limo,sprite zero,energy zero,mineralwasser mit geschmack|1|0|0|0|330|f
kaffee_milch|Milchkaffee|milchkaffee,latte macchiato,latte,cappuccino,flat white,café au lait,cortado,chai latte,kakao getränk|45|2.5|2|4|250|f
kaffee_schwarz|Schwarzer Kaffee|kaffee schwarz,espresso,filterkaffee,americano,schwarztee,grüntee,kräutertee,früchtetee,matcha|2|0.2|0|0|200|f
heisse_schokolade|Heiße Schokolade|heiße schokolade,trinkschokolade,kakao,kaba,nesquik,ovomaltine,milchshake,shake,iced coffee|75|3|2.5|10|250|f
proteinshake_fertig|Proteinshake|proteinshake,protein shake,eiweißshake,milchshake protein,muscle milk,fertig shake,whey shake|65|10|1.5|3|330|f
hafermilch_barista|Haferdrink Barista|hafermilch,haferdrink barista,oatly,alpro hafer,pflanzenmilch,reisdrink,erbsendrink,kokosmilch trinken|50|1|2|7|250|f
kokosmilch|Kokosmilch Dose|kokosmilch,kokoscreme,kokosmilch dose,coconut milk,kokoswasser|180|1.5|18|3|100
wasser_sprudel|Wasser|wasser,mineralwasser,leitungswasser,sprudel,tonic water zero,soda|0|0|0|0|250|f
tonic|Tonic Water|tonic,tonic water,bitter lemon,ginger ale,schweppes,ginger beer|35|0|0|8.5|200|f
radler_pur|Alsterwasser|alsterwasser,bier mix,biermischgetränk,cola bier,diesel|40|0.2|0|7|500|f|a2
weissbier|Weißbier|weissbier,hefeweizen,kristallweizen,dunkles bier,pils fass,kölsch,altbier,craft beer,ipa|45|0.5|0|3|500|f|a3.8
bier_alkoholfrei_pur|Bier alkoholfrei|alkoholfreies weizen,0 0 bier,erdinger alkoholfrei,clausthaler|23|0.4|0|5|500|f
sekt|Sekt|sekt,prosecco,champagner,cava,secco,aperol,aperol spritz,hugo,lillet,spritz|75|0.2|0|6|125|f|a8
cocktail|Cocktail|cocktail,mojito,caipirinha,gin tonic,moscow mule,long island,piña colada,cuba libre,whisky cola,wodka redbull|130|0.2|0|14|200|f|a7
likoer|Likör|likör,baileys,amaretto,jägermeister,eierlikör,kräuterlikör,schnaps,obstler,klarer|300|0|0|25|40|f|a28
glühwein|Glühwein|glühwein,punsch,feuerzangenbowle,eierpunsch,heißer apfelwein,apfelwein,most,cidre,cider|90|0.1|0|12|200|f|a5
artischocke|Artischocke|artischocke,artischockenherzen,mangold,pak choi,chinakohl,wirsing gekocht,grünkohl,palmkohl,rosenkohl|35|3|0.3|4|100
fenchel|Fenchel|fenchel,staudensellerie,stangensellerie,sellerie stange,mairübe,topinambur,schwarzwurzel,knollenfenchel|30|1.2|0.2|5|150
kuerbis_hokkaido|Hokkaido|hokkaidokürbis,butternutkürbis,muskatkürbis,kürbisspalten,kürbispüree|30|1|0.1|6|200
okra|Okra|okra,süßkartoffel gebacken,maniok,yams,taro,plantain,kochbanane|80|2|0.3|18|100
algen|Nori|nori,noriblätter,wakame,algen,spirulina,chlorella,seetang,kombu|45|6|0.7|5|5
rucola_pesto|Pesto rosso|pesto rosso,rotes pesto,basilikumpesto,pesto genovese,bärlauchpesto|480|5|47|8|20
rote_zwiebel|Rote Zwiebel|rote zwiebel,schalotte,frühlingszwiebel,lauchzwiebel,knoblauchzehe,zwiebeln|35|1.2|0.2|7|60
avocado_halbe|Avocadoaufstrich|avocadoaufstrich,avocadobrot|160|2|15|2|100
apfel_gross|Apfel gross|apfel gross,äpfel,boskop,elstar,granny smith,braeburn,pink lady,bratapfel,gala|52|0.3|0.2|11|180
birne_pur|Birne|williams christ,conference,nashi,quitte roh,birnenstück|55|0.4|0.1|12|170
honigmelone_stueck|Melonenstück|melonenstück,galiamelone,charentais,wassermelone stück,melone stück,zuckermelone stück|35|0.7|0.2|8|250
pflaumen_getrocknet|Backpflaumen|backpflaumen,trockenpflaumen,trockenaprikosen,getrocknete aprikosen,feigen trocken,datteln getrocknet,rosinen trocken|240|2.5|0.5|55|30
cranberry_getrocknet|Cranberries getrocknet|getrocknete cranberries,gojibeeren getrocknet,maulbeeren,kirschen getrocknet,heidelbeeren getrocknet|310|0.5|1|78|30
pinienkerne|Pinienkerne|pinienkerne,mandelstifte,mandelblättchen,gehackte nüsse,gemahlene mandeln,nusskerne,sesam,mohn|650|14|62|10|15
sesam|Sesam|sesamsamen,hanfsamen,hanfprotein,mohnsamen,schwarzkümmel,leinsamen geschrotet,kürbiskerne geröstet|580|20|50|12|10
erdnuesse_gesalzen|Erdnüsse gesalzen|erdnüsse gesalzen,erdnüsse geröstet,gesalzene nüsse,salzmandeln,gesalzene cashews,studentenfutter gesalzen|600|25|50|12|30|h30
kastanien|Maronen|maronen,esskastanien,kastanien,maronenpüree,kastanienreis|190|3|2|40|50
kokosraspel|Kokosraspel|kokosraspeln,geraspelte kokosnuss,kokoschips,kokosflocken geröstet,desiccated coconut|640|6|62|7|10
zartbitter_70|Zartbitterschokolade 70|zartbitter 70,bitterschokolade,edelbitter,kakaonibs,backkakao,kakaopulver,kakao pulver|550|8|40|35|20
backpulver|Backzutaten|backpulver,natron,speisestärke,vanillezucker,gelatine,hefe,trockenhefe,vanillepuddingpulver|300|5|1|65|5
paniermehl|Paniermehl|paniermehl,semmelbrösel,panko,cornflakes panade,mehl zum panieren|370|12|2|72|20
suessstoff|Süßstoff|süßstoff,stevia,sucralose,zuckerersatz,tafelsüße|0|0|0|0|1
kaffeeweisser|Kaffeeweißer|kaffeeweißer,kaffeesahne light,sojasahne,hafercreme,kochcreme,pflanzensahne,hafer cuisine|190|1|18|4|10
gemuesebruehe|Gemüsebrühe|gemüsebrühe,brühwürfel,fond,hühnerbrühe,rinderbrühe,instantbrühe,suppenwürfel|10|0.5|0.3|1|250|f
tafelspitz|Tafelspitz|tafelspitz,suppenfleisch,siedfleisch,pulled pork,pulled beef,braten kalt,roastbeef|170|27|7|0|150|g
gyros_pur|Gyrosfleisch|gyrosfleisch,gyros,schawarma,döner fleisch,dönerfleisch,hähnchen döner fleisch|230|18|17|2|150
frikadelle_pur|Bulette|bulette,hackbällchen,fleischbällchen,köttbullar,hackbraten,fleischpflanzerl,fleischküchle,boulette|230|16|16|7|80
schnitzel_wiener|Wiener Schnitzel|wiener schnitzel,zigeunerschnitzel,rahmschnitzel,cordon bleu,schweineschnitzel paniert,kassler,kasseler|260|20|16|9|180
rouladen_fertig|Rouladen|rouladen fertig,rindsroulade,gulasch rind,rindergulasch,schmorbraten,schweinegulasch,eisbein,haxe,schweinshaxe|220|25|13|1|250|g
grillwurst|Grillwurst|grillwurst,nürnberger,rostbratwurst,thüringer,krakauer,knacker,mettwürstchen,bratwurst grill,wurst gebraten|300|13|27|2|100
fischstaebchen_pur|Fischstäbchen|fischstäbchen,backfisch,fischfilet paniert,fish and chips,fischburger,backfischfilet,schlemmerfilet|200|12|9|18|30
lachsfilet_roh|Lachsfilet roh|lachsfilet roh,lachs roh,wildlachs,zuchtlachs,lachssteak,forellenfilet|200|20|13|0|150|r
raeuchertofu|Räuchertofu|räuchertofu,tofu geräuchert,tofu mariniert,veganer aufschnitt,vegane salami,sojawurst,vegane bratwurst|190|17|12|2|100
quorn|Quorn|quorn,mykoprotein,beyond meat,beyond burger,impossible burger,planted,rügenwalder veggie,vegane nuggets|200|13|10|11|100
rinderhack_mager|Rinderhack mager|rinderhack mager,hackfleisch mager,tatar,hack 5 prozent,beef hack,magerhack|130|21|5|0|150|r
eiweissbrot_pur|Eiweißbrot|eiweißbrot,proteinbrot,lowcarb brot,low carb wrap,lowcarb toast|180|25|5|8|45
proteinpancakes|Proteinpfannkuchen|proteinpancakes,protein pancakes,proteinwaffeln,protein porridge,protein brownie,proteinkuchen|190|14|6|20|150
chia_pudding|Chia Pudding|chia pudding,overnight chia,chiapudding,quarkspeise,quark mit früchten,joghurt mit müsli,bircher müsli,bircher|130|7|5|13|200
bowl_acai|Acai Bowl|acai bowl,açaí bowl,smoothie bowl,fruchtbowl,granola bowl,porridge bowl|140|3|5|22|300
reiskuchen|Reiskuchen|reiskuchen,puffreis,maiswaffel,popcorn kuchen,dinkelwaffel,reiswaffeln|380|8|2.5|80|10
lebkuchen|Lebkuchen|lebkuchen,spekulatius,dominosteine,stollen,christstollen,printen,zimtsterne,vanillekipferl,plätzchen weihnachten|400|5|12|68|25
kaiserschmarrn_pur|Süße Hauptspeise|germknödel,dampfnudeln,milchreis zimt,apfelpfannkuchen,topfenstrudel,marillenknödel,quarkkeulchen|220|6|7|33|250
bratkartoffeln_speck|Bratkartoffeln mit Speck|bratkartoffeln speck,kartoffelpfanne,kartoffelsalat essig|160|4|8|18|250|z
falafel_wrap|Wrap|falafelwrap,hähnchenwrap,chicken wrap,veggie wrap,döner wrap,wrap gefüllt,burrito bowl|210|10|8|24|220
kebab_teller|Dönerteller|dönerteller,kebabteller,gyrosteller,schawarmateller,grillteller,mixed grill,schnitzelteller|190|12|11|11|450|z
reis_gemuese_huhn|Hähnchen mit Reis|hähnchen reis,hühnchen reis,reis hähnchen gemüse,chicken rice,hähnchenbrust reis brokkoli,mealprep,meal prep|140|13|2|18|400|z
nudelsalat|Nudelsalat|nudelsalat,kartoffelsalat mayo,wurstsalat,eiersalat,thunfischsalat,fleischsalat,griechischer salat,caesar salat,couscous salat|200|5|14|14|200
ofenfeta|Ofenfeta|ofenfeta,gebackener feta,schafskäse gebacken,halloumi gegrillt,käse überbacken,überbackenes|240|13|19|4|150|z
shakshuka|Shakshuka|shakshuka,eier in tomatensauce,menemen,tortilla de patatas,spanische tortilla,frittata|130|8|8|7|250|z
ananas_dose|Ananas aus der Dose|ananas dose,pfirsich dose,pfirsiche dose,mandarinen dose,fruchtcocktail,birnen dose,kirschen dose|65|0.4|0.1|15|100
rosenkohl_pur|Brokkoli gedünstet|brokkoli gedünstet,blumenkohl gedünstet,gemüse gedünstet,gemüse gekocht,dünstgemüse,tk gemüse gedünstet|35|3|0.4|4|150|g
gruenkohl_pur|Grünkohl mit Pinkel|grünkohl mit pinkel,grünkohleintopf,steckrübeneintopf,erbseneintopf,serbische bohnensuppe,pichelsteiner|110|6|7|6|350|z
spargel_gekocht|Spargel gekocht|spargel gekocht,grüner spargel,weißer spargel,spargel mit schinken,spargel hollandaise|25|2.4|0.2|2|250|g
hollandaise|Sauce Hollandaise|sauce hollandaise,hollandaise,bechamel,béchamel,mehlschwitze,rahmspinat,käsesauce,sahnesauce|280|3|28|4|50
rahmspinat_pur|Rahmspinat|rahmspinat,spinat gekocht,blattspinat,spinat tiefkühl,spinat sahne,spinatlasagne|55|3.3|3.5|2.5|150|z
bohnen_chili|Chili sin Carne|chili sin carne,bohneneintopf,veggie chili,linsenbolognese,linsen curry,kichererbsencurry,dal tadka|115|6|3|15|350|z
tortilla_chips_dip|Nachos mit Käse|nachos mit käse,nachos käse,loaded nachos,quesadilla,tacos,taco shell,fajita,enchilada,burrito|290|10|15|28|200
pita_gyros|Gyros Pita|gyros pita,pita gyros,souvlaki,souvlaki pita,kebab pita,falafel pita,döner tasche|220|12|9|22|250
ei_benedict|Eggs Benedict|eggs benedict,avocado toast,toast mit ei,spiegelei toast,bagel mit lachs,lachsbrötchen,bagel frischkäse|230|11|12|20|200
cremesuppe|Cremesuppe|cremesuppe,spargelcremesuppe,brokkolicremesuppe,champignoncremesuppe,kartoffelcremesuppe,maronensuppe|60|1.5|4|5|300|f
lachs_brot|Lachsbrot|lachsbrot,räucherlachsbrot,matjesbrötchen,fischbrötchen,krabbenbrot,thunfischbrot,thunfischsandwich|230|14|9|22|150
sandwich_pur|Sandwich|sandwich,club sandwich,sub,belegtes sandwich,panini,baguette belegt,ciabatta belegt|230|11|8|28|220
mueslibrot|Quark mit Banane|quark banane,quark honig,quark nüsse,quark erdbeeren,quark mit früchten,skyr banane,skyr beeren,skyr müsli|110|11|1|14|250
rinderwurst|Rindswurst|rindswurst,geflügelwurst,putenwurst,hähnchenwurst,geflügelsalami,putensalami,hähnchen salami,geflügelleberwurst|180|16|12|1|20
rotkohl_apfel|Rotkohl mit Apfel|rotkohl apfel,apfelrotkohl,blaukraut apfel,gemüsebeilage,beilage gemüse,rotkraut|55|1.3|2|8|150|z
kuerbis_ofen|Ofenkürbis|ofenkürbis,ofenhokkaido,backofengemüse,ofenkarotten,ofenpaprika,gebackener kürbis,gerösteter blumenkohl|70|2|3|8|200|z
bananenbrot|Bananenbrot|bananenbrot,bananenkuchen,karottenkuchen,zucchinibrot,nussbrot,protein bananenbrot,zitronenkuchen|330|5|14|46|80
zimtschnecke|Zimtschnecke|zimtschnecke,cinnamon roll,hefeschnecke,mohnschnecke,nussschnecke,hefezopf,hefekranz,butterzopf,rosinenbrötchen|370|7|14|53|90
croque|Croque|croque,croque monsieur,toast hawaii,überbackener toast,schinkentoast,käsetoast,grilled cheese|290|14|16|22|150
nussecke|Nussecke|nussecke,florentiner,haferflockenkeks,müsliriegel selbstgemacht,flapjack,energyballs,bliss balls,dattelkugeln|430|7|21|52|40
skyr_natur|Skyr natur|skyr natur,skyr pur,isländischer joghurt,quark natur,magerquark natur,hüttenkäse natur,proteinjoghurt|63|11|0.2|4|150
joghurt_dessert|Joghurt Dessert|joghurt dessert,milchreis fertig,müllerreis,grießpudding fertig|120|3.5|3.5|18|150
tiefkuehl_pizza_ham|Tiefkühlpizza Salami|tiefkühlpizza salami,tk pizza,pizza salami tk,pizza hawaii,pizza speciale,pizza diavolo,pizza prosciutto|250|10|11|28|330
eiskaffee|Eiskaffee|eiskaffee,iced latte,frappé,frappuccino,milchkaffee eis,affogato,irish coffee|110|2.5|4|16|300|f
couscous_salat|Taboulé|taboulé,tabouleh,linsensalat,bulgursalat,quinoasalat,kichererbsensalat,bohnensalat|130|4|5|17|200
sellerie_schnitzel|Selleriesschnitzel|selleriesschnitzel,blumenkohlsteak,gemüseschnitzel,gemüsebratling,veggie schnitzel,gemüsepuffer,kartoffelpuffer,reibekuchen|200|4|11|22|120
rinderfilet_steak_gegrillt|Steak gegrillt|steak gegrillt,rumpsteak gebraten,rindersteak gebraten,steak medium,hüftsteak gebraten,flanksteak,tomahawk|210|28|10|0|200|g
lammkeule_gegart|Lammkeule gegart|lammkeule gegart,lammbraten,lammgulasch,lammkotelett gebraten,gyros lamm,kofta,köfte,adana|240|27|14|0|150|g
hirschfleisch|Wild|hirsch,reh,wildschwein,wildgulasch,hase,kaninchen,fasan,wachtel,strauß|120|23|2.5|0|150|r
leber|Leber|leber,hühnerleber,kalbsleber,leberwurst frisch,herz,niere,zunge,blutwurst,sülze|140|20|5|2|100
gans_keule|Gänsekeule|gänsekeule,entenkeule,martinsgans,weihnachtsgans,gänsebraten,entenbraten,peking ente|320|22|25|0|200|g
fisch_gebacken|Fisch aus dem Ofen|fisch ofen,fischfilet ofen,gebackener fisch,fisch gedünstet,dorade gebraten,lachs ofen,seelachs gebraten|150|22|6|1|180|g
kabeljau_gegart|Kabeljau gegart|kabeljau gegart,kabeljau gebraten,backfisch kabeljau,fish tacos,fischcurry,fischsuppe,bouillabaisse|105|23|1|0|150|g
garnelen_gebraten|Garnelen gebraten|garnelen gebraten,gambas knoblauch,scampi gebraten,garnelenspieß,shrimps gebraten,garnelen curry|130|20|5|1|150|g
thunfisch_steak|Thunfischsteak|thunfischsteak,thunfisch frisch,thunfisch gebraten,tuna steak,schwertfisch,lachs sashimi|140|25|4|0|150|g
eier_senf|Senfeier|senfeier,russische eier,eier in senfsauce,gefüllte eier,deviled eggs,kochei|170|11|13|2|110
pellkartoffel_quark|Pellkartoffeln mit Quark|pellkartoffeln quark,kartoffeln mit quark,quark mit kartoffeln,kartoffel kräuterquark,leinöl quark|110|8|1.5|16|350|z
haferbrei_banane|Haferbrei mit Banane|haferbrei banane,porridge banane,overnight oats banane,haferflocken banane,haferflocken mit milch,müsli mit milch,cornflakes mit milch|110|4|2.5|18|300|z
mueslibrei|Müsli mit Joghurt|müsli joghurt,müsli mit joghurt,granola joghurt,joghurt mit früchten,joghurt honig,joghurt mit nüssen|130|5|4|18|250
rosinenbrot|Rosinenbrot|rosinenbrot,rosinenstuten,milchbrötchen,milchbrot,brioche,hefeteig,süßes brot,toast süß|290|8|6|50|50
kaesebrot_pur|Käse Stulle|käsestulle,käsebrötchen belegt,käsebrot belegt,käse toast,käsesandwich,gouda brot|280|14|13|26|120
wurstbrot_pur|Wurst Stulle|wurststulle,wurstbrötchen,salami brot,schinkenbrot,schinkenstulle,aufschnittbrot,leberwurstbrot|260|11|11|27|120
nutella_brot|Nutellabrot|nutella brot,nutellabrötchen,schokocreme brot,brot mit nutella,toast nutella,marmeladenbrötchen|290|6|11|43|80
honigbrot|Honigbrot mit Butter|honigbrot butter,butterbrot honig,brot mit honig,brot butter marmelade,brötchen mit marmelade,brötchen butter honig|280|5|9|44|80
eisbecher|Eisbecher|eisbecher,spaghettieis,erdbeerbecher,eis mit sahne,eiskugel,eiskugeln,softeis,joghurteis,frozen yogurt|230|3.5|11|29|150
pudding_schoko|Schokoladenpudding|schokoladenpudding,puddingbecher,schokopudding fertig,milchreis schoko,dessertbecher,mousse fertig|130|3.5|4|20|125
quarkbaellchen|Quarkbällchen|quarkbällchen,quarkkeulchen,mutzen,schmalzgebäck,hefeklöße,dampfnudeln süß,nonnenfürzle|330|7|16|40|40
studentenkuchen|Marmorkuchen|marmorkuchen,sandkuchen,rührkuchen,gugelhupf,nusskuchen,zitronenkuchen,biskuit,biskuitrolle,löffelbiskuit|380|5|18|50|80
blaetterteig|Blätterteiggebäck|blätterteig,blätterteigtasche,apfeltasche,schweinsohr,käsestange,käsegebäck,pizzastange,wurstbrötchen blätterteig|420|7|27|38|70
croissant_schoko|Schokocroissant|schokocroissant,pain au chocolat,nuss croissant,mandelcroissant,schokobrötchen,rosinenbrötchen,topfschnecke|420|8|23|44|75
reiswaffel_schoko|Reiswaffeln mit Schokolade|reiswaffeln schoko,reiswaffel schokolade,schoko reiswaffeln,joghurt reiswaffeln,maiswaffeln schoko|450|7|15|72|20
nussmischung_gesalzen|Cashewkerne gesalzen|cashewkerne gesalzen,mandeln gesalzen,mandeln geröstet,nüsse geröstet,gebrannte mandeln,karamellnüsse,erdnüsse karamell|580|17|42|30|30|h30
trockenfleisch_snack|Fleischsnack|fleischsnack,landjäger snack,beef sticks,proteinsnack fleisch,käsesnack,käsewürfel,käsestick,babybel,mini babybel|300|22|23|1|20
oliven_gefuellt|Gefüllte Oliven|gefüllte oliven,oliven mit paprika,antipasti teller,antipasti mix,mezze,mezze teller,vorspeisenteller|150|3|13|5|50
laugengebaeck_belegt|Belegte Laugenstange|belegte laugenstange,laugenbrötchen belegt,laugenbrezel butter,butterbrezel belegt,brezel mit käse|290|10|10|40|120
salat_haehnchen|Salat mit Hähnchenstreifen|salat hähnchen,hähnchensalat,caesar salad hähnchen,salatteller,salat mit thunfisch,salat mit feta,bunter salat,salatbowl|130|11|7|5|300
tomate_mozzarella|Tomate Mozzarella|tomate mozzarella,caprese,insalata caprese,mozzarella tomaten,brokkoli auflauf,gemüse käse auflauf|140|8|10|4|200
reis_ei_gemuese|Eierreis|eierreis,gebratener reis mit ei,reis mit ei,reis mit gemüse,gemüsereis,reispfanne gemüse,fried rice|160|5|5|24|300|z
nudeln_tomatensosse|Nudeln mit Tomatensauce|nudeln tomatensauce,spaghetti tomatensauce,pasta pomodoro,spaghetti napoli,penne arrabiata,nudeln mit sauce,pasta mit sauce|140|5|2.5|25|350|z
kartoffeln_quark_lein|Kartoffelpüree mit Wurst|kartoffelpüree wurst,püree mit bratwurst,stampfkartoffeln,kartoffelbrei,kartoffelstock|120|3|5|16|300|z
bratwurst_broetchen|Bratwurst im Brötchen|bratwurst im brötchen,rostbratwurst brötchen,currywurst brötchen,steak im brötchen,fleischkäsebrötchen,leberkässemmel|280|11|15|26|180
bohnen_speck|Grüne Bohnen mit Speck|grüne bohnen speck,bohnen mit speck,erbsen und möhren,rahmgemüse,buttergemüse,mischgemüse butter|70|2.5|4|6|150|z
kuerbis_risotto|Kürbisrisotto|kürbisrisotto,spargelrisotto,pilzrisotto,tomatenrisotto,gemüserisotto,safranrisotto|150|4|5|23|300|z
`;

type Zusatz = { fluessig?: boolean; state?: "roh" | "gekocht" | "zubereitet"; handvollG?: number; alkoholG?: number };

function zusatzLesen(z: string | undefined): Zusatz {
  const out: Zusatz = {};
  for (const t of String(z ?? "").split(",").map((x) => x.trim()).filter(Boolean)) {
    if (t === "f") out.fluessig = true;
    else if (t === "g") out.state = "gekocht";
    else if (t === "r") out.state = "roh";
    else if (t === "z") out.state = "zubereitet";
    else if (/^h\d+$/.test(t)) out.handvollG = Number(t.slice(1));
    else if (/^a[\d.]+$/.test(t)) out.alkoholG = Number(t.slice(1));
  }
  return out;
}

export const VIELE_FOODS: FoodRef[] = ZEILEN.split("\n")
  .map((z) => z.trim())
  .filter(Boolean)
  .map((z): FoodRef => {
    const [key, label, aliases, kcal, p, f, c, portion, zusatz, extra] = z.split("|");
    // Der Zusatz steht bei Getränken mit Alkohol in der zehnten Spalte.
    const zus = zusatzLesen([zusatz, extra].filter(Boolean).join(","));
    const g = Number(portion);
    return {
      key: key!,
      label: label!,
      aliases: (aliases ?? "").split(",").map((a) => a.trim().toLowerCase()).filter(Boolean),
      per100: { kcal: Number(kcal), proteinG: Number(p), fatG: Number(f), carbsG: Number(c) },
      ...(g > 0 ? { pieceG: g } : {}),
      ...zus,
    };
  });
