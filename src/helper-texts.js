// Texts of the search bar, side menu and advice chat. `texts` is about this business, `common` is the same on every site.
export const common = {
  fr: { clear: 'Effacer la recherche', results: 'Résultats : {n}', none: 'Aucun résultat pour « {q} ».', close: 'Fermer', notice: 'Réponses écrites par une IA : elle peut se tromper. N’écrivez pas d’informations personnelles.', you: 'Vous', ask: 'Votre question', send: 'Envoyer', waiting: 'Je cherche…', retry: 'Réessayer', restart: 'Nouvelle conversation', write: 'Nous écrire sur WhatsApp', done: 'Ajouté', busy: 'Beaucoup de questions en ce moment. Réessayez dans une minute.', down: 'Le conseil n’est pas disponible pour le moment. Réessayez plus tard ou écrivez-nous.' },
  en: { clear: 'Clear the search', results: 'Results: {n}', none: 'No results for “{q}”.', close: 'Close', notice: 'Answers are written by an AI: it can be wrong. Do not write personal details.', you: 'You', ask: 'Your question', send: 'Send', waiting: 'Looking…', retry: 'Try again', restart: 'New conversation', write: 'Write to us on WhatsApp', done: 'Added', busy: 'Many questions right now. Try again in a minute.', down: 'Advice is not available right now. Try again later or write to us.' },
  ar: { clear: 'مسح البحث', results: 'النتائج: {n}', none: 'لا توجد نتائج عن «{q}».', close: 'إغلاق', notice: 'الأجوبة يكتبها ذكاء اصطناعي وقد يخطئ. لا تكتب معلومات شخصية.', you: 'أنت', ask: 'سؤالك', send: 'إرسال', waiting: 'أبحث…', retry: 'إعادة المحاولة', restart: 'محادثة جديدة', write: 'راسلنا على واتساب', done: 'تمت الإضافة', busy: 'الأسئلة كثيرة الآن. أعد المحاولة بعد دقيقة.', down: 'النصائح غير متاحة الآن. أعد المحاولة لاحقا أو راسلنا.' },
}

export const texts = {
  fr: {
    menu: 'Menu',
    search: 'Chercher une tenue',
    searchHint: 'Caftan, costume, bleu…',
    noneTip: 'Essayez « caftan » ou « noir », ou demandez conseil.',
    button: 'Quelle tenue ?',
    title: 'Conseil tenue',
    start: 'Dites-nous la fête, pour qui, et votre budget.',
    ideas: ['Un caftan vert pour un mariage', 'Une tenue d’homme à moins de 350 DH', 'Je suis la mariée'],
    refused: '',
    choose: 'Voir cette tenue',
  },
  en: {
    menu: 'Menu',
    search: 'Search for an outfit',
    searchHint: 'Caftan, suit, blue…',
    noneTip: 'Try “caftan” or “black”, or ask for advice.',
    button: 'Which outfit?',
    title: 'Outfit advice',
    start: 'Tell us the party, who it is for and your budget.',
    ideas: ['A green caftan for a wedding', 'A man’s outfit for less than 350 DH', 'I am the bride'],
    refused: '',
    choose: 'See this outfit',
  },
  ar: {
    menu: 'القائمة',
    search: 'ابحث عن لباس',
    searchHint: 'قفطان، بدلة، أزرق…',
    noneTip: 'جرب «قفطان» أو «أسود»، أو اطلب نصيحة.',
    button: 'أي لباس؟',
    title: 'نصيحة اللباس',
    start: 'أخبرنا بالمناسبة ولمن اللباس وبميزانيتك.',
    ideas: ['قفطان أخضر لعرس', 'لباس رجالي بأقل من 350 درهما', 'أنا العروس'],
    refused: '',
    choose: 'عرض اللباس',
  },
}
