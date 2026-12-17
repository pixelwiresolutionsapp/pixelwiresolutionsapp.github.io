module.exports=[(()=>{"use strict";return["[project]/src/app/api/settings/route.ts [app-route] (ecmascript)",((__turbopack_context__) => {


__turbopack_context__.s([
    "GET",
    ()=>GET,
    "POST",
    ()=>POST
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/server.js [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$db$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/db.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$auth$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/auth.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$qb$2d$sync$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/qb-sync.ts [app-route] (ecmascript)");
;
;
;
;
async function GET() {
    const me = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$auth$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["getSessionUser"])();
    if (!me || me.role !== 'ADMIN') return __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
        error: 'Unauthorized'
    }, {
        status: 401
    });
    const [wcUsername, incomeAccount, itemSync, lastSync, lastError, ownerId] = await Promise.all([
        (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$qb$2d$sync$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["getSetting"])('wc_username'),
        (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$qb$2d$sync$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["getSetting"])('qb_income_account'),
        (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$qb$2d$sync$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["getSetting"])('qb_item_sync'),
        (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$qb$2d$sync$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["getSetting"])('qb_last_sync'),
        (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$qb$2d$sync$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["getSetting"])('qb_last_error'),
        (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$qb$2d$sync$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["getSetting"])('qb_owner_id')
    ]);
    const [pendingCustomers, pendingItems, pendingSales] = await Promise.all([
        __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$db$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["db"].customer.count({
            where: {
                qbStatus: 'PENDING'
            }
        }),
        __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$db$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["db"].item.count({
            where: {
                qbStatus: 'PENDING',
                active: true
            }
        }),
        __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$db$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["db"].sale.count({
            where: {
                status: 'PENDING'
            }
        })
    ]);
    return __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
        wcUsername: wcUsername || '',
        hasPassword: Boolean((await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$db$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["db"].appSetting.findUnique({
            where: {
                key: 'wc_password'
            }
        }))?.value),
        incomeAccount: incomeAccount || 'Sales',
        itemSync: itemSync !== 'OFF',
        lastSync,
        lastError,
        hasCertificate: Boolean(ownerId),
        queue: {
            pendingCustomers,
            pendingItems,
            pendingSales
        }
    });
}
async function POST(req) {
    const me = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$auth$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["getSessionUser"])();
    if (!me || me.role !== 'ADMIN') return __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
        error: 'Unauthorized'
    }, {
        status: 401
    });
    try {
        const body = await req.json();
        if (typeof body.wcUsername === 'string' && body.wcUsername.trim()) {
            await (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$qb$2d$sync$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["setSetting"])('wc_username', body.wcUsername.trim());
        }
        if (typeof body.wcPassword === 'string' && body.wcPassword) {
            await (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$qb$2d$sync$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["setSetting"])('wc_password', (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$auth$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["hashPassword"])(body.wcPassword));
        }
        if (typeof body.incomeAccount === 'string' && body.incomeAccount.trim()) {
            await (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$qb$2d$sync$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["setSetting"])('qb_income_account', body.incomeAccount.trim());
        }
        if (typeof body.itemSync === 'boolean') {
            await (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$qb$2d$sync$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["setSetting"])('qb_item_sync', body.itemSync ? 'ON' : 'OFF');
        }
        return __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
            ok: true
        });
    } catch  {
        return __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
            error: 'Save failed'
        }, {
            status: 400
        });
    }
}
}),"[project]/src/lib/auth.ts [app-route] (ecmascript)",((__turbopack_context__) => {


__turbopack_context__.s([
    "SESSION_COOKIE",
    ()=>SESSION_COOKIE,
    "createSessionToken",
    ()=>createSessionToken,
    "getSessionUser",
    ()=>getSessionUser,
    "hashPassword",
    ()=>hashPassword,
    "sessionCookieOptions",
    ()=>sessionCookieOptions,
    "verifyPassword",
    ()=>verifyPassword,
    "verifySessionToken",
    ()=>verifySessionToken
]);
var __TURBOPACK__imported__module__$5b$externals$5d2f$crypto__$5b$external$5d$__$28$crypto$2c$__cjs$29$__ = __turbopack_context__.i("[externals]/crypto [external] (crypto, cjs)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$headers$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/headers.js [app-route] (ecmascript)");
;
;
/**
 * Auth: named users, scrypt password hashes, HMAC-signed session cookies.
 * Secrets come from the environment (APP_SECRET) — never hardcoded.
 */ const SECRET = process.env.APP_SECRET || 'dev-only-insecure-secret-change-me';
const SESSION_COOKIE = 'inv_session';
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000 // 30 days
;
function hashPassword(password) {
    const salt = (0, __TURBOPACK__imported__module__$5b$externals$5d2f$crypto__$5b$external$5d$__$28$crypto$2c$__cjs$29$__["randomBytes"])(16).toString('hex');
    const hash = (0, __TURBOPACK__imported__module__$5b$externals$5d2f$crypto__$5b$external$5d$__$28$crypto$2c$__cjs$29$__["scryptSync"])(password, salt, 64).toString('hex');
    return `${salt}:${hash}`;
}
function verifyPassword(password, stored) {
    const [salt, hash] = stored.split(':');
    if (!salt || !hash) return false;
    const candidate = (0, __TURBOPACK__imported__module__$5b$externals$5d2f$crypto__$5b$external$5d$__$28$crypto$2c$__cjs$29$__["scryptSync"])(password, salt, 64);
    const expected = Buffer.from(hash, 'hex');
    return candidate.length === expected.length && (0, __TURBOPACK__imported__module__$5b$externals$5d2f$crypto__$5b$external$5d$__$28$crypto$2c$__cjs$29$__["timingSafeEqual"])(candidate, expected);
}
function sign(data) {
    return (0, __TURBOPACK__imported__module__$5b$externals$5d2f$crypto__$5b$external$5d$__$28$crypto$2c$__cjs$29$__["createHmac"])('sha256', SECRET).update(Buffer.from(data)).digest('base64url');
}
function createSessionToken(uid, role) {
    const payload = {
        uid,
        role,
        exp: Date.now() + SESSION_TTL_MS
    };
    const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
    return `${body}.${sign(body)}`;
}
function verifySessionToken(token) {
    if (!token || !token.includes('.')) return null;
    const [body, sig] = token.split('.');
    if (!body || !sig) return null;
    const expected = Buffer.from(sign(body));
    const received = Buffer.from(sig);
    if (expected.length !== received.length || !(0, __TURBOPACK__imported__module__$5b$externals$5d2f$crypto__$5b$external$5d$__$28$crypto$2c$__cjs$29$__["timingSafeEqual"])(expected, received)) return null;
    try {
        const payload = JSON.parse(Buffer.from(body, 'base64url').toString());
        if (!payload.uid || payload.exp < Date.now()) return null;
        return payload;
    } catch  {
        return null;
    }
}
async function getSessionUser() {
    const jar = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$headers$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["cookies"])();
    const payload = verifySessionToken(jar.get(SESSION_COOKIE)?.value);
    if (!payload) return null;
    const { db } = await __turbopack_context__.A("[project]/src/lib/db.ts [app-route] (ecmascript, async loader)");
    const user = await db.user.findUnique({
        where: {
            id: payload.uid
        }
    });
    if (!user || !user.active) return null;
    return {
        uid: user.id,
        role: user.role,
        name: user.name,
        username: user.username
    };
}
function sessionCookieOptions() {
    return {
        httpOnly: true,
        sameSite: 'lax',
        secure: ("TURBOPACK compile-time value", "development") === 'production',
        path: '/',
        maxAge: SESSION_TTL_MS / 1000
    };
}
}),"[project]/src/lib/db.ts [app-route] (ecmascript)",((__turbopack_context__) => {


__turbopack_context__.s([
    "db",
    ()=>db
]);
var __TURBOPACK__imported__module__$5b$externals$5d2f40$prisma$2f$client__$5b$external$5d$__$2840$prisma$2f$client$2c$__cjs$2c$__$5b$project$5d2f$node_modules$2f40$prisma$2f$client$29$__ = __turbopack_context__.i("[externals]/@prisma/client [external] (@prisma/client, cjs, [project]/node_modules/@prisma/client)");
;
const globalForPrisma = globalThis;
const db = globalForPrisma.prisma ?? new __TURBOPACK__imported__module__$5b$externals$5d2f40$prisma$2f$client__$5b$external$5d$__$2840$prisma$2f$client$2c$__cjs$2c$__$5b$project$5d2f$node_modules$2f40$prisma$2f$client$29$__["PrismaClient"]();
if ("TURBOPACK compile-time truthy", 1) globalForPrisma.prisma = db;
}),"[project]/src/lib/qb-sync.ts [app-route] (ecmascript)",((__turbopack_context__) => {


__turbopack_context__.s([
    "applyResponse",
    ()=>applyResponse,
    "getSetting",
    ()=>getSetting,
    "nextTask",
    ()=>nextTask,
    "progressPercent",
    ()=>progressPercent,
    "setSetting",
    ()=>setSetting
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$db$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/db.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$qbxml$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/qbxml.ts [app-route] (ecmascript)");
;
;
async function getSetting(key) {
    const row = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$db$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["db"].appSetting.findUnique({
        where: {
            key
        }
    });
    return row?.value ?? null;
}
async function setSetting(key, value) {
    await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$db$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["db"].appSetting.upsert({
        where: {
            key
        },
        create: {
            key,
            value
        },
        update: {
            value
        }
    });
}
async function nextTask() {
    const pendingCustomer = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$db$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["db"].customer.findFirst({
        where: {
            qbStatus: 'PENDING'
        },
        orderBy: {
            createdAt: 'asc'
        }
    });
    if (pendingCustomer) {
        return {
            kind: 'customer',
            id: pendingCustomer.id,
            xml: (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$qbxml$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["qbxmlEnvelope"])((0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$qbxml$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["customerAddXml"])(`c-${pendingCustomer.id}`, {
                name: pendingCustomer.name,
                email: pendingCustomer.email,
                phone: pendingCustomer.phone,
                address: pendingCustomer.address,
                city: pendingCustomer.city,
                country: pendingCustomer.country,
                shipTo: pendingCustomer.shipTo
            }))
        };
    }
    const itemSyncOn = await getSetting('qb_item_sync') !== 'OFF';
    if (itemSyncOn) {
        const pendingItem = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$db$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["db"].item.findFirst({
            where: {
                qbStatus: 'PENDING',
                active: true
            },
            orderBy: {
                createdAt: 'asc'
            }
        });
        if (pendingItem) {
            const incomeAccount = await getSetting('qb_income_account') || 'Sales';
            return {
                kind: 'item',
                id: pendingItem.id,
                xml: (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$qbxml$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["qbxmlEnvelope"])((0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$qbxml$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["itemNonInventoryAddXml"])(`i-${pendingItem.id}`, {
                    name: pendingItem.name,
                    description: pendingItem.description,
                    price: pendingItem.price
                }, incomeAccount))
            };
        }
    }
    const pendingSale = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$db$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["db"].sale.findFirst({
        where: {
            status: 'PENDING'
        },
        orderBy: {
            createdAt: 'asc'
        },
        include: {
            lines: true,
            customer: true,
            user: true
        }
    });
    if (pendingSale) {
        const customerName = pendingSale.customer?.name || 'Walk-in customer';
        // The invoice needs the customer in QuickBooks; make sure it goes first.
        if (pendingSale.customer && !pendingSale.customer.qbListId && pendingSale.customer.qbStatus === 'PENDING') {
            return {
                kind: 'customer',
                id: pendingSale.customer.id,
                xml: (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$qbxml$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["qbxmlEnvelope"])((0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$qbxml$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["customerAddXml"])(`c-${pendingSale.customer.id}`, {
                    name: pendingSale.customer.name,
                    email: pendingSale.customer.email,
                    phone: pendingSale.customer.phone,
                    address: pendingSale.customer.address,
                    city: pendingSale.customer.city,
                    country: pendingSale.customer.country,
                    shipTo: pendingSale.customer.shipTo
                }))
            };
        }
        return {
            kind: 'sale',
            id: pendingSale.id,
            xml: (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$qbxml$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["qbxmlEnvelope"])((0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$qbxml$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["invoiceAddXml"])(`s-${pendingSale.id}`, {
                number: pendingSale.number,
                customerName,
                memo: `Sale #${pendingSale.number} by ${pendingSale.user.name}`,
                lines: pendingSale.lines.map((l)=>({
                        name: l.nameSnap,
                        qty: l.qty,
                        unitPrice: l.unitPrice
                    }))
            }))
        };
    }
    return null;
}
async function applyResponse(task, result) {
    if (task.kind === 'customer') {
        if (result.statusCode === 0 && result.listId) {
            await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$db$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["db"].customer.update({
                where: {
                    id: task.id
                },
                data: {
                    qbListId: result.listId,
                    qbStatus: 'SYNCED'
                }
            });
        } else {
            await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$db$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["db"].customer.update({
                where: {
                    id: task.id
                },
                data: {
                    qbStatus: 'FAILED',
                    qbListId: null
                }
            });
            await setSetting('qb_last_error', `Customer ${task.id}: [${result.statusCode}] ${result.statusMessage || 'unknown error'}`);
        }
        return;
    }
    if (task.kind === 'item') {
        if (result.statusCode === 0 && result.listId) {
            await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$db$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["db"].item.update({
                where: {
                    id: task.id
                },
                data: {
                    qbListId: result.listId,
                    qbStatus: 'SYNCED'
                }
            });
        } else {
            await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$db$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["db"].item.update({
                where: {
                    id: task.id
                },
                data: {
                    qbStatus: 'FAILED'
                }
            });
            await setSetting('qb_last_error', `Item ${task.id}: [${result.statusCode}] ${result.statusMessage || 'unknown error'}`);
        }
        return;
    }
    // sale
    if (result.statusCode === 0 && result.txnId) {
        await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$db$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["db"].sale.update({
            where: {
                id: task.id
            },
            data: {
                status: 'SYNCED',
                qbTxnId: result.txnId,
                syncedAt: new Date(),
                qbError: null
            }
        });
    } else {
        await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$db$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["db"].sale.update({
            where: {
                id: task.id
            },
            data: {
                status: 'FAILED',
                qbError: `[${result.statusCode}] ${result.statusMessage || 'unknown error'}`
            }
        });
        await setSetting('qb_last_error', `Sale ${task.id}: [${result.statusCode}] ${result.statusMessage || 'unknown error'}`);
    }
}
async function progressPercent() {
    const [pc, pi, ps, dc, di, ds] = await Promise.all([
        __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$db$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["db"].customer.count({
            where: {
                qbStatus: {
                    not: 'SYNCED'
                }
            }
        }),
        __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$db$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["db"].item.count({
            where: {
                qbStatus: {
                    not: 'SYNCED'
                },
                active: true
            }
        }),
        __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$db$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["db"].sale.count({
            where: {
                status: {
                    not: 'SYNCED'
                }
            }
        }),
        __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$db$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["db"].customer.count(),
        __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$db$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["db"].item.count(),
        __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$db$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["db"].sale.count()
    ]);
    const total = dc + di + ds;
    const pending = pc + pi + ps;
    if (total === 0) return 100;
    return Math.max(1, Math.min(99, Math.round((total - pending) / total * 100)));
}
}),"[project]/src/lib/qbxml.ts [app-route] (ecmascript)",((__turbopack_context__) => {


__turbopack_context__.s([
    "customerAddXml",
    ()=>customerAddXml,
    "invoiceAddXml",
    ()=>invoiceAddXml,
    "itemNonInventoryAddXml",
    ()=>itemNonInventoryAddXml,
    "parseQbResponse",
    ()=>parseQbResponse,
    "qbxmlEnvelope",
    ()=>qbxmlEnvelope
]);
/**
 * qbXML builders and response parsing for the QuickBooks Desktop
 * Web Connector bridge.
 *
 * All requests go out in qbXML 13.0 envelopes; the Web Connector relays
 * them to a running QuickBooks Desktop company file.
 */ var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$fast$2d$xml$2d$parser$2f$src$2f$xmlparser$2f$XMLParser$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$export__default__as__XMLParser$3e$__ = __turbopack_context__.i("[project]/node_modules/fast-xml-parser/src/xmlparser/XMLParser.js [app-route] (ecmascript) <export default as XMLParser>");
;
function qbxmlEnvelope(requests, onError = 'continueOnError') {
    return `<?xml version="1.0" encoding="utf-8"?><?qbxml version="13.0"?>\n` + `<QBXML>\n<QBXMLMsgsRq onError="${onError}">\n${requests}\n</QBXMLMsgsRq>\n</QBXML>`;
}
function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function customerAddXml(id, c) {
    const name = c.name.slice(0, 41) // QB Name limit is 41 chars
    ;
    const bill = c.address ? `<BillAddress><Addr1>${esc(c.address)}</Addr1>` + (c.city ? `<City>${esc(c.city)}</City>` : '') + `<Country>${esc(c.country || 'Jamaica')}</Country></BillAddress>` : '';
    // "Ship to" defaults to the billing address inside QuickBooks when blank,
    // so only send a ShipAddress block when the customer has one on file.
    const ship = c.shipTo ? `<ShipAddress><Addr1>${esc(c.shipTo)}</Addr1>` + `<Country>${esc(c.country || 'Jamaica')}</Country></ShipAddress>` : '';
    return `<CustomerAddRq requestID="${esc(id)}">` + `<CustomerAdd>` + `<Name>${esc(name)}</Name>` + (c.email ? `<Email>${esc(c.email)}</Email>` : '') + (c.phone ? `<Phone>${esc(c.phone)}</Phone>` : '') + bill + ship + `</CustomerAdd></CustomerAddRq>`;
}
function itemNonInventoryAddXml(id, item, incomeAccount) {
    const name = item.name.slice(0, 31) // QB item Name limit is 31 chars
    ;
    return `<ItemNonInventoryAddRq requestID="${esc(id)}">` + `<ItemNonInventoryAdd>` + `<Name>${esc(name)}</Name>` + (item.description ? `<Description>${esc(item.description.slice(0, 200))}</Description>` : '') + `<SalesOrPurchase><Desc>${esc((item.description || item.name).slice(0, 200))}</Desc>` + `<Price>${item.price.toFixed(2)}</Price>` + `<AccountRef><FullName>${esc(incomeAccount)}</FullName></AccountRef>` + `</SalesOrPurchase>` + `</ItemNonInventoryAdd></ItemNonInventoryAddRq>`;
}
function invoiceAddXml(id, sale) {
    const lines = sale.lines.map((l)=>`<InvoiceLineAdd>` + `<ItemRef><FullName>${esc(l.name.slice(0, 31))}</FullName></ItemRef>` + `<Desc>${esc(l.name)}</Desc>` + `<Quantity>${l.qty}</Quantity>` + `<Rate>${l.unitPrice.toFixed(2)}</Rate>` + `</InvoiceLineAdd>`).join('\n');
    return `<InvoiceAddRq requestID="${esc(id)}">` + `<InvoiceAdd>` + `<CustomerRef><FullName>${esc(sale.customerName.slice(0, 41))}</FullName></CustomerRef>` + `<TxnDate>${new Date().toISOString().slice(0, 10)}</TxnDate>` + `<RefNumber>INV-${sale.number}</RefNumber>` + `<Memo>${esc(sale.memo)}</Memo>` + lines + `</InvoiceAdd></InvoiceAddRq>`;
}
function parseQbResponse(xml) {
    const parser = new __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$fast$2d$xml$2d$parser$2f$src$2f$xmlparser$2f$XMLParser$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$export__default__as__XMLParser$3e$__["XMLParser"]({
        ignoreAttributes: false,
        attributeNamePrefix: '@_',
        removeNSPrefix: true
    });
    let doc;
    try {
        doc = parser.parse(xml);
    } catch  {
        return [];
    }
    const qbxml = doc['QBXML'];
    const rs = qbxml?.['QBXMLMsgsRs'];
    if (!rs) return [];
    const out = [];
    const known = [
        'CustomerAddRs',
        'ItemNonInventoryAddRs',
        'InvoiceAddRs'
    ];
    for (const key of known){
        const arr = rs[key];
        const list = Array.isArray(arr) ? arr : arr ? [
            arr
        ] : [];
        for (const node of list){
            const n = node;
            const status = Number(n['@_statusCode'] ?? 0);
            out.push({
                requestId: n['@_requestID'] ? String(n['@_requestID']) : undefined,
                statusCode: status,
                statusMessage: status !== 0 ? String(n['@_statusMessage'] ?? '') : undefined,
                listId: n['ListID'] ?? undefined,
                txnId: n['TxnID'] ?? undefined,
                kind: key
            });
        }
    }
    return out;
}
})]})(),"[externals]/crypto [external] (crypto, cjs)",((__turbopack_context__, module, exports) => {

var mod = __turbopack_context__.x("crypto", () => require("crypto"));

module.exports = mod;
}),"[externals]/next/dist/compiled/@opentelemetry/api [external] (next/dist/compiled/@opentelemetry/api, cjs)",((__turbopack_context__, module, exports) => {

var mod = __turbopack_context__.x("next/dist/compiled/@opentelemetry/api", () => require("next/dist/compiled/@opentelemetry/api"));

module.exports = mod;
}),"[externals]/next/dist/compiled/next-server/app-page-turbo.runtime.dev.js [external] (next/dist/compiled/next-server/app-page-turbo.runtime.dev.js, cjs)",((__turbopack_context__, module, exports) => {

var mod = __turbopack_context__.x("next/dist/compiled/next-server/app-page-turbo.runtime.dev.js", () => require("next/dist/compiled/next-server/app-page-turbo.runtime.dev.js"));

module.exports = mod;
}),"[externals]/next/dist/compiled/next-server/app-route-turbo.runtime.dev.js [external] (next/dist/compiled/next-server/app-route-turbo.runtime.dev.js, cjs)",((__turbopack_context__, module, exports) => {

var mod = __turbopack_context__.x("next/dist/compiled/next-server/app-route-turbo.runtime.dev.js", () => require("next/dist/compiled/next-server/app-route-turbo.runtime.dev.js"));

module.exports = mod;
}),"[externals]/next/dist/server/app-render/action-async-storage.external.js [external] (next/dist/server/app-render/action-async-storage.external.js, cjs)",((__turbopack_context__, module, exports) => {

var mod = __turbopack_context__.x("next/dist/server/app-render/action-async-storage.external.js", () => require("next/dist/server/app-render/action-async-storage.external.js"));

module.exports = mod;
}),"[externals]/next/dist/server/app-render/after-task-async-storage.external.js [external] (next/dist/server/app-render/after-task-async-storage.external.js, cjs)",((__turbopack_context__, module, exports) => {

var mod = __turbopack_context__.x("next/dist/server/app-render/after-task-async-storage.external.js", () => require("next/dist/server/app-render/after-task-async-storage.external.js"));

module.exports = mod;
}),"[externals]/next/dist/server/app-render/work-async-storage.external.js [external] (next/dist/server/app-render/work-async-storage.external.js, cjs)",((__turbopack_context__, module, exports) => {

var mod = __turbopack_context__.x("next/dist/server/app-render/work-async-storage.external.js", () => require("next/dist/server/app-render/work-async-storage.external.js"));

module.exports = mod;
}),"[externals]/next/dist/server/app-render/work-unit-async-storage.external.js [external] (next/dist/server/app-render/work-unit-async-storage.external.js, cjs)",((__turbopack_context__, module, exports) => {

var mod = __turbopack_context__.x("next/dist/server/app-render/work-unit-async-storage.external.js", () => require("next/dist/server/app-render/work-unit-async-storage.external.js"));

module.exports = mod;
}),"[externals]/next/dist/server/runtime-reacts.external.js [external] (next/dist/server/runtime-reacts.external.js, cjs)",((__turbopack_context__, module, exports) => {

var mod = __turbopack_context__.x("next/dist/server/runtime-reacts.external.js", () => require("next/dist/server/runtime-reacts.external.js"));

module.exports = mod;
}),"[externals]/next/dist/shared/lib/no-fallback-error.external.js [external] (next/dist/shared/lib/no-fallback-error.external.js, cjs)",((__turbopack_context__, module, exports) => {

var mod = __turbopack_context__.x("next/dist/shared/lib/no-fallback-error.external.js", () => require("next/dist/shared/lib/no-fallback-error.external.js"));

module.exports = mod;
}),"[externals]/node:stream [external] (node:stream, cjs)",((__turbopack_context__, module, exports) => {

var mod = __turbopack_context__.x("node:stream", () => require("node:stream"));

module.exports = mod;
}),"[externals]/path [external] (path, cjs)",((__turbopack_context__, module, exports) => {

var mod = __turbopack_context__.x("path", () => require("path"));

module.exports = mod;
})];

//# sourceMappingURL=%5Broot-of-the-server%5D__0kc7nn21cktr0._.js.map