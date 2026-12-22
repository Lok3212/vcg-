/* ==================================================================================
   ULTIMATE DISCORD BOT: STATS + LEVEL + SÜRE + KAYIT (VIP SÜRÜM)
   Author: Ace
   ================================================================================== */

require("dotenv").config();
const {
    Client, GatewayIntentBits, Partials, EmbedBuilder, PermissionsBitField,
    ActionRowBuilder, ButtonBuilder, ButtonStyle, ComponentType, MessageFlags
} = require("discord.js");
const mongoose = require("mongoose");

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

// VIP Renk Paleti
const VIP_COLORS = {
    GOLD: "#D4AF37",
    INDIGO: "#5865F2",
    VIOLET: "#8B5CF6",
    EMERALD: "#10B981",
    DARK: "#2B2D31",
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

// VIP İlerleme Çubuğu
function createProgressBar(current, max = 100, segments = 10) {
    const safeMax = max > 0 ? max : 1;
    const ratio = Math.min(Math.max(0, current), safeMax) / safeMax;
    const filled = Math.round(ratio * segments);
    const empty = segments - filled;
    return `\`${"▰".repeat(filled)}${"▱".repeat(empty)}\` **%${Math.round(ratio * 100)}**`;
}

// Rozet Hesaplayıcı
function getUserBadges(member, points = 0) {
    const badges = [];
    const accAge = Date.now() - member.user.createdTimestamp;
    const dayDiff = accAge / (1000 * 60 * 60 * 24);
    if (dayDiff < 7) badges.push("👶 **Yeni Hesap**");
    if (dayDiff > 365) badges.push("🎖️ **Kadim Üye**");
    if (points === 0) badges.push("🛡️ **Temiz Sicil**");
    if (points >= 50) badges.push("⚠️ **Riskli**");
    return badges.length > 0 ? badges.join(" | ") : "🏷️ Standart Üye";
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

        // Önce yeni rolü ver (böylece hata olursa kullanıcı eski rolünü kaybetmez)
        if (!member.roles.cache.has(uygunRol.roleId)) {
            await member.roles.add(uygunRol.roleId);
            changed = true;
        }

        // Sonra üyenin üzerindeki diğer süre rollerini temizle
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
                await sleep(250); // Discord rate-limit koruması
            } else if (res.status === "error") {
                if (result.errors.length < 15 && !result.errors.includes(res.reason)) {
                    result.errors.push(res.reason);
                }
                // Genel yetki/hiyerarşi sorunu varsa boşuna tüm üyelerde spam yapma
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

    // Ses Rol Kontrolü (Önce yeni rolü ver, sonra eski rolleri al)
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
                if (log) log.send(`🎙️ <@${member.id}>, **${currentTier.label}** Ses Rütbesine Ulaştı!`).catch(() => {});
            }
        } catch (err) {
            console.error(`[SES ROLÜ] ${member.user?.tag || userId} rol hatası:`, err.message);
        }
    }

    if (isPeriodic) {
        voiceJoinTimes.set(userId, { time: Date.now(), channelId: userData.channelId });
    }
}

// Üye ismini güvenli çözme ("Bilinmeyen" hatasını çözer)
async function resolveUserDisplay(guild, userId) {
    let member = guild.members.cache.get(userId);
    if (!member) {
        member = await guild.members.fetch(userId).catch(() => null);
    }
    if (member) {
        return { display: `<@${userId}>`, inGuild: true, name: member.displayName };
    }

    const user = await client.users.fetch(userId).catch(() => null);
    if (user) {
        return { display: `~~${escapeMd(user.username)}~~ *(ayrıldı)*`, inGuild: false, name: user.username };
    }
    return { display: `Bilinmeyen Üye \`${userId.slice(-4)}\``, inGuild: false, name: "Bilinmeyen" };
}

// ================= VIP EMBED & MENÜ OLUŞTURUCULAR =================

function rankBadge(rank) {
    if (rank === 1) return "🥇";
    if (rank === 2) return "🥈";
    if (rank === 3) return "🥉";
    return `\`#${String(rank).padStart(2, "0")}\``;
}

// 1) Chat & Voice VIP Liderlik Tablosu Builder
async function buildLeaderboardPayload(guild, mode, requestedPage, viewerId, withButtons = true) {
    const isVoice = mode === "voice";
    let entries = [];

    if (!isVoice) {
        const docs = await ChatUser.find()
            .select("userId level xp totalMsg -_id")
            .sort({ level: -1, xp: -1, totalMsg: -1 })
            .lean();
        entries = docs;
    } else {
        const docs = await VoiceUser.find()
            .select("userId voiceMinutes -_id")
            .lean();
        const totalsMap = new Map();

        for (const d of docs) {
            totalsMap.set(d.userId, { userId: d.userId, totalMins: d.voiceMinutes || 0, isLive: false });
        }
        // Seste aktif olanları canlı dakika ile birleştir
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
    let description = "";

    if (slice.length === 0) {
        description = isVoice
            ? "*Henüz ses sıralamasına giren üye yok.*"
            : "*Henüz chat sıralamasına giren üye yok.*";
    } else {
        const resolved = await Promise.all(slice.map(e => resolveUserDisplay(guild, e.userId)));
        description = slice.map((u, idx) => {
            const rank = page * PAGE_SIZE + idx + 1;
            const userLabel = resolved[idx].display;
            if (!isVoice) {
                const maxTag = u.level >= MAX_CHAT_LEVEL ? " 👑" : "";
                return `${rankBadge(rank)} ${userLabel}${maxTag}\n┗ \`Lvl ${u.level}\` • \`${(u.totalMsg || 0).toLocaleString("tr-TR")} msj\` • \`${(u.xp || 0).toLocaleString("tr-TR")} XP\``;
            } else {
                const tier = [...VC_LEVELS].reverse().find(v => u.totalMins >= v.requiredMinutes) || { label: "Çaylak" };
                const liveDot = u.isLive ? " 🟢" : "";
                return `${rankBadge(rank)} ${userLabel}${liveDot}\n┗ \`${tier.label}\` • \`${formatDuration(u.totalMins)}\``;
            }
        }).join("\n\n");
    }

    let viewerFieldVal = isVoice
        ? "Henüz ses kaydın yok. Bir ses kanalına katılıp rütbe kazanabilirsin."
        : "Henüz sıralamada yoksun. Biraz sohbet edip XP kazanabilirsin.";

    if (viewerIndex !== -1) {
        const me = entries[viewerIndex];
        const myRank = viewerIndex + 1;
        if (!isVoice) {
            viewerFieldVal = `**#${myRank}** / ${total} • \`Lvl ${me.level}\` • \`${(me.totalMsg || 0).toLocaleString("tr-TR")} msj\` • \`${(me.xp || 0).toLocaleString("tr-TR")} XP\``;
        } else {
            const myTier = [...VC_LEVELS].reverse().find(v => me.totalMins >= v.requiredMinutes) || { label: "Çaylak" };
            viewerFieldVal = `**#${myRank}** / ${total} • \`${myTier.label}\` • \`${formatDuration(me.totalMins)}\`${me.isLive ? " • 🟢 Seste" : ""}`;
        }
    }

    const embed = new EmbedBuilder()
        .setAuthor({
            name: `${guild.name} • ${isVoice ? "Ses Liderlik Tablosu" : "Chat Liderlik Tablosu"}`,
            iconURL: guild.iconURL() || undefined
        })
        .setColor(isVoice ? VIP_COLORS.VIOLET : VIP_COLORS.GOLD)
        .setDescription(description)
        .addFields({ name: "📍 Senin Sıralaman", value: viewerFieldVal, inline: false })
        .setFooter({
            text: `Sayfa ${page + 1}/${totalPages} • Toplam ${total} üye • ${isVoice ? "Canlı ses dahil" : "Anlık güncellenir"}`,
            iconURL: guild.iconURL() || undefined
        })
        .setTimestamp();

    const content = isVoice
        ? `-# Kişisel ses rütben için \`.vc\` • chat seviyen için \`.rank\` • tüm profilin için \`.profil\``
        : `-# Kişisel chat seviyen için \`.rank\` • ses rütben için \`.vc\` • tüm profilin için \`.profil\``;

    const components = [];
    if (withButtons) {
        components.push(
            new ActionRowBuilder().addComponents(
                new ButtonBuilder()
                    .setCustomId("lb_prev")
                    .setEmoji("◀️")
                    .setStyle(ButtonStyle.Secondary)
                    .setDisabled(page === 0),
                new ButtonBuilder()
                    .setCustomId("lb_next")
                    .setEmoji("▶️")
                    .setStyle(ButtonStyle.Secondary)
                    .setDisabled(page >= totalPages - 1),
                new ButtonBuilder()
                    .setCustomId("lb_chat")
                    .setLabel("Chat")
                    .setEmoji("💬")
                    .setStyle(isVoice ? ButtonStyle.Secondary : ButtonStyle.Primary),
                new ButtonBuilder()
                    .setCustomId("lb_voice")
                    .setLabel("Ses")
                    .setEmoji("🎙️")
                    .setStyle(isVoice ? ButtonStyle.Primary : ButtonStyle.Secondary),
                new ButtonBuilder()
                    .setCustomId("lb_me")
                    .setLabel("Kartım")
                    .setEmoji("👤")
                    .setStyle(ButtonStyle.Success)
            )
        );
    }

    return { content, embeds: [embed], components, page, totalPages, mode };
}

// 2) Kişisel Chat Rank Kartı
async function buildChatRankEmbed(guild, target, member, channelId = null) {
    const u = await ChatUser.findOne({ userId: target.id }).lean();
    const level = u?.level || 0;
    const xp = u?.xp || 0;
    const totalMsg = u?.totalMsg || 0;
    const isMaxed = level >= MAX_CHAT_LEVEL;

    let rankText = "`Sıralama dışı`";
    if (u) {
        const [higher, total] = await Promise.all([
            ChatUser.countDocuments({
                $or: [
                    { level: { $gt: level } },
                    { level, xp: { $gt: xp } },
                    { level, xp, totalMsg: { $gt: totalMsg } }
                ]
            }),
            ChatUser.countDocuments()
        ]);
        rankText = `**#${higher + 1}** / ${total}`;
    }

    const currentRoleEntry = [...CHAT_LEVEL_ROLES].reverse().find(r => level >= r.level);
    const nextRoleEntry = CHAT_LEVEL_ROLES.find(r => level < r.level);

    const need = 100 + level * 200;
    const progressText = isMaxed
        ? `\`${"▰".repeat(10)}\` **%100**\n👑 Maksimum seviyeye ulaştın!`
        : `${createProgressBar(xp, need)}\n\`${xp.toLocaleString("tr-TR")} / ${need.toLocaleString("tr-TR")} XP\` • Sonraki seviyeye **${(need - xp).toLocaleString("tr-TR")} XP**`;

    const roleInfo = [
        currentRoleEntry ? `Mevcut: <@&${currentRoleEntry.roleId[0]}>` : "Mevcut: `Rol Yok`",
        nextRoleEntry ? `Sonraki: Lvl ${nextRoleEntry.level} (<@&${nextRoleEntry.roleId[0]}>)` : "Sonraki: `Zirve`"
    ].join("\n");

    const boostActive = channelId && activeChatBoostKanal === channelId;

    const embed = new EmbedBuilder()
        .setAuthor({
            name: `${member?.displayName || target.username} • Chat Kartı`,
            iconURL: target.displayAvatarURL({ size: 256 })
        })
        .setColor(isMaxed ? VIP_COLORS.GOLD : VIP_COLORS.INDIGO)
        .setThumbnail(target.displayAvatarURL({ size: 256 }))
        .addFields(
            { name: "🏆 Sıra", value: rankText, inline: true },
            { name: "✨ Seviye", value: isMaxed ? "👑 **MAX**" : `\`Lvl ${level}\``, inline: true },
            { name: "💬 Mesaj", value: `\`${totalMsg.toLocaleString("tr-TR")}\``, inline: true },
            { name: "📈 İlerleme", value: progressText, inline: false },
            { name: "🎖️ Seviye Rolü", value: roleInfo, inline: false }
        )
        .setFooter({
            text: `${boostActive ? "🔥 2x Chat XP Aktif • " : ""}${guild.name} • Chat Sistemi`,
            iconURL: guild.iconURL() || undefined
        })
        .setTimestamp();

    return {
        embed,
        content: `-# Sıralama için \`.csıralama\` • ses kartın için \`.vc\` • genel profilin için \`.profil\``
    };
}

// 3) Kişisel Ses Rank Kartı
async function buildVoiceRankEmbed(guild, target, member) {
    const dbVoice = await VoiceUser.findOne({ userId: target.id }).lean();
    const live = getLiveVoiceSessionMinutes(target.id);
    const totalMins = (dbVoice?.voiceMinutes || 0) + live.sessionMins;

    // Canlı dahil sıralama hesabı
    const allVoice = await VoiceUser.find().select("userId voiceMinutes -_id").lean();
    const totalsMap = new Map(allVoice.map(d => [d.userId, d.voiceMinutes || 0]));
    for (const [uid] of voiceJoinTimes.entries()) {
        const s = getLiveVoiceSessionMinutes(uid);
        totalsMap.set(uid, (totalsMap.get(uid) || 0) + s.sessionMins);
    }
    const sorted = [...totalsMap.entries()].filter(([, mins]) => mins > 0).sort((a, b) => b[1] - a[1]);
    const idx = sorted.findIndex(([uid]) => uid === target.id);
    const rankText = idx !== -1 ? `**#${idx + 1}** / ${sorted.length}` : "`Sıralama dışı`";

    const currentTier = [...VC_LEVELS].reverse().find(v => totalMins >= v.requiredMinutes) || { label: "Çaylak", requiredMinutes: 0, roleId: null };
    const nextTier = VC_LEVELS.find(v => totalMins < v.requiredMinutes);

    let progressText = "";
    let isMaxRank = false;
    if (nextTier) {
        const needed = nextTier.requiredMinutes - currentTier.requiredMinutes;
        const current = totalMins - currentTier.requiredMinutes;
        progressText = `${createProgressBar(current, needed)}\n**${nextTier.label}** (<@&${nextTier.roleId}>) için **${formatDuration(nextTier.requiredMinutes - totalMins)}** kaldı.`;
    } else {
        isMaxRank = true;
        progressText = `\`${"▰".repeat(10)}\` **%100**\n👑 Sunucunun en yüksek ses rütbesindesin!`;
    }

    const activeChannelId = member?.voice?.channelId || live.channelId;
    const liveText = activeChannelId ? `🟢 Seste: <#${activeChannelId}>` : "⚫ Şu an seste değil";

    const embed = new EmbedBuilder()
        .setAuthor({
            name: `${member?.displayName || target.username} • Ses Kartı`,
            iconURL: target.displayAvatarURL({ size: 256 })
        })
        .setColor(isMaxRank ? VIP_COLORS.GOLD : (activeChannelId ? VIP_COLORS.EMERALD : VIP_COLORS.VIOLET))
        .setThumbnail(target.displayAvatarURL({ size: 256 }))
        .addFields(
            { name: "🏆 Sıra", value: rankText, inline: true },
            { name: "🏷️ Rütbe", value: currentTier.roleId ? `<@&${currentTier.roleId}>` : `\`${currentTier.label}\``, inline: true },
            { name: "⏱️ Toplam Süre", value: `\`${formatDuration(totalMins)}\``, inline: true },
            { name: isMaxRank ? "👑 Zirve" : "📈 Sıradaki Hedef", value: progressText, inline: false },
            { name: "🎧 Durum", value: liveText, inline: false }
        )
        .setFooter({
            text: `${guild.name} • Ses Sistemi`,
            iconURL: guild.iconURL() || undefined
        })
        .setTimestamp();

    return {
        embed,
        content: `-# Ses tablosu için \`.vsıralama\` • chat kartın için \`.rank\` • genel profilin için \`.profil\``
    };
}

// 4) VIP Genel Profil Kartı (Chat + Ses + Kıdem)
async function buildProfileEmbed(guild, target, member) {
    const [chatDoc, voiceDoc, allVoice] = await Promise.all([
        ChatUser.findOne({ userId: target.id }).lean(),
        VoiceUser.findOne({ userId: target.id }).lean(),
        VoiceUser.find().select("userId voiceMinutes -_id").lean()
    ]);

    // Chat
    const chatLevel = chatDoc?.level || 0;
    const chatXP = chatDoc?.xp || 0;
    const totalMessages = chatDoc?.totalMsg || 0;
    const isChatMaxed = chatLevel >= MAX_CHAT_LEVEL;

    let chatRankText = "Sıralama dışı";
    if (chatDoc) {
        const [higher, total] = await Promise.all([
            ChatUser.countDocuments({
                $or: [
                    { level: { $gt: chatLevel } },
                    { level: chatLevel, xp: { $gt: chatXP } },
                    { level: chatLevel, xp: chatXP, totalMsg: { $gt: totalMessages } }
                ]
            }),
            ChatUser.countDocuments()
        ]);
        chatRankText = `#${higher + 1}/${total}`;
    }

    const needXP = 100 + chatLevel * 200;
    const chatProgress = isChatMaxed
        ? `\`${"▰".repeat(10)}\` **%100** • 👑 MAX`
        : `${createProgressBar(chatXP, needXP)} \`(${chatXP.toLocaleString("tr-TR")}/${needXP.toLocaleString("tr-TR")} XP)\``;

    // Ses
    const live = getLiveVoiceSessionMinutes(target.id);
    const totalMins = (voiceDoc?.voiceMinutes || 0) + live.sessionMins;
    const totalsMap = new Map(allVoice.map(d => [d.userId, d.voiceMinutes || 0]));
    for (const [uid] of voiceJoinTimes.entries()) {
        const s = getLiveVoiceSessionMinutes(uid);
        totalsMap.set(uid, (totalsMap.get(uid) || 0) + s.sessionMins);
    }
    const sortedVoice = [...totalsMap.entries()].filter(([, m]) => m > 0).sort((a, b) => b[1] - a[1]);
    const vIdx = sortedVoice.findIndex(([uid]) => uid === target.id);
    const voiceRankText = vIdx !== -1 ? `#${vIdx + 1}/${sortedVoice.length}` : "Sıralama dışı";

    const currentTier = [...VC_LEVELS].reverse().find(v => totalMins >= v.requiredMinutes) || { label: "Çaylak", requiredMinutes: 0 };
    const nextTier = VC_LEVELS.find(v => totalMins < v.requiredMinutes);
    const isVoiceMaxed = !nextTier;
    const voiceProgress = nextTier
        ? `${createProgressBar(totalMins - currentTier.requiredMinutes, nextTier.requiredMinutes - currentTier.requiredMinutes)}\nSonraki: **${nextTier.label}** (${formatDuration(nextTier.requiredMinutes - totalMins)} kaldı)`
        : `\`${"▰".repeat(10)}\` **%100** • 👑 En Yüksek Rütbe`;

    // Sunucu Kıdemi & Süre Rolü
    const joinDate = member?.joinedAt || chatDoc?.joinedAt;
    const tenure = getMemberTenure(joinDate);
    let tenureText = "`Bilgi yok`";
    if (tenure) {
        const currentSure = [...SURE_ROLLER].sort((a, b) => b.months - a.months).find(r => tenure.months >= r.months);
        const nextSure = [...SURE_ROLLER].sort((a, b) => a.months - b.months).find(r => tenure.months < r.months);
        const unixJoin = Math.floor(tenure.joinDate.getTime() / 1000);
        const rolLine = currentSure ? `<@&${currentSure.roleId}>` : "`Henüz yok (1. ayda açılır)`";
        const nextLine = nextSure
            ? (() => {
                const targetDt = addMonthsClamped(tenure.joinDate, nextSure.months);
                const daysLeft = Math.max(1, Math.ceil((targetDt - new Date()) / (1000 * 60 * 60 * 24)));
                return `Sıradaki: **${nextSure.months} Ay** (<@&${nextSure.roleId}>) • \`${daysLeft} gün kaldı\``;
            })()
            : "🏆 Tüm süre rollerine ulaştın!";

        tenureText = `Katılım: <t:${unixJoin}:D> (<t:${unixJoin}:R>)\nSüre Rolü: ${rolLine}\n${nextLine}`;
    }

    const activeChannelId = member?.voice?.channelId || live.channelId;
    const embedColor = (isChatMaxed || isVoiceMaxed)
        ? VIP_COLORS.GOLD
        : (activeChannelId ? VIP_COLORS.EMERALD : VIP_COLORS.INDIGO);

    const embed = new EmbedBuilder()
        .setAuthor({
            name: `👑 ${member?.displayName || target.username} • VIP Profil Kartı`,
            iconURL: target.displayAvatarURL({ size: 256 })
        })
        .setColor(embedColor)
        .setThumbnail(target.displayAvatarURL({ size: 256 }))
        .addFields(
            {
                name: "💬 Sohbet İstatistikleri",
                value: `Sıra: \`${chatRankText}\` • Seviye: \`Lvl ${chatLevel}\` • Mesaj: \`${totalMessages.toLocaleString("tr-TR")}\`\n${chatProgress}`,
                inline: false
            },
            {
                name: "🎙️ Ses İstatistikleri",
                value: `Sıra: \`${voiceRankText}\` • Rütbe: \`${currentTier.label}\` • Süre: \`${formatDuration(totalMins)}\`\n${voiceProgress}`,
                inline: false
            },
            {
                name: "📅 Sunucu Kıdemi & Süre Rolü",
                value: tenureText,
                inline: false
            }
        )
        .setFooter({
            text: `${activeChannelId ? "🟢 Seste Aktif • " : ""}${guild.name} • VIP Aktivite Sistemi`,
            iconURL: guild.iconURL() || undefined
        })
        .setTimestamp();

    return {
        embed,
        content: `-# Liderlik tabloları için \`.csıralama\` ve \`.vsıralama\` yazabilirsin.`
    };
}

function buildProfileButtons(activeTab) {
    return [
        new ActionRowBuilder().addComponents(
            new ButtonBuilder()
                .setCustomId("pf_genel")
                .setLabel("Genel")
                .setEmoji("📊")
                .setStyle(activeTab === "genel" ? ButtonStyle.Primary : ButtonStyle.Secondary),
            new ButtonBuilder()
                .setCustomId("pf_chat")
                .setLabel("Chat")
                .setEmoji("💬")
                .setStyle(activeTab === "chat" ? ButtonStyle.Primary : ButtonStyle.Secondary),
            new ButtonBuilder()
                .setCustomId("pf_voice")
                .setLabel("Ses")
                .setEmoji("🎙️")
                .setStyle(activeTab === "voice" ? ButtonStyle.Primary : ButtonStyle.Secondary),
            new ButtonBuilder()
                .setCustomId("pf_lb")
                .setLabel("Sıralama")
                .setEmoji("🏆")
                .setStyle(ButtonStyle.Success)
        )
    ];
}

// Kişisel kartlarda ortak interaktif menü açıcı
async function sendPersonalMenu(msg, target, member, initialTab) {
    let currentTab = initialTab;

    const getView = async (tab) => {
        if (tab === "chat") return buildChatRankEmbed(msg.guild, target, member, msg.channel.id);
        if (tab === "voice") return buildVoiceRankEmbed(msg.guild, target, member);
        return buildProfileEmbed(msg.guild, target, member);
    };

    const initial = await getView(currentTab);
    const sent = await msg.reply({
        content: initial.content,
        embeds: [initial.embed],
        components: buildProfileButtons(currentTab)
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
                const lbPayload = await buildLeaderboardPayload(msg.guild, lbMode, 0, i.user.id, false);
                return i.editReply({ content: lbPayload.content, embeds: lbPayload.embeds });
            }

            if (i.user.id !== msg.author.id) {
                return i.reply({
                    content: "Bu menüyü sadece komutu kullanan kişi değiştirebilir. Kendi kartın için `.profil` yazabilirsin.",
                    flags: MessageFlags.Ephemeral
                });
            }

            const tabMap = { pf_genel: "genel", pf_chat: "chat", pf_voice: "voice" };
            const nextTab = tabMap[i.customId];
            if (!nextTab) return;

            currentTab = nextTab;
            await i.deferUpdate();
            const view = await getView(currentTab);
            await i.editReply({
                content: view.content,
                embeds: [view.embed],
                components: buildProfileButtons(currentTab)
            });
        } catch (err) {
            console.error("[PROFİL MENÜ] Etkileşim hatası:", err.message);
        }
    });

    collector.on("end", async () => {
        const disabledRow = buildProfileButtons(currentTab).map(row =>
            ActionRowBuilder.from(row).setComponents(
                row.components.map(btn => ButtonBuilder.from(btn).setDisabled(true))
            )
        );
        await sent.edit({ components: disabledRow }).catch(() => {});
    });
}

// ================= EVENT HANDLERS =================

// --- 1. READY ---
client.once("clientReady", async () => {
    console.log(`🔥 ${client.user.tag} TÜM SİSTEMLERİYLE AKTİF!`);

    // Mevcut Ses Kanallarını Tara
    client.guilds.cache.forEach(guild => {
        guild.voiceStates.cache.forEach(state => {
            if (state.channelId && state.member && !state.member.user.bot) {
                if (!voiceJoinTimes.has(state.id)) {
                    voiceJoinTimes.set(state.id, { time: Date.now(), channelId: state.channelId });
                }
            }
        });
    });

    // Açılışta Süre Rollerini Kontrol Et (5 saniye sonra, bağlantılar otursun)
    setTimeout(async () => {
        for (const guild of client.guilds.cache.values()) {
            await runSureRolleriSweep(guild);
        }
    }, 5000);

    // Periyodik Süre Rolü Taraması (Her 6 Saatte Bir)
    setInterval(async () => {
        for (const guild of client.guilds.cache.values()) {
            await runSureRolleriSweep(guild);
        }
    }, CONF.SURE_SWEEP_INTERVAL);

    // Periyodik Ses Kontrolü (Her 5 Dk - Tüm Sunucular + Fetch Destekli)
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

// --- 2. GUILD MEMBER ADD ---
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
            const welcomeEmbed = new EmbedBuilder()
                .setTitle("🏰 Sunucumuza Hoş Geldin!")
                .setDescription(`Merhaba ${member}, seninle **${member.guild.memberCount}** kişiyiz!\n\n> Kayıt için isim yaş yazınız.\n> Yetkili: <@&${CONF.ROLE_YETKILI}>`)
                .setColor(VIP_COLORS.INDIGO)
                .setThumbnail(member.user.displayAvatarURL({ size: 256 }));
            channel.send({ content: `${member} | <@&${CONF.ROLE_YETKILI}>`, embeds: [welcomeEmbed] });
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

    // joinedAt eksikse save() ÖNCESİ doldur
    if (!user.joinedAt && msg.member?.joinedAt) {
        user.joinedAt = msg.member.joinedAt;
    }

    // Aktif üyeler için periyodik süre rolü kontrolü (6 saatte 1)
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
                levelLogKanal.send(`🎉 <@${msg.author.id}> **${user.level}. Seviye Oldunuz!**`).catch(() => {});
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
        "kayıt": "1411088828055294069",
    };

    const allowedChannelId = commandChannelRestrictions[cmd];
    if (allowedChannelId && msg.channel.id !== allowedChannelId) {
        return msg.reply(`Bu komut sadece <#${allowedChannelId}> kanalında kullanılabilir!`).catch(() => {});
    }

    // 1. [.rank] - VIP Kişisel Chat Kartı
    if (cmd === "rank") {
        const target = msg.mentions.users.first() || msg.author;
        const member = await msg.guild.members.fetch(target.id).catch(() => null);
        if (!member) return msg.reply("❌ Üye bulunamadı.");
        await checkSureRolleri(member);
        return sendPersonalMenu(msg, target, member, "chat");
    }

    // 2. [.vc] - VIP Kişisel Ses Kartı
    if (cmd === "vc") {
        const target = msg.mentions.users.first() || msg.author;
        const member = await msg.guild.members.fetch(target.id).catch(() => null);
        if (member) await checkSureRolleri(member);
        return sendPersonalMenu(msg, target, member, "voice");
    }

    // 3. [.profil / .stats] - VIP Birleşik Profil Menüsü
    if (cmd === "profil" || cmd === "stats") {
        const target = msg.mentions.users.first() || msg.author;
        const member = await msg.guild.members.fetch(target.id).catch(() => null);
        if (!member) return msg.reply("❌ Üye bulunamadı.");
        await checkSureRolleri(member);
        return sendPersonalMenu(msg, target, member, "genel");
    }

    // 4. [.csıralama / .vsıralama] - VIP İnteraktif Liderlik Menüsü
    if (cmd === "csıralama" || cmd === "csiralama" || cmd === "vsıralama" || cmd === "vsiralama") {
        const state = {
            mode: cmd.startsWith("v") ? "voice" : "chat",
            page: 0
        };

        const initial = await buildLeaderboardPayload(msg.guild, state.mode, state.page, msg.author.id, true);
        state.page = initial.page;

        const sent = await msg.reply({
            content: initial.content,
            embeds: initial.embeds,
            components: initial.components
        });

        let lastComponents = initial.components;

        const collector = sent.createMessageComponentCollector({
            componentType: ComponentType.Button,
            time: CONF.MENU_TIMEOUT
        });

        collector.on("collect", async (i) => {
            try {
                // Kartım butonuna herkes basıp kendi kartını gizli görebilir
                if (i.customId === "lb_me") {
                    await i.deferReply({ flags: MessageFlags.Ephemeral });
                    const meMember = await msg.guild.members.fetch(i.user.id).catch(() => null);
                    const profileView = await buildProfileEmbed(msg.guild, i.user, meMember);
                    return i.editReply({ content: profileView.content, embeds: [profileView.embed] });
                }

                // Sayfa ve sekme geçişi sadece komutu kullanan kişiye açık
                if (i.user.id !== msg.author.id) {
                    return i.reply({
                        content: "Bu tabloyu sadece komutu kullanan kişi değiştirebilir. Kendi menün için `.vsıralama` veya `.csıralama` yazabilirsin.",
                        flags: MessageFlags.Ephemeral
                    });
                }

                if (i.customId === "lb_prev") state.page = Math.max(0, state.page - 1);
                else if (i.customId === "lb_next") state.page++;
                else if (i.customId === "lb_chat") { state.mode = "chat"; state.page = 0; }
                else if (i.customId === "lb_voice") { state.mode = "voice"; state.page = 0; }
                else return;

                await i.deferUpdate();
                const next = await buildLeaderboardPayload(msg.guild, state.mode, state.page, msg.author.id, true);
                state.page = next.page;
                lastComponents = next.components;

                await i.editReply({
                    content: next.content,
                    embeds: next.embeds,
                    components: next.components
                });
            } catch (err) {
                console.error("[SIRALAMA MENÜ] Etkileşim hatası:", err.message);
            }
        });

        collector.on("end", async () => {
            const disabledRows = lastComponents.map(row =>
                ActionRowBuilder.from(row).setComponents(
                    row.components.map(btn => ButtonBuilder.from(btn).setDisabled(true))
                )
            );
            await sent.edit({ components: disabledRows }).catch(() => {});
        });

        return;
    }

    // 5. [.sürekontrol] - Anlık Süre Rolü Tarama & Hata Raporu (Yönetici / Sahip)
    if (cmd === "sürekontrol" || cmd === "surekontrol") {
        if (!msg.member.permissions.has(PermissionsBitField.Flags.Administrator) && msg.author.id !== OZEL_SAHIP_ID) {
            return msg.reply("🔒 Bu komutu sadece yöneticiler kullanabilir.");
        }

        const waitMsg = await msg.reply("🔄 Sunucudaki üyelerin süre rolleri taranıyor...");
        const report = await runSureRolleriSweep(msg.guild);

        if (report.busy) {
            return waitMsg.edit("⏳ Şu an zaten devam eden bir süre rolü taraması var, birkaç saniye sonra tekrar dene.");
        }

        const reportEmbed = new EmbedBuilder()
            .setTitle("📅 Süre Rolü Tarama Raporu")
            .setColor(report.errors.length > 0 ? VIP_COLORS.GOLD : VIP_COLORS.EMERALD)
            .addFields(
                { name: "Taranan Üye", value: `\`${report.checked}\``, inline: true },
                { name: "Güncellenen", value: `\`${report.updated}\``, inline: true },
                { name: "Uyarı / Hata", value: `\`${report.errors.length}\``, inline: true }
            )
            .setTimestamp();

        if (report.errors.length > 0) {
            reportEmbed.addFields({
                name: "⚠️ Tespit Edilen Sorunlar",
                value: report.errors.slice(0, 10).map(e => `• ${e}`).join("\n"),
                inline: false
            });
        }

        return waitMsg.edit({ content: null, embeds: [reportEmbed] });
    }

    // 6. [.transfer] - Gelişmiş Hesap Taşıma (Sadece Developer)
    if (cmd === "transfer") {
        const ALLOWED_ID = OZEL_SAHIP_ID;
        const hasRole = msg.member.roles.cache.has(ALLOWED_ID);
        const isUser = msg.author.id === ALLOWED_ID;

        if (!hasRole && !isUser) {
            return msg.reply(`🔒 **Erişim Reddedildi!**\nBu komutu kullanmak için gerekli yetkiye (ID: ${ALLOWED_ID}) sahip değilsiniz.`);
        }

        const sourceID = args[0]?.replace(/[<@!>]/g, "");
        const destID = args[1]?.replace(/[<@!>]/g, "");

        if (!sourceID || !destID) {
            return msg.reply("❌ **Hatalı Kullanım!**\nDoğru format: `.transfer <EskiID> <YeniID>`");
        }
        if (sourceID === destID) {
            return msg.reply("⚠️ Eski hesap ve yeni hesap aynı olamaz.");
        }

        const m = await msg.reply("🔄 **Veri transferi başlatılıyor, lütfen bekleyin...**");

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

        const embed = new EmbedBuilder()
            .setColor(VIP_COLORS.DARK)
            .setAuthor({ name: "Hesap Veri Transfer Sistemi", iconURL: client.user.displayAvatarURL() })
            .setDescription(`<@${msg.author.id}> tarafından bir hesap taşıma işlemi gerçekleştirildi.`)
            .addFields(
                { name: "📤 Kaynak (Eski)", value: `<@${sourceID}>\n\`${sourceID}\``, inline: true },
                { name: "📥 Hedef (Yeni)", value: `<@${destID}>\n\`${destID}\``, inline: true },
                { name: "📊 Sohbet Durumu", value: chatStatus, inline: false },
                { name: "🔊 Ses Durumu", value: voiceStatus, inline: false }
            )
            .setFooter({ text: "Eski hesabın veritabanı kayıtları kalıcı olarak silindi." })
            .setTimestamp();

        await m.delete().catch(() => {});
        return msg.channel.send({ embeds: [embed] });
    }

    // 7. [.kayıt] - Kayıt İşlemi
    if (cmd === "kayıt") {
        if (!msg.member.roles.cache.has(CONF.ROLE_YETKILI) && !isYonetici) {
            return msg.reply("❌ Bu komutu kullanmak için yetkiniz yok.");
        }

        const targetId = args[0]?.replace(/[<@!>]/g, "");
        const name = args[1];
        const age = args[2];

        if (!targetId || !name || !age) {
            return msg.reply("Kullanım: `.kayıt @kullanıcı İsim Yaş`\nÖrnek: `.kayıt @Ahmet Ahmet 18`");
        }

        try {
            const member = await msg.guild.members.fetch(targetId).catch(() => null);
            if (!member) return msg.reply("❌ Kullanıcı sunucuda bulunamadı.");

            const formatName = name.charAt(0).toUpperCase() + name.slice(1).toLowerCase();
            const newName = `${formatName} | ${age}`;

            if (member.roles.highest.position >= msg.guild.members.me.roles.highest.position) {
                return msg.reply("❌ Bu kullanıcının rolü benim rolümden yüksek veya eşit, ismini değiştiremem.");
            }

            await member.setNickname(newName).catch(e => console.log("İsim değiştirilemedi: " + e));
            await member.roles.remove(CONF.ROLE_UNREGISTERED).catch(() => {});
            await member.roles.add(CONF.ROLE_MEMBER).catch(() => {});

            await RegisteredUser.findOneAndUpdate(
                { userId: member.id },
                { name: formatName, age: parseInt(age, 10), registeredBy: msg.author.id },
                { upsert: true }
            );

            const regEmbed = new EmbedBuilder()
                .setTitle("✅ Kayıt Başarılı")
                .setDescription(`**${member}** aramıza katıldı!\n\n📛 **Yeni İsim:** \`${newName}\`\n👮 **Yetkili:** ${msg.author}`)
                .setColor(VIP_COLORS.EMERALD)
                .setTimestamp();

            msg.reply({ embeds: [regEmbed] });

            const logKanal = msg.guild.channels.cache.get(CONF.LOG_KANAL_REGISTER);
            if (logKanal) logKanal.send({ embeds: [regEmbed] });
        } catch (error) {
            console.error("Kayıt Hatası:", error);
            msg.reply("⚠️ Kayıt işlemi sırasında bir hata oluştu.");
        }
    }

    // 8. [Boost Komutları]
    if (msg.member.permissions.has(PermissionsBitField.Flags.Administrator)) {
        if (cmd === "boost-ayarla") { activeChatBoostKanal = msg.channel.id; msg.reply("🚀 Chat Boost Aktif!"); }
        if (cmd === "boost-kapat") { activeChatBoostKanal = null; msg.reply("🛑 Chat Boost Kapalı."); }
        if (cmd === "vboost-ayarla") {
            if (!msg.member.voice.channel) return msg.reply("Sese gir.");
            activeVoiceBoostKanal = msg.member.voice.channel.id;
            msg.reply(`🎙️ **${msg.member.voice.channel.name}** Ses Boost Aktif!`);
        }
        if (cmd === "vboost-kapat") { activeVoiceBoostKanal = null; msg.reply("🛑 Ses Boost Kapalı."); }
    }
});

// ==========================================
// EXPRESS SERVER & BOT BAŞLATMA
// ==========================================

const express = require("express");
const app = express();
const port = 3000;

app.get("/", (req, res) => res.send("we discord"));

app.listen(port, () =>
    console.log(`Bot bu adres üzerinde çalışıyor: http://localhost:${port}`)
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
