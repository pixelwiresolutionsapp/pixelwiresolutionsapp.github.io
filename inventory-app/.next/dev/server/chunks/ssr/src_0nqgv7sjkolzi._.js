(()=>{"use strict";module.exports=["[project]/src/app/sales/page.tsx [app-ssr] (ecmascript)",((__turbopack_context__) => {


__turbopack_context__.s([
    "default",
    ()=>SalesHistoryPage
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/ssr/react-jsx-dev-runtime.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$AppShell$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/components/AppShell.tsx [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$PrintReceipt$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/components/PrintReceipt.tsx [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/ssr/react.js [app-ssr] (ecmascript)");
'use client';
;
;
;
;
const money = (n)=>`$${n.toFixed(2)}`;
function StatusBadge({ status }) {
    const map = {
        SYNCED: {
            label: 'In QuickBooks',
            cls: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
        },
        PENDING: {
            label: 'Queued',
            cls: 'bg-amber-500/10 text-amber-400 border-amber-500/30'
        },
        FAILED: {
            label: 'Failed',
            cls: 'bg-red-500/10 text-red-400 border-red-500/30'
        }
    };
    const s = map[status] || map.PENDING;
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
        className: `text-[11px] border rounded-full px-2 py-0.5 ${s.cls}`,
        children: s.label
    }, void 0, false, {
        fileName: "[project]/src/app/sales/page.tsx",
        lineNumber: 39,
        columnNumber: 10
    }, this);
}
function SalesHistoryPage() {
    const [sales, setSales] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])([]);
    const [loading, setLoading] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(true);
    const [printing, setPrinting] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(null);
    const load = ()=>fetch('/api/sales').then((r)=>r.json()).then((d)=>setSales(d.sales || [])).finally(()=>setLoading(false));
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useEffect"])(()=>{
        load();
    }, []);
    const retry = async (id)=>{
        await fetch(`/api/sales/${id}/retry-sync`, {
            method: 'POST'
        });
        load();
    };
    const toReceipt = (s)=>({
            number: s.number,
            createdAt: s.createdAt,
            cashier: s.user?.name,
            customer: s.customer ? {
                name: s.customer.name,
                phone: s.customer.phone ?? null,
                address: s.customer.address ?? null,
                city: s.customer.city ?? null,
                shipTo: s.customer.shipTo ?? null
            } : null,
            lines: s.lines.map((l)=>({
                    name: l.nameSnap,
                    qty: l.qty,
                    unitPrice: l.unitPrice,
                    lineTotal: l.lineTotal
                })),
            total: s.total
        });
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$AppShell$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["default"], {
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("h2", {
                className: "text-sm font-semibold text-slate-400 mb-3",
                children: "Sales history"
            }, void 0, false, {
                fileName: "[project]/src/app/sales/page.tsx",
                lineNumber: 81,
                columnNumber: 7
            }, this),
            loading ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                className: "text-slate-600 text-sm",
                children: "Loading…"
            }, void 0, false, {
                fileName: "[project]/src/app/sales/page.tsx",
                lineNumber: 83,
                columnNumber: 9
            }, this) : sales.length === 0 ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                className: "text-slate-600 text-sm",
                children: "No sales recorded yet."
            }, void 0, false, {
                fileName: "[project]/src/app/sales/page.tsx",
                lineNumber: 85,
                columnNumber: 9
            }, this) : /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("ul", {
                className: "space-y-2",
                children: sales.map((s)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("li", {
                        className: "bg-slate-900 border border-slate-800 rounded-xl px-4 py-3",
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                className: "flex items-center justify-between mb-1",
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                        className: "font-medium text-white text-sm",
                                        children: [
                                            "Sale #",
                                            s.number
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/src/app/sales/page.tsx",
                                        lineNumber: 91,
                                        columnNumber: 17
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                        className: "font-semibold text-white",
                                        children: money(s.total)
                                    }, void 0, false, {
                                        fileName: "[project]/src/app/sales/page.tsx",
                                        lineNumber: 92,
                                        columnNumber: 17
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/src/app/sales/page.tsx",
                                lineNumber: 90,
                                columnNumber: 15
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                className: "text-xs text-slate-500",
                                children: [
                                    new Date(s.createdAt).toLocaleString(),
                                    " · ",
                                    s.user.name,
                                    s.customer ? ` · ${s.customer.name}` : ' · Walk-in'
                                ]
                            }, void 0, true, {
                                fileName: "[project]/src/app/sales/page.tsx",
                                lineNumber: 94,
                                columnNumber: 15
                            }, this),
                            s.customer && (s.customer.phone || s.customer.address || s.customer.city || s.customer.shipTo) && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                className: "text-xs text-slate-500",
                                children: [
                                    s.customer.phone ? `Tel: ${s.customer.phone}` : '',
                                    s.customer.address || s.customer.city ? `Addr: ${[
                                        s.customer.address,
                                        s.customer.city
                                    ].filter(Boolean).join(', ')}` : '',
                                    s.customer.shipTo ? `Ship to: ${s.customer.shipTo}` : ''
                                ].filter(Boolean).join(' · ')
                            }, void 0, false, {
                                fileName: "[project]/src/app/sales/page.tsx",
                                lineNumber: 99,
                                columnNumber: 17
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                className: "text-xs text-slate-400 mt-1.5",
                                children: s.lines.map((l)=>`${l.qty}× ${l.nameSnap}`).join(', ')
                            }, void 0, false, {
                                fileName: "[project]/src/app/sales/page.tsx",
                                lineNumber: 111,
                                columnNumber: 15
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                className: "flex items-center justify-between mt-2",
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(StatusBadge, {
                                        status: s.status
                                    }, void 0, false, {
                                        fileName: "[project]/src/app/sales/page.tsx",
                                        lineNumber: 115,
                                        columnNumber: 17
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                        className: "flex items-center gap-3",
                                        children: [
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                                onClick: ()=>setPrinting(toReceipt(s)),
                                                className: "text-xs text-emerald-400 hover:text-emerald-300 underline",
                                                children: "Print"
                                            }, void 0, false, {
                                                fileName: "[project]/src/app/sales/page.tsx",
                                                lineNumber: 117,
                                                columnNumber: 19
                                            }, this),
                                            s.status === 'FAILED' && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                                onClick: ()=>retry(s.id),
                                                className: "text-xs text-amber-400 hover:text-amber-300 underline",
                                                children: "Retry sync"
                                            }, void 0, false, {
                                                fileName: "[project]/src/app/sales/page.tsx",
                                                lineNumber: 124,
                                                columnNumber: 21
                                            }, this)
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/src/app/sales/page.tsx",
                                        lineNumber: 116,
                                        columnNumber: 17
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/src/app/sales/page.tsx",
                                lineNumber: 114,
                                columnNumber: 15
                            }, this),
                            s.qbError && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                className: "text-xs text-red-400 mt-1.5",
                                children: s.qbError
                            }, void 0, false, {
                                fileName: "[project]/src/app/sales/page.tsx",
                                lineNumber: 130,
                                columnNumber: 29
                            }, this)
                        ]
                    }, s.id, true, {
                        fileName: "[project]/src/app/sales/page.tsx",
                        lineNumber: 89,
                        columnNumber: 13
                    }, this))
            }, void 0, false, {
                fileName: "[project]/src/app/sales/page.tsx",
                lineNumber: 87,
                columnNumber: 9
            }, this),
            printing && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$PrintReceipt$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["default"], {
                receipt: printing,
                onClose: ()=>setPrinting(null)
            }, void 0, false, {
                fileName: "[project]/src/app/sales/page.tsx",
                lineNumber: 136,
                columnNumber: 20
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/src/app/sales/page.tsx",
        lineNumber: 80,
        columnNumber: 5
    }, this);
}
}),"[project]/src/components/AppShell.tsx [app-ssr] (ecmascript)",((__turbopack_context__) => {


__turbopack_context__.s([
    "default",
    ()=>AppShell,
    "useMe",
    ()=>useMe
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/ssr/react-jsx-dev-runtime.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/client/app-dir/link.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$navigation$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/navigation.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/ssr/react.js [app-ssr] (ecmascript)");
'use client';
;
;
;
;
const TABS = [
    {
        href: '/',
        label: 'Today',
        icon: '◧'
    },
    {
        href: '/new-sale',
        label: 'Sell',
        icon: '🛒'
    },
    {
        href: '/inventory',
        label: 'Stock',
        icon: '▤'
    },
    {
        href: '/customers',
        label: 'Customers',
        icon: '☺'
    },
    {
        href: '/sales',
        label: 'History',
        icon: '≡'
    }
];
function useMe() {
    const [me, setMe] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(null);
    const [loading, setLoading] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(true);
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useEffect"])(()=>{
        fetch('/api/auth/me').then((r)=>r.ok ? r.json() : null).then((d)=>setMe(d?.user || null)).catch(()=>setMe(null)).finally(()=>setLoading(false));
    }, []);
    return {
        me,
        loading
    };
}
function AppShell({ children }) {
    const pathname = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$navigation$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["usePathname"])();
    const router = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$navigation$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useRouter"])();
    const { me, loading } = useMe();
    if (loading) {
        return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
            className: "min-h-dvh flex items-center justify-center bg-slate-950 text-slate-400 text-sm",
            children: "Loading…"
        }, void 0, false, {
            fileName: "[project]/src/components/AppShell.tsx",
            lineNumber: 42,
            columnNumber: 7
        }, this);
    }
    if (!me) {
        if (pathname !== '/login') {
            router.replace('/login');
        }
        return null;
    }
    const logout = async ()=>{
        await fetch('/api/auth/logout', {
            method: 'POST'
        });
        router.replace('/login');
    };
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
        className: "min-h-dvh bg-slate-950 text-slate-100",
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("header", {
                className: "sticky top-0 z-40 bg-slate-900/95 backdrop-blur border-b border-slate-800",
                children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                    className: "max-w-3xl mx-auto px-4 h-14 flex items-center justify-between",
                    children: [
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["default"], {
                            href: "/",
                            className: "flex items-center gap-2.5 min-w-0",
                            children: [
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("img", {
                                    src: "/pixelwire-logo.png",
                                    alt: "PixelWire Solutions",
                                    className: "w-9 h-9 rounded-lg object-cover border border-slate-700 shrink-0"
                                }, void 0, false, {
                                    fileName: "[project]/src/components/AppShell.tsx",
                                    lineNumber: 66,
                                    columnNumber: 13
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                    className: "min-w-0",
                                    children: [
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                            className: "block text-white font-bold leading-tight truncate",
                                            children: [
                                                "PixelWire ",
                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                    className: "text-sky-400",
                                                    children: "Solutions"
                                                }, void 0, false, {
                                                    fileName: "[project]/src/components/AppShell.tsx",
                                                    lineNumber: 73,
                                                    columnNumber: 27
                                                }, this)
                                            ]
                                        }, void 0, true, {
                                            fileName: "[project]/src/components/AppShell.tsx",
                                            lineNumber: 72,
                                            columnNumber: 15
                                        }, this),
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                            className: "block text-[10px] text-slate-500 leading-tight",
                                            children: "Inventory & Sales"
                                        }, void 0, false, {
                                            fileName: "[project]/src/components/AppShell.tsx",
                                            lineNumber: 75,
                                            columnNumber: 15
                                        }, this)
                                    ]
                                }, void 0, true, {
                                    fileName: "[project]/src/components/AppShell.tsx",
                                    lineNumber: 71,
                                    columnNumber: 13
                                }, this)
                            ]
                        }, void 0, true, {
                            fileName: "[project]/src/components/AppShell.tsx",
                            lineNumber: 65,
                            columnNumber: 11
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                            className: "flex items-center gap-3 text-sm",
                            children: [
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                    className: "text-slate-400 hidden sm:inline",
                                    children: [
                                        me.name,
                                        " ",
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                            className: "text-slate-600",
                                            children: "·"
                                        }, void 0, false, {
                                            fileName: "[project]/src/components/AppShell.tsx",
                                            lineNumber: 80,
                                            columnNumber: 25
                                        }, this),
                                        ' ',
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                            className: me.role === 'ADMIN' ? 'text-emerald-400' : 'text-slate-500',
                                            children: me.role
                                        }, void 0, false, {
                                            fileName: "[project]/src/components/AppShell.tsx",
                                            lineNumber: 81,
                                            columnNumber: 15
                                        }, this)
                                    ]
                                }, void 0, true, {
                                    fileName: "[project]/src/components/AppShell.tsx",
                                    lineNumber: 79,
                                    columnNumber: 13
                                }, this),
                                me.role === 'ADMIN' && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["default"], {
                                    href: "/users",
                                    className: "text-slate-400 hover:text-white",
                                    children: "Users"
                                }, void 0, false, {
                                    fileName: "[project]/src/components/AppShell.tsx",
                                    lineNumber: 84,
                                    columnNumber: 15
                                }, this),
                                me.role === 'ADMIN' && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["default"], {
                                    href: "/quickbooks",
                                    className: "text-slate-400 hover:text-white",
                                    children: "QuickBooks"
                                }, void 0, false, {
                                    fileName: "[project]/src/components/AppShell.tsx",
                                    lineNumber: 89,
                                    columnNumber: 15
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                    onClick: logout,
                                    className: "text-slate-400 hover:text-white",
                                    children: "Log out"
                                }, void 0, false, {
                                    fileName: "[project]/src/components/AppShell.tsx",
                                    lineNumber: 93,
                                    columnNumber: 13
                                }, this)
                            ]
                        }, void 0, true, {
                            fileName: "[project]/src/components/AppShell.tsx",
                            lineNumber: 78,
                            columnNumber: 11
                        }, this)
                    ]
                }, void 0, true, {
                    fileName: "[project]/src/components/AppShell.tsx",
                    lineNumber: 64,
                    columnNumber: 9
                }, this)
            }, void 0, false, {
                fileName: "[project]/src/components/AppShell.tsx",
                lineNumber: 63,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("main", {
                className: "max-w-3xl mx-auto px-4 pt-4 pb-24",
                children: children
            }, void 0, false, {
                fileName: "[project]/src/components/AppShell.tsx",
                lineNumber: 100,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("nav", {
                className: "fixed bottom-0 inset-x-0 z-40 bg-slate-900/95 backdrop-blur border-t border-slate-800",
                children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                    className: "max-w-3xl mx-auto flex",
                    children: TABS.map((t)=>{
                        const active = pathname === t.href;
                        return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["default"], {
                            href: t.href,
                            className: `flex-1 flex flex-col items-center py-2.5 text-[11px] transition ${active ? 'text-emerald-400' : 'text-slate-500 hover:text-slate-300'}`,
                            children: [
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                    className: "text-lg leading-none mb-0.5",
                                    children: t.icon
                                }, void 0, false, {
                                    fileName: "[project]/src/components/AppShell.tsx",
                                    lineNumber: 115,
                                    columnNumber: 17
                                }, this),
                                t.label
                            ]
                        }, t.href, true, {
                            fileName: "[project]/src/components/AppShell.tsx",
                            lineNumber: 108,
                            columnNumber: 15
                        }, this);
                    })
                }, void 0, false, {
                    fileName: "[project]/src/components/AppShell.tsx",
                    lineNumber: 104,
                    columnNumber: 9
                }, this)
            }, void 0, false, {
                fileName: "[project]/src/components/AppShell.tsx",
                lineNumber: 103,
                columnNumber: 7
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/src/components/AppShell.tsx",
        lineNumber: 61,
        columnNumber: 5
    }, this);
}
}),"[project]/src/components/PrintReceipt.tsx [app-ssr] (ecmascript)",((__turbopack_context__) => {


__turbopack_context__.s([
    "default",
    ()=>PrintReceipt
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/ssr/react-jsx-dev-runtime.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/ssr/react.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$receipt$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/receipt.ts [app-ssr] (ecmascript)");
'use client';
;
;
;
function PrintReceipt({ receipt, onClose }) {
    const [width, setWidth] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])('58');
    const [status, setStatus] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])('');
    const [err, setErr] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])('');
    const [busy, setBusy] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(false);
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useEffect"])(()=>{
        const saved = localStorage.getItem('pw_printer_width');
        if (saved === '58' || saved === '80') setWidth(saved);
    }, []);
    const cols = width === '58' ? 32 : 48;
    const printBt = async ()=>{
        setErr('');
        setStatus('');
        setBusy(true);
        try {
            const name = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$receipt$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["printViaBluetooth"])(receipt, cols);
            localStorage.setItem('pw_printer_width', width);
            setStatus(`Receipt sent to ${name}.`);
        } catch (e) {
            setErr(e instanceof Error ? e.message : 'Bluetooth print failed');
        } finally{
            setBusy(false);
        }
    };
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
        className: "fixed inset-0 z-50 bg-black/70 flex items-end sm:items-center justify-center",
        onClick: onClose,
        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
            className: "bg-slate-900 border border-slate-700 rounded-t-2xl sm:rounded-2xl p-5 w-full max-w-sm",
            onClick: (e)=>e.stopPropagation(),
            children: [
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("h3", {
                    className: "font-semibold text-white mb-1",
                    children: [
                        "Print receipt INV-",
                        receipt.number
                    ]
                }, void 0, true, {
                    fileName: "[project]/src/components/PrintReceipt.tsx",
                    lineNumber: 51,
                    columnNumber: 9
                }, this),
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                    className: "text-xs text-slate-500 mb-4",
                    children: "Turn the printer on and pair it in Bluetooth settings first if asked."
                }, void 0, false, {
                    fileName: "[project]/src/components/PrintReceipt.tsx",
                    lineNumber: 52,
                    columnNumber: 9
                }, this),
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                    children: [
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("label", {
                            className: "block text-xs text-slate-400 mb-1",
                            children: "Paper width"
                        }, void 0, false, {
                            fileName: "[project]/src/components/PrintReceipt.tsx",
                            lineNumber: 57,
                            columnNumber: 11
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                            className: "flex gap-2 mb-4",
                            children: [
                                '58',
                                '80'
                            ].map((w)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                    onClick: ()=>setWidth(w),
                                    className: `flex-1 rounded-lg px-3 py-2 text-sm transition ${width === w ? 'bg-emerald-600 text-white' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'}`,
                                    children: [
                                        w,
                                        " mm"
                                    ]
                                }, w, true, {
                                    fileName: "[project]/src/components/PrintReceipt.tsx",
                                    lineNumber: 60,
                                    columnNumber: 15
                                }, this))
                        }, void 0, false, {
                            fileName: "[project]/src/components/PrintReceipt.tsx",
                            lineNumber: 58,
                            columnNumber: 11
                        }, this)
                    ]
                }, void 0, true, {
                    fileName: "[project]/src/components/PrintReceipt.tsx",
                    lineNumber: 56,
                    columnNumber: 9
                }, this),
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                    onClick: printBt,
                    disabled: busy,
                    className: "w-full bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-medium rounded-lg py-3 transition",
                    children: busy ? 'Sending…' : 'Print via Bluetooth'
                }, void 0, false, {
                    fileName: "[project]/src/components/PrintReceipt.tsx",
                    lineNumber: 75,
                    columnNumber: 9
                }, this),
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                    onClick: ()=>(0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$receipt$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["openPrintableReceipt"])(receipt),
                    className: "w-full mt-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm rounded-lg py-2.5 transition",
                    children: "Print page (logo receipt)"
                }, void 0, false, {
                    fileName: "[project]/src/components/PrintReceipt.tsx",
                    lineNumber: 82,
                    columnNumber: 9
                }, this),
                !(0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$receipt$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["btSupported"])() && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                    className: "text-amber-400 text-xs mt-3",
                    children: 'This browser does not support Bluetooth printing. Use Chrome on Android, or "Print page".'
                }, void 0, false, {
                    fileName: "[project]/src/components/PrintReceipt.tsx",
                    lineNumber: 90,
                    columnNumber: 11
                }, this),
                status && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                    className: "text-emerald-400 text-sm mt-3",
                    children: status
                }, void 0, false, {
                    fileName: "[project]/src/components/PrintReceipt.tsx",
                    lineNumber: 94,
                    columnNumber: 20
                }, this),
                err && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                    className: "text-red-400 text-sm mt-3",
                    children: err
                }, void 0, false, {
                    fileName: "[project]/src/components/PrintReceipt.tsx",
                    lineNumber: 95,
                    columnNumber: 17
                }, this),
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                    onClick: onClose,
                    className: "w-full mt-4 text-slate-500 hover:text-slate-300 text-sm",
                    children: "Close"
                }, void 0, false, {
                    fileName: "[project]/src/components/PrintReceipt.tsx",
                    lineNumber: 97,
                    columnNumber: 9
                }, this)
            ]
        }, void 0, true, {
            fileName: "[project]/src/components/PrintReceipt.tsx",
            lineNumber: 47,
            columnNumber: 7
        }, this)
    }, void 0, false, {
        fileName: "[project]/src/components/PrintReceipt.tsx",
        lineNumber: 46,
        columnNumber: 5
    }, this);
}
}),"[project]/src/lib/receipt.ts [app-ssr] (ecmascript)",((__turbopack_context__) => {


/**
 * Bluetooth receipt printing (ESC/POS) for PixelWire Solutions.
 *
 * Works over Web Bluetooth (Chrome / Edge on Android — the typical shop
 * phone) against common 58 mm / 80 mm Bluetooth thermal printers that
 * speak ESC/POS. When Web Bluetooth is not available (iPhone, desktop
 * without the flag) the caller can fall back to openPrintableReceipt(),
 * which renders the same receipt as a printable page with the logo.
 */ __turbopack_context__.s([
    "SHOP_NAME",
    ()=>SHOP_NAME,
    "SHOP_TAGLINE",
    ()=>SHOP_TAGLINE,
    "btSupported",
    ()=>btSupported,
    "escposReceipt",
    ()=>escposReceipt,
    "openPrintableReceipt",
    ()=>openPrintableReceipt,
    "printViaBluetooth",
    ()=>printViaBluetooth
]);
const SHOP_NAME = 'PIXELWIRE SOLUTIONS';
const SHOP_TAGLINE = 'Connecting Technology, Driving Success.';
const money = (n)=>`$${n.toFixed(2)}`;
function btSupported() {
    return typeof navigator !== 'undefined' && 'bluetooth' in navigator;
}
// ─── ESC/POS receipt builder ───
const ESC = 0x1b;
const GS = 0x1d;
function asciiOnly(s) {
    // Thermal printer charsets choke on emoji/curly quotes — keep it plain
    return s.replace(/[’‘]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, '-').replace(/…/g, '...').replace(/[^\x20-\x7e]/g, '');
}
function wrap(s, width) {
    const words = asciiOnly(s).split(/\s+/).filter(Boolean);
    const out = [];
    let line = '';
    for (const w of words){
        if (!line) line = w;
        else if ((line + ' ' + w).length <= width) line += ' ' + w;
        else {
            out.push(line);
            line = w;
        }
    }
    if (line) out.push(line);
    return out.length ? out : [
        ''
    ];
}
function leftRight(left, right, width) {
    const l = asciiOnly(left);
    const r = asciiOnly(right);
    const space = Math.max(1, width - l.length - r.length);
    return l + ' '.repeat(space) + r;
}
function escposReceipt(data, cols = 32) {
    const bytes = [];
    const push = (...b)=>bytes.push(...b);
    const text = (s)=>{
        for (const ch of asciiOnly(s))bytes.push(ch.charCodeAt(0) & 0xff);
    };
    const nl = ()=>push(0x0a);
    // Initialize printer
    push(ESC, 0x40);
    // Center + double height/width for the shop name
    push(ESC, 0x61, 0x01); // align center
    push(ESC, 0x21, 0x38); // double height + double width
    text(SHOP_NAME);
    nl();
    push(ESC, 0x21, 0x00); // normal size
    text(SHOP_TAGLINE.toUpperCase());
    nl();
    nl();
    // Left align for the body
    push(ESC, 0x61, 0x00);
    text('='.repeat(cols));
    nl();
    const when = new Date(data.createdAt);
    text(leftRight(`Receipt #INV-${data.number}`, when.toLocaleDateString(), cols));
    nl();
    text(leftRight(when.toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit'
    }), data.cashier ? `By ${data.cashier}` : '', cols));
    nl();
    text('-'.repeat(cols));
    nl();
    // Customer block
    if (data.customer) {
        text('Bill to:');
        nl();
        for (const l of wrap(data.customer.name, cols)){
            text(l);
            nl();
        }
        if (data.customer.phone) {
            text(`Tel: ${data.customer.phone}`);
            nl();
        }
        const billAddr = [
            data.customer.address,
            data.customer.city
        ].filter(Boolean).join(', ');
        if (billAddr) {
            for (const l of wrap(`Addr: ${billAddr}`, cols)){
                text(l);
                nl();
            }
        }
        if (data.customer.shipTo) {
            text('Ship to:');
            nl();
            for (const l of wrap(data.customer.shipTo, cols)){
                text(l);
                nl();
            }
        }
        text('-'.repeat(cols));
        nl();
    }
    // Items
    for (const l of data.lines){
        const first = wrap(`${l.qty} x ${l.name}`, cols - 1)[0] || '';
        text(first);
        nl();
        text(leftRight('', money(l.lineTotal), cols));
        nl();
        // long item names continue on extra lines
        const extra = wrap(`${l.qty} x ${l.name}`, cols - 1).slice(1);
        for (const e of extra){
            text(' ' + e);
            nl();
        }
    }
    text('-'.repeat(cols));
    nl();
    push(ESC, 0x21, 0x20); // double height for the total
    text(leftRight('TOTAL', money(data.total), cols));
    nl();
    push(ESC, 0x21, 0x00);
    text('='.repeat(cols));
    nl();
    nl();
    // Footer
    push(ESC, 0x61, 0x01);
    text('Thank you for your business!');
    nl();
    nl();
    nl();
    // Partial cut
    push(GS, 0x56, 0x42, 0x00);
    return new Uint8Array(bytes);
}
/** Known service/characteristic pairs used by popular thermal printers. */ const PRINTER_PROFILES = [
    {
        service: '000018f0-0000-1000-8000-00805f9b34fb',
        char: '00002af1-0000-1000-8000-00805f9b34fb'
    },
    {
        service: '0000ff00-0000-1000-8000-00805f9b34fb',
        char: '0000ff02-0000-1000-8000-00805f9b34fb'
    },
    {
        service: 'e7810a71-73ae-499d-8c15-faa9aef0c3f2',
        char: 'bef8d6c9-9c21-4c9e-b632-bd58c1009f9f'
    }
];
const KNOWN_SERVICES = PRINTER_PROFILES.map((p)=>p.service);
async function chunkedWrite(ch, payload) {
    const tryChunks = async (size)=>{
        for(let i = 0; i < payload.length; i += size){
            await ch.writeValue(payload.slice(i, i + size));
        }
    };
    try {
        await tryChunks(180);
    } catch  {
        // Old printers with small BLE MTU — fall back to safe 20-byte writes
        await tryChunks(20);
    }
}
async function printViaBluetooth(data, cols = 32) {
    if (!btSupported()) {
        throw new Error('Bluetooth printing needs Chrome or Edge on Android. Use "Print page" instead.');
    }
    const bt = navigator.bluetooth;
    let device;
    try {
        device = await bt.requestDevice({
            acceptAllDevices: true,
            optionalServices: KNOWN_SERVICES
        });
    } catch  {
        throw new Error('No printer selected.');
    }
    if (!device.gatt) throw new Error(`${device.name || 'Printer'} does not support Bluetooth printing.`);
    const server = await device.gatt.connect();
    // Try the known profiles first, then scan any writable characteristic.
    let characteristic = null;
    for (const p of PRINTER_PROFILES){
        try {
            const svc = await server.getPrimaryService(p.service);
            characteristic = await svc.getCharacteristic(p.char);
            break;
        } catch  {
        /* try the next profile */ }
    }
    if (!characteristic) {
        const services = await server.getPrimaryServices();
        outer: for (const svc of services){
            const chars = await svc.getCharacteristics();
            for (const c of chars){
                if (c.properties?.write || c.properties?.writeWithoutResponse) {
                    if (c.writeValue) {
                        characteristic = c;
                        break outer;
                    }
                }
            }
        }
    }
    if (!characteristic) throw new Error(`${device.name || 'Printer'} has no writable print channel.`);
    const payload = escposReceipt(data, cols);
    await chunkedWrite(characteristic, payload);
    return device.name || 'Bluetooth printer';
}
function openPrintableReceipt(data) {
    const when = new Date(data.createdAt);
    const esc = (s)=>String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const rows = data.lines.map((l)=>`<tr>
        <td>${esc(l.qty)} × ${esc(l.name)}</td>
        <td class="r">${money(l.lineTotal)}</td>
      </tr>`).join('');
    const c = data.customer;
    const custBlock = c ? `<div class="cust">
        <p><strong>${esc(c.name)}</strong></p>
        ${c.phone ? `<p>Tel: ${esc(c.phone)}</p>` : ''}
        ${c.address || c.city ? `<p>Addr: ${esc([
        c.address,
        c.city
    ].filter(Boolean).join(', '))}</p>` : ''}
        ${c.shipTo ? `<p>Ship to: ${esc(c.shipTo)}</p>` : ''}
      </div>` : '<p class="cust">Walk-in customer</p>';
    const html = `<!doctype html><html><head><meta charset="utf-8">
<title>Receipt INV-${esc(data.number)} — ${esc(SHOP_NAME)}</title>
<style>
  @page { margin: 8mm; }
  body { font-family: 'Courier New', monospace; color: #111; max-width: 80mm; margin: 0 auto; }
  .head { text-align: center; }
  .head img { width: 130px; margin-bottom: 4px; }
  .head h1 { font-size: 15px; margin: 2px 0; letter-spacing: 1px; }
  .head p { font-size: 10px; margin: 0; color: #333; }
  hr { border: none; border-top: 1px dashed #444; margin: 8px 0; }
  .meta { font-size: 11px; }
  .meta div { display: flex; justify-content: space-between; }
  .cust { font-size: 11px; margin: 6px 0; }
  .cust p { margin: 1px 0; }
  table { width: 100%; border-collapse: collapse; font-size: 11px; }
  td { padding: 2px 0; vertical-align: top; }
  .r { text-align: right; white-space: nowrap; }
  .total { font-size: 14px; font-weight: bold; display: flex; justify-content: space-between; border-top: 2px solid #111; padding-top: 4px; margin-top: 4px; }
  .foot { text-align: center; font-size: 10px; margin-top: 10px; color: #333; }
</style></head><body>
<div class="head">
  <img src="/pixelwire-logo.png" alt="${esc(SHOP_NAME)}" />
  <h1>${esc(SHOP_NAME)}</h1>
  <p>${esc(SHOP_TAGLINE)}</p>
</div>
<hr>
<div class="meta">
  <div><span>Receipt #INV-${esc(data.number)}</span><span>${esc(when.toLocaleDateString())}</span></div>
  <div><span>${esc(when.toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit'
    }))}</span><span>${esc(data.cashier ? 'By ' + data.cashier : '')}</span></div>
</div>
<hr>
${custBlock}
<hr>
<table>${rows}</table>
<hr>
<div class="total"><span>TOTAL</span><span>${money(data.total)}</span></div>
<p class="foot">Thank you for your business!</p>
<script>window.onload = function () { setTimeout(function () { window.print() }, 250) }</script>
</body></html>`;
    const w = window.open('', '_blank');
    if (!w) {
        alert('Allow pop-ups to print the receipt.');
        return;
    }
    w.document.write(html);
    w.document.close();
}
})];})()

//# sourceMappingURL=src_0nqgv7sjkolzi._.js.map