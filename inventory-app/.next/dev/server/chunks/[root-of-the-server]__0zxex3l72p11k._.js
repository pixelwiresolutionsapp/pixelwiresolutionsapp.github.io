module.exports=[(()=>{"use strict";return["[project]/src/app/api/qbwc/route.ts [app-route] (ecmascript)",((__turbopack_context__) => {


__turbopack_context__.s([
    "POST",
    ()=>POST
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/server.js [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$fast$2d$xml$2d$parser$2f$src$2f$xmlparser$2f$XMLParser$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$export__default__as__XMLParser$3e$__ = __turbopack_context__.i("[project]/node_modules/fast-xml-parser/src/xmlparser/XMLParser.js [app-route] (ecmascript) <export default as XMLParser>");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$fast$2d$xml$2d$parser$2f$src$2f$xmlbuilder$2f$json2xml$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$locals$3e$__$3c$export__default__as__XMLBuilder$3e$__ = __turbopack_context__.i("[project]/node_modules/fast-xml-parser/src/xmlbuilder/json2xml.js [app-route] (ecmascript) <locals> <export default as XMLBuilder>");
var __TURBOPACK__imported__module__$5b$externals$5d2f$crypto__$5b$external$5d$__$28$crypto$2c$__cjs$29$__ = __turbopack_context__.i("[externals]/crypto [external] (crypto, cjs)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$db$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/db.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$auth$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/auth.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$qb$2d$sync$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/qb-sync.ts [app-route] (ecmascript)");
;
;
;
;
;
;
/**
 * QuickBooks Desktop Web Connector SOAP endpoint.
 *
 * Implements the QBWC SDK service contract:
 *   serverVersion, clientVersion, authenticate, sendRequestXML,
 *   receiveResponseXML, getLastError, connectionError, closeConnection.
 * Namespace: http://developer.intuit.com/
 */ const NS = 'xmlns="http://developer.intuit.com/"';
function soapResponse(body) {
    return new __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"](`<?xml version="1.0" encoding="utf-8"?>` + `<soap:Envelope xmlns:soap="http://schemas.xmlsoap.org/soap/envelope/">` + `<soap:Body>${body}</soap:Body></soap:Envelope>`, {
        status: 200,
        headers: {
            'Content-Type': 'text/xml; charset=utf-8'
        }
    });
}
function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}
function parseRequest(xml) {
    const parser = new __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$fast$2d$xml$2d$parser$2f$src$2f$xmlparser$2f$XMLParser$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$export__default__as__XMLParser$3e$__["XMLParser"]({
        ignoreAttributes: true,
        removeNSPrefix: true,
        parseTagValue: false
    });
    const doc = parser.parse(xml);
    const envelope = doc['soap:Envelope'] || doc['Envelope'];
    const body = envelope?.['soap:Body'] || envelope?.['Body'];
    if (!body) return {};
    const method = Object.keys(body)[0];
    return {
        method,
        ...body[method]
    };
}
async function wcAuth(user, password) {
    const settings = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$db$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["db"].appSetting.findMany({
        where: {
            key: {
                in: [
                    'wc_username',
                    'wc_password'
                ]
            }
        }
    });
    const map = Object.fromEntries(settings.map((s)=>[
            s.key,
            s.value
        ]));
    if (!map['wc_username'] || !map['wc_password']) return false;
    return user === map['wc_username'] && (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$auth$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["verifyPassword"])(password, map['wc_password']);
}
async function POST(req) {
    const xml = await req.text();
    let reqData;
    try {
        reqData = parseRequest(xml);
    } catch  {
        return soapResponse('<soapFault/>');
    }
    const method = String(reqData['method'] || '');
    const str = (k)=>reqData[k] == null ? '' : String(reqData[k]);
    switch(method){
        case 'serverVersion':
            return soapResponse(`<serverVersionResponse ${NS}><serverVersionResult>13.0.0.0</serverVersionResult></serverVersionResponse>`);
        case 'clientVersion':
            // Empty string = version supported
            return soapResponse(`<clientVersionResponse ${NS}><clientVersionResult></clientVersionResult></clientVersionResponse>`);
        case 'authenticate':
            {
                const ok = await wcAuth(str('strUserName'), str('strPassword'));
                if (!ok) {
                    return soapResponse(`<authenticateResponse ${NS}><authenticateResult><string>nvu</string><string></string></authenticateResult></authenticateResponse>`);
                }
                const ticket = (0, __TURBOPACK__imported__module__$5b$externals$5d2f$crypto__$5b$external$5d$__$28$crypto$2c$__cjs$29$__["randomUUID"])();
                await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$db$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["db"].wcSession.create({
                    data: {
                        ticket,
                        user: str('strUserName'),
                        company: 'default'
                    }
                });
                // [ticket, "" = use the company file currently open in QB, -1 = default policy]
                return soapResponse(`<authenticateResponse ${NS}><authenticateResult><string>${ticket}</string><string></string><string>-1</string></authenticateResult></authenticateResponse>`);
            }
        case 'sendRequestXML':
            {
                const session = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$db$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["db"].wcSession.findUnique({
                    where: {
                        ticket: str('ticket')
                    }
                });
                if (!session) return soapResponse(`<sendRequestXMLResponse ${NS}><sendRequestXMLResult></sendRequestXMLResult></sendRequestXMLResponse>`);
                const task = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$qb$2d$sync$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["nextTask"])();
                if (!task) {
                    await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$db$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["db"].wcSession.update({
                        where: {
                            ticket: session.ticket
                        },
                        data: {
                            taskIndex: 0,
                            progress: 100
                        }
                    });
                    return soapResponse(`<sendRequestXMLResponse ${NS}><sendRequestXMLResult></sendRequestXMLResult></sendRequestXMLResponse>`);
                }
                await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$db$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["db"].wcSession.update({
                    where: {
                        ticket: session.ticket
                    },
                    data: {
                        taskIndex: session.taskIndex + 1,
                        lastError: null
                    }
                });
                // The requestID prefix inside the XML maps the response back to the record
                return soapResponse(`<sendRequestXMLResponse ${NS}><sendRequestXMLResult>${esc(task.xml)}</sendRequestXMLResult></sendRequestXMLResponse>`);
            }
        case 'receiveResponseXML':
            {
                const session = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$db$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["db"].wcSession.findUnique({
                    where: {
                        ticket: str('ticket')
                    }
                });
                if (!session) return soapResponse(`<receiveResponseXMLResponse ${NS}><receiveResponseXMLResult><int>0</int></receiveResponseXMLResult></receiveResponseXMLResponse>`);
                // The QBWC usually sends the qbXML response as an escaped string; some
                // clients (and our tests) send it as nested XML — normalize both.
                const raw = reqData['response'];
                let response = '';
                if (typeof raw === 'string') {
                    response = raw;
                } else if (raw && typeof raw === 'object') {
                    const clean = JSON.parse(JSON.stringify(raw));
                    const stripPI = (node)=>{
                        if (Array.isArray(node)) {
                            node.forEach(stripPI);
                        } else if (node && typeof node === 'object') {
                            for (const key of Object.keys(node)){
                                if (key.startsWith('?')) delete node[key];
                                else stripPI(node[key]);
                            }
                        }
                    };
                    stripPI(clean);
                    try {
                        response = new __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$fast$2d$xml$2d$parser$2f$src$2f$xmlbuilder$2f$json2xml$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$locals$3e$__$3c$export__default__as__XMLBuilder$3e$__["XMLBuilder"]({
                            ignoreAttributes: false,
                            attributeNamePrefix: '@_',
                            format: false
                        }).build(clean);
                    } catch  {
                        response = '';
                    }
                }
                const { parseQbResponse } = await __turbopack_context__.A("[project]/src/lib/qbxml.ts [app-route] (ecmascript, async loader)");
                const results = parseQbResponse(response);
                for (const r of results){
                    const rid = r.requestId || '';
                    const kind = rid.startsWith('c-') ? 'customer' : rid.startsWith('i-') ? 'item' : rid.startsWith('s-') ? 'sale' : null;
                    if (!kind) continue;
                    await (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$qb$2d$sync$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["applyResponse"])({
                        kind: kind,
                        id: rid.slice(2)
                    }, r);
                }
                const remaining = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$qb$2d$sync$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["nextTask"])();
                const pct = remaining ? await (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$qb$2d$sync$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["progressPercent"])() : 100;
                return soapResponse(`<receiveResponseXMLResponse ${NS}><receiveResponseXMLResult><int>${pct}</int></receiveResponseXMLResult></receiveResponseXMLResponse>`);
            }
        case 'getLastError':
            {
                const lastError = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$db$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["db"].appSetting.findUnique({
                    where: {
                        key: 'qb_last_error'
                    }
                });
                return soapResponse(`<getLastErrorResponse ${NS}><getLastErrorResult>${esc(lastError?.value || 'No error')}</getLastErrorResult></getLastErrorResponse>`);
            }
        case 'connectionError':
            return soapResponse(`<connectionErrorResponse ${NS}><connectionErrorResult>done</connectionErrorResult></connectionErrorResponse>`);
        case 'closeConnection':
            {
                await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$db$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["db"].wcSession.deleteMany({
                    where: {
                        ticket: str('ticket')
                    }
                });
                await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$db$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["db"].appSetting.upsert({
                    where: {
                        key: 'qb_last_sync'
                    },
                    create: {
                        key: 'qb_last_sync',
                        value: new Date().toISOString()
                    },
                    update: {
                        value: new Date().toISOString()
                    }
                });
                return soapResponse(`<closeConnectionResponse ${NS}><closeConnectionResult>OK</closeConnectionResult></closeConnectionResponse>`);
            }
        default:
            return soapResponse(`<unknownResponse ${NS}></unknownResponse>`);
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

//# sourceMappingURL=%5Broot-of-the-server%5D__0zxex3l72p11k._.js.map