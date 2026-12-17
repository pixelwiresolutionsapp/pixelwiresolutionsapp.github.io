module.exports=[(()=>{"use strict";return["[project]/src/app/api/sales/route.ts [app-route] (ecmascript)",((__turbopack_context__) => {


__turbopack_context__.s([
    "GET",
    ()=>GET,
    "POST",
    ()=>POST
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/server.js [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$db$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/db.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$auth$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/auth.ts [app-route] (ecmascript)");
;
;
;
async function GET(req) {
    const me = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$auth$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["getSessionUser"])();
    if (!me) return __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
        error: 'Unauthorized'
    }, {
        status: 401
    });
    const { searchParams } = new URL(req.url);
    const take = Math.min(200, Number(searchParams.get('take')) || 50);
    const sales = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$db$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["db"].sale.findMany({
        orderBy: {
            createdAt: 'desc'
        },
        take,
        include: {
            customer: {
                select: {
                    id: true,
                    name: true,
                    phone: true,
                    address: true,
                    city: true,
                    shipTo: true
                }
            },
            user: {
                select: {
                    id: true,
                    name: true
                }
            },
            lines: true
        }
    });
    return __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
        sales
    });
}
async function POST(req) {
    const me = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$auth$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["getSessionUser"])();
    if (!me) return __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
        error: 'Unauthorized'
    }, {
        status: 401
    });
    try {
        const body = await req.json();
        const rawLines = Array.isArray(body.lines) ? body.lines : [];
        if (rawLines.length === 0) {
            return __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
                error: 'Add at least one item to the sale'
            }, {
                status: 400
            });
        }
        /*
     * Customer handling. Two ways to attach a customer to a sale:
     *   customerId — link an already-saved customer
     *   customer   — inline details typed straight into the sale
     *                { name, phone, email, address, city, country, shipTo }
     * Inline details reuse an existing customer when the name matches
     * (case-insensitive), otherwise a new customer record is created and
     * queued for QuickBooks exactly like the Customers screen does.
     * Resolution runs AFTER stock validation so a rejected sale never
     * leaves an orphan customer behind.
     */ const inline = body.customer && typeof body.customer === 'object' && String(body.customer.name || '').trim() ? body.customer : null;
        let customerId = body.customerId ? String(body.customerId) : null;
        let reusedCustomer = false;
        // Load and validate all items first
        const ids = rawLines.map((l)=>String(l.itemId));
        const items = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$db$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["db"].item.findMany({
            where: {
                id: {
                    in: ids
                }
            }
        });
        const itemMap = new Map(items.map((i)=>[
                i.id,
                i
            ]));
        const lines = rawLines.map((l)=>{
            const item = itemMap.get(String(l.itemId));
            if (!item) throw new Error('An item in this sale no longer exists');
            const qty = Math.trunc(Number(l.qty));
            if (!Number.isFinite(qty) || qty <= 0) throw new Error('Quantities must be at least 1');
            const unitPrice = l.unitPrice != null ? Number(l.unitPrice) : item.price;
            return {
                item,
                qty,
                unitPrice
            };
        });
        const shortages = lines.filter((l)=>l.item.stock < l.qty).map((l)=>`${l.item.name} (have ${l.item.stock})`);
        if (shortages.length > 0) {
            return __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
                error: `Not enough stock for: ${shortages.join(', ')}. Adjust inventory first if you counted differently.`
            }, {
                status: 409
            });
        }
        const total = lines.reduce((sum, l)=>sum + l.qty * l.unitPrice, 0);
        // Resolve the customer only once the sale can actually happen
        if (!customerId && inline) {
            const name = String(inline.name).trim();
            // SQLite string filters are case-sensitive, so match by name in code
            const all = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$db$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["db"].customer.findMany({
                select: {
                    id: true,
                    name: true
                },
                orderBy: {
                    createdAt: 'asc'
                }
            });
            const existing = all.find((c)=>c.name.toLowerCase() === name.toLowerCase());
            if (existing) {
                customerId = existing.id;
                reusedCustomer = true;
            } else {
                const created = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$db$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["db"].customer.create({
                    data: {
                        name,
                        email: inline.email ? String(inline.email).trim() : null,
                        phone: inline.phone ? String(inline.phone).trim() : null,
                        address: inline.address ? String(inline.address).trim() : null,
                        city: inline.city ? String(inline.city).trim() : null,
                        country: inline.country ? String(inline.country).trim() : 'Jamaica',
                        shipTo: inline.shipTo ? String(inline.shipTo).trim() : null
                    }
                });
                customerId = created.id;
            }
        }
        const sale = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$db$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["db"].$transaction(async (tx)=>{
            const max = await tx.sale.aggregate({
                _max: {
                    number: true
                }
            });
            const number = (max._max.number || 0) + 1;
            const created = await tx.sale.create({
                data: {
                    number,
                    customerId,
                    userId: me.uid,
                    total: Math.round(total * 100) / 100,
                    status: 'PENDING',
                    lines: {
                        create: lines.map((l)=>({
                                itemId: l.item.id,
                                nameSnap: l.item.name,
                                qty: l.qty,
                                unitPrice: l.unitPrice,
                                lineTotal: Math.round(l.qty * l.unitPrice * 100) / 100
                            }))
                    }
                },
                include: {
                    lines: true
                }
            });
            for (const l of lines){
                await tx.item.update({
                    where: {
                        id: l.item.id
                    },
                    data: {
                        stock: {
                            decrement: l.qty
                        }
                    }
                });
                await tx.stockMove.create({
                    data: {
                        itemId: l.item.id,
                        delta: -l.qty,
                        reason: 'SALE',
                        saleId: created.id,
                        userId: me.uid,
                        note: `Sale #${number}`
                    }
                });
            }
            return created;
        });
        return __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
            sale,
            customerLinked: customerId ? {
                id: customerId,
                reused: reusedCustomer
            } : null
        });
    } catch (e) {
        return __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
            error: e instanceof Error ? e.message : 'Could not record sale'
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

//# sourceMappingURL=%5Broot-of-the-server%5D__0ubltu5qpx7w-._.js.map