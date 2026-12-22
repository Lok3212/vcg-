/* ==================================================================================
   ULTIMATE DISCORD BOT: STATS + LEVEL + SÜRE + KAYIT (VIP COMPONENTS V2 + CANVAS)
   Author: Ace
   ================================================================================== */

require("dotenv").config();
const fs = require("fs");
const path = require("path");
const {
    Client,
    GatewayIntentBits,
    Partials,
    PermissionsBitField,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    ComponentType,
    MessageFlags,
    AttachmentBuilder,
    ContainerBuilder,
    SectionBuilder,
    TextDisplayBuilder,
    SeparatorBuilder,
    SeparatorSpacingSize,
    MediaGalleryBuilder,
    MediaGalleryItemBuilder,
    ThumbnailBuilder
} = require("discord.js");
const mongoose = require("mongoose");
const { createCanvas, loadImage, GlobalFonts } = require("@napi-rs/canvas");

/* ================= FONT KAYDI (@napi-rs/canvas 1.2.x UYUMLU) ================= */

// @napi-rs/canvas 1.2.x'te aynı family adı descriptor olmadan verilirse ağırlıklar çakışabildiği için
// Regular ve Bold ayrı aile adlarıyla kaydedilir.
const FONT_DIR = path.join(__dirname, "fonts");
const FONT_REG_PATH = path.join(FONT_DIR, "Lato-Regular.ttf");
const FONT_BOLD_PATH = path.join(FONT_DIR, "Lato-Bold.ttf");

let hasCustomReg = false;
let hasCustomBold = false;

try {
    if (fs.existsSync(FONT_REG_PATH)) {
        GlobalFonts.registerFromPath(FONT_REG_PATH, "ARVEXRegular");
        hasCustomReg = true;
    } else {
        console.warn(`⚠️ Font bulunamadı: ${FONT_REG_PATH}`);
    }
    if (fs.existsSync(FONT_BOLD_PATH)) {
        GlobalFonts.registerFromPath(FONT_BOLD_PATH, "ARVEXBold");
        hasCustomBold = true;
    } else {
        console.warn(`⚠️ Font bulunamadı: ${FONT_BOLD_PATH}`);
    }
    console.log(`🔤 Font durumu -> Regular: ${hasCustomReg ? "Lato-Regular.ttf" : "sistem"} | Bold: ${hasCustomBold ? "Lato-Bold.ttf" : "sistem"}`);
} catch (err) {
    console.error("⚠️ Font yüklenirken hata oluştu:", err.message);
}

const FONT_REG = hasCustomReg ? "ARVEXRegular" : "sans-serif";
const FONT_BOLD = hasCustomBold ? "ARVEXBold" : FONT_REG;

/* ================= AYARLAR & SABİTLER ================= */

const PREFIX = ".";

// Stat & Level Ayarları
const CONF = {
    LOG_KANAL_CHAT_LEVEL: "1411088828868853825",
    LOG_KANAL_VOICE_LEVEL: "1411088828868853825",
    LOG_KANAL_WELCOME: "1411088828055294069",
    LOG_KANAL_REGISTER: "1433230219887644792",
    BOT_SES_KANALI: "1411088828055294070",

    ROLE_YETKILI: "1411088827598110859",
    ROLE_UNREGISTERED: "1411088827556171934",
    ROLE_MEMBER: "1411088827556171937",

    CHAT_COOLDOWN: 1500,
    BOOST_CARPANI: 5,
    SURE_USER_COOLDOWN: 6 * 60 * 60 * 1000,   // Mesaj başı süre rolü kontrol aralığı (6 saat)
    SURE_SWEEP_INTERVAL: 6 * 60 * 60 * 1000,  // Tüm sunucu otomatik süre taraması (6 saat)
    MENU_TIMEOUT: 2 * 60 * 1000,              // VIP buton aktif kalma süresi (2 dk)
};

// Sicil & Guard Ayarları
const OZEL_SAHIP_ID = "983015347105976390";
const NOT_YETKILISI_ID = "1411088827589595258";

// VIP Renk Paleti (Canvas hex + Components V2 integer accent)
const VIP_COLORS = {
    GOLD: "#D4AF37",
    GOLD_BRIGHT: "#FDE047",
    INDIGO: "#5865F2",
    CYAN: "#38BDF8",
    VIOLET: "#8B5CF6",
    VIOLET_LIGHT: "#C084FC",
    EMERALD: "#10B981",
    EMERALD_LIGHT: "#34D399",
    DANGER: "#EF4444",
    DARK: "#2B2D31",
};

const ACCENT = {
    GOLD: 0xD4AF37,
    INDIGO: 0x5865F2,
    CYAN: 0x38BDF8,
    VIOLET: 0x8B5CF6,
    EMERALD: 0x10B981,
    DANGER: 0xEF4444,
    DARK: 0x2B2D31,
};

// ================= LİSTELER =================

const CHAT_LEVEL_ROLES = [
    { level: 5, roleId: ["1434500874889334934"] },
    { level: 10, roleId: ["1434500883743244298", "1452254172391936103"] },
    { level: 20, roleId: ["1434500887174451310"] },
    { level: 25, roleId: ["1434503016186122250", "1452254397848485890"] },
    { level: 30, roleId: ["1434503158889058364"] },
    { level: 50, roleId: ["1434503226903887992", "1452254914192343050"] },
    { level: 65, roleId: ["1434503281001894018"] },
    { level: 85, roleId: ["1434503335234502686"] },
    { level: 100, roleId: ["1434503423797231748"] }
];

// Not: 2, 4, 5. aylar için ayrı rol vermek istersen araya { months: 2, roleId: "ROL_ID" } ekleyebilirsin.
const SURE_ROLLER = [
    { months: 1, roleId: "1453823439935635517" },
    { months: 3, roleId: "1453823434902732872" },
    { months: 6, roleId: "1453823290568216740" },
    { months: 8, roleId: "1453823233525551195" },
    { months: 12, roleId: "1453823086431309854" },
    { months: 24, roleId: "1453823043007938642" }
];

const VC_LEVELS = [
    { label: "V.Bronz", requiredMinutes: 60, roleId: "1453826353559376003" },
    { label: "V.Silver", requiredMinutes: 300, roleId: "1453826481456152748" },
    { label: "V.Gold", requiredMinutes: 600, roleId: "1453826601182564486" },
    { label: "V.Platinum", requiredMinutes: 1200, roleId: "1453826655423434794" },
    { label: "V.Diamond", requiredMinutes: 2400, roleId: "1453826753007980710" },
    { label: "V.Master", requiredMinutes: 4800, roleId: "1453826824470532279" },
    { label: "V.Legend", requiredMinutes: 9600, roleId: "1453826867780915382" }
];

const MAX_CHAT_LEVEL = 100;
const PAGE_SIZE = 10;

// ================= VERİTABANI & ŞEMALAR =================

mongoose.connect(process.env.MONGO_URI)
    .then(() => console.log("🟢 MongoDB Bağlantısı Kuruldu."))
    .catch(err => console.error("🔴 MongoDB Bağlantı Hatası:", err));

const chatUserSchema = new mongoose.Schema({
    userId: { type: String, unique: true },
    joinedAt: Date,
    xp: { type: Number, default: 0 },
    level: { type: Number, default: 0 },
    totalMsg: { type: Number, default: 0 }
});
const ChatUser = mongoose.model("ChatUser", chatUserSchema);

const voiceUserSchema = new mongoose.Schema({
    userId: { type: String, unique: true },
    voiceMinutes: { type: Number, default: 0 }
});
const VoiceUser = mongoose.model("VoiceUser", voiceUserSchema);

const registerSchema = new mongoose.Schema({
    userId: { type: String, unique: true },
    name: String,
    age: Number,
    registeredAt: { type: Date, default: Date.now },
    registeredBy: String
});
const RegisteredUser = mongoose.model("RegisteredUser", registerSchema);

// ================= CLIENT & DEĞİŞKENLER =================

const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent,
        GatewayIntentBits.GuildMembers,
        GatewayIntentBits.GuildVoiceStates,
    ],
    partials: [Partials.Message, Partials.Channel, Partials.User]
});

const xpCooldowns = new Set();
const sureCheckCooldowns = new Map();
const voiceJoinTimes = new Map();
const avatarCache = new Map(); // Render 512 MB RAM için küçük ve süreli önbellek
let activeChatBoostKanal = null;
let activeVoiceBoostKanal = null;
let sureSweepRunning = false;

// ================= YARDIMCI FONKSİYONLAR =================

const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

function escapeMd(text) {
    return String(text || "Bilinmeyen").replace(/([\\*_`~|])/g, "\\$1");
}

function formatDuration(totalMinutes) {
    const mins = Math.max(0, Math.floor(totalMinutes || 0));
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    if (h === 0) return `${m} dk`;
    if (m === 0) return `${h} sa`;
    return `${h} sa ${m} dk`;
}

function formatDateTR(date) {
    if (!date) return "Bilinmiyor";
    const d = date instanceof Date ? date : new Date(date);
    if (Number.isNaN(d.getTime())) return "Bilinmiyor";
    return d.toLocaleDateString("tr-TR", { day: "2-digit", month: "2-digit", year: "numeric" });
}

function createProgressBar(current, max = 100, segments = 10) {
    const safeMax = max > 0 ? max : 1;
    const ratio = Math.min(Math.max(0, current), safeMax) / safeMax;
    const filled = Math.round(ratio * segments);
    const empty = segments - filled;
    return `\`${"▰".repeat(filled)}${"▱".repeat(empty)}\` **%${Math.round(ratio * 100)}**`;
}

function getUserBadges(member, points = 0) {
    if (!member?.user) return "Standart Üye";
    const badges = [];
    const accAge = Date.now() - member.user.createdTimestamp;
    const dayDiff = accAge / (1000 * 60 * 60 * 24);
    if (dayDiff < 7) badges.push("Yeni Hesap");
    if (dayDiff > 365) badges.push("Kadim Üye");
    if (points === 0) badges.push("Temiz Sicil");
    if (points >= 50) badges.push("Riskli");
    return badges.length > 0 ? badges.join(" • ") : "Standart Üye";
}

// Takvim ayı taşmasını önleyen güvenli ay ekleme (ör. 31 Ocak + 1 ay = 28/29 Şubat)
function addMonthsClamped(date, add) {
    const targetMonth = date.getMonth() + add;
    const y = date.getFullYear() + Math.floor(targetMonth / 12);
    const m = ((targetMonth % 12) + 12) % 12;
    const lastDay = new Date(y, m + 1, 0).getDate();
    return new Date(y, m, Math.min(date.getDate(), lastDay), date.getHours(), date.getMinutes(), date.getSeconds());
}

// Gün hassasiyetli sunucu kıdem hesabı
function getMemberTenure(joinDate) {
    if (!joinDate) return null;
    const d = joinDate instanceof Date ? joinDate : new Date(joinDate);
    if (Number.isNaN(d.getTime())) return null;

    const now = new Date();
    let months = (now.getFullYear() - d.getFullYear()) * 12 + (now.getMonth() - d.getMonth());
    let anchor = addMonthsClamped(d, months);
    if (anchor > now) {
        months--;
        anchor = addMonthsClamped(d, months);
    }
    const days = Math.max(0, Math.floor((now - anchor) / (1000 * 60 * 60 * 24)));
    return { months: Math.max(0, months), days, joinDate: d };
}

function getRoleNameSafe(guild, roleId) {
    if (!guild || !roleId) return "Rol Yok";
    const role = guild.roles.cache.get(roleId);
    return role ? role.name : "Rol";
}

// Güvenli Süre Rolü Kontrolü & Güncellemesi
async function checkSureRolleri(member, fallbackJoinedAt = null) {
    if (!member || member.user?.bot) return { status: "skip" };

    const joinDate = member.joinedAt || fallbackJoinedAt;
    const tenure = getMemberTenure(joinDate);
    if (!tenure) return { status: "skip" };

    const sortedRoles = [...SURE_ROLLER].sort((a, b) => b.months - a.months);
    const uygunRol = sortedRoles.find(r => tenure.months >= r.months);
    if (!uygunRol) return { status: "none", months: tenure.months };

    const me = member.guild.members.me;
    if (!me || !me.permissions.has(PermissionsBitField.Flags.ManageRoles)) {
        console.error("[SÜRE ROLÜ] Botun 'Rolleri Yönet' (ManageRoles) yetkisi eksik!");
        return { status: "error", reason: "Botun Rolleri Yönet yetkisi yok" };
    }

    const targetRole = member.guild.roles.cache.get(uygunRol.roleId)
        || await member.guild.roles.fetch(uygunRol.roleId).catch(() => null);

    if (!targetRole) {
        console.error(`[SÜRE ROLÜ] Rol bulunamadı: ${uygunRol.months} Ay (ID: ${uygunRol.roleId})`);
        return { status: "error", reason: `${uygunRol.months} Ay rol ID sunucuda bulunamadı` };
    }

    if (targetRole.position >= me.roles.highest.position) {
        console.error(`[SÜRE ROLÜ] Rol hiyerarşisi hatası: '${targetRole.name}' (${uygunRol.months} Ay) botun rolünün üstünde veya eşit!`);
        return { status: "error", reason: `'${targetRole.name}' rolü botun rolünün üstünde` };
    }

    try {
        let changed = false;

        if (!member.roles.cache.has(uygunRol.roleId)) {
            await member.roles.add(uygunRol.roleId);
            changed = true;
        }

        const eskiRoller = SURE_ROLLER
            .filter(r => r.roleId !== uygunRol.roleId && member.roles.cache.has(r.roleId))
            .map(r => r.roleId)
            .filter(id => {
                const role = member.guild.roles.cache.get(id);
                return role && role.position < me.roles.highest.position;
            });

        if (eskiRoller.length > 0) {
            await member.roles.remove(eskiRoller);
            changed = true;
        }

        return {
            status: changed ? "updated" : "ok",
            months: tenure.months,
            roleId: uygunRol.roleId,
            roleName: targetRole.name
        };
    } catch (err) {
        console.error(`[SÜRE ROLÜ] ${member.user.tag} için rol güncellenemedi:`, err.message);
        return { status: "error", reason: `${member.user.username}: ${err.message}` };
    }
}

// Tüm Sunucuyu Tarayan Periyodik / Manuel Süre Kontrolü
async function runSureRolleriSweep(guild) {
    if (!guild || sureSweepRunning) {
        return { busy: true, checked: 0, updated: 0, errors: [] };
    }

    sureSweepRunning = true;
    const result = { busy: false, checked: 0, updated: 0, errors: [] };

    try {
        let members;
        try {
            members = await guild.members.fetch();
        } catch (err) {
            console.warn(`[SÜRE ROLÜ] Üye listesi fetch edilemedi, cache kullanılıyor: ${err.message}`);
            members = guild.members.cache;
        }

        const dbUsers = await ChatUser.find().select("userId joinedAt -_id").lean();
        const joinMap = new Map(dbUsers.map(u => [u.userId, u.joinedAt]));

        for (const member of members.values()) {
            if (member.user.bot) continue;
            result.checked++;
            const res = await checkSureRolleri(member, joinMap.get(member.id));
            if (res.status === "updated") {
                result.updated++;
                await sleep(250);
            } else if (res.status === "error") {
                if (result.errors.length < 15 && !result.errors.includes(res.reason)) {
                    result.errors.push(res.reason);
                }
                if (res.reason.includes("Rolleri Yönet")) break;
            }
        }

        console.log(`📅 [SÜRE ROLÜ] ${guild.name}: ${result.checked} üye tarandı, ${result.updated} rol güncellendi, ${result.errors.length} uyarı.`);
    } catch (err) {
        console.error("[SÜRE ROLÜ] Tarama hatası:", err);
        result.errors.push(err.message);
    } finally {
        sureSweepRunning = false;
    }

    return result;
}

// Canlı ses dahil toplam dakika hesabı
function getLiveVoiceSessionMinutes(userId) {
    const currentData = voiceJoinTimes.get(userId);
    if (!currentData) return { isLive: false, sessionMins: 0, channelId: null };
    let sessionMins = Math.floor((Date.now() - currentData.time) / 60000);
    if (activeVoiceBoostKanal && currentData.channelId === activeVoiceBoostKanal) {
        sessionMins *= CONF.BOOST_CARPANI;
    }
    return { isLive: true, sessionMins: Math.max(0, sessionMins), channelId: currentData.channelId };
}

// ================= COMPONENTS V2 YARDIMCILARI =================

function makeContainer(accentColor = ACCENT.INDIGO) {
    return new ContainerBuilder().setAccentColor(accentColor);
}

function makeSep(spacing = SeparatorSpacingSize.Small, divider = true) {
    return new SeparatorBuilder().setDivider(divider).setSpacing(spacing);
}

function makeNoticeContainer(title, body, accentColor = ACCENT.INDIGO, footer = null) {
    const container = makeContainer(accentColor)
        .addTextDisplayComponents(new TextDisplayBuilder().setContent(`### ${title}\n${body}`));
    if (footer) {
        container
            .addSeparatorComponents(makeSep(SeparatorSpacingSize.Small, true))
            .addTextDisplayComponents(new TextDisplayBuilder().setContent(`-# ${footer}`));
    }
    return container;
}

function buildV2NoticePayload(title, body, accentColor = ACCENT.INDIGO, footer = null, allowedMentions = { parse: [] }) {
    return {
        components: [makeNoticeContainer(title, body, accentColor, footer)],
        flags: MessageFlags.IsComponentsV2,
        allowedMentions
    };
}

// Ses Verisi İşleme
async function handleVoiceData(userId, member, isPeriodic = false) {
    const userData = voiceJoinTimes.get(userId);
    if (!userData || !member) return;

    let minutes = Math.floor((Date.now() - userData.time) / 60000);
    if (minutes < 1) return;
    if (activeVoiceBoostKanal && userData.channelId === activeVoiceBoostKanal) {
        minutes *= CONF.BOOST_CARPANI;
    }

    let user = await VoiceUser.findOne({ userId });
    if (!user) user = await VoiceUser.create({ userId });
    user.voiceMinutes += minutes;
    await user.save();

    const currentTier = [...VC_LEVELS].reverse().find(v => user.voiceMinutes >= v.requiredMinutes);
    if (currentTier) {
        try {
            const added = !member.roles.cache.has(currentTier.roleId);
            if (added) {
                await member.roles.add(currentTier.roleId);
                const oldIds = VC_LEVELS
                    .filter(v => v.roleId !== currentTier.roleId && member.roles.cache.has(v.roleId))
                    .map(v => v.roleId);
                if (oldIds.length > 0) await member.roles.remove(oldIds).catch(() => {});

                const log = client.channels.cache.get(CONF.LOG_KANAL_VOICE_LEVEL);
                if (log) {
                    const lvlContainer = makeNoticeContainer(
                        "🎙️ Ses Rütbesi Yükseldi",
                        `<@${member.id}> artık **${currentTier.label}** rütbesine ulaştı! (<@&${currentTier.roleId}>)`,
                        ACCENT.VIOLET,
                        `Toplam Ses Süresi: ${formatDuration(user.voiceMinutes)}`
                    );
                    log.send({
                        components: [lvlContainer],
                        flags: MessageFlags.IsComponentsV2,
                        allowedMentions: { users: [member.id], roles: [] }
                    }).catch(() => {});
                }
            }
        } catch (err) {
            console.error(`[SES ROLÜ] ${member.user?.tag || userId} rol hatası:`, err.message);
        }
    }

    if (isPeriodic) {
        voiceJoinTimes.set(userId, { time: Date.now(), channelId: userData.channelId });
    }
}

// Üye bilgisini güvenli çözme (Canvas & liste için)
async function resolveUserInfo(guild, userId) {
    let member = guild.members.cache.get(userId);
    if (!member) {
        member = await guild.members.fetch(userId).catch(() => null);
    }
    if (member) {
        return {
            displayName: member.displayName || member.user.username,
            username: member.user.username,
            avatarUrl: member.user.displayAvatarURL({ extension: "png", size: 128, forceStatic: true }),
            inGuild: true,
            mention: `<@${userId}>`
        };
    }

    const user = await client.users.fetch(userId).catch(() => null);
    if (user) {
        return {
            displayName: user.username,
            username: user.username,
            avatarUrl: user.displayAvatarURL({ extension: "png", size: 128, forceStatic: true }),
            inGuild: false,
            mention: `${user.username} (ayrıldı)`
        };
    }

    return {
        displayName: `Üye ${userId.slice(-4)}`,
        username: `id:${userId.slice(-4)}`,
        avatarUrl: null,
        inGuild: false,
        mention: `Bilinmeyen Üye ${userId.slice(-4)}`
    };
}

// ================= CANVAS ÇİZİM YARDIMCILARI (EMOJİSİZ, VEKTÖR + TÜRKÇE FONT) =================

async function fetchCachedImage(url) {
    if (!url) return null;
    const now = Date.now();
    const cached = avatarCache.get(url);
    if (cached && cached.expiresAt > now) {
        return loadImage(cached.buffer).catch(() => null);
    }

    try {
        const res = await fetch(url, { signal: AbortSignal.timeout(3500) });
        if (!res.ok) return null;
        const buffer = Buffer.from(await res.arrayBuffer());
        if (avatarCache.size >= 60) {
            const firstKey = avatarCache.keys().next().value;
            avatarCache.delete(firstKey);
        }
        avatarCache.set(url, { buffer, expiresAt: now + 120000 });
        return await loadImage(buffer);
    } catch {
        return null;
    }
}

function drawRoundedRect(ctx, x, y, w, h, r) {
    const safeW = Math.max(0, w);
    const safeH = Math.max(0, h);
    const radius = Math.max(0, Math.min(r, safeW / 2, safeH / 2));
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.arcTo(x + safeW, y, x + safeW, y + safeH, radius);
    ctx.arcTo(x + safeW, y + safeH, x, y + safeH, radius);
    ctx.arcTo(x, y + safeH, x, y, radius);
    ctx.arcTo(x, y, x + safeW, y, radius);
    ctx.closePath();
}

function truncateText(ctx, text, maxWidth) {
    const str = String(text ?? "");
    if (ctx.measureText(str).width <= maxWidth) return str;
    let out = str;
    while (out.length > 0 && ctx.measureText(out + "...").width > maxWidth) {
        out = out.slice(0, -1);
    }
    return out + "...";
}

function drawCardBase(ctx, width, height, glowColorA, glowColorB) {
    // Ana koyu arka plan
    const bg = ctx.createLinearGradient(0, 0, width, height);
    bg.addColorStop(0, "#0D1017");
    bg.addColorStop(0.55, "#131722");
    bg.addColorStop(1, "#0E1118");
    drawRoundedRect(ctx, 0, 0, width, height, 20);
    ctx.fillStyle = bg;
    ctx.fill();

    // Yumuşak köşe ışıkları
    ctx.save();
    drawRoundedRect(ctx, 0, 0, width, height, 20);
    ctx.clip();

    const g1 = ctx.createRadialGradient(width * 0.14, height * 0.12, 10, width * 0.14, height * 0.12, width * 0.48);
    g1.addColorStop(0, glowColorA);
    g1.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g1;
    ctx.fillRect(0, 0, width, height);

    const g2 = ctx.createRadialGradient(width * 0.88, height * 0.85, 10, width * 0.88, height * 0.85, width * 0.42);
    g2.addColorStop(0, glowColorB);
    g2.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g2;
    ctx.fillRect(0, 0, width, height);

    // İnce grid dokusu
    ctx.strokeStyle = "rgba(255,255,255,0.025)";
    ctx.lineWidth = 1;
    for (let gx = 40; gx < width; gx += 48) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, height);
        ctx.stroke();
    }
    ctx.restore();

    // Dış çerçeve
    drawRoundedRect(ctx, 1, 1, width - 2, height - 2, 19);
    ctx.strokeStyle = "rgba(255,255,255,0.10)";
    ctx.lineWidth = 1.5;
    ctx.stroke();
}

function drawGlassPanel(ctx, x, y, w, h, r = 14, borderColor = "rgba(255,255,255,0.08)", fillColor = "rgba(255,255,255,0.04)") {
    drawRoundedRect(ctx, x, y, w, h, r);
    ctx.fillStyle = fillColor;
    ctx.fill();
    ctx.strokeStyle = borderColor;
    ctx.lineWidth = 1;
    ctx.stroke();
}

function drawPill(ctx, x, y, w, h, bgColor, borderColor, text, textColor, fontSize = 11) {
    drawRoundedRect(ctx, x, y, w, h, h / 2);
    ctx.fillStyle = bgColor;
    ctx.fill();
    if (borderColor) {
        ctx.strokeStyle = borderColor;
        ctx.lineWidth = 1;
        ctx.stroke();
    }
    ctx.fillStyle = textColor;
    ctx.font = `${fontSize}px ${FONT_BOLD}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, x + w / 2, y + h / 2 + 0.5);
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
}

// Temiz gradient ilerleme çubuğu (tasarım notu: 130x7 yuvarlatılmış, Seviye 100'de dolum 1.0)
function drawGradientProgressBar(ctx, x, y, w, h, ratio, colorStart, colorEnd, trackColor = "rgba(255,255,255,0.09)") {
    const safeRatio = Math.max(0, Math.min(1, Number(ratio) || 0));
    const r = h / 2;

    // Arka plan kanalı
    drawRoundedRect(ctx, x, y, w, h, r);
    ctx.fillStyle = trackColor;
    ctx.fill();

    if (safeRatio <= 0) return;

    const fillW = safeRatio >= 1 ? w : Math.max(h, w * safeRatio);

    ctx.save();
    drawRoundedRect(ctx, x, y, w, h, r);
    ctx.clip();

    const grad = ctx.createLinearGradient(x, y, x + w, y);
    grad.addColorStop(0, colorStart);
    grad.addColorStop(1, colorEnd);

    drawRoundedRect(ctx, x, y, fillW, h, r);
    ctx.fillStyle = grad;
    ctx.fill();

    // Üst parlama şeridi
    ctx.fillStyle = "rgba(255,255,255,0.18)";
    ctx.fillRect(x, y, fillW, h * 0.35);
    ctx.restore();
}

function drawAvatarCircle(ctx, img, cx, cy, radius, fallbackLetter, ringStart, ringEnd, showLiveDot = false) {
    // Dış halka
    const ringGrad = ctx.createLinearGradient(cx - radius, cy - radius, cx + radius, cy + radius);
    ringGrad.addColorStop(0, ringStart);
    ringGrad.addColorStop(1, ringEnd);

    ctx.beginPath();
    ctx.arc(cx, cy, radius + 3.5, 0, Math.PI * 2);
    ctx.strokeStyle = ringGrad;
    ctx.lineWidth = 3;
    ctx.stroke();

    // Avatar clip
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.clip();
    if (img) {
        ctx.drawImage(img, cx - radius, cy - radius, radius * 2, radius * 2);
    } else {
        const fbGrad = ctx.createLinearGradient(cx - radius, cy - radius, cx + radius, cy + radius);
        fbGrad.addColorStop(0, "#1E293B");
        fbGrad.addColorStop(1, "#334155");
        ctx.fillStyle = fbGrad;
        ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);

        ctx.fillStyle = "#F8FAFC";
        ctx.font = `${Math.round(radius * 0.85)}px ${FONT_BOLD}`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(String(fallbackLetter || "?").charAt(0).toUpperCase(), cx, cy + 2);
        ctx.textAlign = "left";
        ctx.textBaseline = "alphabetic";
    }
    ctx.restore();

    if (showLiveDot) {
        const dx = cx + radius * 0.72;
        const dy = cy + radius * 0.72;
        ctx.beginPath();
        ctx.arc(dx, dy, Math.max(7, radius * 0.2), 0, Math.PI * 2);
        ctx.fillStyle = "#0F1219";
        ctx.fill();
        ctx.beginPath();
        ctx.arc(dx, dy, Math.max(4.8, radius * 0.14), 0, Math.PI * 2);
        ctx.fillStyle = "#10B981";
        ctx.fill();
    }
}

// Vektör ikonlar (Linux Render ortamında kutucuk/emoji hatasını önlemek için)
function drawChatIcon(ctx, x, y, color) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.lineJoin = "round";
    drawRoundedRect(ctx, x, y, 16, 12, 3);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x + 4, y + 12);
    ctx.lineTo(x + 3, y + 16);
    ctx.lineTo(x + 8, y + 12);
    ctx.stroke();
    ctx.restore();
}

function drawMicIcon(ctx, x, y, color) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.lineCap = "round";
    drawRoundedRect(ctx, x + 4.5, y, 7, 10, 3.5);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x + 8, y + 7, 5.5, 0, Math.PI, false);
    ctx.moveTo(x + 8, y + 12.5);
    ctx.lineTo(x + 8, y + 16);
    ctx.moveTo(x + 4.5, y + 16);
    ctx.lineTo(x + 11.5, y + 16);
    ctx.stroke();
    ctx.restore();
}

function drawShieldIcon(ctx, x, y, color) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(x + 8, y);
    ctx.lineTo(x + 15, y + 3);
    ctx.lineTo(x + 14.5, y + 9.5);
    ctx.quadraticCurveTo(x + 12.5, y + 14.2, x + 8, y + 16.5);
    ctx.quadraticCurveTo(x + 3.5, y + 14.2, x + 1.5, y + 9.5);
    ctx.lineTo(x + 1, y + 3);
    ctx.closePath();
    ctx.stroke();
    ctx.restore();
}

// ================= VERİ TOPLAYICILAR =================

async function getChatStats(guild, targetId) {
    const u = await ChatUser.findOne({ userId: targetId }).lean();
    const level = u?.level || 0;
    const xp = u?.xp || 0;
    const totalMsg = u?.totalMsg || 0;
    const isMaxed = level >= MAX_CHAT_LEVEL;

    let rank = null;
    let total = 0;
    if (u) {
        const [higher, count] = await Promise.all([
            ChatUser.countDocuments({
                $or: [
                    { level: { $gt: level } },
                    { level, xp: { $gt: xp } },
                    { level, xp, totalMsg: { $gt: totalMsg } }
                ]
            }),
            ChatUser.countDocuments()
        ]);
        rank = higher + 1;
        total = count;
    }

    const need = 100 + level * 200;
    const ratio = isMaxed ? 1.0 : Math.min(1, Math.max(0, xp / need));

    const currentRoleEntry = [...CHAT_LEVEL_ROLES].reverse().find(r => level >= r.level);
    const nextRoleEntry = CHAT_LEVEL_ROLES.find(r => level < r.level);

    return {
        doc: u,
        level,
        xp,
        need,
        ratio,
        totalMsg,
        isMaxed,
        rank,
        total,
        rankText: rank ? `#${rank} / ${total}` : "Sıra Dışı",
        currentRoleEntry,
        nextRoleEntry,
        currentRoleName: currentRoleEntry ? getRoleNameSafe(guild, currentRoleEntry.roleId[0]) : "Rol Yok",
        nextRoleName: nextRoleEntry ? `Lvl ${nextRoleEntry.level} • ${getRoleNameSafe(guild, nextRoleEntry.roleId[0])}` : "Zirve"
    };
}

async function getVoiceStats(targetId, member) {
    const [dbVoice, allVoice] = await Promise.all([
        VoiceUser.findOne({ userId: targetId }).lean(),
        VoiceUser.find().select("userId voiceMinutes -_id").lean()
    ]);

    const live = getLiveVoiceSessionMinutes(targetId);
    const totalMins = (dbVoice?.voiceMinutes || 0) + live.sessionMins;

    const totalsMap = new Map(allVoice.map(d => [d.userId, d.voiceMinutes || 0]));
    for (const [uid] of voiceJoinTimes.entries()) {
        const s = getLiveVoiceSessionMinutes(uid);
        totalsMap.set(uid, (totalsMap.get(uid) || 0) + s.sessionMins);
    }

    const sorted = [...totalsMap.entries()].filter(([, mins]) => mins > 0).sort((a, b) => b[1] - a[1]);
    const idx = sorted.findIndex(([uid]) => uid === targetId);
    const rank = idx !== -1 ? idx + 1 : null;

    const currentTier = [...VC_LEVELS].reverse().find(v => totalMins >= v.requiredMinutes) || { label: "Çaylak", requiredMinutes: 0, roleId: null };
    const nextTier = VC_LEVELS.find(v => totalMins < v.requiredMinutes);
    const isMaxed = !nextTier;

    let ratio = 1.0;
    let remainingMins = 0;
    if (nextTier) {
        const span = Math.max(1, nextTier.requiredMinutes - currentTier.requiredMinutes);
        ratio = Math.min(1, Math.max(0, (totalMins - currentTier.requiredMinutes) / span));
        remainingMins = Math.max(0, nextTier.requiredMinutes - totalMins);
    }

    const activeChannelId = member?.voice?.channelId || live.channelId;

    return {
        totalMins,
        rank,
        total: sorted.length,
        rankText: rank ? `#${rank} / ${sorted.length}` : "Sıra Dışı",
        currentTier,
        nextTier,
        isMaxed,
        ratio,
        remainingMins,
        isLive: Boolean(activeChannelId),
        activeChannelId
    };
}

function getTenureStats(guild, member, chatDoc) {
    const joinDate = member?.joinedAt || chatDoc?.joinedAt;
    const tenure = getMemberTenure(joinDate);
    if (!tenure) {
        return {
            hasData: false,
            months: 0,
            days: 0,
            joinDate: null,
            joinText: "Bilinmiyor",
            currentSure: null,
            nextSure: null,
            currentLabel: "Veri Yok",
            nextLabel: "—",
            ratio: 0,
            daysLeft: null,
            isMaxed: false
        };
    }

    const sortedAsc = [...SURE_ROLLER].sort((a, b) => a.months - b.months);
    const currentSure = [...sortedAsc].reverse().find(r => tenure.months >= r.months) || null;
    const nextSure = sortedAsc.find(r => tenure.months < r.months) || null;
    const isMaxed = !nextSure;

    let ratio = 1.0;
    let daysLeft = 0;
    if (nextSure) {
        const startDt = currentSure ? addMonthsClamped(tenure.joinDate, currentSure.months) : tenure.joinDate;
        const targetDt = addMonthsClamped(tenure.joinDate, nextSure.months);
        const totalSpan = Math.max(1, targetDt - startDt);
        ratio = Math.min(1, Math.max(0, (Date.now() - startDt) / totalSpan));
        daysLeft = Math.max(1, Math.ceil((targetDt - Date.now()) / (1000 * 60 * 60 * 24)));
    }

    return {
        hasData: true,
        months: tenure.months,
        days: tenure.days,
        joinDate: tenure.joinDate,
        joinText: formatDateTR(tenure.joinDate),
        currentSure,
        nextSure,
        currentLabel: currentSure ? `${currentSure.months} Ay Rolü` : "Yeni Üye",
        currentRoleName: currentSure ? getRoleNameSafe(guild, currentSure.roleId) : "1. ayda açılır",
        nextLabel: nextSure ? `${nextSure.months} Ay` : "Tüm Roller Tamam",
        ratio,
        daysLeft,
        isMaxed
    };
}

// ================= CANVAS KART OLUŞTURUCULAR =================

// 1) VIP Genel Profil Kartı (880x360) — Chat XP Bar: 130x7 (#5865F2 -> #38BDF8 | Level 100: #D4AF37 -> #FDE047)
async function renderProfileCanvas(guild, target, member, chat, voice, tenure) {
    const W = 880, H = 360;
    const canvas = createCanvas(W, H);
    const ctx = canvas.getContext("2d");

    const isAnyMax = chat.isMaxed || voice.isMaxed;
    drawCardBase(
        ctx, W, H,
        isAnyMax ? "rgba(212,175,55,0.18)" : "rgba(88,101,242,0.20)",
        voice.isLive ? "rgba(16,185,129,0.16)" : "rgba(139,92,246,0.16)"
    );

    const [avatarImg, guildImg] = await Promise.all([
        fetchCachedImage(target.displayAvatarURL({ extension: "png", size: 256, forceStatic: true })),
        fetchCachedImage(guild.iconURL({ extension: "png", size: 128, forceStatic: true }))
    ]);

    const displayName = member?.displayName || target.username;
    const ringA = isAnyMax ? VIP_COLORS.GOLD : VIP_COLORS.INDIGO;
    const ringB = isAnyMax ? VIP_COLORS.GOLD_BRIGHT : VIP_COLORS.CYAN;

    // Header
    drawAvatarCircle(ctx, avatarImg, 78, 72, 42, displayName, ringA, ringB, voice.isLive);

    ctx.fillStyle = isAnyMax ? VIP_COLORS.GOLD_BRIGHT : VIP_COLORS.CYAN;
    ctx.font = `11px ${FONT_BOLD}`;
    ctx.fillText("ARVEX  •  VIP PROFİL KARTI", 138, 48);

    ctx.fillStyle = "#F8FAFC";
    ctx.font = `27px ${FONT_BOLD}`;
    ctx.fillText(truncateText(ctx, displayName, 430), 138, 80);

    ctx.fillStyle = "#94A3B8";
    ctx.font = `14px ${FONT_REG}`;
    const userTag = truncateText(ctx, `@${target.username}`, 200);
    ctx.fillText(userTag, 138, 103);

    // Durum pili
    const tagWidth = ctx.measureText(userTag).width;
    const statusX = 138 + tagWidth + 12;
    if (voice.isLive) {
        drawPill(ctx, statusX, 88, 96, 22, "rgba(16,185,129,0.18)", "rgba(52,211,153,0.45)", "SESTE AKTİF", "#6EE7B7", 10);
    } else if (member) {
        drawPill(ctx, statusX, 88, 82, 22, "rgba(148,163,184,0.14)", "rgba(148,163,184,0.3)", "SUNUCUDA", "#CBD5E1", 10);
    }

    // Sağ üst sunucu kutusu
    drawGlassPanel(ctx, 622, 34, 226, 74, 14, "rgba(255,255,255,0.09)", "rgba(255,255,255,0.04)");
    drawAvatarCircle(ctx, guildImg, 654, 71, 20, guild.name, "rgba(255,255,255,0.22)", "rgba(255,255,255,0.08)", false);
    ctx.fillStyle = "#F1F5F9";
    ctx.font = `14px ${FONT_BOLD}`;
    ctx.fillText(truncateText(ctx, guild.name, 150), 686, 67);
    ctx.fillStyle = "#94A3B8";
    ctx.font = `11px ${FONT_REG}`;
    ctx.fillText(truncateText(ctx, getUserBadges(member), 150), 686, 86);

    // İnce ayırıcı
    ctx.fillStyle = "rgba(255,255,255,0.07)";
    ctx.fillRect(32, 128, W - 64, 1);

    // Alt 3 bento kartı: x=32, 310, 588 (w=260, h=192)
    const cy = 144, cw = 260, ch = 192;

    // --- KART 1: SOHBET (Chat XP Bar EXACT 130x7!) ---
    drawGlassPanel(ctx, 32, cy, cw, ch, 15, chat.isMaxed ? "rgba(212,175,55,0.35)" : "rgba(56,189,248,0.22)");
    drawChatIcon(ctx, 52, cy + 20, chat.isMaxed ? VIP_COLORS.GOLD_BRIGHT : VIP_COLORS.CYAN);
    ctx.fillStyle = chat.isMaxed ? VIP_COLORS.GOLD_BRIGHT : VIP_COLORS.CYAN;
    ctx.font = `12px ${FONT_BOLD}`;
    ctx.fillText("SOHBET", 76, cy + 33);
    drawPill(ctx, 198, cy + 16, 76, 22, "rgba(88,101,242,0.22)", "rgba(56,189,248,0.3)", chat.rank ? `#${chat.rank}/${chat.total}` : "Dışı", "#E0F2FE", 10);

    ctx.fillStyle = "#FFFFFF";
    ctx.font = `26px ${FONT_BOLD}`;
    ctx.fillText(chat.isMaxed ? "Seviye 100" : `Seviye ${chat.level}`, 52, cy + 78);
    if (chat.isMaxed) {
        drawPill(ctx, 206, cy + 59, 66, 22, "rgba(212,175,55,0.24)", "rgba(253,224,71,0.5)", "MAX", VIP_COLORS.GOLD_BRIGHT, 10);
    }

    ctx.fillStyle = "#94A3B8";
    ctx.font = `13px ${FONT_REG}`;
    ctx.fillText(`${chat.totalMsg.toLocaleString("tr-TR")} toplam mesaj`, 52, cy + 102);

    // Chat XP Bar: 130x7, yuvarlatılmış, elektrik mavisi #5865F2 -> #38BDF8 (Level 100: #D4AF37 -> #FDE047, fill=1.0)
    const chatBarStart = chat.isMaxed ? VIP_COLORS.GOLD : VIP_COLORS.INDIGO;
    const chatBarEnd = chat.isMaxed ? VIP_COLORS.GOLD_BRIGHT : VIP_COLORS.CYAN;
    drawGradientProgressBar(ctx, 52, cy + 124, 130, 7, chat.isMaxed ? 1.0 : chat.ratio, chatBarStart, chatBarEnd);

    ctx.fillStyle = chat.isMaxed ? VIP_COLORS.GOLD_BRIGHT : "#E2E8F0";
    ctx.font = `12px ${FONT_BOLD}`;
    ctx.fillText(`%${Math.round((chat.isMaxed ? 1.0 : chat.ratio) * 100)}`, 192, cy + 132);

    ctx.fillStyle = "#CBD5E1";
    ctx.font = `12px ${FONT_REG}`;
    ctx.fillText(
        chat.isMaxed
            ? "Maksimum seviyeye ulaşıldı"
            : `${chat.xp.toLocaleString("tr-TR")} / ${chat.need.toLocaleString("tr-TR")} XP`,
        52, cy + 156
    );
    ctx.fillStyle = "#64748B";
    ctx.font = `11px ${FONT_REG}`;
    ctx.fillText(truncateText(ctx, `Rol: ${chat.currentRoleName}`, 220), 52, cy + 175);

    // --- KART 2: SES ---
    drawGlassPanel(ctx, 310, cy, cw, ch, 15, voice.isMaxed ? "rgba(212,175,55,0.35)" : "rgba(192,132,252,0.22)");
    drawMicIcon(ctx, 330, cy + 19, voice.isMaxed ? VIP_COLORS.GOLD_BRIGHT : VIP_COLORS.VIOLET_LIGHT);
    ctx.fillStyle = voice.isMaxed ? VIP_COLORS.GOLD_BRIGHT : VIP_COLORS.VIOLET_LIGHT;
    ctx.font = `12px ${FONT_BOLD}`;
    ctx.fillText("SES", 354, cy + 33);
    drawPill(ctx, 476, cy + 16, 76, 22, "rgba(139,92,246,0.22)", "rgba(192,132,252,0.3)", voice.rank ? `#${voice.rank}/${voice.total}` : "Dışı", "#F3E8FF", 10);

    ctx.fillStyle = "#FFFFFF";
    ctx.font = `24px ${FONT_BOLD}`;
    ctx.fillText(truncateText(ctx, voice.currentTier.label, 190), 330, cy + 78);

    ctx.fillStyle = voice.isLive ? "#6EE7B7" : "#94A3B8";
    ctx.font = `13px ${FONT_REG}`;
    ctx.fillText(`${formatDuration(voice.totalMins)}${voice.isLive ? "  •  Seste" : ""}`, 330, cy + 102);

    const vBarStart = voice.isMaxed ? VIP_COLORS.GOLD : VIP_COLORS.VIOLET;
    const vBarEnd = voice.isMaxed ? VIP_COLORS.GOLD_BRIGHT : VIP_COLORS.VIOLET_LIGHT;
    drawGradientProgressBar(ctx, 330, cy + 124, 130, 7, voice.isMaxed ? 1.0 : voice.ratio, vBarStart, vBarEnd);

    ctx.fillStyle = voice.isMaxed ? VIP_COLORS.GOLD_BRIGHT : "#E2E8F0";
    ctx.font = `12px ${FONT_BOLD}`;
    ctx.fillText(`%${Math.round((voice.isMaxed ? 1.0 : voice.ratio) * 100)}`, 470, cy + 132);

    ctx.fillStyle = "#CBD5E1";
    ctx.font = `12px ${FONT_REG}`;
    ctx.fillText(
        voice.isMaxed
            ? "En yüksek ses rütbesi"
            : `Sonraki: ${voice.nextTier.label}`,
        330, cy + 156
    );
    ctx.fillStyle = "#64748B";
    ctx.font = `11px ${FONT_REG}`;
    ctx.fillText(
        voice.isMaxed
            ? "Tüm ses hedefleri tamamlandı"
            : `Hedefe ${formatDuration(voice.remainingMins)} kaldı`,
        330, cy + 175
    );

    // --- KART 3: SUNUCU KIDEMİ ---
    drawGlassPanel(ctx, 588, cy, cw, ch, 15, tenure.isMaxed ? "rgba(212,175,55,0.35)" : "rgba(52,211,153,0.22)");
    drawShieldIcon(ctx, 608, cy + 20, tenure.isMaxed ? VIP_COLORS.GOLD_BRIGHT : VIP_COLORS.EMERALD_LIGHT);
    ctx.fillStyle = tenure.isMaxed ? VIP_COLORS.GOLD_BRIGHT : VIP_COLORS.EMERALD_LIGHT;
    ctx.font = `12px ${FONT_BOLD}`;
    ctx.fillText("KIDEM", 632, cy + 33);
    drawPill(ctx, 754, cy + 16, 76, 22, "rgba(16,185,129,0.20)", "rgba(52,211,153,0.35)", tenure.hasData ? `${tenure.months} Ay` : "Yok", "#D1FAE5", 10);

    ctx.fillStyle = "#FFFFFF";
    ctx.font = `22px ${FONT_BOLD}`;
    ctx.fillText(truncateText(ctx, tenure.currentLabel, 215), 608, cy + 78);

    ctx.fillStyle = "#94A3B8";
    ctx.font = `13px ${FONT_REG}`;
    ctx.fillText(`Katılım: ${tenure.joinText}`, 608, cy + 102);

    const tBarStart = tenure.isMaxed ? VIP_COLORS.GOLD : VIP_COLORS.EMERALD;
    const tBarEnd = tenure.isMaxed ? VIP_COLORS.GOLD_BRIGHT : VIP_COLORS.EMERALD_LIGHT;
    drawGradientProgressBar(ctx, 608, cy + 124, 130, 7, tenure.hasData ? tenure.ratio : 0, tBarStart, tBarEnd);

    ctx.fillStyle = tenure.isMaxed ? VIP_COLORS.GOLD_BRIGHT : "#E2E8F0";
    ctx.font = `12px ${FONT_BOLD}`;
    ctx.fillText(`%${Math.round((tenure.hasData ? tenure.ratio : 0) * 100)}`, 748, cy + 132);

    ctx.fillStyle = "#CBD5E1";
    ctx.font = `12px ${FONT_REG}`;
    ctx.fillText(
        tenure.hasData
            ? (tenure.isMaxed ? "Tüm süre rolleri tamam" : `Sonraki: ${tenure.nextLabel}`)
            : "Katılım tarihi alınamadı",
        608, cy + 156
    );
    ctx.fillStyle = "#64748B";
    ctx.font = `11px ${FONT_REG}`;
    ctx.fillText(
        tenure.hasData
            ? (tenure.isMaxed ? `${tenure.months} ay ${tenure.days} gündür burada` : `${tenure.daysLeft} gün kaldı`)
            : "—",
        608, cy + 175
    );

    return canvas.encode("png");
}

// 2) Chat Rank Canvas Kartı (880x260)
async function renderChatRankCanvas(guild, target, member, chat, boostActive) {
    const W = 880, H = 260;
    const canvas = createCanvas(W, H);
    const ctx = canvas.getContext("2d");

    drawCardBase(
        ctx, W, H,
        chat.isMaxed ? "rgba(212,175,55,0.22)" : "rgba(88,101,242,0.22)",
        chat.isMaxed ? "rgba(253,224,71,0.12)" : "rgba(56,189,248,0.16)"
    );

    const avatarImg = await fetchCachedImage(target.displayAvatarURL({ extension: "png", size: 256, forceStatic: true }));
    const displayName = member?.displayName || target.username;

    const gradStart = chat.isMaxed ? VIP_COLORS.GOLD : VIP_COLORS.INDIGO;
    const gradEnd = chat.isMaxed ? VIP_COLORS.GOLD_BRIGHT : VIP_COLORS.CYAN;

    drawAvatarCircle(ctx, avatarImg, 92, 130, 52, displayName, gradStart, gradEnd, false);

    // Üst başlık ve rozetler
    ctx.fillStyle = gradEnd;
    ctx.font = `11px ${FONT_BOLD}`;
    ctx.fillText("ARVEX  •  CHAT SEVİYE KARTI", 172, 52);

    if (boostActive) {
        drawPill(ctx, 365, 36, 108, 22, "rgba(245,158,11,0.20)", "rgba(253,224,71,0.5)", "2X XP BOOST", "#FDE047", 10);
    }

    drawPill(ctx, 616, 36, 108, 26, "rgba(255,255,255,0.06)", "rgba(255,255,255,0.12)", `SIRA ${chat.rank ? "#" + chat.rank : "—"}`, "#F8FAFC", 11);
    drawPill(ctx, 732, 36, 114, 26, chat.isMaxed ? "rgba(212,175,55,0.25)" : "rgba(88,101,242,0.25)", chat.isMaxed ? "rgba(253,224,71,0.5)" : "rgba(56,189,248,0.45)", chat.isMaxed ? "MAX LVL 100" : `SEVİYE ${chat.level}`, chat.isMaxed ? VIP_COLORS.GOLD_BRIGHT : "#E0F2FE", 11);

    // İsim
    ctx.fillStyle = "#FFFFFF";
    ctx.font = `30px ${FONT_BOLD}`;
    ctx.fillText(truncateText(ctx, displayName, 440), 172, 96);

    ctx.fillStyle = "#94A3B8";
    ctx.font = `14px ${FONT_REG}`;
    ctx.fillText(truncateText(ctx, `@${target.username}  •  ${guild.name}`, 520), 172, 120);

    // XP Çubuğu (elektrik mavisi #5865F2 -> #38BDF8 | Level 100: #D4AF37 -> #FDE047, fill=1.0)
    drawGradientProgressBar(ctx, 172, 144, 674, 14, chat.isMaxed ? 1.0 : chat.ratio, gradStart, gradEnd);

    ctx.fillStyle = "#F1F5F9";
    ctx.font = `13px ${FONT_BOLD}`;
    ctx.fillText(
        chat.isMaxed
            ? "MAKSİMUM SEVİYE  •  %100"
            : `${chat.xp.toLocaleString("tr-TR")} / ${chat.need.toLocaleString("tr-TR")} XP  •  %${Math.round(chat.ratio * 100)}`,
        172, 180
    );

    ctx.textAlign = "right";
    ctx.fillStyle = "#94A3B8";
    ctx.font = `12px ${FONT_REG}`;
    ctx.fillText(
        chat.isMaxed ? "Tebrikler, zirvedesin!" : `Sonraki seviyeye ${(chat.need - chat.xp).toLocaleString("tr-TR")} XP`,
        846, 180
    );
    ctx.textAlign = "left";

    // Alt bilgi şeridi
    drawGlassPanel(ctx, 172, 196, 212, 38, 10);
    drawGlassPanel(ctx, 396, 196, 218, 38, 10);
    drawGlassPanel(ctx, 626, 196, 220, 38, 10);

    const cells = [
        { x: 186, label: "MESAJ", val: chat.totalMsg.toLocaleString("tr-TR"), maxW: 184 },
        { x: 410, label: "MEVCUT ROL", val: chat.currentRoleName, maxW: 192 },
        { x: 640, label: "SONRAKİ HEDEF", val: chat.nextRoleName, maxW: 194 }
    ];
    for (const c of cells) {
        ctx.fillStyle = "#64748B";
        ctx.font = `9px ${FONT_BOLD}`;
        ctx.fillText(c.label, c.x, 211);
        ctx.fillStyle = "#F8FAFC";
        ctx.font = `12px ${FONT_BOLD}`;
        ctx.fillText(truncateText(ctx, c.val, c.maxW), c.x, 227);
    }

    return canvas.encode("png");
}

// 3) Voice Rank Canvas Kartı (880x260)
async function renderVoiceRankCanvas(guild, target, member, voice) {
    const W = 880, H = 260;
    const canvas = createCanvas(W, H);
    const ctx = canvas.getContext("2d");

    drawCardBase(
        ctx, W, H,
        voice.isMaxed ? "rgba(212,175,55,0.22)" : "rgba(139,92,246,0.22)",
        voice.isLive ? "rgba(16,185,129,0.20)" : "rgba(192,132,252,0.14)"
    );

    const avatarImg = await fetchCachedImage(target.displayAvatarURL({ extension: "png", size: 256, forceStatic: true }));
    const displayName = member?.displayName || target.username;

    const gradStart = voice.isMaxed ? VIP_COLORS.GOLD : VIP_COLORS.VIOLET;
    const gradEnd = voice.isMaxed ? VIP_COLORS.GOLD_BRIGHT : VIP_COLORS.VIOLET_LIGHT;

    drawAvatarCircle(ctx, avatarImg, 92, 130, 52, displayName, gradStart, gradEnd, voice.isLive);

    ctx.fillStyle = gradEnd;
    ctx.font = `11px ${FONT_BOLD}`;
    ctx.fillText("ARVEX  •  SES SEVİYE KARTI", 172, 52);

    const activeChName = voice.activeChannelId
        ? guild.channels.cache.get(voice.activeChannelId)?.name || "Ses Kanalı"
        : null;
    if (activeChName) {
        drawPill(ctx, 358, 36, 170, 22, "rgba(16,185,129,0.20)", "rgba(52,211,153,0.45)", truncateText(ctx, `SESTE: ${activeChName}`, 152), "#6EE7B7", 10);
    }

    drawPill(ctx, 616, 36, 108, 26, "rgba(255,255,255,0.06)", "rgba(255,255,255,0.12)", `SIRA ${voice.rank ? "#" + voice.rank : "—"}`, "#F8FAFC", 11);
    drawPill(ctx, 732, 36, 114, 26, voice.isMaxed ? "rgba(212,175,55,0.25)" : "rgba(139,92,246,0.25)", voice.isMaxed ? "rgba(253,224,71,0.5)" : "rgba(192,132,252,0.45)", truncateText(ctx, voice.currentTier.label, 98), voice.isMaxed ? VIP_COLORS.GOLD_BRIGHT : "#F3E8FF", 11);

    ctx.fillStyle = "#FFFFFF";
    ctx.font = `30px ${FONT_BOLD}`;
    ctx.fillText(truncateText(ctx, displayName, 440), 172, 96);

    ctx.fillStyle = "#94A3B8";
    ctx.font = `14px ${FONT_REG}`;
    ctx.fillText(truncateText(ctx, `@${target.username}  •  ${guild.name}`, 520), 172, 120);

    drawGradientProgressBar(ctx, 172, 144, 674, 14, voice.isMaxed ? 1.0 : voice.ratio, gradStart, gradEnd);

    ctx.fillStyle = "#F1F5F9";
    ctx.font = `13px ${FONT_BOLD}`;
    ctx.fillText(
        voice.isMaxed
            ? "ZİRVE RÜTBE  •  %100"
            : `${formatDuration(voice.totalMins)}  •  %${Math.round(voice.ratio * 100)}`,
        172, 180
    );

    ctx.textAlign = "right";
    ctx.fillStyle = "#94A3B8";
    ctx.font = `12px ${FONT_REG}`;
    ctx.fillText(
        voice.isMaxed
            ? "En yüksek ses rütbesindesin!"
            : `${voice.nextTier.label} için ${formatDuration(voice.remainingMins)} kaldı`,
        846, 180
    );
    ctx.textAlign = "left";

    drawGlassPanel(ctx, 172, 196, 212, 38, 10);
    drawGlassPanel(ctx, 396, 196, 218, 38, 10);
    drawGlassPanel(ctx, 626, 196, 220, 38, 10);

    const cells = [
        { x: 186, label: "TOPLAM SÜRE", val: formatDuration(voice.totalMins), maxW: 184 },
        { x: 410, label: "MEVCUT RÜTBE", val: voice.currentTier.label, maxW: 192 },
        { x: 640, label: "SONRAKİ HEDEF", val: voice.isMaxed ? "Zirve (V.Legend)" : `${voice.nextTier.label} (${formatDuration(voice.nextTier.requiredMinutes)})`, maxW: 194 }
    ];
    for (const c of cells) {
        ctx.fillStyle = "#64748B";
        ctx.font = `9px ${FONT_BOLD}`;
        ctx.fillText(c.label, c.x, 211);
        ctx.fillStyle = "#F8FAFC";
        ctx.font = `12px ${FONT_BOLD}`;
        ctx.fillText(truncateText(ctx, c.val, c.maxW), c.x, 227);
    }

    return canvas.encode("png");
}

// 4) Liderlik Tablosu Canvas Kartı (880x700)
async function renderLeaderboardCanvas(guild, isVoice, page, totalPages, total, slice, resolvedUsers, viewerEntry, viewerRank) {
    const W = 880, H = 700;
    const canvas = createCanvas(W, H);
    const ctx = canvas.getContext("2d");

    drawCardBase(
        ctx, W, H,
        isVoice ? "rgba(139,92,246,0.18)" : "rgba(212,175,55,0.14)",
        isVoice ? "rgba(56,189,248,0.12)" : "rgba(88,101,242,0.18)"
    );

    const [guildImg, ...rowAvatars] = await Promise.all([
        fetchCachedImage(guild.iconURL({ extension: "png", size: 128, forceStatic: true })),
        ...resolvedUsers.map(u => fetchCachedImage(u.avatarUrl))
    ]);

    // Header
    drawAvatarCircle(ctx, guildImg, 58, 52, 24, guild.name, isVoice ? VIP_COLORS.VIOLET : VIP_COLORS.GOLD, isVoice ? VIP_COLORS.VIOLET_LIGHT : VIP_COLORS.GOLD_BRIGHT, false);

    ctx.fillStyle = isVoice ? VIP_COLORS.VIOLET_LIGHT : VIP_COLORS.CYAN;
    ctx.font = `11px ${FONT_BOLD}`;
    ctx.fillText(isVoice ? "SES LİDERLİK TABLOSU" : "CHAT LİDERLİK TABLOSU", 98, 44);

    ctx.fillStyle = "#FFFFFF";
    ctx.font = `22px ${FONT_BOLD}`;
    ctx.fillText(truncateText(ctx, guild.name, 480), 98, 70);

    drawPill(ctx, 646, 39, 104, 26, "rgba(255,255,255,0.06)", "rgba(255,255,255,0.12)", `SAYFA ${page + 1}/${totalPages}`, "#F1F5F9", 11);
    drawPill(ctx, 758, 39, 90, 26, isVoice ? "rgba(139,92,246,0.22)" : "rgba(88,101,242,0.22)", isVoice ? "rgba(192,132,252,0.35)" : "rgba(56,189,248,0.35)", `${total} ÜYE`, "#F8FAFC", 11);

    ctx.fillStyle = "rgba(255,255,255,0.08)";
    ctx.fillRect(32, 90, W - 64, 1);

    if (slice.length === 0) {
        ctx.fillStyle = "#94A3B8";
        ctx.font = `18px ${FONT_BOLD}`;
        ctx.textAlign = "center";
        ctx.fillText(
            isVoice ? "Henüz ses sıralamasına giren üye yok." : "Henüz chat sıralamasına giren üye yok.",
            W / 2, 340
        );
        ctx.textAlign = "left";
    } else {
        const startY = 104;
        const rowH = 48;
        const gap = 6;

        slice.forEach((entry, idx) => {
            const rank = page * PAGE_SIZE + idx + 1;
            const y = startY + idx * (rowH + gap);
            const info = resolvedUsers[idx];
            const isViewer = viewerEntry && entry.userId === viewerEntry.userId;

            let bgFill = "rgba(255,255,255,0.035)";
            let border = isViewer ? "rgba(56,189,248,0.65)" : "rgba(255,255,255,0.06)";
            let stripe = null;
            let badgeBg = "rgba(255,255,255,0.08)";
            let badgeText = "#CBD5E1";

            if (rank === 1) {
                bgFill = "rgba(212,175,55,0.14)";
                border = isViewer ? "rgba(253,224,71,0.85)" : "rgba(212,175,55,0.38)";
                stripe = VIP_COLORS.GOLD_BRIGHT;
                badgeBg = "rgba(212,175,55,0.32)";
                badgeText = VIP_COLORS.GOLD_BRIGHT;
            } else if (rank === 2) {
                bgFill = "rgba(203,213,225,0.09)";
                border = isViewer ? "rgba(56,189,248,0.7)" : "rgba(203,213,225,0.28)";
                stripe = "#CBD5E1";
                badgeBg = "rgba(203,213,225,0.22)";
                badgeText = "#F8FAFC";
            } else if (rank === 3) {
                bgFill = "rgba(217,119,6,0.12)";
                border = isViewer ? "rgba(56,189,248,0.7)" : "rgba(245,158,11,0.32)";
                stripe = "#F59E0B";
                badgeBg = "rgba(245,158,11,0.25)";
                badgeText = "#FCD34D";
            }

            drawGlassPanel(ctx, 32, y, W - 64, rowH, 12, border, bgFill);

            if (stripe) {
                ctx.save();
                drawRoundedRect(ctx, 32, y, W - 64, rowH, 12);
                ctx.clip();
                ctx.fillStyle = stripe;
                ctx.fillRect(32, y, 4, rowH);
                ctx.restore();
            }

            // Sıra rozeti
            ctx.beginPath();
            ctx.arc(60, y + rowH / 2, 14, 0, Math.PI * 2);
            ctx.fillStyle = badgeBg;
            ctx.fill();
            ctx.fillStyle = badgeText;
            ctx.font = `12px ${FONT_BOLD}`;
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillText(rank <= 9 ? `#${rank}` : `${rank}`, 60, y + rowH / 2 + 0.5);
            ctx.textAlign = "left";
            ctx.textBaseline = "alphabetic";

            // Mini avatar
            drawAvatarCircle(
                ctx, rowAvatars[idx], 102, y + rowH / 2, 15, info.displayName,
                stripe || (isVoice ? "rgba(139,92,246,0.5)" : "rgba(88,101,242,0.5)"),
                stripe || (isVoice ? "rgba(192,132,252,0.4)" : "rgba(56,189,248,0.4)"),
                isVoice && entry.isLive
            );

            // Kullanıcı adı
            ctx.fillStyle = info.inGuild ? "#F8FAFC" : "#94A3B8";
            ctx.font = `15px ${FONT_BOLD}`;
            const maxNameW = 290;
            const drawnName = truncateText(ctx, info.displayName, maxNameW);
            ctx.fillText(drawnName, 132, y + 29);

            const nameEnd = 132 + ctx.measureText(drawnName).width + 10;
            if (!isVoice && entry.level >= MAX_CHAT_LEVEL) {
                drawPill(ctx, nameEnd, y + 15, 42, 18, "rgba(212,175,55,0.28)", "rgba(253,224,71,0.5)", "MAX", VIP_COLORS.GOLD_BRIGHT, 9);
            } else if (isVoice && entry.isLive) {
                drawPill(ctx, nameEnd, y + 15, 48, 18, "rgba(16,185,129,0.22)", "rgba(52,211,153,0.45)", "SESTE", "#6EE7B7", 9);
            }

            // Sağ metrikler
            if (!isVoice) {
                const isMaxed = entry.level >= MAX_CHAT_LEVEL;
                const need = 100 + entry.level * 200;
                const ratio = isMaxed ? 1.0 : Math.min(1, Math.max(0, (entry.xp || 0) / need));

                drawPill(ctx, 492, y + 13, 66, 22, isMaxed ? "rgba(212,175,55,0.25)" : "rgba(88,101,242,0.24)", isMaxed ? "rgba(253,224,71,0.45)" : "rgba(56,189,248,0.35)", `Lvl ${entry.level}`, isMaxed ? VIP_COLORS.GOLD_BRIGHT : "#E0F2FE", 10);

                ctx.textAlign = "right";
                ctx.fillStyle = "#CBD5E1";
                ctx.font = `12px ${FONT_REG}`;
                ctx.fillText(`${(entry.totalMsg || 0).toLocaleString("tr-TR")} msj`, 638, y + 28);

                ctx.fillStyle = "#94A3B8";
                ctx.font = `11px ${FONT_REG}`;
                ctx.fillText(isMaxed ? "MAX XP" : `${(entry.xp || 0).toLocaleString("tr-TR")} XP`, 718, y + 28);
                ctx.textAlign = "left";

                drawGradientProgressBar(
                    ctx, 732, y + 21, 98, 6, ratio,
                    isMaxed ? VIP_COLORS.GOLD : VIP_COLORS.INDIGO,
                    isMaxed ? VIP_COLORS.GOLD_BRIGHT : VIP_COLORS.CYAN
                );
            } else {
                const tier = [...VC_LEVELS].reverse().find(v => entry.totalMins >= v.requiredMinutes) || { label: "Çaylak", requiredMinutes: 0 };
                const nextTier = VC_LEVELS.find(v => entry.totalMins < v.requiredMinutes);
                const isMaxed = !nextTier;
                const ratio = isMaxed
                    ? 1.0
                    : Math.min(1, Math.max(0, (entry.totalMins - tier.requiredMinutes) / Math.max(1, nextTier.requiredMinutes - tier.requiredMinutes)));

                drawPill(ctx, 492, y + 13, 94, 22, isMaxed ? "rgba(212,175,55,0.25)" : "rgba(139,92,246,0.24)", isMaxed ? "rgba(253,224,71,0.45)" : "rgba(192,132,252,0.35)", truncateText(ctx, tier.label, 82), isMaxed ? VIP_COLORS.GOLD_BRIGHT : "#F3E8FF", 10);

                ctx.textAlign = "right";
                ctx.fillStyle = "#F1F5F9";
                ctx.font = `13px ${FONT_BOLD}`;
                ctx.fillText(formatDuration(entry.totalMins), 716, y + 28);
                ctx.textAlign = "left";

                drawGradientProgressBar(
                    ctx, 732, y + 21, 98, 6, ratio,
                    isMaxed ? VIP_COLORS.GOLD : VIP_COLORS.VIOLET,
                    isMaxed ? VIP_COLORS.GOLD_BRIGHT : VIP_COLORS.VIOLET_LIGHT
                );
            }
        });
    }

    // Alt "Senin Sıralaman" şeridi
    drawGlassPanel(ctx, 32, 646, W - 64, 38, 11, isVoice ? "rgba(192,132,252,0.24)" : "rgba(56,189,248,0.24)", "rgba(255,255,255,0.05)");
    ctx.fillStyle = isVoice ? VIP_COLORS.VIOLET_LIGHT : VIP_COLORS.CYAN;
    ctx.font = `12px ${FONT_BOLD}`;
    ctx.fillText("SENİN SIRAN", 50, 670);

    let viewerSummary = isVoice ? "Henüz ses kaydın yok." : "Henüz sohbet kaydın yok.";
    if (viewerEntry && viewerRank) {
        if (!isVoice) {
            viewerSummary = `#${viewerRank} / ${total}   •   Lvl ${viewerEntry.level}   •   ${(viewerEntry.totalMsg || 0).toLocaleString("tr-TR")} msj   •   ${(viewerEntry.xp || 0).toLocaleString("tr-TR")} XP`;
        } else {
            const myTier = [...VC_LEVELS].reverse().find(v => viewerEntry.totalMins >= v.requiredMinutes) || { label: "Çaylak" };
            viewerSummary = `#${viewerRank} / ${total}   •   ${myTier.label}   •   ${formatDuration(viewerEntry.totalMins)}${viewerEntry.isLive ? "   •   Seste" : ""}`;
        }
    }
    ctx.fillStyle = "#F8FAFC";
    ctx.font = `12px ${FONT_REG}`;
    ctx.fillText(viewerSummary, 148, 670);

    ctx.textAlign = "right";
    ctx.fillStyle = "#64748B";
    ctx.font = `11px ${FONT_REG}`;
    ctx.fillText(isVoice ? "Canlı ses dahil" : "Anlık güncellenir", W - 50, 670);
    ctx.textAlign = "left";

    return canvas.encode("png");
}

// ================= COMPONENTS V2 MENÜ OLUŞTURUCULAR =================

function buildProfileButtons(activeTab, disabled = false) {
    return new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId("pf_genel")
            .setLabel("Genel")
            .setEmoji("📊")
            .setStyle(activeTab === "genel" ? ButtonStyle.Primary : ButtonStyle.Secondary)
            .setDisabled(disabled),
        new ButtonBuilder()
            .setCustomId("pf_chat")
            .setLabel("Chat")
            .setEmoji("💬")
            .setStyle(activeTab === "chat" ? ButtonStyle.Primary : ButtonStyle.Secondary)
            .setDisabled(disabled),
        new ButtonBuilder()
            .setCustomId("pf_voice")
            .setLabel("Ses")
            .setEmoji("🎙️")
            .setStyle(activeTab === "voice" ? ButtonStyle.Primary : ButtonStyle.Secondary)
            .setDisabled(disabled),
        new ButtonBuilder()
            .setCustomId("pf_lb")
            .setLabel("Sıralama")
            .setEmoji("🏆")
            .setStyle(ButtonStyle.Success)
            .setDisabled(disabled)
    );
}

function buildLeaderboardButtons(isVoice, page, totalPages, disabled = false) {
    return new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId("lb_prev")
            .setEmoji("◀️")
            .setStyle(ButtonStyle.Secondary)
            .setDisabled(disabled || page === 0),
        new ButtonBuilder()
            .setCustomId("lb_next")
            .setEmoji("▶️")
            .setStyle(ButtonStyle.Secondary)
            .setDisabled(disabled || page >= totalPages - 1),
        new ButtonBuilder()
            .setCustomId("lb_chat")
            .setLabel("Chat")
            .setEmoji("💬")
            .setStyle(isVoice ? ButtonStyle.Secondary : ButtonStyle.Primary)
            .setDisabled(disabled),
        new ButtonBuilder()
            .setCustomId("lb_voice")
            .setLabel("Ses")
            .setEmoji("🎙️")
            .setStyle(isVoice ? ButtonStyle.Primary : ButtonStyle.Secondary)
            .setDisabled(disabled),
        new ButtonBuilder()
            .setCustomId("lb_me")
            .setLabel("Kartım")
            .setEmoji("👤")
            .setStyle(ButtonStyle.Success)
            .setDisabled(disabled)
    );
}

function buildRolesButtons(activeTab, disabled = false) {
    return new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId("rt_chat")
            .setLabel("Chat Rolleri")
            .setEmoji("💬")
            .setStyle(activeTab === "chat" ? ButtonStyle.Primary : ButtonStyle.Secondary)
            .setDisabled(disabled),
        new ButtonBuilder()
            .setCustomId("rt_voice")
            .setLabel("Ses Rütbeleri")
            .setEmoji("🎙️")
            .setStyle(activeTab === "voice" ? ButtonStyle.Primary : ButtonStyle.Secondary)
            .setDisabled(disabled),
        new ButtonBuilder()
            .setCustomId("rt_sure")
            .setLabel("Süre Rolleri")
            .setEmoji("📅")
            .setStyle(activeTab === "sure" ? ButtonStyle.Primary : ButtonStyle.Secondary)
            .setDisabled(disabled)
    );
}

// 1) Profil / Rank / Voice V2 Payload Builder
async function buildPersonalPayload(guild, target, member, tab, channelId = null, withButtons = true, disabled = false, existingFileName = null) {
    let pngBuffer = null;
    let fileName = existingFileName || `arvex-${tab}-${target.id}-${Date.now()}.png`;
    let headerTitle = "";
    let subLine = "";
    let accent = ACCENT.INDIGO;

    const [chat, voice] = await Promise.all([
        getChatStats(guild, target.id),
        getVoiceStats(target.id, member)
    ]);

    if (tab === "chat") {
        const boostActive = Boolean(channelId && activeChatBoostKanal === channelId);
        accent = chat.isMaxed ? ACCENT.GOLD : ACCENT.INDIGO;
        headerTitle = `### 💬 ${escapeMd(member?.displayName || target.username)} • Chat Kartı`;
        subLine = `${chat.currentRoleEntry ? `Mevcut Rol: <@&${chat.currentRoleEntry.roleId[0]}>` : "Mevcut Rol: `Rol Yok`"}${chat.nextRoleEntry ? ` • Sonraki: **Lvl ${chat.nextRoleEntry.level}** (<@&${chat.nextRoleEntry.roleId[0]}>)` : " • 👑 **MAX Seviye**"}${boostActive ? "\n🔥 Bu kanalda **2x Chat XP** aktif!" : ""}`;
        if (!existingFileName) {
            pngBuffer = await renderChatRankCanvas(guild, target, member, chat, boostActive);
        }
    } else if (tab === "voice") {
        accent = voice.isMaxed ? ACCENT.GOLD : (voice.isLive ? ACCENT.EMERALD : ACCENT.VIOLET);
        headerTitle = `### 🎙️ ${escapeMd(member?.displayName || target.username)} • Ses Kartı`;
        subLine = `${voice.currentTier.roleId ? `Rütbe: <@&${voice.currentTier.roleId}>` : `Rütbe: \`${voice.currentTier.label}\``}${voice.nextTier ? ` • Sonraki: <@&${voice.nextTier.roleId}> (**${formatDuration(voice.remainingMins)}** kaldı)` : " • 👑 **Zirve**"}\n${voice.activeChannelId ? `🟢 Seste: <#${voice.activeChannelId}>` : "⚫ Şu an seste değil"}`;
        if (!existingFileName) {
            pngBuffer = await renderVoiceRankCanvas(guild, target, member, voice);
        }
    } else {
        const tenure = getTenureStats(guild, member, chat.doc);
        accent = (chat.isMaxed || voice.isMaxed) ? ACCENT.GOLD : (voice.isLive ? ACCENT.EMERALD : ACCENT.INDIGO);
        headerTitle = `### 👑 ${escapeMd(member?.displayName || target.username)} • VIP Profil`;
        const tenureLine = tenure.hasData
            ? `📅 Katılım: <t:${Math.floor(tenure.joinDate.getTime() / 1000)}:R> • ${tenure.currentSure ? `<@&${tenure.currentSure.roleId}>` : "`Süre rolü 1. ayda açılır`"}${tenure.nextSure ? ` • Sıradaki: **${tenure.nextSure.months} Ay** (<@&${tenure.nextSure.roleId}>)` : ""}`
            : "📅 Kıdem bilgisi bulunamadı.";
        subLine = tenureLine;
        if (!existingFileName) {
            pngBuffer = await renderProfileCanvas(guild, target, member, chat, voice, tenure);
        }
    }

    const container = makeContainer(accent)
        .addTextDisplayComponents(new TextDisplayBuilder().setContent(`${headerTitle}\n${subLine}`))
        .addMediaGalleryComponents(
            new MediaGalleryBuilder().addItems(
                new MediaGalleryItemBuilder({
                    media: { url: `attachment://${fileName}` },
                    description: `${member?.displayName || target.username} istatistik kartı`
                })
            )
        )
        .addSeparatorComponents(makeSep(SeparatorSpacingSize.Small, true))
        .addTextDisplayComponents(new TextDisplayBuilder().setContent(`-# Sıralama: \`.csıralama\` • \`.vsıralama\` • Roller: \`.rütbeler\``));

    if (withButtons) {
        container.addActionRowComponents(buildProfileButtons(tab, disabled));
    }

    const payload = {
        components: [container],
        allowedMentions: { parse: [] }
    };

    if (pngBuffer) {
        payload.files = [new AttachmentBuilder(pngBuffer, { name: fileName })];
    }

    return { payload, fileName, tab };
}

// 2) Liderlik Tablosu V2 Payload Builder
async function buildLeaderboardPayload(guild, mode, requestedPage, viewerId, withButtons = true, disabled = false, existingMeta = null) {
    const isVoice = mode === "voice";
    let entries = [];

    if (!isVoice) {
        entries = await ChatUser.find()
            .select("userId level xp totalMsg -_id")
            .sort({ level: -1, xp: -1, totalMsg: -1 })
            .lean();
    } else {
        const docs = await VoiceUser.find().select("userId voiceMinutes -_id").lean();
        const totalsMap = new Map();
        for (const d of docs) {
            totalsMap.set(d.userId, { userId: d.userId, totalMins: d.voiceMinutes || 0, isLive: false });
        }
        for (const [uid] of voiceJoinTimes.entries()) {
            const live = getLiveVoiceSessionMinutes(uid);
            const prev = totalsMap.get(uid) || { userId: uid, totalMins: 0, isLive: false };
            prev.totalMins += live.sessionMins;
            prev.isLive = true;
            totalsMap.set(uid, prev);
        }
        entries = [...totalsMap.values()]
            .filter(e => e.totalMins > 0)
            .sort((a, b) => b.totalMins - a.totalMins || a.userId.localeCompare(b.userId));
    }

    const total = entries.length;
    const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
    const page = Math.max(0, Math.min(requestedPage, totalPages - 1));
    const slice = entries.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);
    const viewerIndex = entries.findIndex(e => e.userId === viewerId);
    const viewerEntry = viewerIndex !== -1 ? entries[viewerIndex] : null;
    const viewerRank = viewerIndex !== -1 ? viewerIndex + 1 : null;

    const fileName = existingMeta?.fileName || `arvex-lb-${mode}-p${page + 1}-${Date.now()}.png`;
    let pngBuffer = null;

    if (!existingMeta) {
        const resolved = await Promise.all(slice.map(e => resolveUserInfo(guild, e.userId)));
        pngBuffer = await renderLeaderboardCanvas(guild, isVoice, page, totalPages, total, slice, resolved, viewerEntry, viewerRank);
    }

    const container = makeContainer(isVoice ? ACCENT.VIOLET : ACCENT.GOLD)
        .addTextDisplayComponents(
            new TextDisplayBuilder().setContent(
                `### ${isVoice ? "🎙️ Ses Liderlik Tablosu" : "💬 Chat Liderlik Tablosu"} • ${escapeMd(guild.name)}\n-# Sayfa **${page + 1}/${totalPages}** • Toplam **${total}** üye • ${isVoice ? "Canlı ses dahil" : "Anlık güncellenir"}`
            )
        )
        .addMediaGalleryComponents(
            new MediaGalleryBuilder().addItems(
                new MediaGalleryItemBuilder({
                    media: { url: `attachment://${fileName}` },
                    description: `${isVoice ? "Ses" : "Chat"} liderlik tablosu sayfa ${page + 1}`
                })
            )
        )
        .addSeparatorComponents(makeSep(SeparatorSpacingSize.Small, true))
        .addTextDisplayComponents(
            new TextDisplayBuilder().setContent(
                `-# Kişisel kartların: \`.profil\` • \`.rank\` • \`.vc\` • Rol listesi: \`.rütbeler\``
            )
        );

    if (withButtons) {
        container.addActionRowComponents(buildLeaderboardButtons(isVoice, page, totalPages, disabled));
    }

    const payload = {
        components: [container],
        allowedMentions: { parse: [] }
    };

    if (pngBuffer) {
        payload.files = [new AttachmentBuilder(pngBuffer, { name: fileName })];
    }

    return { payload, fileName, page, totalPages, mode };
}

// 3) .rütbeler İnteraktif Components V2 Menüsü
function buildRolesPayload(guild, activeTab = "chat", disabled = false) {
    let title = "";
    let listText = "";
    let accent = ACCENT.INDIGO;

    if (activeTab === "voice") {
        accent = ACCENT.VIOLET;
        title = "🎙️ Ses Rütbe Yol Haritası";
        listText = VC_LEVELS.map(v => `• **${v.label}** — \`${formatDuration(v.requiredMinutes)}\` → <@&${v.roleId}>`).join("\n");
    } else if (activeTab === "sure") {
        accent = ACCENT.EMERALD;
        title = "📅 Sunucu Kıdem (Süre) Rolleri";
        listText = [...SURE_ROLLER]
            .sort((a, b) => a.months - b.months)
            .map(r => `• **${r.months} Ay** → <@&${r.roleId}>`).join("\n");
    } else {
        accent = ACCENT.INDIGO;
        title = "💬 Chat Seviye Rolleri";
        listText = CHAT_LEVEL_ROLES.map(r => {
            const roleMentions = r.roleId.map(id => `<@&${id}>`).join(" + ");
            return `• **Lvl ${r.level}** (\`${(100 + r.level * 200).toLocaleString("tr-TR")} XP/sv\`) → ${roleMentions}`;
        }).join("\n");
    }

    const container = makeContainer(accent)
        .addTextDisplayComponents(new TextDisplayBuilder().setContent(`### ${title}\n-# ${escapeMd(guild.name)} • Ödül ve rütbe gereksinimleri`))
        .addSeparatorComponents(makeSep(SeparatorSpacingSize.Small, true))
        .addTextDisplayComponents(new TextDisplayBuilder().setContent(listText))
        .addSeparatorComponents(makeSep(SeparatorSpacingSize.Small, true))
        .addTextDisplayComponents(new TextDisplayBuilder().setContent("-# Kendi ilerlemeni görmek için `.profil`, `.rank` veya `.vc` yazabilirsin."))
        .addActionRowComponents(buildRolesButtons(activeTab, disabled));

    return {
        components: [container],
        allowedMentions: { parse: [] }
    };
}

// Kişisel kartlarda ortak interaktif menü açıcı
async function sendPersonalMenu(msg, target, member, initialTab) {
    let currentTab = initialTab;
    let lastFileName = null;

    const initial = await buildPersonalPayload(msg.guild, target, member, currentTab, msg.channel.id, true, false);
    lastFileName = initial.fileName;

    const sent = await msg.reply({
        ...initial.payload,
        flags: MessageFlags.IsComponentsV2
    });

    const collector = sent.createMessageComponentCollector({
        componentType: ComponentType.Button,
        time: CONF.MENU_TIMEOUT
    });

    collector.on("collect", async (i) => {
        try {
            if (i.customId === "pf_lb") {
                await i.deferReply({ flags: MessageFlags.Ephemeral });
                const lbMode = currentTab === "chat" ? "chat" : "voice";
                const lb = await buildLeaderboardPayload(msg.guild, lbMode, 0, i.user.id, false);
                return i.editReply({ ...lb.payload, flags: MessageFlags.IsComponentsV2 });
            }

            if (i.user.id !== msg.author.id) {
                return i.reply({
                    ...buildV2NoticePayload(
                        "🔒 Menü Kilitli",
                        "Bu menüyü sadece komutu kullanan kişi değiştirebilir. Kendi kartın için `.profil` yazabilirsin.",
                        ACCENT.DARK
                    ),
                    flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral
                });
            }

            const tabMap = { pf_genel: "genel", pf_chat: "chat", pf_voice: "voice" };
            const nextTab = tabMap[i.customId];
            if (!nextTab) return;

            currentTab = nextTab;
            await i.deferUpdate();
            const view = await buildPersonalPayload(msg.guild, target, member, currentTab, msg.channel.id, true, false);
            lastFileName = view.fileName;
            await i.editReply({
                ...view.payload,
                attachments: []
            });
        } catch (err) {
            console.error("[PROFİL MENÜ] Etkileşim hatası:", err.message);
        }
    });

    collector.on("end", async () => {
        try {
            const disabledView = await buildPersonalPayload(
                msg.guild, target, member, currentTab, msg.channel.id, true, true, lastFileName
            );
            await sent.edit(disabledView.payload);
        } catch {}
    });
}

// ================= EVENT HANDLERS =================

// --- 1. READY ---
client.once("clientReady", async () => {
    console.log(`🔥 ${client.user.tag} TÜM SİSTEMLERİYLE AKTİF!`);

    client.guilds.cache.forEach(guild => {
        guild.voiceStates.cache.forEach(state => {
            if (state.channelId && state.member && !state.member.user.bot) {
                if (!voiceJoinTimes.has(state.id)) {
                    voiceJoinTimes.set(state.id, { time: Date.now(), channelId: state.channelId });
                }
            }
        });
    });

    setTimeout(async () => {
        for (const guild of client.guilds.cache.values()) {
            await runSureRolleriSweep(guild);
        }
    }, 5000);

    setInterval(async () => {
        for (const guild of client.guilds.cache.values()) {
            await runSureRolleriSweep(guild);
        }
    }, CONF.SURE_SWEEP_INTERVAL);

    setInterval(async () => {
        for (const [userId] of [...voiceJoinTimes.entries()]) {
            let found = false;
            for (const guild of client.guilds.cache.values()) {
                const member = guild.members.cache.get(userId)
                    || await guild.members.fetch(userId).catch(() => null);
                if (member && member.voice?.channel) {
                    found = true;
                    await handleVoiceData(userId, member, true).catch(() => {});
                    break;
                }
            }
            if (!found) voiceJoinTimes.delete(userId);
        }
    }, 5 * 60 * 1000);
});

// --- 2. GUILD MEMBER ADD (Components V2 Karşılama) ---
client.on("guildMemberAdd", async member => {
    if (member.user.bot) return;
    await ChatUser.findOneAndUpdate(
        { userId: member.id },
        { joinedAt: member.joinedAt || new Date() },
        { upsert: true }
    );

    try {
        await member.setNickname("Kayıtsız | ??").catch(() => {});
        await member.roles.add(CONF.ROLE_UNREGISTERED).catch(() => {});
        const channel = member.guild.channels.cache.get(CONF.LOG_KANAL_WELCOME);
        if (channel) {
            const avatarUrl = member.user.displayAvatarURL({ extension: "png", size: 256 });
            const welcomeContainer = makeContainer(ACCENT.INDIGO)
                .addSectionComponents(
                    new SectionBuilder()
                        .addTextDisplayComponents(
                            new TextDisplayBuilder().setContent(
                                `### 🏰 Sunucumuza Hoş Geldin!\nMerhaba ${member}, seninle birlikte **${member.guild.memberCount}** kişiyiz!`
                            ),
                            new TextDisplayBuilder().setContent(
                                `> Kayıt olmak için **isim** ve **yaş** yazınız.\n> Yetkili Ekip: <@&${CONF.ROLE_YETKILI}>`
                            )
                        )
                        .setThumbnailAccessory(new ThumbnailBuilder({ media: { url: avatarUrl } }))
                )
                .addSeparatorComponents(makeSep(SeparatorSpacingSize.Small, true))
                .addTextDisplayComponents(
                    new TextDisplayBuilder().setContent(
                        `-# Hesap Oluşturma: <t:${Math.floor(member.user.createdTimestamp / 1000)}:R> • ${escapeMd(member.guild.name)}`
                    )
                );

            channel.send({
                components: [welcomeContainer],
                flags: MessageFlags.IsComponentsV2,
                allowedMentions: { users: [member.id], roles: [CONF.ROLE_YETKILI] }
            }).catch(() => {});
        }
    } catch (e) { console.error(e); }
});

// --- 3. VOICE STATE UPDATE ---
client.on("voiceStateUpdate", async (oldState, newState) => {
    const member = newState.member || oldState.member;
    if (member?.user?.bot) return;
    const userId = newState.id;

    if (!oldState.channelId && newState.channelId) {
        voiceJoinTimes.set(userId, { time: Date.now(), channelId: newState.channelId });
    } else if (oldState.channelId && !newState.channelId) {
        if (voiceJoinTimes.has(userId)) {
            await handleVoiceData(userId, oldState.member, false);
            voiceJoinTimes.delete(userId);
        }
    } else if (oldState.channelId && newState.channelId && oldState.channelId !== newState.channelId) {
        if (voiceJoinTimes.has(userId)) {
            await handleVoiceData(userId, oldState.member, false);
        }
        voiceJoinTimes.set(userId, { time: Date.now(), channelId: newState.channelId });
    }
});

// --- 4. MESSAGE CREATE ---
client.on("messageCreate", async (msg) => {
    if (msg.author.bot || !msg.guild) return;

    const isYonetici = msg.member.permissions.has(PermissionsBitField.Flags.Administrator) ||
        msg.member.roles.cache.has(CONF.ROLE_YETKILI) ||
        msg.author.id === OZEL_SAHIP_ID;

    let user = await ChatUser.findOne({ userId: msg.author.id });
    if (!user) user = await ChatUser.create({ userId: msg.author.id, joinedAt: msg.member?.joinedAt });

    if (!user.joinedAt && msg.member?.joinedAt) {
        user.joinedAt = msg.member.joinedAt;
    }

    const lastSureCheck = sureCheckCooldowns.get(msg.author.id) || 0;
    if (Date.now() - lastSureCheck > CONF.SURE_USER_COOLDOWN) {
        sureCheckCooldowns.set(msg.author.id, Date.now());
        checkSureRolleri(msg.member, user.joinedAt).catch(() => {});
    }

    // [B] XP SİSTEMİ
    if (!xpCooldowns.has(msg.author.id)) {
        user.totalMsg++;
        let xpEkle = Math.floor(Math.random() * 10) + 15;

        if (activeChatBoostKanal === msg.channel.id) {
            xpEkle *= 2;
        }

        user.xp += xpEkle;
        let gerekenXP = 100 + (user.level * 200);

        while (user.xp >= gerekenXP && user.level < MAX_CHAT_LEVEL) {
            user.xp -= gerekenXP;
            user.level++;
            gerekenXP = 100 + (user.level * 200);

            const levelRolData = CHAT_LEVEL_ROLES.find(r => r.level === user.level);
            if (levelRolData) {
                const silinecekRoller = CHAT_LEVEL_ROLES.flatMap(r => r.roleId);
                await msg.member.roles.add(levelRolData.roleId).catch(() => {});
                const kaldirilacak = silinecekRoller.filter(id => !levelRolData.roleId.includes(id) && msg.member.roles.cache.has(id));
                if (kaldirilacak.length > 0) {
                    await msg.member.roles.remove(kaldirilacak).catch(() => {});
                }

                if (user.level >= 10 && !msg.member.roles.cache.has(CONF.ROLE_MEMBER)) {
                    await msg.member.roles.add(CONF.ROLE_MEMBER).catch(() => {});
                }
            }

            const levelLogKanal = client.channels.cache.get(CONF.LOG_KANAL_CHAT_LEVEL);
            if (levelLogKanal) {
                const isMaxed = user.level >= MAX_CHAT_LEVEL;
                const lvlContainer = makeNoticeContainer(
                    isMaxed ? "👑 Maksimum Chat Seviyesi!" : "🎉 Seviye Atladın!",
                    `<@${msg.author.id}> **${user.level}. Seviye** oldu!${levelRolData ? `\n🎁 Yeni rol: ${levelRolData.roleId.map(id => `<@&${id}>`).join(", ")}` : ""}`,
                    isMaxed ? ACCENT.GOLD : ACCENT.CYAN,
                    `Toplam Mesaj: ${user.totalMsg.toLocaleString("tr-TR")}`
                );
                levelLogKanal.send({
                    components: [lvlContainer],
                    flags: MessageFlags.IsComponentsV2,
                    allowedMentions: { users: [msg.author.id], roles: [] }
                }).catch(() => {});
            }
        }

        await user.save();

        xpCooldowns.add(msg.author.id);
        setTimeout(() => xpCooldowns.delete(msg.author.id), CONF.CHAT_COOLDOWN);
    }

    // [C] KOMUT YÖNETİCİSİ
    if (!msg.content.startsWith(PREFIX)) return;

    const args = msg.content.slice(PREFIX.length).trim().split(/\s+/);
    const rawCmd = args.shift();
    if (!rawCmd) return;
    const cmd = rawCmd.toLocaleLowerCase("tr-TR");

    // KANAL KISITLAMASI
    const commandChannelRestrictions = {
        "vc": "1433201217563267214",
        "rank": "1433201217563267214",
        "vsıralama": "1433201217563267214",
        "vsiralama": "1433201217563267214",
        "csıralama": "1433201217563267214",
        "csiralama": "1433201217563267214",
        "profil": "1433201217563267214",
        "stats": "1433201217563267214",
        "rütbeler": "1433201217563267214",
        "rutbeler": "1433201217563267214",
        "kayıt": "1411088828055294069",
    };

    const allowedChannelId = commandChannelRestrictions[cmd];
    if (allowedChannelId && msg.channel.id !== allowedChannelId) {
        return msg.reply(
            buildV2NoticePayload("📍 Yanlış Kanal", `Bu komut sadece <#${allowedChannelId}> kanalında kullanılabilir.`, ACCENT.DARK)
        ).catch(() => {});
    }

    // 1. [.rank] - Resimli Chat Rank Kartı (Components V2)
    if (cmd === "rank") {
        const target = msg.mentions.users.first() || msg.author;
        const member = await msg.guild.members.fetch(target.id).catch(() => null);
        if (!member) return msg.reply(buildV2NoticePayload("❌ Hata", "Üye bulunamadı.", ACCENT.DANGER));
        await checkSureRolleri(member);
        return sendPersonalMenu(msg, target, member, "chat");
    }

    // 2. [.vc] - Resimli Ses Rank Kartı (Components V2)
    if (cmd === "vc") {
        const target = msg.mentions.users.first() || msg.author;
        const member = await msg.guild.members.fetch(target.id).catch(() => null);
        if (member) await checkSureRolleri(member);
        return sendPersonalMenu(msg, target, member, "voice");
    }

    // 3. [.profil / .stats] - Resimli VIP Birleşik Profil Menüsü (Components V2)
    if (cmd === "profil" || cmd === "stats") {
        const target = msg.mentions.users.first() || msg.author;
        const member = await msg.guild.members.fetch(target.id).catch(() => null);
        if (!member) return msg.reply(buildV2NoticePayload("❌ Hata", "Üye bulunamadı.", ACCENT.DANGER));
        await checkSureRolleri(member);
        return sendPersonalMenu(msg, target, member, "genel");
    }

    // 4. [.csıralama / .vsıralama] - Resimli İnteraktif Liderlik Menüsü (Components V2)
    if (cmd === "csıralama" || cmd === "csiralama" || cmd === "vsıralama" || cmd === "vsiralama") {
        const state = {
            mode: cmd.startsWith("v") ? "voice" : "chat",
            page: 0
        };

        const initial = await buildLeaderboardPayload(msg.guild, state.mode, state.page, msg.author.id, true, false);
        state.page = initial.page;
        let lastFileName = initial.fileName;

        const sent = await msg.reply({
            ...initial.payload,
            flags: MessageFlags.IsComponentsV2
        });

        const collector = sent.createMessageComponentCollector({
            componentType: ComponentType.Button,
            time: CONF.MENU_TIMEOUT
        });

        collector.on("collect", async (i) => {
            try {
                if (i.customId === "lb_me") {
                    await i.deferReply({ flags: MessageFlags.Ephemeral });
                    const meMember = await msg.guild.members.fetch(i.user.id).catch(() => null);
                    const profileView = await buildPersonalPayload(msg.guild, i.user, meMember, "genel", msg.channel.id, false);
                    return i.editReply({ ...profileView.payload, flags: MessageFlags.IsComponentsV2 });
                }

                if (i.user.id !== msg.author.id) {
                    return i.reply({
                        ...buildV2NoticePayload(
                            "🔒 Menü Kilitli",
                            "Bu tabloyu sadece komutu kullanan kişi değiştirebilir. Kendi menün için `.vsıralama` veya `.csıralama` yazabilirsin.",
                            ACCENT.DARK
                        ),
                        flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral
                    });
                }

                if (i.customId === "lb_prev") state.page = Math.max(0, state.page - 1);
                else if (i.customId === "lb_next") state.page++;
                else if (i.customId === "lb_chat") { state.mode = "chat"; state.page = 0; }
                else if (i.customId === "lb_voice") { state.mode = "voice"; state.page = 0; }
                else return;

                await i.deferUpdate();
                const next = await buildLeaderboardPayload(msg.guild, state.mode, state.page, msg.author.id, true, false);
                state.page = next.page;
                lastFileName = next.fileName;

                await i.editReply({
                    ...next.payload,
                    attachments: []
                });
            } catch (err) {
                console.error("[SIRALAMA MENÜ] Etkileşim hatası:", err.message);
            }
        });

        collector.on("end", async () => {
            try {
                const disabledView = await buildLeaderboardPayload(
                    msg.guild, state.mode, state.page, msg.author.id, true, true, { fileName: lastFileName }
                );
                await sent.edit(disabledView.payload);
            } catch {}
        });

        return;
    }

    // 5. [.rütbeler] - Chat, Ses ve Süre Rolleri İnteraktif Menüsü (Components V2)
    if (cmd === "rütbeler" || cmd === "rutbeler") {
        let activeTab = "chat";
        const sent = await msg.reply({
            ...buildRolesPayload(msg.guild, activeTab, false),
            flags: MessageFlags.IsComponentsV2
        });

        const collector = sent.createMessageComponentCollector({
            componentType: ComponentType.Button,
            time: CONF.MENU_TIMEOUT
        });

        collector.on("collect", async (i) => {
            try {
                if (i.user.id !== msg.author.id) {
                    return i.reply({
                        ...buildV2NoticePayload(
                            "🔒 Menü Kilitli",
                            "Bu menüyü sadece komutu kullanan kişi değiştirebilir. Kendi menün için `.rütbeler` yazabilirsin.",
                            ACCENT.DARK
                        ),
                        flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral
                    });
                }

                const map = { rt_chat: "chat", rt_voice: "voice", rt_sure: "sure" };
                if (!map[i.customId]) return;
                activeTab = map[i.customId];

                await i.update(buildRolesPayload(msg.guild, activeTab, false));
            } catch (err) {
                console.error("[RÜTBELER MENÜ] Etkileşim hatası:", err.message);
            }
        });

        collector.on("end", async () => {
            await sent.edit(buildRolesPayload(msg.guild, activeTab, true)).catch(() => {});
        });

        return;
    }

    // 6. [.sürekontrol] - Anlık Süre Rolü Tarama & Hata Raporu (Components V2)
    if (cmd === "sürekontrol" || cmd === "surekontrol") {
        if (!msg.member.permissions.has(PermissionsBitField.Flags.Administrator) && msg.author.id !== OZEL_SAHIP_ID) {
            return msg.reply(buildV2NoticePayload("🔒 Yetki Yok", "Bu komutu sadece yöneticiler kullanabilir.", ACCENT.DANGER));
        }

        const waitMsg = await msg.reply(
            buildV2NoticePayload("🔄 Taranıyor...", "Sunucudaki üyelerin süre rolleri kontrol ediliyor, lütfen bekle.", ACCENT.INDIGO)
        );
        const report = await runSureRolleriSweep(msg.guild);

        if (report.busy) {
            return waitMsg.edit(
                buildV2NoticePayload("⏳ Meşgul", "Şu an devam eden bir süre rolü taraması var, birkaç saniye sonra tekrar dene.", ACCENT.GOLD)
            );
        }

        let details = `• **Taranan Üye:** \`${report.checked}\`\n• **Güncellenen:** \`${report.updated}\`\n• **Uyarı / Hata:** \`${report.errors.length}\``;
        if (report.errors.length > 0) {
            details += `\n\n**⚠️ Tespit Edilen Sorunlar**\n${report.errors.slice(0, 10).map(e => `• ${e}`).join("\n")}`;
        }

        return waitMsg.edit(
            buildV2NoticePayload(
                "📅 Süre Rolü Tarama Raporu",
                details,
                report.errors.length > 0 ? ACCENT.GOLD : ACCENT.EMERALD,
                `${escapeMd(msg.guild.name)} • Süre Kontrol Sistemi`
            )
        );
    }

    // 7. [.transfer] - Gelişmiş Hesap Taşıma (Components V2)
    if (cmd === "transfer") {
        const ALLOWED_ID = OZEL_SAHIP_ID;
        const hasRole = msg.member.roles.cache.has(ALLOWED_ID);
        const isUser = msg.author.id === ALLOWED_ID;

        if (!hasRole && !isUser) {
            return msg.reply(
                buildV2NoticePayload(
                    "🔒 Erişim Reddedildi",
                    `Bu komutu kullanmak için gerekli yetkiye (ID: \`${ALLOWED_ID}\`) sahip değilsiniz.`,
                    ACCENT.DANGER
                )
            );
        }

        const sourceID = args[0]?.replace(/[<@!>]/g, "");
        const destID = args[1]?.replace(/[<@!>]/g, "");

        if (!sourceID || !destID) {
            return msg.reply(
                buildV2NoticePayload("❌ Hatalı Kullanım", "Doğru format: `.transfer <EskiID> <YeniID>`", ACCENT.DANGER)
            );
        }
        if (sourceID === destID) {
            return msg.reply(
                buildV2NoticePayload("⚠️ Geçersiz İşlem", "Eski hesap ve yeni hesap aynı olamaz.", ACCENT.GOLD)
            );
        }

        const m = await msg.reply(
            buildV2NoticePayload("🔄 Transfer Başlatıldı", "Veri transferi işleniyor, lütfen bekleyin...", ACCENT.INDIGO)
        );

        let chatStatus = "❌ Veri bulunamadı.";
        const sourceChat = await ChatUser.findOne({ userId: sourceID });
        if (sourceChat) {
            let destChat = await ChatUser.findOne({ userId: destID });
            if (!destChat) destChat = await ChatUser.create({ userId: destID });

            destChat.level = sourceChat.level;
            destChat.xp = sourceChat.xp;
            destChat.totalMsg = sourceChat.totalMsg;
            if (sourceChat.joinedAt) destChat.joinedAt = sourceChat.joinedAt;

            await destChat.save();
            await ChatUser.deleteOne({ userId: sourceID });
            chatStatus = `✅ **${sourceChat.level}. Level / ${sourceChat.totalMsg} Mesaj** aktarıldı.`;
        }

        let voiceStatus = "❌ Veri bulunamadı.";
        const sourceVoice = await VoiceUser.findOne({ userId: sourceID });
        if (sourceVoice) {
            let destVoice = await VoiceUser.findOne({ userId: destID });
            if (!destVoice) destVoice = await VoiceUser.create({ userId: destID });

            destVoice.voiceMinutes = sourceVoice.voiceMinutes;
            await destVoice.save();
            await VoiceUser.deleteOne({ userId: sourceID });

            voiceStatus = `✅ **${formatDuration(sourceVoice.voiceMinutes)}** aktarıldı.`;
        }

        const guild = msg.guild;
        const sourceMember = await guild.members.fetch(sourceID).catch(() => null);
        const destMember = await guild.members.fetch(destID).catch(() => null);
        const allLevelRoleIds = CHAT_LEVEL_ROLES.flatMap(r => r.roleId);

        if (sourceMember) {
            await sourceMember.roles.remove(allLevelRoleIds).catch(() => {});
        }
        if (destMember && sourceChat) {
            const targetRoleData = [...CHAT_LEVEL_ROLES].reverse().find(r => sourceChat.level >= r.level);
            await destMember.roles.remove(allLevelRoleIds).catch(() => {});
            if (targetRoleData) {
                await destMember.roles.add(targetRoleData.roleId).catch(() => {});
            }
            if (sourceChat.level >= 10 && CONF.ROLE_MEMBER) {
                await destMember.roles.add(CONF.ROLE_MEMBER).catch(() => {});
            }
        }

        const transferContainer = makeContainer(ACCENT.DARK)
            .addTextDisplayComponents(
                new TextDisplayBuilder().setContent(
                    `### 🔁 Hesap Veri Transfer Sistemi\n<@${msg.author.id}> tarafından hesap taşıma işlemi tamamlandı.`
                )
            )
            .addSeparatorComponents(makeSep(SeparatorSpacingSize.Small, true))
            .addTextDisplayComponents(
                new TextDisplayBuilder().setContent(
                    `• **📤 Kaynak (Eski):** <@${sourceID}> (\`${sourceID}\`)\n• **📥 Hedef (Yeni):** <@${destID}> (\`${destID}\`)\n• **📊 Sohbet Durumu:** ${chatStatus}\n• **🔊 Ses Durumu:** ${voiceStatus}`
                )
            )
            .addSeparatorComponents(makeSep(SeparatorSpacingSize.Small, true))
            .addTextDisplayComponents(
                new TextDisplayBuilder().setContent("-# Eski hesabın veritabanı kayıtları kalıcı olarak silindi.")
            );

        return m.edit({
            components: [transferContainer],
            allowedMentions: { parse: [] }
        });
    }

    // 8. [.kayıt] - Kayıt İşlemi (Components V2)
    if (cmd === "kayıt") {
        if (!msg.member.roles.cache.has(CONF.ROLE_YETKILI) && !isYonetici) {
            return msg.reply(buildV2NoticePayload("❌ Yetki Yok", "Bu komutu kullanmak için yetkiniz yok.", ACCENT.DANGER));
        }

        const targetId = args[0]?.replace(/[<@!>]/g, "");
        const name = args[1];
        const age = args[2];

        if (!targetId || !name || !age) {
            return msg.reply(
                buildV2NoticePayload(
                    "ℹ️ Kayıt Kullanımı",
                    "Kullanım: `.kayıt @kullanıcı İsim Yaş`\nÖrnek: `.kayıt @Ahmet Ahmet 18`",
                    ACCENT.INDIGO
                )
            );
        }

        try {
            const member = await msg.guild.members.fetch(targetId).catch(() => null);
            if (!member) return msg.reply(buildV2NoticePayload("❌ Hata", "Kullanıcı sunucuda bulunamadı.", ACCENT.DANGER));

            const formatName = name.charAt(0).toUpperCase() + name.slice(1).toLowerCase();
            const newName = `${formatName} | ${age}`;

            if (member.roles.highest.position >= msg.guild.members.me.roles.highest.position) {
                return msg.reply(
                    buildV2NoticePayload("❌ Rol Hiyerarşisi", "Bu kullanıcının rolü benim rolümden yüksek veya eşit, ismini değiştiremem.", ACCENT.DANGER)
                );
            }

            await member.setNickname(newName).catch(e => console.log("İsim değiştirilemedi: " + e));
            await member.roles.remove(CONF.ROLE_UNREGISTERED).catch(() => {});
            await member.roles.add(CONF.ROLE_MEMBER).catch(() => {});

            await RegisteredUser.findOneAndUpdate(
                { userId: member.id },
                { name: formatName, age: parseInt(age, 10), registeredBy: msg.author.id },
                { upsert: true }
            );

            const regContainer = makeContainer(ACCENT.EMERALD)
                .addSectionComponents(
                    new SectionBuilder()
                        .addTextDisplayComponents(
                            new TextDisplayBuilder().setContent(
                                `### ✅ Kayıt Başarılı\n**${member}** aramıza katıldı!`
                            ),
                            new TextDisplayBuilder().setContent(
                                `• **Yeni İsim:** \`${newName}\`\n• **Yetkili:** ${msg.author}`
                            )
                        )
                        .setThumbnailAccessory(
                            new ThumbnailBuilder({ media: { url: member.user.displayAvatarURL({ extension: "png", size: 256 }) } })
                        )
                )
                .addSeparatorComponents(makeSep(SeparatorSpacingSize.Small, true))
                .addTextDisplayComponents(
                    new TextDisplayBuilder().setContent(`-# ${escapeMd(msg.guild.name)} • Kayıt Sistemi`)
                );

            msg.reply({
                components: [regContainer],
                flags: MessageFlags.IsComponentsV2,
                allowedMentions: { users: [member.id], roles: [] }
            }).catch(() => {});

            const logKanal = msg.guild.channels.cache.get(CONF.LOG_KANAL_REGISTER);
            if (logKanal) {
                logKanal.send({
                    components: [regContainer],
                    flags: MessageFlags.IsComponentsV2,
                    allowedMentions: { parse: [] }
                }).catch(() => {});
            }
        } catch (error) {
            console.error("Kayıt Hatası:", error);
            msg.reply(buildV2NoticePayload("⚠️ Hata", "Kayıt işlemi sırasında bir hata oluştu.", ACCENT.DANGER)).catch(() => {});
        }
    }

    // 9. [Boost Komutları] (Components V2)
    if (msg.member.permissions.has(PermissionsBitField.Flags.Administrator)) {
        if (cmd === "boost-ayarla") {
            activeChatBoostKanal = msg.channel.id;
            return msg.reply(buildV2NoticePayload("🚀 Chat Boost Aktif", `<#${msg.channel.id}> kanalında **2x Chat XP** açıldı.`, ACCENT.GOLD));
        }
        if (cmd === "boost-kapat") {
            activeChatBoostKanal = null;
            return msg.reply(buildV2NoticePayload("🛑 Chat Boost Kapalı", "Chat XP boost devre dışı bırakıldı.", ACCENT.DARK));
        }
        if (cmd === "vboost-ayarla") {
            if (!msg.member.voice.channel) {
                return msg.reply(buildV2NoticePayload("🎙️ Seste Değilsin", "Bu komutu kullanmak için önce bir ses kanalına katıl.", ACCENT.DANGER));
            }
            activeVoiceBoostKanal = msg.member.voice.channel.id;
            return msg.reply(
                buildV2NoticePayload("🚀 Ses Boost Aktif", `**${escapeMd(msg.member.voice.channel.name)}** kanalında **${CONF.BOOST_CARPANI}x Ses Boost** açıldı.`, ACCENT.VIOLET)
            );
        }
        if (cmd === "vboost-kapat") {
            activeVoiceBoostKanal = null;
            return msg.reply(buildV2NoticePayload("🛑 Ses Boost Kapalı", "Ses boost devre dışı bırakıldı.", ACCENT.DARK));
        }
    }
});

// ==========================================
// EXPRESS SERVER & BOT BAŞLATMA (RENDER UYUMLU)
// ==========================================

const express = require("express");
const app = express();
const port = Number(process.env.PORT) || 3000;

app.get("/", (req, res) => res.send("we discord"));

app.listen(port, "0.0.0.0", () =>
    console.log(`🌐 HTTP sunucusu aktif: http://0.0.0.0:${port}`)
);

client.login(process.env.TOKEN).catch(e => {
    console.error("❌ Token Hatası: Bot başlatılamadı!");
    console.error(e);
});

// ==========================================
// ANTI-CRASH
// ==========================================

process.on("unhandledRejection", (reason) => {
    console.log("⚠️ [Hata Yakalandı] - Unhandled Rejection:", reason);
});

process.on("uncaughtException", (err) => {
    console.log("⚠️ [Hata Yakalandı] - Uncaught Exception:", err);
});

process.on("uncaughtExceptionMonitor", (err) => {
    console.log("⚠️ [Hata Yakalandı] - Exception Monitor:", err);
});
