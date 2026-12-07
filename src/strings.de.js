// All German copy lives here, as pure data — imported by the browser
// runtime (src/i18n.js) and by the build-time prerenderer
// (scripts/prerender-de.mjs) that bakes /de, /de/product … from the built
// English pages. No browser APIs in this file. Written as native,
// conversion-focused German — not a literal translation of the English page.

export const TITLE_DE = 'Ocur — das KI-Betriebssystem für Unternehmen';
export const OG_TITLE_DE = 'Ocur — das KI-Betriebssystem für Unternehmen';
export const DESC_DE =
  'Das KI-Betriebssystem für Unternehmen: Ocur beantwortet E-Mails und Anrufe, erledigt die Arbeit direkt in deinen Tools und führt Versprechen, Geld und Pipeline als lebende Register. Kostenlos starten.';

// Link-Vorschau (X, WhatsApp, iMessage, LinkedIn). Kürzer als DESC_DE, weil X
// die Beschreibung in der Karte hart abschneidet. Das Kartenbild dazu ist
// public/og-de.jpg (siehe scripts/gen-og.mjs).
export const TWITTER_DESC_DE =
  'Ocur beantwortet E-Mails und Anrufe, erledigt die Arbeit direkt in deinen Tools und führt Versprechen, Geld und Pipeline als lebende Register. Kostenlos starten — ohne Kreditkarte.';

export const OG_ALT_DE =
  'Ocur — „Weniger Routine. Mehr Unternehmen.“ in großer Schrift auf hellem Grund, die zweite Zeile in den Farben des Spektrums; auf den Worten liegt eine Linse aus klarem Glas. Darunter: Das KI-Betriebssystem für Unternehmen. Es beantwortet E-Mails und Anrufe, arbeitet in den Tools, die du schon nutzt — und fragt, bevor etwas Wichtiges passiert.';

// The founder's booking page — the same href every data-book link carries
// (src/site.js). Only inline sentence links need it here; the other German
// labels swap text inside existing links.
const BOOK_URL = 'https://api.ocur.ai/api/book/gJM0Hx8-5SY';

// Each marketing page's German title and description, keyed by its English
// path (scripts/prerender-de.mjs writes them into /de, /de/product …). The
// home page keeps the constants above for its link preview.
export const PAGES_DE = {
  '/': { title: TITLE_DE, description: DESC_DE },
  '/product': {
    title: 'Ocur — so funktioniert das KI-Betriebssystem',
    description:
      'Sieh zu, wie Ocur einen Job vom ersten Satz bis zum Ergebnis erledigt: Fakten prüfen, in deinen Tools arbeiten, anrufen und berichten — mit lebenden Registern und deiner Freigabe bei allem Wichtigen.',
  },
  '/pricing': {
    title: 'Ocur Preise — Pläne für dich und dein Unternehmen',
    description:
      'Allein kostenlos starten oder das ganze Unternehmen auf ein Ocur bringen: unbegrenzt viele Menschen, ein gemeinsamer Credit-Pool und KI-Worker. Solo ab 0 €, Business ab 399 € im Monat.',
  },
  '/faq': {
    title: 'Ocur FAQ — Fragen, beantwortet',
    description:
      'Klare Antworten zu Ocur: der kostenlose Plan, unterstützte Tools, Freigaben, was bei Fehlern passiert, deine Daten und die Abrechnung.',
  },
  '/contact': {
    title: 'Kontakt — sprich mit Ocur oder buch eine Demo',
    description:
      'Frag nach einem Plan, einer Einrichtung für dein Team oder dem ersten Job für Ocur — der Gründer liest jede Nachricht persönlich. Oder buch eine 30-minütige Live-Führung.',
  },
};

// the Ocur mark in front of Ocur's reply in the work window
const MARK = '<svg aria-hidden="true"><use href="#pz-mark" /></svg>';
const ARROW = '<span aria-hidden="true">→</span>';
const OUT = '<span aria-hidden="true">↗</span>';

// selector → replacement innerHTML. A string applies to every match; an
// array applies element-by-element in DOM order (null leaves one as it is).
// Every page gets the whole list, so a selector names its page
// ([data-page="…"] on <body>) or its section wherever a class is shared.
// The nav, phone menu and footer are not here: scripts/lib/chrome.mjs draws
// them in German at build time.
export const DE = [
  // ------------------------------------------------ the last word (shared)
  ['.pz-final-title', '<span>Führ dein Unternehmen —</span> <span class="pz-light">nicht deinen Posteingang.</span>'],
  ['.pz-final .pz-btn span', ['Kostenlos starten', 'Live-Demo buchen']],
  ['.pz-final .pz-micro', 'Free-Plan · Keine Kreditkarte · Keine Frist'],
  ['.pz-final-alt', 'Fragen? <a class="pz-link" href="/contact#talk">Sprich mit uns</a>'],

  // --------------------------------------------------------------- home
  // the opening: one promise and two actions
  ['.pz-hero-line', ['Weniger Routine.', 'Mehr Unternehmen.']],
  [
    '.pz-hero-sub',
    'Das KI-Betriebssystem für Unternehmen. Es beantwortet E-Mails und Anrufe, arbeitet in den Tools, die du schon nutzt — und fragt, bevor etwas Wichtiges passiert.',
  ],
  ['.pz-hero-cta .pz-btn span', ['Kostenlos starten', 'Demo buchen']],
  ['.pz-hero-micro', 'Free-Plan · Keine Kreditkarte'],
  ['.pz-hero-cue', '<i></i>Scrollen'],

  // one sentence
  [
    '.pz-say-text',
    'Ocur beantwortet E-Mails und Anrufe, erledigt die Arbeit direkt in den Tools, die du schon nutzt, und führt Versprechen, Geld und Pipeline als lebende Register. <span class="pz-say-end">Die Grenzen setzt du.</span>',
  ],

  // the work window (home and product): four jobs, one after another
  ['#work .pz-label', 'Ocur bei der Arbeit'],
  ['#pz-work-title', 'Gesagt. <span class="pz-dim">Getan.</span>'],
  ['#work .pz-lede', 'Einmal sagen — in ganz normaler Sprache. Kein Prompt-Engineering.'],
  ['.pz-tabs [role="tab"]', ['Rechnungen', 'Leads', 'Anrufe', 'Autopilot']],
  ['.pz-state-run', 'Arbeitet'],
  ['.pz-state-done', 'Erledigt'],
  [
    '.pz-ask',
    [
      'Mahn alle Rechnungen an, die seit über 30 Tagen offen sind.',
      'Beantworte neue Leads innerhalb von fünf Minuten — und buch die guten.',
      'Nimm heute Nachmittag meine Anrufe an — ich bin in der Werkstatt.',
      'Jeden Werktag um 6: Posteingang leeren, Rechnungen verschicken, mich auf WhatsApp briefen.',
    ],
  ],
  [
    '.pz-reply',
    [
      `${MARK}Mach ich — erst die Zahlen, dann die Erinnerungen.`,
      `${MARK}Mach ich — ich antworte, sobald sie reinkommen.`,
      `${MARK}Alles klar — ich gehe ran.`,
      `${MARK}Läuft — jeden Werktag um 06:00.`,
    ],
  ],
  [
    '.pz-steps li > strong',
    [
      '4 überfällige Rechnungen · 9.850&nbsp;€',
      'Erinnerungen verschickt — in deinem Ton',
      'Ruft Weber &amp; Co. an — Rechnung #1043',
      '3 neue Leads über deine Website',
      'Geprüft · 2 passen zu euch',
      'Demo gebucht · Nordwerk GmbH',
      'Bäckerei Schmidt · Bestellung für Samstag',
      '200 Brötchen gegen den Bestand geprüft',
      'Zusammenfassung an dich geschickt',
      'Posteingang: 38 erledigt · 3 brauchen dich',
      '7 Rechnungen verschickt · 12.640&nbsp;€',
      'Morgen-Briefing gesendet',
    ],
  ],
  [
    '.pz-steps li > span:not(.pz-step-ico)',
    [
      'Aus deinen Büchern',
      '4 E-Mails · Gmail',
      '45 Tage überfällig',
      'Posteingang',
      'Pipeline aktualisiert',
      'Di. 14:00',
      'Angenommen · 01:42',
      'Vorrätig · reserviert',
      'WhatsApp',
      '06:02',
      '06:09',
      '06:12',
    ],
  ],
  ['.pz-result-k', ['Heute eingegangen', 'Erste Antwort nach', 'Heute Nachmittag', 'Bevor du wach warst']],
  [
    '.pz-result-v',
    ['<span data-count="3200" data-suffix="&nbsp;€">3.200&nbsp;€</span>', '<span>4 Min.</span>', '<span>4 Anrufe</span>', '<span>06:12</span>'],
  ],
  [
    '.pz-result-l',
    [
      'Weber zahlt Freitag — Erinnerung steht im Kalender',
      '3 Leads beantwortet · 1 Demo gebucht',
      '1 Bestellung gebucht · 3 Nachrichten notiert',
      'Erledigt — jeden Werktag, auf Autopilot',
    ],
  ],
  ['.pz-compose > span', 'Sag Ocur, was zu tun ist …'],
  ['#family > .pz-note, #demo > .pz-note', 'Beispielhafte Produktansichten.'],

  // you stay in control
  ['#pz-control-title', 'Ocur erledigt die Arbeit. <span class="pz-dim">Du behältst das Sagen.</span>'],
  [
    '#control .pz-lede',
    'Ocur schreibt E-Mails und telefoniert für dein Unternehmen — also entscheidest du, was es allein tun darf. Alles andere wartet auf dein OK.',
  ],
  ['.pz-tile h3', ['Fragt vor allem Wichtigen', 'Jeder Schritt dokumentiert', 'Nur, was du verbindest', 'Deine Daten bleiben deine']],
  [
    '.pz-tile p',
    [
      'Ab Werk wartet alles Wichtige auf deine Freigabe. Du legst fest, was allein laufen darf — und kannst es jederzeit wieder einschränken.',
      'Was Ocur getan hat, wann und warum — bis zum Gesprächsprotokoll. Korrigier es in ganz normaler Sprache, und Ocur merkt es sich.',
      'Ocur erreicht nur die Konten, die du verbindest. Jedes davon nimmst du mit einem Klick wieder weg.',
      'Dein Workspace ist von allen anderen Kunden abgeschottet. Wir verkaufen deine Daten nie und trainieren keine Modelle damit.',
    ],
  ],
  ['#control .pz-after', `<a class="pz-link" href="/data">Sieh, wohin deine Daten gehen ${ARROW}</a>`],

  // the tools around the lens
  ['#pz-tools-title', 'Arbeitet in den Tools, <span class="pz-dim">die dein Team längst nutzt.</span>'],
  ['#tools .pz-lede', '…und allem, was eine API hat. Keine API? Dann steuert Ocur die App direkt auf deinem Rechner — wie ein Mensch.'],
  ['.pz-tool-name', [null, 'Google Kalender', null, null, null, null, null, null, null, 'E-Mail', 'Dein Rechner', 'Das Web', 'Dein eigener Konnektor']],
  ['#tools .pz-after', `<a class="pz-link" href="/integrations">Integrationen ansehen ${ARROW}</a>`],

  // the three products
  ['#family .pz-label', 'Die Ocur Familie'],
  ['#pz-family-title', 'Deine Arbeit. <span class="pz-dim">Dein Weg.</span>'],
  ['.pz-art-line', 'Mehr Raum für deine Ideen.'],
  ['.pz-art-ask > span', 'Was möchtest du voranbringen?'],
  [
    '.pz-card-copy p',
    [
      'Deine Arbeit, verbunden. Dein ganzer Tag an einem Ort.',
      'KI-Teammitglieder mit Charakter. Ganz auf dich abgestimmt.',
      'Eine lebendige Zentrale für deine Drops und ihre Arbeit.',
    ],
  ],
  ['.pz-card-copy .pz-link', [`Ocur kostenlos testen ${OUT}`, `Deine Drops kennenlernen ${OUT}`, `Durch die Demo-Welt gehen ${OUT}`]],

  // ------------------------------------------------------------ product
  ['[data-page="product"] .pz-page-head .pz-label', 'Produkt'],
  ['[data-page="product"] .pz-page-title', 'Ein Ocur für die Arbeit <span class="pz-dim">im ganzen Unternehmen.</span>'],
  [
    '[data-page="product"] .pz-page-head .pz-lede',
    'Sag die Aufgabe in ganz normaler Sprache. Ocur prüft die Fakten, arbeitet in den Tools, die du verbindest, und meldet sich zurück — und fragt, bevor etwas Wichtiges passiert.',
  ],

  // the ledgers ("the system")
  ['#system .pz-label', 'Das ganze Bild'],
  ['#pz-system-title', 'Andere KI antwortet. <span class="pz-dim">Ocur führt die Bücher.</span>'],
  [
    '#system .pz-lede',
    '„Betriebssystem“ ist wörtlich gemeint: Ocur führt lebende Register über alles, was dein Unternehmen verspricht, besitzt, schuldet und verkauft — abgeleitet aus dem, was wirklich passiert ist, nie aus Formularfeldern.',
  ],
  ['#system .pz-row-k', ['Versprechen', 'Geld', 'Pipeline', 'Lager', 'Deine Datenbank', 'Kommandozentrale']],
  [
    '#system .pz-row h3',
    [
      'Jedes Versprechen im Blick',
      'Zahlen mit Substanz',
      'Ein CRM, das sich selbst pflegt',
      'Nie wieder leere Regale verkaufen',
      'Ocur baut deine Datenbank',
      'Die ganze Firma auf einen Blick',
    ],
  ],
  [
    '#system .pz-row-p',
    [
      'Ocur liest Zusagen direkt aus E-Mails und Chats — was ihr schuldet, was man euch schuldet, das „Mach ich!“ tief im Thread — und verfolgt jede einzelne bis zur Erledigung. Nichts geht mehr unter.',
      'Kasse, Forderungen, Verbindlichkeiten, Runway — live aus dem echten Geschehen. Ocur nennt nie eine Zahl, die die Daten nicht hergeben, und lässt dich kein Geld versprechen, das nicht da ist.',
      'Deals und Beziehungen, deren Zustand sich aus dem echten Verlauf ergibt. Ocur geht in jedes Gespräch und weiß schon, welcher Deal hakt und wer still geworden ist.',
      'Bestand als Bewegungsjournal statt als irgendwann überschriebene Zahl. Ocur prüft, was wirklich da ist, bevor es den Auftrag bestätigt.',
      'Bewerber, Aufträge, Patienten — worauf dein Geschäft auch läuft: Ocur entwirft die Tabellen, entwickelt sie mit dir weiter und arbeitet selbst darin. Das nächste SaaS-Abo kannst du dir womöglich sparen.',
      'Ein Live-Dashboard, das Ocur für dich zusammenstellt — was Aufmerksamkeit braucht, welche Zahlen sich bewegt haben und welche Entscheidungen auf dich warten.',
    ],
  ],
  [
    '#system > .pz-note',
    'Ein Graph verbindet alles: Der gewonnene Deal bucht seine Forderung, das Versprechen an den Interessenten steht schon im Register — und hinter beidem steht derselbe Kontakt. Nichts wird zweimal gefragt.',
  ],

  // everything it does
  ['#features .pz-label', 'Arbeit, die weitergeht'],
  ['#pz-features-title', 'Ein System. <span class="pz-dim">Jeder Job.</span>'],
  [
    'article.pz-cell h3',
    [
      'Autopilot rund um die Uhr',
      'Beantwortet E-Mails selbst',
      'Sprich mit Ocur',
      'Geht ans Telefon',
      'Zehn Jobs auf einmal',
      'Einmal zeigen genügt',
      'Unternehmensgedächtnis',
      'Steuert deinen Rechner',
      'Volle Kontrolle',
      'Baut eigene Tools',
      'Für jede Abteilung',
    ],
  ],
  [
    'article.pz-cell p',
    [
      'Ocur wacht über den Tag immer wieder von selbst auf, prüft, was ansteht, erledigt es und protokolliert jeden Schritt. Du wachst auf — und findest einen Bericht, keinen Rückstand.',
      'Ocur bekommt ein eigenes Postfach, kennt zu jedem Absender die ganze Vorgeschichte und antwortet in deinem Ton — oder legt dir Entwürfe zur Freigabe vor.',
      'Wie mit einem Kollegen — ein echtes Gespräch, kein Diktat. Unterbrich Ocur mitten im Satz; es kommt mit.',
      'Ocur bekommt eine eigene Nummer, nimmt die Anrufe an, auf die du keine Lust hast, sagt nur, was du erlaubst — und legt dir das Protokoll hin.',
      'Übergib den ganzen Rückstand in einer Nachricht. Parallele Worker arbeiten nebeneinander und melden sich, sobald ein Job fertig ist.',
      'Nimm die Routineaufgabe als Bildschirmvideo auf und erklär dabei, was du tust. Ocur macht daraus eine Fähigkeit, die es für immer wiederholt — genau auf deine Art.',
      '„Was haben wir im März vereinbart?“ — einmal gefragt, für immer beantwortet. Gib Ocur eure Dokumente; nichts wird zweimal gefragt.',
      'Ocur öffnet Apps, klickt, tippt, liest den Bildschirm — mit deinem Okay.',
      'Du legst fest, was allein laufen darf. Der Rest wartet auf Freigabe — jede Aktion protokolliert.',
      'Fehlt ein Tracker, ein Portal, ein Rechner? Ocur schreibt die App selbst, hält sie neben dem Chat am Laufen — und teilt sie mit dem Team.',
      'Echte Arbeit — von Anfang bis Ende. Ein Ocur, an das die ganze Firma delegiert: Vertrieb, Support, Finanzen, Marketing, Betrieb.',
    ],
  ],
  ['.pz-cell-go p', 'Gib Ocur heute den ersten Job.'],
  ['.pz-cell-go .pz-link', `Kostenlos starten ${ARROW}`],

  // the first ten minutes
  ['#start .pz-label', 'Ein kleiner erster Schritt'],
  ['#pz-start-title', 'Deine ersten <span class="pz-dim">zehn Minuten.</span>'],
  [
    '#start .pz-lede',
    'Ocur ist kein Chatfenster. Es ist ein Schreibtisch — Apps, ein Dock und Ocur in der Mitte. So laufen die ersten zehn Minuten.',
  ],
  ['.pz-stop h3', ['Anmelden. Du sitzt am Schreibtisch.', 'Den ersten Job sagen.', 'Ein Tool verbinden.', 'Auf Autopilot stellen.']],
  [
    '.pz-stop p',
    [
      'Chat, Konnektoren, Einstellungen und der App Store sind schon da. Jede weitere App erscheint, sobald Ocur etwas hineinzulegen hat.',
      '„Such die drei Rechnungen, die noch offen sind, und entwirf die Erinnerungen.“ Ocur arbeitet in einem Fenster neben dem Chat und zeigt dir, was es tut.',
      'Gmail, WhatsApp, Notion — je ein Login. Ocur liest nur, was du verbindest, und mit einem Klick nimmst du es wieder weg.',
      'Mach aus dem Job eine Automatisierung mit Zeitplan. Ocur führt sie aus, während du weg bist, und meldet sich im Chat — oder auf WhatsApp.',
    ],
  ],
  [
    '#start > .pz-note',
    'Jedes Fenster hat seinen eigenen Link — teil einen Thread, eine Liste oder einen Deal mit einer Kollegin, und sie landet genau dort.',
  ],

  // ------------------------------------------------------------ pricing
  // Pricing mirrors the Ocur Desktop / oDrops cards in plutus-cloud's
  // frontend/src/lib/plans.ts. Keep these selectors aligned with
  // pricing/index.html. Euro for the German market — same numbers, other
  // symbol (src/pricing.js writes the other billing periods the same way).
  ['[data-page="pricing"] .pz-page-head .pz-label', 'Preise'],
  ['[data-page="pricing"] .pz-page-title', 'Kostenlos starten. <span class="pz-dim">Skalieren, wenn’s überzeugt.</span>'],
  [
    '[data-page="pricing"] .pz-page-head .pz-lede',
    'Zwei Leitern, ein Ocur. Allein zahlst du für dein eigenes Ocur. Als Unternehmen kommen alle Menschen kostenlos dazu — bezahlt werden die KI-Worker und die Arbeit, die sie erledigen.',
  ],
  ['[data-ladder-pick]', ['Nur ich', 'Mein Unternehmen']],
  [
    '.pz-ladder-text',
    [
      '<strong>Solo.</strong> Ocur Desktop, oDrops und oWorlds — ein Abo und ein gemeinsames monatliches Credit-Kontingent. Offen für alle.',
      '<strong>Business.</strong> Das ganze Unternehmen auf einem Ocur: ein gemeinsamer Pool, ein gemeinsames Gedächtnis — und unbegrenzt viele Menschen, immer kostenlos. Ein KI-Worker ist ein Kollege, den Ocur für dich laufen lässt — mit Namen, Aufgabe und Zeitplan. Er arbeitet parallel, während du etwas anderes tust.',
    ],
  ],
  ['[data-solo-interval]', ['Monatlich', 'Jährlich']],
  ['[data-billing-interval]', ['Monatlich', 'Alle 6 Monate', 'Jährlich']],
  [
    '.pz-plan-for',
    [
      'Ein bisschen mehr erledigt',
      'Ocur, jeden Tag',
      'Ocur als deine rechte Hand <span class="pz-plan-tag">Am beliebtesten</span>',
      'Ocur erledigt deinen ganzen Tag',
      'Euer erstes gemeinsames Gehirn',
      'Für ambitionierte Unternehmen <span class="pz-plan-tag">Am beliebtesten</span>',
      'Für Unternehmen &amp; Agenturen',
    ],
  ],
  [
    '.pz-plan .g-price',
    [
      '€0<span>/Monat</span>',
      '€29<span>/Monat</span>',
      '€149<span>/Monat</span>',
      '€299<span>/Monat</span>',
      '€399<span>/Monat</span>',
      '€1.500<span>/Monat</span>',
      '€5.000<span>/Monat</span>',
    ],
  ],
  [
    '.pz-plan .g-price-alt',
    [
      'Keine Kreditkarte. Keine Frist.',
      'oder €290 im Jahr — 2 Monate geschenkt',
      'oder €1.490 im Jahr — 2 Monate geschenkt',
      'oder €2.990 im Jahr — 2 Monate geschenkt',
      '6 Monate: €2.300 · Jahr: €4.389',
      '6 Monate: €8.500 · Jahr: €16.500',
      '6 Monate: €28.500 · Jahr: €55.000',
    ],
  ],
  [
    '.pz-plan > .pz-btn span',
    ['Kostenlos starten', 'Starter holen', 'Pro holen', 'Pro Plus holen', 'Team holen', 'Growth holen', 'Scale holen'],
  ],
  ['.pz-plan-talk', 'oder erst mit uns sprechen →'],
  [
    '.pz-plan-list li',
    [
      // Free
      'Ocur Desktop — im Browser oder als App',
      'Gmail, Kalender, Drive, Notion und GitHub verbinden',
      'oDrops · 2 Drops mit den Modellen deiner Wahl erstellen',
      // Starter
      'Ocurs eigene WhatsApp- und iMessage-Leitungen, Telefonnummer und E-Mail',
      'Ocur in WhatsApp, iMessage, Telegram, Slack, Teams und E-Mail',
      'Autopilot im Hintergrund: Dashboards und Widgets bleiben aktuell',
      'Deine Social-Media- und Werbekonten, verbunden',
      'oDrops · 10 Drops erstellen',
      // Pro
      'Alles aus Starter',
      'Platz für geplante Jobs, Briefings und lange Arbeitssitzungen den ganzen Monat',
      'Live Apps und Workflows, die während deiner Abwesenheit laufen',
      'oDrops · 50 Drops erstellen',
      // Pro Plus
      'Alles aus Pro',
      'Für Power-User mit Workflows, KI-Kollegen und Live Apps rund um die Uhr',
      'Priority-Support',
      'oDrops · 100 Drops erstellen',
      // Team
      'Unbegrenzt viele Menschen — Einladungen sind gratis',
      '2 KI-Worker mit echten Aufgaben und Zeitplänen',
      'Ocur in WhatsApp, iMessage, Telegram, Slack, Teams &amp; E-Mail',
      'Jederzeit weitere KI-Worker einstellen — je €199/Monat',
      'Jederzeit aufladen — €100 pro +10M Credits',
      'oDrops-Zugang',
      // Growth
      'Unbegrenzt viele Menschen — Einladungen sind gratis',
      '5 KI-Worker mit echten Aufgaben und Zeitplänen',
      'Firmenweites Gedächtnis, Leitplanken &amp; Governance',
      'Jederzeit weitere KI-Worker einstellen — je €199/Monat',
      'Jederzeit aufladen — €100 pro +10M Credits',
      'oDrops-Zugang',
      // Scale
      'Unbegrenzt viele Menschen — Einladungen sind gratis',
      '15 KI-Worker über Teams und Abteilungen hinweg',
      'Intelligence-Digest für die Führung',
      'Priority-Support und Onboarding',
      'Individuelle Pool-Größe auf Anfrage',
      'oDrops-Zugang',
    ],
  ],
  [
    '.pz-plan-credits',
    [
      '1,5M Credits jeden Monat',
      '3M Credits jeden Monat — 2× Free',
      '16M Credits jeden Monat',
      '32M Credits jeden Monat — 2× Pro',
      '48M gemeinsame Credits jeden Monat',
      '180M gemeinsame Credits jeden Monat',
      '600M gemeinsame Credits jeden Monat',
    ],
  ],
  ['.pz-extras strong', ['+1 KI-Worker', 'Top-up', 'Enterprise']],
  [
    '.pz-extras li > span',
    [
      'Jederzeit weitere KI-Worker einstellen — je €199 im Monat',
      '€100 legen 10M Credits in den gemeinsamen Pool; gültig bis zum nächsten monatlichen Reset',
      'Pilot, individuelle Pool-Größe oder Enterprise-Einrichtung mit unserem Team besprechen',
    ],
  ],
  ['.pz-extras .pz-link', `Sprich mit uns ${ARROW}`],
  [
    '.pz-fine',
    [
      'Jeder kostenpflichtige Tarif enthält das volle Ocur OS, alle verbundenen Kanäle sowie Ocurs eigene Telefonnummer und E-Mail. Preise in Euro — außerhalb der EU gilt dieselbe Zahl in US-Dollar. Jährlich zahlen heißt zwei Monate geschenkt. Jederzeit kündbar oder wechselbar — direkt in deinen Abrechnungseinstellungen. Wenn du einen Plan wählst, legst du dein Konto an (oder meldest dich an) und gehst direkt zur sicheren Bezahlung mit Stripe.',
      'Noch nicht bereit für einen Business-Plan? <a href="https://app.ocur.ai/?auth=sign-up">Starte kostenlos mit deinem eigenen Konto</a> und wechsle, sobald dein Team dazukommt — oder <a href="/contact#talk" data-talk="pilot">sprich mit uns über einen Pilot</a>. Preise in Euro — außerhalb der EU gilt dieselbe Zahl in US-Dollar. Wähle monatliche, halbjährliche oder jährliche Abrechnung. Der angezeigte Preis ist der volle Betrag für diesen Zeitraum. Jährlich zahlen heißt einen Monat geschenkt. Credit-Aufladungen verfallen beim nächsten monatlichen Reset. Jederzeit kündbar oder wechselbar. Wenn du einen Plan wählst, legst du dein Konto an (oder meldest dich an), benennst dein Unternehmen und gehst zur sicheren Bezahlung mit Stripe.',
      'Dein Credit-Kontingent wird zwischen Ocur, oDrops und oWorlds geteilt. Teurere Modelle, Ausgaben und Medien verbrauchen mehr Credits; zwischengespeicherte Eingaben weniger. Dein Kontingent erneuert sich monatlich, auch bei halbjährlicher und jährlicher Abrechnung.',
    ],
  ],

  // pricing questions, answered where people decide
  ['#pz-pfaq-title', 'Bevor du wählst. <span class="pz-dim">Klare Antworten.</span>'],
  ['.pz-split-more', 'Noch Fragen? <a class="pz-link" href="/faq">Lies die FAQ</a> oder <a class="pz-link" href="/contact#talk">sprich mit uns</a>.'],
  [
    '#pricing-faq summary > span',
    [
      'Was ist ein Credit?',
      'Was passiert, wenn meine Credits aufgebraucht sind?',
      'Kann ich jederzeit kündigen?',
      'Kann unser Unternehmen Ocur vor dem Kauf testen?',
      'Zahlen wir pro Person?',
    ],
  ],
  [
    '#pricing-faq .pz-q-a p',
    [
      'Credits messen die KI-Arbeit, die Ocur für dich erledigt — lesen, schreiben, in deinen Tools arbeiten, Bilder erstellen. Größere Modelle, lange Antworten und Medien verbrauchen mehr; zwischengespeicherte Eingaben weniger. Dein Kontingent gilt für Ocur, oDrops und oWorlds, erneuert sich jeden Monat, und die App zeigt dir, wie viel du verbraucht hast.',
      'Ocur hält an und sagt dir Bescheid — es gibt keine überraschenden Zusatzkosten. Wechsle in einen größeren Plan, lade bei einem Business-Plan auf oder warte, bis sich dein Kontingent im nächsten Monat erneuert.',
      'Ja. Wechsle oder kündige jederzeit in deinen Abrechnungseinstellungen — ohne Anruf, ohne Formular.',
      'Ja. <a href="https://app.ocur.ai/?auth=sign-up">Starte mit einem kostenlosen Konto</a> und gib Ocur echte Arbeit. Sobald dein Team dazukommt, wählst du einen Business-Plan — alle Menschen sind kostenlos dabei. Lieber ein begleiteter Pilot? <a href="/contact#talk" data-talk="pilot-faq">Sprich mit uns</a>.',
      'Nein. Jeder Business-Plan enthält unbegrenzt viele Menschen — Kollegen einzuladen kostet nichts. Ihr zahlt für einen gemeinsamen monatlichen Credit-Pool und die KI-Worker; jeder weitere KI-Worker kostet €199 im Monat.',
    ],
  ],

  // ---------------------------------------------------------------- FAQ
  ['[data-page="faq"] .pz-page-head .pz-label', 'FAQ'],
  ['[data-page="faq"] .pz-page-title', 'Fragen, <span class="pz-dim">beantwortet.</span>'],
  [
    '[data-page="faq"] .pz-page-head .pz-lede',
    'Klare Antworten zum Einstieg, zur Arbeitsweise von Ocur und dazu, was mit deinen Daten und deiner Rechnung passiert.',
  ],
  ['[data-page="faq"] .pz-split-head .pz-h3', ['Der Einstieg', 'So arbeitet Ocur', 'Dein Unternehmen und deine Daten']],
  [
    '[data-page="faq"] .pz-q summary > span',
    [
      'Gibt es einen kostenlosen Plan?',
      'Muss ich etwas installieren?',
      'Wie schnell sind wir startklar?',
      'Kann ich vorher eine Demo bekommen?',
      'Was unterscheidet Ocur von einem Chat-Assistenten?',
      'Macht Ocur etwas ohne mein Okay?',
      'Und wenn es einen Fehler macht?',
      'Mit welchen Tools funktioniert es?',
      'Sind unsere Daten sicher?',
      'Kann das ganze Unternehmen mitmachen?',
      'Zahlen wir pro Person?',
    ],
  ],
  [
    '[data-page="faq"] .pz-q-a p',
    [
      'Ja. Für dich allein steht der Free-Plan allen offen: Ocur Desktop und oDrops mit 1,5M Credits jeden Monat und Zugang zum Erstellen von 2 Drops mit den Modellen deiner Wahl. Keine Kreditkarte, keine Frist. <a href="/pricing">Alle Pläne ansehen</a>.',
      'Nein — Ocur läuft im Browser. Lieber eine eigene App? <a href="https://app.ocur.ai/download" data-download="faq">Lade Ocur Desktop für Windows, macOS oder Linux herunter</a> und melde dich im selben Workspace an. Eine Internetverbindung ist erforderlich. Die Desktop-App enthält Ocur Companion und richtet diesen Computer nach der Anmeldung ein. Über Bildschirmzugriff und Computersteuerung entscheidest du selbst.',
      'Minuten, nicht Monate. Ocur läuft im Browser, verbindet sich Login für Login mit deinen Tools und braucht kein IT-Projekt. Die meisten Teams geben ihm schon am ersten Tag echte Arbeit.',
      `Ja. <a href="${BOOK_URL}" target="_blank" rel="noopener" data-book="faq">Buch ein 30-minütiges Gespräch</a> — der Gründer führt dich live durch Ocur, an der Arbeit deines eigenen Unternehmens. Bring deine Fragen mit. Oder <a href="https://app.ocur.ai/?auth=sign-up">starte kostenlos</a> und probier es erst selbst aus.`,
      'Ein Chat-Assistent gibt dir eine Antwort — die Arbeit bleibt trotzdem bei dir. Ocur macht den Job fertig, dort, wo er hingehört: mit eigenem Postfach und eigener Telefonnummer, auf Autopilot auch wenn du weg bist, mit lebenden Registern für Versprechen, Geld, Pipeline und Lager. Das Ergebnis landet in deinen Tools — nicht in deiner Zwischenablage.',
      'Nur, wo du es erlaubst. Standardmäßig wartet alles Wichtige auf deine Freigabe. Erst auf Autopilot erledigt Ocur ganze Abläufe von selbst — jeder Schritt protokolliert. Was allein laufen darf, bestimmst du jederzeit, Ruhezeiten inklusive.',
      'Dann siehst du ihn — jede Aktion steht im Protokoll, mit dem Was und dem Warum. Alles Wichtige hat ohnehin auf deine Freigabe gewartet. Korrigier es in ganz normaler Sprache — Ocur merkt sich die Korrektur, und derselbe Fehler passiert kein zweites Mal.',
      'Gmail, Google Kalender &amp; Drive, Notion und GitHub — dazu das Web und auf Wunsch deinen eigenen Rechner. Kostenpflichtige Tarife enthalten Ocur in WhatsApp, iMessage, Telegram, Slack, Teams und E-Mail. Konten verbindest du einzeln und trennst sie jederzeit wieder.',
      'Dein Workspace ist strikt von jedem anderen Kunden getrennt. Ocur sieht nur die Konten, die du verbindest — und jede Verbindung kappst du mit einem Klick. Wir verkaufen deine Daten nie und trainieren keine Modelle damit — die <a href="/de/privacy">Datenschutzerklärung</a> sagt genau, was mit allem passiert, was Ocur anfasst, Google Workspace inklusive. Welcher Dienst was bekommt, und wann, steht in <a href="/de/data">Wohin deine Daten gehen</a>.',
      'Ja — genau dafür ist es gemacht. Alle delegieren an ein gemeinsames Ocur mit geteiltem Wissen. Admins regeln, wer was darf, und an einem Ort siehst du, was erledigt wurde.',
      'Nein. Jeder Business-Plan enthält unbegrenzt viele menschliche Mitglieder — eine Kollegin einzuladen kostet nichts. Das Unternehmen bezahlt einen gemeinsamen monatlichen Credit-Pool und KI-Worker mit echten Aufgaben und Zeitplänen. Zusätzliche KI-Worker kosten je €199 im Monat. Credit-Aufladungen ergänzen 10M Credits für €100 und verfallen beim nächsten monatlichen Reset.',
    ],
  ],
  ['#pz-faq-ask', 'Noch eine Frage offen?'],
  ['.pz-ask-pane p', 'Frag den Gründer in einem 30-minütigen Gespräch — live, an der Arbeit deines eigenen Unternehmens — oder schreib uns.'],
  ['.pz-ask-pane .pz-btn span', ['Demo buchen', 'Sprich mit uns']],

  // ------------------------------------------------------------ contact
  // "Talk to us" (the site's lead form — labels and copy; the status lines
  // live in contact-form.js) beside the founder's booking page
  ['[data-page="contact"] .pz-page-head .pz-label', 'Kontakt'],
  ['[data-page="contact"] .pz-page-title', 'Sprich mit uns. <span class="pz-dim">Oder sieh es dir erst live an.</span>'],
  [
    '[data-page="contact"] .pz-page-head .pz-lede',
    'Frag nach einem Plan, einer Einrichtung für dein Team oder dem ersten Job für Ocur — oder buch eine 30-minütige Führung mit dem Gründer.',
  ],
  ['#g-talk > .pz-label', 'Nachricht'],
  ['#g-talk-title', 'Schreib uns.'],
  ['.pz-form-text', 'Der Gründer liest jede Nachricht persönlich und meldet sich per E-Mail bei dir — oder per Anruf, wenn du eine Nummer dalässt.'],
  [
    '.pz-field > span',
    [
      'Geschäftliche E-Mail',
      'Name',
      'Unternehmen <em>optional</em>',
      'Teamgröße <em>optional</em>',
      'Telefon <em>optional — damit wir dich anrufen können</em>',
      'Wobei können wir helfen?',
    ],
  ],
  ['#g-talk select option', ['Bitte wählen…', 'Nur ich', '2–10 Personen', '11–50 Personen', '51–200 Personen', '201+ Personen']],
  ['#g-talk button[type="submit"] span', 'Nachricht senden'],
  ['.pz-form-foot .pz-form-sub', 'Liest der Gründer persönlich. <a href="/de/privacy">Datenschutz</a>'],
  [
    '#g-talk noscript',
    `<p class="pz-form-sub">Bitte aktiviere JavaScript, um deine Nachricht zu senden, oder <a href="${BOOK_URL}" target="_blank" rel="noopener">buch ein Gespräch mit dem Gründer</a>.</p>`,
  ],
  ['.pz-book .pz-label', 'Live-Demo'],
  ['.pz-book .pz-h3', 'Lieber erst mal ansehen?'],
  [
    '.pz-book > p:not(.pz-label):not(.pz-micro)',
    'Buch dir 30 Minuten mit dem Gründer — eine Live-Führung durch Ocur an der Arbeit deines eigenen Unternehmens, und klare Antworten auf die harten Fragen.',
  ],
  ['.pz-book .pz-btn span', 'Demo buchen'],
  ['.pz-book .pz-micro', '30 Minuten · Videocall · Termin frei wählbar'],
  ['.pz-next .pz-label', 'Wie es weitergeht'],
  [
    '.pz-next li > span',
    [
      '<strong>Du schreibst.</strong> Ein, zwei Zeilen reichen.',
      '<strong>Der Gründer liest es</strong> — persönlich, kein Bot.',
      '<strong>Du hörst von uns</strong> per E-Mail, oder per Anruf, wenn du eine Nummer dagelassen hast.',
    ],
  ],
  [
    '.pz-solo',
    'Nur für dich? Der Free-Plan steht allen offen — <a class="pz-link" href="https://app.ocur.ai/?auth=sign-up">kostenlos starten</a>, ohne Formular.',
  ],
];

// selector → [attribute, value]
export const DE_ATTRS = [
  ['.pz-say', 'aria-label', 'Was Ocur tut'],
  ['.pz-tabs', 'aria-label', 'Einen Job auswählen'],
  ['#demo', 'aria-label', 'Ocur bei der Arbeit'],
  [
    '.pz-orbit',
    'aria-label',
    'Gmail, Google Kalender, Google Drive, Notion, GitHub, Telegram, WhatsApp, Slack, Discord, E-Mail, dein Rechner, das Web — und Konnektoren, die du selbst baust',
  ],
  ['#pricing', 'aria-label', 'Pläne'],
  ['[data-page="pricing"] .pz-seg-lg', 'aria-label', 'Für wen?'],
  ['[data-ladder="solo"] .pz-seg', 'aria-label', 'Abrechnung der Solo-Pläne'],
  ['[data-ladder="company"] .pz-seg', 'aria-label', 'Abrechnung der Business-Pläne'],
  ['#talk', 'aria-label', 'Kontakt'],
  ['#g-talk textarea[name="message"]', 'placeholder', 'Ocur soll die 200 Lieferanten-Mails beantworten, die wir jede Woche bekommen.'],
  // the no-JS post tells the backend which language to send the visitor back in
  ['#g-talk input[name="locale"]', 'value', 'de'],
];
