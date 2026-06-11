export async function register() {
    if (process.env.NEXT_RUNTIME === "nodejs") {
        const originalWarn = console.warn;
        console.warn = (...args) => {
            if (typeof args[0] === 'string' && args[0].includes('fetchConnectionCache')) return;
            originalWarn(...args);
        };
        
        const dns = await import("dns");
        if (typeof dns.setDefaultResultOrder === "function") {
            console.log("Setting DNS result order to ipv4first...");
            dns.setDefaultResultOrder("ipv4first");
        }
    }
}
