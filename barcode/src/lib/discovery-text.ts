import type {Language} from './i18n';
const en={
 title:'Find a barcode or QR code generator',heading:'Find the right code.',intro:'Search by code name or what you need it for. Choose a format, then open its generator.',
 description:'Find QR, EAN, Code 128, Data Matrix and SEPA GiroCode generators. Compare uses and create free PNG or SVG barcode images in your browser.',
 search:'Search barcode and QR code types',placeholder:'For example: QR, warehouse, invoice, EAN …',searchHint:'Searches format names and their typical uses. This is a format finder, not a barcode scanner.',
 matches:'formats',more:'Show more code types',uses:'What is this code used for?',open:'Open generator',
 guideTitle:'Which barcode should I choose?',guideIntro:'Start with the system that will read the code. A link for a smartphone, a product number for a till and a payment for a banking app need different formats.',
 createTitle:'Create barcodes and QR codes online, for free',createBody:'Choose from 108 barcode formats plus SEPA GiroCode. Each format has its own generator with an input field, local preview and optional value caption. You can change the module scale and download the result as PNG or SVG without an account.',
 privacyBody:'The generator creates previews and downloads locally in your browser. A direct image URL is a separate option on the generator page: opening that URL sends its encoded values to the image server. Prefer a local download for confidential contents.',
 exportTitle:'PNG for documents, SVG for scalable graphics',exportBody:'Use PNG when inserting a ready-made image into a document. SVG can be resized as a vector graphic. Keep the white border, avoid stretching the code and test the final printed or displayed image with the intended scanner.',
 limitsTitle:'A barcode image is not an assigned identifier',limitsBody:'Product, publishing, postal and industry formats may require assigned numbers or a prescribed data structure. Generating an image does not register a GTIN, buy postage, issue a valid ticket or execute a payment. Check the rules of the receiving system.',
 sources:'Background on the code types',generatorTitle:'{name} generator',generatorIntro:'Enter a valid value, preview the code locally and download PNG or SVG.',
 faqTitle:'Good to know',faqQuestion:'Is a QR code different from a barcode?',faqAnswer:'A QR code is a two-dimensional barcode. Linear formats such as Code 128 and EAN use bars; QR and Data Matrix use a two-dimensional pattern. Choose the format supported by the device or application that will read it.'
};
type DiscoveryText={ [K in keyof typeof en]:string };
const de:DiscoveryText={
 title:'Barcode- und QR-Code-Generator finden',heading:'Finde den passenden Code.',intro:'Suche nach einem Codenamen oder Einsatzzweck. Wähle ein Format und öffne anschließend den passenden Generator.',
 description:'QR-Code-, EAN-, Code-128-, Data-Matrix- und SEPA-GiroCode-Generator finden. Einsatzzwecke vergleichen und kostenlos PNG- oder SVG-Barcodes im Browser erstellen.',
 search:'Barcode- und QR-Code-Typ suchen',placeholder:'Zum Beispiel: QR, Lager, Rechnung, EAN …',searchHint:'Durchsucht Formatnamen und typische Einsatzzwecke. Das ist eine Formatauswahl, kein Barcode-Scanner.',
 matches:'Formate',more:'Weitere Codetypen anzeigen',uses:'Wofür wird dieser Code verwendet?',open:'Generator öffnen',
 guideTitle:'Welcher Barcode passt zu meinem Vorhaben?',guideIntro:'Entscheidend ist, welches System den Code lesen soll. Ein Link für das Smartphone, eine Produktnummer für die Kasse und eine Überweisung für die Banking-App brauchen unterschiedliche Formate.',
 createTitle:'Barcodes und QR-Codes kostenlos online erstellen',createBody:'Wähle aus 108 Barcodeformaten plus SEPA-GiroCode. Jedes Format hat einen eigenen Generator mit Eingabefeld, lokaler Vorschau und optionaler Beschriftung mit dem codierten Wert. Du kannst die Modulskalierung anpassen und das Ergebnis ohne Konto als PNG oder SVG herunterladen.',
 privacyBody:'Vorschau und Downloads erzeugt der Generator lokal in deinem Browser. Eine direkte Bild-URL ist eine separate Option auf der Generatorseite: Beim Öffnen dieser URL werden die enthaltenen Werte an den Bildserver gesendet. Für vertrauliche Inhalte ist der lokale Download die bessere Wahl.',
 exportTitle:'PNG für Dokumente, SVG für skalierbare Grafiken',exportBody:'PNG eignet sich, wenn du ein fertiges Bild in ein Dokument einsetzen möchtest. SVG lässt sich als Vektorgrafik skalieren. Erhalte den weißen Rand, verzerre den Code nicht und teste das fertige Druckbild oder die Bildschirmanzeige mit dem vorgesehenen Scanner.',
 limitsTitle:'Ein Barcodebild ist noch keine vergebene Kennung',limitsBody:'Produkt-, Verlags-, Post- und Branchenformate können zugeteilte Nummern oder eine festgelegte Datenstruktur voraussetzen. Das Erzeugen eines Bilds registriert keine GTIN, kauft kein Porto, stellt kein gültiges Ticket aus und führt keine Zahlung aus. Prüfe die Vorgaben des Zielsystems.',
 sources:'Hintergrund zu den Codetypen',generatorTitle:'{name}-Generator',generatorIntro:'Gültigen Wert eingeben, den Code lokal ansehen und als PNG oder SVG herunterladen.',
 faqTitle:'Gut zu wissen',faqQuestion:'Ist ein QR-Code etwas anderes als ein Barcode?',faqAnswer:'Ein QR-Code ist ein zweidimensionaler Barcode. Lineare Formate wie Code 128 und EAN verwenden Striche; QR und Data Matrix ein zweidimensionales Muster. Wähle das Format, das das lesende Gerät oder die Anwendung unterstützt.'
};
const es:DiscoveryText={
 title:'Encuentra un generador de códigos de barras o QR',heading:'Encuentra el código adecuado.',intro:'Busca por nombre o por uso. Elige un formato y abre su generador.',
 description:'Encuentra generadores QR, EAN, Code 128, Data Matrix y SEPA GiroCode. Compara usos y crea gratis imágenes PNG o SVG en tu navegador.',
 search:'Buscar un tipo de código de barras o QR',placeholder:'Por ejemplo: QR, almacén, factura, EAN …',searchHint:'Busca nombres de formato y usos habituales. Es un buscador de formatos, no un lector de códigos.',
 matches:'formatos',more:'Mostrar más tipos de código',uses:'¿Para qué se utiliza este código?',open:'Abrir generador',
 guideTitle:'¿Qué código de barras debo elegir?',guideIntro:'Lo importante es el sistema que leerá el código. Un enlace para un móvil, un número de producto para una caja y un pago para una aplicación bancaria necesitan formatos distintos.',
 createTitle:'Crea códigos de barras y QR online gratis',createBody:'Elige entre 108 formatos de código de barras más SEPA GiroCode. Cada formato tiene su generador con campo de entrada, vista previa local y rótulo opcional del valor. Ajusta la escala del módulo y descarga PNG o SVG sin cuenta.',
 privacyBody:'El generador crea las vistas previas y descargas localmente en tu navegador. La URL directa de imagen es una opción separada: abrirla envía sus valores al servidor de imágenes. Para contenidos confidenciales, es preferible la descarga local.',
 exportTitle:'PNG para documentos, SVG para gráficos escalables',exportBody:'Usa PNG para insertar una imagen lista en un documento. SVG permite escalar el gráfico vectorial. Conserva el borde blanco, no deformes el código y prueba la imagen final impresa o en pantalla con el lector previsto.',
 limitsTitle:'Una imagen no es un identificador asignado',limitsBody:'Los formatos comerciales, editoriales, postales y sectoriales pueden exigir números asignados o estructuras de datos concretas. Generar una imagen no registra un GTIN, compra franqueo, emite un billete válido ni ejecuta un pago. Comprueba los requisitos del sistema receptor.',
 sources:'Información sobre los tipos de código',generatorTitle:'Generador de {name}',generatorIntro:'Introduce un valor válido, visualiza el código localmente y descarga PNG o SVG.',
 faqTitle:'Conviene saber',faqQuestion:'¿Un código QR es distinto de un código de barras?',faqAnswer:'Un QR es un código de barras bidimensional. Los formatos lineales como Code 128 y EAN usan barras; QR y Data Matrix usan un patrón bidimensional. Elige el formato compatible con el dispositivo o la aplicación que lo leerá.'
};
const fr:DiscoveryText={
 title:'Trouver un générateur de codes-barres ou QR',heading:'Trouvez le bon code.',intro:'Recherchez un nom de code ou un usage. Choisissez un format, puis ouvrez son générateur.',
 description:'Trouvez les générateurs QR, EAN, Code 128, Data Matrix et SEPA GiroCode. Comparez les usages et créez gratuitement des images PNG ou SVG dans votre navigateur.',
 search:'Rechercher un type de code-barres ou QR',placeholder:'Par exemple : QR, entrepôt, facture, EAN …',searchHint:'Recherche les noms de formats et leurs usages courants. Il s’agit d’un sélecteur de formats, pas d’un lecteur de codes.',
 matches:'formats',more:'Afficher d’autres types de codes',uses:'À quoi sert ce code ?',open:'Ouvrir le générateur',
 guideTitle:'Quel code-barres choisir ?',guideIntro:'Le système qui lira le code est déterminant. Un lien pour smartphone, un numéro de produit pour la caisse et un paiement pour une application bancaire nécessitent des formats différents.',
 createTitle:'Créer gratuitement des codes-barres et QR en ligne',createBody:'Choisissez parmi 108 formats de codes-barres et SEPA GiroCode. Chaque format possède son générateur avec champ de saisie, aperçu local et légende facultative de la valeur. Ajustez l’échelle du module et téléchargez PNG ou SVG sans compte.',
 privacyBody:'Le générateur crée les aperçus et téléchargements localement dans votre navigateur. L’URL directe d’image est une option séparée : son ouverture transmet ses valeurs au serveur d’images. Pour les contenus confidentiels, préférez le téléchargement local.',
 exportTitle:'PNG pour les documents, SVG pour les graphiques redimensionnables',exportBody:'Utilisez PNG pour insérer une image prête dans un document. SVG permet de redimensionner le graphique vectoriel. Conservez la bordure blanche, ne déformez pas le code et testez l’image finale imprimée ou affichée avec le lecteur prévu.',
 limitsTitle:'Une image n’est pas un identifiant attribué',limitsBody:'Les formats commerciaux, éditoriaux, postaux et sectoriels peuvent exiger des numéros attribués ou une structure précise. Générer une image n’enregistre pas de GTIN, n’achète pas d’affranchissement, n’émet pas de billet valide et n’exécute pas de paiement. Vérifiez les exigences du système destinataire.',
 sources:'En savoir plus sur les types de codes',generatorTitle:'Générateur {name}',generatorIntro:'Saisissez une valeur valide, affichez le code localement et téléchargez PNG ou SVG.',
 faqTitle:'Bon à savoir',faqQuestion:'Un code QR est-il différent d’un code-barres ?',faqAnswer:'Un QR est un code-barres bidimensionnel. Les formats linéaires comme Code 128 et EAN utilisent des barres ; QR et Data Matrix un motif bidimensionnel. Choisissez le format accepté par l’appareil ou l’application qui le lira.'
};
export const discoveryText:Record<Language,DiscoveryText>={en,de,es,fr};
