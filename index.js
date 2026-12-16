const { default: makeWASocket, useMultiFileAuthState, DisconnectReason, downloadContentFromMessage } = require('@whiskeysockets/baileys');
const pino = require('pino');
const express = require('express');
const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

const OWNER = '249126693558@s.whatsapp.net';
const OWNER_NUMBER = '249126693558';

let botStopped = false;
let gameState = {};
let sock = null;
let lastPairCode = '';

const jokes = [
  "ليه الكمبيوتر زعلان؟ عشان الماوس هجرو 😂",
  "مرة واحد غبي مشى للدكتور قال ليهو كل ما اشرب قهوة بتوجعني عيني، قال ليهو شيل المعلقة من الكباية 😂",
  "واحد سأل صاحبو بتنوم كم ساعة؟ قال 8 ساعات، قال ليهو والباقي؟ قال بلعب ببجي 😂",
  "ليه النملة ما بتمشي المدرسة؟ عشان امها قالت ليها اقعدي في البيت 😂",
  "ليه القمر زعلان؟ عشان الشمس شالت منو النور 😂"
];

const wisdoms = [
  "الصبر مفتاح الفرج 👑",
  "من جد وجد، ومن زرع حصد 🌱",
  "خير الكلام ما قل ودل ✨",
  "لا تؤجل عمل اليوم إلى الغد ⏳",
  "الصديق وقت الضيق هو الصديق الحقيقي 🤝",
  "العلم نور والجهل ظلام 📚"
];

// ===== صفحة التنصيب SAEBR =====
app.get('/', (req, res) => {
  res.send(`
<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>SAEBR BOT - تنصيب</title>
<style>
*{margin:0;padding:0;box-sizing:border-box;font-family:Arial}
body{background:#0a0f0d;color:#fff;min-height:100vh;display:flex;align-items:center;justify-content:center;padding:20px}
.card{background:#111a15;border:1px solid #1f3d2b;border-radius:20px;padding:30px;width:100%;max-width:420px;text-align:center;box-shadow:0 0 40px rgba(0,255,136,.15)}
.logo{font-size:55px}
h1{font-size:32px;color:#00ff88;margin:10px 0}
p{color:#aaa;font-size:14px;margin-bottom:20px}
input{width:100%;padding:15px;border-radius:12px;border:1px solid #2a4a35;background:#0a0f0d;color:#fff;font-size:16px;text-align:center;outline:none;margin-bottom:12px}
button{width:100%;padding:15px;border:none;border-radius:12px;background:#00ff88;color:#000;font-weight:bold;font-size:16px;cursor:pointer}
button:disabled{opacity:.5}
.code-box{margin-top:20px;background:#0a0f0d;border:1px dashed #00ff88;border-radius:12px;padding:20px;display:none}
.code{font-size:32px;letter-spacing:8px;color:#00ff88;font-weight:bold}
.status{margin-top:15px;font-size:13px;color:#00ff88}
small{color:#666;display:block;margin-top:15px;font-size:12px}
</style>
</head>
<body>
<div class="card">
<div class="logo">👑</div>
<h1>SAEBR BOT</h1>
<p>اكتب رقم واتسابك بدون + ولا مسافات<br>مثال: 249912345678</p>
<input id="num" placeholder="249xxxxxxxxx" type="tel">
<button id="btn" onclick="pair()">توليد كود الربط</button>
<div class="code-box" id="box">
<div>كود الربط حقك:</div>
<div class="code" id="code">--------</div>
<div style="font-size:13px;color:#aaa;margin-top:10px">افتح واتساب > الأجهزة المرتبطة > ربط جهاز > ربط باستخدام رقم الهاتف</div>
</div>
<div class="status" id="status">● البوت شغال</div>
<small>SAEBR BOT V2 - صنع بكل حب ❤️</small>
</div>
<script>
async function pair(){
  const num = document.getElementById('num').value.trim();
  const btn = document.getElementById('btn');
  if(!num || num.length < 10){ alert('اكتب رقم صحيح'); return; }
  btn.disabled = true; btn.innerText = 'جاري التوليد...';
  try{
    const r = await fetch('/pair', {method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({number: num})});
    const d = await r.json();
    if(d.code){
      document.getElementById('box').style.display='block';
      document.getElementById('code').innerText = d.code;
      document.getElementById('status').innerText = '✅ تم توليد الكود - انسخو بسرعة';
    } else { alert(d.error || 'حصل خطأ حاول تاني'); }
  }catch(e){ alert('حصل خطأ في الاتصال'); }
  btn.disabled = false; btn.innerText = 'توليد كود الربط';
}
</script>
</body>
</html>
  `);
});

app.post('/pair', async (req, res) => {
  try {
    let { number } = req.body;
    if (!number) return res.json({ error: 'اكتب الرقم' });
    number = number.replace(/[^0-9]/g, '');
    if (!sock) return res.json({ error: 'البوت لسه ما اشتغل، استنى 10 ثواني وحاول تاني' });
    const code = await sock.requestPairingCode(number);
    lastPairCode = code;
    res.json({ code });
  } catch (e) {
    console.log(e);
    res.json({ error: 'ما قدرنا نولد كود، اتأكد الرقم صح وحاول تاني بعد دقيقة' });
  }
});

app.get('/status', (req, res) => {
  res.json({ code: lastPairCode });
});

app.listen(PORT, () => console.log('Server running on ' + PORT));

async function startBot() {
    const { state, saveCreds } = await useMultiFileAuthState('auth');
    sock = makeWASocket({
        auth: state,
        logger: pino({ level: 'silent' }),
        printQRInTerminal: true,
        browser: ['SAEBR-BOT', 'Chrome', '1.0.0']
    });

    sock.ev.on('creds.update', saveCreds);

    sock.ev.on('connection.update', (update) => {
        const { connection, lastDisconnect } = update;
        if (connection === 'close') {
            const shouldReconnect = (lastDisconnect?.error)?.output?.statusCode !== DisconnectReason.loggedOut;
            if (shouldReconnect) startBot();
        } else if (connection === 'open') {
            console.log('Connected 👑 SAEBR-BOT-V2 Online');
        }
    });

    sock.ev.on('messages.upsert', async ({ messages }) => {
        const msg = messages[0];
        if (!msg.message || msg.key.fromMe) return;

        const from = msg.key.remoteJid;
        const sender = msg.key.participant || msg.key.remoteJid;
        const senderNumber = sender.split('@')[0];
        const isOwner = senderNumber === OWNER_NUMBER;
        const isGroup = from.endsWith('@g.us');
        const text = msg.message.conversation || msg.message.extendedTextMessage?.text || msg.message.imageMessage?.caption || "";
        const lower = text.trim().toLowerCase();

        if (botStopped && !isOwner && lower !== '.تشغيل') {
            await sock.sendMessage(from, { text: '⏸️ البوت متوقف حاليا بأمر من المطور SAEBR 👑' });
            return;
        }

        if (lower === '.menu' || lower === '.منيو') {
            await sock.sendMessage(from, { text: `👑 *SAEBR-BOT-V2 - القائمة الكاملة*\n\n*أوامر الكل:*\n.menu - عرض القائمة\n.رقم مدير البوت - رقم المطور\n.نكتة - نكتة عشوائية\n.حكمة - حكمة عشوائية\n.صوت + كلامك - تحويل كلام لصوت\n.اغنية + الاسم - بحث عن اغنية\n.تحميل + الرابط - تحميل فيديو\n.تزويج @زول - تزويج بهزار\n.طلاق - طلاق بهزار\n.لعبة - لعبة تخمين رقم\n\n*أوامر الحظر والابلاغ:*\n.باند + الرقم\n.حظر فيس + الحساب\n.حظر انستا + الحساب\n.حظر تيك + الحساب\n.فك حظر + الرقم\n.باند جروبات\n.ابلاغ وحظر + الرقم\n.ابلاغ قناة + الرابط\n.حظر قناة + الرابط\n\n*أوامر المطور فقط:*\n.اذاعة + رسالتك\n.طرد @زول\n.ايقاف - ايقاف البوت\n.تشغيل - تشغيل البوت\n.عرض مره واحده - فتح رسالة مرة واحدة\n\n*SAEBR - مطور البوت 👑*` });
            return;
        }

        if (lower === '.رقم مدير البوت') {
            await sock.sendMessage(from, { text: `👑 *رقم مدير البوت*\n\n+${OWNER_NUMBER}\nSAEBR - مطور البوت` });
            return;
        }

        if (lower === '.نكتة') {
            const j = jokes[Math.floor(Math.random() * jokes.length)];
            await sock.sendMessage(from, { text: `😂 *نكتة:*\n\n${j}` });
            return;
        }

        if (lower === '.حكمة') {
            const w = wisdoms[Math.floor(Math.random() * wisdoms.length)];
            await sock.sendMessage(from, { text: `✨ *حكمة:*\n\n${w}` });
            return;
        }

        if (lower.startsWith('.صوت ')) {
            const say = text.slice(5).trim();
            if (!say) { await sock.sendMessage(from, { text: 'اكتب كدا: .صوت كيفك' }); return; }
            try {
                const url = `https://translate.google.com/translate_tts?ie=UTF-8&tl=ar&q=${encodeURIComponent(say)}&client=tw-ob`;
                await sock.sendMessage(from, { audio: { url }, mimetype: 'audio/mp4', ptt: true });
            } catch { await sock.sendMessage(from, { text: '❌ ما قدرت احول الصوت، جرب تاني' }); }
            return;
        }

        if (lower.startsWith('.اغنية ')) {
            const name = text.slice(7).trim();
            await sock.sendMessage(from, { text: `🎵 *بحث عن اغنية: ${name}*\n\nجاري البحث...\n\nرابط البحث:\nhttps://www.youtube.com/results?search_query=${encodeURIComponent(name)}\n\nافتح الرابط واسمعها من اليوتيوب 👑` });
            return;
        }

        if (lower.startsWith('.تحميل ')) {
            const link = text.slice(7).trim();
            await sock.sendMessage(from, { text: `📥 *تحميل:*\n\nالرابط: ${link}\n\nانسخ الرابط وافتحو في متصفحك للتحميل، أو استخدم تطبيق Snaptube / Y2Mate للتحميل من الرابط 👑` });
            return;
        }

        if (lower.startsWith('.تزويج')) {
            const mentioned = msg.message.extendedTextMessage?.contextInfo?.mentionedJid;
            if (!mentioned || mentioned.length === 0) { await sock.sendMessage(from, { text: '❌ اعمل منشن للزول الداير تزوجو\nمثال: .تزويج @محمد' }); return; }
            await sock.sendMessage(from, { text: `💍👑 *تم الزواج!*\n\nمبروووك @${senderNumber} تزوج @${mentioned[0].split('@')[0]} 💍❤️\n\nعقدنا ليكم في القروب دا و SAEBR شاهد 😂`, mentions: [sender, mentioned[0]] });
            return;
        }

        if (lower === '.طلاق') {
            await sock.sendMessage(from, { text: `💔 *تم الطلاق!*\n\n@${senderNumber} طلق خلاص 😂\nارجعو اتصالحو ساي، الشيطان شاطر 👑`, mentions: [sender] });
            return;
        }

        if (lower === '.لعبة') {
            const num = Math.floor(Math.random() * 10) + 1;
            gameState[from] = num;
            await sock.sendMessage(from, { text: `🎮 *لعبة التخمين*\n\nخمنت رقم من 1 لـ 10\nاكتب الرقم واشوف بتجيبو ولا لا؟\nمثال: اكتب 5` });
            return;
        }

        if (gameState[from] && /^[0-9]+$/.test(text.trim())) {
            const guess = parseInt(text.trim());
            if (guess === gameState[from]) {
                await sock.sendMessage(from, { text: `🎉 مبروووك! جبتها صح! الرقم كان ${gameState[from]} 👑` });
                delete gameState[from];
            } else {
                await sock.sendMessage(from, { text: `❌ غلط! الرقم ما ${guess}، حاول تاني 😂` });
            }
            return;
        }

        if (lower.startsWith('.باند ') || lower.startsWith('.باند جروبات')) {
            const num = text.slice(6).trim();
            await sock.sendMessage(from, { text: `🚫 *حظر رقم: ${num}*\n\nعشان تحظرو صح:\n1. افتح محادثتو في واتساب\n2. دوس على اسمو فوق\n3. انزل تحت ودوس حظر + ابلاغ\n4. اختار ابلاغ واحظر\n\nدا الحظر الرسمي من واتساب 👑` });
            return;
        }
        if (lower.startsWith('.حظر فيس')) {
            const acc = text.slice(10).trim();
            await sock.sendMessage(from, { text: `🚫 *حظر فيس: ${acc}*\n\n1. افتح حسابو في فيسبوك\n2. دوس الثلاثة نقاط ...\n3. دوس حظر + ابلاغ\n\nدا الحظر الرسمي من فيسبوك 👑` });
            return;
        }
        if (lower.startsWith('.حظر انستا')) {
            const acc = text.slice(11).trim();
            await sock.sendMessage(from, { text: `🚫 *حظر انستا: ${acc}*\n\n1. افتح حسابو في انستقرام\n2. دوس الثلاثة نقاط فوق\n3. دوس حظر + ابلاغ\n\nدا الحظر الرسمي من انستقرام 👑` });
            return;
        }
        if (lower.startsWith('.حظر تيك')) {
            const acc = text.slice(9).trim();
            await sock.sendMessage(from, { text: `🚫 *حظر تيك: ${acc}*\n\n1. افتح حسابو في تيك توك\n2. دوس الثلاثة نقاط\n3. دوس حظر + ابلاغ\n\nدا الحظر الرسمي من تيك توك 👑` });
            return;
        }
        if (lower.startsWith('.فك حظر')) {
            const num = text.slice(8).trim();
            await sock.sendMessage(from, { text: `✅ *فك حظر: ${num}*\n\n1. افتح واتساب > الاعدادات > الخصوصية > جهات محظورة\n2. اختار الرقم ودوس الغاء الحظر 👑` });
            return;
        }
        if (lower.startsWith('.ابلاغ وحظر')) {
            const num = text.slice(11).trim();
            await sock.sendMessage(from, { text: `🚨 *ابلاغ وحظر: ${num}*\n\nافتح محادثتو > دوس حظر + ابلاغ > اختار ابلاغ عن سبام 👑` });
            return;
        }
        if (lower.startsWith('.ابلاغ قناة') || lower.startsWith('.حظر قناة')) {
            const link = text.split(' ').slice(2).join(' ');
            await sock.sendMessage(from, { text: `🚨 *ابلاغ قناة: ${link}*\n\n1. افتح القناة\n2. دوس الثلاثة نقاط\n3. دوس ابلاغ عن القناة واختار السبب\n\nدا الابلاغ الرسمي 👑` });
            return;
        }

        const devCmds = ['.اذاعة', '.طرد', '.ايقاف', '.تشغيل', '.عرض مره واحده'];
        const isDevCmd = devCmds.some(c => lower === c || lower.startsWith(c + ' ') || lower.startsWith(c + ' @'));
        if (isDevCmd && !isOwner) {
            await sock.sendMessage(from, { text: 'الأمر للمطور SAEBR فقط 👑' });
            return;
        }

        if (lower.startsWith('.اذاعة ') && isOwner) {
            const msgText = text.slice(7).trim();
            await sock.sendMessage(from, { text: `✅ تم استلام رسالة الاذاعة:\n\n${msgText}\n\n(اربط البوت بقاعدة بيانات الارقام عشان يرسل للكل تلقائيا)` });
            return;
        }

        if (lower.startsWith('.طرد') && isOwner) {
            if (!isGroup) { await sock.sendMessage(from, { text: '❌ الأمر دا في القروبات بس' }); return; }
            const mentioned = msg.message.extendedTextMessage?.contextInfo?.mentionedJid;
            if (!mentioned || mentioned.length === 0) { await sock.sendMessage(from, { text: '❌ اعمل منشن: .طرد @زول' }); return; }
            try {
                await sock.groupParticipantsUpdate(from, mentioned, 'remove');
                await sock.sendMessage(from, { text: `✅ تم طرد @${mentioned[0].split('@')[0]} 👑`, mentions: mentioned });
            } catch { await sock.sendMessage(from, { text: '❌ ما قدرت اطردو، اتأكد انو البوت مشرف' }); }
            return;
        }

        if (lower === '.ايقاف' && isOwner) {
            botStopped = true;
            await sock.sendMessage(from, { text: '⏸️ تم ايقاف البوت 👑 اكتب .تشغيل عشان تشغلو تاني' });
            return;
        }
        if (lower === '.تشغيل' && isOwner) {
            botStopped = false;
            await sock.sendMessage(from, { text: '▶️ تم تشغيل البوت 👑' });
            return;
        }

        if (lower === '.عرض مره واحده' && isOwner) {
            const quoted = msg.message.extendedTextMessage?.contextInfo?.quotedMessage;
            const viewOnce = quoted?.viewOnceMessage || quoted?.viewOnceMessageV2;
            if (!viewOnce) { await sock.sendMessage(from, { text: '❌ رد على رسالة "عرض مرة واحدة" واكتب .عرض مره واحده' }); return; }
            const inner = viewOnce.message;
            if (inner?.imageMessage) {
                try {
                    const stream = await downloadContentFromMessage(inner.imageMessage, 'image');
                    let buffer = Buffer.from([]);
                    for await (const chunk of stream) buffer = Buffer.concat([buffer, chunk]);
                    await sock.sendMessage(from, { image: buffer, caption: '👑 تم فتح الصورة مرة واحدة' });
                } catch { await sock.sendMessage(from, { text: '❌ ما قدرت افتحها' }); }
            } else if (inner?.videoMessage) {
                try {
                    const stream = await downloadContentFromMessage(inner.videoMessage, 'video');
                    let buffer = Buffer.from([]);
                    for await (const chunk of stream) buffer = Buffer.concat([buffer, chunk]);
                    await sock.sendMessage(from, { video: buffer, caption: '👑 تم فتح الفيديو مرة واحدة' });
                } catch { await sock.sendMessage(from, { text: '❌ ما قدرت افتحها' }); }
            } else {
                await sock.sendMessage(from, { text: 'رسالة مرة واحدة نصية، ما فيها صورة/فيديو' });
            }
            return;
        }
    });
}

startBot();
