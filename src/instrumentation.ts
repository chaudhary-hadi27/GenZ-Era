export async function register() {
    if (process.env.NEXT_RUNTIME === "nodejs") {
        const dns = await import("dns");
        if (typeof dns.setDefaultResultOrder === "function") {
            console.log("Setting DNS result order to ipv4first...");
            dns.setDefaultResultOrder("ipv4first");
        }
    }
}
