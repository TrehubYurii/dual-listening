globalThis.bilingualListeningDefaults = Object.freeze({
  panelEnabled: false,
  autoStereo: true,
  ukrainianSubtitles: false,
  firstListMode: false,
  secondListMode: false,
  secondLanguage: 'uk',
  firstList: ['en', 'de', 'fr', 'es', 'it', 'ja', 'zh'],
  secondList: ['uk', 'en', 'ru']
});

(() => {
const interfaceLabels = {
  "Dual Listening": ["Подвійне прослуховування", "Двойное прослушивание", "Dual Listening", "Doppeltes Hören", "Écoute double", "Podwójne słuchanie", "Escucha doble", "Ascolto doppio", "デュアルリスニング", "双重聆听"],
  "Два файли": ["Два файли", "Два файла", "Two files", "Zwei Dateien", "Deux fichiers", "Dwa pliki", "Dos archivos", "Due file", "2つのファイル", "两个文件"],
  "Bilingual Listening": ["Двомовне прослуховування", "Двуязычное прослушивание", "Bilingual Listening", "Zweisprachiges Hören", "Écoute bilingue", "Słuchanie dwujęzyczne", "Escucha bilingüe", "Ascolto bilingue", "二言語リスニング", "双语听力"],
  "Увімкнути стерео": ["Увімкнути стерео", "Включить стерео", "Enable stereo", "Stereo einschalten", "Activer la stéréo", "Włącz stereo", "Activar estéreo", "Attiva stereo", "ステレオをオン", "开启立体声"],
  "Вимкнути стерео": ["Вимкнути стерео", "Выключить стерео", "Disable stereo", "Stereo ausschalten", "Désactiver la stéréo", "Wyłącz stereo", "Desactivar estéreo", "Disattiva stereo", "ステレオをオフ", "关闭立体声"],
  "Вимкнути звук": ["Вимкнути звук", "Выключить звук", "Mute", "Stummschalten", "Couper le son", "Wycisz", "Silenciar", "Disattiva audio", "ミュート", "静音"],
  "Увімкнути звук": ["Увімкнути звук", "Включить звук", "Unmute", "Ton einschalten", "Rétablir le son", "Włącz dźwięk", "Activar sonido", "Attiva audio", "ミュート解除", "取消静音"],
  "Показати другий програвач": ["Показати другий програвач", "Показать второй проигрыватель", "Show second player", "Zweiten Player zeigen", "Afficher le second lecteur", "Pokaż drugi odtwarzacz", "Mostrar el segundo reproductor", "Mostra il secondo lettore", "第2プレーヤーを表示", "显示第二个播放器"],
  "Сховати другий програвач": ["Сховати другий програвач", "Скрыть второй проигрыватель", "Hide second player", "Zweiten Player verbergen", "Masquer le second lecteur", "Ukryj drugi odtwarzacz", "Ocultar el segundo reproductor", "Nascondi il secondo lettore", "第2プレーヤーを隠す", "隐藏第二个播放器"],
  "Двомовні субтитри": ["Двомовні субтитри", "Двуязычные субтитры", "Bilingual subtitles", "Zweisprachige Untertitel", "Sous-titres bilingues", "Dwujęzyczne napisy", "Subtítulos bilingües", "Sottotitoli bilingui", "二言語字幕", "双语字幕"],
  "MP3 із субтитрами": ["MP3 із субтитрами", "MP3 с субтитрами", "MP3 with subtitles", "MP3 mit Untertiteln", "MP3 avec sous-titres", "MP3 z napisami", "MP3 con subtítulos", "MP3 con sottotitoli", "字幕付きMP3", "带字幕的 MP3"],
  "Вимкнути субтитри": ["Вимкнути субтитри", "Выключить субтитры", "Turn off subtitles", "Untertitel ausschalten", "Désactiver les sous-titres", "Wyłącz napisy", "Desactivar subtítulos", "Disattiva sottotitoli", "字幕をオフ", "关闭字幕"],
  "Увімкнути субтитри": ["Увімкнути субтитри", "Включить субтитры", "Turn on subtitles", "Untertitel einschalten", "Activer les sous-titres", "Włącz napisy", "Activar subtítulos", "Attiva sottotitoli", "字幕をオン", "开启字幕"],
  "Субтитри недоступні": ["Субтитри недоступні", "Субтитры недоступны", "Subtitles unavailable", "Keine Untertitel verfügbar", "Sous-titres indisponibles", "Napisy niedostępne", "Subtítulos no disponibles", "Sottotitoli non disponibili", "字幕はありません", "无可用字幕"],
  "Обміняти канали": ["Поміняти канали місцями", "Поменять каналы местами", "Swap channels", "Kanäle tauschen", "Inverser les canaux", "Zamień kanały", "Intercambiar canales", "Scambia canali", "チャンネルを入れ替える", "交换声道"],
  "Вимкнення загального звуку": ["Вимкнення загального звуку", "Отключение общего звука", "Mute master volume", "Gesamtton stummschalten", "Couper le son général", "Wycisz dźwięk główny", "Silenciar el volumen general", "Disattiva l’audio generale", "全体をミュート", "全局静音"],
  "Мовні пріоритети": ["Мовні пріоритети", "Языковые приоритеты", "Language priorities", "Sprachprioritäten", "Priorités linguistiques", "Priorytety języków", "Prioridades de idioma", "Priorità delle lingue", "言語の優先順位", "语言优先级"],
  "У режимі Ed перша доступна мова у списку має найвищий пріоритет. Перетягуйте мови або змінюйте порядок стрілками.": ["У режимі Ed перша доступна мова у списку має найвищий пріоритет. Перетягуйте мови або змінюйте порядок стрілками.", "В режиме Ed выбирается первый доступный язык в списке. Перетаскивайте языки или меняйте порядок стрелками.", "Ed mode selects the first available language in the list. Drag languages or use the arrows to reorder them.", "Im Ed-Modus wird die erste verfügbare Sprache der Liste gewählt. Ziehe Sprachen oder verschiebe sie mit den Pfeilen.", "Le mode Ed choisit la première langue disponible dans la liste. Faites glisser les langues ou utilisez les flèches pour les réorganiser.", "Tryb Ed wybiera pierwszy dostępny język z listy. Przeciągaj języki lub użyj strzałek, aby zmienić kolejność.", "El modo Ed elige el primer idioma disponible de la lista. Arrastra los idiomas o usa las flechas para reordenarlos.", "La modalità Ed sceglie la prima lingua disponibile nell’elenco. Trascina le lingue o usa le frecce per riordinarle.", "Ed モードではリストの先頭から利用可能な言語を選びます。ドラッグまたは矢印で順序を変更できます。", "Ed 模式会选择列表中第一个可用的语言。拖动语言或使用箭头即可调整顺序。"],
  "Відкривати панель розгорнутою": ["Відкривати панель розгорнутою", "Открывать панель развёрнутой", "Open the panel expanded", "Bedienfeld ausgeklappt öffnen", "Ouvrir le panneau déplié", "Otwieraj panel rozwinięty", "Abrir el panel desplegado", "Apri il pannello espanso", "パネルを展開して開く", "打开时展开面板"],
  "Автоматично вмикати стерео": ["Автоматично вмикати стерео", "Автоматически включать стерео", "Enable stereo automatically", "Stereo automatisch einschalten", "Activer automatiquement la stéréo", "Automatycznie włączaj stereo", "Activar estéreo automáticamente", "Attiva stereo automaticamente", "ステレオを自動でオンにする", "自动开启立体声"],
  "Окремі аудіодоріжки YouTube для лівого й правого каналів.": ["Окремі аудіодоріжки YouTube для лівого й правого каналів.", "Раздельные звуковые дорожки YouTube для левого и правого каналов.", "Separate YouTube audio tracks for the left and right channels.", "Separate YouTube-Tonspuren für den linken und rechten Kanal.", "Pistes audio YouTube distinctes pour les canaux gauche et droit.", "Osobne ścieżki dźwiękowe YouTube dla lewego i prawego kanału.", "Pistas de audio de YouTube independientes para los canales izquierdo y derecho.", "Tracce audio YouTube separate per i canali sinistro e destro.", "YouTube の左右のチャンネルに別々の音声トラックを割り当てます。", "为左右声道分别选择 YouTube 音轨。"],
  "Локалізація": ["Локалізація", "Локализация", "Localization", "Lokalisierung", "Localisation", "Lokalizacja", "Localización", "Localizzazione", "ローカライズ", "本地化"],
  "Світ": ["Світ", "Мир", "World", "Welt", "Monde", "Świat", "Mundo", "Mondo", "世界", "世界"],
  "Європа": ["Європа", "Европа", "Europe", "Europa", "Europe", "Europa", "Europa", "Europa", "ヨーロッパ", "欧洲"],
  "Латинська Америка": ["Латинська Америка", "Латинская Америка", "Latin America", "Lateinamerika", "Amérique latine", "Ameryka Łacińska", "Latinoamérica", "America Latina", "ラテンアメリカ", "拉丁美洲"],
  "Зберігаються файли:": ["Зберігаються файли:", "Сохраняются файлы:", "Saving files:", "Dateien werden gespeichert:", "Enregistrement des fichiers :", "Zapisywane pliki:", "Guardando archivos:", "Salvataggio dei file:", "保存するファイル:", "正在保存文件："],
  "Збережено:": ["Збережено:", "Сохранено:", "Saved:", "Gespeichert:", "Enregistré :", "Zapisano:", "Guardado:", "Salvato:", "保存済み:", "已保存："],
  "Ці файли вже існують. Перезаписати?": ["Ці файли вже існують. Перезаписати?", "Эти файлы уже существуют. Перезаписать?", "These files already exist. Overwrite them?", "Diese Dateien existieren bereits. Überschreiben?", "Ces fichiers existent déjà. Les remplacer ?", "Te pliki już istnieją. Zastąpić je?", "Estos archivos ya existen. ¿Sobrescribirlos?", "Questi file esistono già. Sovrascriverli?", "これらのファイルは既にあります。上書きしますか?", "这些文件已存在。是否覆盖？"],
  "Запис готовий. Натисніть «Зберегти MP3» і виберіть папку.": ["Запис готовий. Натисніть «Зберегти MP3» і виберіть папку.", "Запись готова. Нажмите «Сохранить MP3» и выберите папку.", "Recording ready. Click “Save MP3” and choose a folder.", "Aufnahme fertig. Klicken Sie auf „MP3 speichern“ und wählen Sie einen Ordner.", "Enregistrement prêt. Cliquez sur « Enregistrer le MP3 » et choisissez un dossier.", "Nagranie gotowe. Kliknij „Zapisz MP3” i wybierz folder.", "Grabación lista. Haz clic en «Guardar MP3» y elige una carpeta.", "Registrazione pronta. Fai clic su «Salva MP3» e scegli una cartella.", "録音完了。「MP3 を保存」をクリックしてフォルダーを選んでください。", "录音已完成。点击“保存 MP3”并选择文件夹。"],
  "Інструкція": ["Інструкція", "Инструкция", "User guide", "Anleitung", "Mode d’emploi", "Instrukcja", "Instrucciones", "Istruzioni", "使い方", "使用说明"],
  "Авто": ["Авто", "Авто", "Auto", "Automatisch", "Auto", "Auto", "Automático", "Automatico", "自動", "自动"],
  "Задати мовний профіль": ["Задати мовний профіль", "Задать языковой профиль", "Set language profile", "Sprachprofil wählen", "Choisir le profil linguistique", "Wybierz profil językowy", "Elegir perfil de idioma", "Scegli il profilo linguistico", "言語プロファイルを選択", "选择语言配置"],
  "Мовний профіль": ["Мовний профіль", "Языковой профиль", "Language profile", "Sprachprofil", "Profil linguistique", "Profil językowy", "Perfil de idioma", "Profilo linguistico", "言語プロファイル", "语言配置"],
  "Авторство": ["Авторство", "Авторы", "Authors", "Autoren", "Auteurs", "Autorzy", "Autores", "Autori", "作者", "作者"],
  "вручну": ["вручну", "вручную", "manual", "manuell", "manuel", "ręcznie", "manual", "manuale", "手動", "手动"],
  "ОС": ["ОС", "ОС", "OS", "Betriebssystem", "Système", "System", "Sistema", "Sistema operativo", "OS", "操作系统"],
  "Додати": ["Додати", "Добавить", "Add", "Hinzufügen", "Ajouter", "Dodaj", "Añadir", "Aggiungi", "追加", "添加"],
  "Видалити": ["Видалити", "Удалить", "Remove", "Entfernen", "Supprimer", "Usuń", "Eliminar", "Rimuovi", "削除", "删除"],
  "Підняти": ["Підняти", "Вверх", "Move up", "Nach oben", "Monter", "Przesuń w górę", "Subir", "Sposta su", "上へ", "上移"],
  "Опустити": ["Опустити", "Вниз", "Move down", "Nach unten", "Descendre", "Przesuń w dół", "Bajar", "Sposta giù", "下へ", "下移"],
  "Мова для додавання": ["Мова для додавання", "Язык для добавления", "Language to add", "Hinzuzufügende Sprache", "Langue à ajouter", "Język do dodania", "Idioma que añadir", "Lingua da aggiungere", "追加する言語", "要添加的语言"],
  "Назва або код мови": ["Назва або код мови", "Название или код языка", "Language name or code", "Sprachname oder Code", "Nom ou code de langue", "Nazwa lub kod języka", "Nombre o código del idioma", "Nome o codice della lingua", "言語名またはコード", "语言名称或代码"],
  "Перша мова · для вивчення": ["Перша мова · для вивчення", "Первый язык · для изучения", "First language · learning", "Erste Sprache · Lernsprache", "Première langue · apprentissage", "Pierwszy język · do nauki", "Primer idioma · aprendizaje", "Prima lingua · da imparare", "第一言語 · 学習用", "第一语言 · 学习"],
  "Друга мова · підказка": ["Друга мова · підказка", "Второй язык · подсказка", "Second language · hints", "Zweite Sprache · Hilfssprache", "Deuxième langue · aide", "Drugi język · pomocniczy", "Segundo idioma · apoyo", "Seconda lingua · di supporto", "第二言語 · 補助用", "第二语言 · 辅助"],
  "Звичайний режим · мова": ["Звичайний режим · мова", "Обычный режим · язык", "Normal mode · language", "Normalmodus · Sprache", "Mode normal · langue", "Tryb zwykły · język", "Modo normal · idioma", "Modalità normale · lingua", "通常モード · 言語", "普通模式 · 语言"],
  "Звичайний режим · основна мова відео": ["Звичайний режим · основна мова відео", "Обычный режим · основной язык видео", "Normal mode · original video language", "Normalmodus · Originalsprache des Videos", "Mode normal · langue d’origine de la vidéo", "Tryb zwykły · oryginalny język filmu", "Modo normal · idioma original del vídeo", "Modalità normale · lingua originale del video", "通常モード · 動画の元の言語", "普通模式 · 视频原声语言"],
  "Ed за замовчуванням": ["Ed за замовчуванням", "Ed по умолчанию", "Ed by default", "Ed als Standard", "Ed par défaut", "Domyślnie Ed", "Ed por defecto", "Ed predefinito", "Ed を既定にする", "默认使用 Ed"],
  "у другому рядку за замовчуванням": ["у другому рядку за замовчуванням", "во второй строке по умолчанию", "in the second row by default", "standardmäßig in der zweiten Zeile", "sur la deuxième ligne par défaut", "domyślnie w drugim wierszu", "en la segunda línea por defecto", "nella seconda riga per impostazione predefinita", "を既定で2行目に表示", "默认显示在第二行"],
  "Збережено": ["Збережено", "Сохранено", "Saved", "Gespeichert", "Enregistré", "Zapisano", "Guardado", "Salvato", "保存しました", "已保存"],
  "Не вдалося зберегти мовний профіль.": ["Не вдалося зберегти мовний профіль.", "Не удалось сохранить языковой профиль.", "Could not save the language profile.", "Sprachprofil konnte nicht gespeichert werden.", "Impossible d’enregistrer le profil linguistique.", "Nie udało się zapisać profilu językowego.", "No se pudo guardar el perfil de idioma.", "Impossibile salvare il profilo linguistico.", "言語プロファイルを保存できませんでした。", "无法保存语言配置。"],
  "Не вдалося зберегти зміни.": ["Не вдалося зберегти зміни.", "Не удалось сохранить изменения.", "Could not save changes.", "Änderungen konnten nicht gespeichert werden.", "Impossible d’enregistrer les modifications.", "Nie udało się zapisać zmian.", "No se pudieron guardar los cambios.", "Impossibile salvare le modifiche.", "変更を保存できませんでした。", "无法保存更改。"],
  "Введіть назву або код мови.": ["Введіть назву або код мови.", "Введите название или код языка.", "Enter a language name or code.", "Sprachnamen oder Code eingeben.", "Saisissez un nom ou un code de langue.", "Wpisz nazwę lub kod języka.", "Introduce un nombre o código de idioma.", "Inserisci il nome o il codice della lingua.", "言語名またはコードを入力してください。", "请输入语言名称或代码。"],
  "Ця мова вже є у списку.": ["Ця мова вже є у списку.", "Этот язык уже есть в списке.", "This language is already in the list.", "Diese Sprache ist bereits in der Liste.", "Cette langue figure déjà dans la liste.", "Ten język jest już na liście.", "Este idioma ya está en la lista.", "Questa lingua è già nell’elenco.", "この言語は既にリストにあります。", "此语言已在列表中。"],
  "Швидкість відтворення": ["Швидкість відтворення", "Скорость воспроизведения", "Playback speed", "Wiedergabegeschwindigkeit", "Vitesse de lecture", "Prędkość odtwarzania", "Velocidad de reproducción", "Velocità di riproduzione", "再生速度", "播放速度"],
  "Загальна гучність": ["Загальна гучність", "Общая громкость", "Master volume", "Gesamtlautstärke", "Volume général", "Głośność główna", "Volumen general", "Volume generale", "全体の音量", "总音量"],
  "Встановити швидкість ": ["Встановити швидкість ", "Установить скорость ", "Set speed to ", "Geschwindigkeit einstellen auf ", "Régler la vitesse sur ", "Ustaw prędkość na ", "Fijar la velocidad en ", "Imposta la velocità a ", "再生速度を設定 · ", "设置播放速度 · "],
  "Лівий": ["Лівий", "Левый", "Left", "Links", "Gauche", "Lewy", "Izquierdo", "Sinistro", "左", "左"],
  "Правий": ["Правий", "Правый", "Right", "Rechts", "Droite", "Prawy", "Derecho", "Destro", "右", "右"],
  " канал цієї аудіодоріжки": [" канал цієї аудіодоріжки", " канал этой аудиодорожки", " channel of this audio track", " · Kanal dieser Tonspur", " · canal de cette piste audio", " kanał tej ścieżki audio", " · canal de esta pista", " · canale di questa traccia", " · この音声トラックのチャンネル", " · 此音轨的声道"],
  "Список пріоритетів · ": ["Список пріоритетів · ", "Список приоритетов · ", "Priority list · ", "Prioritätenliste · ", "Liste de priorités · ", "Lista priorytetów · ", "Lista de prioridades · ", "Elenco priorità · ", "優先リスト · ", "优先级列表 · "],
  "Зменшити · ": ["Зменшити · ", "Уменьшить · ", "Decrease · ", "Verringern · ", "Diminuer · ", "Zmniejsz · ", "Reducir · ", "Riduci · ", "下げる · ", "减小 · "],
  "Збільшити · ": ["Збільшити · ", "Увеличить · ", "Increase · ", "Erhöhen · ", "Augmenter · ", "Zwiększ · ", "Aumentar · ", "Aumenta · ", "上げる · ", "增大 · "],
  " — канал вихідної аудіодоріжки": [" — канал вихідної аудіодоріжки", " — канал исходной аудиодорожки", " — source audio channel", " — Quellkanal", " — canal source", " — kanał źródłowy", " — canal de origen", " — canale sorgente", " — 入力チャンネル", " — 源声道"],
  "Стереодоріжки YouTube": ["Стереодоріжки YouTube", "Стереодорожки YouTube", "YouTube stereo tracks", "YouTube-Stereospuren", "Pistes stéréo YouTube", "Ścieżki stereo YouTube", "Pistas estéreo de YouTube", "Tracce stereo di YouTube", "YouTube ステレオ音声", "YouTube 立体声音轨"],
  "Дочекайтеся початку відео.": ["Дочекайтеся початку відео.", "Дождитесь начала видео.", "Wait for the video to start.", "Warte auf den Videostart.", "Attendez le démarrage de la vidéo.", "Poczekaj na rozpoczęcie filmu.", "Espera a que comience el vídeo.", "Attendi l’avvio del video.", "動画の開始をお待ちください。", "请等待视频开始播放。"],
  "Дочекайтеся підключення стерео.": ["Дочекайтеся підключення стерео.", "Дождитесь подключения стерео.", "Wait for stereo to connect.", "Warte auf die Stereoverbindung.", "Attendez la connexion stéréo.", "Poczekaj na połączenie stereo.", "Espera a que se conecte el estéreo.", "Attendi il collegamento stereo.", "ステレオ接続をお待ちください。", "请等待立体声连接。"],
  "MP3 готовий. Субтитрів немає.": ["MP3 готовий. Субтитрів немає.", "MP3 готов. Субтитров нет.", "MP3 ready. No subtitles available.", "MP3 bereit. Keine Untertitel verfügbar.", "MP3 prêt. Aucun sous-titre disponible.", "MP3 gotowy. Brak napisów.", "MP3 listo. No hay subtítulos.", "MP3 pronto. Nessun sottotitolo disponibile.", "MP3の準備ができました。字幕はありません。", "MP3 已就绪。没有字幕。"],
  "MP3 готовий.": ["MP3 готовий.", "MP3 готов.", "MP3 ready.", "MP3 bereit.", "MP3 prêt.", "MP3 gotowy.", "MP3 listo.", "MP3 pronto.", "MP3の準備ができました。", "MP3 已就绪。"],
  "Зберегти MP3": ["Зберегти MP3", "Сохранить MP3", "Save MP3", "MP3 speichern", "Enregistrer le MP3", "Zapisz MP3", "Guardar MP3", "Salva MP3", "MP3を保存", "保存 MP3"],
  "Записуємо MP3 під час відтворення. Натисніть ще раз, щоб зберегти.": ["Записуємо MP3 під час відтворення. Натисніть ще раз, щоб зберегти.", "Записываем MP3 во время воспроизведения. Нажмите ещё раз, чтобы сохранить.", "Recording MP3 during playback. Click again to save.", "MP3 wird während der Wiedergabe aufgenommen. Zum Speichern erneut klicken.", "Enregistrement MP3 pendant la lecture. Cliquez à nouveau pour enregistrer.", "Nagrywanie MP3 podczas odtwarzania. Kliknij ponownie, aby zapisać.", "Grabando MP3 durante la reproducción. Haz clic de nuevo para guardar.", "Registrazione MP3 durante la riproduzione. Fai clic di nuovo per salvare.", "再生中にMP3を録音しています。もう一度クリックすると保存します。", "正在边播放边录制 MP3。再次点击即可保存。"],
  "Запис не містить звуку.": ["Запис не містить звуку.", "В записи нет звука.", "The recording contains no audio.", "Die Aufnahme enthält keinen Ton.", "L’enregistrement ne contient aucun son.", "Nagranie nie zawiera dźwięku.", "La grabación no contiene sonido.", "La registrazione non contiene audio.", "録音に音声がありません。", "录音中没有声音。"],
  "Джерело субтитрів YouTube": ["Джерело субтитрів YouTube", "Источник субтитров YouTube", "YouTube subtitle source", "YouTube-Untertitelquelle", "Source des sous-titres YouTube", "Źródło napisów YouTube", "Fuente de subtítulos de YouTube", "Sorgente sottotitoli YouTube", "YouTube 字幕の取得元", "YouTube 字幕来源"],
  "Завантажуємо субтитри YouTube…": ["Завантажуємо субтитри YouTube…", "Загружаем субтитры YouTube…", "Loading YouTube subtitles…", "YouTube-Untertitel werden geladen…", "Chargement des sous-titres YouTube…", "Ładowanie napisów YouTube…", "Cargando subtítulos de YouTube…", "Caricamento sottotitoli YouTube…", "YouTube の字幕を読み込み中…", "正在加载 YouTube 字幕…"],
  "YouTube поки не надав субтитри цією мовою.": ["YouTube поки не надав субтитри цією мовою.", "YouTube пока не предоставил субтитры на этом языке.", "YouTube has not provided subtitles in this language yet.", "YouTube hat noch keine Untertitel in dieser Sprache geliefert.", "YouTube n’a pas encore fourni de sous-titres dans cette langue.", "YouTube nie udostępnił jeszcze napisów w tym języku.", "YouTube aún no ha proporcionado subtítulos en este idioma.", "YouTube non ha ancora fornito i sottotitoli in questa lingua.", "この言語の字幕は YouTube からまだ提供されていません。", "YouTube 尚未提供此语言的字幕。"],
  "Завантаження…": ["Завантаження…", "Загрузка…", "Loading…", "Wird geladen…", "Chargement…", "Ładowanie…", "Cargando…", "Caricamento…", "読み込み中…", "正在加载…"],
  "Стерео недоступне для цього програвача.": ["Стерео недоступне для цього програвача.", "Стерео недоступно для этого проигрывателя.", "Stereo is unavailable for this player.", "Stereo ist für diesen Player nicht verfügbar.", "La stéréo est indisponible pour ce lecteur.", "Stereo niedostępne dla tego odtwarzacza.", "Estéreo no disponible para este reproductor.", "Stereo non disponibile per questo lettore.", "このプレーヤーではステレオを利用できません。", "此播放器不支持立体声。"],
  "Дочекайтеся завершення реклами та увімкніть стерео.": ["Дочекайтеся завершення реклами та увімкніть стерео.", "Дождитесь окончания рекламы и включите стерео.", "Enable stereo after the ad ends.", "Stereo nach Ende der Werbung einschalten.", "Activez la stéréo après la publicité.", "Włącz stereo po zakończeniu reklamy.", "Activa el estéreo al terminar el anuncio.", "Attiva lo stereo dopo la pubblicità.", "広告終了後にステレオをオンにしてください。", "请在广告结束后开启立体声。"],
  "Підключаємо аудіодоріжки…": ["Підключаємо аудіодоріжки…", "Подключаем аудиодорожки…", "Connecting audio tracks…", "Tonspuren werden verbunden…", "Connexion des pistes audio…", "Łączenie ścieżek audio…", "Conectando pistas de audio…", "Collegamento delle tracce audio…", "音声トラックを接続中…", "正在连接音轨…"],
  "Chrome заблокував відтворення звуку.": ["Chrome заблокував відтворення звуку.", "Chrome заблокировал воспроизведение звука.", "Chrome blocked audio playback.", "Chrome hat die Audiowiedergabe blockiert.", "Chrome a bloqué la lecture audio.", "Chrome zablokował odtwarzanie dźwięku.", "Chrome ha bloqueado la reproducción de audio.", "Chrome ha bloccato la riproduzione audio.", "Chrome が音声再生をブロックしました。", "Chrome 阻止了音频播放。"],
  "Джерело другої аудіодоріжки": ["Джерело другої аудіодоріжки", "Источник второй аудиодорожки", "Second audio source", "Zweite Audioquelle", "Seconde source audio", "Drugie źródło dźwięku", "Segunda fuente de audio", "Seconda sorgente audio", "2つ目の音声ソース", "第二音源"],
  "Шукаємо другу доріжку в програвачі YouTube…": ["Шукаємо другу доріжку в програвачі YouTube…", "Ищем вторую дорожку в проигрывателе YouTube…", "Looking for the second track in the YouTube player…", "Zweite Spur im YouTube-Player wird gesucht…", "Recherche de la seconde piste dans le lecteur YouTube…", "Wyszukiwanie drugiej ścieżki w odtwarzaczu YouTube…", "Buscando la segunda pista en el reproductor de YouTube…", "Ricerca della seconda traccia nel lettore YouTube…", "YouTube プレーヤーで2つ目のトラックを検索中…", "正在 YouTube 播放器中查找第二条音轨…"],
  "Пробуємо інший спосіб підключити вибрані доріжки…": ["Пробуємо інший спосіб підключити вибрані доріжки…", "Пробуем другой способ подключения выбранных дорожек…", "Trying another way to connect the selected tracks…", "Andere Verbindungsmethode für die gewählten Spuren wird versucht…", "Essai d’une autre méthode de connexion des pistes sélectionnées…", "Próba innego sposobu połączenia wybranych ścieżek…", "Probando otra forma de conectar las pistas elegidas…", "Tentativo di collegare le tracce selezionate in un altro modo…", "選択したトラックを別の方法で接続しています…", "正在尝试用其他方式连接所选音轨…"],
  "YouTube не надав джерела для одночасного відтворення цієї пари доріжок.": ["YouTube не надав джерела для одночасного відтворення цієї пари доріжок.", "YouTube не предоставил источник для одновременного воспроизведения этих дорожек.", "YouTube did not provide a source for simultaneous playback of these tracks.", "YouTube hat keine Quelle für die gleichzeitige Wiedergabe dieser Spuren bereitgestellt.", "YouTube n’a fourni aucune source permettant de lire ces pistes simultanément.", "YouTube nie udostępnił źródła do jednoczesnego odtwarzania tych ścieżek.", "YouTube no facilitó una fuente para reproducir ambas pistas a la vez.", "YouTube non ha fornito una sorgente per riprodurre queste tracce insieme.", "YouTube からこれらのトラックを同時再生するための音源が提供されませんでした。", "YouTube 未提供可同时播放这些音轨的音源。"],
  "Очікуємо відновлення інтернет-з’єднання…": ["Очікуємо відновлення інтернет-з’єднання…", "Ожидаем восстановления подключения к интернету…", "Waiting for the internet connection…", "Warte auf Internetverbindung…", "En attente d’une connexion Internet…", "Oczekiwanie na połączenie z internetem…", "Esperando conexión a internet…", "In attesa della connessione Internet…", "インターネット接続を待機中…", "正在等待网络连接…"],
  "Запустіть відео, щоб продовжити стерео.": ["Запустіть відео, щоб продовжити стерео.", "Запустите видео, чтобы продолжить стерео.", "Play the video to resume stereo.", "Video abspielen, um Stereo fortzusetzen.", "Lancez la vidéo pour reprendre la stéréo.", "Wznów film, aby kontynuować odtwarzanie stereo.", "Reproduce el vídeo para reanudar el estéreo.", "Riproduci il video per riprendere lo stereo.", "動画を再生するとステレオが再開します。", "播放视频即可恢复立体声。"],
  "YouTube буферизує відео. Стерео відновиться після завантаження.": ["YouTube буферизує відео. Стерео відновиться після завантаження.", "YouTube загружает видео. Стерео возобновится после загрузки.", "YouTube is buffering. Stereo will resume after loading.", "YouTube puffert. Stereo wird danach fortgesetzt.", "YouTube met la vidéo en mémoire tampon. La stéréo reprendra ensuite.", "YouTube buforuje film. Stereo wznowi się po załadowaniu.", "YouTube está cargando el vídeo. El estéreo se reanudará después.", "YouTube sta caricando il video. Lo stereo riprenderà al termine.", "YouTube が読み込み中です。完了後にステレオが再開します。", "YouTube 正在缓冲，加载后将恢复立体声。"],
  "У другому програвачі йде реклама. Натисніть «Пропустити», коли кнопка стане доступною.": ["У другому програвачі йде реклама. Натисніть «Пропустити», коли кнопка стане доступною.", "Во втором проигрывателе идёт реклама. Нажмите «Пропустить», когда кнопка станет доступна.", "An ad is playing in the second player. Click Skip when available.", "Im zweiten Player läuft Werbung. Klicke auf Überspringen, sobald möglich.", "Une publicité est en cours dans le second lecteur. Cliquez sur Ignorer dès que possible.", "W drugim odtwarzaczu trwa reklama. Kliknij Pomiń, gdy przycisk będzie dostępny.", "Hay un anuncio en el segundo reproductor. Pulsa Saltar cuando esté disponible.", "Nel secondo lettore c’è una pubblicità. Premi Salta quando disponibile.", "2つ目のプレーヤーで広告を再生中です。スキップできるようになったら押してください。", "第二个播放器正在播放广告。可以跳过时请点击跳过。"],
  "Chrome очікує взаємодії. Клацніть на сторінці, щоб запустити стерео.": ["Chrome очікує взаємодії. Клацніть на сторінці, щоб запустити стерео.", "Chrome ожидает действия. Нажмите на страницу, чтобы запустить стерео.", "Click the page to let Chrome start stereo.", "Zum Starten von Stereo auf die Seite klicken.", "Cliquez sur la page pour démarrer la stéréo dans Chrome.", "Kliknij stronę, aby Chrome uruchomił stereo.", "Haz clic en la página para que Chrome inicie el estéreo.", "Fai clic sulla pagina per avviare lo stereo in Chrome.", "ページをクリックして Chrome でステレオ再生を開始してください。", "点击页面以允许 Chrome 开启立体声。"],
  "Торкніться сторінки, щоб запустити другу доріжку.": ["Торкніться сторінки, щоб запустити другу доріжку.", "Коснитесь страницы, чтобы запустить вторую дорожку.", "Tap the page to start the second track.", "Tippen Sie auf die Seite, um die zweite Spur zu starten.", "Touchez la page pour lancer la seconde piste.", "Dotknij strony, aby uruchomić drugą ścieżkę.", "Toca la página para iniciar la segunda pista.", "Tocca la pagina per avviare la seconda traccia.", "ページをタップして2つ目のトラックを開始してください。", "轻触页面以启动第二条音轨。"],
  "Запустіть відео, щоб завантажити аудіодоріжки.": ["Запустіть відео, щоб завантажити аудіодоріжки.", "Запустите видео, чтобы загрузить аудиодорожки.", "Play the video to load its audio tracks.", "Starten Sie das Video, um die Tonspuren zu laden.", "Lancez la vidéo pour charger ses pistes audio.", "Odtwórz film, aby wczytać ścieżki dźwiękowe.", "Reproduce el vídeo para cargar sus pistas de audio.", "Avvia il video per caricare le tracce audio.", "動画を再生すると音声トラックが読み込まれます。", "播放视频以加载音轨。"],
  "Браузер очікує взаємодії. Торкніться сторінки або клацніть на ній, щоб запустити стерео.": ["Браузер очікує взаємодії. Торкніться сторінки або клацніть на ній, щоб запустити стерео.", "Браузер ожидает действия. Коснитесь страницы или нажмите на неё, чтобы запустить стерео.", "Tap or click the page to let the browser start stereo.", "Tippen oder klicken Sie auf die Seite, damit der Browser Stereo startet.", "Touchez ou cliquez sur la page pour que le navigateur démarre la stéréo.", "Dotknij lub kliknij stronę, aby przeglądarka uruchomiła stereo.", "Toca o haz clic en la página para que el navegador inicie el estéreo.", "Tocca o fai clic sulla pagina per avviare lo stereo nel browser.", "ページをタップまたはクリックしてステレオ再生を開始してください。", "轻触或点击页面以允许浏览器开启立体声。"],
  "Натисніть ▶ у другому програвачі під панеллю, щоб запустити другу доріжку.": ["Натисніть ▶ у другому програвачі під панеллю, щоб запустити другу доріжку.", "Нажмите ▶ во втором проигрывателе под панелью, чтобы запустить вторую дорожку.", "Press ▶ in the second player below the panel to start the second track.", "Drücken Sie ▶ im zweiten Player unter dem Bereich, um die zweite Spur zu starten.", "Appuyez sur ▶ dans le second lecteur sous le panneau pour lancer la seconde piste.", "Naciśnij ▶ w drugim odtwarzaczu pod panelem, aby uruchomić drugą ścieżkę.", "Pulsa ▶ en el segundo reproductor bajo el panel para iniciar la segunda pista.", "Premi ▶ nel secondo lettore sotto il pannello per avviare la seconda traccia.", "パネルの下の2つ目のプレーヤーで ▶ を押して2つ目のトラックを開始してください。", "点击面板下方第二个播放器中的 ▶ 以启动第二条音轨。"],
  "Блокувальник реклами заважає Bilingual Listening. Вимкніть його для youtube.com і оновіть сторінку.": ["Блокувальник реклами заважає Bilingual Listening. Вимкніть його для youtube.com і оновіть сторінку.", "Блокировщик рекламы мешает Bilingual Listening. Отключите его для youtube.com и обновите страницу.", "An ad blocker is interfering with Bilingual Listening. Turn it off for youtube.com and reload the page.", "Ein Werbeblocker stört Bilingual Listening. Deaktivieren Sie ihn für youtube.com und laden Sie die Seite neu.", "Un bloqueur de publicité gêne Bilingual Listening. Désactivez-le pour youtube.com et rechargez la page.", "Bloker reklam przeszkadza Bilingual Listening. Wyłącz go dla youtube.com i odśwież stronę.", "Un bloqueador de anuncios interfiere con Bilingual Listening. Desactívalo para youtube.com y recarga la página.", "Un blocco pubblicità interferisce con Bilingual Listening. Disattivalo per youtube.com e ricarica la pagina.", "広告ブロッカーが Bilingual Listening を妨げています。youtube.com でオフにしてページを再読み込みしてください。", "广告拦截器干扰了 Bilingual Listening。请为 youtube.com 关闭它并刷新页面。"],
  "Перевірити ще раз": ["Перевірити ще раз", "Проверить снова", "Check again", "Erneut prüfen", "Vérifier à nouveau", "Sprawdź ponownie", "Comprobar de nuevo", "Controlla di nuovo", "再確認", "重新检查"],
  "Після реклами стерео відновиться.": ["Після реклами стерео відновиться.", "Стерео возобновится после рекламы.", "Stereo will resume after the ad.", "Stereo wird nach der Werbung fortgesetzt.", "La stéréo reprendra après la publicité.", "Stereo wznowi się po reklamie.", "El estéreo se reanudará tras el anuncio.", "Lo stereo riprenderà dopo la pubblicità.", "広告の後にステレオが再開します。", "广告结束后将恢复立体声。"],
  "З’єднання відновлено. Підключаємо доріжку знову…": ["З’єднання відновлено. Підключаємо доріжку знову…", "Соединение восстановлено. Подключаем дорожку снова…", "Connection restored. Reconnecting the track…", "Verbindung wiederhergestellt. Spur wird erneut verbunden…", "Connexion rétablie. Reconnexion de la piste…", "Przywrócono połączenie. Ponowne łączenie ścieżki…", "Conexión restablecida. Reconectando la pista…", "Connessione ripristinata. Ricollegamento della traccia…", "接続が復旧しました。トラックを再接続中…", "连接已恢复，正在重新连接音轨…"],
  "Очікуємо завантаження другої доріжки…": ["Очікуємо завантаження другої доріжки…", "Ожидаем загрузки второй дорожки…", "Waiting for the second track…", "Warte auf die zweite Spur…", "En attente de la seconde piste…", "Oczekiwanie na drugą ścieżkę…", "Esperando la segunda pista…", "In attesa della seconda traccia…", "2つ目のトラックを待機中…", "正在等待第二条音轨…"],
  "Очікуємо вибрану аудіодоріжку…": ["Очікуємо вибрану аудіодоріжку…", "Ожидаем выбранную аудиодорожку…", "Waiting for the selected audio track…", "Warte auf die gewählte Tonspur…", "En attente de la piste audio sélectionnée…", "Oczekiwanie na wybraną ścieżkę…", "Esperando la pista seleccionada…", "In attesa della traccia selezionata…", "選択した音声トラックを待機中…", "正在等待所选音轨…"],
  "Початкова пауза. Завантажуємо обидві аудіодоріжки…": ["Початкова пауза. Завантажуємо обидві аудіодоріжки…", "Воспроизведение приостановлено. Загружаем обе аудиодорожки…", "Playback paused while both tracks load…", "Wiedergabe pausiert, bis beide Spuren geladen sind…", "Lecture en pause pendant le chargement des deux pistes…", "Odtwarzanie wstrzymane do załadowania obu ścieżek…", "Reproducción en pausa mientras se cargan ambas pistas…", "Riproduzione in pausa durante il caricamento delle tracce…", "両方のトラックを読み込むまで一時停止中…", "正在加载两条音轨，播放已暂停…"],
  "Не вдалося підготувати звук. Відео на паузі.": ["Не вдалося підготувати звук. Відео на паузі.", "Не удалось подготовить звук. Видео приостановлено.", "Audio preparation failed. Video paused.", "Audiovorbereitung fehlgeschlagen. Video pausiert.", "La préparation audio a échoué. Vidéo en pause.", "Nie udało się przygotować dźwięku. Film wstrzymany.", "Error al preparar el audio. Vídeo en pausa.", "Preparazione audio non riuscita. Video in pausa.", "音声を準備できませんでした。動画を一時停止しました。", "音频准备失败，视频已暂停。"],
  "Не вдалося підключити звук. Відео на паузі.": ["Не вдалося підключити звук. Відео на паузі.", "Не удалось подключить звук. Видео приостановлено.", "Audio connection failed. Video paused.", "Audioverbindung fehlgeschlagen. Video pausiert.", "La connexion audio a échoué. Vidéo en pause.", "Nie udało się połączyć dźwięku. Film wstrzymany.", "Error al conectar el audio. Vídeo en pausa.", "Collegamento audio non riuscito. Video in pausa.", "音声を接続できませんでした。動画を一時停止しました。", "音频连接失败，视频已暂停。"],
  "Chrome призупинив запуск. Натисніть відтворення ще раз.": ["Chrome призупинив запуск. Натисніть відтворення ще раз.", "Chrome приостановил запуск. Нажмите воспроизведение ещё раз.", "Chrome paused startup. Press play again.", "Chrome hat den Start angehalten. Erneut auf Wiedergabe drücken.", "Chrome a suspendu le démarrage. Relancez la lecture.", "Chrome wstrzymał uruchamianie. Naciśnij ponownie Odtwórz.", "Chrome ha pausado el inicio. Pulsa reproducir otra vez.", "Chrome ha sospeso l’avvio. Premi di nuovo Riproduci.", "Chrome が再生開始を一時停止しました。もう一度再生してください。", "Chrome 已暂停启动。请再次点击播放。"],
  "Не вдалося захопити звук основного програвача.": ["Не вдалося захопити звук основного програвача.", "Не удалось получить звук основного проигрывателя.", "Could not capture audio from the main player.", "Ton des Hauptplayers konnte nicht erfasst werden.", "Impossible de capturer le son du lecteur principal.", "Nie udało się przechwycić dźwięku głównego odtwarzacza.", "No se pudo capturar el audio del reproductor principal.", "Impossibile acquisire l’audio dal lettore principale.", "メインプレーヤーの音声を取得できませんでした。", "无法采集主播放器的音频。"],
  "Очікуємо завантаження та синхронізації доріжок…": ["Очікуємо завантаження та синхронізації доріжок…", "Ожидаем загрузки и синхронизации дорожек…", "Waiting for tracks to load and sync…", "Warte auf Laden und Synchronisieren der Spuren…", "En attente du chargement et de la synchronisation des pistes…", "Oczekiwanie na załadowanie i synchronizację ścieżek…", "Esperando la carga y sincronización de las pistas…", "In attesa del caricamento e della sincronizzazione delle tracce…", "トラックの読み込みと同期を待機中…", "正在等待音轨加载并同步…"],
  "Це відео не вдалося відтворити у стереорежимі.": ["Це відео не вдалося відтворити у стереорежимі.", "Не удалось воспроизвести видео в стереорежиме.", "Stereo playback failed for this video.", "Stereowiedergabe für dieses Video fehlgeschlagen.", "La lecture stéréo de cette vidéo a échoué.", "Nie udało się odtworzyć tego filmu w stereo.", "Error al reproducir este vídeo en estéreo.", "Riproduzione stereo non riuscita per questo video.", "この動画をステレオ再生できませんでした。", "此视频无法以立体声播放。"],
  "Програвач ще не надав звук.": ["Програвач ще не надав звук.", "Проигрыватель ещё не передал звук.", "The player has not provided audio yet.", "Der Player liefert noch keinen Ton.", "Le lecteur ne fournit pas encore de son.", "Odtwarzacz nie udostępnił jeszcze dźwięku.", "El reproductor aún no proporciona audio.", "Il lettore non fornisce ancora l’audio.", "プレーヤーからまだ音声が届いていません。", "播放器尚未提供音频。"],
};
const thaiLabels = {
  "Bilingual Listening": "การฟังสองภาษา",
  "Увімкнути стерео": "เปิดสเตอริโอ",
  "Вимкнути стерео": "ปิดสเตอริโอ",
  "Вимкнути звук": "ปิดเสียง",
  "Увімкнути звук": "เปิดเสียง",
  "Показати другий програвач": "แสดงเครื่องเล่นที่สอง",
  "Сховати другий програвач": "ซ่อนเครื่องเล่นที่สอง",
  "Двомовні субтитри": "คำบรรยายสองภาษา",
  "MP3 із субтитрами": "MP3 พร้อมคำบรรยาย",
  "Вимкнути субтитри": "ปิดคำบรรยาย",
  "Увімкнути субтитри": "เปิดคำบรรยาย",
  "Субтитри недоступні": "ไม่มีคำบรรยาย",
  "Обміняти канали": "สลับช่องเสียง",
  "Вимкнення загального звуку": "ปิดเสียงทั้งหมด",
  "Мовні пріоритети": "ลำดับความสำคัญของภาษา",
  "У режимі Ed перша доступна мова у списку має найвищий пріоритет. Перетягуйте мови або змінюйте порядок стрілками.": "ในโหมด Ed ระบบจะเลือกภาษาแรกในรายการที่มีให้ใช้ ลากชื่อภาษาหรือใช้ปุ่มลูกศรเพื่อเปลี่ยนลำดับ",
  "Відкривати панель розгорнутою": "แสดงแผงแบบขยายเมื่อเริ่มต้น",
  "Автоматично вмикати стерео": "เปิดสเตอริโอโดยอัตโนมัติ",
  "Окремі аудіодоріжки YouTube для лівого й правого каналів.": "แยกแทร็กเสียง YouTube สำหรับช่องซ้ายและขวา",
  "Локалізація": "การแปลภาษาท้องถิ่น",
  "Світ": "โลก",
  "Європа": "ยุโรป",
  "Латинська Америка": "ละตินอเมริกา",
  "Зберігаються файли:": "กำลังบันทึกไฟล์:",
  "Збережено:": "บันทึกแล้ว:",
  "Ці файли вже існують. Перезаписати?": "มีไฟล์เหล่านี้อยู่แล้ว เขียนทับหรือไม่",
  "Запис готовий. Натисніть «Зберегти MP3» і виберіть папку.": "บันทึกเสร็จแล้ว คลิก “บันทึก MP3” แล้วเลือกโฟลเดอร์",
  "Інструкція": "คู่มือการใช้งาน",
  "Авто": "อัตโนมัติ",
  "Задати мовний профіль": "เลือกโปรไฟล์ภาษา",
  "Мовний профіль": "โปรไฟล์ภาษา",
  "Авторство": "ผู้สร้าง",
  "вручну": "เลือกเอง",
  "ОС": "ระบบปฏิบัติการ",
  "Додати": "เพิ่ม",
  "Видалити": "ลบ",
  "Підняти": "เลื่อนขึ้น",
  "Опустити": "เลื่อนลง",
  "Мова для додавання": "ภาษาที่ต้องการเพิ่ม",
  "Назва або код мови": "ชื่อหรือรหัสภาษา",
  "Перша мова · для вивчення": "ภาษาแรก · ภาษาที่ต้องการเรียน",
  "Друга мова · підказка": "ภาษาที่สอง · ภาษาช่วยเรียน",
  "Звичайний режим · мова": "โหมดปกติ · ภาษา",
  "Звичайний режим · основна мова відео": "โหมดปกติ · ภาษาต้นฉบับของวิดีโอ",
  "Ed за замовчуванням": "ใช้โหมด Ed เป็นค่าเริ่มต้น",
  "у другому рядку за замовчуванням": "ในบรรทัดที่สองโดยค่าเริ่มต้น",
  "Збережено": "บันทึกแล้ว",
  "Не вдалося зберегти мовний профіль.": "บันทึกโปรไฟล์ภาษาไม่สำเร็จ",
  "Не вдалося зберегти зміни.": "บันทึกการเปลี่ยนแปลงไม่สำเร็จ",
  "Введіть назву або код мови.": "กรุณาป้อนชื่อหรือรหัสภาษา",
  "Ця мова вже є у списку.": "มีภาษานี้ในรายการแล้ว",
  "Швидкість відтворення": "ความเร็วในการเล่น",
  "Загальна гучність": "ระดับเสียงรวม",
  "Встановити швидкість ": "ตั้งความเร็วเป็น ",
  "Лівий": "ซ้าย",
  "Правий": "ขวา",
  " канал цієї аудіодоріжки": " · ช่องเสียงของแทร็กเสียงนี้",
  "Список пріоритетів · ": "ลำดับความสำคัญ · ",
  "Зменшити · ": "ลด · ",
  "Збільшити · ": "เพิ่ม · ",
  " — канал вихідної аудіодоріжки": " — ช่องเสียงต้นทาง",
  "Стереодоріжки YouTube": "แทร็กเสียงสเตอริโอของ YouTube",
  "Дочекайтеся початку відео.": "กรุณารอให้วิดีโอเริ่มเล่น",
  "Дочекайтеся підключення стерео.": "กรุณารอให้เชื่อมต่อเสียงสเตอริโอ",
  "Запис не містить звуку.": "ไฟล์ที่บันทึกไม่มีเสียง",
  "Джерело субтитрів YouTube": "แหล่งคำบรรยายของ YouTube",
  "Завантажуємо субтитри YouTube…": "กำลังโหลดคำบรรยายจาก YouTube…",
  "YouTube поки не надав субтитри цією мовою.": "YouTube ยังไม่มีคำบรรยายภาษานี้",
  "Завантаження…": "กำลังโหลด…",
  "Стерео недоступне для цього програвача.": "เครื่องเล่นนี้ไม่รองรับเสียงสเตอริโอ",
  "Дочекайтеся завершення реклами та увімкніть стерео.": "กรุณารอให้โฆษณาจบแล้วเปิดสเตอริโอ",
  "Підключаємо аудіодоріжки…": "กำลังเชื่อมต่อแทร็กเสียง…",
  "Chrome заблокував відтворення звуку.": "Chrome บล็อกการเล่นเสียง",
  "Джерело другої аудіодоріжки": "แหล่งที่มาของแทร็กเสียงที่สอง",
  "Шукаємо другу доріжку в програвачі YouTube…": "กำลังค้นหาแทร็กเสียงที่สองในเครื่องเล่น YouTube…",
  "Пробуємо інший спосіб підключити вибрані доріжки…": "กำลังลองเชื่อมต่อแทร็กเสียงที่เลือกด้วยวิธีอื่น…",
  "YouTube не надав джерела для одночасного відтворення цієї пари доріжок.": "YouTube ไม่มีแหล่งเสียงที่ใช้เล่นสองแทร็กนี้พร้อมกันได้",
  "Очікуємо відновлення інтернет-з’єднання…": "กำลังรอการเชื่อมต่ออินเทอร์เน็ต…",
  "Запустіть відео, щоб продовжити стерео.": "เล่นวิดีโอเพื่อฟังเสียงสเตอริโอต่อ",
  "YouTube буферизує відео. Стерео відновиться після завантаження.": "YouTube กำลังโหลดวิดีโอ สเตอริโอจะกลับมาเมื่อโหลดเสร็จ",
  "У другому програвачі йде реклама. Натисніть «Пропустити», коли кнопка стане доступною.": "เครื่องเล่นที่สองกำลังแสดงโฆษณา กดปุ่มข้ามเมื่อปุ่มพร้อมใช้งาน",
  "Chrome очікує взаємодії. Клацніть на сторінці, щоб запустити стерео.": "คลิกบนหน้าเว็บเพื่อให้ Chrome เริ่มเล่นเสียงสเตอริโอ",
  "Після реклами стерео відновиться.": "เสียงสเตอริโอจะกลับมาหลังโฆษณาจบ",
  "З’єднання відновлено. Підключаємо доріжку знову…": "เชื่อมต่ออินเทอร์เน็ตแล้ว กำลังเชื่อมต่อแทร็กเสียงอีกครั้ง…",
  "Очікуємо завантаження другої доріжки…": "กำลังรอโหลดแทร็กเสียงที่สอง…",
  "Очікуємо вибрану аудіодоріжку…": "กำลังรอแทร็กเสียงที่เลือก…",
  "Початкова пауза. Завантажуємо обидві аудіодоріжки…": "หยุดเล่นชั่วคราวระหว่างโหลดแทร็กเสียงทั้งสอง…",
  "Не вдалося підготувати звук. Відео на паузі.": "เตรียมเสียงไม่สำเร็จ วิดีโอหยุดชั่วคราว",
  "Не вдалося підключити звук. Відео на паузі.": "เชื่อมต่อเสียงไม่สำเร็จ วิดีโอหยุดชั่วคราว",
  "Chrome призупинив запуск. Натисніть відтворення ще раз.": "Chrome หยุดการเล่นชั่วคราว กรุณากดเล่นอีกครั้ง",
  "Не вдалося захопити звук основного програвача.": "รับเสียงจากเครื่องเล่นหลักไม่สำเร็จ",
  "Очікуємо завантаження та синхронізації доріжок…": "กำลังรอให้แทร็กเสียงโหลดและเล่นตรงกัน…",
  "Це відео не вдалося відтворити у стереорежимі.": "เล่นวิดีโอนี้ในโหมดสเตอริโอไม่สำเร็จ",
  "MP3 готовий.": "MP3 พร้อมแล้ว",
  "MP3 готовий. Субтитрів немає.": "MP3 พร้อมแล้ว ไม่มีคำบรรยาย",
  "Зберегти MP3": "บันทึก MP3",
  "Записуємо MP3 під час відтворення. Натисніть ще раз, щоб зберегти.": "กำลังบันทึก MP3 ระหว่างเล่น คลิกอีกครั้งเพื่อบันทึกไฟล์",
  "Програвач ще не надав звук.": "เครื่องเล่นยังไม่ส่งเสียงมา"
};
const interfaceLanguages = ["uk", "ru", "en", "de", "fr", "pl", "es", "it", "ja", "zh"];
function interfaceText(key, locale, pack) {
  if (pack && Object.hasOwn(pack,key) && typeof pack[key] === 'string') return pack[key];
  if (!locale) return key;
  const language = locale.toLowerCase().split('-')[0];
  if (language === 'th' && Object.hasOwn(thaiLabels, key)) return thaiLabels[key];
  const labels = interfaceLabels[key];
  return labels?.[interfaceLanguages.indexOf(language)] ?? labels?.[2] ?? key;
}

const profileSubtitleNames = {
  "uk": "Українські субтитри",
  "ru": "Русские субтитры",
  "de": "Deutsche Untertitel",
  "fr": "Sous-titres français",
  "pl": "Polskie napisy",
  "es": "Subtítulos en español",
  "it": "Sottotitoli in italiano",
  "ja": "日本語字幕",
  "zh": "中文字幕",
  "th": "คำบรรยายภาษาไทย",
  "en": "English subtitles"
};
function profileCaptionLabel(settings) {
  const tag = settings.hintLanguage || 'uk';
  const pack = settings.interfacePack;
  if (pack?.$captions || pack?.$languages?.[tag.toLowerCase()]) {
    const display = languageDisplay(settings.locale);
    return (pack.$captions || 'CC') + ' · ' + languageName(tag, display, pack);
  }
  const nativeLabel = profileSubtitleNames[tag.split('-')[0]];
  if (nativeLabel) return nativeLabel;
  const language = new Intl.DisplayNames([settings.locale || 'en'], {type:'language'}).of(tag);
  return 'CC · ' + language;
}

const englishNames = new Intl.DisplayNames(['en'], {type:'language', fallback:'none'});
// Without data for a language Chrome silently answers in the browser's own language; use English instead.
function languageDisplay(locale) {
  try {
    const display = new Intl.DisplayNames([locale || 'en'], {type:'language', fallback:'none'});
    const want = new Intl.Locale(locale || 'en').language;
    return display.resolvedOptions().locale.split('-')[0] === want ? display : englishNames;
  } catch { return englishNames; }
}
function languageName(code, display, pack) {
  const tag = code.toLowerCase();
  // Chrome lacks language names for many interface languages and then answers in English.
  // The pack fills them in; a regional variant (en-US) uses the name of its language.
  const local = pack?.$languages;
  const english = display.resolvedOptions().locale.split('-')[0] === 'en';
  // Built-in CLDR names cover languages that the browser cannot name.
  const builtIn = globalThis.bilingualLanguageNames?.[tag];
  const uiLanguage = display.resolvedOptions().locale.split('-')[0];
  const name = local?.[tag] || (local && english ? local[tag.split('-')[0]] : null) || builtIn?.[uiLanguage] || display.of(code);
  if (name && name.toLowerCase() !== tag) return name;
  if (builtIn?.en) return builtIn.en;
  const englishName = englishNames.of(code);
  if (englishName && englishName.toLowerCase() !== tag) return englishName;
  return composedName(code, display, pack) || code;
}
// Builds "English (world)" or "English (United States, POSIX)" when no ready-made name exists.
function composedName(code, display, pack) {
  try {
    const parsed = new Intl.Locale(code);
    if (parsed.baseName.toLowerCase() === parsed.language.toLowerCase() && !/posix/i.test(code)) return null;
    const uiLocale = display.resolvedOptions().locale;
    const parts = [];
    if (parsed.script) parts.push(new Intl.DisplayNames([uiLocale], {type:'script', fallback:'code'}).of(parsed.script));
    if (parsed.region) {
      const region = new Intl.DisplayNames([uiLocale], {type:'region', fallback:'none'}).of(parsed.region);
      const key = {'001':'Світ', '150':'Європа', '419':'Латинська Америка'}[parsed.region];
      parts.push(region || (key ? interfaceText(key, uiLocale, pack) : parsed.region));
    }
    if (/posix/i.test(code)) parts.push('POSIX');
    const base = languageName(parsed.language, display, pack);
    return parts.length ? base + ' (' + parts.join(', ') + ')' : base;
  } catch { return null; }
}

function paired(local, english) {
  return local.trim() === english.trim() ? local : local.trimEnd() + ' / ' + english.trimStart();
}

function displayText(key, settings) {
  return paired(interfaceText(key, settings.locale, settings.interfacePack), interfaceText(key, 'en'));
}

function captionTitle(settings, suffix = '') {
  const english = languageName(settings.hintLanguage || 'uk', englishNames) + ' subtitles';
  return paired(profileCaptionLabel(settings) + (suffix ? ' ' + interfaceText(suffix, settings.locale, settings.interfacePack) : ''),
    english + (suffix ? ' ' + interfaceText(suffix, 'en') : ''));
}

globalThis.bilingualListeningInterface = {languageDisplay, paired, displayText, captionTitle, englishNames, interfaceLabels, interfaceText, profileCaptionLabel, languageName};
})();
