// Initialize EmailJS
emailjs.init("J4cvpckD06Fhzk9jv");

// Word list
const words = [
    { arabic: "صباح الخير", transliteration: "Sabah al-khair" },
    { arabic: "نوم هادئ", transliteration: "Noum hadi" },
    { arabic: "تصبح على خير", transliteration: "Tusbih ala khair" },
    { arabic: "تفاح", transliteration: "Tuffah" },
    { arabic: "موز", transliteration: "Mawz" },
    { arabic: "عنب", transliteration: "Inab" },
    { arabic: "كرز", transliteration: "Karaz" },
    { arabic: "خوخ", transliteration: "Khokh" },
    { arabic: "خيار", transliteration: "Khiyar" },
    { arabic: "خس", transliteration: "Khas" },
    { arabic: "جزر", transliteration: "Jazar" },
    { arabic: "بطيخ", transliteration: "Battikh" },
    { arabic: "فراولة", transliteration: "Frawla" },
    { arabic: "بطاطا", transliteration: "Batata" },
    { arabic: "كوسا", transliteration: "Kusa" },
    { arabic: "موو", transliteration: "Moo" },
    { arabic: "ريي", transliteration: "Ree" },
    { arabic: "كوكو", transliteration: "Koko" },
    { arabic: "فيي", transliteration: "Fee" },
    { arabic: "راا", transliteration: "Raa" },
    { arabic: "انا نعسان", transliteration: "Ana na'san" },
    { arabic: "باا", transliteration: "Baa" },
    { arabic: "كوكوكو", transliteration: "Kokoko" }
];

// DOM Elements
const currentWordElement = document.getElementById('currentWord');
const transliterationElement = document.getElementById('transliteration');
const wordNumberElement = document.getElementById('wordNumber');
const progressTextElement = document.getElementById('progressText');
const progressBarElement = document.getElementById('progressBar');
const recordButton = document.getElementById('recordButton');
const saveButton = document.getElementById('saveButton');
const resetButton = document.getElementById('resetButton');
const nextButton = document.getElementById('nextButton');
const submitButton = document.getElementById('submitButton');
const submitText = document.getElementById('submitText');
const submitLoading = document.getElementById('submitLoading');
const emailForm = document.getElementById('emailForm');
const completionSection = document.getElementById('completionSection');
const downloadAgainBtn = document.getElementById('downloadAgainBtn');
const userNameDisplay = document.getElementById('userNameDisplay');
const timerDisplay = document.getElementById('timer');
const statusDisplay = document.getElementById('status');
const audioPlayback = document.getElementById('audioPlayback');
const recordIcon = document.getElementById('recordIcon');
const userNameInput = document.getElementById('userName');
const userEmailInput = document.getElementById('userEmail');

// Variables
let mediaRecorder;
let audioChunks = [];
let timerInterval;
let seconds = 0;
let isRecording = false;
let audioBlob = null;
let currentWordIndex = 0;
let recordedWords = Array(words.length).fill(null);
let recordedCount = 0;
let currentUserName = '';

// Check browser compatibility
function checkCompatibility() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        statusDisplay.innerHTML = `
            <strong>المتصفح غير مدعوم</strong><br>
            <small>هذا التطبيق يتطلب متصفحاً حديثاً يدعم التسجيل الصوتي</small><br>
            <small>يرجى استخدام Chrome, Firefox, أو Edge</small>
        `;
        statusDisplay.className = 'status error';
        return false;
    }
    
    if (!MediaRecorder) {
        statusDisplay.innerHTML = `
            <strong>المتصفح لا يدعم التسجيل</strong><br>
            <small>MediaRecorder API غير متوفر في هذا المتصفح</small>
        `;
        statusDisplay.className = 'status error';
        return false;
    }
    
    return true;
}

// Initialize the application
function initializeApp() {
    if (!checkCompatibility()) {
        return;
    }
    updateWordDisplay();
    updateProgress();
    initRecorder();
}

// Update word display
function updateWordDisplay() {
    const word = words[currentWordIndex];
    currentWordElement.textContent = word.arabic;
    transliterationElement.textContent = word.transliteration;
    wordNumberElement.textContent = `الكلمة ${currentWordIndex + 1} من ${words.length}`;
    
    recordButton.disabled = false;
    saveButton.disabled = true;
    resetButton.disabled = !recordedWords[currentWordIndex];
    nextButton.disabled = !recordedWords[currentWordIndex];
    
    if (recordedWords[currentWordIndex]) {
        audioPlayback.style.display = 'block';
        audioPlayback.src = URL.createObjectURL(recordedWords[currentWordIndex]);
        statusDisplay.textContent = 'تم تسجيل هذه الكلمة. يمكنك إعادة التسجيل إذا لزم الأمر.';
        statusDisplay.className = 'status info';
    } else {
        audioPlayback.style.display = 'none';
        statusDisplay.textContent = 'انقر على زر التسجيل لتسجيل الكلمة الحالية.';
        statusDisplay.className = 'status info';
    }
    
    stopTimer();
    seconds = 0;
    updateTimerDisplay();
}

// Update progress display
function updateProgress() {
    recordedCount = recordedWords.filter(word => word !== null).length;
    const progressPercent = (recordedCount / words.length) * 100;
    progressBarElement.style.width = `${progressPercent}%`;
    progressTextElement.textContent = `الكلمة ${currentWordIndex + 1} من ${words.length}: ${words[currentWordIndex].arabic}`;
    
    if (recordedCount === words.length) {
        emailForm.style.display = 'block';
        statusDisplay.textContent = 'تهانينا! لقد سجلت جميع الكلمات. أدخل اسمك وانقر على إنشاء حزمة التحميل.';
        statusDisplay.className = 'status success';
    }
}

// Initialize recording functionality - FIXED VERSION
async function initRecorder() {
    try {
        const stream = await navigator.mediaDevices.getUserMedia({ 
            audio: {
                echoCancellation: true,
                noiseSuppression: true,
                sampleRate: 44100
            } 
        });
        
        // Use webm format for better browser compatibility
        let options = {};
        if (MediaRecorder.isTypeSupported('audio/webm;codecs=opus')) {
            options = { mimeType: 'audio/webm;codecs=opus' };
        } else {
            options = { mimeType: 'audio/webm' };
        }
        
        mediaRecorder = new MediaRecorder(stream, options);
        
        mediaRecorder.ondataavailable = (event) => {
            if (event.data && event.data.size > 0) {
                audioChunks.push(event.data);
            }
        };
        
        mediaRecorder.onstop = () => {
            const mimeType = mediaRecorder.mimeType || 'audio/webm;codecs=opus';
            audioBlob = new Blob(audioChunks, { type: mimeType });
            audioPlayback.style.display = 'block';
            audioPlayback.src = URL.createObjectURL(audioBlob);
            saveButton.disabled = false;
            resetButton.disabled = false;
            statusDisplay.textContent = 'اكتمل التسجيل! استمع إلى التسجيل واحفظه إذا كان جيدًا.';
            statusDisplay.className = 'status success';
        };
        
        statusDisplay.textContent = 'الميكروفون جاهز. اختر كلمة وابدأ التسجيل.';
        statusDisplay.className = 'status info';
        
    } catch (error) {
        console.error('Error accessing microphone:', error);
        statusDisplay.innerHTML = `
            <strong>خطأ في الوصول إلى الميكروفون</strong><br>
            <small>${error.message}</small><br>
            <small>يرجى التأكد من:</small>
            <ul style="text-align: right; margin: 10px 0;">
                <li>منح الإذن لاستخدام الميكروفون</li>
                <li>استخدام متصفح حديث (Chrome, Firefox, Edge)</li>
                <li>التأكد من أن الميكروفون يعمل</li>
            </ul>
        `;
        statusDisplay.className = 'status error';
        recordButton.disabled = true;
    }
}

// Toggle recording - FIXED VERSION
function toggleRecording() {
    if (!isRecording) {
        audioChunks = [];
        mediaRecorder.start();
        isRecording = true;
        recordButton.classList.add('recording');
        recordIcon.textContent = '⏹️';
        startTimer();
        statusDisplay.textContent = 'جاري التسجيل... انطق الكلمة بوضوح الآن.';
        statusDisplay.className = 'status info';
        saveButton.disabled = true;
    } else {
        mediaRecorder.stop();
        isRecording = false;
        recordButton.classList.remove('recording');
        recordIcon.textContent = '🎤';
        stopTimer();
    }
}

// Timer functions
function startTimer() {
    seconds = 0;
    updateTimerDisplay();
    timerInterval = setInterval(() => {
        seconds++;
        updateTimerDisplay();
    }, 1000);
}

function stopTimer() {
    clearInterval(timerInterval);
}

function updateTimerDisplay() {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    timerDisplay.textContent = `${minutes.toString().padStart(2, '0')}:${remainingSeconds.toString().padStart(2, '0')}`;
}

// Save recording for current word
function saveRecording() {
    if (!audioBlob) {
        statusDisplay.textContent = 'لا يوجد تسجيل للحفظ. يرجى تسجيل شيء أولاً.';
        statusDisplay.className = 'status error';
        return;
    }
    
    recordedWords[currentWordIndex] = audioBlob;
    updateProgress();
    nextButton.disabled = false;
    statusDisplay.textContent = 'تم حفظ الكلمة! يمكنك الانتقال إلى الكلمة التالية.';
    statusDisplay.className = 'status success';
}

// Reset recording for current word
function resetRecording() {
    recordedWords[currentWordIndex] = null;
    updateProgress();
    audioPlayback.style.display = 'none';
    saveButton.disabled = true;
    nextButton.disabled = true;
    resetButton.disabled = true;
    statusDisplay.textContent = 'تم إعادة تعيين التسجيل. انقر على تسجيل للمحاولة مرة أخرى.';
    statusDisplay.className = 'status info';
}

// Move to next word
function nextWord() {
    if (currentWordIndex < words.length - 1) {
        currentWordIndex++;
        updateWordDisplay();
        updateProgress();
    }
}

// Create ZIP file with all recordings
async function createZipFile(userName) {
    const zip = new JSZip();
    const audioFolder = zip.folder("التسجيلات العربية");
    
    for (let i = 0; i < recordedWords.length; i++) {
        if (recordedWords[i]) {
            const filename = `${i + 1}-${words[i].transliteration}.webm`;
            audioFolder.file(filename, recordedWords[i]);
        }
    }
    
    const readmeContent = `تسجيلات الكلمات العربية
المستخدم: ${userName}
تاريخ الإنشاء: ${new Date().toLocaleString('ar-EG')}
إجمالي التسجيلات: ${recordedCount} من 23

تعليمات الإرسال:
1. أرسل هذا الملف كملف مرفق في بريد إلكتروني إلى: bayananadafa@gmail.com
2. اكتب في موضوع البريد: "تسجيلات عربية - ${userName}"
3. لا تنسى ذكر اسمك في نص الرسالة

قائمة الكلمات المسجلة:
${words.map((word, index) => 
    recordedWords[index] ? `✓ ${index + 1}. ${word.arabic} (${word.transliteration})` : `✗ ${index + 1}. ${word.arabic} (${word.transliteration})`
).join('\n')}`;
    
    audioFolder.file("تعليمات الإرسال.txt", readmeContent);
    const zipBlob = await zip.generateAsync({ type: "blob" });
    return zipBlob;
}

// Download ZIP file
function downloadZipFile(zipBlob, userName) {
    const url = URL.createObjectURL(zipBlob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `تسجيلات-عربية-${userName}-${new Date().toISOString().split('T')[0]}.zip`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
}

// Submit all recordings
async function submitRecordings() {
    const userName = userNameInput.value.trim();
    const userEmail = userEmailInput.value.trim();
    
    if (!userName) {
        statusDisplay.textContent = 'يرجى إدخال اسمك قبل المتابعة.';
        statusDisplay.className = 'status error';
        return;
    }
    
    if (recordedCount < words.length) {
        statusDisplay.textContent = `يرجى تسجيل جميع الكلمات ${words.length} قبل المتابعة.`;
        statusDisplay.className = 'status error';
        return;
    }
    
    submitText.textContent = 'جاري إنشاء الملف...';
    submitLoading.style.display = 'inline-block';
    submitButton.disabled = true;
    statusDisplay.textContent = 'جارٍ إنشاء ملف ZIP يحتوي على جميع تسجيلاتك...';
    statusDisplay.className = 'status info';
    
    try {
        currentUserName = userName;
        const zipBlob = await createZipFile(userName);
        downloadZipFile(zipBlob, userName);
        
        const recordingsInfo = [];
        for (let i = 0; i < recordedWords.length; i++) {
            if (recordedWords[i]) {
                recordingsInfo.push({
                    word: words[i].arabic,
                    transliteration: words[i].transliteration,
                    number: i + 1
                });
            }
        }
        
        const templateParams = {
            to_email: 'bayananadafa@gmail.com',
            from_name: userName,
            from_email: userEmail || 'لم يتم تقديم بريد إلكتروني',
            user_name: userName,
            total_recordings: recordedCount,
            submission_date: new Date().toLocaleString('ar-EG'),
            recordings_list: recordingsInfo.map(rec => 
                `الكلمة ${rec.number}: ${rec.word} (${rec.transliteration})`
            ).join('\n'),
            message: `تم إنشاء حزمة تسجيلات جديدة من قبل ${userName}. يرجى الانتظار حتى يقوم المستخدم بإرسال ملف ZIP عبر البريد الإلكتروني.`
        };
        
        await emailjs.send('service_4mn7bos', 'template_im3hikg', templateParams);
        
        emailForm.style.display = 'none';
        completionSection.style.display = 'block';
        userNameDisplay.textContent = userName;
        
        statusDisplay.innerHTML = `<strong>تم الإنشاء بنجاح!</strong><br>
        ✓ تم إنشاء ملف ZIP يحتوي على جميع التسجيلات<br>
        ✓ تم تحميل الملف تلقائيًا<br>
        ✓ تم إرسال إشعار إلى: <strong>bayananadafa@gmail.com</strong><br>
        <small>يرجى إرسال ملف ZIP كملف مرفق عبر البريد الإلكتروني</small>`;
        statusDisplay.className = 'status success';
        
    } catch (error) {
        submitText.textContent = 'إنشاء حزمة التحميل (ZIP)';
        submitLoading.style.display = 'none';
        submitButton.disabled = false;
        statusDisplay.innerHTML = `<strong>حدث خطأ أثناء الإنشاء</strong><br>
        <small>${error.message || 'يرجى المحاولة مرة أخرى'}</small>`;
        statusDisplay.className = 'status error';
    }
}

// Download again functionality
downloadAgainBtn.addEventListener('click', async function() {
    if (!currentUserName) return;
    
    this.textContent = 'جاري التحميل...';
    this.disabled = true;
    
    try {
        const zipBlob = await createZipFile(currentUserName);
        downloadZipFile(zipBlob, currentUserName);
        
        setTimeout(() => {
            this.textContent = 'تحميل الملف مرة أخرى';
            this.disabled = false;
        }, 2000);
        
    } catch (error) {
        this.textContent = 'تحميل الملف مرة أخرى';
        this.disabled = false;
        alert('حدث خطأ أثناء التحميل: ' + error.message);
    }
});

// Event listeners
recordButton.addEventListener('click', toggleRecording);
saveButton.addEventListener('click', saveRecording);
resetButton.addEventListener('click', resetRecording);
nextButton.addEventListener('click', nextWord);
submitButton.addEventListener('click', submitRecordings);

// Initialize the application
initializeApp();