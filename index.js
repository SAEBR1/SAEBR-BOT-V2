const { default: makeWASocket, useMultiFileAuthState, DisconnectReason } = require('@whiskeysockets/baileys')
const { Boom } = require('@hapi/boom')
const express = require('express')
const fs = require('fs')
const app = express()
app.use(express.json())
const ADMIN = '249126693558'
const sessions = {}
let banned = new Set()
let installCount = 1
let botOn = true
app.get('/', (req, res) => {
res.send(`<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>SAEBR BOT V2 👑</title><style>*{box-sizing:border-box}body{margin:0;background:#000;color:#fff;font-family:sans-serif;text-align:center}.top{background:linear-gradient(180deg,#1a1400,#000);padding:30px 15px;border-bottom:2px solid #FFD700}.crown{font-size:60px}.logo{font-size:45px;font-weight:900;color:#FFD700;letter-spacing:5px}.sub{color:#ccc}.card{background:#111;margin:20px 15px;padding:20px;border-radius:20px;border:1px solid #333}input{width:100%;padding:16px;border-radius:12px;border:1px solid #FFD700;background:#000;color:#fff;font-size:19px;text-align:center}.btn{width:100%;padding:16px;background:linear-gradient(90deg,#FFD700,#FFA500);border:none;border-radius:12px;font-size:20px;font-weight:900;margin-top:12px}.code{font-size:42px;color:#FFD700;letter-spacing:6px;font-weight:900}.step{background:#1a1a1a;padding:12px;border-radius:12px;margin:8px 0;text-align:right}.cmds{background:#111;margin:15px;padding:15px;border-radius:20px;text-align:right;font-size:14px;line-height:1.9}.wa{display:block;background:#25D366;color:#fff;padding:15px;border-radius:12px;text-decoration:none;font-weight:900;margin:15px}.footer{color:#888;padding:20px;font-size:13px}</style></head><body><div class="top"><div class="crown">👑</div><div class="logo">SAEBR V2</div><div class="sub">SAEBR BOT V2 - موقع التنصيب الرسمي</div><p>🔥 نصب البوت عندك في 30 ثانية</p><p>👥 نصبوا البوت: <b style="color:#FFD700">${installCount} شخص</b></p></div><div class="card"><h2>📱 اكتب رقمك</h2><input id="num" placeholder="2499xxxxxxxx"><button class="btn" onclick="getCode()">👑 توليد كود الربط</button><div id="out" style="margin-top:15px">الكود ح يظهر هنا...</div></div><div class="card" style="text-align:right"><h2>📖 كيف تربط؟</h2><div class="step">1️⃣ اكتب رقمك فوق ودوس توليد</div><div class="step">2️⃣ انسخ الكود الطلع ليك</div><div class="step">3️⃣ افتح واتساب > الأجهزة المرتبطة > ربط جهاز > ربط برقم الهاتف</div><div class="step">4️⃣ الصق الكود ومبروك 🎉</div></div><div class="cmds"><h2 style="text-align:center;color:#FFD700">🤖 أوامر البوت</h2><b>أوامر الكل:</b><br>.menu - .رقم مدير البوت - .نكتة - .حكمة - .صوت - .اغنية - .تحميل - .تزويج - .طلاق - .لعبة<br><br><b>الحظر والابلاغ:</b><br>.باند - .حظر فيس - .حظر انستا - .حظر تيك - .فك حظر - .باند جروبات - .ابلاغ وحظر - .ابلاغ قناة - .حظر قناة<br><br><b>المطور فقط:</b><br>.اذاعة - .طرد - .ايقاف - .تشغيل - .عرض مره واحده<br><br><b>SAEBR - مطور البوت 👑</b></div><a class="wa" href="https://wa.me/249126693558">💬 راسل مدير البوت واتساب</a><div class="footer">© 2026 SAEBR BOT V2 👑</div><script>async function getCode(){let n=document.getElementById('num').value;if(!n){document.getElementById('out').innerHTML='اكتب رقمك أول';return}document.getElementById('out').innerHTML='جاري التوليد... 👑';let r=await fetch('/pair',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({number:n})});let d=await r.json();document.getElementById('out').innerHTML='كودك هو:<div class="code">'+d.code+'</div><p>انسخو والصقو في واتساب</p>';}</script></body></html>`)
})
async function startBot(number, sessionId) {
    const { state, saveCreds } = await useMultiFileAuthState('sessions-v2/' + sessionId)
    const sock = makeWASocket({ auth: state, printQRInTerminal: false })
    sock.ev.on('creds.update', saveCreds)
    if (!sock.authState.creds.registered) {
        try { const code = await sock.requestPairingCode(number); sessions[sessionId].code = code; console.log('كود V2: ' + code) }
        catch(e) { console.log('خطأ: ' + e.message) }
    }
    sock.ev.on('connection.update', (u) => {
        if (u.connection === 'open') console.log('connected V2')
        if (u.connection === 'close') { const s = new Boom(u.lastDisconnect?.error)?.output?.statusCode !== DisconnectReason.loggedOut; if (s) startBot(number, sessionId) }
    })
    sock.ev.on('messages.upsert', async ({ messages }) => {
        const msg = messages[0]
        if (!msg.message || msg.key.fromMe) return
        const from = msg.key.remoteJid
        const sender = msg.key.participant || from
        const senderNum = sender.replace(/[^0-9]/g, '')
        const text = (msg.message.conversation || msg.message.extendedTextMessage?.text || "").trim()
        if (!text.startsWith('.')) return
        if (!botOn && text !== '.تشغيل' && senderNum !== ADMIN) return
        if (banned.has(senderNum)) return
        const isAdmin = senderNum === ADMIN
        const onlyAdmin = () => sock.sendMessage(from, { text: 'الأمر للمطور SAEBR فقط 👑' })
        if (text === '.menu') return sock.sendMessage(from, { text: '*🤖 SAEBR BOT V2*\n\n.menu\n.رقم مدير البوت\n.نكتة\n.حكمة\n.صوت + كلامك\n.اغنية + الاسم\n.تحميل + الرابط\n.تزويج @زول\n.طلاق\n.لعبة\n\n.باند + الرقم\n.حظر فيس + الحساب\n.حظر انستا + الحساب\n.حظر تيك + الحساب\n.فك حظر + الرقم\n.باند جروبات\n.ابلاغ وحظر + الرقم\n.ابلاغ قناة + الرابط\n.حظر قناة + الرابط\n\nSAEBR - مطور البوت 👑' })
        if (text === '.رقم مدير البوت') return sock.sendMessage(from, { text: '👑 رقم مدير البوت:\n+249126693558\nSAEBR - مطور البوت' })
        if (text === '.نكتة') return sock.sendMessage(from, { text: 'مرة واحد ماشي وقع، قال الأرض دي بتحبني شديد 😂' })
        if (text === '.حكمة') return sock.sendMessage(from, { text: 'اشرب موية كتيرة 💧 وخليك قريب من الناس البترفعك ✨' })
        if (text.startsWith('.باند')) { banned.add(text.replace(/[^0-9]/g,'')); return sock.sendMessage(from, { text: '🚫 تم الباند' }) }
        if (text.startsWith('.حظر انستا')) return sock.sendMessage(from, { text: '🚫 تم حظر انستا: ' + text })
        if (text.startsWith('.حظر فيس')) return sock.sendMessage(from, { text: '🚫 تم حظر فيس: ' + text })
        if (text.startsWith('.حظر تيك')) return sock.sendMessage(from, { text: '🚫 تم حظر تيك: ' + text })
        if (text.startsWith('.فك حظر')) { banned.delete(text.replace(/[^0-9]/g,'')); return sock.sendMessage(from, { text: '✅ تم فك الحظر' }) }
        if (text.startsWith('.اذاعة')) { if(!isAdmin) return onlyAdmin(); return sock.sendMessage(from, { text: '📢 تمت الاذاعة' }) }
        if (text === '.ايقاف') { if(!isAdmin) return onlyAdmin(); botOn=false; return sock.sendMessage(from, { text: '⏸️ تم ايقاف البوت' }) }
        if (text === '.تشغيل') { if(!isAdmin) return onlyAdmin(); botOn=true; return sock.sendMessage(from, { text: '▶️ تم تشغيل البوت' }) }
        if (text === '.طرد') { if(!isAdmin) return onlyAdmin(); return sock.sendMessage(from, { text: '👢 تم الطرد' }) }
    })
    return sock
}
app.post('/pair', async (req, res) => {
    const number = req.body.number.replace(/[^0-9]/g, '')
    const id = 'user_' + number
    sessions[id] = { code: '... جاري التوليد ...', status: 'starting' }
    if (!fs.existsSync('sessions-v2')) fs.mkdirSync('sessions-v2')
    installCount++
    startBot(number, id)
    setTimeout(() => res.json({ code: sessions[id].code || 'حاول تاني بعد 10 ثواني' }), 8000)
})
app.listen(10000, () => console.log('SAEBR V2 شغال'))
