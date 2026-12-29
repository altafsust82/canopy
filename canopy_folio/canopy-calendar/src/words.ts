// The words of the messages people get, in every language the booking pages speak.
export const LANGS = ['en', 'fr', 'es', 'de', 'pt', 'hi', 'id'] as const;
export type Lang = (typeof LANGS)[number];
export const isLang = (v: unknown): v is Lang => LANGS.includes(v as Lang);

export type Words = {
  hi: string;
  new: string;
  ask: string;
  yes: string;
  moved: string;
  off: string;
  soon: string;
  /** Under the title, when the other side has to answer first. */
  wait: string;
  what: string;
  when: string;
  with: string;
  where: string;
  phone: string;
  online: string;
  yours: string;
  open: string;
  pay: string;
  keep: string;
  talk: string;
  why: string;
  gift: string;
  giftFor: string;
  code: string;
  worth: string;
  until: string;
  giftOpen: string;
  /** For somebody who started a booking and asked for one reminder. */
  half: string;
  halfLead: string;
  halfOpen: string;
  halfWhy: string;
  /** Short lines for a text message. */
  sNew: string;
  sAsk: string;
  sYes: string;
  sMoved: string;
  sOff: string;
  sSoon: string;
  sGift: string;
  sOpen: string;
  /** The title in somebody's own calendar. */
  event: string;
};
export const WORDS: Record<Lang, Words> = {
  en: {
    half: 'You didn’t finish your booking',
    halfLead: 'You started a booking and asked us to remind you once. Nothing is booked yet.',
    halfOpen: 'Finish my booking',
    halfWhy: 'You asked for this reminder on the booking page. There is no second one.',
    ...{ hi: 'Hello {name},', new: 'You’re booked', ask: 'Your request was sent' },
    ...{ yes: 'Your booking is confirmed', moved: 'Your booking has a new time' },
    ...{ off: 'Your booking is cancelled', soon: 'A reminder of your booking' },
    wait: '{who} still has to say yes. You get another message with the answer.',
    ...{ what: 'What', when: 'When', with: 'With', where: 'Where', phone: 'By phone', online: 'Online' },
    ...{ yours: 'At your address', open: 'Open my booking', pay: 'You can pay by card on that page.' },
    keep: 'Use this link to change or cancel. It is private, so please don’t forward it.',
    talk: 'To change or cancel, please contact {who}.',
    why: 'You get this because this address was used to book with {who}.',
    ...{ gift: 'Your gift card is ready', giftFor: 'For {name}', code: 'Code', worth: 'Worth' },
    ...{ until: 'Use it before', giftOpen: 'Open the gift card' },
    ...{ sNew: '{who}: you’re booked. {what}, {when}.', sAsk: '{who} got your request: {what}, {when}.' },
    ...{ sYes: '{who}: confirmed. {what}, {when}.', sMoved: '{who}: new time. {what}, {when}.' },
    ...{ sOff: '{who}: cancelled. {what}, {when}.', sSoon: '{who}: a reminder. {what}, {when}.' },
    ...{
      sGift: '{who}: your gift card is ready. Code {code}.',
      sOpen: 'Change or cancel: {link}',
      event: '{what} with {who}',
    },
  },
  fr: {
    half: 'Votre réservation n’est pas terminée',
    halfLead: 'Vous avez commencé une réservation et demandé un seul rappel. Rien n’est encore réservé.',
    halfOpen: 'Terminer ma réservation',
    halfWhy: 'Vous avez demandé ce rappel sur la page de réservation. Il n’y en aura pas d’autre.',
    ...{ hi: 'Bonjour {name},', new: 'C’est réservé', ask: 'Votre demande est envoyée' },
    ...{ yes: 'Votre réservation est confirmée', moved: 'Votre réservation a changé d’heure' },
    ...{ off: 'Votre réservation est annulée', soon: 'Rappel de votre réservation' },
    wait: '{who} doit encore accepter. Vous recevrez un autre message avec la réponse.',
    ...{ what: 'Quoi', when: 'Quand', with: 'Avec', where: 'Où', phone: 'Par téléphone', online: 'En ligne' },
    ...{ yours: 'À votre adresse', open: 'Voir ma réservation' },
    pay: 'Vous pouvez payer par carte sur cette page.',
    keep: 'Utilisez ce lien pour modifier ou annuler. Il est privé, merci de ne pas le transférer.',
    talk: 'Pour modifier ou annuler, contactez {who}.',
    why: 'Vous recevez ce message car cette adresse a servi à réserver avec {who}.',
    ...{ gift: 'Votre carte cadeau est prête', giftFor: 'Pour {name}', code: 'Code', worth: 'Valeur' },
    ...{ until: 'À utiliser avant le', giftOpen: 'Ouvrir la carte cadeau' },
    ...{ sNew: '{who} : c’est réservé. {what}, {when}.' },
    ...{ sAsk: '{who} a reçu votre demande : {what}, {when}.' },
    ...{ sYes: '{who} : confirmé. {what}, {when}.', sMoved: '{who} : nouvelle heure. {what}, {when}.' },
    ...{ sOff: '{who} : annulé. {what}, {when}.', sSoon: '{who} : rappel. {what}, {when}.' },
    ...{
      sGift: '{who} : votre carte cadeau est prête. Code {code}.',
      sOpen: 'Modifier ou annuler : {link}',
      event: '{what} avec {who}',
    },
  },
  es: {
    half: 'No has terminado tu reserva',
    halfLead: 'Empezaste una reserva y pediste un solo recordatorio. Todavía no hay nada reservado.',
    halfOpen: 'Terminar mi reserva',
    halfWhy: 'Pediste este recordatorio en la página de reservas. No habrá otro.',
    ...{ hi: 'Hola, {name}:', new: 'Reserva hecha', ask: 'Tu solicitud se ha enviado' },
    ...{ yes: 'Tu reserva está confirmada', moved: 'Tu reserva tiene una nueva hora' },
    ...{ off: 'Tu reserva está cancelada', soon: 'Recordatorio de tu reserva' },
    wait: '{who} todavía tiene que aceptar. Recibirás otro mensaje con la respuesta.',
    ...{
      what: 'Qué',
      when: 'Cuándo',
      with: 'Con',
      where: 'Dónde',
      phone: 'Por teléfono',
      online: 'En línea',
    },
    ...{ yours: 'En tu dirección', open: 'Ver mi reserva' },
    pay: 'Puedes pagar con tarjeta en esa página.',
    keep: 'Usa este enlace para cambiar o cancelar. Es privado, no lo reenvíes.',
    talk: 'Para cambiar o cancelar, contacta con {who}.',
    why: 'Recibes esto porque esta dirección se usó para reservar con {who}.',
    ...{ gift: 'Tu tarjeta regalo está lista', giftFor: 'Para {name}', code: 'Código', worth: 'Valor' },
    ...{ until: 'Úsala antes del', giftOpen: 'Abrir la tarjeta regalo' },
    ...{ sNew: '{who}: reserva hecha. {what}, {when}.' },
    ...{ sAsk: '{who} ha recibido tu solicitud: {what}, {when}.' },
    ...{ sYes: '{who}: confirmada. {what}, {when}.', sMoved: '{who}: nueva hora. {what}, {when}.' },
    ...{ sOff: '{who}: cancelada. {what}, {when}.', sSoon: '{who}: recordatorio. {what}, {when}.' },
    ...{
      sGift: '{who}: tu tarjeta regalo está lista. Código {code}.',
      sOpen: 'Cambiar o cancelar: {link}',
      event: '{what} con {who}',
    },
  },
  de: {
    half: 'Ihre Buchung ist noch nicht fertig',
    halfLead:
      'Sie haben eine Buchung begonnen und um eine einzige Erinnerung gebeten. Es ist noch nichts gebucht.',
    halfOpen: 'Buchung abschließen',
    halfWhy: 'Sie haben diese Erinnerung auf der Buchungsseite gewünscht. Es kommt keine zweite.',
    ...{ hi: 'Hallo {name},', new: 'Ihr Termin ist gebucht', ask: 'Ihre Anfrage ist unterwegs' },
    ...{ yes: 'Ihr Termin ist bestätigt', moved: 'Ihr Termin hat eine neue Zeit' },
    ...{ off: 'Ihr Termin ist abgesagt', soon: 'Erinnerung an Ihren Termin' },
    wait: '{who} muss noch zusagen. Sie erhalten eine weitere Nachricht mit der Antwort.',
    ...{ what: 'Was', when: 'Wann', with: 'Bei', where: 'Wo', phone: 'Per Telefon', online: 'Online' },
    ...{ yours: 'An Ihrer Adresse', open: 'Meinen Termin öffnen' },
    pay: 'Auf dieser Seite können Sie mit Karte zahlen.',
    keep: 'Mit diesem Link können Sie ändern oder absagen. Er ist privat, bitte nicht weiterleiten.',
    talk: 'Zum Ändern oder Absagen wenden Sie sich bitte an {who}.',
    why: 'Sie erhalten diese Nachricht, weil mit dieser Adresse bei {who} gebucht wurde.',
    ...{ gift: 'Ihr Gutschein ist fertig', giftFor: 'Für {name}', code: 'Code', worth: 'Wert' },
    ...{ until: 'Einlösen bis', giftOpen: 'Gutschein öffnen' },
    ...{ sNew: '{who}: Termin gebucht. {what}, {when}.' },
    ...{ sAsk: '{who} hat Ihre Anfrage erhalten: {what}, {when}.' },
    ...{ sYes: '{who}: bestätigt. {what}, {when}.', sMoved: '{who}: neue Zeit. {what}, {when}.' },
    ...{ sOff: '{who}: abgesagt. {what}, {when}.', sSoon: '{who}: Erinnerung. {what}, {when}.' },
    ...{
      sGift: '{who}: Ihr Gutschein ist fertig. Code {code}.',
      sOpen: 'Ändern oder absagen: {link}',
      event: '{what} mit {who}',
    },
  },
  pt: {
    half: 'A sua reserva não está terminada',
    halfLead: 'Começou uma reserva e pediu um único lembrete. Ainda não há nada reservado.',
    halfOpen: 'Terminar a minha reserva',
    halfWhy: 'Pediu este lembrete na página de reservas. Não haverá outro.',
    ...{ hi: 'Olá, {name},', new: 'Reserva feita', ask: 'O seu pedido foi enviado' },
    ...{ yes: 'A sua reserva está confirmada', moved: 'A sua reserva tem um novo horário' },
    ...{ off: 'A sua reserva foi cancelada', soon: 'Lembrete da sua reserva' },
    wait: '{who} ainda precisa aceitar. Vai receber outra mensagem com a resposta.',
    ...{ what: 'O quê', when: 'Quando', with: 'Com', where: 'Onde', phone: 'Por telefone', online: 'Online' },
    ...{ yours: 'No seu endereço', open: 'Ver a minha reserva' },
    pay: 'Pode pagar com cartão nessa página.',
    keep: 'Use este link para mudar ou cancelar. É privado, por favor não o reencaminhe.',
    talk: 'Para mudar ou cancelar, fale com {who}.',
    why: 'Recebe esta mensagem porque este endereço foi usado para reservar com {who}.',
    ...{ gift: 'O seu cartão-presente está pronto', giftFor: 'Para {name}', code: 'Código', worth: 'Valor' },
    ...{ until: 'Usar até', giftOpen: 'Abrir o cartão-presente' },
    ...{ sNew: '{who}: reserva feita. {what}, {when}.' },
    ...{ sAsk: '{who} recebeu o seu pedido: {what}, {when}.' },
    ...{ sYes: '{who}: confirmada. {what}, {when}.', sMoved: '{who}: novo horário. {what}, {when}.' },
    ...{ sOff: '{who}: cancelada. {what}, {when}.', sSoon: '{who}: lembrete. {what}, {when}.' },
    ...{ sGift: '{who}: o seu cartão-presente está pronto. Código {code}.' },
    ...{ sOpen: 'Mudar ou cancelar: {link}', event: '{what} com {who}' },
  },
  hi: {
    half: 'आपकी बुकिंग अधूरी है',
    halfLead: 'आपने बुकिंग शुरू की थी और एक बार याद दिलाने को कहा था। अभी कुछ बुक नहीं हुआ है।',
    halfOpen: 'मेरी बुकिंग पूरी करें',
    halfWhy: 'आपने बुकिंग पेज पर यह याद दिलाने को कहा था। दूसरा संदेश नहीं आएगा।',
    ...{ hi: 'नमस्ते {name},', new: 'आपकी बुकिंग हो गई', ask: 'आपका अनुरोध भेज दिया गया' },
    ...{ yes: 'आपकी बुकिंग पक्की हो गई', moved: 'आपकी बुकिंग का समय बदल गया' },
    ...{ off: 'आपकी बुकिंग रद्द हो गई', soon: 'आपकी बुकिंग का रिमाइंडर' },
    wait: '{who} को अभी हाँ कहना बाकी है। जवाब आपको एक और संदेश में मिलेगा।',
    ...{ what: 'क्या', when: 'कब', with: 'किसके साथ', where: 'कहाँ', phone: 'फ़ोन पर', online: 'ऑनलाइन' },
    ...{ yours: 'आपके पते पर', open: 'मेरी बुकिंग खोलें' },
    pay: 'उस पेज पर आप कार्ड से भुगतान कर सकते हैं।',
    keep: 'बदलने या रद्द करने के लिए यह लिंक इस्तेमाल करें। यह निजी है, कृपया इसे आगे न भेजें।',
    talk: 'बदलने या रद्द करने के लिए {who} से संपर्क करें।',
    why: 'यह संदेश आपको इसलिए मिला क्योंकि इस पते से {who} के साथ बुकिंग हुई थी।',
    ...{ gift: 'आपका गिफ़्ट कार्ड तैयार है', giftFor: '{name} के लिए', code: 'कोड', worth: 'रकम' },
    ...{ until: 'इससे पहले इस्तेमाल करें', giftOpen: 'गिफ़्ट कार्ड खोलें' },
    ...{ sNew: '{who}: बुकिंग हो गई। {what}, {when}।' },
    ...{ sAsk: '{who} को आपका अनुरोध मिला: {what}, {when}।' },
    ...{ sYes: '{who}: पक्का। {what}, {when}।', sMoved: '{who}: नया समय। {what}, {when}।' },
    ...{ sOff: '{who}: रद्द। {what}, {when}।', sSoon: '{who}: रिमाइंडर। {what}, {when}।' },
    ...{ sGift: '{who}: आपका गिफ़्ट कार्ड तैयार है। कोड {code}।' },
    ...{ sOpen: 'बदलें या रद्द करें: {link}', event: '{what}, {who} के साथ' },
  },
  id: {
    half: 'Pemesanan Anda belum selesai',
    halfLead: 'Anda memulai pemesanan dan meminta satu pengingat. Belum ada yang dipesan.',
    halfOpen: 'Selesaikan pemesanan saya',
    halfWhy: 'Anda meminta pengingat ini di halaman pemesanan. Tidak ada yang kedua.',
    ...{ hi: 'Halo {name},', new: 'Reservasi Anda berhasil', ask: 'Permintaan Anda sudah dikirim' },
    ...{ yes: 'Reservasi Anda dikonfirmasi', moved: 'Waktu reservasi Anda berubah' },
    ...{ off: 'Reservasi Anda dibatalkan', soon: 'Pengingat reservasi Anda' },
    wait: '{who} masih harus menyetujui. Anda akan menerima pesan lain berisi jawabannya.',
    ...{ what: 'Apa', when: 'Kapan', with: 'Dengan', where: 'Tempat' },
    ...{ phone: 'Lewat telepon', online: 'Online' },
    ...{ yours: 'Di alamat Anda', open: 'Buka reservasi saya' },
    pay: 'Anda dapat membayar dengan kartu di halaman itu.',
    keep: 'Gunakan tautan ini untuk mengubah atau membatalkan. Tautan ini pribadi, mohon jangan diteruskan.',
    talk: 'Untuk mengubah atau membatalkan, hubungi {who}.',
    why: 'Anda menerima ini karena alamat ini dipakai untuk reservasi dengan {who}.',
    ...{ gift: 'Kartu hadiah Anda siap', giftFor: 'Untuk {name}', code: 'Kode', worth: 'Nilai' },
    ...{ until: 'Gunakan sebelum', giftOpen: 'Buka kartu hadiah' },
    ...{ sNew: '{who}: reservasi berhasil. {what}, {when}.' },
    ...{ sAsk: '{who} menerima permintaan Anda: {what}, {when}.' },
    ...{ sYes: '{who}: dikonfirmasi. {what}, {when}.', sMoved: '{who}: waktu baru. {what}, {when}.' },
    ...{ sOff: '{who}: dibatalkan. {what}, {when}.', sSoon: '{who}: pengingat. {what}, {when}.' },
    ...{ sGift: '{who}: kartu hadiah Anda siap. Kode {code}.' },
    ...{ sOpen: 'Ubah atau batalkan: {link}', event: '{what} dengan {who}' },
  },
};
export const fill = (t: string, v: Record<string, string>): string =>
  t.replace(/\{(\w+)\}/g, (_, k: string) => v[k] ?? '');
