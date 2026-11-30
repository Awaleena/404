/* The Last Transmission: receiver logic. No dependencies, no trackers, no external requests. */
(() => {
    'use strict';

    /* ---- EDIT ME: real routes on your site, used for the "did you mean" guess ---- */
    const KNOWN_ROUTES = ['/about', '/projects', '/blog', '/contact', '/portfolio'];

    const MIN = 880,
        MAX = 1080; // 88.0 to 108.0 MHz, in tenths
    const WIDTH = 14; // how far the signal reaches, in tenths
    const LOCK_DISTANCE = 1; // within 0.1 MHz = locked
    const GHOST_FREQ = 941; // the station's own call frequency: a secret
    const THRESHOLDS = [0.15, 0.3, 0.5, 0.68, 0.82];
    const GLYPHS = '▒░▓#%/\\|·:;';

    /* ---- Copy in three languages ---- */
    const T = {
        en: {
            skip: 'Skip to the way home',
            offair: 'OFF AIR',
            title: 'This frequency went quiet.',
            arcadeTitle: 'While you wait: the station arcade',
            arcadeNote: 'Optional. Nothing here changes your way home.',
            tabPong: 'Ghost Pong',
            tabEcho: 'Morse Echo',
            tabNeedle: 'Needle Lock',
            start: 'Start',
            again: 'Play again',
            dotBtn: 'Dot',
            dashBtn: 'Dash',
            lockBtn: 'Lock',
            pongHelp: 'Beat the ghost to 5. Move with ↑ ↓ or W / S, or drag on the screen.',
            echoHelp: 'Watch the lamp, then repeat the pattern. Dot = tap “.” or Z. Dash = tap “-” or X.',
            needleHelp: 'Stop the needle inside the green zone. Press Space or the Lock button. 5 rounds.',
            pongScore: 'You {a} · Ghost {b}',
            pongWin: 'You win. The ghost fades.',
            pongLose: 'The ghost wins this one.',
            echoWatch: 'Watch the lamp…',
            echoGo: 'Your turn: {n} symbols.',
            echoOver: 'Wrong symbol. You held {n} rounds.',
            echoBest: 'Best: {n}',
            echoNice: 'Round {n} cleared.',
            echoSecret: 'Five rounds. That is enough to spell HOME. You always knew the way.',
            needleRound: 'Round {n} of 5',
            needleScore: 'Score {n}',
            needleMiss: 'Missed',
            needleDone: 'Final: {n} of 500.',
            causesTitle: 'Common Causes',
            termsTitle: 'Related Terms & Synonyms',
            causes: [
                ['Mistyped URLs', 'A spelling error, extra slash, or wrong character in the address bar.'],
                ['Deleted or moved pages', 'Content was removed or moved to a new address without a redirect.'],
                ['Broken links', 'A link on this site or another points to an address that is outdated or no longer exists.']
            ],
            terms: [
                ['Broken link / dead link', 'A link that leads to a 404 page instead of working content.'],
                ['Page not found', 'The plain-English message that goes with the 404 code.'],
                ['Soft 404', 'A page that says "not found" to visitors but wrongly returns 200 OK to browsers and search engines. (This page is a real 404.)'],
                ['410 Gone', 'A status code for a page that was removed permanently, not just missing.']
            ],
            e1: 'Nothing lives at',
            e2: '. The page was moved, removed, or never existed, and the station that carried it has signed off. The way back still works.',
            cta: 'Take me home',
            sub: 'Or tune the receiver and hear what the night operator left behind.',
            meta: 'Recording since 04:17',
            rxTitle: 'Radio receiver',
            dialLabel: 'Tuning frequency',
            hint: 'Which way?',
            auto: 'Tune it for me',
            soundOff: 'Sound: off',
            soundOn: 'Sound: on',
            soundNA: 'Sound: unavailable',
            guess: 'The signal might have meant ',
            unit: 'megahertz',
            labels: { noise: 'static', faint: 'faint signal', clear: 'clear signal', locked: 'locked' },
            status: {
                noise: 'Static. Turn the dial slowly. Arrow keys work too.',
                faint: 'Something under the static. A voice, maybe.',
                clear: 'Closer. The words are almost there.',
                locked: 'Signal held. The last broadcast is on screen. The door home is open.'
            },
            on: 'You are on it. Hold still.',
            closeUp: 'Very close. Drift a little lower.',
            closeDown: 'Very close. Drift a little higher.',
            farHigh: 'Colder here. Try lower frequencies.',
            farLow: 'Colder here. Try higher frequencies.',
            offline: 'Your own line just went dead too. Reconnect and the way home will open.',
            ghost: 'WLST 94.1: “We lost.” Station identification, repeating.',
            secret: 'Scratched into the casing: the lamp was never on a timer. Someone kept turning it back on.',
            lines: [
                'Night desk, WLST. If this is reaching anyone, the tower is dark but I am still here.',
                'Nobody has aired on {path} since 04:17. I checked twice.',
                'The road you followed was taken off the map. It happens. Nobody is angry.',
                'Do not stay for the static. It is only the sound of everything we used to say.',
                'The door marked HOME is still unlocked. Walk toward the green light. — N.O.'
            ]
        },
        hi: {
            skip: 'घर का रास्ता सीधे देखें',
            offair: 'प्रसारण बंद',
            title: 'यह फ़्रीक्वेंसी शांत हो गई।',
            arcadeTitle: 'इंतज़ार के दौरान: स्टेशन आर्केड',
            arcadeNote: 'वैकल्पिक। यहाँ कुछ भी घर के रास्ते को नहीं बदलता।',
            tabPong: 'घोस्ट पोंग',
            tabEcho: 'मोर्स इको',
            tabNeedle: 'सुई लॉक',
            start: 'शुरू करें',
            again: 'फिर खेलें',
            dotBtn: 'डॉट',
            dashBtn: 'डैश',
            lockBtn: 'लॉक',
            pongHelp: 'भूत को हराकर 5 तक पहुँचें। ↑ ↓ या W / S से चलाएँ, या स्क्रीन पर उँगली घुमाएँ।',
            echoHelp: 'लैंप देखें, फिर पैटर्न दोहराएँ। डॉट के लिए “.” या Z दबाएँ। डैश के लिए “-” या X दबाएँ।',
            needleHelp: 'सुई को हरे हिस्से में रोकें। Space या लॉक बटन दबाएँ। 5 राउंड।',
            pongScore: 'आप {a} · भूत {b}',
            pongWin: 'आप जीते। भूत ओझल हो गया।',
            pongLose: 'इस बार भूत जीता।',
            echoWatch: 'लैंप देखिए…',
            echoGo: 'आपकी बारी: {n} संकेत।',
            echoOver: 'ग़लत संकेत। आप {n} राउंड टिके।',
            echoBest: 'सर्वश्रेष्ठ: {n}',
            echoNice: 'राउंड {n} पूरा।',
            echoSecret: 'पाँच राउंड। इतना HOME लिखने के लिए काफ़ी है। रास्ता आप हमेशा जानते थे।',
            needleRound: 'राउंड {n} / 5',
            needleScore: 'स्कोर {n}',
            needleMiss: 'चूक गए',
            needleDone: 'कुल: 500 में से {n}।',
            causesTitle: 'आम कारण',
            termsTitle: 'संबंधित शब्द और पर्यायवाची',
            causes: [
                ['ग़लत टाइप किया गया URL', 'वर्तनी की ग़लती, अतिरिक्त स्लैश या पते में कोई ग़लत अक्षर।'],
                ['हटाए या बदले गए पेज', 'सामग्री हटा दी गई या बिना रीडायरेक्ट के नए पते पर चली गई।'],
                ['टूटे हुए लिंक', 'इस साइट या किसी और साइट का लिंक ऐसे पते की ओर इशारा करता है जो पुराना है या अब मौजूद नहीं।']
            ],
            terms: [
                ['टूटा लिंक / डेड लिंक', 'ऐसा लिंक जो काम करती सामग्री की जगह 404 पेज पर ले जाता है।'],
                ['पेज नहीं मिला', '404 कोड के साथ दिखने वाला सीधा-सादा संदेश।'],
                ['सॉफ़्ट 404', 'ऐसा पेज जो आगंतुकों को "नहीं मिला" दिखाता है, पर ब्राउज़र और सर्च इंजन को ग़लती से 200 OK लौटाता है। (यह पेज असली 404 है।)'],
                ['410 Gone', 'ऐसा स्टेटस कोड जो उस पेज के लिए है जिसे हमेशा के लिए हटा दिया गया हो, सिर्फ़ गुम नहीं हुआ।']
            ],
            e1: 'यहाँ कुछ नहीं मिला:',
            e2: '। पेज हटाया गया, बदला गया या कभी था ही नहीं। रास्ता घर तक अब भी खुला है।',
            cta: 'मुझे घर ले चलो',
            sub: 'या रिसीवर ट्यून करें और सुनें कि रात के ऑपरेटर ने क्या छोड़ा है।',
            meta: '04:17 से रिकॉर्डिंग जारी',
            rxTitle: 'रेडियो रिसीवर',
            dialLabel: 'ट्यूनिंग फ़्रीक्वेंसी',
            hint: 'किधर?',
            auto: 'मेरे लिए ट्यून करो',
            soundOff: 'ध्वनि: बंद',
            soundOn: 'ध्वनि: चालू',
            soundNA: 'ध्वनि: उपलब्ध नहीं',
            guess: 'शायद सिग्नल का मतलब था ',
            unit: 'मेगाहर्ट्ज़',
            labels: { noise: 'शोर', faint: 'धीमा सिग्नल', clear: 'साफ़ सिग्नल', locked: 'पकड़ा गया' },
            status: {
                noise: 'सिर्फ़ शोर। डायल धीरे घुमाइए। तीर वाली कुंजियाँ भी चलती हैं।',
                faint: 'शोर के नीचे कुछ है। शायद कोई आवाज़।',
                clear: 'क़रीब हैं। शब्द लगभग साफ़ हैं।',
                locked: 'सिग्नल पकड़ा गया। आख़िरी प्रसारण स्क्रीन पर है। घर का दरवाज़ा खुला है।'
            },
            on: 'आप सही जगह हैं। हाथ रोकिए।',
            closeUp: 'बहुत क़रीब। थोड़ा नीचे आइए।',
            closeDown: 'बहुत क़रीब। थोड़ा ऊपर जाइए।',
            farHigh: 'ठंडा। कम फ़्रीक्वेंसी आज़माइए।',
            farLow: 'ठंडा। ज़्यादा फ़्रीक्वेंसी आज़माइए।',
            offline: 'आपकी अपनी लाइन भी कट गई। दोबारा जुड़ें, घर का रास्ता खुल जाएगा।',
            ghost: 'WLST 94.1: “हम खो गए।” स्टेशन पहचान, दोहराई जा रही है।',
            secret: 'खोल पर खुरचा हुआ: लैंप कभी टाइमर पर नहीं था। कोई उसे बार-बार जलाता रहा।',
            lines: [
                'रात्रि डेस्क, WLST। अगर यह किसी तक पहुँच रहा है, तो टावर बुझ चुका है, पर मैं यहीं हूँ।',
                '04:17 के बाद {path} पर कोई प्रसारण नहीं हुआ। मैंने दो बार देखा।',
                'आप जिस रास्ते पर आए, वह नक़्शे से हटा दिया गया। ऐसा होता है। कोई नाराज़ नहीं है।',
                'शोर में मत रुकिए। यह बस उन सब बातों की आवाज़ है जो हम कभी कहते थे।',
                'जिस दरवाज़े पर HOME लिखा है, वह अब भी खुला है। हरी रोशनी की ओर चलिए। — N.O.'
            ]
        },
        ta: {
            skip: 'வீட்டிற்கான வழிக்குச் செல்',
            offair: 'ஒலிபரப்பு நிறுத்தம்',
            title: 'இந்த அலைவரிசை அமைதியாகிவிட்டது.',
            arcadeTitle: 'காத்திருக்கும் நேரத்தில்: நிலைய விளையாட்டரங்கம்',
            arcadeNote: 'விருப்பத்திற்குரியது. இங்கு எதுவும் வீட்டிற்கான வழியை மாற்றாது.',
            tabPong: 'பேய் பாங்',
            tabEcho: 'மோர்ஸ் எதிரொலி',
            tabNeedle: 'முள் பூட்டு',
            start: 'தொடங்கு',
            again: 'மீண்டும் விளையாடு',
            dotBtn: 'புள்ளி',
            dashBtn: 'கோடு',
            lockBtn: 'பூட்டு',
            pongHelp: 'பேயை வென்று 5 புள்ளிகள் எடுங்கள். ↑ ↓ அல்லது W / S மூலம் நகர்த்துங்கள், அல்லது திரையில் விரலை இழுங்கள்.',
            echoHelp: 'விளக்கைக் கவனித்து, அந்த வரிசையை மீண்டும் செய்யுங்கள். புள்ளிக்கு “.” அல்லது Z, கோட்டிற்கு “-” அல்லது X.',
            needleHelp: 'முள்ளைப் பச்சைப் பகுதிக்குள் நிறுத்துங்கள். Space அல்லது பூட்டு பொத்தானை அழுத்துங்கள். 5 சுற்றுகள்.',
            pongScore: 'நீங்கள் {a} · பேய் {b}',
            pongWin: 'நீங்கள் வென்றீர்கள். பேய் மறைந்தது.',
            pongLose: 'இந்த முறை பேய் வென்றது.',
            echoWatch: 'விளக்கைக் கவனியுங்கள்…',
            echoGo: 'உங்கள் முறை: {n} குறியீடுகள்.',
            echoOver: 'தவறான குறியீடு. {n} சுற்றுகள் தாக்குப்பிடித்தீர்கள்.',
            echoBest: 'சிறந்தது: {n}',
            echoNice: 'சுற்று {n} முடிந்தது.',
            echoSecret: 'ஐந்து சுற்றுகள். HOME என்று எழுத இது போதும். வழி உங்களுக்கு எப்போதும் தெரியும்.',
            needleRound: 'சுற்று {n} / 5',
            needleScore: 'மதிப்பெண் {n}',
            needleMiss: 'தவறவிட்டீர்கள்',
            needleDone: 'மொத்தம்: 500-இல் {n}.',
            causesTitle: 'பொதுவான காரணங்கள்',
            termsTitle: 'தொடர்புடைய சொற்களும் ஒத்த சொற்களும்',
            causes: [
                ['தவறாகத் தட்டச்சு செய்த URL', 'எழுத்துப்பிழை, கூடுதல் சாய்வுக்கோடு அல்லது முகவரியில் தவறான எழுத்து.'],
                ['நீக்கப்பட்ட அல்லது இடம் மாறிய பக்கங்கள்', 'உள்ளடக்கம் நீக்கப்பட்டது அல்லது வழிமாற்றம் இல்லாமல் புதிய முகவரிக்கு மாற்றப்பட்டது.'],
                ['உடைந்த இணைப்புகள்', 'இந்தத் தளத்திலோ வேறு தளத்திலோ உள்ள இணைப்பு காலாவதியான அல்லது இல்லாத முகவரியைச் சுட்டுகிறது.']
            ],
            terms: [
                ['உடைந்த இணைப்பு / செயலிழந்த இணைப்பு', 'வேலை செய்யும் உள்ளடக்கத்துக்குப் பதிலாக 404 பக்கத்துக்கு இட்டுச் செல்லும் இணைப்பு.'],
                ['பக்கம் கிடைக்கவில்லை', '404 குறியீட்டுடன் வரும் எளிய செய்தி.'],
                ['சாஃப்ட் 404', 'பார்வையாளர்களுக்கு "கிடைக்கவில்லை" எனக் காட்டி, உலாவிகளுக்கும் தேடுபொறிகளுக்கும் தவறாக 200 OK தரும் பக்கம். (இந்தப் பக்கம் உண்மையான 404.)'],
                ['410 Gone', 'நிரந்தரமாக நீக்கப்பட்ட பக்கத்துக்கான நிலைக் குறியீடு, வெறுமனே காணாமல் போனதற்கல்ல.']
            ],
            e1: 'இங்கு எதுவும் இல்லை:',
            e2: '. பக்கம் நீக்கப்பட்டிருக்கலாம், இடம் மாறியிருக்கலாம், அல்லது இருந்ததே இல்லை. வீட்டிற்கான வழி இன்னும் திறந்தே இருக்கிறது.',
            cta: 'என்னை வீட்டிற்கு அழைத்துச் செல்',
            sub: 'அல்லது ரிசீவரை டியூன் செய்து, இரவு ஆபரேட்டர் விட்டுச்சென்றதைக் கேளுங்கள்.',
            meta: '04:17 முதல் பதிவு நடக்கிறது',
            rxTitle: 'வானொலி ரிசீவர்',
            dialLabel: 'அலைவரிசை',
            hint: 'எந்தப் பக்கம்?',
            auto: 'எனக்காக டியூன் செய்',
            soundOff: 'ஒலி: அணைப்பு',
            soundOn: 'ஒலி: இயக்கம்',
            soundNA: 'ஒலி: கிடைக்கவில்லை',
            guess: 'சிக்னல் இதைக் குறிக்கலாம்: ',
            unit: 'மெகாஹெர்ட்ஸ்',
            labels: { noise: 'இரைச்சல்', faint: 'மெல்லிய சிக்னல்', clear: 'தெளிவான சிக்னல்', locked: 'கிடைத்தது' },
            status: {
                noise: 'வெறும் இரைச்சல். டயலை மெதுவாகத் திருப்புங்கள். அம்பு விசைகளும் வேலை செய்யும்.',
                faint: 'இரைச்சலுக்குள் ஏதோ இருக்கிறது. ஒரு குரல் போல.',
                clear: 'நெருங்கிவிட்டீர்கள். வார்த்தைகள் கிட்டத்தட்ட தெளிவு.',
                locked: 'சிக்னல் கிடைத்தது. கடைசி ஒலிபரப்பு திரையில் உள்ளது. வீட்டிற்கான கதவு திறந்திருக்கிறது.'
            },
            on: 'சரியான இடத்தில் இருக்கிறீர்கள். அசையாமல் இருங்கள்.',
            closeUp: 'மிக அருகில். சற்று குறையுங்கள்.',
            closeDown: 'மிக அருகில். சற்று உயர்த்துங்கள்.',
            farHigh: 'குளிர். குறைந்த அலைவரிசையை முயலுங்கள்.',
            farLow: 'குளிர். அதிக அலைவரிசையை முயலுங்கள்.',
            offline: 'உங்கள் இணைப்பும் துண்டிக்கப்பட்டது. மீண்டும் இணைந்தால் வீட்டிற்கான வழி திறக்கும்.',
            ghost: 'WLST 94.1: “நாங்கள் தொலைந்துவிட்டோம்.” நிலைய அடையாளம், மீண்டும் மீண்டும்.',
            secret: 'உறையில் கீறப்பட்டிருக்கிறது: விளக்கு ஒருபோதும் டைமரில் இல்லை. யாரோ அதை மீண்டும் மீண்டும் ஏற்றிக்கொண்டிருந்தார்கள்.',
            lines: [
                'இரவு மேசை, WLST. இது யாரிடமாவது சென்றடைந்தால், கோபுரம் இருளில் இருக்கிறது, ஆனால் நான் இன்னும் இங்கே இருக்கிறேன்.',
                '04:17-க்குப் பிறகு {path} அலைவரிசையில் யாரும் ஒலிபரப்பவில்லை. இரண்டு முறை பார்த்தேன்.',
                'நீங்கள் வந்த பாதை வரைபடத்திலிருந்து நீக்கப்பட்டுவிட்டது. இது நடக்கும். யாரும் கோபமாக இல்லை.',
                'இரைச்சலில் தங்காதீர்கள். அது நாம் ஒருகாலத்தில் சொன்ன எல்லாவற்றின் ஒலி மட்டுமே.',
                'HOME என்று குறிக்கப்பட்ட கதவு இன்னும் திறந்தே இருக்கிறது. பச்சை ஒளியை நோக்கி நடங்கள். — N.O.'
            ]
        }
    };

    const $ = (id) => document.getElementById(id);
    const dial = $('dial'),
        freqEl = $('freq'),
        meter = $('meter'),
        statusEl = $('status');
    const logEl = $('log'),
        canvas = $('static'),
        scope = $('scope'),
        wear = $('wear'),
        labels = $('labels');
    const hintBtn = $('hint'),
        autoBtn = $('auto'),
        soundBtn = $('sound');
    const lamp = $('lamp'),
        ghostEl = $('ghost'),
        clockEl = $('clock');
    const hushEl = $('hush'),
        hushCv = $('hushCv');

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

    /* ---- Show the broken path (textContent only, never innerHTML) ---- */
    let path = location.pathname || '/';
    try { path = decodeURIComponent(path); } catch (_) { /* keep raw */ }
    if (path.length > 60) path = path.slice(0, 57) + '…';
    $('lostPath').textContent = path;

    /* ---- The path decides the frequency: every missing URL has its own station ---- */
    function hash(str) {
        let h = 2166136261;
        for (let i = 0; i < str.length; i++) {
            h ^= str.charCodeAt(i);
            h = Math.imul(h, 16777619);
        }
        return h >>> 0;
    }
    const target = MIN + (hash(location.pathname.toLowerCase()) % (MAX - MIN + 1));
    let start = target > 980 ? target - 90 : target + 90;
    if (start === GHOST_FREQ) start += 3;

    dial.min = MIN;
    dial.max = MAX;
    dial.value = start;
    wear.style.left = ((target - MIN) / (MAX - MIN) * 100) + '%';

    for (let f = 88; f <= 108; f += 4) {
        const s = document.createElement('span');
        s.textContent = f;
        s.style.left = ((f * 10 - MIN) / (MAX - MIN) * 100) + '%';
        labels.appendChild(s);
    }

    /* ---- Language ---- */
    let lang = 'en';
    try {
        const saved = localStorage.getItem('wlst-lang');
        if (saved && T[saved]) lang = saved;
        else {
            const prefs = (navigator.languages || [navigator.language || 'en']).map((l) => String(l).slice(0, 2).toLowerCase());
            lang = prefs.find((l) => T[l]) || 'en';
        }
    } catch (_) { /* storage blocked: stay on English */ }

    // Shared with games.js
    window.WLST = { t: () => T[lang] };

    /* ---- Transmission lines ---- */
    const lineEls = T.en.lines.map(() => {
        const p = document.createElement('p');
        p.className = 'line';
        logEl.appendChild(p);
        return p;
    });

    function lineText(i) { return T[lang].lines[i].split('{path}').join(path); }

    function garble(text, chance) {
        if (chance <= 0) return text;
        let out = '';
        for (const ch of text) {
            out += (ch === ' ' || Math.random() > chance) ?
                ch :
                GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
        }
        return out;
    }

    /* ---- Canvases ---- */
    const ctx = canvas.getContext('2d');
    const W = canvas.width,
        H = canvas.height;
    const img = ctx.createImageData(W, H);
    const sctx = scope.getContext('2d');
    let noise = 1,
        signal = 0;

    function paintStatic() {
        const d = img.data;
        const density = 0.04 + 0.62 * noise;
        for (let i = 0; i < d.length; i += 4) {
            if (Math.random() < density) {
                const v = 90 + Math.floor(Math.random() * 120);
                d[i] = v;
                d[i + 1] = v - 6;
                d[i + 2] = v - 16;
                d[i + 3] = 40 + Math.floor(Math.random() * 90) * noise + 20;
            } else {
                d[i + 3] = 0;
            }
        }
        ctx.putImageData(img, 0, 0);
    }

    /* Oscilloscope: noise collapses into a clean carrier as the signal firms up */
    function drawScope(t) {
        const w = scope.width,
            h = scope.height,
            c = sctx;
        c.clearRect(0, 0, w, h);
        c.strokeStyle = 'rgba(157,255,122,.13)';
        c.lineWidth = 1;
        for (let x = 0; x <= w; x += w / 8) {
            c.beginPath();
            c.moveTo(x, 0);
            c.lineTo(x, h);
            c.stroke();
        }
        for (let y = 0; y <= h; y += h / 4) {
            c.beginPath();
            c.moveTo(0, y);
            c.lineTo(w, y);
            c.stroke();
        }
        c.strokeStyle = '#9dff7a';
        c.lineWidth = 2;
        c.shadowColor = '#9dff7a';
        c.shadowBlur = 6;
        c.beginPath();
        const amp = h * 0.34 * (0.12 + 0.88 * signal);
        for (let x = 0; x <= w; x += 3) {
            const n = (Math.random() - 0.5) * h * 0.95 * noise;
            const y = h / 2 + Math.sin(x * 0.05 + t * 0.004) * amp + n;
            if (x === 0) c.moveTo(x, y);
            else c.lineTo(x, y);
        }
        c.stroke();
        c.shadowBlur = 0;
    }

    /* Sound haze: audio spectrum as soft white bars; the CSS grayscale + blur does the rest */
    const hctx = hushCv.getContext('2d');

    function drawHush() {
        if (!soundOn) return;
        const w = hushCv.width,
            h = hushCv.height;
        hctx.fillStyle = 'rgba(0,0,0,0.28)'; // fade trail
        hctx.fillRect(0, 0, w, h);
        let sum = 0,
            n = 0;
        if (analyser && freqData) {
            analyser.getByteFrequencyData(freqData);
            n = freqData.length;
            const bw = w / n;
            for (let i = 0; i < n; i++) {
                const v = (freqData[i] / 255) * Math.max(0.3, noise);
                sum += v;
                const bh = v * h * 1.4;
                hctx.fillStyle = 'rgba(255,255,255,' + (0.2 + v * 0.7).toFixed(2) + ')';
                hctx.fillRect(i * bw, (h - bh) / 2, bw - 1, bh);
            }
        }
        pulse *= 0.88; // each Morse beep flares the whole haze
        if (pulse > 0.03) {
            hctx.fillStyle = 'rgba(255,255,255,' + (pulse * 0.55).toFixed(2) + ')';
            hctx.fillRect(0, 0, w, h);
        }
        const level = n ? Math.min(1, (sum / n) * 2.2) : 0;
        hushEl.style.setProperty('--lvl', level.toFixed(2));
    }

    function tick() {
        paintStatic();
        drawScope(performance.now());
        drawHush();
    }

    let timer = null;

    function startLoop() {
        stopLoop();
        if (reduceMotion.matches || document.hidden) return;
        timer = setInterval(tick, 80);
    }

    function stopLoop() {
        if (timer) {
            clearInterval(timer);
            timer = null;
        }
    }
    document.addEventListener('visibilitychange', startLoop);
    reduceMotion.addEventListener('change', () => {
        startLoop();
        render();
    });

    /* ---- Audio: silent by default, starts only after a click, always has a mute ---- */
    let ac = null,
        gain = null,
        toneGain = null,
        soundOn = false;
    let analyser = null,
        freqData = null,
        pulse = 0;

    function ensureAudio() {
        if (ac) return true;
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return false;
        ac = new AC();
        const len = ac.sampleRate * 2;
        const buf = ac.createBuffer(1, len, ac.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
        const src = ac.createBufferSource();
        src.buffer = buf;
        src.loop = true;
        const bp = ac.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = 1800;
        bp.Q.value = 0.5;
        gain = ac.createGain();
        gain.gain.value = 0;
        src.connect(bp);
        bp.connect(gain);
        gain.connect(ac.destination);
        // read the spectrum before the volume stage so the haze moves even at a whisper
        analyser = ac.createAnalyser();
        analyser.fftSize = 64;
        freqData = new Uint8Array(analyser.frequencyBinCount);
        bp.connect(analyser);
        src.start();
        // soft beacon tone for the Morse "HOME"
        const osc = ac.createOscillator();
        osc.type = 'sine';
        osc.frequency.value = 620;
        toneGain = ac.createGain();
        toneGain.gain.value = 0;
        osc.connect(toneGain);
        toneGain.connect(ac.destination);
        osc.start();
        return true;
    }

    function applyVolume() {
        if (!gain) return;
        gain.gain.setTargetAtTime(soundOn ? 0.05 * noise : 0, ac.currentTime, 0.15);
    }

    function tone(on) {
        if (on && soundOn) pulse = 1;
        if (!toneGain) return;
        toneGain.gain.setTargetAtTime(on && soundOn ? 0.04 : 0, ac.currentTime, 0.01);
    }

    const audioAvailable = !!(window.AudioContext || window.webkitAudioContext);

    function renderSoundButton() {
        soundBtn.setAttribute('aria-pressed', String(soundOn));
        soundBtn.textContent = !audioAvailable ? T[lang].soundNA : soundOn ? T[lang].soundOn : T[lang].soundOff;
        soundBtn.disabled = !audioAvailable;
    }

    soundBtn.addEventListener('click', () => {
        if (!ensureAudio()) return;
        soundOn = !soundOn;
        if (soundOn && ac.state === 'suspended') ac.resume();
        renderSoundButton();
        applyVolume();
        document.body.classList.toggle('sound-on', soundOn);
        if (!soundOn) {
            tone(false);
            hctx.clearRect(0, 0, hushCv.width, hushCv.height);
            hushEl.style.setProperty('--lvl', '0');
        } else if (reduceMotion.matches) {
            hushEl.style.setProperty('--lvl', '0.3'); // still haze, no animation
        }
    });

    /* ---- Morse beacon: spells H-O-M-E on the green lamp once the signal is held ---- */
    const MORSE = [
        [1, 1, 1, 1],
        [3, 3, 3],
        [3, 3],
        [1]
    ];
    let morseRun = 0;

    function stopMorse() {
        morseRun++;
        lamp.classList.remove('on', 'steady');
        tone(false);
    }

    function startMorse() {
        stopMorse();
        if (reduceMotion.matches) { lamp.classList.add('steady'); return; }
        const id = ++morseRun;
        const U = 200;

        function play(l, s) {
            if (id !== morseRun) return;
            if (l >= MORSE.length) { setTimeout(() => play(0, 0), U * 7); return; }
            lamp.classList.add('on');
            tone(true);
            setTimeout(() => {
                if (id !== morseRun) return;
                lamp.classList.remove('on');
                tone(false);
                const lastOfLetter = s === MORSE[l].length - 1;
                setTimeout(() => (lastOfLetter ? play(l + 1, 0) : play(l, s + 1)), U * (lastOfLetter ? 3 : 1));
            }, MORSE[l][s] * U);
        }
        play(0, 0);
    }

    /* ---- State + rendering ---- */
    let lastState = '';
    let wasLocked = false;
    let currentState = 'noise';

    function setStatus(text) { statusEl.textContent = text; }

    function render() {
        const v = Number(dial.value);
        const d = Math.abs(v - target);
        const s = Math.max(0, 1 - d / WIDTH);
        const locked = d <= LOCK_DISTANCE;
        signal = locked ? 1 : s;
        noise = locked ? 0.04 : Math.max(0.08, 1 - s);

        const state = locked ? 'locked' : s > 0.6 ? 'clear' : s > 0.25 ? 'faint' : 'noise';
        currentState = state;
        const freq = (v / 10).toFixed(1);
        const t = T[lang];

        freqEl.textContent = freq + ' MHz';
        meter.style.width = (locked ? 100 : s * 100) + '%';
        dial.setAttribute('aria-valuetext', freq + ' ' + t.unit + ', ' + t.labels[state]);

        const chance = locked ? 0 : Math.min(0.85, (1 - s) * 1.1);
        lineEls.forEach((el, i) => {
            const show = locked || s >= THRESHOLDS[i];
            el.classList.toggle('on', show);
            if (show) el.textContent = garble(lineText(i), chance);
        });

        // Garbled text is noise to a screen reader; expose the log only once it is readable.
        if (locked) logEl.removeAttribute('aria-hidden');
        else logEl.setAttribute('aria-hidden', 'true');

        // The secret station: the call frequency itself
        const ghost = v === GHOST_FREQ && !locked;
        ghostEl.hidden = !ghost;
        if (ghost) ghostEl.textContent = t.ghost;

        document.body.classList.toggle('locked', locked);

        if (locked && !wasLocked) {
            logEl.classList.add('resolve');
            startMorse();
            if (navigator.vibrate && !reduceMotion.matches) navigator.vibrate(18);
        } else if (!locked && wasLocked) {
            logEl.classList.remove('resolve');
            stopMorse();
        }
        wasLocked = locked;

        if (state !== lastState) {
            lastState = state;
            setStatus(t.status[state]);
        }

        applyVolume();
        if (reduceMotion.matches) tick(); // no loop, so repaint on each change
    }

    /* ---- "It knows the way back": fuzzy-match the last path segment against KNOWN_ROUTES ---- */
    function lev(a, b) {
        const m = a.length,
            n = b.length;
        const row = Array.from({ length: n + 1 }, (_, j) => j);
        for (let i = 1; i <= m; i++) {
            let prev = row[0];
            row[0] = i;
            for (let j = 1; j <= n; j++) {
                const tmp = row[j];
                row[j] = Math.min(row[j] + 1, row[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
                prev = tmp;
            }
        }
        return row[n];
    }

    let guessHref = null;
    (function findGuess() {
        const seg = location.pathname.toLowerCase().split('/').filter(Boolean).pop();
        if (!seg || !KNOWN_ROUTES.length) return;
        let best = null,
            bestScore = Infinity;
        for (const r of KNOWN_ROUTES) {
            const rs = r.toLowerCase().split('/').filter(Boolean).pop();
            if (!rs) continue;
            let score = lev(seg, rs);
            if (seg.includes(rs) || rs.includes(seg)) score = Math.min(score, 1);
            if (score < bestScore) {
                bestScore = score;
                best = r;
            }
        }
        if (best && bestScore <= Math.max(2, Math.floor(seg.length / 3))) guessHref = best;
    })();

    function renderGuess() {
        const box = $('guess');
        if (!guessHref) return;
        box.textContent = T[lang].guess;
        const a = document.createElement('a');
        a.href = guessHref;
        a.textContent = guessHref;
        box.appendChild(a);
        box.appendChild(document.createTextNode('.'));
        box.hidden = false;
    }

    /* ---- Causes + related terms: bold term, plain description (textContent only) ---- */
    function fillList(id, items) {
        const ul = $(id);
        ul.textContent = '';
        items.forEach(([term, desc]) => {
            const li = document.createElement('li');
            const strong = document.createElement('strong');
            strong.textContent = term + ':';
            li.appendChild(strong);
            li.appendChild(document.createTextNode(' ' + desc));
            ul.appendChild(li);
        });
    }

    function renderNotes() {
        fillList('causesList', T[lang].causes);
        fillList('termsList', T[lang].terms);
    }

    /* ---- Apply language ---- */
    function applyLang(code, persist) {
        if (!T[code]) return;
        lang = code;
        document.documentElement.lang = code;
        document.querySelectorAll('[data-i18n]').forEach((el) => {
            const val = T[code][el.getAttribute('data-i18n')];
            if (typeof val === 'string') el.textContent = val;
        });
        document.querySelectorAll('[data-lang]').forEach((b) => {
            b.setAttribute('aria-pressed', String(b.getAttribute('data-lang') === code));
        });
        if (persist) { try { localStorage.setItem('wlst-lang', code); } catch (_) { /* ignore */ } }
        renderSoundButton();
        renderGuess();
        renderNotes();
        const sec = $('secret');
        if (!sec.hidden) sec.textContent = T[code].secret;
        lastState = '';
        render();
        document.dispatchEvent(new CustomEvent('wlst-lang'));
    }

    document.querySelectorAll('[data-lang]').forEach((b) => {
        b.addEventListener('click', () => applyLang(b.getAttribute('data-lang'), true));
    });

    /* ---- Controls ---- */
    dial.addEventListener('input', render);

    autoBtn.addEventListener('click', () => {
        dial.value = target;
        render();
        dial.focus();
    });

    hintBtn.addEventListener('click', () => {
        const d = Number(dial.value) - target;
        const t = T[lang];
        let msg;
        if (Math.abs(d) <= LOCK_DISTANCE) msg = t.on;
        else if (Math.abs(d) < 20) msg = d > 0 ? t.closeUp : t.closeDown;
        else msg = d > 0 ? t.farHigh : t.farLow;
        setStatus(msg);
    });

    /* ---- A secret for the curious: click the red recording light three times ---- */
    let clicks = 0;
    $('rec').addEventListener('click', () => {
        clicks++;
        if (clicks === 3) {
            const s = $('secret');
            s.textContent = T[lang].secret;
            s.hidden = false;
        }
    });

    /* ---- Time spent on this dead frequency ---- */
    const born = Date.now();

    function pad(n) { return String(n).padStart(2, '0'); }
    setInterval(() => {
        if (document.hidden) return;
        const sec = Math.floor((Date.now() - born) / 1000);
        const h = Math.floor(sec / 3600),
            m = Math.floor((sec % 3600) / 60),
            s = sec % 60;
        clockEl.textContent = (h ? pad(h) + ':' : '') + pad(m) + ':' + pad(s);
    }, 1000);

    /* ---- Offline awareness ---- */
    window.addEventListener('offline', () => setStatus(T[lang].offline));
    window.addEventListener('online', () => setStatus(T[lang].status[currentState]));

    /* ---- Works offline: remember this 404 so a reload without network still shows it ---- */
    if ('serviceWorker' in navigator && window.isSecureContext) {
        navigator.serviceWorker.register('/sw.js').catch(() => { /* optional enhancement */ });
    }

    applyLang(lang, false);
    startLoop();
})();